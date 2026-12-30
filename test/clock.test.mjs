// The same repo gives the same result today and tomorrow. So nobody may see what time it is, or whose computer this is.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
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

test('nobody can see what time it is, or which computer this is', async () => {
  const root = mkdtempSync(join(tmpdir(), 'repolly-clock-'))
  try {
    writeFileSync(join(root, 'package.json'), '{ "name": "clock", "type": "module" }')
    writeFileSync(
      join(root, 'looks.js'),
      LOOKS + NAMES.map((n) => `export function ${n}Too(text) { return text + looks.${n}() }\n`).join(''),
    )
    const run = async (name) => {
      const dir = join(root, name)
      mkdirSync(dir)
      const s = scanner(root)
      const x = await collect(s, dir, { slot: 'main', only: ['looks.js'] })
      await question(x.fns, dir, { lonely: () => false })
      return new Map(x.fns.map((f) => [f.name, f.skip ? 'outside' : f.forms.map((p) => p.fp).join()]))
    }
    const first = await run('first')
    await new Promise((r) => setTimeout(r, 1100))
    const second = await run('second')
    assert.equal(first.size, NAMES.length)
    const other = [...first].filter(([name, said]) => second.get(name) !== said).map(([name]) => name)
    assert.deepEqual(other, [], 'these say something else a second later')
    // Most of them can be asked. A date is nothing to be afraid of.
    for (const n of ['now', 'date', 'performance', 'mark', 'measure', 'format', 'madeBefore', 'event', 'file', 'uuid'])
      assert.notEqual(first.get(n + 'Too'), 'outside', n)
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
