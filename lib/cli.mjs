// The command line. Everything it prints can also be had as JSON with --json.
import { spawn } from 'node:child_process'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { startingPoint } from './changes.mjs'
import { isInside, slash } from './files.mjs'
import { git } from './git.mjs'
import { onGithub, tellCheck, tellDiff } from './github.mjs'
import { respect } from './ignore.mjs'
import { build, load, overlay, real, upToDate } from './index.mjs'
import { keep } from './keep.mjs'
import { cacheDir, cacheHome, canLock, CannotLock, network } from './lock.mjs'
import {
  answer,
  byWord,
  call,
  drifted,
  leftOut,
  many,
  num,
  onlyOrder,
  onlyRounding,
  plainest,
  sorts,
  told,
} from './print.mjs'
import { REASON } from './unasked.mjs'

const HOME = 'https://github.com/datonefeed/repolly'
const HELP = `repolly runs the functions in your repo and compares their answers.

  repolly [folder]            copies of the same function, and copies that drifted apart
  repolly diff [branch]       which answers changed, not which lines
  repolly find <in...> <out>  is there a function that does this already?
  repolly check [file...]     did you just write a function that was there already?
  repolly same <a> <b>        do these two do the same? (name, file:name or file:line)
  repolly show <name>         a function, its copies, and which one to keep
  repolly fix [name|folder]   take the copies out, and check that no answer changes

  --and       give another input and output example (find, repeatable)
  --json      print data instead of text
  --no-open   do not open the page with the results
  --since     compare with this branch or commit (check, diff)
  --include NAME  scan a normally skipped folder name (repeatable)
  --exclude NAME  skip a folder name at any depth (repeatable)
  --fresh     ask everybody again, even if nothing has changed
  --dry-run   go through with it, but write nothing (fix)
  --force     also touch files with changes that are not committed (fix)

JavaScript and TypeScript. Code only runs in a locked process, and nothing leaves this computer.
`

const tty = () => Boolean(process.stdout.isTTY) && !process.env.NO_COLOR
const paint = (n) => (s) => (tty() ? `\x1b[${n}m${s}\x1b[0m` : String(s))
const [bold, dim, red, green, yellow, blue] = [1, 2, 31, 32, 33, 36].map(paint)
const say = (s = '') => process.stdout.write(s + '\n')
const at = (f) => `${f.file}:${f.line}`
const width = () => Math.max(60, Math.min(process.stdout.columns || 100, 140))
const cut = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s)
class Stop extends Error {}

// One line that rewrites itself while the work goes on. Only for people, never in a pipe.
const STEPS = {
  read: 'Reading the code',
  ask: 'Asking every function',
  compare: 'Cross-examining the ones that agree',
  names: 'Asking namesakes',
  plan: 'Looking for the best place for each of them',
  types: 'Asking TypeScript',
}
function progress(quiet) {
  const on = process.stderr.isTTY && !quiet
  let last = ''
  const write = (s) => {
    if (s === last) return
    last = s
    process.stderr.write(`\r\x1b[K${s}`)
  }
  return {
    step: (name, n, all) =>
      on && write(`  ${STEPS[name] ?? name}${all ? `  ${Math.floor((100 * n) / all)}%` : ''}`),
    end: () => on && write(''),
  }
}

const topOf = (dir) => git(dir, 'rev-parse', '--show-toplevel') || dir
function folder(given) {
  const dir = resolve(given ?? topOf(process.cwd()))
  if (!existsSync(dir) || !statSync(dir).isDirectory()) throw new Stop(`There is no folder ${given}.`)
  return real(dir)
}
// The index, made first if there is none, plus what changed since.
async function current(root, { json, extra } = {}) {
  const p = progress(json)
  let ix = load(root)
  if (!ix) {
    if (!json) process.stderr.write('First time here, so this takes a little longer.\n')
    ix = await build(root, p.step)
  }
  const now = await overlay(ix, extra)
  p.end()
  return now
}

const plain = (f, extra) => ({ name: f.name, file: f.file, line: f.line, exported: Boolean(f.exp), ...extra })
const examples = (show, f) => show.map(([q, a]) => ({ call: call(f, q), answers: told([a].flat()) }))

// ---------------------------------------------------------------- repolly
function counts(fns) {
  const n = new Map()
  for (const f of fns) n.set(f.name, (n.get(f.name) ?? 0) + 1)
  return [...n].sort((a, b) => b[1] - a[1])
}
function listNames(fns, room) {
  const all = counts(fns)
  let out = ''
  for (const [i, [name, n]] of all.entries()) {
    const next = (out ? ', ' : '') + name + (n > 1 && all.length > 1 ? ` ×${n}` : '')
    if (out && out.length + next.length > room) return `${out} ${dim(`+${all.length - i} more`)}`
    out += next
  }
  return out
}

