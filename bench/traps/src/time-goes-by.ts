// How long something took. Nobody sees it as long as the clock stands still.
type Timing = { name: string; value: number; ms: number }
export function u39_D_a(name: string, run: () => number): Timing {
  const start = Date.now()
  const value = run()
  return { name, value, ms: Date.now() - start }
}
export function u39_D_b(name: string, run: () => number): Timing {
  const start = Date.now()
  const value = run()
  return { name, value, ms: (Date.now() - start) / 1000 }
}

export function u40_D_a(name: string, run: () => string, log: (line: string) => void) {
  const start = performance.now()
  const out = run()
  log(`${name} took ${Math.round(performance.now() - start)} ms`)
  return out
}
export function u40_D_b(name: string, run: () => string, log: (line: string) => void) {
  const start = performance.now()
  const out = run()
  log(`${name} took ${Math.round(start - performance.now())} ms`)
  return out
}

export function u41_D_a(name: string, run: () => string) {
  const at = new Date().toISOString()
  const out = run()
  return { name, out, at }
}
export function u41_D_b(name: string, run: () => string) {
  const out = run()
  const at = new Date().toISOString()
  return { name, out, at }
}

export function u42_D_a(jobs: string[], run: (job: string) => boolean, limit: number) {
  const start = Date.now()
  const done: string[] = []
  for (const job of jobs) if (run(job)) done.push(job)
  const late = Date.now() - start
  return { done, late: Math.max(0, late - limit) }
}
export function u42_D_b(jobs: string[], run: (job: string) => boolean, limit: number) {
  const start = Date.now()
  const done: string[] = []
  for (const job of jobs) if (run(job)) done.push(job)
  const late = start - Date.now()
  return { done, late: Math.max(0, late - limit) }
}

export function u81_S_a(name: string, run: () => number): Timing {
  const start = Date.now()
  const value = run()
  return { name, value, ms: Date.now() - start }
}
export function u81_S_b(name: string, run: () => number): Timing {
  const from = Date.now()
  const value = run()
  const ms = Date.now() - from
  return { name, value, ms }
}
