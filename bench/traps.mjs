// Pairs of functions that look like copies and are not. Does repolly fall for any of them? See bench/traps/README.md.
//   npm run bench:traps             all of them
//   npm run bench:traps -- clock    one file, or as many as you name
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { HERE } from './repos.mjs'

const home = join(HERE, 'traps')
const wanted = process.argv.slice(2).filter((x) => !x.startsWith('-'))
// They are always asked anew, and leave nothing behind.
const cache = mkdtempSync(join(tmpdir(), 'repolly-traps-'))
process.env.REPOLLY_CACHE = cache
const { build } = await import('../lib/index.mjs')

const ix = await build(home)
const by = new Map(ix.fns.map((f) => [f.i, `${f.file}#${f.name}`]))
const ran = new Set(by.values())
const together = (list, a, b) =>
  list.some((g) => {
    const names = g.fns.map((i) => by.get(i))
    return names.includes(a) && names.includes(b)
  })
const sum = { different: 0, fell: 0, unsure: 0, same: 0, missed: 0, silent: 0 }
for (const name of readdirSync(join(home, 'src')).sort()) {
  if (wanted.length && !wanted.includes(name.replace(/\.[jt]s$/, ''))) continue
  const text = readFileSync(join(home, 'src', name), 'utf8')
  const pairs = new Set([...text.matchAll(/\b([a-z]\d\d_[SD])_a\b/g)].map((m) => m[1]))
  const said = []
  for (const pair of pairs) {
    const [a, b] = ['a', 'b'].map((x) => `src/${name}#${pair}_${x}`)
    if (!ran.has(a) || !ran.has(b)) {
      sum.silent++
      continue
    }
    const certain = together(ix.flocks, a, b)
    if (pair.endsWith('D')) {
      sum.different++
      if (certain) said.push(`${pair}: fell for it`)
      if (certain) sum.fell++
      else if (together(ix.maybe, a, b)) sum.unsure++
    } else {
      sum.same++
      if (!certain) said.push(`${pair}: did not see that they are the same`)
      if (!certain) sum.missed++
    }
  }
  console.log(
    `${name.replace(/\.[jt]s$/, '').padEnd(22)}${String(pairs.size).padStart(4)} pairs  ${said.join(', ')}`,
  )
}
rmSync(cache, { recursive: true, force: true })
console.log(
  `\n${sum.different} pairs that are not the same: fell for ${sum.fell}, not sure about ${sum.unsure}.` +
    `\n${sum.same} pairs that are the same: saw ${sum.same - sum.missed} of them.` +
    `\n${sum.silent} pairs could not be asked.`,
)
process.exit(sum.fell ? 1 : 0)
