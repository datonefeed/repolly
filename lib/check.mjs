// Did somebody just write a function that was already there?
import { rivals, textReader, worthALook } from './apart.mjs'
import { changedFiles, changedLines, past, startingPoint, touches } from './changes.mjs'
import { crossExaminer } from './cross.mjs'
import { comments, says } from './ignore.mjs'
import { keep } from './keep.mjs'
import { keyOf } from './lift.mjs'
import { drifted } from './print.mjs'
import { reach } from './reach.mjs'
import { scanner as readerOf } from './scan.mjs'
import { byAnswer } from './survey.mjs'
import { unasked } from './unasked.mjs'

// Which of these functions somebody has only edited: the same name in the same file, at the commit we compare with.
function thereBefore(root, start, scanner, fns) {
  const changes = start ? changedFiles(root, start.ref) : []
  const was = new Map(changes.filter((c) => c.file).map((c) => [c.file, c.was]))
  const old = [...new Set(fns.map((f) => was.get(f.file)).filter(Boolean))]
  if (!old.length) return () => false
  const { found } = readerOf(root, past(root, start.ref, changes, scanner.tree), scanner.mods).scan(old)
  const names = new Set(found.flatMap(({ file, fns }) => fns.map((g) => file + '#' + keyOf(g))))
  return (f) => names.has(`${was.get(f.file)}#${keyOf(f)}`)
}

// now: from overlay(). files: only look at these, or at everything that changed. since: a commit or branch.
// silent: also list what nobody could ask.
export async function check(now, { files, since, silent } = {}) {
  const { ix, fns, scanner } = now
  const start = startingPoint(ix.root, since)
  let mine
  let lines = null
  if (start) {
    lines = changedLines(ix.root, start.ref, changedFiles(ix.root, start.ref))
    mine = fns.filter((f) => (!files || files.includes(f.file)) && touches(lines.get(f.file), f))
  } else mine = fns.filter((f) => files?.includes(f.file))
  const result = { from: start, asked: mine.length, copies: [], nearly: [], silent: [] }
  // Somebody has thought about this one already, see ignore.mjs.
  const above = comments(ix.root)
  mine = mine.filter((f) => {
    const c = above(f)
    if (c && !says(c)) result.silent.push(`${f.file}:${c.line}`)
    return !c || !says(c)
  })
  result.onPurpose = result.asked - mine.length
  if (silent) {
    const looked = files ?? (lines ? [...lines.keys()] : [])
    result.notAsked = unasked(scanner, looked, {
      lines,
      asked: fns,
      skipped: now.skipped,
      folders: ix.folders,
    })
  }
  if (!mine.length) return result
  const edited = thereBefore(ix.root, start, scanner, mine)

  const examiner = crossExaminer(scanner, ix.dir)
  const by = new Map(fns.map((f) => [f.i, f]))
  const groups = byAnswer(fns).filter((g) => g.fns.some((f) => mine.includes(f)))
  const { flocks, maybe, apart } = await examiner.cross(groups)
  const done = new Set()
  const near = reach(ix.root, scanner)
  for (const g of [...flocks, ...maybe]) {
    const all = [...g.fns, ...(g.also ?? [])].map((i) => by.get(i))
    for (const f of all.filter((f) => mine.includes(f))) {
      if (done.has(f)) continue
      const others = all.filter((o) => o !== f && !(mine.includes(o) && done.has(o)))
      if (!others.length) continue
      done.add(f)
      const close = (o) => near(f.file, o)
      const best = keep(others, close)
      result.copies.push({
        f,
        others,
        best,
        reach: close(best), // null: this file cannot use any of them
        asked: g.asked,
        sure: g.sure && g.fns.includes(f.i),
        old: edited(f), // it was here before, so this is no news
        show: g.show,
        doubt: g.doubt ?? 'branches',
        why: g.why,
      })
    }
  }
  const left = mine.filter((f) => !done.has(f))
  const names = new Set(left.map((f) => f.name))
  const text = textReader(ix.root)
  const others = await examiner.compare(
    rivals(
      fns.filter((f) => names.has(f.name)),
      { by, flocks: [...flocks, ...maybe], apart, text },
    ),
  )
  for (const q of drifted(worthALook([...apart, ...others], by, [...flocks, ...maybe], text), by)) {
    const at = q.versions.findIndex((v) => v.some((i) => left.includes(by.get(i))))
    if (at < 0) continue
    const f = by.get(q.versions[at].find((i) => left.includes(by.get(i))))
    const rest = q.versions.filter((_, k) => k !== at).map((v) => v.map((i) => by.get(i)))
    result.nearly.push({
      f,
      others: rest.flat(),
      same: q.same,
      of: q.of,
      aside: q.aside,
      show: q.show.map(([ask, a]) => [ask, [a[at], ...a.filter((_, k) => k !== at)]]),
    })
  }
  return result
}
