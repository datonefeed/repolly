// The marks that lib/prepare.mjs writes into the code may never break it: (more ??= import('./x')) has no room for one
// around the import, and (all[name] as unknown) = 1 none around all[name]. One such line, and everything in that file is
// gone. This puts the marks into every file of the measured repos and lets esbuild read it.
//   npm run bench:marks            all of them, about ten minutes on one core
//   npm run bench:marks -- cline
import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import { extname, join, relative } from 'node:path'
import { transform } from 'esbuild'
import { disk } from '../lib/files.mjs'
import { modules } from '../lib/modules.mjs'
import { prepare } from '../lib/prepare.mjs'
import { chosen, fetchRepo } from './repos.mjs'

const LOADERS = { ts: 'ts', mts: 'ts', cts: 'ts', tsx: 'tsx', js: 'jsx', jsx: 'jsx', mjs: 'js', cjs: 'js' }
// Files that are there to be hard to read, and syntax that TypeScript does not know yet.
const HARD = /(^|\/)(tests?|fixtures?|testdata|turbopack-tests|__testfixtures__)\/|\bimport source\b/
const reads = (code, loader) =>
  transform(code, {
    loader,
    logLevel: 'silent',
    tsconfigRaw: { compilerOptions: { experimentalDecorators: true } },
  }).then(
    () => null,
    (e) => e.errors?.[0]?.text ?? String(e),
  )

const mods = modules(() => null, disk())
let files = 0
let broken = 0
for (const r of chosen(process.argv.slice(2))) {
  const root = realpathSync(fetchRepo(r))
  const todo = [root]
  while (todo.length) {
    const dir = todo.pop()
    for (const x of readdirSync(dir, { withFileTypes: true })) {
      const file = join(dir, x.name)
      const name = relative(root, file)
      if (x.isDirectory()) {
        if (!/^(node_modules|\.git)$/.test(x.name)) todo.push(file)
        continue
      }
      const loader = LOADERS[extname(x.name).slice(1)]
      if (!loader || !x.isFile() || /\.d\.\w+$/.test(x.name) || HARD.test(name)) continue
      const text = readFileSync(file, 'utf8')
      if (text.length > 400_000 || HARD.test(text)) continue
      files++
      // With its methods as functions of their own at the end, see lib/lift.mjs.
      const { src } = mods.open(file)
      const why = await reads(prepare(src, 1, null, false).text, loader)
      if (!why || (await reads(text, loader))) continue
      broken++
      console.log(`${r.id}/${name}: ${why}`)
    }
  }
}
console.log(`${files} files, ${broken} of them broken by the marks.`)
process.exit(broken ? 1 : 0)
