// Everything repolly knows about a repo, kept in a cache folder outside the repo.
import { createHash } from 'node:crypto'
import {
  existsSync,
  readdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { rivals, textReader, worthALook } from './apart.mjs'
import { crossExaminer } from './cross.mjs'
import { jsonFiles, sourceFiles } from './files.mjs'
import { git } from './git.mjs'
import { cacheDir, running } from './lock.mjs'
import { scanner } from './scan.mjs'
import { byAnswer, collect, forms, question, shared } from './survey.mjs'

// Other questions give other fingerprints, so an index made by another version is of no use. Files that only
// deal with showing or searching do not matter.
const SHOWS =
  /^(cli|report|print|hook|keep|reach|find|check|unasked|same|diff|changes|graph|git|github|ignore|fix\w*|known)\.mjs$/
export const VERSION = (() => {
  // Another Node knows other currencies and other names for the months.
  const hash = createHash('md5').update(process.versions.v8 + process.versions.icu)
  for (const folder of ['../engine/', './']) {
    const at = new URL(folder, import.meta.url)
    for (const f of readdirSync(at).sort())
      if (!SHOWS.test(f)) hash.update(readFileSync(new URL(f, at), 'utf8').replaceAll('\r\n', '\n'))
  }
  return hash.digest('hex').slice(0, 12)
})()
// Bundlers and Node work with real paths, so a repo behind a symlink (like /tmp on a Mac) needs its real path too.
export const real = (root) => realpathSync.native(resolve(root))
const stamp = (root, file) => {
  try {
    const s = statSync(join(root, file))
    return `${s.size}-${Math.round(s.mtimeMs)}`
  } catch {
    return null
  }
}
const inside = (root, file) => {
  try {
    return createHash('md5')
      .update(readFileSync(join(root, file)))
      .digest('base64url')
      .slice(0, 12)
  } catch {
    return ''
  }
}
const stamps = (root, folders) =>
  Object.fromEntries(
    sourceFiles(root, folders)
      .map((f) => [f, stamp(root, f)])
      .filter(([, s]) => s),
  )
// Whoever checks out a repo again gets the same files with new dates, and on GitHub that is every single time. So when only
// the date is new, we look inside.
const isAsBefore = (ix, file, now) => {
  const [size, date, text] = ix.files[file]?.split(' ') ?? []
  if (!size) return false
  return now === `${size}-${date}` || (now.startsWith(size + '-') && text === inside(ix.root, file))
}

// Is there an index, only one that another version of repolly made, or on another Node?
export function outdated(root) {
  return existsSync(join(cacheDir(real(root)), 'index.json')) && !load(root)
}
export function load(root) {
  const file = join(cacheDir(real(root)), 'index.json')
  if (!existsSync(file)) return null
  try {
    const ix = JSON.parse(readFileSync(file, 'utf8'))
    if (ix.version !== VERSION || !existsSync(join(ix.dir, ix.slot))) return null
    for (const f of ix.fns) forms(f).forEach(({ sig }, k) => (f.forms[k].sig = sig))
    return ix
  } catch {
    return null
  }
}

// Every run bundles into a folder of its own, so that two at once do not mix. The folder before this one stays as
// well: somebody may still be asking the functions in it.
function tidyUp(dir, slot, before) {
  for (const f of readdirSync(dir)) {
    const pid = Number(/^main-(\d+)-/.exec(f)?.[1])
    if (f === 'main' || (pid && f !== slot && f !== before && !running(pid)))
      rmSync(join(dir, f), { recursive: true, force: true })
  }
}
// step(name, done, all) is called while the work goes on.
export async function build(root, step = () => {}, folders) {
  root = real(root)
  const started = performance.now()
  const dir = cacheDir(root)
  step('read')
  // Before anything else reads them, so that a file somebody saves in the meantime counts as changed later on.
  const files = Object.fromEntries(
    Object.entries(stamps(root, folders)).map(([f, s]) => [f, `${s.replace('-', ' ')} ${inside(root, f)}`]),
  )
  const s = scanner(root)
  const slot = `main-${process.pid}-${Date.now().toString(36)}`
  const x = await collect(s, dir, { slot, only: Object.keys(files) })
  const many = shared(x.fns)
  await question(x.fns, dir, { lonely: (form) => !many(form), tick: (n, all) => step('ask', n, all) })
  x.fns.forEach((f, i) => (f.i = i))
  const fns = x.fns.filter((f) => !f.skip).map(({ skip: _, ...f }) => f)
  const because = (why) => x.fns.filter((f) => f.skip === why).length
  const left = { async: because('async'), outside: because('outside'), ...x.left }
  left.other = x.named - fns.length - Object.values(left).reduce((a, b) => a + b, 0)
  const by = new Map(fns.map((f) => [f.i, f]))
  const examiner = crossExaminer(s, dir)
  step('compare')
  const { flocks, maybe, apart, asked } = await examiner.cross(byAnswer(fns))
  step('names')
  const text = textReader(root)
  const others = await examiner.compare(rivals(fns, { by, flocks: [...flocks, ...maybe], apart, text }))
  const differ = worthALook([...apart, ...others], by, flocks, text).map((q) => {
    const uses = examiner.unlike(q.versions.map((v) => by.get(v[0])))
    return uses ? { ...q, uses } : q
  })
  const ix = {
    version: VERSION,
    folders,
    root,
    dir,
    slot,
    remote:
      git(root, 'remote', 'get-url', 'origin')?.match(/github\.com[:/]([^/]+\/[^/]+?)(\.git)?$/)?.[1] ?? null,
    sha: git(root, 'rev-parse', 'HEAD'),
    at: new Date().toISOString(),
    files,
    count: { files: x.files, named: x.named, askable: x.total, ran: fns.length, asked, left },
    fns,
    flocks,
    maybe,
    apart: differ,
  }
  ix.ms = Math.round(performance.now() - started)
  // Two runs at once must not mix their files.
  const temp = join(dir, `index-${process.pid}.json`)
  const file = join(dir, 'index.json')
  // What a function takes is in there already, so its signature need not be. In VS Code that was half of it all.
  const short = ({ forms, ...f }) => ({ ...f, forms: forms.map(({ sig: _, ...form }) => form) })
  writeFileSync(temp, JSON.stringify({ ...ix, fns: fns.map(short) }))
  const before = existsSync(file) && /"slot":"([^"]+)"/.exec(readFileSync(file, 'utf8'))?.[1]
  renameSync(temp, file)
  tidyUp(dir, slot, before)
  return ix
}

