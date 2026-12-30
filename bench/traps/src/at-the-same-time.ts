// Callbacks that change what they are given: hooks, plugins, middleware.
type Request = { url: string; timeout: number; headers: Record<string, string> }
export function u23_D_a(url: string, before: (r: Request) => void, send: (url: string, ms: number) => string) {
  const request = { url, timeout: 3000, headers: {} }
  before(request)
  return send(request.url, request.timeout)
}
export function u23_D_b(url: string, before: (r: Request) => void, send: (url: string, ms: number) => string) {
  const request = { url, timeout: 3000, headers: {} }
  before(request)
  return send(url, 3000)
}

type Ctx = { user: string; stopped: boolean }
export function u24_D_a(user: string, checks: Array<(c: Ctx) => void>) {
  const ctx: Ctx = { user, stopped: false }
  for (const check of checks) check(ctx)
  return ctx
}
export function u24_D_b(user: string, checks: Array<(c: Ctx) => void>) {
  const ctx: Ctx = { user, stopped: false }
  for (const check of checks) check({ ...ctx })
  return ctx
}

// Two of them at the same time, and somebody who looks before it is over.
async function size(row: string) {
  return row.trim().length
}
export async function u25_D_a(state: { total: number }, row: string) {
  state.total += await size(row)
  return state.total
}
export async function u25_D_b(state: { total: number }, row: string) {
  const n = await size(row)
  state.total += n
  return state.total
}

// Somebody calls it twice at the same time: is the seat free for both of them?
export async function u26_D_a(seats: Map<string, string>, seat: string, name: string) {
  if (seats.has(seat)) return 'taken'
  const n = await size(name)
  seats.set(seat, name.trim())
  return `ok, ${n}`
}
export async function u26_D_b(seats: Map<string, string>, seat: string, name: string) {
  if (seats.has(seat)) return 'taken'
  seats.set(seat, name.trim())
  const n = await size(name)
  return `ok, ${n}`
}

export async function u27_D_a(rows: string[], onStart: (n: number) => void) {
  onStart(rows.length)
  let n = 0
  for (const row of rows) n += await size(row)
  return n
}
export async function u27_D_b(rows: string[], onStart: (n: number) => void) {
  let n = 0
  for (const row of rows) n += await size(row)
  onStart(rows.length)
  return n
}

export async function u28_D_a(rows: string[], onRow: (n: number) => void) {
  for (const row of rows) onRow(await size(row))
  return rows.length
}
export async function u28_D_b(rows: string[], onRow: (n: number) => void) {
  const all = await Promise.all(rows.map((row) => size(row)))
  for (const n of all) onRow(n)
  return rows.length
}

// Can it still be stopped in the middle?
export async function u29_D_a(rows: string[], signal: { aborted: boolean }, onRow: (n: number) => void) {
  let n = 0
  for (const row of rows) {
    if (signal.aborted) break
    onRow(await size(row))
    n++
  }
  return n
}
export async function u29_D_b(rows: string[], signal: { aborted: boolean }, onRow: (n: number) => void) {
  let n = 0
  if (signal.aborted) return n
  for (const row of rows) {
    onRow(await size(row))
    n++
  }
  return n
}

// The spinner goes on before the first await, or when it is over already.
type View = { busy: boolean; text: string }
export async function u31_D_a(view: View, name: string) {
  view.busy = true
  view.text = `${await size(name)} letters`
  view.busy = false
  return view.text
}
export async function u31_D_b(view: View, name: string) {
  view.text = `${await size(name)} letters`
  view.busy = false
  return view.text
}

// Somebody changes the list while we wait.
export async function u21_D_a(rows: string[]) {
  let n = 0
  for (const row of rows) n += await size(row)
  return n
}
export async function u21_D_b(rows: string[]) {
  let n = 0
  for (const row of [...rows]) n += await size(row)
  return n
}
export async function u22_D_a(user: { name: string; tags: string[] }, greeting: string) {
  const n = await size(greeting)
  return `${user.name} ${n}`
}
export async function u22_D_b(user: { name: string; tags: string[] }, greeting: string) {
  const { name } = user
  const n = await size(greeting)
  return `${name} ${n}`
}

export async function u91_S_a(state: { total: number }, row: string) {
  const n = await size(row)
  state.total += n
  return state.total
}
export async function u91_S_b(state: { total: number }, row: string) {
  const more = await size(row)
  state.total = state.total + more
  const { total } = state
  return total
}
