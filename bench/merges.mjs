// Would it have found what people found by themselves? merges.json has commits in which somebody replaced two or more
// functions of the same name by one. This runs repolly on the code as it was before, and looks what it says about them.
//   npm run bench:merges                 all of them, about an hour
//   npm run bench:merges -- ai storybook   a few
//   npm run bench:merges -- --last       use the last measurement of this version instead of a new one
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { build, load } from '../lib/index.mjs'
import { many } from '../lib/print.mjs'
import { fetchRepo, HERE } from './repos.mjs'

const FILE = join(HERE, 'merges.json')
const merges = JSON.parse(readFileSync(FILE, 'utf8'))
const args = process.argv.slice(2)
const names = args.filter((a) => !a.startsWith('--'))

for (const { id, repo, on, commits } of merges) {
  if (names.length && !names.includes(id)) continue
  const everybody = commits.flatMap((c) => c.merged)
  for (const m of everybody) if (m.async) m.said = 'not asked'
  if (everybody.every((m) => m.async)) continue
  const dir = fetchRepo({ id: `merges-${id}-${on.slice(0, 9)}`, repo, sha: on })
  const ix = (args.includes('--last') && load(dir)) || (await build(dir))
  console.log(`${id} ${on.slice(0, 9)}  ${ix.count.ran} functions`)
  for (const { sha, title, merged } of commits) {
    console.log(`  ${sha.slice(0, 9)} ${title}`)
    for (const m of merged) {
      if (m.async) continue
      // Files move now and then, so it is the name that counts when a file is not there.
      const all = ix.fns.filter((f) => f.name === m.name)
      const here = all.filter((f) => m.files.includes(f.file))
      const at = new Set((here.length > 1 ? here : all).map((f) => f.i))
      const most = (list) => Math.max(0, ...list.map((g) => g.fns.filter((i) => at.has(i)).length))
      const apart = ix.apart.some((q) => q.versions.flat().filter((i) => at.has(i)).length > 1)
      const [sure, maybe] = [most(ix.flocks), most(ix.maybe)]
      m.said =
        sure > 1
          ? 'copies'
          : maybe > 1
            ? 'probably copies'
            : apart
              ? 'versions that differ'
              : at.size > 1
                ? 'nothing'
                : 'not asked'
      if (sure > 1 && sure < m.files.length) m.said += `, ${sure} of ${m.files.length}`
      if (sure > 1 && apart) m.said += ', and others that differ'
      console.log(`    ${m.name.padEnd(30)} ${many(m.files.length, 'time')}  ${m.said}`)
    }
  }
  writeFileSync(FILE, JSON.stringify(merges, null, 1) + '\n')
}
const all = merges.flatMap((r) => r.commits.flatMap((c) => c.merged))
const count = Map.groupBy(all, (m) => (m.said ?? 'not measured').split(',')[0])
console.log(
  `${all.length} functions that people merged in ${merges.reduce((n, r) => n + r.commits.length, 0)} commits: ` +
    [...count].map(([said, l]) => `${l.length} ${said}`).join(', '),
)
