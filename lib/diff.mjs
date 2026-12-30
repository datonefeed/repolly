// git diff shows which lines changed. This shows which answers changed: every function a change can reach is
// asked the same questions before and after.
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { changedFiles, changedLines, past, touches } from './changes.mjs'
import { crossExaminer } from './cross.mjs'
import { slash, sourceFiles } from './files.mjs'
import { filesReached, namesReached } from './graph.mjs'
import { cacheDir } from './lock.mjs'
import { onlyRounding } from './print.mjs'
import { scanner } from './scan.mjs'
import { collect, question } from './survey.mjs'
import { keyOf } from './lift.mjs'

const FILES = 2000 // a change to a file that everybody imports can reach very far
const FAR = 200 // functions nobody edited, that use something edited
const EXAM = 1500
const FAR_EXAM = 300

// start: { ref, name } from startingPoint().
export async function diff(root, start, step = () => {}) {
  const dir = cacheDir(root)
  const changes = changedFiles(root, start.ref)
  const result = {
    from: start,
    files: changes.length,
    edited: 0,
    changed: [],
    same: [],
    unsure: [],
    rounded: [],
    reshaped: [],
    fresh: [],
    skipped: [],
    left: 0,
  }
  if (!changes.length) return result
  step('read')
  const now = scanner(root)
  const before = scanner(root, past(root, start.ref, changes, now.tree), now.mods)
  const path = (file) => join(root, file)
  const files = sourceFiles(root)
  const usable = new Set(files)
  const ours = changes.filter((c) => c.file && usable.has(c.file))
  const paths = filesReached(
    root,
    files,
    now,
    ours.map((c) => path(c.file)),
  ).slice(0, FILES)
  const reached = namesReached(
    now,
    before,
    paths,
    ours.map((c) => [path(c.file), c.was && path(c.was)]),
  )

  // Same file, same name: the same function, before and after. A moved file keeps its functions.
  const moved = new Map(ours.map((c) => [c.file, c.was]))
  const old = (file) => (moved.has(file) ? moved.get(file) : file)
  const lines = changedLines(root, start.ref, changes)
  const only = [
    ...new Set([...reached].map((id) => slash(id.slice(root.length + 1, id.lastIndexOf('#'))))),
  ].filter((f) => usable.has(f))
  const onlyOld = [...new Set(only.map(old).filter(Boolean))]
  const oldNames = new Set(
    before.scan(onlyOld).found.flatMap(({ file, fns }) => fns.map((g) => file + '#' + keyOf(g))),
  )
  const wanted = new Set()
  const wantedOld = new Set()
  let far = 0
  const all = now
    .scan(only)
    .found.flatMap(({ file, fns }) => fns.map((g) => ({ file, g, hand: touches(lines.get(file), g) })))
  for (const { file, g, hand } of all.sort((a, b) => b.hand - a.hand)) {
    const o = old(file)
    if (hand) result.edited++
    if (!o || !oldNames.has(o + '#' + keyOf(g))) {
      if (hand) result.fresh.push({ ...g, file })
    } else if (!reached.has(path(file) + '#' + keyOf(g))) {
      if (hand) result.same.push({ now: { ...g, file }, hand, word: true }) // only comments or types changed
    } else if (hand || ++far <= FAR) {
      wanted.add(file + '#' + keyOf(g))
      wantedOld.add(o + '#' + keyOf(g))
    }
  }
  result.left = Math.max(0, far - FAR)
  if (!wanted.size) return result

  step('ask')
  const slots = [`now-${process.pid}`, `was-${process.pid}`]
  try {
    const x = await collect(now, dir, {
      only,
      slot: slots[0],
      keep: (file, g) => wanted.has(file + '#' + keyOf(g)),
    })
    const y = await collect(before, dir, {
      only: onlyOld,
      slot: slots[1],
      keep: (file, g) => wantedOld.has(file + '#' + keyOf(g)),
    })
    for (const f of y.fns) f.from = before
    await question([...x.fns, ...y.fns], dir, { lonely: () => true })
    const was = new Map(y.fns.map((f) => [f.file + '#' + keyOf(f), f]))
    const pairs = []
    for (const f of x.fns) {
      const o = was.get(old(f.file) + '#' + keyOf(f))
      const hand = touches(lines.get(f.file), f)
      const skip = !o ? 'load' : (f.skip ?? o.skip)
      if (skip) result.skipped.push({ now: f, hand, why: skip })
      else {
        // The most basic way to call it that both versions know.
        const form = f.forms.find((a) => o.forms.some((b) => a.sig === b.sig))
        if (form) pairs.push({ now: f, was: o, hand, n: form.n })
        else result.reshaped.push({ now: f, was: o, hand })
      }
    }
    step('compare')
    const examiner = crossExaminer(now, dir)
    const [near, distant] = [pairs.filter((p) => p.hand), pairs.filter((p) => !p.hand)]
    const versus = (list, exam) =>
      examiner.versus(
        list.map((p) => ({ n: p.n, fns: [p.was, p.now] })),
        exam,
      )
    const answers = new Map()
    for (const [list, exam] of [
      [near, EXAM],
      [distant, FAR_EXAM],
    ])
      (await versus(list, exam)).forEach((a, i) => answers.set(list[i], a))
    for (const p of pairs) {
      const a = answers.get(p)
      if (!a) result.skipped.push({ ...p, why: 'load' })
      else if (!a.same) (a.show?.every(onlyRounding) ? result.rounded : result.changed).push({ ...p, ...a })
      else (a.doubt ? result.unsure : result.same).push({ ...p, ...a })
    }
  } finally {
    for (const s of slots) rmSync(join(dir, s), { recursive: true, force: true })
  }
  return result
}
