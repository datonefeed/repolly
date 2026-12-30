// First round: load every function and ask everybody with the same signature the same questions.
import { join } from 'node:path'
import { strip, tidy } from '../engine/shapes.mjs'
import { bundle } from './bundle.mjs'
import { pool } from './lock.mjs'

const QUESTIONS = 160
// Starting a child and loading its files takes longer than the questions, so there are only a few big jobs. How big does
// not depend on the computer: some functions remember who was asked before them.
const jobSize = (n) => Math.min(600, Math.max(60, Math.ceil(n / 12)))

// The ways to call a function: with the parameters it needs, and with one, two... of the optional ones on top.
// Functions meet when one of their forms takes the same things: cut(text, max = 50) and cut(text, max).
// A method only meets those whose classes have decided the same (lib/given.mjs).
export function forms(f) {
  const s = f.params.map((p) => strip(tidy(p.s)))
  const mark = f.mark && { mark: f.mark }
  if (f.params.at(-1).rest) return [{ n: s.length, sig: JSON.stringify({ need: s, rest: 1, ...mark }) }]
  const out = []
  for (let n = f.need; n <= s.length; n++) {
    if (n > f.need && s[n - 1].t === 'hole') break
    out.push({ n, sig: JSON.stringify({ need: s.slice(0, n), ...mark }) })
  }
  return out
}

// The same without the mark: what it takes, whatever its class has decided.
export const taking = (sig) => sig.replace(/,"mark":"[^"]*"\}$/, '}')

// Reads and bundles the files. slot is a folder inside dir, so that several bundles can live side by side.
// keep(file, f): which functions to take along.
export async function collect(scanner, dir, { only, slot, keep = () => true }) {
  const { files, named, left, found } = scanner.scan(only)
  const wanted = found
    .map((f) => ({ file: f.file, fns: f.fns.filter((g) => keep(f.file, g)) }))
    .filter((f) => f.fns.length)
  const fns = wanted.flatMap((f) => f.fns.map((g, idx) => ({ ...g, file: f.file, idx, forms: forms(g) })))
  const home = join(dir, slot)
  const out = fns.length ? await bundle(scanner, wanted, home) : new Map()
  scanner.mods.forget()
  const ready = fns.filter((f) => out.has(f.file)).map((f) => ({ ...f, dir: home, out: out.get(f.file) }))
  return { files, named, left, total: found.reduce((n, f) => n + f.fns.length, 0), fns: ready }
}

// Gives every form a fingerprint: form.fp. Functions that cannot be asked get f.skip, the reason, instead.
// lonely(form): nobody else takes the same things, so a few questions are enough to see whether it runs at all.
export async function question(fns, dir, { lonely = () => false, tick } = {}) {
  const items = fns.flatMap((f) =>
    f.forms
      .filter((form, i) => form.fp === undefined && (i === 0 || !lonely(form)))
      .map((form) => ({ f, form })),
  )
  let done = 0
  await pool(
    items,
    jobSize(items.length),
    (chunk) => {
      const sigs = [...new Set(chunk.map((x) => x.form.sig))]
      const dirs = [...new Set(chunk.map((x) => x.f.dir))]
      return {
        kind: 'survey',
        dirs,
        max: QUESTIONS,
        sigs,
        items: chunk.map(({ f, form }) => ({
          d: dirs.indexOf(f.dir),
          out: f.out,
          idx: f.idx,
          s: sigs.indexOf(form.sig),
          ...(lonely(form) && { alone: 1 }),
        })),
      }
    },
    dir,
    (m, base) => {
      const { f, form } = items[base + m.i]
      if (m.skip) form === f.forms[0] ? (f.skip = m.skip) : (form.fp = null)
      else form.fp = m.fp ?? null
      if (m.rx) f.rx = [...new Set([...(f.rx ?? []), ...m.rx])]
      tick?.(++done, items.length)
    },
    (pos) => {
      const { f, form } = items[pos]
      form === f.forms[0] ? (f.skip = 'stuck') : (form.fp = null)
      if (process.env.REPOLLY_DEBUG) console.error('survey: dropped', f.name, f.file)
    },
  )
  for (const f of fns) if (!f.skip && f.forms[0].fp === undefined) f.skip = 'load'
}
export const shared = (fns) => {
  const n = new Map()
  for (const f of fns) for (const { sig } of f.forms) n.set(sig, (n.get(sig) ?? 0) + 1)
  return (form) => n.get(form.sig) > 1
}
// Functions that answered alike: [{ n, fns }], where n is how many parameters were given. above: only when they were
// given more than this.
export function byAnswer(fns, above = 0) {
  const all = new Map()
  for (const f of fns)
    for (const { n, sig, fp } of f.forms) {
      if (!fp || n <= above) continue
      const key = sig + fp
      if (!all.has(key)) all.set(key, { n, fns: [] })
      all.get(key).fns.push(f)
    }
  // Meeting with fewer parameters includes the questions about the optional ones, so meeting again is no use.
  const met = new Map()
  const out = []
  for (const g of [...all.values()]
    .flatMap(agreeWithLess)
    .filter((g) => g.fns.length > 1)
    .sort((a, b) => a.n - b.n)) {
    const before = g.fns.map((f) => met.get(f) ?? []).reduce((a, b) => a.filter((x) => b.includes(x)))
    if (before.length) continue
    for (const f of g.fns) (met.get(f) ?? met.set(f, []).get(f)).push(g)
    out.push(g)
  }
  return out
}
// Two functions that agree when given an option, but not when it is left out, are two different functions.
function agreeWithLess({ n, fns }) {
  const less = (f) =>
    f.forms
      .filter((form) => form.n < n)
      .map((form) => form.fp ?? f.file + f.name)
      .join()
  const kinds = [...Map.groupBy(fns.filter(less), less).values()].sort((a, b) => b.length - a.length)
  if (kinds.length < 2) return [{ n, fns }]
  const plain = fns.filter((f) => !less(f)) // takes no less than this, so it goes along with the biggest
  return kinds.map((l, i) => ({ n, fns: i ? l : [...l, ...plain].sort((a, b) => a.i - b.i) }))
}
