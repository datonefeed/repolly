// Builds the website in docs/ from the measurements. Run `npm run bench` first.
//   npm run site
//   npm run site -- --out=/tmp/site cline vscode    a try with two of them, somewhere else
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chosen, fetchRepo } from '../bench/repos.mjs'
import { hear } from '../lib/find.mjs'
import { load, real } from '../lib/index.mjs'
import { cacheDir } from '../lib/lock.mjs'
import { num as n } from '../lib/print.mjs'
import { js, page, pageData } from '../lib/report.mjs'

const HERE = fileURLToPath(new URL('.', import.meta.url))
const args = process.argv.slice(2)
const repos = chosen(args)
const OUT = resolve(args.find((a) => a.startsWith('--out='))?.slice(6) ?? join(HERE, '../docs'))
rmSync(OUT, { recursive: true, force: true })
mkdirSync(join(OUT, 'data'), { recursive: true })
mkdirSync(join(OUT, 'licenses'))

// Code is only copied to the page when it is under MIT or Apache 2.0. Folders called "ee" have a licence of
// their own.
const free = (r, file) => /^(MIT|Apache-2\.0)$/.test(r.license) && !/(^|\/)ee\//.test(file)
const hide = (r, data) => {
  for (const c of data.flocks.flatMap((g) => g.code)) if (!free(r, c.at[1])) c.text = null
  for (const v of data.drift.flatMap((q) => q.versions)) {
    if (!free(r, data.files[data.fns[v.who[0]][0]])) v.text = null
    for (const u of v.uses ?? []) if (!free(r, u.at[1])) u.text = null
  }
  return data
}

const all = []
const names = new Map()
for (const r of repos) {
  const file = join(cacheDir(real(fetchRepo(r))), 'index.json')
  if (!existsSync(file)) {
    console.log(`${r.id} has not been measured yet: npm run bench -- ${r.id}`)
    process.exit(1)
  }
  const ix = JSON.parse(readFileSync(file, 'utf8'))
  const now = load(ix.root)
  const hello = now ? await hear({ fns: now.fns, ix: now }, 'Hello, World!') : []
  const data = hide(r, { ...pageData({ ...ix, remote: r.repo, sha: r.sha }, hello), root: '' })
  if (free(r, '')) {
    const papers = readdirSync(ix.root)
      .filter((f) => /^(licen[sc]e|notice)/i.test(f))
      .sort()
    if (!papers.some((f) => /^l/i.test(f))) throw new Error('no licence found in ' + r.id)
    writeFileSync(
      join(OUT, 'licenses', r.id + '.txt'),
      papers.map((f) => readFileSync(join(ix.root, f), 'utf8')).join('\n\n'),
    )
  }
  writeFileSync(join(OUT, 'data', r.id + '.json'), JSON.stringify(data))
  all.push({
    id: r.id,
    name: r.name,
    sha: r.sha,
    ran: data.ran,
    copies: data.copies,
    flocks: data.flocks.length,
    drift: data.drift.filter((q) => !q.aside).length,
  })
  for (const g of data.flocks)
    for (const name of g.who.map((i) => data.fns[i][1])) {
      const e = names.get(name) ?? { n: 0, repos: new Set() }
      e.n++
      e.repos.add(r.id)
      names.set(name, e)
    }
}
const parts = Object.fromEntries(
  readFileSync(join(HERE, 'parts.html'), 'utf8')
    .split(/^<!--PART:(\w+)-->\n/m)
    .slice(1)
    .reduce((out, x, i, list) => (i % 2 ? out : [...out, [x, list[i + 1]]]), []),
)
const often = [...names]
  .map(([name, e]) => [name, e.n, e.repos.size])
  .sort((a, b) => b[1] - a[1])
  .slice(0, 12)
parts.SCRIPT = parts.SCRIPT.replace('/*LIVE*/[]', () =>
  js(JSON.parse(readFileSync(join(HERE, 'live.json'), 'utf8'))),
)
  .replace('/*ALL*/[]', () => js(all))
  .replace('/*NAMES*/[]', () => js(often))

let html = page(null, parts)
const swap = (from, to) => {
  if (!html.includes(from)) throw new Error('not found in report/page.html: ' + from)
  html = html.replace(from, () => to)
}
swap(
  '<title>repolly</title>',
  `<title>repolly: find duplicate functions in JavaScript and TypeScript</title>
<meta name="description" content="Finds duplicate functions in JavaScript and TypeScript by running them and comparing their answers. Also finds copies that drifted apart, and shows which answers a change has really changed.">
<meta property="og:title" content="This function already exists">
<meta property="og:description" content="repolly finds duplicate functions by running them. Every bird is a function, and copies fly together.">
<meta property="og:image" content="https://datonefeed.github.io/repolly/social.jpg">
<meta name="twitter:card" content="summary_large_image">`,
)
swap('<h1 id="head"></h1>', '<h2 id="head"></h2>')
swap(
  '<button type="button" id="snap"',
  '<a id="star" class="glass" href="https://github.com/datonefeed/repolly"><svg class="i"><use href="#i-star"/></svg><span>GitHub</span></a><button type="button" id="snap"',
)
swap(
  '</defs>',
  `<symbol id="i-star" viewBox="0 0 24 24"><path d="m12 3.800 2.500 5.200 5.700.700-4.200 3.900 1.100 5.600-5.100-2.800-5.100 2.800L8 13.600 3.800 9.700l5.700-.700z"/></symbol>
<symbol id="i-copy" viewBox="0 0 24 24"><rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.800"/><path d="M15.500 5.400A2.800 2.800 0 0 0 13 4H6.800A2.800 2.800 0 0 0 4 6.800V13a2.800 2.800 0 0 0 1.400 2.400"/></symbol>
<symbol id="i-done" viewBox="0 0 24 24"><path d="m5 12.500 4.700 4.700L19.500 7.300"/></symbol>
</defs>`,
)
const shown = repos.filter((r) => free(r, '')).map((r) => `<a href="licenses/${r.id}.txt">${r.name}</a>`)
swap(
  '<p><a href="https://github.com/datonefeed/repolly">github.com/datonefeed/repolly</a></p>',
  `<p>The code on this page belongs to the projects it comes from, and is shown under their licences: ${shown.slice(0, -1).join(', ')} and ${shown.at(-1)}. The 50 functions you can talk to are from Cline, and only their type annotations were taken out.</p>
<p><a href="https://github.com/datonefeed/repolly">github.com/datonefeed/repolly</a></p>`,
)
writeFileSync(join(OUT, 'index.html'), html)
if (existsSync(join(HERE, 'social.jpg'))) copyFileSync(join(HERE, 'social.jpg'), join(OUT, 'social.jpg'))
writeFileSync(join(OUT, '.nojekyll'), '')

const sum = (k) => all.reduce((n, r) => n + r[k], 0)
console.log(
  `${all.length} projects: ${n(sum('ran'))} functions ran, ${n(sum('copies'))} are copies (${((100 * sum('copies')) / sum('ran')).toFixed(1)}%), ${n(sum('flocks'))} flocks, ${n(sum('drift'))} drifted.`,
)
for (const [name, k, r] of often) console.log(`  ${name}: ${k} in ${r} projects`)
