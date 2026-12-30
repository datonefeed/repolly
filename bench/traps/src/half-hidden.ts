// Things that show only a part of themselves: toJSON() leaves something out, and so does an iterator.
class Account {
  constructor(
    readonly id: string,
    readonly email: string,
    readonly role: string,
  ) {}
  toJSON() {
    return { id: this.id, email: this.email }
  }
}
export function u16_D_a(id: string, email: string, admin: boolean) {
  return new Account(id, email.trim().toLowerCase(), admin ? 'admin' : 'member')
}
export function u16_D_b(id: string, email: string, admin: boolean) {
  return new Account(id, email.trim().toLowerCase(), admin ? 'owner' : 'member')
}

class Page {
  constructor(
    readonly rows: string[],
    readonly total: number,
  ) {}
  *[Symbol.iterator]() {
    yield* this.rows
  }
}
export function u17_D_a(rows: string[], from: number, size: number) {
  return new Page(rows.slice(from, from + size), rows.length)
}
export function u17_D_b(rows: string[], from: number, size: number) {
  const page = rows.slice(from, from + size)
  return new Page(page, page.length)
}

// Two classes that are written the same, and what is around them is not.
const [Dollars, Euros] = [
  (() => {
    const sign = '$'
    return class Price {
      constructor(readonly amount: number) {}
      label() {
        return sign + this.amount
      }
    }
  })(),
  (() => {
    const sign = '€'
    return class Price {
      constructor(readonly amount: number) {}
      label() {
        return sign + this.amount
      }
    }
  })(),
]
export function u22_D_a(amount: number, qty: number) {
  return new Dollars(amount * Math.max(1, qty))
}
export function u22_D_b(amount: number, qty: number) {
  return new Euros(amount * Math.max(1, qty))
}

// Whoever asks for something that is not there.
const texts: Record<string, string> = { save: 'Save', open: 'Open', close: 'Close' }
export function u49_D_a(extra: Record<string, string>) {
  return new Proxy({ ...texts, ...extra }, { get: (t, k) => (k in t ? t[k as string] : String(k)) })
}
export function u49_D_b(extra: Record<string, string>) {
  return new Proxy({ ...texts, ...extra }, { get: (t, k) => (k in t ? t[k as string] : '') })
}

// Something that is handed out one by one: the last word, the same list again and again, and who is asked before
// anybody wants it.
function* walk(rows: string[], by: number) {
  for (let i = 0; i < rows.length; i += by) yield rows[i]
}
function* walkAll(rows: string[], by: number) {
  for (let i = 0; i < rows.length; i += by) yield rows[i]
  return rows.length
}
export function u18_D_a(rows: string[], by: number) {
  return walk(rows, Math.max(1, Math.floor(by)))
}
export function u18_D_b(rows: string[], by: number) {
  return walkAll(rows, Math.max(1, Math.floor(by)))
}

function* slide(xs: number[], size: number) {
  const win: number[] = []
  for (const x of xs) {
    win.push(x)
    if (win.length > size) win.shift()
    if (win.length === size) yield win
  }
}
function* slices(xs: number[], size: number) {
  for (let i = 0; i + size <= xs.length; i++) yield xs.slice(i, i + size)
}
export function u19_D_a(xs: number[], size: number) {
  return slices(xs, Math.max(1, Math.floor(size)))
}
export function u19_D_b(xs: number[], size: number) {
  return slide(xs, Math.max(1, Math.floor(size)))
}

function* upTo(rows: string[], most: number) {
  let n = 0
  for (const row of rows) if (n++ < most) yield row.trim()
}
export function u20_D_a(rows: string[]) {
  return upTo(rows, 300)
}
export function u20_D_b(rows: string[]) {
  return upTo(rows, 500)
}

function* mapped(rows: string[], f: (row: string) => number) {
  for (const row of rows) yield f(row)
}
function* prepared(rows: string[], f: (row: string) => number) {
  const all = rows.map((row) => f(row))
  yield* all
}
export function u21_D_a(rows: string[], f: (row: string) => number) {
  return mapped(rows, f)
}
export function u21_D_b(rows: string[], f: (row: string) => number) {
  return prepared(rows, f)
}

function* batches(rows: string[], size: number) {
  let batch: string[] = []
  for (const row of rows) {
    batch.push(row)
    if (batch.length < size) continue
    yield batch
    batch = []
  }
  if (batch.length) yield batch
}
function* sameBatch(rows: string[], size: number) {
  const batch: string[] = []
  for (const row of rows) {
    batch.push(row)
    if (batch.length < size) continue
    yield batch
    batch.length = 0
  }
  if (batch.length) yield batch
}
export function u32_D_a(rows: string[], size: number) {
  return batches(rows, size)
}
export function u32_D_b(rows: string[], size: number) {
  return sameBatch(rows, size)
}

// Whoever stops in the middle: is the file closed?
type File = { lines: string[]; close(): void }
function* linesOf(file: File, skip: string) {
  try {
    for (const line of file.lines) if (line !== skip) yield line.trimEnd()
  } finally {
    file.close()
  }
}
function* allLinesOf(file: File, skip: string) {
  for (const line of file.lines) if (line !== skip) yield line.trimEnd()
  file.close()
}
export function u34_D_a(file: File, skip: string) {
  return linesOf(file, skip)
}
export function u34_D_b(file: File, skip: string) {
  return allLinesOf(file, skip)
}

// As in redux-saga: the answer comes back with next(answer).
type Effect = { type: string; id?: string; user?: unknown; team?: unknown }
function* first(id: string): Generator<Effect, void, unknown> {
  const user = yield { type: 'call/user', id }
  const team = yield { type: 'call/team', id }
  yield { type: 'put', user, team }
}
function* second(id: string): Generator<Effect, void, unknown> {
  const team = yield { type: 'call/user', id }
  const user = yield { type: 'call/team', id }
  yield { type: 'put', user, team }
}
export function u35_D_a(id: string) {
  return first(id.trim())
}
export function u35_D_b(id: string) {
  return second(id.trim())
}

// It says no at once, or when somebody asks for the first row.
function* checked(rows: string[], by: number) {
  if (by < 1) throw new RangeError('by has to be at least 1')
  for (let i = 0; i < rows.length; i += Math.floor(by)) yield rows[i]
}
export function u38_D_a(rows: string[], by: number) {
  if (by < 1) throw new RangeError('by has to be at least 1')
  return walk(rows, Math.floor(by))
}
export function u38_D_b(rows: string[], by: number) {
  return checked(rows, by)
}

// Something that can be looked through only once: map.keys(), a file that is read line by line.
export function u37_D_a(rows: Iterable<string>) {
  const all = [...rows]
  return { n: all.length, text: all.join('\n') }
}
export function u37_D_b(rows: Iterable<string>) {
  return { n: [...rows].length, text: [...rows].join('\n') }
}

export function u89_S_a(id: string, email: string, admin: boolean) {
  return new Account(id, email.trim().toLowerCase(), admin ? 'admin' : 'member')
}
export function u89_S_b(id: string, email: string, admin: boolean) {
  const mail = email.trim().toLowerCase()
  if (admin) return new Account(id, mail, 'admin')
  return new Account(id, mail, 'member')
}

export function u90_S_a(rows: string[], by: number) {
  return walk(rows, Math.max(1, Math.floor(by)))
}
export function u90_S_b(rows: string[], by: number) {
  const step = Math.floor(by)
  return walk(rows, step < 1 ? 1 : step)
}
