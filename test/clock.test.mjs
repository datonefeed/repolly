// The same repo gives the same result today and tomorrow. So nobody may see what time it is, or whose computer this is.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { scanner } from '../lib/scan.mjs'
import { collect, question } from '../lib/survey.mjs'

const LOOKS = `
import { inspect } from 'node:util'
import { performance as other } from 'node:perf_hooks'
import crypto from 'node:crypto'
const ms = { second: '2-digit', fractionalSecondDigits: 3 }
const made = new Intl.DateTimeFormat('en', ms)
const looks = {
  now: () => Date.now(),
  date: () => new Date().toISOString(),
  text: () => Date(),
  child: () => new (class extends Date {})().getTime(),
  inspect: () => inspect(new Date()),
  performance: () => performance.now(),
  hooks: () => other.now(),
  origin: () => performance.timeOrigin,
  json: () => JSON.stringify(performance.toJSON()),
  mark: () => performance.mark('a').startTime,
  measure: () => performance.measure('a').duration,
  between: () => (performance.mark('a'), performance.measure('b', 'a').duration),
  loop: () => performance.eventLoopUtilization().active,
  timing: () => performance.nodeTiming.duration,
  format: () => new Intl.DateTimeFormat('en', ms).format(),
  parts: () => JSON.stringify(new Intl.DateTimeFormat('en', ms).formatToParts()),
  madeBefore: () => made.format(),
  temporal: () => (globalThis.Temporal ? String(Temporal.Now.instant()) : 'none'),
  event: () => new Event('x').timeStamp,
  file: () => new File(['a'], 'x').lastModified,
  hrtime: () => process.hrtime().join(),
  bigint: () => process.hrtime.bigint(),
  uptime: () => process.uptime(),
  cpu: () => JSON.stringify(process.cpuUsage()),
  thread: () => JSON.stringify(process.threadCpuUsage?.()),
  resources: () => JSON.stringify(process.resourceUsage()),
  memory: () => JSON.stringify(process.memoryUsage()),
  report: () => JSON.stringify(process.report?.getReport()),
  pid: () => process.pid + ' ' + process.ppid,
  random: () => Math.random(),
  uuid: () => crypto.randomUUID() + globalThis.crypto.randomUUID(),
  bytes: () => crypto.randomBytes(8).toString('hex') + globalThis.crypto.getRandomValues(new Uint8Array(8)),
  keys: () => crypto.generateKeyPairSync('ed25519').publicKey.export({ type: 'spki', format: 'pem' }),
  curve: () => crypto.createECDH('secp256k1').generateKeys('hex'),
  blob: () => URL.createObjectURL(new Blob(['x'])),
}
`
const NAMES = [...LOOKS.matchAll(/^ {2}(\w+): \(\) =>/gm)].map((m) => m[1])

// What the functions in one file say, in this order or in the opposite one.
async function asking(code, then) {
  const root = realpathSync.native(mkdtempSync(join(tmpdir(), 'repolly-clock-'))) // on a Mac it is behind a symlink
  let n = 0
  try {
    writeFileSync(join(root, 'package.json'), '{ "name": "clock", "type": "module" }')
    writeFileSync(join(root, 'all.js'), code)
    await then(async (turn = (fns) => fns) => {
      const dir = join(root, 'run' + n++)
      mkdirSync(dir)
      const x = await collect(scanner(root), dir, { slot: 'main', only: ['all.js'] })
      await question(turn(x.fns), dir, { lonely: () => false })
      return new Map(x.fns.map((f) => [f.name, f.skip ? 'outside' : f.forms.map((p) => p.fp).join()]))
    })
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
}

test('nobody can see what time it is, or which computer this is', () =>
  asking(
    LOOKS + NAMES.map((n) => `export function ${n}Too(text) { return text + looks.${n}() }\n`).join(''),
    async (run) => {
      const first = await run()
      await new Promise((r) => setTimeout(r, 1100))
      const second = await run()
      assert.equal(first.size, NAMES.length)
      const other = [...first].filter(([name, said]) => second.get(name) !== said).map(([name]) => name)
      assert.deepEqual(other, [], 'these say something else a second later')
      // Most of them can be asked. A date is nothing to be afraid of.
      for (const n of [
        'now',
        'date',
        'performance',
        'mark',
        'measure',
        'format',
        'madeBefore',
        'event',
        'file',
        'uuid',
      ])
        assert.notEqual(first.get(n + 'Too'), 'outside', n)
    },
  ))

test('nobody sees what somebody else has left behind', () =>
  asking(
    `
    export const mode = (text) => text + process.env.MODE
    export function setMode(text) { process.env.MODE = text; return text }
    export const env = (text) => text + Object.keys(process.env).length
    export function noEnv(text) { process.env = {}; return text }
    export const shared = (text) => text + globalThis.shared
    export function share(text) { globalThis.shared = text; return text }
    export const has = (text) => text + [].has
    export function addHas(text) { Array.prototype.has = text; return text }
    `,
    async (run) => assert.deepEqual(await run(), await run((fns) => fns.toReversed())),
  ))
