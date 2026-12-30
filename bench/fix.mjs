// Takes the copies out of real repositories, the way `repolly fix` does it, and counts. Nothing in them is changed: what
// would have been written goes to a patch instead, so that everybody can read it.
// Run `npm run bench` first.
//   npm run bench:fix                             all of them
//   npm run bench:fix -- cline --patch=/tmp/out   and /tmp/out/cline.patch
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fix } from '../lib/fix.mjs'
import { respect } from '../lib/ignore.mjs'
import { load } from '../lib/index.mjs'
import { num as n } from '../lib/print.mjs'
import { chosen, fetchRepo, HERE } from './repos.mjs'

const args = process.argv.slice(2)
const out = args.find((a) => a.startsWith('--patch='))?.slice(8)
const RESULTS = join(HERE, 'fixes.json')
const all = existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, 'utf8')) : {}
const list = chosen(args.filter((a) => !a.startsWith('--')))

// What git would show, without touching the repository.
function patch(root, texts) {
  const temp = mkdtempSync(join(tmpdir(), 'repolly-patch-'))
  const put = (side, file, text) => {
    const p = join(temp, side, file)
    mkdirSync(dirname(p), { recursive: true })
    writeFileSync(p, text)
  }
  for (const [p, text] of texts) {
    const file = relative(root, p)
    if (existsSync(p)) put('a', file, readFileSync(p))
    put('b', file, text)
  }
  for (const side of ['a', 'b']) mkdirSync(join(temp, side), { recursive: true })
  try {
    execFileSync('git', ['diff', '--no-index', '--no-color', 'a', 'b'], { cwd: temp, maxBuffer: 1 << 28 })
    return ''
  } catch (e) {
    return e.stdout
      .toString()
      .replaceAll(/^(diff --git|---|\+\+\+)( a\/a\/| b\/b\/| a\/| b\/).*$/gm, (l) =>
        l.replaceAll(' a/a/', ' a/').replaceAll(' b/b/', ' b/').replaceAll(' a/b/', ' a/'),
      )
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

for (const r of list) {
  const ix = load(fetchRepo(r))
  if (!ix) {
    console.log(`${r.id} has not been measured with this version yet: npm run bench -- ${r.id}`)
    process.exit(1)
  }
  const started = Date.now()
  const it = await fix(ix.root, respect(ix), {
    dry: true,
    force: true,
    ...(process.env.REPOLLY_DEBUG && {
      log: (s) => console.error('fix:', s),
      step: (s, k) => console.error(`fix: ${Math.round((Date.now() - started) / 1000)} s ${s} ${k ?? ''}`),
    }),
  })
  const why = {}
  for (const x of it.left) why[x.why.split(' ')[0]] = (why[x.why.split(' ')[0]] ?? 0) + 1
  all[r.id] = {
    copies: ix.flocks.reduce((n, g) => n + g.copies, 0),
    gone: it.merges.length - it.moves.length,
    moved: it.moves.length,
    lines: it.lines,
    files: it.texts.size,
    questions: it.proof.asked,
    users: it.proof.users,
    silent: it.proof.silent,
    typed: it.proof.typed,
    untyped: it.proof.untyped,
    rounds: it.proof.rounds,
    left: why,
    seconds: Math.round((Date.now() - started) / 1000),
  }
  const x = all[r.id]
  console.log(
    `${r.id.padEnd(15)} ${String(x.gone).padStart(4)} of ${String(x.copies).padStart(4)} copies gone, ${String(x.moved).padStart(3)} functions moved, ${String(x.lines).padStart(5)} lines less in ${String(x.files).padStart(3)} files. ${n(x.questions)} questions, ${n(x.users)} functions use them, ${n(x.silent)} cannot be asked. ${x.typed} files checked by TypeScript${x.untyped ? `, ${x.untyped} not` : ''}. ${x.seconds} s`,
  )
  if (out) {
    mkdirSync(out, { recursive: true })
    writeFileSync(join(out, r.id + '.patch'), patch(ix.root, it.texts))
  }
}
if (!args.some((a) => a.startsWith('--patch='))) writeFileSync(RESULTS, JSON.stringify(all, null, 2) + '\n')
const sum = (k) => list.reduce((n, r) => n + all[r.id][k], 0)
console.log(
  `\n${n(sum('gone'))} of ${n(sum('copies'))} copies gone, and ${n(sum('lines'))} lines with them. ${n(sum('questions'))} questions before and after, and nobody gave another answer.`,
)