export function summary(ix, same = false) {
  const by = new Map(ix.fns.map((f) => [f.i, f]))
  const { count, flocks } = ix
  const all = drifted(ix.apart, by)
  const apart = all.filter((q) => !q.aside)
  const aside = all.length - apart.length
  const copies = flocks.reduce((n, g) => n + g.copies, 0)
  const secs = Math.max(1, Math.round(ix.ms / 1000))
  const time = secs < 100 ? many(secs, 'second') : `${(secs / 60).toFixed(1).replace('.0', '')} minutes`
  say()
  if (!count.ran) {
    say(`  Read ${many(count.files, 'file')} and found no function that can be asked.`)
    say(
      dim(
        '  repolly runs top-level JavaScript and TypeScript functions that take something and give something back.',
      ),
    )
    return
  }
  // The first round is not counted, and in a small repo there may be no other.
  say(
    count.asked
      ? `  ${many(count.ran, 'function')} answered ${num(count.asked)} questions in ${time}.`
      : `  Asked ${many(count.ran, 'function')} in ${time}.`,
  )
  if (leftOut(count)) say(dim(`  ${leftOut(count)}`))
  if (same) say(dim('  Nothing has changed since, so nobody was asked again. --fresh asks everybody.'))
  say()
  if (!copies && !apart.length) {
    say(`  ${green('No two of them do the same.')} That is rare.`)
    if (aside)
      say(
        dim(
          `  ${many(aside, 'group')} come${aside === 1 ? 's' : ''} close. The page shows where they differ.\n`,
        ),
      )
    return leftAlone(ix)
  }
  if (copies) {
    say(
      `  ${bold(yellow(num(copies)))} ${copies === 1 ? 'is a copy' : 'are copies'}: same answer as another function, every time.`,
    )
    say()
    for (const g of flocks.slice(0, 8))
      say(
        `  ${yellow(String(g.fns.length).padStart(4) + '×')}  ${listNames(
          g.fns.map((i) => by.get(i)),
          width() - 24,
        )}`,
      )
    if (flocks.length > 8) say(dim(`         and ${many(flocks.length - 8, 'more flock')}`))
    say()
  }
  if (apart.length) {
    say(
      `  ${bold(red(num(apart.length)))} ${apart.length === 1 ? 'function comes' : 'functions come'} in versions that no longer agree:`,
    )
    say()
    for (const q of apart.slice(0, 6)) {
      const [ask, answers] = plainest(q.show)
      const first = by.get(q.versions[0][0])
      const room = width() - 14
      say(`  ${bold(cut(call(first, ask), room))}`)
      byWord(q.versions, answers)
        .slice(0, 3)
        .forEach(([said, fns], k) => {
          const where = fns.length > 1 ? `${fns.length} places` : at(by.get(fns[0]))
          const text = [green, red, blue][k](cut(said, room))
          // Never cut an answer short to make room for a path: the end may be where they differ.
          if (said.length + where.length + 6 <= room) return say(`      ${text}  ${dim(where)}`)
          say(`      ${text}`)
          say(`        ${dim(where)}`)
        })
    }
    if (apart.length > 6) say(dim(`      and ${apart.length - 6} more`))
    say()
  }
  if (aside)
    say(
      dim(
        `  ${num(aside)} more differ${aside === 1 ? 's' : ''} as well, but that is rarely a mistake. The page has them at the end.\n`,
      ),
    )
  leftAlone(ix)
}
// What a comment above a function has to do with it, see ignore.mjs.
function leftAlone({ onPurpose, silent }) {
  if (onPurpose)
    say(
      dim(
        `  ${many(onPurpose, 'function was', 'functions were')} left out, because of a comment above ${onPurpose === 1 ? 'it' : 'them'}: repolly-ignore.\n`,
      ),
    )
  for (const place of silent ?? [])
    say(`  ${yellow('repolly-ignore')} in ${place} does not say why, so it does not count.\n`)
}
function asData(ix) {
  const by = new Map(ix.fns.map((f) => [f.i, f]))
  const apart = drifted(ix.apart, by)
  const [likely, rarely] = [apart.filter((q) => !q.aside), apart.filter((q) => q.aside)]
  const flock = (g) => {
    const fns = g.fns.map((i) => by.get(i))
    return {
      certain: g.sure,
      questions: g.asked,
      writtenIn: g.ways,
      keep: plain(keep(fns)),
      functions: fns.map((f) => plain(f)),
      ...(g.also && { probably: g.also.map((i) => plain(by.get(i))) }),
      ...(g.wraps && { wrappers: g.wraps.map((i) => plain(by.get(i))) }),
      examples: examples(g.show, fns[0]),
    }
  }
  const versions = (q) => ({
    agree: `${q.same} of ${q.of}`,
    versions: q.versions.map((v) => v.map((i) => plain(by.get(i)))),
    // What each of them uses that the others do not. When they are written the same, then the reason is in there.
    ...(q.uses && { uses: q.uses }),
    examples: examples(q.show, by.get(q.versions[0][0])),
  })
  return {
    folder: ix.root,
    commit: ix.sha,
    counts: {
      ...ix.count,
      copies: ix.flocks.reduce((n, g) => n + g.copies, 0),
      flocks: ix.flocks.length,
      drifted: likely.length,
      variants: rarely.length,
      ...(ix.onPurpose && { onPurpose: ix.onPurpose }),
    },
    flocks: ix.flocks.map(flock),
    maybe: ix.maybe.map(flock),
    drifted: likely.map(versions),
    // They differ as well, but that is rarely a mistake.
    variants: rarely.map(versions),
  }
}
function show(url) {
  const [cmd, ...args] =
    process.platform === 'darwin'
      ? ['open', url]
      : process.platform === 'win32'
        ? ['cmd', '/c', 'start', '""', url]
        : ['xdg-open', url]
  const p = spawn(cmd, args, { stdio: 'ignore', detached: true })
  p.on('error', () => {})
  p.unref()
}
const hasScreen = () =>
  process.stdout.isTTY &&
  !process.env.CI &&
  !process.env.SSH_CONNECTION &&
  (process.platform !== 'linux' || process.env.DISPLAY || process.env.WAYLAND_DISPLAY)

