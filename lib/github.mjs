// What a pull request shows without anybody having to open a log: a note next to the line, and a page for the whole run.
// GitHub reads the notes from what a command prints and the page from a file, so this takes no token and no network.
import { appendFileSync, realpathSync } from 'node:fs'
import { join, relative } from 'node:path'
import { slash } from './files.mjs'
import { call, many, num, plainest, told } from './print.mjs'

const env = process.env
export const onGithub = () => env.GITHUB_ACTIONS === 'true'

// A new line would end the note, and the rest of it would be the next command.
const words = (s) => s.replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A')
const field = (s) => words(String(s)).replaceAll(':', '%3A').replaceAll(',', '%2C')
// The folder may be behind a symlink, like the temp folder on a Mac.
const base = (root) => {
  try {
    return realpathSync.native(env.GITHUB_WORKSPACE || root)
  } catch {
    return root
  }
}
const inRepo = (root, f) => slash(relative(base(root), join(root, f.file)))
function note(level, root, f, title, text) {
  const at = `file=${field(inRepo(root, f))},line=${field(f.line)},endLine=${field(f.end)}`
  process.stdout.write(`::${level} ${at},title=${field(title)}::${words(text)}\n`)
}
function page(lines) {
  if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n\n')
}

// Names and paths are the words of whoever wrote the pull request, so nothing in them may become a table or a link.
const code = (s) =>
  '`' +
  String(s)
    .replace(/[`\r\n]/g, '')
    .replaceAll('|', '\\|') +
  '`'
const place = (root) => (f) => {
  const path = inRepo(root, f)
  const text = code(`${path}:${f.line}`)
  if (!env.GITHUB_REPOSITORY || !env.GITHUB_SHA) return text
  const to = `${env.GITHUB_SERVER_URL ?? 'https://github.com'}/${env.GITHUB_REPOSITORY}/blob/${env.GITHUB_SHA}/`
  return `[${text}](${to}${path.split('/').map(encodeURIComponent).join('/')}#L${f.line})`
}
const fence = (lines) => {
  const ticks = '`'.repeat(
    Math.max(3, ...lines.map((l) => (l.match(/`+/g) ?? []).reduce((n, x) => Math.max(n, x.length + 1), 0))),
  )
  return [ticks + 'diff', ...lines, ticks]
}
const MOST = 40 // rows on the page

// r: from check()
export function tellCheck(root, r) {
  const at = place(root)
  const certain = r.copies.filter((c) => c.sure && !c.old)
  for (const c of certain) {
    const more = c.others.length > 1 ? ` There are ${c.others.length} of them already.` : ''
    note(
      'error',
      root,
      c.f,
      'This function already exists',
      `${c.f.name} does the same as ${c.best.name} in ${c.best.file}:${c.best.line}: the same answer to ${num(c.asked)} questions.${more}\n` +
        `If there is a reason for having both, say so above this one: // repolly-ignore: <why>`,
    )
  }
  for (const q of r.nearly) {
    const [ask, answers] = plainest(q.show)
    const [own, other] = told(answers)
    const first = q.others[0]
    note(
      'warning',
      root,
      q.f,
      `Almost ${first.name}, but not quite`,
      `${call(q.f, ask)} gives ${own} here, and ${other} in ${first.file}:${first.line}. They agree on ${num(q.same)} of ${num(q.of)} questions.`,
    )
  }
  const out = []
  if (certain.length)
    out.push(
      `### ${many(certain.length, 'new function')} ${certain.length > 1 ? 'were' : 'was'} there already`,
      '',
      '| New | Does the same as | Questions |',
      '|---|---|--:|',
      ...certain
        .slice(0, MOST)
        .map(
          (c) => `| ${code(c.f.name)} ${at(c.f)} | ${code(c.best.name)} ${at(c.best)} | ${num(c.asked)} |`,
        ),
    )
  if (certain.length > MOST) out.push('', `And ${certain.length - MOST} more.`)
  if (r.nearly.length) {
    out.push('', `### ${many(r.nearly.length, 'function is', 'functions are')} almost there already`, '')
    for (const q of r.nearly.slice(0, MOST)) {
      const [ask, answers] = plainest(q.show)
      const [own, other] = told(answers)
      out.push(
        `${code(q.f.name)} ${at(q.f)} and ${code(q.others[0].name)} ${at(q.others[0])}`,
        '',
        ...fence([`  ${call(q.f, ask)}`, `- ${other}`, `+ ${own}`]),
        '',
      )
    }
  }
  if (!out.length && r.asked)
    out.push(`${many(r.asked, 'new or changed function')}, none of them was there already.`)
  if (out.length) page(out)
}

// r: from diff(), start: from startingPoint()
export function tellDiff(root, r, start) {
  const at = place(root)
  for (const x of r.changed) {
    const [q, both] = x.show[0]
    const [was, now] = told(both)
    note(
      'notice',
      root,
      x.now,
      x.hand ? 'This gives another answer now' : 'This gives another answer now, although nobody edited it',
      `${call(x.now, q)}\nbefore: ${was}\nnow: ${now}`,
    )
  }
  const out = []
  if (r.changed.length) {
    out.push(
      `### ${many(r.changed.length, 'function gives', 'functions give')} other answers than at ${code(start.name)}`,
      '',
    )
    for (const x of r.changed.slice(0, MOST)) {
      out.push(`${code(x.now.name)} ${at(x.now)}${x.hand ? '' : ', not edited but it uses what was'}`, '')
      const lines = x.show.slice(0, 2).flatMap(([q, both]) => {
        const [was, now] = told(both)
        return [`  ${call(x.now, q)}`, `- ${was}`, `+ ${now}`]
      })
      out.push(...fence(lines), '')
    }
    if (r.changed.length > MOST) out.push(`And ${r.changed.length - MOST} more.`, '')
  }
  const same = r.same.filter((x) => x.hand).length
  if (same)
    out.push(`${many(same, 'edited function')} still ${same === 1 ? 'gives' : 'give'} the same answers.`)
  if (r.unsure.length)
    out.push(
      '',
      `${many(r.unsure.length, 'function')} gave the same answers too, but some of the code did not get to say anything: ${r.unsure
        .slice(0, 12)
        .map((x) => code(x.now.name))
        .join(', ')}${r.unsure.length > 12 ? ' …' : ''}`,
    )
  if (out.length) page(out)
}