// Has nothing changed that a run looks at? Then there is no need for another one.
export function upToDate(ix) {
  const now = stamps(ix.root, ix.folders)
  const began = Date.parse(ix.at) - ix.ms
  return (
    Object.keys(now).length === Object.keys(ix.files).length &&
    Object.keys(now).every((f) => isAsBefore(ix, f, now[f])) &&
    !jsonFiles(ix.root).some((f) => statSync(join(ix.root, f), { throwIfNoEntry: false })?.mtimeMs > began)
  )
}

// The index plus whatever changed on disk since it was made. Nothing is written back.
export async function overlay(ix, extra = []) {
  const now = stamps(ix.root, ix.folders)
  const changed = Object.keys(now).filter((f) => !isAsBefore(ix, f, now[f]))
  const only = [...new Set([...changed, ...extra.filter((f) => stamp(ix.root, f))])]
  const gone = new Set([...only, ...Object.keys(ix.files).filter((f) => !now[f])])
  const s = scanner(ix.root)
  const old = ix.fns.filter((f) => !gone.has(f.file))
  const slot = `edit-${process.pid}`
  const x = only.length ? await collect(s, ix.dir, { only, slot }) : { fns: [] }
  const next = Math.max(-1, ...ix.fns.map((f) => f.i)) + 1
  x.fns.forEach((f, i) => (f.i = next + i))
  const many = shared([...old, ...x.fns])
  // An old function that was the only one to take such things has company now, and needs its fingerprint after all.
  const sigs = new Set(x.fns.flatMap((f) => f.forms.map((form) => form.sig)))
  const late = old.filter((f) => f.forms.some((form) => !form.fp && sigs.has(form.sig)))
  for (const f of late) for (const form of f.forms) if (!form.fp && sigs.has(form.sig)) delete form.fp
  await question([...x.fns, ...late], ix.dir, { lonely: (form) => !many(form) })
  const fresh = x.fns.filter((f) => !f.skip)
  return {
    ix,
    scanner: s,
    changed: only,
    fresh: new Set(fresh),
    skipped: x.fns.filter((f) => f.skip),
    fns: [...old.filter((f) => !f.skip), ...fresh],
    close: () => rmSync(join(ix.dir, slot), { recursive: true, force: true }),
  }
}
