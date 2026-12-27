// For Claude Code: called after every edit, silent unless a function was written that was already there.
// Exit code 2 is how a hook tells Claude something. Any trouble of our own stays quiet: a tool that helps
// must never get in the way.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { slash } from './files.mjs'
import { git } from './git.mjs'
import { load, overlay, real } from './index.mjs'
import { canLock } from './lock.mjs'
import { answer, call } from './print.mjs'

const at = (f) => `${f.file}:${f.line}`
export function advice(r) {
  const out = []
  for (const { f, best, others, asked, sure } of r.copies) {
    if (!sure) continue
    const more = others.length > 1 ? ` There are ${others.length} copies already.` : ''
    out.push([
      `${at(f)}#${f.name}=${best.file}#${best.name}`,
      `${f.name} in ${at(f)} does the same as ${best.name} in ${at(best)}${best.exp ? ' (exported)' : ' (not exported)'}: the same answer to ${asked.toLocaleString('en-US')} questions.${more} ${best.exp ? 'Import that one and delete the new one' : 'Export that one, import it and delete the new one'}, unless the two are meant to change separately.`,
    ])
  }
  for (const { f, others, same, of, aside, show } of r.nearly) {
    const [other] = others
    if (same / of < 0.9 || aside === 'own') continue
    const [ask, answers] = show[0]
    out.push([
      `${at(f)}#${f.name}~${other.file}#${other.name}`,
      `${f.name} in ${at(f)} is almost ${other.name} in ${at(other)}. They agree on ${same.toLocaleString('en-US')} of ${of.toLocaleString('en-US')} questions, but ${call(f.name, ask)} gives ${answer(answers[0])} here and ${answer(answers[1])} there. If that is not on purpose, use the one that was here first.`,
    ])
  }
  return out
}

export async function hook(input = readFileSync(0, 'utf8')) {
  let now
  try {
    const { tool_input: { file_path: path } = {}, cwd = process.cwd() } = JSON.parse(input)
    if (!path || !/\.[cm]?[jt]sx?$/.test(path) || !existsSync(path) || !canLock) return 0
    const root = real(git(dirname(path), 'rev-parse', '--show-toplevel') || cwd)
    const ix = load(root)
    if (!ix) return 0 // nobody has run repolly here yet
    const file = slash(relative(root, real(path)))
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
