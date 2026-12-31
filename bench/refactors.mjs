// Asks what refactorings really changed: runs `repolly diff` on the last commits of a few projects whose title says
// refactor, simplify, clean up or the like, and counts the ones after which some function gives other answers.
//   npm run bench:refactors                   all of them, about an hour
//   npm run bench:refactors -- cline hono     a few
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { HERE } from './repos.mjs'

const COMMITS = 50
const SAYS = /\b(refactor|simplif|clean ?up|dedup|consolidat|extract)/i
// Where each history ends. Newer commits do not count, so that the result stays the same.
const ends = {
  ai: ['vercel/ai', '767773c5b1'],
  'better-auth': ['better-auth/better-auth', '50439e5a1'],
  cline: ['cline/cline', '72b3d7140'],
  excalidraw: ['excalidraw/excalidraw', 'ea1f017c'],
  hono: ['honojs/hono', '7a34a89a'],
  opencode: ['sst/opencode', 'fb6e8a51d3'],
}
const RESULTS = join(HERE, 'refactors.json')
const results = existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, 'utf8')) : {}
const BIN = fileURLToPath(new URL('../bin/repolly.mjs', import.meta.url))
const names = process.argv.slice(2).filter((a) => !a.startsWith('--'))

for (const [id, [repo, end]] of Object.entries(ends)) {
  if (names.length && !names.includes(id)) continue
  const dir = join(HERE, '.history', id)
  const git = (...a) =>
    execFileSync('git', ['-C', dir, ...a], {
      encoding: 'utf8',
      maxBuffer: 1 << 28,
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  if (!existsSync(join(dir, '.git'))) {
    mkdirSync(dir, { recursive: true })
    execFileSync('git', ['clone', '-q', '--filter=blob:none', `https://github.com/${repo}.git`, dir])
  }
  const commits = git('log', '--no-merges', '--format=%h\t%s', end)
    .split('\n')
    .map((l) => l.split('\t'))
    .filter(([, title]) => SAYS.test(title ?? ''))
  const list = []
  for (const [sha, title] of commits) {
    if (list.length === COMMITS) break
    const files = git('diff-tree', '--no-commit-id', '--name-only', '-r', sha).split('\n')
    if (!files.some((f) => /\.[cm]?[jt]sx?$/.test(f) && !/test|spec|\.d\.ts/.test(f))) continue
    git('checkout', '-q', '--force', sha)
    const r = spawnSync(process.execPath, [BIN, 'diff', sha + '~1', '--json'], {
      cwd: dir,
      encoding: 'utf8',
      maxBuffer: 1 << 28,
    })
    let changed
    try {
      ;({ changed } = JSON.parse(r.stdout))
    } catch {
      console.log(`  ${sha} ${title}\n    could not be compared: ${r.stderr.trim().split('\n').at(-1)}`)
      continue
    }
    list.push({
      sha,
      title,
      changed: changed.map((c) => `${c.name} ${c.file}${c.edited ? '' : ' (not touched)'}`),
    })
    if (changed.length)
      console.log(`  ${sha} ${title}\n    ${list.at(-1).changed.slice(0, 4).join('\n    ')}`)
  }
  const n = list.filter((c) => c.changed.length).length
  console.log(`${id}: ${n} of ${list.length} changed an answer`)
  results[id] = { repo, commits: list.length, changed: list.filter((c) => c.changed.length) }
  writeFileSync(RESULTS, JSON.stringify(results, null, 1) + '\n')
}
const all = Object.values(results)
const sum = (f) => all.reduce((n, r) => n + f(r), 0)
console.log(
  `${sum((r) => r.changed.length)} of ${sum((r) => r.commits)} refactorings in ${all.length} projects changed an answer.`,
)
