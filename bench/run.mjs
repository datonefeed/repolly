// Measures real repositories at the commits in repos.json and compares every flock with the expected ones.
//   npm run bench                    all of them
//   npm run bench -- cline astro     a few
//   npm run bench -- --accept cline  save the new result as expected, once you have read the code of what changed
//   npm run bench -- --last          use the last measurement of this version instead of a new one
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { build, load } from '../lib/index.mjs'
import { drifted, num as n } from '../lib/print.mjs'
import { chosen, fetchRepo, HERE, label } from './repos.mjs'

const args = process.argv.slice(2)
const accept = args.includes('--accept')
const last = args.includes('--last')
const RESULTS = join(HERE, 'results.json')
const results = existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, 'utf8')) : {}
const key = (l) => l.join('\n      ')
let bad = 0
const sum = { ran: 0, copies: 0, flocks: 0, drifted: 0, asked: 0, seconds: 0 }

for (const r of chosen(args)) {
  const dir = fetchRepo(r)
  const ix = (last && load(dir)) || (await build(dir))
  const by = new Map(ix.fns.map((f) => [f.i, f]))
  const all = drifted(ix.apart, by)
  const apart = all.filter((q) => !q.aside)
  const names = (list) => list.map((i) => label(by.get(i))).sort()
  const order = (a, b) => b.length - a.length || (a[0] < b[0] ? -1 : 1)
  const now = {
    flocks: ix.flocks.map((g) => names(g.fns)).sort(order),
    drifted: apart.map((q) => q.versions.map((v) => label(by.get(v[0]))).sort()).sort(order),
  }
  const { files, named, askable, ran, asked, left } = ix.count
  const m = {
    files,
    named,
    askable,
    ran,
    left,
    asked,
    copies: ix.flocks.reduce((n, g) => n + g.copies, 0),
    flocks: ix.flocks.length,
    reworded: ix.flocks.filter((g) => g.ways > 1).length,
    drifted: apart.length,
    variants: all.length - apart.length,
    seconds: Math.round(ix.ms / 1000),
  }
  for (const k in sum) sum[k] += m[k]
  const file = join(HERE, 'expected', r.id + '.json')
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { flocks: [], drifted: [] }
  const changes = ['flocks', 'drifted'].flatMap((what) => {
    const [a, b] = [new Set(old[what].map(key)), new Set(now[what].map(key))]
    return [
      ...[...a].filter((k) => !b.has(k)).map((k) => `  gone from ${what}\n      ${k}`),
      ...[...b].filter((k) => !a.has(k)).map((k) => `  new in ${what}\n      ${k}`),
    ]
  })
  console.log(
    `${r.id.padEnd(15)} ran ${String(ran).padStart(5)}  copies ${String(m.copies).padStart(4)}  flocks ${String(m.flocks).padStart(3)}  drifted ${String(m.drifted).padStart(3)}  ${String(m.seconds).padStart(4)} s  ${!changes.length ? 'as expected' : accept ? 'saved' : 'DIFFERENT'}`,
  )
  if (accept) {
    writeFileSync(file, JSON.stringify(now, null, 1) + '\n')
    results[r.id] = m
    writeFileSync(RESULTS, JSON.stringify(results, null, 2) + '\n')
  } else if (changes.length) {
    bad++
    console.log(changes.join('\n'))
  }
}
console.log(
  `${n(sum.copies)} copies among ${n(sum.ran)} functions, ${n(sum.flocks)} flocks, ${n(sum.drifted)} drifted apart, ${n(sum.asked)} questions, ${n(sum.seconds)} seconds.`,
)
process.exit(bad ? 1 : 0)