// The page begins with a question to everybody. What they said is kept, so that opening it again takes no time.
async function hello(ix) {
  const file = join(ix.dir, 'hello.json')
  try {
    const old = JSON.parse(readFileSync(file, 'utf8'))
    if (old.at === ix.at) return old.said
  } catch {}
  try {
    const { hear } = await import('./find.mjs')
    const said = await hear({ fns: ix.fns, ix }, 'Hello, World!')
    writeFileSync(file, JSON.stringify({ at: ix.at, said }))
    return said
  } catch {
    return [] // then it begins without one
  }
}
async function scan([given], { json, open, fresh, include, exclude }) {
  const root = folder(given)
  const p = progress(json)
  const before = fresh ? null : load(root)
  const folders = include || exclude ? { include, exclude } : undefined
  const same = before && JSON.stringify(before.folders) === JSON.stringify(folders) && upToDate(before)
  const ix = respect(same ? before : await build(root, p.step, folders))
  p.end()
  if (json) {
    say(JSON.stringify(asData(ix), null, 2))
    return 0
  }
  summary(ix, same)
  if (ix.flocks.length || ix.apart.length) {
    const { report } = await import('./report.mjs')
    const file = report(ix, join(ix.dir, 'repolly.html'), await hello(ix))
    // As a link, because a click on a path opens the page in an editor.
    const link = pathToFileURL(file).href
    if (open && hasScreen()) {
      say(`  See the code side by side: ${link}`)
      show(file)
    } else say(`  Open this page in a browser to see the code side by side:\n  ${link}`)
  }
  if (!network)
    say(
      dim(
        '  Your code had no fetch and no sockets to use. With Node 25 or newer, Node itself closes the network too.',
      ),
    )
  if (process.stdout.isTTY && firstTime())
    say(dim(`  If this found something, a star helps others find it: ${HOME}`))
  say()
  return 0
}
function firstTime() {
  const file = join(cacheHome(), 'seen')
  if (existsSync(file)) return false
  try {
    writeFileSync(file, '')
  } catch {}
  return true
}

// ---------------------------------------------------------------- repolly find
async function findIt(_, { json }, tokens) {
  const examples = [[]]
  // Only split at options. A literal --and after -- is still an input.
  for (const token of tokens) {
    if (token.kind === 'option' && token.name === 'and') examples.push([])
    if (token.kind === 'positional') examples.at(-1).push(token.value)
  }
  examples[0].shift() // the find command
  if (examples.some((example) => example.length < 2))
    throw new Stop('Give an input and output for each example: repolly find Hello hello --and World world')
  const { findExamples } = await import('./find.mjs')
  const now = await current(folder(), { json })
  try {
    const r = await findExamples(now, examples)
    const matched = new Set(r.hits.map((h) => h.f))
    const flock = new Map(now.ix.flocks.flatMap((g) => g.fns.map((i) => [i, g])))
    // One line per flock: the copy worth using.
    const seen = new Set()
    const hits = []
    for (const h of r.hits) {
      const g = flock.get(h.f.i)
      if (g && seen.has(g)) continue
      seen.add(g)
      const all = g ? g.fns.map((i) => now.fns.find((f) => f.i === i)).filter(Boolean) : [h.f]
      const choices = examples.length === 1 ? all : all.filter((f) => matched.has(f))
      hits.push({ ...h, f: keep(choices), copies: choices.length - 1 })
    }
    const exact = hits.filter((h) => h.exact)
    if (json) {
      say(
        JSON.stringify(
          {
            asked: r.asked,
            hits: hits.slice(0, 20).map((h) =>
              plain(h.f, {
                exact: h.exact,
                examples: h.examples?.map(({ q, out }) => ({
                  call: call(h.f.name, q),
                  answer: answer({ v: out }),
                })),
                copies: h.copies,
                call: call(h.f, h.q),
                answer: answer({ v: h.out }),
              }),
            ),
          },
          null,
          2,
        ),
      )
      return exact.length ? 0 : 1
    }
    say()
    if (!r.asked) {
      say('  No function takes something like that.')
      return 1
    }
    say(
      exact.length
        ? `  ${many(exact.length, 'function does', 'functions do')} exactly that.`
        : `  Asked ${many(r.asked, 'function')}. None gives exactly that.`,
    )
    say()
    // Whoever has three to choose from does not need the ones that come close.
    const near = hits.filter((h) => !h.exact).slice(0, exact.length > 2 ? 0 : exact.length ? 2 : 5)
    for (const h of [...exact.slice(0, 6), ...near])
      say(
        `  ${h.exact ? green('=') : yellow('~')} ${bold(call(h.f, h.q))}${h.exact ? '' : ` ${dim('gives')} ${answer({ v: h.out })}`}\n    ${at(h.f)}${dim(h.f.exp ? '  exported' : '  not exported')}${h.copies ? dim(`, ${many(h.copies, 'copy', 'copies')} elsewhere`) : ''}`,
      )
    if (exact.length > 6) say(dim(`    and ${exact.length - 6} more`))
    say()
    return exact.length ? 0 : 1
  } finally {
    now.close()
  }
}

