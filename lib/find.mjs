// "Is there already a function that turns this into that?" Looks by example, not by name.
import { fits } from '../engine/shapes.mjs'
import { pool } from './lock.mjs'

const NO = Symbol('does not fit')
const json = (text) => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
const isBytes = (v) => Array.isArray(v) && v.every((n) => Number.isInteger(n) && n >= 0 && n < 256)
// What somebody typed, as a value of the kind a function takes.
export function dress(shape, text) {
  const v = json(text)
  switch (shape.t) {
    case 'string':
      return typeof v === 'string' ? v : text
    case 'date':
      return Number.isNaN(Date.parse(text)) ? NO : { $date: Date.parse(text) }
    case 'url':
      return URL.canParse(text) ? { $url: text } : NO
    case 'error':
      return { $err: { message: typeof v === 'string' ? v : text } }
    case 'bytes':
      return { $bytes: isBytes(v) ? v : [...Buffer.from(typeof v === 'string' ? v : text)] }
    case 'buffer':
      return { $buf: isBytes(v) ? v : typeof v === 'string' ? v : text }
    case 'set':
      return Array.isArray(v) && v.every((x) => fits(shape.of, x)) ? { $set: v } : NO
    case 'map': {
      const pairs = v && typeof v === 'object' && !Array.isArray(v) ? { $map: Object.entries(v) } : null
      return pairs && fits(shape, pairs) ? pairs : NO
    }
    case 'lit':
      return v === shape.v ? v : text === shape.v ? text : NO
    case 'union':
      return shape.of.map((s) => dress(s, text)).find((x) => x !== NO) ?? NO
    case 'unknown':
      return v === undefined ? text : v
    case 'fn':
    case 'hole':
      return NO
  }
  return v !== undefined && fits(shape, v) ? v : NO
}

const letters = (s) => {
  const n = new Map()
  for (let i = 0; i + 1 < s.length; i++) n.set(s.slice(i, i + 2), (n.get(s.slice(i, i + 2)) ?? 0) + 1)
  return n
}
// How alike two texts are, from 0 to 1.
function close(a, b) {
  const [x, y] = [letters(a.toLowerCase()), letters(b.toLowerCase())]
  let both = 0
  for (const [k, n] of x) both += Math.min(n, y.get(k) ?? 0)
  return (2 * both) / (a.length + b.length - 2 || 1)
}

// Puts a question to every function in the list. each(item, answer) is called for those that have something to say.
async function ask(items, ix, each) {
  const start = (chunk) => {
    const dirs = [...new Set(chunk.map((x) => x.f.dir))]
    const asked = chunk.map(({ f, q }) => ({ d: dirs.indexOf(f.dir), out: f.out, idx: f.idx, q }))
    return { kind: 'find', dirs, now: Date.now(), items: asked }
  }
  const heard = (m, base) => m.out !== undefined && each(items[base + m.i], m.out)
  await pool(items, 400, start, ix.dir, heard, () => {})
}

// What does everybody say who takes one thing and gets this one? [[number of the function, answer]]
export async function hear({ fns, ix }, text) {
  const items = fns
    .filter((f) => f.forms.some((form) => form.n === 1))
    .map((f) => ({ f, q: [dress(f.params[0].s, text)] }))
    .filter(({ q }) => q[0] !== NO)
  const said = []
  await ask(items, ix, ({ f }, out) => said.push([f.i, out]))
  return said.sort((a, b) => a[0] - b[0])
}

// Keep the single-example ranking, but only ask exact matches the next question.
export async function findExamples(now, [first, ...rest]) {
  const result = await find(now, first.slice(0, -1), first.at(-1))
  if (!rest.length) return result
  let hits = result.hits.filter((h) => h.exact).map((h) => ({ ...h, examples: [{ q: h.q, out: h.out }] }))
  for (const example of rest) {
    if (!hits.length) break
    const candidates = { ix: now.ix, fns: hits.map((h) => h.f) }
    const next = await find(candidates, example.slice(0, -1), example.at(-1))
    const exact = new Map(next.hits.filter((h) => h.exact).map((h) => [h.f, h]))
    hits = hits.filter((h) => exact.has(h.f))
    for (const h of hits) {
      const { q, out } = exact.get(h.f)
      h.examples.push({ q, out })
    }
  }
  return { asked: result.asked, hits }
}

// args and want are texts, as typed on the command line.
export async function find({ fns, ix }, args, want) {
  const items = []
  for (const f of fns)
    if (f.forms.some((form) => form.n === args.length)) {
      const q = args.map((text, i) => dress(f.params[i].s, text))
      if (!q.includes(NO)) items.push({ f, q })
    }
  const wanted = json(want)
  const accept = [...new Set([wanted, want].filter((v) => v !== undefined).map((v) => JSON.stringify(v)))]
  const hits = []
  await ask(items, ix, ({ f, q }, out) => {
    if (accept.includes(out)) hits.push({ f, q, out, exact: true, score: 1 })
    else if (typeof json(out) === 'string') {
      const score = close(json(out), typeof wanted === 'string' ? wanted : want)
      // Handing back the input is not an attempt at the answer.
      if (score > 0.55 && !args.includes(json(out))) hits.push({ f, q, out, exact: false, score })
    }
  })
  return {
    asked: items.length,
    hits: hits.sort(
      (a, b) =>
        b.exact - a.exact || b.score - a.score || b.f.exp - a.f.exp || a.f.file.length - b.f.file.length,
    ),
  }
}
