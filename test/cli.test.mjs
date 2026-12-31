// The commands, run the way people run them, in a small repository made for the occasion.
import assert from 'node:assert/strict'
import { execFileSync, spawn, spawnSync } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const BIN = fileURLToPath(new URL('../bin/repolly.mjs', import.meta.url))
const temp = mkdtempSync(join(tmpdir(), 'repolly-cli-'))
process.on('exit', () => rmSync(temp, { recursive: true, force: true }))
const repo = join(temp, 'shop')
const cache = join(temp, 'cache')
cpSync(fileURLToPath(new URL('./fixture', import.meta.url)), repo, { recursive: true })
// The file "somebody just wrote" is not committed yet.
renameSync(join(repo, 'src', 'new-file.ts'), join(temp, 'new-file.ts'))
rmSync(join(repo, 'src', 'hostile.ts'))
const git = (...args) => {
  const r = spawnSync(
    'git',
    [
      '-C',
      repo,
      '-c',
      'user.name=test',
      '-c',
      'user.email=test@example.com',
      '-c',
      'commit.gpgsign=false',
      ...args,
    ],
    { encoding: 'utf8' },
  )
  assert.equal(r.status, 0, r.stderr)
}
git('init', '-q')
git('add', '-A')
git('commit', '-qm', 'first')

test('the plugin asks for this very version', () => {
  const read = (file) => readFileSync(fileURLToPath(new URL('../' + file, import.meta.url)), 'utf8')
  const { version } = JSON.parse(read('package.json'))
  assert.equal(JSON.parse(read('plugin/.claude-plugin/plugin.json')).version, version)
  for (const file of ['plugin/hooks/hooks.json', 'plugin/skills/repolly/SKILL.md', 'plugin/README.md']) {
    const asked = [...read(file).matchAll(/npx -y (?:--prefix \S+ )?repolly(@[\d.]*\d)?/g)].map((m) => m[1])
    assert.deepEqual([...new Set(asked)], ['@' + version], file)
  }
  // npm reads the package.json and the .npmrc of the folder it works for, and may refuse because of them.
  const [{ hooks }] = JSON.parse(read('plugin/hooks/hooks.json')).hooks.PostToolUse
  assert.match(hooks[0].command, /^npx -y --prefix "\$\{CLAUDE_PLUGIN_ROOT\}" repolly@/)
})

