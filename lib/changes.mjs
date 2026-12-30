// What git says has changed.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { slash } from './files.mjs'
import { git } from './git.mjs'

// Which commit to compare with when nobody says: the last one if there are uncommitted changes,
// otherwise the point where this branch left the main one, otherwise the commit before the last.
export function startingPoint(root, asked) {
  const known = (ref) => git(root, 'rev-parse', '--verify', '--quiet', ref + '^{commit}')
  if (asked) {
    if (!known(asked)) return null
    const base = git(root, 'merge-base', asked, 'HEAD') ?? known(asked)
    return { ref: base, name: asked }
  }
  if (!known('HEAD')) return null
  // In a pull request on GitHub, what is checked out is that branch with the pull request merged into it.
  const into = process.env.GITHUB_BASE_REF
  if (into && known('HEAD^2')) return { ref: known('HEAD^1'), name: into }
  if (git(root, 'status', '--porcelain')) return { ref: known('HEAD'), name: 'the last commit' }
  const main = [
    git(root, 'symbolic-ref', '--quiet', '--short', 'refs/remotes/origin/HEAD'),
    'origin/main',
    'origin/master',
    'main',
    'master',
  ].find((r) => r && known(r))
  const base = main && git(root, 'merge-base', main, 'HEAD')
  if (base && base !== known('HEAD')) return { ref: base, name: main }
  return known('HEAD~1') ? { ref: known('HEAD~1'), name: 'the commit before' } : null
}

// Files that differ between a commit and the disk: [{ file, was }], where was is the old path, or null if it is new.
// Files that are gone come as { file: null, was }.
export function changedFiles(root, ref) {
  const out = []
  const parts = (git(root, 'diff', '--name-status', '-z', '-M', '--relative', ref) ?? '').split('\0')
  for (let i = 0; i + 1 < parts.length;) {
    const kind = parts[i++][0]
    const a = parts[i++]
    if (kind === 'R' || kind === 'C') out.push({ file: parts[i++], was: a })
    else
      out.push(
        kind === 'A' ? { file: a, was: null } : kind === 'D' ? { file: null, was: a } : { file: a, was: a },
      )
  }
  const known = new Set(out.map((c) => c.file))
  for (const f of (git(root, 'ls-files', '-o', '--exclude-standard', '-z') ?? '').split('\0'))
    if (f && !known.has(f)) out.push({ file: slash(f), was: null })
  return out
}

// Lines that were added or edited: file -> [[first, last], ...]. A new file counts as a whole.
export function changedLines(root, ref, changes) {
  const map = new Map(changes.filter((c) => c.file && !c.was).map((c) => [c.file, [[1, Infinity]]]))
  let file = null
  for (const line of (
    git(
      root,
      '-c',
      'core.quotePath=false',
      'diff',
      '-U0',
      '-M',
      '--relative',
      '--no-color',
      '--no-ext-diff',
      '--src-prefix=a/',
      '--dst-prefix=b/',
      ref,
    ) ?? ''
  ).split('\n')) {
    if (line.startsWith('+++ ')) file = line.startsWith('+++ b/') ? line.slice(6).replace(/\t$/, '') : null
    const m = file && line.match(/^@@ -\S+ \+(\d+)(?:,(\d+))? @@/)
    if (!m) continue
    const from = Number(m[1])
    const n = m[2] === undefined ? 1 : Number(m[2])
    // Lines that were only removed leave a mark between two lines.
    ;(map.get(file) ?? map.set(file, []).get(file)).push(n ? [from, from + n - 1] : [from, from + 1])
  }
  return map
}
export const touches = (lines, f) => Boolean(lines?.some(([a, b]) => a <= f.end && b >= f.line))

// The files as they were at a commit. Only the changed ones are fetched from git.
export function past(root, ref, changes, now) {
  const was = new Map() // path -> text, fetched on demand
  const gone = new Set() // did not exist yet
  for (const c of changes) {
    if (c.was) was.set(join(root, c.was), c.was)
    if (c.file && c.file !== c.was && !changes.some((d) => d.was === c.file)) gone.add(join(root, c.file))
  }
  const texts = new Map()
  const prefix = git(root, 'rev-parse', '--show-prefix') ?? ''
  return {
    read(p) {
      if (gone.has(p)) throw new Error('did not exist')
      if (!was.has(p)) return now.read(p)
      if (!texts.has(p)) texts.set(p, git(root, 'show', `${ref}:${prefix}${was.get(p)}`) ?? '')
      return texts.get(p)
    },
    isFile: (p) => !gone.has(p) && (was.has(p) || now.isFile(p)),
    differs: (p) => gone.has(p) || was.has(p),
  }
}
export const isRepo = (root) => existsSync(join(root, '.git')) || git(root, 'rev-parse', '--git-dir') !== null
