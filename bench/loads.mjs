// node loads.mjs <worktree> <project>: does every file load, when all of them are bundled together? One function for each file is enough.
import { realpathSync, rmSync, mkdirSync, writeFileSync } from 'node:fs'
const [W, p] = process.argv.slice(2)
const { scanner } = await import(W + '/lib/scan.mjs'); const { collect, question } = await import(W + '/lib/survey.mjs'); const { sourceFiles } = await import(W + '/lib/files.mjs')
const root = realpathSync(W + '/bench/.repos/' + p); const dir = '/tmp/loads-dir'; rmSync(dir, { recursive: true, force: true }); mkdirSync(dir)
let t = Date.now(); const s = scanner(root); const x = await collect(s, dir, { slot: 'main' }); console.log('collected', x.fns.length, Math.round((Date.now() - t) / 1000) + ' s')
const seen = new Set(); const one = x.fns.filter((f) => !seen.has(f.file) && seen.add(f.file)); t = Date.now()
writeFileSync('/tmp/loads-fns.json', JSON.stringify(x.fns))
await question(one, dir); console.log('asked', one.length, Math.round((Date.now() - t) / 1000) + ' s')
const n = {}; for (const f of one) n[f.skip ?? 'ran'] = (n[f.skip ?? 'ran'] ?? 0) + 1; console.log(n)
writeFileSync('/tmp/loads-failed.json', JSON.stringify(one.filter((f) => f.skip === 'load').map((f) => f.file)))
