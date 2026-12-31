// repolly fix, in a small shop with two packages: which copies go, how the import is written, and what has to stay.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { No, rewrite, take } from '../lib/fixtext.mjs'

const BIN = fileURLToPath(new URL('../bin/repolly.mjs', import.meta.url))
const temp = mkdtempSync(join(tmpdir(), 'repolly-fix-'))
process.on('exit', () => rmSync(temp, { recursive: true, force: true }))
const repo = join(temp, 'shop')
const put = (file, text) => {
  mkdirSync(dirname(join(repo, file)), { recursive: true })
  writeFileSync(join(repo, file), text)
}
const read = (file) => readFileSync(join(repo, file), 'utf8')
const git = (...args) => {
  const all = [
    '-C',
    repo,
    '-c',
    'user.name=t',
    '-c',
    'user.email=t@example.com',
    '-c',
    'commit.gpgsign=false',
  ]
  const r = spawnSync('git', [...all, ...args], { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stderr)
  return r.stdout
}
const run = (...args) => {
  const env = { ...process.env, REPOLLY_CACHE: join(temp, 'cache'), GITHUB_ACTIONS: '' }
  const r = spawnSync(process.execPath, [BIN, ...args], { cwd: repo, encoding: 'utf8', env })
  assert.equal(r.status, 0, r.stderr + r.stdout)
  return r.stdout
}

const slug = (name, head = '') => `${head}function ${name}(title: string) {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}`
put('package.json', '{ "name": "shop", "private": true, "workspaces": ["packages/*", "apps/*"] }')
put('packages/shared/package.json', '{ "name": "@shop/shared", "exports": { ".": "./src/index.ts" } }')
put('packages/shared/src/index.ts', "export * from './text'\n")
put(
  'packages/shared/src/text.ts',
  `/** For addresses. */
export ${slug('slugify')}

export function clip(text: string, max = 50) {
  if (text.length <= max) return text
  return text.slice(0, max - 1) + '…'
}

export function initials(name: string) {
  const parts = name.trim().split(/\\s+/)
  return parts.map((p) => p.charAt(0).toUpperCase()).join('')
}

export function firstWord(text: string) {
  const [first] = text.trim().split(' ')
  return first
}
`,
)
const web = '{ "name": "web", "dependencies": { "@shop/shared": "workspace:*" } }'
put('apps/web/package.json', web)
put(
  'apps/web/tsconfig.json',
  '{ "compilerOptions": { "strict": true, "module": "esnext", "moduleResolution": "bundler", "target": "es2022", "jsx": "preserve", "baseUrl": ".", "paths": { "@/*": ["./src/*"] } }, "include": ["src"] }',
)
put(
  'apps/web/src/lib/size.ts',
  `const UNITS = ['B', 'KB', 'MB', 'GB']

export function formatSize(bytes: number) {
  let n = bytes
  let i = 0
  while (n >= 1024 && i < UNITS.length - 1) {
    n /= 1024
    i++
  }
  return \`\${n.toFixed(1)} \${UNITS[i]}\`
}

export function kindOf(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot < 0 ? 'none' : name.slice(dot + 1).toLowerCase()
}
`,
)
// In a package that asks for @shop/shared already, and with a helper that only the copy needs.
put(
  'apps/web/src/components/card.ts',
  `'use client'

import { kindOf } from '@/lib/size'

const units = ['B', 'KB', 'MB', 'GB']

// How large it is.
function formatSize(bytes: number): string {
  let rest = bytes
  let unit = 0
  while (rest >= 1024 && unit < units.length - 1) {
    rest = rest / 1024
    unit += 1
  }
  return \`\${rest.toFixed(1)} \${units[unit]}\`
}

${slug('makeSlug')}

export function cardOf(file: { name: string; size: number }) {
  return { id: makeSlug(file.name), text: formatSize(file.size), kind: kindOf(file.name) }
}
`,
)
// Others import it from here, and they still can.
put('apps/web/src/lib/slug.ts', slug('slugify', 'export ') + '\n')
put(
  'apps/web/src/lib/links.ts',
  "import { slugify } from './slug'\n\nexport const linkTo = (title: string) => '/p/' + slugify(title)\n",
)
// list.map(shorten) would hand clip() the index as its second argument.
put(
  'apps/web/src/lib/names.ts',
  `import { slugify } from './slug'

function clipName(text: string) {
  if (text.length <= 50) return text
  return text.slice(0, 49) + '…'
}
export const allNames = (names: string[]) => names.map(clipName)
export const allSlugs = (names: string[]) => names.map((n) => slugify(n))
`,
)
// TypeScript knows that this one says one of three words.
put(
  'apps/web/src/lib/icon.ts',
  `type Kind = 'none' | 'png' | 'pdf'
function kindOfFile(name: string): Kind {
  const dot = name.lastIndexOf('.')
  return (dot < 0 ? 'none' : name.slice(dot + 1).toLowerCase()) as Kind
}
const ICONS: Record<Kind, string> = { none: '-', png: 'P', pdf: 'D' }
export const iconFor = (name: string) => ICONS[kindOfFile(name)]
`,
)
// This one may be called without a name, and here TypeScript does not mind.
put('apps/old/package.json', web.replace('web', 'old'))
put(
  'apps/old/tsconfig.json',
  '{ "compilerOptions": { "strict": false, "module": "esnext", "moduleResolution": "bundler", "target": "es2022" } }',
)
put(
  'apps/old/src/people.ts',
  `import { clip } from '@shop/shared'

export function initialsOf(name?: string) {
  const parts = (name ?? '').trim().split(/\\s+/)
  return parts.map((p) => p.charAt(0).toUpperCase()).join('')
}
export const badge = (name?: string) => '(' + clip(initialsOf(name)) + ')'
`,
)
// Two in one file.
put(
  'apps/web/src/lib/words.ts',
  `export function countWords(text: string) {
  const words = text.trim().split(/\\s+/)
  return words.filter(Boolean).length
}

export function wordCount(text: string) {
  let n = 0
  for (const word of text.trim().split(/\\s+/)) if (word) n++
  return n
}

export const isLong = (text: string) => wordCount(text) > 100
`,
)
// Nobody can import these two where they are. So one of them moves to where such things are, and takes along what it needs.
const price = (name, more) => `import { clip } from '@shop/shared'
${more}
const CENTS = 100

// Cents to a price.
function ${name}(cents: number, currency: string) {
  const sign = cents < 0 ? '-' : ''
  return sign + (Math.abs(cents) / CENTS).toFixed(2) + ' ' + clip(currency, 8)
}
`
put(
  'apps/web/src/cart/total.ts',
  price('toPrice', '') + "\nexport const total = (cents: number) => toPrice(cents, 'EUR')\n",
)
put(
  'apps/web/src/orders/row.ts',
  price('toPriceText', "import { kindOf } from '../lib/size'") +
    "\nexport const row = (cents: number, file: string) => kindOf(file) + toPriceText(cents, 'USD')\n",
)
// A package that does not ask for @shop/shared.
put('apps/tool/package.json', '{ "name": "tool" }')
put('apps/tool/src/slug.ts', slug('slugify', 'export ') + '\n')
// A tool writes this one, and will do so again.
put('apps/web/src/generated/client.ts', slug('slugOf', 'export ') + '\n')
// Somebody has thought about this one.
put(
  'apps/web/src/lib/worker.ts',
  `// repolly-ignore: the worker is loaded by itself and must stay small
export ${slug('slugify')}
`,
)
git('init', '-q')
git('add', '-A')
git('commit', '-qm', 'first')

test('takes the copies out, and leaves the ones that have to stay', () => {
  const all = Object.fromEntries(
    git('ls-files')
      .trim()
      .split('\n')
      .map((f) => [f, read(f)]),
  )
  const dry = JSON.parse(run('fix', '--dry-run', '--json'))
  assert.equal(git('status', '--porcelain'), '', 'a dry run writes nothing')
  assert.equal(dry.written, false)

  const r = JSON.parse(run('fix', '--json'))
  assert.equal(r.written, true)
  const gone = r.merged
    .map((m) => `${m.function.file}:${m.function.name} -> ${m.use.name} ${m.from ?? ''}`)
    .sort()
  assert.deepEqual(gone, [
    'apps/web/src/cart/total.ts:toPrice -> toPrice ../lib/toPrice',
    'apps/web/src/components/card.ts:formatSize -> formatSize @/lib/size',
    'apps/web/src/components/card.ts:makeSlug -> slugify @shop/shared',
    'apps/web/src/lib/slug.ts:slugify -> slugify @shop/shared',
    'apps/web/src/lib/words.ts:wordCount -> countWords ',
    'apps/web/src/orders/row.ts:toPriceText -> toPrice ../lib/toPrice',
  ])
  assert.equal(
    read('apps/web/src/components/card.ts'),
    `'use client'

import { formatSize, kindOf } from '@/lib/size'
import { slugify as makeSlug } from '@shop/shared'

export function cardOf(file: { name: string; size: number }) {
  return { id: makeSlug(file.name), text: formatSize(file.size), kind: kindOf(file.name) }
}
`,
  )
  assert.equal(read('apps/web/src/lib/slug.ts'), "export { slugify } from '@shop/shared'\n")
  assert.match(read('apps/web/src/lib/words.ts'), /^export \{ countWords as wordCount \}$/m)
  assert.match(read('apps/web/src/lib/words.ts'), /=> countWords\(text\) > 100/)
  assert.equal(
    read('apps/web/src/orders/row.ts'),
    `import { kindOf } from '../lib/size'
import { toPrice as toPriceText } from '../lib/toPrice'

export const row = (cents: number, file: string) => kindOf(file) + toPriceText(cents, 'USD')
`,
  )
  assert.equal(
    read('apps/web/src/lib/toPrice.ts'),
    `import { clip } from '@shop/shared'

const CENTS = 100

// Cents to a price.
export function toPrice(cents: number, currency: string) {
  const sign = cents < 0 ? '-' : ''
  return sign + (Math.abs(cents) / CENTS).toFixed(2) + ' ' + clip(currency, 8)
}
`,
  )
  const changed = new Set(r.files)
  for (const [f, text] of Object.entries(all)) assert.equal(read(f) === text, !changed.has(f), f)

  const why = Object.fromEntries(r.left.map((x) => [x.function.name + ' ' + x.function.file, x.why]))
  assert.equal(why['clipName apps/web/src/lib/names.ts'], 'more')
  assert.equal(why['kindOfFile apps/web/src/lib/icon.ts'], 'types')
  assert.equal(why['initialsOf apps/old/src/people.ts'], 'answers')
  assert.equal(why['slugify apps/tool/src/slug.ts'], 'reach')
  assert.equal(why['slugOf apps/web/src/generated/client.ts'], 'made')
  assert.ok(r.questions > 5000)
  assert.ok(r.checkedByTypeScript >= 4)
  // Nobody is left who could go, and nobody gives another answer than before.
  const diff = JSON.parse(run('diff', '--json'))
  assert.deepEqual(diff.changed, [])
  assert.deepEqual(JSON.parse(run('fix', '--json', '--force')).merged, [])
  git('checkout', '-q', '.')
  git('clean', '-fdq')
})
test('keeps its hands off changes that are not committed, and only does what it is asked for', () => {
  put('apps/web/src/lib/words.ts', read('apps/web/src/lib/words.ts') + '\nexport const half = 1\n')
  const r = JSON.parse(run('fix', 'apps/web/src/lib', '--json', '--dry-run'))
  assert.deepEqual(
    r.merged.map((m) => m.function.name),
    ['slugify'],
  )
  assert.ok(r.left.some((x) => x.function.file.endsWith('words.ts') && x.why === 'dirty'))
  const forced = JSON.parse(run('fix', 'wordCount', '--json', '--dry-run', '--force'))
  assert.deepEqual(
    forced.merged.map((m) => m.function.name),
    ['wordCount'],
  )
  git('checkout', '-q', '.')
})
test('says it in words as well', () => {
  const said = run('fix', '--dry-run')
  assert.match(said, /6 copies would go, and \d+ lines with them\. 6 files\./)
  assert.match(said, /Not one answer changed\./)
  assert.match(said, /TypeScript has nothing new to say about \d+ files\./)
  assert.match(said, /TypeScript would not like it/)
  assert.match(said, /Nothing was written, because of --dry-run\./)
})

// ---------------------------------------------------------------- one file at a time
const after = (text, job, file = 'a.ts') => rewrite(file, text, job).text
const cut = { name: 'cut', spec: './text', kept: 'clip' }
const refuses = (text, job, why) =>
  assert.throws(
    () => after(text, job),
    (e) => e instanceof No && e.message === why,
  )

test('writes like the file it is in', () => {
  // Double quotes, semicolons, tabs, and Windows.
  assert.equal(
    after(
      'import x from "x";\r\n\r\nfunction cut(a: string) {\r\n\treturn a;\r\n}\r\n\r\nexport const y = cut(x);\r\n',
      { drop: [cut] },
    ),
    'import x from "x";\r\nimport { clip as cut } from "./text";\r\n\r\nexport const y = cut(x);\r\n',
  )
  // An import from there already, on several lines and in order.
  assert.equal(
    after(
      `import {\n  b,\n  d,\n} from './text'\nconst cut = (a: string) => {\n  return a\n}\nexport { b, cut, d }\n`,
      { drop: [cut] },
    ),
    `import {\n  b,\n  clip as cut,\n  d,\n} from './text'\nexport { b, cut, d }\n`,
  )
  // Below what belongs to the whole file, and above nothing else.
  assert.equal(
    after(
      `/* eslint-disable */\n'use client'\n\n// Cuts.\nfunction cut(a: string) {\n  return a\n}\n\nexport const y = cut('')\n`,
      { drop: [cut] },
    ),
    `/* eslint-disable */\n'use client'\n\nimport { clip as cut } from './text'\n\nexport const y = cut('')\n`,
  )
})
test('leaves nothing behind that only the copy has used, and nothing else out', () => {
  const text = `import { pad, trim } from './pad'
import type { Size } from './size'

type Options = { max: Size }
const DOTS = '…'
const started = start()
// ---------------- small things
function dots(s: string) {
  return s + DOTS
}

/** Cuts. */
export function cut(text: string, o: Options) {
  return dots(pad(text, o.max)) + started
}

export const title = (t: string) => cut(trim(t), { max: 5 })
`
  assert.equal(
    after(text, { drop: [cut] }),
    `import { trim } from './pad'
import { clip as cut } from './text'

const started = start()
// ---------------- small things

export { cut }

export const title = (t: string) => cut(trim(t), { max: 5 })
`,
  )
})
test('knows when a name means something else', () => {
  const two = `function clip(a: string) {\n  return a.trim()\n}\nfunction cut(a: string) {\n  return a.trim()\n}\n`
  const same = { drop: [{ name: 'cut', same: 'clip' }] }
  assert.match(
    after(two + `export const f = { cut, g: (cut: string) => cut }\n`, same),
    /\{ cut: clip, g: \(cut: string\) => cut \}/,
  )
  refuses(two + `export const f = (clip: string) => cut(clip)\n`, same, 'shadow')
})
test('says no when the text of a function matters, or something hangs on it', () => {
  const own = `function cut(a: string) {\n  return a.trim()\n}\n`
  refuses(own + `cut.max = 5\n`, { drop: [cut] }, 'attached')
  refuses(own + `page.evaluate(\`(\${cut})()\`)\n`, { drop: [cut] }, 'text')
  refuses(own + `send(cut.toString())\n`, { drop: [cut] }, 'text')
  refuses(own.replace('function cut', 'let cut = function') + `cut = null\n`, { drop: [cut] }, 'variable')
  refuses(own + `list.map(cut)\n`, { drop: [{ ...cut, max: 1 }] }, 'more')
  assert.ok(after(own + `list.map((x) => cut(x))\n`, { drop: [{ ...cut, max: 1 }] }))
})
test('takes care of lines without semicolons', () => {
  assert.equal(
    after(
      `import x from 'x'\nconst cut = (a) => {\n  return a.trim()\n}\n;[1, 2].forEach(cut)\n`,
      { drop: [cut] },
      'a.js',
    ),
    `import x from 'x'\nimport { clip as cut } from './text'\n;[1, 2].forEach(cut)\n`,
  )
})
const same = { drop: [{ name: 'cut', same: 'clip' }] }
const FN = `function cut(a) {\n  return a.trim()\n}\n`
const CLIP = `const clip = (a) => a.trim()\n`
test('the one that stays has to be there in time, and it has to stay', () => {
  // cut() is there from the first line on, and clip is not. start() is called before.
  const early = `export const first = start()\nfunction start() {\n  return cut(' a ')\n}\n`
  refuses(early + CLIP + FN, same, 'order')
  refuses(`export default cut\n` + CLIP + FN, same, 'order')
  assert.ok(after(`export const wrap = (a) => cut(a)\n` + CLIP + FN, same))
  // Nobody is called here, but clip has to be there all the same.
  refuses(`export const table = { cut }\n` + CLIP + FN, same, 'order')
  // The one that stays may come later, as long as nobody needs it before.
  const later = `const cut = (a) => a.trim()\n`
  assert.ok(after(later + CLIP + `export const x = cut(' a ')\n`, same))
  refuses(later + `export const x = cut(' a ')\n` + CLIP, same, 'order')
  // Only the copy has used it so far.
  assert.equal(
    after(CLIP + `function cut(a) {\n  return a && clip(a)\n}\nexport const x = cut(' a ')\n`, same),
    CLIP + `export const x = clip(' a ')\n`,
  )
  // It would only call itself.
  refuses(FN + `const clip = (a) => cut(a)\nexport const x = cut(' a ')\n`, same, 'answers')
  // <row /> is an element, and no function any more.
  const rows = `function row(p) {\n  return p.a\n}\nfunction Row(p) {\n  return p.a\n}\nexport const x = <Row a="1" />\n`
  assert.throws(() => after(rows, { drop: [{ name: 'Row', same: 'row' }] }, 'a.jsx'), { message: 'shadow' })
})
test('throws away the comment of the function and no other one', () => {
  const x = `export const x = cut('a')\n`
  const by = `import { clip as cut } from './text'\n\n`
  const goes = (head, fn = FN) => assert.equal(after(head + fn + x, { drop: [cut] }), head + by + x)
  goes(`// SPDX-License-Identifier: MIT\n// This file is part of Foo. See COPYING.\n`)
  goes(`/**\n * Texts, for the whole app.\n */\n`, `/** Cuts. */\n` + FN)
  goes(`/** @typedef {{ max: number }} Options */\n`)
  goes(`/* global $ */\n`)
  // The first import goes, and what is on top of it is about the file.
  assert.equal(
    after(
      `// @vitest-environment jsdom\nimport { pad } from './pad'\nimport { b } from './b'\n\nfunction cut(a) {\n  return pad(a)\n}\nexport const x = b(cut('a'))\n`,
      { drop: [cut] },
    ),
    `// @vitest-environment jsdom\nimport { b } from './b'\nimport { clip as cut } from './text'\n\nexport const x = b(cut('a'))\n`,
  )
  // Headers of a part, whatever they are made of. The first import does not go in there.
  for (const line of ['/////////////////////', '// ==========', '// #region texts']) {
    const title = line.startsWith('// #') ? line + '\n' : `${line}\n// Texts\n${line}\n`
    assert.equal(after(title + FN + x, { drop: [cut] }), by + title + x)
  }
  // This one only talks about a licence, and the ; after a function is nobody's.
  assert.equal(
    after(
      `import q from 'q'\n\n/** Cuts the text of a license. */\nfunction cut(a) {\n  return a\n};\n\n${x}`,
      { drop: [cut] },
    ),
    `import q from 'q'\nimport { clip as cut } from './text'\n\n${x}`,
  )
})
test('only throws away what does nothing, and all of that', () => {
  const uses = `function cut(a) {\n  return a + H\n}\nexport const x = cut('a')\n`
  const by = `import { clip as cut } from './text'\n\n`
  for (const line of [
    'const H = ++count',
    'const H = names.map((n) => seen.push(n))',
    'const H = Array.from(names, note)',
    'const H = { [next()]: 1 }',
    'const H = Object.freeze(shared)',
  ])
    assert.match(after(`${line}\n${uses}`, { drop: [cut] }), /^const H = /m, line)
  for (const line of [
    `const H = typeof window === 'undefined' ? 1 : 2`,
    `const H = new Intl.NumberFormat('en')`,
    `let H = 0`,
    `const H = ['a', 'b'].map((n) => n.toUpperCase())`,
  ])
    assert.equal(after(`${line}\n${uses}`, { drop: [cut] }), by + `export const x = cut('a')\n`, line)
  // Two that only call each other.
  const two = `const odd = (n) => (n ? even(n - 1) : false)\nconst even = (n) => (n ? odd(n - 1) : true)\n`
  assert.equal(
    after(two + `function cut(a) {\n  return even(a)\n}\nexport const x = cut('a')\n`, { drop: [cut] }),
    by + `export const x = cut('a')\n`,
  )
  // Every <tag> calls jsx, and a comment needs Row.
  const tags = `/** @jsx jsx */\nimport { css, jsx } from 'e'\n\nfunction cut(a) {\n  return css(a, jsx)\n}\nexport const x = <b>{cut('a')}</b>\n`
  assert.match(after(tags, { drop: [cut] }, 'a.jsx'), /^\/\*\* @jsx jsx \*\/\nimport \{ jsx \} from 'e'\n/)
  const typed = `import { Row } from './row.js'\n\nfunction cut(a) {\n  return a instanceof Row\n}\n/** @param {Row} r */\nexport const x = (r) => cut(r)\n`
  assert.match(after(typed, { drop: [cut] }, 'a.js'), /^import \{ Row \} from/)
})
test('writes the names, the braces and the line ends that are there already', () => {
  const x = `export const x = b(cut('a'))\n`
  const with_ = (head) => after(`${head}\n\n${FN}\n${x}`, { drop: [cut] })
  assert.equal(
    with_(`import { b, clip } from './text'`),
    `import { b, clip } from './text'\n\nexport const x = b(clip('a'))\n`,
  )
  assert.equal(with_(`import {b} from './text'`), `import {b, clip as cut} from './text'\n\n${x}`)
  assert.equal(
    with_(`import {b} from './b'`),
    `import {b} from './b'\nimport {clip as cut} from './text'\n\n${x}`,
  )
  // In order, and in front of what comes last on purpose.
  assert.equal(
    with_(`import { a } from './a'\nimport { b } from './b'\nimport { z } from './z'\nimport './x.css'`),
    `import { a } from './a'\nimport { b } from './b'\nimport { clip as cut } from './text'\nimport { z } from './z'\nimport './x.css'\n\n${x}`,
  )
  // One line that came from Windows does not decide.
  assert.doesNotMatch(with_(`import { b } from './b'\nconst y = 1\r`), /'\r\n/)
  // The formatter breaks a line after 80 letters here, although one text is longer.
  const long = `const text = 'nobody can break a text like this one, however long it is, and so it says nothing about lines'`
  assert.equal(
    with_(`import { aLongName, anotherLongName, b, thirdLongName } from './text'\n\n${long}`),
    `import {\n  aLongName,\n  anotherLongName,\n  b,\n  clip as cut,\n  thirdLongName,\n} from './text'\n\n${long}\n\n${x}`,
  )
  // Two copies of the same one.
  assert.equal(
    after(FN + FN.replace('cut', 'clip') + `export const x = cut('a') + clip('b')\n`, {
      drop: [cut, { ...cut, name: 'clip' }],
    }),
    `import { clip } from './text'\n\nexport const x = clip('a') + clip('b')\n`,
  )
})
test('a function moves with everything it needs, or not at all', () => {
  const code = (text, file = 'a.ts') => take(file, text, 'cut').code
  const stays = (text, file = 'a.ts') => assert.throws(() => code(text, file), { message: 'tangled' })
  const fn = (body, head = '') => `${head}export function cut(a) {\n  return ${body}\n}\n`
  stays(fn('a + sep', `const { sep } = path\n`))
  stays(fn('a + level', `if (a) {\n  var level = 3\n}\n`))
  stays(fn(`import('./x').then((m) => m[a])`))
  stays(fn(`new URL(a, import.meta.url)`))
  stays(fn(`data[a]`, `import data from './x.json' with { type: 'json' }\n`))
  stays(`/** @typedef {{ a: string }} Row */\n\n/** @param {Row} a */\n${fn('a.a')}`, 'a.js')
  stays(`export const b = 1\n\n/** From lodash, Copyright JS Foundation. */\n${fn('a')}`)
  assert.equal(
    code(
      `/** One. */\nfunction cut(a: string): string\nfunction cut(a: number): number\nfunction cut(a: any) {\n  return a\n}\n`,
    ),
    `/** One. */\nexport function cut(a: string): string\nexport function cut(a: number): number\nexport function cut(a: any) {\n  return a\n}`,
  )
})
test('a function moves in, and its imports with it', () => {
  const moved = take(
    'a.ts',
    `import type { A, B } from './types'\nimport { pad } from './pad'\n\nexport function two(a: A): B {\n  return pad(a)\n}\n`,
    'two',
  )
  assert.equal(
    after(`import type { Z } from './types'\n\nexport const one = (z: Z) => z\n`, { add: [moved] }),
    `import type { A, B, Z } from './types'\nimport { pad } from './pad'\n\nexport const one = (z: Z) => z\n\n${moved.code}\n`,
  )
  // pad goes with the copy, and the new one needs it.
  const both = `import { pad } from './pad'\n\nfunction cut(a) {\n  return pad(a)\n}\n\nexport const x = cut('a')\n`
  assert.match(after(both, { drop: [cut], add: [moved] }), /^import \{ pad \} from '\.\/pad'$/m)
  // It would call the one that this file has for itself.
  const parse = take('a.ts', `export function two(a: string) {\n  return parseInt(a, 10)\n}\n`, 'two')
  refuses(`export function parseInt(a: string) {\n  return a\n}\n`, { add: [parse] }, 'shadow')
  refuses(`import type { pad } from './pad'\n\nexport type P = typeof pad\n`, { add: [moved] }, 'shadow')
  // The line gets too long. A comma after ...rest would be no JavaScript.
  const long = `(firstOfThem, secondOfThem, thirdOfThem, fourth, ...rest) => {\n  return rest\n}\n`
  assert.equal(
    after(`const clip = ${long}`, { hand: ['clip'] }, 'a.js'),
    `export const clip = (\n  firstOfThem,\n  secondOfThem,\n  thirdOfThem,\n  fourth,\n  ...rest\n) => {\n  return rest\n}\n`,
  )
  // All signatures, or none.
  const many = `function clip(a: string): string\nfunction clip(a: any) {\n  return a\n}\n`
  assert.equal(after(many, { hand: ['clip'] }), many.replaceAll('function', 'export function'))
})