// ---------------------------------------------------------------- repolly check
const inside = (root, files) => files.map((f) => slash(relative(root, real(resolve(f)))))
// Why the same answers are not enough to be certain.
const unsure = (doubt, why = []) =>
  ({
    branches: `But part of the code never ran${why.length ? `: ${cut(why[0].replace(/\s+/g, ' '), 70)}` : ''}.`,
    state: 'But at least one of them depends on something that can change between calls.',
    blind: 'But some of the answers cannot be looked into, like a function that is handed back.',
    types: 'But they also take something that could not be made up here.',
    words: 'But they know too many words, or a limit that is too far away, to ask about all of it.',
    quiet: 'But they said the same thing to every question, so there was little to compare.',
  })[doubt] ?? ''
export function explain(r, quiet) {
  const out = []
  for (const c of r.copies) {
    out.push(
      `  ${bold(c.f.name)} (${at(c.f)}) ${c.old ? 'still ' : ''}${c.sure ? (c.old ? yellow : red)('does the same as') : yellow('seems to do the same as')} ${many(c.others.length, c.old ? 'other function' : 'function', c.old ? 'other functions' : undefined)} already here:`,
    )
    const list = [c.best, ...c.others.filter((o) => o !== c.best)]
    for (const o of list.slice(0, 4)) out.push(`    ${o.name}  ${at(o)}${o.exp ? dim('  exported') : ''}`)
    if (list.length > 4) out.push(dim(`    and ${list.length - 4} more`))
    if (!c.reach) out.push(dim('    This file cannot import any of them: they belong to other packages.'))
    out.push(dim(`    ${num(c.asked)} questions, the same answer every time.`))
    if (!c.sure) out.push(dim(`    ${unsure(c.doubt, c.why)} Read both before deciding.`))
  }
  for (const q of r.nearly) {
    const [ask, answers] = plainest(q.show)
    out.push(
      `  ${bold(q.f.name)} (${at(q.f)}) ${yellow('is almost')} ${q.others[0].name} (${at(q.others[0])}). They differ here:`,
    )
    const [own, other] = told(answers)
    out.push(`    ${call(q.f, ask)} gives ${own}, the other one ${other}`)
  }
  return quiet ? out.map((s) => s.trimStart()) : out
}
// What nobody could ask. Whoever reads "none of them a copy" has to know about these.
function silent(list) {
  if (!list.length) return []
  const shown = list.slice(0, 6).map((f) => `${f.name} (${REASON[f.why]})`)
  const more = list.length > 6 ? `, and ${list.length - 6} more` : ''
  return [
    `  ${yellow(`${many(list.length, 'new or changed function')} could not be asked`)}, so look for copies of ${list.length > 1 ? 'them' : 'it'} yourself:`,
    dim(`    ${shown.join(', ')}${more}`),
  ]
}
async function checkIt(files, { json, since }) {
  const { check } = await import('./check.mjs')
  const root = folder()
  for (const f of files) if (!existsSync(f)) throw new Stop(`There is no file ${f}.`)
  const only = files.length ? inside(root, files) : undefined
  const now = await current(root, { json, extra: only })
  try {
    if (since && !startingPoint(root, since)) throw new Stop(`git does not know ${since}.`)
    const r = await check(now, { files: only, since, silent: true })
    if (json) {
      say(
        JSON.stringify(
          {
            checked: r.asked,
            copies: r.copies.map((c) => ({
              function: plain(c.f),
              certain: c.sure,
              new: !c.old,
              use: plain(c.best),
              withinReach: Boolean(c.reach),
              same: c.others.map((f) => plain(f)),
              questions: c.asked,
            })),
            nearly: r.nearly.map((q) => ({
              function: plain(q.f),
              like: q.others.map((f) => plain(f)),
              examples: examples(q.show, q.f),
            })),
            notAsked: r.notAsked,
            ...(r.onPurpose && { onPurpose: r.onPurpose }),
          },
          null,
          2,
        ),
      )
    } else {
      say()
      if (!r.asked && !r.notAsked.length) say('  No new or changed function to look at.')
      else if (!r.asked) say('  Nothing here that repolly can compare.')
      else if (!r.copies.length && !r.nearly.length)
        say(`  ${many(r.asked, 'new or changed function')}, ${green('none of them a copy')}.`)
      else for (const line of explain(r)) say(line)
      for (const line of silent(r.notAsked)) say(line)
      say()
      leftAlone(r)
      if (onGithub()) tellCheck(root, r)
    }
    return r.copies.some((c) => c.sure && !c.old) ? 1 : 0
  } finally {
    now.close()
  }
}

