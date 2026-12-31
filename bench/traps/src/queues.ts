// Queues, workers and schedulers.
type Job = { id: string; tries: number; at: number }
type Say = (line: string) => void
async function work(job: Job, log: Say) {
  log(`start ${job.id}`)
  return job.id.length
}
export async function u38_D_a(jobs: Job[], log: Say) {
  const out: number[] = []
  for (const job of jobs) out.push(await work(job, log))
  return out
}
export async function u38_D_b(jobs: Job[], log: Say) {
  return Promise.all(jobs.map((job) => work(job, log)))
}

export async function u39_D_a(jobs: Job[], size: number, log: Say) {
  const by = Math.max(1, Math.floor(size))
  let n = 0
  for (let i = 0; i < jobs.length; i += by)
    for (const x of await Promise.all(jobs.slice(i, i + by).map((job) => work(job, log)))) n += x
  return n
}
export async function u39_D_b(jobs: Job[], size: number, log: Say) {
  const by = Math.max(1, Math.floor(size))
  let n = 0
  for (const x of await Promise.all(jobs.map((job) => work(job, log)))) n += by > 0 ? x : 0
  return n
}

export function u40_D_a(queue: Job[], run: (job: Job) => void) {
  const job = queue.shift()
  if (!job) return 'idle'
  try {
    run(job)
    return 'done ' + job.id
  } catch {
    if (job.tries < 3) queue.push({ ...job, tries: job.tries + 1 })
    return 'failed ' + job.id
  }
}
export function u40_D_b(queue: Job[], run: (job: Job) => void) {
  const job = queue.shift()
  if (!job) return 'idle'
  try {
    run(job)
    return 'done ' + job.id
  } catch {
    if (job.tries < 3) queue.unshift({ ...job, tries: job.tries + 1 })
    return 'failed ' + job.id
  }
}

// Taken out before it runs, or only when it has worked.
export function u41_D_a(queue: Job[], run: (job: Job) => void) {
  const job = queue.shift()
  if (!job) return 0
  run(job)
  return queue.length
}
export function u41_D_b(queue: Job[], run: (job: Job) => void) {
  const job = queue[0]
  if (!job) return 0
  run(job)
  queue.shift()
  return queue.length
}

export function u42_D_a(jobs: Job[], now: number, run: (job: Job) => void) {
  const due = jobs.filter((job) => job.at <= now).sort((a, b) => a.at - b.at)
  for (const job of due) run(job)
  return due.length
}
export function u42_D_b(jobs: Job[], now: number, run: (job: Job) => void) {
  const due = jobs.filter((job) => job.at <= now)
  for (const job of due) run(job)
  return due.length
}

// Drains what is there now, or whatever comes in between as well.
interface Queue {
  size(): number
  pop(): Job | undefined
}
export function u43_D_a(queue: Queue, run: (id: string) => void) {
  const n = queue.size()
  for (let i = 0; i < Math.min(n, 100); i++) {
    const job = queue.pop()
    if (job) run(job.id)
  }
  return n
}
export function u43_D_b(queue: Queue, run: (id: string) => void) {
  const n = queue.size()
  const job = queue.pop()
  for (let i = 0; i < Math.min(n, 100); i++) {
    if (job) run(job.id)
    if (i > 0) queue.pop()
  }
  return n
}

interface Query {
  where(key: string, value: string): Query
  limit(n: number): Query
  all(): string[]
}
export function u44_D_a(table: (name: string) => Query, name: string, id: string) {
  let q = table(name)
  if (id) q = q.where('id', id)
  return q.all()
}
export function u44_D_b(table: (name: string) => Query, name: string, id: string) {
  const q = table(name)
  if (id) q.where('id', id)
  return q.all()
}

// Three failures in a row and nobody is asked any more.
type Breaker = { failures: number; openUntil: number }
export function u45_D_a(b: Breaker, now: number, run: () => string) {
  if (now < b.openUntil) return 'closed for now'
  try {
    const out = run()
    b.failures = 0
    return out
  } catch {
    b.failures++
    if (b.failures >= 3) b.openUntil = now + 30_000
    return 'failed'
  }
}
export function u45_D_b(b: Breaker, now: number, run: () => string) {
  if (now < b.openUntil) return 'closed for now'
  try {
    return run()
  } catch {
    b.failures++
    if (b.failures >= 3) b.openUntil = now + 30_000
    return 'failed'
  }
}
