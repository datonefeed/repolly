// Asks every function twice, the second time in the opposite order. Whoever says something else then remembers who was
// asked before, or somebody before left something behind that is ours to clean up.
//   npm run bench:order -- n8n        those that say something else, and have nothing in them that remembers
import { mkdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { keyOf } from '../lib/lift.mjs'
import { cacheHome } from '../lib/lock.mjs'
import { miner } from '../lib/mine.mjs'
import { scanner } from '../lib/scan.mjs'
import { collect, question, shared } from '../lib/survey.mjs'
import { chosen, fetchRepo } from './repos.mjs'

let everybody = 0
let strange = 0
for (const r of chosen(process.argv.slice(2))) {
  const home = join(cacheHome(), `order-${process.pid}`)
  mkdirSync(home, { recursive: true })
  const s = scanner(fetchRepo(r))
  const { fns } = await collect(s, home, { slot: 'main' })
  const both = shared(fns)
  const again = (list) => list.map((f) => ({ ...f, forms: f.forms.map(({ n, sig }) => ({ n, sig })) }))
  const [there, back] = [again(fns), again(fns).reverse()]
  for (const list of [there, back]) await question(list, home, { lonely: (form) => !both(form) })
  back.reverse()
  const mine = miner(s.mods)
  const others = there.filter((f, i) =>
    f.forms.some((x, k) => x.fp && back[i].forms[k].fp && x.fp !== back[i].forms[k].fp),
  )
  const odd = others.filter((f) => !mine(join(s.root, f.file), keyOf(f)).state)
  everybody += fns.length
  strange += odd.length
  console.log(
    `${r.id.padEnd(15)} ${others.length} of ${fns.length} say something else, ${odd.length} for no reason`,
  )
  for (const f of odd) console.log(`  ${f.name} ${f.file}:${f.line}`)
  rmSync(home, { recursive: true, force: true })
}
console.log(
  `${strange} of ${everybody} functions say something else in the opposite order, and nobody knows why.`,
)
process.exit(0)
