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
import { collect, question, taking } from './survey.mjs'
import { keyOf } from './lift.mjs'

const FILES = 2000 // a change to a file that everybody imports can reach very far
const FAR = 200 // functions nobody edited, that use something edited
const EXAM = 1500
const FAR_EXAM = 300

// start: { ref, name } from startingPoint().
export async function diff(root, start, step = () => {}, folders) {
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
  const files = sourceFiles(root, folders)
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
  const pairs = []
  let far = 0
  const all = now
    .scan(only)
    .found.flatMap(({ file, fns }) => fns.map((g) => ({ file, g, hand: touches(lines.get(file), g) })))
  for (const { file, g, hand } of all.sort((a, b) => b.hand - a.hand)) {
    const o = old(file)
    const name = keyOf(g)
    if (hand) result.edited++
    if (!o || !oldNames.has(o + '#' + name)) {
      if (hand) result.fresh.push({ ...g, file })
    } else if (!reached.has(path(file) + '#' + name)) {
      if (hand) result.same.push({ now: { ...g, file }, hand, word: true }) // only comments or types changed
    } else if (hand || ++far <= FAR) pairs.push({ file, name, was: { file: o, name }, hand })
  }
  result.left = Math.max(0, far - FAR)
  if (!pairs.length) return result

  for (const p of await askBoth(root, now, before, pairs, { step })) {
    if (p.why) result.skipped.push(p)
    else if (p.reshaped) result.reshaped.push(p)
    else if (!p.same) (p.show?.every(onlyRounding) ? result.rounded : result.changed).push(p)
    else (p.doubt ? result.unsure : result.same).push(p)
  }
  return result
}

// Asks functions as they are now and as they were before the same questions. pairs: [{ file, name, was: { file, name },
// hand }]. Whoever has been edited by hand gets more of them. Gives the same list, with the functions in now and was, and
// what came of it: { same, doubt, show, … }, or { why } for the ones that could not be asked, or { reshaped } for the ones
// that take other things now. every: ask about every number of parameters it can be called with, and only what the one
// from before allows.
export async function askBoth(
  root,
  now,
  before,
  pairs,
  { step = () => {}, near = EXAM, far = FAR_EXAM, seed } = {},
) {
  const dir = cacheDir(root)
  const id = (x) => x.file + '#' + x.name
  const side = (list) => {
    const names = new Set(list.map(id))
    return {
      only: [...new Set(list.map((x) => x.file))],
      keep: (file, g) => names.has(file + '#' + keyOf(g)),
    }
  }
  const out = []
  step('ask')
  const slots = [`now-${process.pid}`, `was-${process.pid}`]
  try {
    const x = await collect(now, dir, { slot: slots[0], ...side(pairs) })
    const y = await collect(before, dir, { slot: slots[1], ...side(pairs.map((p) => p.was)) })
    for (const f of y.fns) f.from = before
    await question([...x.fns, ...y.fns], dir, { lonely: () => true })
    const byId = (fns) => new Map(fns.map((f) => [f.file + '#' + keyOf(f), f]))
    const [mine, theirs] = [byId(x.fns), byId(y.fns)]
    const asks = []
    for (const p of pairs) {
      const [f, o] = [mine.get(id(p)), theirs.get(id(p.was))]
      const it = { ...p, now: f ?? p, was: o ?? p.was }
      out.push(it)
      it.why = !o || !f ? 'load' : (f.skip ?? o.skip)
      // It could be asked before, and now it cannot.
      if (it.why) it.lost = Boolean(o && !o.skip)
      else if (p.every)
        for (let n = o.need; n <= o.params.length; n++)
          asks.push({ it, n, fns: [o, { ...f, params: o.params, need: o.need }] })
      else {
        // The most basic way to call it that both versions know.
        const form = f.forms.find((a) => o.forms.some((b) => taking(a.sig) === taking(b.sig)))
        if (form) asks.push({ it, n: form.n, fns: [o, f] })
        else it.reshaped = true
        // private step = 1 is private step = 2 now, or there is another class above it.
        it.classes = f.mark !== o.mark || f.first !== o.first
      }
    }
    step('compare')
    const examiner = crossExaminer(now, dir)
    // How many random questions each of them gets on top of the ones about its own code.
    const examOf = (it) => (it.every ? EXAM : it.hand ? near : far)
    for (const exam of new Set(asks.map((a) => examOf(a.it)))) {
      const list = asks.filter((a) => examOf(a.it) === exam)
      const answers = await examiner.versus(list, exam, seed)
      for (const [i, a] of answers.entries()) {
        const { it } = list[i]
        if (!a) it.why = 'load'
        // With several ways to call it, the first one that gives another answer decides.
        else if (it.same !== false) Object.assign(it, a, { asked: (it.asked ?? 0) + (a.asked ?? a.of) })
      }
      for (const { it } of list) if (it.same && it.classes) it.why = 'class'
    }
  } finally {
    for (const s of slots) rmSync(join(dir, s), { recursive: true, force: true })
  }
  return out
}
