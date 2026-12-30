// repolly fix, in a small shop with two packages: which copies go, how the import is written, and what has to stay.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { No, rewrite } from '../lib/fixtext.mjs'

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
