// Pairs of functions that look like copies and are not. Does repolly fall for any of them? See bench/traps/README.md.
// All of them are asked twice, the second time without their types, as if somebody had written them in JavaScript.
//   npm run bench:traps             all of them
//   npm run bench:traps -- clock    one file, or as many as you name
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { transformSync } from 'esbuild'
import { HERE } from './repos.mjs'

const home = join(HERE, 'traps')
const wanted = process.argv.slice(2).filter((x) => !x.startsWith('-'))
// They are always asked anew, and leave nothing behind.
const temp = mkdtempSync(join(tmpdir(), 'repolly-traps-'))
process.env.REPOLLY_CACHE = join(temp, 'cache')
const { build } = await import('../lib/index.mjs')

const files = readdirSync(join(home, 'src')).sort()
const plain = join(temp, 'plain')
mkdirSync(join(plain, 'src'), { recursive: true })
cpSync(join(home, 'package.json'), join(plain, 'package.json'))
for (const name of files) {
  const { code } = transformSync(readFileSync(join(home, 'src', name), 'utf8'), {
    loader: name.endsWith('.ts') ? 'ts' : 'js',
    target: 'esnext',
  })
  writeFileSync(join(plain, 'src', name.replace(/\.ts$/, '.js')), code)
}

// Only the type of its parameter says that it can be read once, and never again.
const NEEDS_ITS_TYPE = new Set(['half-hidden.js u37_D'])
let fell = 0
async function set(root, typed) {
  const ix = await build(root)
  const by = new Map(ix.fns.map((f) => [f.i, `${f.file}#${f.name.split('.').at(-1)}`]))
  const ran = new Set(by.values())
  const together = (list, a, b) =>
    list.some((g) => {
      const names = g.fns.map((i) => by.get(i))
      return names.includes(a) && names.includes(b)
    })
  const sum = { different: 0, fell: 0, unsure: 0, same: 0, missed: 0, silent: 0 }
  for (const file of files) {
    const name = typed ? file : file.replace(/\.ts$/, '.js')
    if (wanted.length && !wanted.includes(name.replace(/\.[jt]s$/, ''))) continue
    const text = readFileSync(join(root, 'src', name), 'utf8')
    const pairs = new Set([...text.matchAll(/\b([a-z]\d\d_[SD])_a\b/g)].map((m) => m[1]))
    const said = []
    for (const pair of pairs) {
      // Some are only the same because of their types.
      if (!typed && (pair.endsWith('S') || NEEDS_ITS_TYPE.has(`${name} ${pair}`))) continue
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
    if (typed || said.length)
      console.log(`${name.padEnd(25)}${String(pairs.size).padStart(4)} pairs  ${said.join(', ')}`)
  }
  fell += sum.fell
  console.log(
    `\n${typed ? 'As they are' : 'Without types'}: ${sum.different} pairs that are not the same: fell for ${sum.fell}, not sure about ${sum.unsure}.` +
      (typed ? `\n${sum.same} pairs that are the same: saw ${sum.same - sum.missed} of them.` : '') +
      `\n${sum.silent} pairs could not be asked.\n`,
  )
}
await set(home, true)
await set(plain, false)
rmSync(temp, { recursive: true, force: true })
process.exit(fell ? 1 : 0)
