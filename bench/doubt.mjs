// Tries hard to prove the flocks wrong: every flock gets many more random questions than it did the first time.
// Run `npm run bench` first.
//   npm run bench:doubt                    20,000 questions for every flock
//   npm run bench:doubt -- --n=50000 cline
import { crossExaminer } from '../lib/cross.mjs'
import { load } from '../lib/index.mjs'
import { onlyRounding } from '../lib/print.mjs'
import { scanner } from '../lib/scan.mjs'
import { chosen, fetchRepo, label } from './repos.mjs'

const args = process.argv.slice(2)
const n = Number(args.find((a) => a.startsWith('--n='))?.slice(4) ?? 20000)
let all = 0
let broken = 0
let slow = 0
let rounded = 0
for (const r of chosen(args)) {
  const ix = load(fetchRepo(r))
  if (!ix) {
    console.log(`${r.id} has not been measured with this version yet: npm run bench -- ${r.id}`)
    process.exit(1)
  }
  const by = new Map(ix.fns.map((f) => [f.i, f]))
  const groups = ix.flocks.map((g) => {
    const fns = g.fns.map((i) => by.get(i))
    return { n: Math.max(...fns.map((f) => f.forms[0].n)), fns }
  })
  const bad = await crossExaminer(scanner(ix.root), ix.dir).torment(groups, n)
  const differ = bad.filter((x) => x.show)
  // One of them says 9999.00005 and the other 9999.00005001, because they get there in different ways.
  const wrong = differ.filter((x) => !x.show.every(onlyRounding))
  all += groups.length
  broken += wrong.length
  slow += bad.length - differ.length
  rounded += differ.length - wrong.length
  console.log(
    `${r.id.padEnd(15)} ${String(groups.length).padStart(4)} flocks, ${wrong.length} proved wrong${differ.length > wrong.length ? `, ${differ.length - wrong.length} only in the last digits of a number` : ''}${bad.length > differ.length ? `, ${bad.length - differ.length} too slow to finish` : ''}`,
  )
  for (const { fns, show } of wrong)
    console.log(
      `  ${fns.map(label).join('\n  ')}\n    ${JSON.stringify(show.find((x) => !onlyRounding(x))).slice(0, 400)}`,
    )
}
console.log(
  `${broken} of ${all - slow} flocks proved wrong by ${n.toLocaleString('en-US')} more questions each.${rounded ? ` ${rounded} more only differ in the last digits of a number.` : ''}${slow ? ` ${slow} more were too slow to finish.` : ''}`,
)
process.exit(broken ? 1 : 0)
