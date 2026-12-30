// Async functions with callbacks that nobody has to wait for. When are they told, and what if something fails?
async function tidy(row: string) {
  if (row === '') throw new Error('empty row')
  return row.trim()
}
export async function u57_D_a(rows: string[], onStart: (n: number) => void) {
  onStart(rows.length)
  const first = await tidy(rows[0] ?? 'none')
  return first.length
}
export async function u57_D_b(rows: string[], onStart: (n: number) => void) {
  const first = await tidy(rows[0] ?? 'none')
  onStart(rows.length)
  return first.length
}

// The first check is made at once, and the second one after an await.
export async function u58_D_a(name: string, onBusy: (busy: boolean) => void) {
  onBusy(true)
  const out = await tidy(name || 'nobody')
  onBusy(false)
  return out
}
export async function u58_D_b(name: string, onBusy: (busy: boolean) => void) {
  const out = await tidy(name || 'nobody')
  onBusy(true)
  onBusy(false)
  return out
}

export async function u59_D_a(rows: string[], onDone: () => void) {
  try {
    const out: string[] = []
    for (const row of rows) out.push(await tidy(row))
    return out
  } finally {
    onDone()
  }
}
export async function u59_D_b(rows: string[], onDone: () => void) {
  const out: string[] = []
  for (const row of rows) out.push(await tidy(row))
  onDone()
  return out
}

export async function u60_D_a(rows: string[], signal: AbortSignal | undefined, onRow: (r: string) => void) {
  for (const row of rows) {
    if (signal?.aborted) return 'stopped'
    onRow(await tidy(row + '.'))
  }
  return `${rows.length} rows`
}
export async function u60_D_b(rows: string[], signal: AbortSignal | undefined, onRow: (r: string) => void) {
  if (signal?.aborted) return 'stopped'
  for (const row of rows) onRow(await tidy(row + '.'))
  return `${rows.length} rows`
}

// All at once, or one after the other: who is told, when the first one fails?
async function check(row: string, log: (line: string) => void) {
  log('checking ' + row)
  return tidy(row)
}
export async function u61_D_a(a: string, b: string, log: (line: string) => void) {
  const [x, y] = await Promise.all([check(a, log), check(b, log)])
  return x + y
}
export async function u61_D_b(a: string, b: string, log: (line: string) => void) {
  const x = await check(a, log)
  const y = await check(b, log)
  return x + y
}

export async function u62_D_a(text: string, log: (line: string) => void) {
  try {
    return await tidy(text)
  } catch (e) {
    throw new Error('cannot tidy', { cause: e })
  }
}
export async function u62_D_b(text: string, log: (line: string) => void) {
  try {
    return await tidy(text)
  } catch (e) {
    throw new Error('cannot tidy')
  }
}

export async function u84_S_a(rows: string[]) {
  const out: string[] = []
  for (const row of rows) out.push(await tidy(row))
  return out
}
export async function u84_S_b(rows: string[]) {
  let out: string[] = []
  for (const row of rows) {
    const text = await tidy(row)
    out = [...out, text]
  }
  return out
}

export function u85_S_a(text: string) {
  return tidy(text).catch(() => 'nothing')
}
export async function u85_S_b(text: string) {
  try {
    return await tidy(text)
  } catch {
    return 'nothing'
  }
}

export async function u86_S_a(rows: string[], onDone: (n: number) => void) {
  const all = await Promise.all(rows.map((row) => tidy(row)))
  onDone(all.length)
  return all.join()
}
export async function u86_S_b(rows: string[], onDone: (n: number) => void) {
  const jobs = rows.map(tidy)
  const all = await Promise.all(jobs)
  onDone(jobs.length)
  return all.join(',')
}