// ---------------------------------------------------------------- repolly same, repolly show
function one(fns, text, pick) {
  const found = pick(fns, text)
  if (!found.length)
    throw new Stop(
      `There is no function "${text}" that can be asked. It has to be at the top level of a file and take at least one parameter.`,
    )
  if (found.length > 1)
    throw new Stop(
      `Which ${text}?\n${found
        .slice(0, 12)
        .map((f) => `  ${f.file}:${f.line}`)
        .join('\n')}\nUse file:name or file:line.`,
    )
  return found[0]
}
async function sameOnes([x, y], { json }) {
  if (!x || !y) throw new Stop('Name two functions: repolly same slugify src/text.ts:toSlug')
  const { pick, same } = await import('./same.mjs')
  const now = await current(folder(), { json })
  try {
    const [a, b] = [one(now.fns, x, pick), one(now.fns, y, pick)]
    const r = await same(now, a, b)
    if (json) {
      say(
        JSON.stringify(
          {
            a: plain(a),
            b: plain(b),
            same: Boolean(r?.same),
            ...(r?.same && { certain: !r.doubt, questions: r.asked }),
            ...(r?.show && { agree: `${r.agreed} of ${r.of}`, examples: examples(r.show, a) }),
          },
          null,
          2,
        ),
      )
      return r?.same ? 0 : 1
    }
    say()
    const named = (f) => f.params.map((p, k) => (f.self && !k ? 'this' : p.name || '{ … }')).join(', ')
    if (!r) say('  One of them could not be asked this time.')
    else if (r.different)
      say(
        `  They take different things: ${call(a, []).slice(0, -1)}${named(a)}) and ${call(b, []).slice(0, -1)}${named(b)}).`,
      )
    else if (r.classes)
      say(
        `  ${yellow('Not quite the same.')} The code is: ${num(r.asked)} questions, not one different answer. But their classes hold\n  something else: another number or text, another object that they make, or another class above them.`,
      )
    else if (r.same) {
      say(`  ${green('The same.')} ${num(r.asked)} questions, not one different answer.`)
      if (r.doubt) say(dim(`  ${unsure(r.doubt, r.why)}`))
    } else {
      say(
        r.show.every(([, both]) => sorts(both))
          ? `  ${yellow('Not quite the same.')} Every answer looks the same, but what comes back is not the same kind of thing:`
          : r.show.every(onlyOrder)
            ? `  ${yellow('Not quite the same.')} The same parts come back in another order:`
            : r.show.every(onlyRounding)
              ? `  ${yellow('Not quite the same.')} They only differ in the last digits of a number, which is how computers round:`
              : `  ${red('Not the same.')} They agree on ${num(r.agreed)} of ${num(r.of)} questions. For example:`,
      )
      for (const [q, both] of r.show) {
        const [u, v] = told(both)
        say(`\n  ${bold(call(a, q))}\n      ${green(u)}  ${dim(at(a))}\n      ${red(v)}  ${dim(at(b))}`)
      }
    }
    say()
    return r?.same ? 0 : 1
  } finally {
    now.close()
  }
}
async function about([text], { json }) {
  if (!text) throw new Stop('Name a function: repolly show slugify')
  const { pick } = await import('./same.mjs')
  const root = folder()
  const p = progress(json)
  const ix = load(root) ?? (await build(root, p.step))
  p.end()
  const by = new Map(ix.fns.map((f) => [f.i, f]))
  const mine = new Set(pick(ix.fns, text).map((f) => f.i))
  if (!mine.size) throw new Stop(`There is no function "${text}" that can be asked.`)
  const has = (l) => l?.some((i) => mine.has(i))
  const flocks = [...ix.flocks, ...ix.maybe].filter((g) => has(g.fns) || has(g.also) || has(g.wraps))
  const apart = drifted(
    ix.apart.filter((q) => q.versions.some(has)),
    by,
  )
  if (json) {
    const data = asData({
      ...ix,
      flocks: flocks.filter((g) => g.sure),
      maybe: flocks.filter((g) => !g.sure),
      apart,
    })
    say(
      JSON.stringify(
        {
          functions: [...mine].map((i) => plain(by.get(i))),
          flocks: data.flocks,
          maybe: data.maybe,
          drifted: data.drifted,
          variants: data.variants,
        },
        null,
        2,
      ),
    )
    return 0
  }
  say()
  for (const g of flocks) {
    const fns = g.fns.map((i) => by.get(i))
    const best = keep(fns)
    say(
      `  ${bold(many(fns.length, 'function'))} ${g.sure ? 'that do the same' : 'that seem to do the same'}, ${num(g.asked)} questions:`,
    )
    for (const f of fns)
      say(`    ${f === best ? green('keep') : '    '} ${f.name}  ${at(f)}${f.exp ? dim('  exported') : ''}`)
    for (const i of g.also ?? [])
      say(`         ${by.get(i).name}  ${at(by.get(i))}${dim('  probably, part of it never ran')}`)
    for (const i of g.wraps ?? [])
      say(`         ${by.get(i).name}  ${at(by.get(i))}${dim('  only calls one of these')}`)
    for (const [q, a] of g.show.slice(0, 3)) say(dim(`         ${call(best, q)} gives ${answer(a)}`))
    if (g.quiet)
      say(
        dim(
          '         Nothing we asked made them say much, but they are written the same, letter for letter.',
        ),
      )
    say()
  }
  for (const q of apart) {
    say(`  ${bold(`${q.versions.length} versions`)} that agree on ${num(q.same)} of ${num(q.of)} questions:`)
    q.versions.forEach((v, k) =>
      v
        .slice(0, 6)
        .forEach((i, n) => say(`    ${n ? ' ' : 'ABCDEFGH'[k]} ${by.get(i).name}  ${at(by.get(i))}`)),
    )
    // Written the same or not: this is where else the difference may come from.
    q.uses?.forEach((list, k) =>
      list.forEach((u, n) =>
        say(dim(`    ${n ? '    ' : `${'ABCDEFGH'[k]} uses`}${n ? '  ' : ' '}${u.name}  ${at(u)}`)),
      ),
    )
    for (const [ask, answers] of q.show)
      say(
        `      ${call(by.get(q.versions[0][0]), ask)}\n${told(answers)
          .map((a, k) => `        ${'ABCDEFGH'[k]} ${[green, red, blue][k % 3](a)}`)
          .join('\n')}`,
      )
    say()
  }
  if (!flocks.length && !apart.length) say(`  Nothing else in here does what ${text} does.\n`)
  return 0
}

