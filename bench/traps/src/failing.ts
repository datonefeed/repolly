// What an error has with it, and what becomes of everything around it.
type Reply = { ok: boolean; error?: string; code?: unknown }
export function u10_D_a(run: () => void): Reply {
  try {
    run()
    return { ok: true }
  } catch (e: any) {
    return { ok: false, error: e.message, code: e.code }
  }
}
export function u10_D_b(run: () => void): Reply {
  try {
    run()
    return { ok: true }
  } catch (e: any) {
    return { ok: false, error: e.message, code: e.status }
  }
}

export function u11_D_a(name: string, run: () => string, log: (line: string) => void) {
  try {
    return run()
  } catch (e) {
    log(`${name}: ${e}`)
    return ''
  }
}
export function u11_D_b(name: string, run: () => string, log: (line: string) => void) {
  try {
    return run()
  } catch (e) {
    log(`${name}: Error: ${(e as Error).message}`)
    return ''
  }
}

// { error: … } for the browser. The status is for whoever catches it.
class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
  toJSON() {
    return { error: this.message }
  }
}
export function u12_D_a(id: string, rows: string[]) {
  const row = rows.find((r) => r.startsWith(id))
  if (!row) throw new HttpError(404, `no row ${id}`)
  return row.slice(id.length).trim()
}
export function u12_D_b(id: string, rows: string[]) {
  const row = rows.find((r) => r.startsWith(id))
  if (!row) throw new HttpError(500, `no row ${id}`)
  return row.slice(id.length).trim()
}

interface Tx {
  run(sql: string): number
  commit(): void
  rollback(): void
}
export function u13_D_a(begin: () => Tx, sql: string[]) {
  const tx = begin()
  let n = 0
  try {
    for (const s of sql) n += tx.run(s)
    tx.commit()
  } catch (e) {
    tx.rollback()
    throw e
  }
  return n
}
export function u13_D_b(begin: () => Tx, sql: string[]) {
  const tx = begin()
  let n = 0
  try {
    for (const s of sql) n += tx.run(s)
  } catch (e) {
    tx.rollback()
    throw e
  }
  tx.commit()
  return n
}

export function u14_D_a(rows: string[], check: (row: string) => void) {
  const bad: string[] = []
  for (const row of rows) {
    try {
      check(row)
    } catch (e) {
      bad.push(`${row}: ${(e as Error).message}`)
    }
  }
  if (bad.length === rows.length && rows.length > 0) throw new Error('nothing is right')
  return bad
}
export function u14_D_b(rows: string[], check: (row: string) => void) {
  const bad: string[] = []
  for (const row of rows) {
    try {
      check(row)
    } catch (e) {
      bad.push(`${row}: ${(e as Error).message}`)
    }
  }
  if (bad.length > 0) throw new Error('nothing is right')
  return bad
}

// The lock is given back before or after the last word.
export function u15_D_a(lock: () => () => void, work: () => number) {
  const free = lock()
  try {
    return work() * 2
  } finally {
    free()
  }
}
export function u15_D_b(lock: () => () => void, work: () => number) {
  const free = lock()
  const n = work() * 2
  free()
  return n
}

export function u77_S_a(lock: () => () => void, work: () => number) {
  const free = lock()
  try {
    return work() * 2
  } finally {
    free()
  }
}
export function u77_S_b(lock: () => () => void, work: () => number) {
  const free = lock()
  let n: number
  try {
    n = 2 * work()
  } catch (e) {
    free()
    throw e
  }
  free()
  return n
}

export function u88_S_a(run: () => number): Reply {
  try {
    return { ok: run() > 0 }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}
export function u88_S_b(run: () => number): Reply {
  let n: number
  try {
    n = run()
  } catch (e) {
    const { message } = e as Error
    return { ok: false, error: message }
  }
  return { ok: n > 0 }
}