const run = (args, { input, cwd = repo, env } = {}) => {
  const r = spawnSync(process.execPath, [BIN, ...args], {
    cwd,
    input,
    encoding: 'utf8',
    env: { ...process.env, REPOLLY_CACHE: cache, NO_COLOR: '1', ...env },
  })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const json = (...args) => {
  const r = run([...args, '--json'])
  return { ...r, data: JSON.parse(r.out) }
}
const edit = (file, from, to) => {
  const path = join(repo, file)
  const text = readFileSync(path, 'utf8')
  assert.ok(text.includes(from), `${file} has "${from}"`)
  writeFileSync(path, text.replace(from, to))
}

test('without arguments it reports copies and drifted versions, and writes a page', () => {
  const r = run([])
  assert.equal(r.code, 0, r.err)
  assert.match(r.out, /functions answered [\d,]+ questions/)
  assert.match(r.out, /are copies: same answer as another function/)
  assert.match(r.out, /isRecord, isPlainObject, isDict, isPayload/)
  assert.match(r.out, /no longer agree/)
  assert.match(r.out, /more were not asked: \d+ /)
  // As a link, so that a click opens it in a browser and not in an editor.
  assert.ok(existsSync(fileURLToPath(r.out.match(/Open this page in a browser.+\n\s*(file:.+)/)[1])))
})
test('npm shows the README in English', () => {
  // Out of README and README.*, npm takes the first one it comes across.
  const files = readdirSync(fileURLToPath(new URL('..', import.meta.url)))
  assert.deepEqual(
    files.filter((f) => /^readme(\.|$)/i.test(f)),
    ['README.md'],
  )
})
test('does not ask again when nothing has changed', () => {
  const again = run([])
  assert.match(again.out, /Nothing has changed since/)
  assert.match(again.out, /are copies: same answer as another function/)
  assert.doesNotMatch(run(['--fresh']).out, /Nothing has changed since/)
  writeFileSync(join(repo, 'src', 'extra.ts'), 'export const half = (n: number) => n / 2\n')
  assert.doesNotMatch(run([]).out, /Nothing has changed since/, 'a new file')
  rmSync(join(repo, 'src', 'extra.ts'))
  assert.doesNotMatch(run([]).out, /Nothing has changed since/, 'a file less')
  assert.match(run([]).out, /Nothing has changed since/)
  // GitHub checks out the repo anew every time, and then every file has the date of today.
  const text = join(repo, 'src', 'text.ts')
  utimesSync(text, new Date(), new Date(Date.now() + 5000))
  assert.match(run([]).out, /Nothing has changed since/, 'the same file with another date')
  const was = readFileSync(text, 'utf8')
  writeFileSync(text, was.replace(' - 1', ' - 2'))
  assert.notEqual(readFileSync(text, 'utf8'), was)
  assert.doesNotMatch(run([]).out, /Nothing has changed since/, 'as long as before, and not the same')
  writeFileSync(text, was)
  run([])
})
test('--json has everything the text has', () => {
  const { data, code } = json()
  assert.equal(code, 0)
  const flock = data.flocks.find((g) => g.functions.some((f) => f.name === 'slugify'))
  assert.equal(flock.certain, true)
  assert.equal(flock.keep.exported, true)
  assert.ok(flock.examples.length > 0)
  assert.equal(data.counts.flocks, data.flocks.length)
  assert.ok(data.drifted.some((d) => d.versions.flat().some((f) => f.name === 'formatCount')))
})
test('fix keeps to the folders of the last scan, and what is left out goes on working', () => {
  const cwd = mkdtempSync(join(temp, 'fix-folders-'))
  const body = "(t: string) { return t.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) }\n"
  for (const dir of ['src', 'docs', 'legacy']) mkdirSync(join(cwd, dir))
  writeFileSync(join(cwd, 'src/slug.ts'), 'export function slugify' + body)
  writeFileSync(join(cwd, 'src/post.ts'), 'export function slugify' + body)
  writeFileSync(
    join(cwd, 'docs/page.ts'),
    'function slugify' + body + "export const page = (t: string) => '/' + slugify(t)\n",
  )
  writeFileSync(
    join(cwd, 'legacy/old.ts'),
    "import { slugify } from '../src/post'\nexport const old = (t: string) => slugify(t) + '!'\n",
  )
  writeFileSync(
    join(cwd, 'legacy/copy.ts'),
    'function slugify' + body + "export const copy = (t: string) => '?' + slugify(t)\n",
  )
  for (const args of [
    ['init', '-q'],
    ['add', '-A'],
    ['-c', 'user.name=a', '-c', 'user.email=a@b', 'commit', '-qm', 'a'],
  ])
    execFileSync('git', args, { cwd })
  assert.equal(run(['--json', '--include', 'docs', '--exclude', 'legacy'], { cwd }).code, 0)
  const r = run(['fix'], { cwd })
  assert.match(r.out, /1 copy is gone/, r.out + r.err)
  assert.match(r.out, /1 copy stays/) // the one in docs, which nobody would have seen otherwise
  const read = (f) => readFileSync(join(cwd, f), 'utf8')
  assert.match(read('legacy/copy.ts'), /function slugify/)
  const [, from] = /from '\.\.\/src\/(\w+)'/.exec(read('legacy/old.ts'))
  assert.match(read(`src/${from}.ts`), /export function slugify/)
})

test('scan remembers folder choices for find and resets them on a plain scan', () => {
  const cwd = mkdtempSync(join(temp, 'folders-'))
  for (const name of ['docs', 'legacy']) {
    mkdirSync(join(cwd, name))
    writeFileSync(
      join(cwd, name, 'text.ts'),
      'export function ' + name + '(s: string) { return s + "' + name + '" }',
    )
  }
  const scan = (...args) => JSON.parse(run(['--json', ...args], { cwd }).out).counts.files
  const find = (name) => run(['find', 'a', 'a' + name], { cwd }).code
  assert.equal(scan(), 1)
  assert.equal(find('legacy'), 0)
  assert.equal(scan('--include', 'docs', '--exclude', 'legacy'), 1)
  assert.equal(find('docs'), 0)
  assert.equal(find('legacy'), 1)
  assert.equal(scan('--include', 'docs'), 2)
  assert.equal(scan('--include', 'docs', '--exclude', 'docs'), 1)
  assert.equal(scan('--include', 'docs', '--include', 'examples'), 2)
  assert.equal(run(['--exclude', 'src/old'], { cwd }).code, 1)
  assert.equal(scan(), 1)
  assert.equal(find('docs'), 1)
  assert.equal(find('legacy'), 0)
  assert.match(run(['--help'], { cwd }).out, /--include[\s\S]*--exclude/)
})

test('find looks for a function by example', () => {
  const r = run(['find', 'Đà Nẵng', 'da-nang'])
  assert.equal(r.code, 0)
  assert.match(r.out, /= (slugify|makeSlug)\("Đà Nẵng"\)/)
  assert.equal(
    json('find', '{"firstName":"Ada","lastName":"Lovelace"}', 'Ada Lovelace').data.hits[0].exact,
    true,
  )
  const counts = json('find', '1500', '2k').data.hits
  assert.equal(counts[0].name, 'formatCount')
  assert.equal(counts[0].exact, true)
  assert.equal(counts.find((h) => !h.exact)?.answer, '"2K"', 'close, but not the same')
  assert.match(
    json('find', '[10, 255]', '0aff').data.hits[0].name,
    /^hex(Of|Too)$/,
    'a list for a Uint8Array',
  )
  assert.match(json('find', 'hi', '6869').data.hits[0].name, /^hex(Of|Too|Short)$/, 'and a text as well')
  assert.equal(run(['find', 'Hello', 'no function says this']).code, 1)
})
test('find requires every example to match the same function', () => {
  const cwd = mkdtempSync(join(temp, 'examples-'))
  writeFileSync(
    join(cwd, 'text.ts'),
    [
      'export function lower(s: string) { return s.toLowerCase() }',
      'export function trimLower(s: string) { return s.trim().toLowerCase() }',
    ].join('\n'),
  )
  const args = ['find', 'HI', 'hi', '--and', ' OK ', 'ok']
  const text = run(args, { cwd })
  assert.equal(text.code, 0, text.err)
  assert.match(text.out, /= trimLower/)
  assert.doesNotMatch(text.out, /= lower/)
  const data = JSON.parse(run([...args, '--json'], { cwd }).out)
  assert.deepEqual(
    data.hits.map((h) => h.name),
    ['trimLower'],
  )
  assert.deepEqual(
    data.hits[0].examples.map((e) => e.answer),
    ['"hi"', '"ok"'],
  )
  assert.equal(run(['find', '--', '--and', '--and'], { cwd }).code, 0)
  assert.equal(run([...args, '--and', 'X', 'y'], { cwd }).code, 1)
  assert.match(run([...args, '--and', 'X'], { cwd }).err, /each example/)
})

test('same proves it, or shows where two functions part ways', () => {
  const yes = run(['same', 'slugify', 'makeSlug'])
  assert.equal(yes.code, 0)
  assert.match(yes.out, /The same\. [\d,]+ questions/)
  const no = run(['same', 'clip', 'src/text.ts:clipAtZero'])
  assert.equal(no.code, 1)
  assert.match(no.out, /Not the same/)
  assert.match(run(['same', 'formatCount', 'clip']).err, /Which formatCount\?/)
  const copy = run(['same', 'listOf', 'freshListOf'])
  assert.equal(copy.code, 1)
  assert.match(copy.out, /Not quite the same/)
  assert.match(copy.out, /the very one it was given/)
})
test('show tells which copy to keep', () => {
  const r = run(['show', 'formatVnd'])
  assert.equal(r.code, 0)
  assert.match(r.out, /keep formatVnd\s+packages\/shared\/src\/index\.ts/)
})
test('check finds the copy in what somebody just wrote, and leaves new things alone', () => {
  assert.match(run(['check']).out, /No new or changed function/)
  renameSync(join(temp, 'new-file.ts'), join(repo, 'src', 'new-file.ts'))
  const r = run(['check'])
  assert.equal(r.code, 1)
  assert.match(r.out, /cutLabel .*does the same as/)
  assert.doesNotMatch(r.out, /shout/)
  const one = json('check', 'src/new-file.ts')
  assert.equal(one.data.copies[0].certain, true)
  assert.equal(one.data.copies[0].function.name, 'cutLabel')
})
test('check fails for a new copy, and not for an old one that somebody tidied up', () => {
  const file = join(repo, 'src', 'text.ts')
  const was = readFileSync(file, 'utf8')
  const name = was.match(/export function (slugify)\(/)[1]
  try {
    writeFileSync(file, was.replace(`export function ${name}(`, `/* tidied up */ export function ${name}(`))
    const r = run(['check', 'src/text.ts'])
    assert.match(r.out, /slugify \(src\/text\.ts:\d+\) still does the same as/)
    assert.equal(r.code, 0)
    const { data } = json('check', 'src/text.ts')
    assert.ok(data.copies.length && data.copies.every((c) => !c.new))
  } finally {
    writeFileSync(file, was)
  }
})
test('a comment above a function that says why keeps it out, and one that does not say why does not', () => {
  const file = join(repo, 'src', 'on-purpose.ts')
  const twin = (note) =>
    `${note}\nexport const cutTitle = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s)\n`
  try {
    writeFileSync(file, twin('// repolly-ignore: the page must not load the code of the server'))
    const quiet = run(['check', 'src/on-purpose.ts'])
    assert.equal(quiet.code, 0, quiet.out)
    assert.match(quiet.out, /1 function was left out, because of a comment above it/)
    writeFileSync(file, twin('/** repolly-ignore */'))
    const loud = run(['check', 'src/on-purpose.ts'])
    assert.equal(loud.code, 1)
    assert.match(loud.out, /repolly-ignore in src\/on-purpose\.ts:1 does not say why, so it does not count/)
  } finally {
    rmSync(file)
  }
})
test('in a pull request on GitHub it looks at what that would add to the branch', () => {
  const shop = join(temp, 'pull')
  mkdirSync(join(shop, 'src'), { recursive: true })
  const g = (...args) =>
    spawnSync('git', ['-C', shop, '-c', 'user.name=a', '-c', 'user.email=a@example.com', ...args], {
      encoding: 'utf8',
    }).stdout
  const put = (name, text) => writeFileSync(join(shop, 'src', name), text)
  const twin = (name) => `export const ${name} = (s: string) => s.trim().split(/\\s+/).join('_') + '!'\n`
  g('init', '-q', '-b', 'main')
  put('a.ts', twin('joined'))
  g('add', '-A')
  g('commit', '-qm', 'first')
  g('checkout', '-qb', 'more')
  put('b.ts', twin('glued'))
  g('add', '-A')
  g('commit', '-qm', 'mine')
  g('checkout', '-q', 'main')
  put('c.ts', twin('stuck'))
  g('add', '-A')
  g('commit', '-qm', 'somebody else')
  g('merge', '-q', '--no-ff', '-m', 'merge', 'more')
  const r = run(['check', '--json'], { cwd: shop, env: { GITHUB_BASE_REF: 'main' } })
  const { copies } = JSON.parse(r.out)
  assert.deepEqual(
    copies.map((c) => c.function.name),
    ['glued'],
    'and not the one that somebody else has put there',
  )
})
test('on GitHub it leaves a note at the line, and a page for the whole run', () => {
  const text = join(repo, 'src', 'text.ts')
  const was = readFileSync(text, 'utf8')
  const page = join(temp, 'page.md')
  writeFileSync(page, '')
  const env = {
    GITHUB_ACTIONS: 'true',
    GITHUB_WORKSPACE: temp,
    GITHUB_STEP_SUMMARY: page,
    GITHUB_REPOSITORY: 'me/shop',
    GITHUB_SHA: 'abc',
    GITHUB_SERVER_URL: 'https://github.com',
  }
  try {
    const r = run(['check'], { env })
    assert.equal(r.code, 1)
    const notes = r.out.split('\n').filter((l) => l.startsWith('::'))
    assert.ok(notes.length)
    assert.match(
      notes[0],
      /^::error file=shop\/src\/new-file\.ts,line=\d+,endLine=\d+,title=This function already exists::/,
    )
    writeFileSync(text, was.replace("replace(/^-+|-+$/g, '')", "replace(/^-+/g, '')"))
    assert.notEqual(readFileSync(text, 'utf8'), was)
    const d = run(['diff'], { env })
    assert.match(
      d.out,
      /^::notice file=shop\/src\/text\.ts,line=\d+.*title=This gives another answer now::.*%0Abefore: .*%0Anow: /m,
    )
    const said = readFileSync(page, 'utf8')
    assert.match(said, /\| New \| Does the same as \| Questions \|/)
    assert.match(said, /\(https:\/\/github\.com\/me\/shop\/blob\/abc\/shop\/src\/new-file\.ts#L\d+\)/)
    assert.match(said, /```diff\n {2}\w+\(/)
  } finally {
    writeFileSync(text, was)
  }
})
test('the hook speaks up once, and only when there is something to say', () => {
  const call = (file) =>
    run(['hook'], {
      input: JSON.stringify({ tool_name: 'Write', cwd: repo, tool_input: { file_path: join(repo, file) } }),
    })
  const first = call('src/new-file.ts')
  assert.equal(first.code, 2)
  assert.match(first.err, /cutLabel in src\/new-file\.ts:2 does the same as/)
  assert.equal(call('src/new-file.ts').code, 0, 'not twice')
  assert.equal(call('src/boom.ts').code, 0, 'nothing changed there')
  assert.equal(call('package.json').code, 0, 'not code')
  assert.equal(run(['hook'], { input: 'nonsense' }).code, 0, 'never gets in the way')
  assert.equal(run(['hook'], { input: 'nonsense' }).err, '')

  // In a repo of many packages the best copy may be one that this file cannot import.
  const many = join(temp, 'many')
  const put = (file, text) => {
    mkdirSync(join(many, file, '..'), { recursive: true })
    writeFileSync(join(many, file), typeof text === 'string' ? text : JSON.stringify(text))
  }
  const body = {
    initials:
      "(name: string): string { return name.split(' ').map((w) => w.charAt(0)).join('').toUpperCase() }\n",
    words: "(text: string): string[] { return text.trim().split(' ').filter((w) => w.length > 1) }\n",
    pad: "(n: number): string { return n < 10 ? '0' + n : String(n) }\n",
    ends: "(text: string): string { return text.length < 3 ? text : text[0] + '..' + text.at(-1) }\n",
  }
  put('package.json', { name: 'many', private: true })
  put('packages/api/package.json', { name: '@many/api' })
  put('packages/api/src/utils.ts', 'export function initialsOf' + body.initials)
  const shared = { '.': './dist/index.js', './more/*': { import: './dist/more/*.mjs' }, './more/old': null }
  put('packages/shared/package.json', { name: '@many/shared', exports: shared })
  put('packages/shared/src/index.ts', "export * from './utils.js'\n")
  put('packages/shared/src/utils.ts', 'export function words' + body.words)
  put('packages/shared/src/more/numbers.ts', 'export function pad' + body.pad)
  put('packages/shared/src/inner.ts', 'export function ends' + body.ends)
  put('packages/web/package.json', { name: '@many/web', dependencies: { '@many/shared': 'workspace:*' } })
  put(
    'packages/web/src/avatar.ts',
    'function initials' + body.initials + 'export const face = (n: string) => `(${initials(n)})`\n',
  )
  assert.equal(run(['--no-open'], { cwd: many }).code, 0)
  const wrote = (file, text) => {
    put(file, text)
    return run(['hook'], {
      input: JSON.stringify({ cwd: many, tool_input: { file_path: join(many, file) } }),
    })
  }
  const own = wrote('packages/web/src/badge.ts', 'export function shortName' + body.initials)
  assert.match(
    own.err,
    /same as initials in packages\/web\/src\/avatar\.ts:1 \(not exported\)/,
    'and not the one in api',
  )
  const entry = wrote('packages/web/src/search.ts', 'export function terms' + body.words)
  assert.match(
    entry.err,
    /same as words in packages\/shared\/src\/utils\.ts:1 \(exported from "@many\/shared"\)/,
  )
  const star = wrote('packages/web/src/clock.ts', 'export function two' + body.pad)
  assert.match(star.err, /numbers\.ts:1 \(exported from "@many\/shared\/more\/numbers"\)/)
  const hidden = wrote('packages/web/src/hint.ts', 'export function hint' + body.ends)
  assert.deepEqual([hidden.code, hidden.err], [0, ''], 'shared keeps that one to itself')
  const far = wrote('packages/api/src/search.ts', 'export function terms' + body.words)
  assert.deepEqual([far.code, far.err], [0, ''], 'api does not ask for shared')
  const said = run(['check', 'packages/api/src/search.ts'], { cwd: many })
  assert.equal(said.code, 1)
  assert.match(said.out, /terms .*does the same as[^]*This file cannot import any of them/)
})
test('check says what it could not ask, instead of nothing at all', () => {
  const file = join(repo, 'src', 'out-of-reach.ts')
  writeFileSync(
    file,
    `export async function later(s: string): Promise<string> { return (await fetch(s)).text() }
export class Shop {
  constructor(readonly name: string) {}
  label(s: string): string { return this.name + s.trim() }
  toString(): string { return super.toString() + this.name }
  async save(s: string): Promise<string> { return (await fetch(this.name + s)).text() }
}
export const tools = { tidy: (s: string): string => s.trim() + '#7', size: 3 }
export default function (s: string): string { return s.trimEnd() + '?9' }
export function today(): number { return 5 }
export function load(path: string): string { return readFileSync(path, 'utf8') }
import { readFileSync } from 'node:fs'
[1].forEach((n) => n + 1)
`,
  )
  writeFileSync(join(repo, 'src', 'shared.cjs'), 'exports.slow = async (s) => (await fetch(s)).text()\n')
  try {
    const r = run(['check', 'src/out-of-reach.ts'])
    assert.equal(r.code, 0)
    assert.match(r.out, /5 new or changed functions could not be asked/)
    assert.match(r.out, /later \(reaches outside\)/)
    const { data } = json('check', 'src/out-of-reach.ts')
    assert.deepEqual(Object.fromEntries(data.notAsked.map((f) => [f.name, f.why])), {
      later: 'outside',
      'Shop.toString': 'method',
      'Shop.save': 'outside',
      today: 'nothing',
      load: 'outside',
    })
    // Shop.label, tools.tidy, and the one without a name.
    assert.equal(data.checked, 3)
    assert.deepEqual(
      json('check', 'src/shared.cjs').data.notAsked.map((f) => f.name),
      ['slow'],
    )
  } finally {
    rmSync(file)
    rmSync(join(repo, 'src', 'shared.cjs'))
  }
  assert.deepEqual(json('check').data.notAsked, [], 'the rest of the repo has not changed')
  const labels = join(repo, 'src', 'server', 'labels.ts')
  const was = readFileSync(labels, 'utf8')
  try {
    writeFileSync(labels, was + '\nexport const louder = (s: string): string => s.toUpperCase() + "!"\n')
    const { data } = json('check')
    assert.ok(data.checked >= 1)
    assert.deepEqual(data.notAsked, [])
  } finally {
    writeFileSync(labels, was)
  }

  // What a program wrote is never looked at, so there is no need to talk about it.
  const made = join(repo, 'src', 'made.ts')
  writeFileSync(
    made,
    '// This file was automatically generated.\nexport const get = async (s: string) => s\n',
  )
  try {
    assert.deepEqual(json('check', 'src/made.ts').data.notAsked, [])
  } finally {
    rmSync(made)
  }

  // git lists a link to nowhere like any other new file, but nobody can read it.
  const lost = join(repo, 'src', 'lost.ts')
  try {
    symlinkSync('nowhere.ts', lost)
  } catch {
    return // symlinks are not allowed here
  }
  try {
    const { data, err } = json('check')
    assert.equal(err, '')
    assert.deepEqual(data.notAsked, [])
  } finally {
    unlinkSync(lost)
  }
})
test('the hook says once that it cannot tell anything yet', async () => {
  const input = JSON.stringify({ cwd: repo, tool_input: { file_path: join(repo, 'src/new-file.ts') } })
  const env = { REPOLLY_CACHE: join(temp, 'empty-cache') }
  const first = run(['hook'], { input, env })
  assert.equal(first.code, 2, 'silence would look as if there were no copy')
  assert.match(first.err, /has not looked at this folder/)
  assert.match(first.err, /npx -y repolly@\d+\.\d+\.\d+ --no-open/)
  assert.match(first.err, /offer/, 'to run code from a repo is for the user to decide')
  assert.equal(run(['hook'], { input, env }).code, 0, 'once is enough')

  // Some people open a new worktree for every session.
  const there = (tree) =>
    JSON.stringify({ cwd: tree, tool_input: { file_path: join(tree, 'src', 'server', 'labels.ts') } })
  const trees = ['session-1', 'session-2'].map((name) => join(temp, name))
  for (const tree of trees) git('worktree', 'add', '-q', '--detach', tree)
  try {
    assert.equal(run(['hook'], { input: there(trees[0]), env }).code, 0, 'the repo has heard it already')
    const other = { REPOLLY_CACHE: join(temp, 'worktree-cache') }
    const said = run(['hook'], { input: there(trees[0]), env: other })
    assert.equal(said.code, 2, 'a worktree can be the first as well')
    assert.match(said.err, /worktree needs a run of its own/)
    assert.equal(run(['hook'], { input: there(trees[1]), env: other }).code, 0, 'not again in the next one')
  } finally {
    for (const tree of trees) git('worktree', 'remove', '--force', tree)
  }

  // An index made by another version, or on another Node, is of no use either.
  const [slot] = readdirSync(cache).filter((f) => f.startsWith('shop-'))
  const index = join(cache, slot, 'index.json')
  const was = readFileSync(index, 'utf8')
  try {
    writeFileSync(index, was.replace(/"version":"[^"]+"/, '"version":"older"'))
    const old = run(['hook'], { input })
    assert.equal(old.code, 2)
    assert.match(old.err, /another version/)
    assert.equal(run(['hook'], { input }).code, 0, 'once is enough')
  } finally {
    writeFileSync(index, was)
  }
  // Claude often writes several files at the same moment.
  const crowd = { ...process.env, REPOLLY_CACHE: join(temp, 'crowded-cache') }
  const codes = await Promise.all(
    Array.from(
      { length: 6 },
      () =>
        new Promise((resolve) => {
          const p = spawn(process.execPath, [BIN, 'hook'], {
            cwd: repo,
            env: crowd,
            stdio: ['pipe', 'ignore', 'ignore'],
          })
          p.stdin.end(input)
          p.on('close', resolve)
        }),
    ),
  )
  assert.deepEqual(codes.sort(), [0, 0, 0, 0, 0, 2], 'only one of them says it')

  const boring = JSON.stringify({ cwd: repo, tool_input: { file_path: join(repo, 'src/new-file.test.ts') } })
  writeFileSync(join(repo, 'src/new-file.test.ts'), 'export const a = (n: number) => n\n')
  assert.equal(
    run(['hook'], { input: boring, env: { REPOLLY_CACHE: join(temp, 'other-cache') } }).code,
    0,
    'tests are never looked at',
  )
  rmSync(join(repo, 'src/new-file.test.ts'))
})
test('the skill knows how long the first run may take', () => {
  const skill = readFileSync(
    fileURLToPath(new URL('../plugin/skills/repolly/SKILL.md', import.meta.url)),
    'utf8',
  )
  assert.match(skill, /600000/, 'a command is cut off after two minutes otherwise, and nothing is kept')
})
test('diff shows answers that changed, also in functions nobody touched', () => {
  git('add', '-A')
  git('commit', '-qm', 'second')
  assert.match(run(['diff']).out, /./)
  edit(
    'packages/shared/src/index.ts',
    "currency: 'VND' }).format(amount)",
    "currency: 'VND' }).format(Math.round(amount / 1000) * 1000)",
  )
  edit('src/record.ts', 'if (!v || typeof v', 'if (v === null || v === undefined || typeof v')
  edit(
    'src/text.ts',
    'export const clipTitle = (title: string, max: number) => clip(title, max)',
    '// nothing but a comment\nexport const clipTitle = (title: string, max: number) => clip(title, max)',
  )
  const { data } = json('diff')
  const changed = Object.fromEntries(data.changed.map((c) => [c.name, c]))
  assert.equal(changed.formatVnd?.edited, true)
  assert.equal(changed.priceTag?.edited, false, 'nobody touched it, but it uses formatVnd')
  assert.equal(changed.toMoney, undefined, 'has a formatter of its own')
  assert.notEqual(changed.formatVnd.examples[0].before, changed.formatVnd.examples[0].after)
  assert.ok(
    data.same.some((f) => f.name === 'isPlainObject'),
    'written differently, still the same',
  )
  assert.equal(changed.clipTitle, undefined)
  const r = run(['diff'])
  assert.match(r.out, /you edited gives other answers/)
  assert.match(r.out, /you did not touch changed too/)
  git('checkout', '-q', '.')
})
test('two runs at once do not get in the way of each other', async () => {
  const env = { ...process.env, REPOLLY_CACHE: join(temp, 'shared'), NO_COLOR: '1' }
  const both = await Promise.all(
    [0, 300].map(async (wait) => {
      await new Promise((r) => setTimeout(r, wait))
      const p = spawn(process.execPath, [BIN, '--json'], { cwd: repo, env })
      let out = ''
      p.stdout.setEncoding('utf8').on('data', (d) => (out += d))
      await new Promise((r) => p.on('close', r))
      return JSON.parse(out)
    }),
  )
  const flocks = (x) => x.flocks.map((g) => g.functions.map((f) => f.name + f.file).sort())
  assert.ok(both[0].flocks.length > 5)
  assert.deepEqual(flocks(both[0]), flocks(both[1]))
  const slots = readdirSync(join(temp, 'shared')).flatMap((d) => readdirSync(join(temp, 'shared', d)))
  assert.ok(slots.filter((f) => f.startsWith('main-')).length <= 2)
  assert.deepEqual(
    slots.filter((f) => /^(job|index)-/.test(f)),
    [],
  )
})
test('works behind a symlink, like the temp folder on a Mac', (t) => {
  const link = join(temp, 'detour')
  try {
    symlinkSync(repo, link, 'junction')
    mkdirSync(join(temp, 'real-cache'))
    symlinkSync(join(temp, 'real-cache'), join(temp, 'cache-link'), 'junction')
  } catch {
    return t.skip('symlinks are not allowed here')
  }
  const r = run([link, '--json'], { env: { REPOLLY_CACHE: join(temp, 'cache-link') } })
  assert.equal(r.code, 0, r.err)
  assert.ok(JSON.parse(r.out).flocks.length > 5)
})
test('works without git', () => {
  const plain = join(temp, 'no-git')
  mkdirSync(plain)
  writeFileSync(join(plain, 'a.js'), 'export const up = (s) => s.trim().toUpperCase()\n')
  writeFileSync(join(plain, 'b.js'), 'export function loud(text) {\n  return text.toUpperCase().trim()\n}\n')
  const r = run([plain, '--json'], { cwd: temp })
  assert.equal(r.code, 0, r.err)
  assert.equal(JSON.parse(r.out).flocks.length, 1)
})
test('says so when there is nothing to find', () => {
  const lonely = join(temp, 'lonely')
  mkdirSync(lonely)
  writeFileSync(join(lonely, 'README.md'), '# Hello\n')
  assert.match(run([lonely]).out, /no function that can be asked/)
  writeFileSync(join(lonely, 'a.js'), 'export const twice = (n) => n * 2\n')
  assert.match(run([lonely]).out, /No two of them do the same/)
})
test('wrong use gives one clear line, no stack trace', () => {
  for (const args of [
    ['nonsense'],
    ['find'],
    ['find', 'x'],
    ['same', 'clip'],
    ['same', 'clip', 'nobody'],
    ['check', 'missing.ts'],
    ['show'],
    ['show', 'nobody'],
    ['diff', 'no-such-branch'],
    ['--nonsense'],
  ]) {
    const r = run(args)
    assert.equal(r.code, 1, args.join(' '))
    assert.ok(r.err.trim(), args.join(' '))
    assert.doesNotMatch(r.out + r.err, /\n\s+at .*:\d+:\d+/, args.join(' '))
  }
  assert.equal(run(['--help']).code, 0)
  assert.match(run(['--version']).out, /^\d+\.\d+\.\d+/)
})
test('never cuts an answer short to make room for a long path', () => {
  const folder = join(repo, 'src', 'modules', 'shipping', 'services', 'history')
  const stamp = (end) =>
    `export const stampOf = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, ${end}).replace('T', ' at ') : 'at ' + typeof v)\n`
  mkdirSync(folder, { recursive: true })
  try {
    writeFileSync(join(folder, 'shipping-history-query-service.ts'), stamp(19))
    writeFileSync(join(folder, 'shipping-history-export-service.ts'), stamp(16))
    const { out } = run([])
    assert.match(out, /"\d{4}-\d\d-\d\d at \d\d:\d\d:\d\d"\s+\S+shipping-history-query-service\.ts:1\n/)
  } finally {
    rmSync(join(repo, 'src', 'modules'), { recursive: true })
  }
})