// ---------------------------------------------------------------- repolly diff
const WHY = {
  outside: 'reaches outside: network, files, screen or clock',
  slow: 'too slow',
  stuck: 'never finishes on some questions',
  load: 'its file does not load on its own',
  gone: 'not there',
  class: 'its class holds something else now',
}
async function diffIt([branch], { json, since }) {
  const { diff } = await import('./diff.mjs')
  const root = folder()
  const start = startingPoint(root, branch ?? since)
  if (!start)
    throw new Stop(
      (branch ?? since) ? `git does not know ${branch ?? since}.` : 'There is no commit to compare with.',
    )
  const p = progress(json)
  const r = await diff(root, start, p.step, load(root)?.folders)
  p.end()
  if (onGithub() && !json) tellDiff(root, r, start)
  if (json) {
    const line = (x) => plain(x.now, { edited: x.hand })
    say(
      JSON.stringify(
        {
          comparedWith: start.name,
          changed: r.changed.map((x) => ({
            ...line(x),
            agree: `${x.agreed} of ${x.of}`,
            examples: x.show.map(([q, both]) => {
              const [before, after] = told(both)
              return { call: call(x.now, q), before, after }
            }),
          })),
          same: r.same.map(line),
          partlyChecked: r.unsure.map(line),
          onlyRounding: r.rounded.map(line),
          takesOtherThings: r.reshaped.map(line),
          new: r.fresh.map((f) => plain(f)),
          notAsked: r.skipped.map((x) => ({ ...line(x), why: WHY[x.why] })),
        },
        null,
        2,
      ),
    )
    return 0
  }
  const edited = (l) => l.filter((x) => x.hand)
  say()
  if (!r.files) {
    say(`  Nothing has changed since ${start.name}.\n`)
    return 0
  }
  const [mine, others] = [edited(r.changed), r.changed.filter((x) => !x.hand)]
  if (!r.edited && !r.changed.length) {
    say(`  No function that can be asked has changed since ${start.name}.\n`)
    return 0
  }
  const tell = (list) => {
    for (const x of list.slice(0, 12)) {
      say(`  ${bold(x.now.name)}  ${dim(at(x.now))}`)
      for (const [q, both] of x.show.slice(0, 2)) {
        const [was, now] = told(both)
        say(`    ${call(x.now, q)}\n      ${red('- ' + was)}\n      ${green('+ ' + now)}`)
      }
      say()
    }
    if (list.length > 12) say(dim(`  and ${list.length - 12} more\n`))
  }
  if (mine.length) {
    say(
      `  ${many(mine.length, 'function')} you edited ${mine.length === 1 ? 'gives' : 'give'} other answers than at ${start.name}:\n`,
    )
    tell(mine)
  }
  if (others.length) {
    say(
      `  ${red(many(others.length, 'function'))} you did not touch ${others.length === 1 ? 'changed' : 'changed'} too:\n`,
    )
    tell(others)
  }
  if (r.rounded.length)
    say(
      `  ${many(r.rounded.length, 'function')} only ${r.rounded.length === 1 ? 'differs' : 'differ'} in the last digits of a number, which is how computers round: ${r.rounded
        .slice(0, 6)
        .map((x) => x.now.name)
        .join(', ')}`,
    )
  const good = edited(r.same).length
  const part = edited(r.unsure).length
  if (good)
    say(`  ${green(many(good, 'edited function'))} still ${good === 1 ? 'gives' : 'give'} the same answers.`)
  if (part)
    say(
      `  ${many(part, 'edited function')} gave the same answers too, but some of the code did not get to say anything: ${edited(
        r.unsure,
      )
        .slice(0, 6)
        .map((x) => x.now.name)
        .join(', ')}`,
    )
  const far = [...r.same, ...r.unsure].filter((x) => !x.hand).length
  if (far)
    say(dim(`  ${many(far, 'other function')} that use what you edited gave the same answers as before.`))
  if (r.reshaped.length)
    say(
      `  ${many(r.reshaped.length, 'function')} ${r.reshaped.length === 1 ? 'takes' : 'take'} other things now: ${r.reshaped
        .slice(0, 6)
        .map((x) => x.now.name)
        .join(', ')}`,
    )
  if (r.fresh.length)
    say(
      dim(
        `  ${many(r.fresh.length, 'new function')}: ${r.fresh
          .slice(0, 6)
          .map((f) => f.name)
          .join(', ')}`,
      ),
    )
  const quiet = edited(r.skipped)
  if (quiet.length) {
    say(dim(`  ${many(quiet.length, 'edited function')} could not be asked:`))
    for (const [why, list] of Map.groupBy(quiet, (x) => x.why))
      say(
        dim(
          `    ${WHY[why]}: ${list
            .slice(0, 6)
            .map((x) => x.now.name)
            .join(', ')}${list.length > 6 ? '…' : ''}`,
        ),
      )
  }
  if (r.left) say(dim(`  ${many(r.left, 'function')} further away were not asked.`))
  say()
  return 0
}

