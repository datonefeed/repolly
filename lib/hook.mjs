// For Claude Code: called after every edit, silent unless a function was written that was already there.
// Exit code 2 is how a hook tells Claude something. Any trouble of our own stays quiet: a tool that helps
// must never get in the way.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { slash, sourceFiles } from './files.mjs'
import { git } from './git.mjs'
import { load, outdated, overlay, real, VERSION } from './index.mjs'
import { isInside } from './lift.mjs'
import { cacheDir, canLock } from './lock.mjs'
import { answer, call } from './print.mjs'

const at = (f) => `${f.file}:${f.line}`
export function advice(r) {
  const out = []
  for (const { f, best, others, asked, sure, old, reach } of r.copies) {
    if (old) continue // whoever tidies up an old copy has not written a new one
    // Out of reach means nothing to import, and often apart on purpose. `repolly check` still lists it.
    if (!sure || !reach) continue
    const where = isInside(best)
      ? 'nobody can import that one alone'
      : !best.exp
        ? 'not exported'
        : reach.from
          ? `exported from "${reach.from}"`
          : 'exported'
    const more = others.length > 1 ? ` There are ${others.length} copies already.` : ''
    const todo = isInside(best)
      ? 'Use that one, or move what both of them do to a function of its own that both can call'
      : `${best.exp ? 'Import that one' : 'Export that one, import it'} and ${isInside(f) ? 'call it from here' : 'delete the new one'}`
    out.push([
      `${at(f)}#${f.name}=${best.file}#${best.name}`,
      `${f.name} in ${at(f)} does the same as ${best.name} in ${at(best)} (${where}): the same answer to ${asked.toLocaleString('en-US')} questions.${more} ${todo}, unless the two are meant to change separately.`,
    ])
  }
  for (const { f, others, same, of, aside, show } of r.nearly) {
    const [other] = others
    if (same / of < 0.9 || aside === 'own') continue
    const [ask, answers] = show[0]
    out.push([
      `${at(f)}#${f.name}~${other.file}#${other.name}`,
      `${f.name} in ${at(f)} is almost ${other.name} in ${at(other)}. They agree on ${same.toLocaleString('en-US')} of ${of.toLocaleString('en-US')} questions, but ${call(f, ask)} gives ${answer(answers[0])} here and ${answer(answers[1])} there. If that is not on purpose, use the one that was here first.`,
    ])
  }
  return out
}

// Without an index there is nothing to compare with, and an update of repolly or of Node makes the old one useless.
// Silence would look like "no copy", so say it: once for every version and repo, no matter how many worktrees it has.
// Some people open a new one for every session. Whether to run code from this repo is for the user to decide, and not
// for a hook.
function noIndex(root, file) {
  const dir = cacheDir(real(resolve(root, git(root, 'rev-parse', '--git-common-dir'))))
  const note = join(dir, `no-index-${VERSION}`)
  if (existsSync(note) || !sourceFiles(root).includes(file)) return 0
  try {
    writeFileSync(note, '', { flag: 'wx' }) // two hooks at once: only one of them gets to say it
  } catch {
    return 0
  }
  const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const why = outdated(root)
    ? 'was last run here by another version, or on another version of Node'
    : 'has not looked at this folder yet'
  process.stderr.write(
    `repolly ${why}, so it cannot notice when a function you write is there already. ` +
      `Tell the user, and offer to run \`npx -y repolly@${version} --no-open\` once, in the background. ` +
      `It runs the functions of this repo in a locked process, which takes seconds in a small repo and up to ten minutes in a very large one. ` +
      `A worktree needs a run of its own. You will not be told again.\n`,
  )
  return 2
}

export async function hook(input = readFileSync(0, 'utf8')) {
  let now
  try {
    const { tool_input: { file_path: path } = {}, cwd = process.cwd() } = JSON.parse(input)
    if (!path || !/\.[cm]?[jt]sx?$/.test(path) || !existsSync(path) || !canLock) return 0
    const top = git(dirname(path), 'rev-parse', '--show-toplevel')
    const root = real(top || cwd)
    const file = slash(relative(root, real(path)))
    const ix = load(root)
    // Without git, looking for the files could mean a walk through a whole home folder.
    if (!ix) return top ? noIndex(root, file) : 0
    const { check } = await import('./check.mjs')
    now = await overlay(ix, [file])
    const all = advice(await check(now, { files: [file] }))
    // Said once is enough. Whoever keeps a copy has a reason.
    const memory = join(ix.dir, 'told.json')
    const told = new Set(existsSync(memory) ? JSON.parse(readFileSync(memory, 'utf8')) : [])
    const id = (key) => key.replace(/:\d+#/, '#')
    const fresh = all.filter(([key]) => !told.has(id(key)))
    if (!fresh.length) return 0
    for (const [key] of fresh) told.add(id(key))
    writeFileSync(memory, JSON.stringify([...told].slice(-500)))
    process.stderr.write(
      `repolly ran the functions in ${file}:\n${fresh.map(([, text]) => `- ${text}`).join('\n')}\n`,
    )
    return 2
  } catch (e) {
    if (process.env.REPOLLY_DEBUG) console.error(e)
    return 0
  } finally {
    now?.close()
  }
}
