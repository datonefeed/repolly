// Runs code from the repo in a locked child process. Nothing from the repo is ever loaded anywhere else.
import { spawn, spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import { mkdirSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism, homedir } from 'node:os'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ENGINE = realpathSync.native(fileURLToPath(new URL('../engine', import.meta.url)))
const WORKERS = Math.max(2, Math.min(8, availableParallelism()))

// Linux: no network, no view of other processes, the whole disk read-only, 5 minutes of CPU, and 2.4 GB of addresses.
// Node takes half of those before it has done anything.
const LIMITS = 'ulimit -v 2400000; ulimit -t 300; exec "$@"'
const READ_ONLY =
  'while read -r _ _ _ _ m _; do case "$m" in /proc*|/sys*|/snap*|/var/lib/docker*) ;; *) mount -o remount,bind,ro "$m" 2>/dev/null ;; esac; done < /proc/self/mountinfo; ' +
  LIMITS
const works = (flags) => spawnSync('unshare', [flags, '--kill-child=SIGKILL', 'true']).status === 0
const jail =
  process.platform !== 'linux'
    ? null
    : works('-rnpfm')
      ? ['-rnpfm', READ_ONLY]
      : works('-rnpf')
        ? ['-rnpf', LIMITS]
        : null

// Every system: Node's own permission model. It blocks writing files and starting processes,
// and from Node 25 on it blocks the network too.
const has = (flag) => process.allowedNodeEnvironmentFlags.has(flag)
const PERMISSION = has('--permission') ? '--permission' : '--experimental-permission'
export const canLock = has(PERMISSION)
export const network = Boolean(jail) || has('--allow-net') // whether the network is closed from the outside
export class CannotLock extends Error {}

export const running = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch (e) {
    return e.code === 'EPERM'
  }
}
// One folder per repo, outside the repo. Real paths only: Node compares them literally,
// and the temp folder on a Mac sits behind a symlink.
export const cacheHome = () => process.env.REPOLLY_CACHE ?? join(homedir(), '.cache', 'repolly')
export function cacheDir(root) {
  const id = createHash('md5').update(root).digest('hex').slice(0, 6)
  const dir = join(cacheHome(), `${basename(root)}-${id}`)
  mkdirSync(dir, { recursive: true })
  // Left behind by a run that was killed.
  for (const f of readdirSync(dir)) {
    const pid = Number(/^(?:job|edit|now|was|index)-(\d+)/.exec(f)?.[1])
    if (pid && !running(pid)) rmSync(join(dir, f), { recursive: true, force: true })
  }
  return realpathSync.native(dir)
}

// A function stuck in an endless loop would outlive us, so whatever ends us ends the children first.
const alive = new Set()
const killAll = () => {
  for (const p of alive) p.kill('SIGKILL')
}
process.on('exit', killAll)
for (const [signal, code] of [
  ['SIGINT', 130],
  ['SIGTERM', 143],
  ['SIGHUP', 129],
])
  process.on(signal, () => {
    killAll()
    process.exit(code)
  })

let n = 0
// Sends one job to a child and hands every message to onMessage. Resolves with
// { done, at }: whether it finished, and the item it was on if it did not.
export function locked(job, dir, onMessage, { tz = 'UTC' } = {}) {
  if (!canLock) throw new CannotLock()
  return new Promise((resolve) => {
    const file = join(dir, `job-${process.pid}-${n++}.json`)
    const mark = randomUUID()
    writeFileSync(file, JSON.stringify({ ...job, mark, debug: process.env.REPOLLY_DEBUG === '2' }))
    const node = [
      process.execPath,
      PERMISSION,
      `--allow-fs-read=${dir}`,
      `--allow-fs-read=${ENGINE}`,
      '--disallow-code-generation-from-strings',
      '--max-old-space-size=700',
      '--max-semi-space-size=48',
      '--stack-trace-limit=0',
      '--no-warnings',
      join(ENGINE, 'child.mjs'),
    ]
    const cmd = jail
      ? ['unshare', jail[0], '--kill-child=SIGKILL', 'bash', '-c', jail[1], 'x', ...node]
      : node
    const env = { REPOLLY_JOB: file, TZ: tz, LANG: 'en_US.UTF-8' }
    for (const k of ['PATH', 'SystemRoot', 'SYSTEMROOT', 'TEMP', 'TMP', 'windir'])
      if (process.env[k]) env[k] = process.env[k]
    const stderr = process.env.REPOLLY_DEBUG === '2' ? 'inherit' : 'ignore'
    const p = spawn(cmd[0], cmd.slice(1), { env, stdio: ['ignore', 'pipe', stderr], windowsHide: true })
    alive.add(p)

    // Loading a file may take a while. Once it answers, silence means one question got stuck.
    const state = { done: false, at: null }
    let timer
    const wait = (ms) => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (process.env.REPOLLY_DEBUG) console.error(`clock: nothing was heard for ${ms / 1000} seconds`)
        p.kill('SIGKILL')
      }, ms)
    }
    wait(15000)
    let buffer = ''
    p.stdout.setEncoding('utf8')
    p.stdout.on('data', (d) => {
      buffer += d
      const lines = buffer.split('\n')
      buffer = lines.pop()
      for (const line of lines) {
        if (!line.startsWith(mark)) continue
        const m = JSON.parse(line.slice(mark.length))
        wait(m.at !== undefined ? 20000 : 10000)
        if (m.at !== undefined) Object.assign(state, { at: m.at, sub: m.sub })
        else if (m.done) state.done = true
        else if (m.died) {
          state.why = m.died
          if (process.env.REPOLLY_DEBUG === '2') console.error(m.died)
        } else if (m.note) {
          if (process.env.REPOLLY_DEBUG) console.error(m.note)
        } else if (m.debug !== undefined) console.error(m.out, m.debug)
        else if (!m.alive) onMessage(m)
      }
    })
    p.on('error', () => {})
    p.on('close', () => {
      clearTimeout(timer)
      alive.delete(p)
      rmSync(file, { force: true })
      resolve(state)
    })
  })
}

// Runs a list of items through locked children, several at a time. An item that hangs or crashes its child gets a second
// chance in a fresh one, because now and then a child dies of something else. Then it is reported and skipped, and the
// rest carry on. forget(i): whatever item i has said so far does not count.
export async function pool(items, size, makeJob, dir, onMessage, onDead, { forget, ...options } = {}) {
  const queue = []
  for (let i = 0; i < items.length; i += size) queue.push([i, Math.min(items.length, i + size)])
  const worker = async () => {
    let range
    let last = -1
    while ((range = queue.shift())) {
      let [from, to] = range
      while (from < to) {
        const base = from
        const r = await locked(makeJob(items.slice(from, to)), dir, (m) => onMessage(m, base), options)
        if (r.done) break
        from = base + (r.at ?? 0)
        if (process.env.REPOLLY_DEBUG) {
          const { f, fns = [f] } = items[from] ?? {}
          console.error(
            'ended in the middle of',
            fns.map((x) => `${x?.name} ${x?.file}:${x?.line}`).join(', '),
            r.why ?? '',
          )
        }
        if (from !== last) {
          forget?.(from)
          last = from
          continue
        }
        // onDead answers 'again' when it took the trouble out of the item and the rest of it is worth a try.
        if (onDead(from, r.sub, r.why) !== 'again') from++
        last = -1
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(WORKERS, queue.length) }, worker))
}