// ---------------------------------------------------------------- repolly fix
// Why a copy is still there afterwards.
const STAYS = {
  reach: 'in a package that does not depend on the one with the other copy',
  place: 'not exported anywhere, and in no file that others would import it from',
  tiny: 'one line, so an import is no shorter',
  method: 'methods, or functions inside others',
  name: 'the same answers today, but the names say they are about different things',
  brings: 'the import would bring in packages that are not needed there now',
  circle: 'the import would go round in a circle',
  folder: 'nothing in their folder imports from the other one yet',
  side: '"use client" and "use server"',
  script: 'in a file that does something as soon as it is imported',
  commonjs: 'in a file with require() or module.exports',
  language: 'JavaScript that would have to import TypeScript',
  mock: 'a test puts a mock in the place of that file',
  dirty: 'in a file with changes that are not committed yet, see --force',
  loose: 'in a script that is no module, so the whole page can see what is in it',
  served: 'in public/ or a folder like it, and a browser gets that as it is',
  tests: 'the other one is only there for tests',
  route: 'the other one is in a page or a route, and nobody imports from there',
  lazy: 'the other one is in a part that is only loaded when it is needed',
  dev: 'the package only asks for the other one in its devDependencies',
  odd: 'in a file that is not UTF-8',
  made: 'in a file that a tool has written or compares with',
  next: 'uses a copy that goes now, so run this once more afterwards',
  text: 'the text of the function is used, not only what it does',
  link: 'in a file that is a link to somewhere else',
  order: 'needed before the other one is there',
  tangled: 'nobody could take them out without the rest of their file',
  shadow: 'the name means something else there',
  variable: 'something else is put in their place later',
  attached: 'they have parts of their own, like clip.cache',
  comment: 'a comment would get lost',
  busy: 'the other one goes as well',
  less: 'takes more than the other one',
  more: 'handed on as a callback, and the other one takes more',
  types: 'TypeScript would not like it',
  answers: 'somebody would give another answer',
  load: 'a file would not load any more',
}
async function fixIt([given], { json, fresh, force, 'dry-run': dry }) {
  const { Changed, fix } = await import('./fix.mjs')
  const root = folder()
  const isGit = git(root, 'rev-parse', '--git-dir') !== null
  if (!isGit && !force && !dry)
    throw new Stop(
      'There is no git here, so nobody could take this back. Try --dry-run, or --force if you have a copy.',
    )
  const p = progress(json)
  const last = load(root)
  const ix = respect(last && !fresh && upToDate(last) ? last : await build(root, p.step, last?.folders))
  // A folder, a file, or a function: file:name, file:line, or just its name.
  let wants
  let asked = false
  if (given) {
    const at = existsSync(given) ? slash(relative(root, real(resolve(given)))) : null
    if (at !== null && !isInside(root, real(resolve(given))))
      throw new Stop(`${given} is not in ${root}. Go there first.`)
    if (at !== null) wants = (f) => !at || f.file === at || f.file.startsWith(at + '/')
    else {
      const { pick } = await import('./same.mjs')
      const named = new Set(pick(ix.fns, given).map((f) => f.i))
      if (!named.size) throw new Stop(`There is no function, file or folder ${given}.`)
      const all = new Set(ix.flocks.filter((g) => g.fns.some((i) => named.has(i))).flatMap((g) => g.fns))
      wants = (f) => all.has(f.i)
      asked = true
    }
  }
  const r = await fix(root, ix, {
    wants,
    asked,
    force,
    dry,
    step: p.step,
    ...(process.env.REPOLLY_DEBUG && { log: (s) => console.error('fix:', s) }),
  }).catch((e) => {
    p.end()
    throw e instanceof Changed ? new Stop(e.message) : e
  })
  p.end()
  const { merges, left, proof } = r
  if (json) {
    say(
      JSON.stringify(
        {
          written: !dry && merges.length > 0,
          merged: merges.map((m) => ({
            function: plain(m.drop),
            use: plain(m.keep),
            ...(m.spec && { from: m.spec }),
          })),
          files: [...r.texts.keys()].map((f) => slash(relative(root, f))),
          lines: r.lines,
          questions: proof.asked,
          askedAgain: proof.users,
          couldNotBeAsked: proof.silent,
          checkedByTypeScript: proof.typed,
          left: left.map((x) => ({ function: plain(x.f), why: x.why })),
        },
        null,
        2,
      ),
    )
    return 0
  }
  say()
  const reasons = [...Map.groupBy(left, (x) => STAYS[x.why.split(' ')[0]] ?? 'for other reasons')]
  const stay = () => {
    if (!left.length) return
    say(
      `  ${many(left.length, 'copy', 'copies')} ${merges.length ? 'stay' : 'stayed'}${merges.length && left.length === 1 ? 's' : ''} where ${left.length === 1 ? 'it is' : 'they are'}:`,
    )
    for (const [why, list] of reasons.sort((a, b) => b[1].length - a[1].length).slice(0, 8)) {
      const names = [...new Set(list.map((x) => x.f.name))]
      say(`  ${String(list.length).padStart(6)}  ${why}`)
      say(dim(`          ${cut(names.join(', '), width() - 12)}`))
    }
    say()
  }
  if (!merges.length) {
    say(
      left.length
        ? '  There is no copy here that can go without a second thought.\n'
        : `  ${green('There is nothing to merge here.')}\n`,
    )
    stay()
    return 0
  }
  say(
    `  ${bold(yellow(many(merges.length, 'copy', 'copies')))} ${dry ? 'would go' : `${merges.length === 1 ? 'is' : 'are'} gone`}, and ${many(r.lines, 'line')} with ${merges.length === 1 ? 'it' : 'them'}. ${many(r.texts.size, 'file')}${dry ? '' : ' changed'}.`,
  )
  say()
  const kept = [...Map.groupBy(merges, (m) => m.keep).entries()].sort((a, b) => b[1].length - a[1].length)
  for (const [k, list] of kept.slice(0, 12))
    say(
      `  ${yellow(String(list.length).padStart(4) + '×')}  ${k.name}  ${dim(`now only in ${k.line ? at(k) : k.file}`)}`,
    )
  if (kept.length > 12) say(dim(`         and ${kept.length - 12} more`))
  say()
  say(
    `  ${green('Not one answer changed.')} ${num(proof.asked)} questions, once with the copies and once without them.`,
  )
  if (proof.users)
    say(
      dim(
        `  ${many(proof.users, 'function that uses', 'functions that use')} them had to answer again.${proof.silent ? ` ${many(proof.silent, 'more', 'more')} cannot be asked, so read ${proof.silent === 1 ? 'that one' : 'those'}.` : ''}`,
      ),
    )
  else if (proof.silent)
    say(
      dim(
        `  ${many(proof.silent, 'function that uses them', 'functions that use them')} cannot be asked, so read ${proof.silent === 1 ? 'that one' : 'those'}.`,
      ),
    )
  if (proof.typed) say(dim(`  TypeScript has nothing new to say about ${many(proof.typed, 'file')}.`))
  if (proof.untyped)
    say(`  TypeScript did not manage to read ${many(proof.untyped, 'file')}, so check your types.`)
  say()
  stay()
  say(
    dry
      ? '  Nothing was written, because of --dry-run.'
      : isGit
        ? `  Nothing is committed. Look at it with ${bold('git diff')}, and run your tests.`
        : '  Look at it, and run your tests.',
  )
  say()
  return 0
}

