// What the hook would say about every copy that is there, if somebody had written it just now: which of the others it
// points to, whether that file can import it, and whether it says to import it from where people there do already.
//   npm run bench:reach -- n8n      or all of them, after npm run bench
import { writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { slash, sourceFiles } from '../lib/files.mjs'
import { load } from '../lib/index.mjs'
import { keep } from '../lib/keep.mjs'
import { reach } from '../lib/reach.mjs'
import { scanner } from '../lib/scan.mjs'
import { chosen, fetchRepo, HERE } from './repos.mjs'

const args = process.argv.slice(2)
const results = {}
for (const r of chosen(args)) {
  const ix = load(fetchRepo(r))
  if (!ix) {
    console.log(`${r.id} has not been measured with this version yet: npm run bench -- ${r.id}`)
    process.exit(1)
  }
  const s = scanner(ix.root)
  const near = reach(ix.root, s)
  const by = new Map(ix.fns.map((f) => [f.i, f]))
  // best: the best one of them all is out of reach. none: all of them are. from: how often one comes from another package.
  const n = { copies: 0, best: 0, none: 0, from: 0, imports: 0, same: 0 }
  const known = new Map()
  for (const g of ix.flocks) {
    const all = g.fns.map((i) => by.get(i))
    for (const f of all) {
      known.set(f.file + '#' + f.name, f)
      const others = all.filter((o) => o !== f)
      const close = (o) => near(f.file, o)
      n.copies++
      if (!close(keep(others))) n.best++
      const it = close(keep(others, close))
      if (!it) n.none++
      else if (it.from) n.from++
    }
  }
  for (const file of sourceFiles(ix.root)) {
    const m = s.mods.open(join(ix.root, file))
    for (const [local, { from }] of m?.imports ?? []) {
      if (from.startsWith('.')) continue
      const found = s.mods.find(m, local)
      const f = found && known.get(slash(relative(ix.root, found.m.file)) + '#' + found.name)
      const it = f && near(file, f)
      if (!it?.from) continue
      n.imports++
      if (it.from === from) n.same++
    }
  }
  results[r.id] = n
  console.log(
    `${r.id.padEnd(15)} ${n.copies} copies, the best one is out of reach for ${n.best}, all of them for ${n.none}. ` +
      `${n.from} times from another package. Imports there: ${n.same} of ${n.imports} say the same`,
  )
}
const sum = (k) => Object.values(results).reduce((a, x) => a + x[k], 0)
console.log(
  `\n${sum('copies')} copies, the best one is out of reach for ${sum('best')}, all of them for ${sum('none')}. ` +
    `Imports there: ${sum('same')} of ${sum('imports')} say the same`,
)
if (!args.length) writeFileSync(join(HERE, 'reach.json'), JSON.stringify(results, null, 2) + '\n')
process.exit(0)
