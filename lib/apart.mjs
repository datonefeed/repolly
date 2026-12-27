// Functions that look like the same thing but do not give the same answers. Often a fix that reached one copy
// and not the other.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const NAMES = 400 // more than enough to fill a page
const ALIKE = 0.75
const words = (text) => text.match(/[\w$]+|[^\s\w$]/g) ?? []

// How much of the text two functions share, from 0 to 1.
export function likeness(a, b) {
  const left = Map.groupBy(words(a), (w) => w)
  let both = 0
  let n = 0
  for (const l of left.values()) n += l.length
  const right = words(b)
  for (const w of right) if (left.get(w)?.pop() !== undefined) both++
  return (2 * both) / (n + right.length || 1)
}

export function textReader(root) {
  const files = new Map()
  return (f) => {
    if (!files.has(f.file)) files.set(f.file, readFileSync(join(root, f.file), 'utf8').split('\n'))
    return files
      .get(f.file)
      .slice(f.line - 1, f.end)
      .join('\n')
  }
}

// Who should be asked side by side, apart from whole groups that were told apart in the second round: [{ n, fns, ask }].
// ask: questions that are known to tell some of them apart.
export function rivals(fns, { by, flocks, apart, text }) {
  const all = [...namesakes(fns, flocks), ...lookalikes(apart, by, text)]
  // The questions that set two of them apart before will do it again.
  const known = new Map()
  for (const q of apart) for (const i of q.versions.flat()) known.set(i, [...(known.get(i) ?? []), q])
  return all.map((g) => {
    const met = new Map()
    for (const q of new Set(g.fns.flatMap((f) => known.get(f.i) ?? []))) if (q.n === g.n) met.set(q, 0)
    for (const q of met.keys())
      for (const v of q.versions) if (g.fns.some((f) => v.includes(f.i))) met.set(q, met.get(q) + 1)
    return { ...g, ask: [...met].flatMap(([q, n]) => (n > 1 ? q.on : [])).slice(0, 60) }
  })
}
// Same name and called with the same things, but not in one flock. One function per flock is enough.
function namesakes(fns, flocks) {
  const flock = new Map()
  flocks.forEach((g, i) => [...g.fns, ...(g.also ?? []), ...(g.wraps ?? [])].forEach((f) => flock.set(f, i)))
  const out = []
  for (const list of Map.groupBy(fns, (f) => f.name).values()) {
    if (list.length < 2) continue
    const forms = Map.groupBy(
      list.flatMap((f) => f.forms.map((form) => ({ f, ...form }))),
      (x) => x.sig,
    )
    for (const same of forms.values()) {
      const seen = new Set()
      const first = (key) => !seen.has(key) && Boolean(seen.add(key))
      const reps = same.filter(({ f }) => first(flock.has(f.i) ? 'flock ' + flock.get(f.i) : f.i))
      // Those that already said something else in the first round come before the ones that did not.
      const told = reps.filter(({ f, fp }) => first('fp ' + (fp ?? f.i)))
      const list = [...told, ...reps.filter((x) => !told.includes(x))].slice(0, 8).map((x) => x.f)
      if (list.length > 1) out.push({ n: same[0].n, fns: list.sort((a, b) => a.i - b.i) })
    }
  }
  return out.sort((a, b) => b.fns.length - a.fns.length).slice(0, NAMES)
}
// Two that look alike, in a group with others that do not.
const PAIRS = 6 // of one group, the closest ones
function lookalikes(apart, by, text) {
  const out = []
  for (const q of apart) {
    const reps = q.versions.map((l) => by.get(l[0]))
    if (reps.length < 3) continue
    const pairs = []
    for (let b = 1; b < reps.length; b++)
      for (let a = 0; a < b; a++) {
        if (reps[a].file === reps[b].file || reps[a].name === reps[b].name) continue
        const like = likeness(text(reps[a]), text(reps[b]))
        if (like >= ALIKE) pairs.push({ like, n: q.n, fns: [reps[a], reps[b]] })
      }
    out.push(...pairs.sort((a, b) => b.like - a.like).slice(0, PAIRS))
  }
  return out.sort((a, b) => b.like - a.like).slice(0, NAMES)
}

const TESTS =
  /(^|\/)(__\w+__|tests?|[\w-]+-tests?|test-[\w-]+|e2e|fixtures?|mocks?|examples?|demos?)\/|\.(test|spec|stories|bench)\./i
// Keeps the ones worth a look: the same name, or nearly the same text in another file, and answers that say
// something. Two lookalikes in one file are usually meant to differ. This only gathers the facts: which of them are likely
// mistakes is decided when they are shown, in print.mjs.
export function worthALook(list, by, flocks, text) {
  // A function with an option can be in two flocks. The bigger one comes first.
  const home = new Map()
  for (const g of flocks)
    for (const i of [...g.fns, ...(g.also ?? [])])
      if (!home.has(i)) home.set(i, [...g.fns, ...(g.also ?? [])])
  const all = []
  for (const q of list) {
    if (q.telling.filter(Boolean).length < 2) continue
    const reps = q.versions.map((l) => by.get(l[0]))
    const oneName = reps.every((f) => f.name === reps[0].name)
    const like = Math.min(...reps.slice(1).map((f) => likeness(text(reps[0]), text(f))))
    if (!oneName && (like < ALIKE || new Set(reps.map((f) => f.file)).size < reps.length)) continue
    if (q.same < q.of / 2 && like < ALIKE) continue
    // A version is everybody who gives those answers, not just the one that was asked. The most common comes first, and
    // in each of them the one that was asked.
    const versions = q.versions.map((l) => [
      l[0],
      ...new Set(l.flatMap((i) => home.get(i) ?? [i]).filter((i) => i !== l[0])),
    ])
    const order = versions
      .map((_, k) => k)
      .sort((a, b) => versions[b].length - versions[a].length || versions[a][0] - versions[b][0])
    all.push({
      versions: order.map((k) => versions[k]),
      names: order.map((k) => reps[k].name),
      of: q.of,
      same: q.same,
      over: q.over,
      luck: q.luck,
      said: q.said,
      like: Math.round(like * 100),
      size: Math.min(...reps.map((f) => words(text(f)).length)), // in words
      // One of them only helps a test.
      ...(versions.some((v) => v.every((i) => TESTS.test(by.get(i).file))) && { test: true }),
      show: q.show.map(([ask, answers]) => [ask, order.map((k) => answers[k])]),
      score: q.same / q.of + like + (oneName ? 0.5 : 0),
    })
  }
  // The same functions can meet more than once. Keep the meeting with the most of them, then the closest one.
  const out = []
  const met = new Set()
  for (const q of all.sort((a, b) => b.versions.length - a.versions.length || b.score - a.score)) {
    const pairs = q.versions.flatMap((a, i) =>
      q.versions.slice(i + 1).map((b) => [a[0], b[0]].sort((x, y) => x - y).join()),
    )
    if (pairs.every((p) => met.has(p))) continue
    pairs.forEach((p) => met.add(p))
    out.push(q)
  }
  return out.sort((a, b) => b.score - a.score).map(({ score: _, ...q }) => q)
}