const COMMANDS = {
  find: findIt,
  check: checkIt,
  same: sameOnes,
  show: about,
  diff: diffIt,
  fix: fixIt,
  scan,
}
export async function main(argv) {
  process.stdout.on('error', () => process.exit(0))
  let args
  try {
    args = parseArgs({
      args: argv,
      allowPositionals: true,
      tokens: true,
      options: {
        and: { type: 'boolean', multiple: true },
        json: { type: 'boolean' },
        open: { type: 'boolean', default: true },
        since: { type: 'string' },
        include: { type: 'string', multiple: true },
        exclude: { type: 'string', multiple: true },
        fresh: { type: 'boolean' },
        force: { type: 'boolean' },
        'dry-run': { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
      allowNegative: true,
    })
  } catch (e) {
    console.error(e.message.split('. ')[0] + '. See repolly --help.')
    return 1
  }
  const { values, positionals } = args
  if (values.help || positionals[0] === 'help') {
    say(HELP.trimEnd())
    return 0
  }
  if (values.version) {
    say(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version)
    return 0
  }
  if (positionals[0] === 'hook') {
    const { hook } = await import('./hook.mjs')
    return hook()
  }
  if (!canLock) {
    console.error(`repolly runs your code in a locked process, and ${process.version} cannot make one.`)
    return 1
  }
  const name = Object.hasOwn(COMMANDS, positionals[0] ?? '') ? positionals.shift() : 'scan'
  if (name === 'scan' && positionals[0] && !existsSync(positionals[0])) {
    console.error(`There is no command or folder "${positionals[0]}". See repolly --help.`)
    return 1
  }
  try {
    if (values.and?.includes(false)) throw new Stop('Use --and between examples.')
    if (values.and && name !== 'find') throw new Stop('--and is only for find.')
    if (values.include || values.exclude) {
      if (name !== 'scan') throw new Stop('Use --include and --exclude when scanning a folder.')
      for (const folder of [...(values.include ?? []), ...(values.exclude ?? [])]) {
        if (!folder || /[\\/]/.test(folder)) throw new Stop('Give a folder name, not a path.')
      }
    }
    return await COMMANDS[name](positionals, values, args.tokens)
  } catch (e) {
    if (!(e instanceof Stop) && !(e instanceof CannotLock)) throw e
    process.stderr.write(`${process.stderr.isTTY ? '\r\x1b[K' : ''}${e.message}\n`)
    return 1
  }
}
