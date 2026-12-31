// Two of a kind on purpose. Whoever leaves them that way says so right above the function, and why:
//   // repolly-ignore: the server must not load the code of the page
// Without a reason it does not count, because later nobody could tell whether it still holds.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const MARK = /\brepolly-ignore\b[\s:,.–—-]*(.*)/
const COMMENT = /^\s*(\/\/|\/\*|\*)|\*\/\s*$/

// Gives back the comment above a function: null, or { line, why }.
export function comments(root) {
  const files = new Map()
  const read = (file) => {
    if (!files.has(file)) {
      let lines = []
      try {
        lines = readFileSync(join(root, file), 'utf8').split('\n')
      } catch {} // the file is gone
      files.set(file, lines.some((l) => MARK.test(l)) ? lines : [])
    }
    return files.get(file)
  }
  return (f) => {
    const lines = read(f.file)
    for (let k = f.line - 2; k >= 0 && COMMENT.test(lines[k] ?? ''); k--) {
      const m = MARK.exec(lines[k])
      if (m) return { line: k + 1, why: m[1].replace(/\*\/\s*$/, '').trim() }
    }
    return null
  }
}
export const says = (c) => /\p{L}{2}/u.test(c.why)

// The index without them. onPurpose: how many were left out. silent: comments that do not say why, as file:line.
export function respect(ix) {
  const by = new Map(ix.fns.map((f) => [f.i, f]))
  const above = comments(ix.root)
  const out = new Set()
  const silent = new Set()
  const known = new Map()
  const stays = (i) => {
    if (!known.has(i)) {
      const f = by.get(i)
      const c = above(f)
      known.set(i, !c || !says(c))
      if (c) says(c) ? out.add(i) : silent.add(`${f.file}:${c.line}`)
    }
    return known.get(i)
  }
  const flock = (g) => {
    const fns = g.fns.filter(stays)
    if (fns.length < 2) return [] // nobody is left to be a copy of
    const rest = (list) => list?.filter(stays)
    return [{ ...g, fns, also: rest(g.also), wraps: rest(g.wraps), copies: fns.length - 1 }]
  }
  const order = (a, b) => b.copies - a.copies || a.fns[0] - b.fns[0]
  const versions = (q) => {
    const left = q.versions.map((v) => v.filter(stays))
    const ks = [...left.keys()].filter((k) => left[k].length)
    if (ks.length < 2) return []
    if (ks.length === left.length) return [{ ...q, versions: left }]
    const only = (list) => ks.map((k) => list[k])
    const show = q.show
      .map(([ask, answers]) => [ask, only(answers)])
      .filter(([, answers]) => new Set(answers.map((a) => JSON.stringify(a))).size > 1)
    return show.length ? [{ ...q, versions: only(left), show, ...(q.uses && { uses: only(q.uses) }) }] : []
  }
  const flocks = ix.flocks.flatMap(flock).sort(order)
  const maybe = ix.maybe.flatMap(flock).sort(order)
  const apart = ix.apart.flatMap(versions)
  return { ...ix, flocks, maybe, apart, onPurpose: out.size, silent: [...silent].sort() }
}
