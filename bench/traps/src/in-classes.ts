// What a class has decided by itself. The two methods of a pair are often written the same, letter for letter. What sets them
// apart is in a field that nobody can change, in the class above, in front of the method, or in what "this" is.
type Item = { id: string; name: string; price: number; qty: number }
type Row = { id: string; name: string }
const API = 'https://api.example.com'
const LIMITS = { free: { users: 3, files: 10 }, pro: { users: 50, files: 1000 } }
const usd = (n: number) => `$${n.toFixed(2)}`
const eur = (n: number) => `${n.toFixed(2)} €`

class UserRows {
  private rows = new Map<string, Row>()
  find(id: string) {
    return this.rows.get(id.toLowerCase())
  }
  put(row: Row) {
    this.rows.set(row.id.toLowerCase(), row)
  }
}
class OrderRows {
  private rows = new Map<string, Row>()
  find(id: string) {
    return this.rows.get(id)
  }
  put(row: Row) {
    this.rows.set(row.id, { ...row, name: `Order ${row.name}` })
  }
}

// A field that begins with something, and nobody ever puts something else there.
class Shop {
  static MAX = 10
  private readonly ttl = 5 * 60 * 1000
  private readonly allowed = ['image/png', 'image/jpeg']
  private readonly pattern = /^[a-z]+$/
  private readonly labels: Record<string, string> = { open: 'Open', closed: 'Closed', void: 'Void' }
  private readonly baseUrl = `${API}/users`
  private readonly prefix: string
  private readonly rates = new Map([
    ['basic', 10],
    ['pro', 25],
  ])
  private readonly roles = new Set(['admin', 'owner'])
  private readonly defaults = { limit: 20, sort: 'name' }
  #tries = 3
  private pageSize = 20
  private readonly seats = LIMITS.free.users
  private readonly step = -1
  private position = 0
  private readonly rows = new UserRows()
  private readonly money = usd
  private readonly columns: (keyof Item)[] = ['name', 'price']
  private readonly most = Shop.MAX
  private items: string[] = []
  constructor() {
    this.prefix = 'user:'
  }
  u10_D_a(createdAt: number, now: number) {
    const age = now - createdAt
    return age > this.ttl ? 'expired' : `fresh for ${this.ttl - age} more`
  }
  u11_D_a(type: string, size: number) {
    if (!this.allowed.includes(type.toLowerCase())) return `not allowed: ${type}`
    return size > 1000 ? 'too large' : 'ok'
  }
  u12_D_a(name: string) {
    const text = name.trim()
    return this.pattern.test(text) ? { ok: true, name: text } : { ok: false, name: text }
  }
  u13_D_a(status: string, count: number) {
    const label = this.labels[status] ?? status
    return count > 1 ? `${label} (${count})` : label
  }
  u14_D_a(id: string, tab?: string) {
    const url = `${this.baseUrl}/${encodeURIComponent(id)}`
    return tab ? `${url}#${tab}` : url
  }
  u15_D_a(id: string, part?: string) {
    const key = this.prefix + id.trim().toLowerCase()
    return part ? `${key}:${part}` : key
  }
  u16_D_a(plan: string, months: number) {
    const rate = this.rates.get(plan) ?? 0
    return months >= 12 ? rate * months * 0.8 : rate * months
  }
  u17_D_a(user: { role: string; active: boolean }, locked: boolean) {
    if (!user.active || locked) return false
    return this.roles.has(user.role)
  }
  u18_D_a(options: { limit?: number; sort?: string }, page: number) {
    const all = { ...this.defaults, ...options }
    return { ...all, offset: page * all.limit }
  }
  u19_D_a(attempt: number, wait: number) {
    if (attempt >= this.#tries) return null
    return { attempt: attempt + 1, wait: wait * 2, left: this.#tries - attempt }
  }
  u20_D_a(items: string[], page: number) {
    const from = Math.max(0, page - 1) * this.pageSize
    return { items: items.slice(from, from + this.pageSize), more: items.length > from + this.pageSize }
  }
  u21_D_a(names: string[], name: string) {
    if (names.length >= this.seats) return { ok: false, names }
    return { ok: true, names: [...names, name] }
  }
  u22_D_a(times: number) {
    this.position += this.step * times
    return this.position < 0 ? `below by ${-this.position}` : `at ${this.position}`
  }
  u23_D_a(id: string, name: string) {
    const row = this.rows.find(id)
    if (!row) return false
    this.rows.put({ ...row, name: name.trim() })
    return true
  }
  put(row: Row) {
    this.rows.put(row)
  }
  u24_D_a(item: Item, note?: string) {
    const text = `${item.name}: ${this.money(item.price * item.qty)}`
    return note ? `${text} (${note})` : text
  }
  u25_D_a(item: Item, quote: boolean) {
    const cells = this.columns.map((c) => String(item[c]))
    return cells.map((c) => (quote ? `"${c}"` : c)).join(',')
  }
  u26_D_a(item: string) {
    this.items.push(item)
    if (this.items.length > this.most) this.items.shift()
    return this.items.length
  }
}
class Kiosk {
  static MAX = 25
  private readonly ttl = 60 * 60 * 1000
  private readonly allowed = ['application/pdf', 'text/plain']
  private readonly pattern = /^[a-z][a-z0-9_-]*$/
  private readonly labels: Record<string, string> = { open: 'Offen', closed: 'Zu', void: 'Storno' }
  private readonly baseUrl = `${API}/orders`
  private readonly prefix: string
  private readonly rates = new Map([
    ['basic', 12],
    ['pro', 29],
  ])
  private readonly roles = new Set(['admin', 'owner', 'editor'])
  private readonly defaults = { limit: 50, sort: 'name' }
  #tries = 5
  private pageSize = 100
  private readonly seats = LIMITS.pro.users
  private readonly step = +1
  private position = 0
  private readonly rows = new OrderRows()
  private readonly money = eur
  private readonly columns: (keyof Item)[] = ['id', 'qty']
  private readonly most = Kiosk.MAX
  private items: string[] = []
  constructor() {
    this.prefix = 'team:'
  }
  u10_D_b(createdAt: number, now: number) {
    const age = now - createdAt
    return age > this.ttl ? 'expired' : `fresh for ${this.ttl - age} more`
  }
  u11_D_b(type: string, size: number) {
    if (!this.allowed.includes(type.toLowerCase())) return `not allowed: ${type}`
    return size > 1000 ? 'too large' : 'ok'
  }
  u12_D_b(name: string) {
    const text = name.trim()
    return this.pattern.test(text) ? { ok: true, name: text } : { ok: false, name: text }
  }
  u13_D_b(status: string, count: number) {
    const label = this.labels[status] ?? status
    return count > 1 ? `${label} (${count})` : label
  }
  u14_D_b(id: string, tab?: string) {
    const url = `${this.baseUrl}/${encodeURIComponent(id)}`
    return tab ? `${url}#${tab}` : url
  }
  u15_D_b(id: string, part?: string) {
    const key = this.prefix + id.trim().toLowerCase()
    return part ? `${key}:${part}` : key
  }
  u16_D_b(plan: string, months: number) {
    const rate = this.rates.get(plan) ?? 0
    return months >= 12 ? rate * months * 0.8 : rate * months
  }
  u17_D_b(user: { role: string; active: boolean }, locked: boolean) {
    if (!user.active || locked) return false
    return this.roles.has(user.role)
  }
  u18_D_b(options: { limit?: number; sort?: string }, page: number) {
    const all = { ...this.defaults, ...options }
    return { ...all, offset: page * all.limit }
  }
  u19_D_b(attempt: number, wait: number) {
    if (attempt >= this.#tries) return null
    return { attempt: attempt + 1, wait: wait * 2, left: this.#tries - attempt }
  }
  u20_D_b(items: string[], page: number) {
    const from = Math.max(0, page - 1) * this.pageSize
    return { items: items.slice(from, from + this.pageSize), more: items.length > from + this.pageSize }
  }
  u21_D_b(names: string[], name: string) {
    if (names.length >= this.seats) return { ok: false, names }
    return { ok: true, names: [...names, name] }
  }
  u22_D_b(times: number) {
    this.position += this.step * times
    return this.position < 0 ? `below by ${-this.position}` : `at ${this.position}`
  }
  u23_D_b(id: string, name: string) {
    const row = this.rows.find(id)
    if (!row) return false
    this.rows.put({ ...row, name: name.trim() })
    return true
  }
  put(row: Row) {
    this.rows.put(row)
  }
  u24_D_b(item: Item, note?: string) {
    const text = `${item.name}: ${this.money(item.price * item.qty)}`
    return note ? `${text} (${note})` : text
  }
  u25_D_b(item: Item, quote: boolean) {
    const cells = this.columns.map((c) => String(item[c]))
    return cells.map((c) => (quote ? `"${c}"` : c)).join(',')
  }
  u26_D_b(item: string) {
    this.items.push(item)
    if (this.items.length > this.most) this.items.shift()
    return this.items.length
  }
}

// What comes from the class above, and what the class itself says when "this" is asked for it.
class Money {
  static table = 'none'
  protected currency = '$'
  protected text = ''
  protected depth = 3
  protected round(n: number) {
    return Math.round(n)
  }
  protected get digits() {
    return 2
  }
  protected write(what: Item) {
    this.text = JSON.stringify(what)
  }
  protected pop() {
    if (this.depth > 0) this.depth--
  }
}
class Cash {
  static table = 'none'
  protected currency = '€'
  protected text = ''
  protected depth = 3
  protected round(n: number) {
    return Math.floor(n * 20) / 20
  }
  protected get digits() {
    return 0
  }
  protected write(what: Item) {
    this.text = [what.id, what.name, what.price, what.qty].join(',')
  }
  protected pop() {
    if (this.depth > 0) this.depth--
  }
}
class Bill extends Money {
  static table = 'bills'
  static MOST = 10
  private lines: string[] = []
  private saved = 0
  u27_D_a(items: Item[], discount: number) {
    let sum = 0
    for (const item of items) sum += this.round(item.price * item.qty)
    return sum - discount
  }
  u28_D_a(item: Item, short: boolean) {
    const price = item.price.toFixed(1)
    return short ? `${this.currency}${price}` : `${item.name} ${this.currency}${price}`
  }
  u29_D_a(item: Item, times: number) {
    const sum = item.price * times
    return sum < 0 ? 'nothing' : sum.toFixed(this.digits)
  }
  u30_D_a(rows: Record<string, Row[]>, id: string) {
    const { table } = this.constructor as typeof Money
    return rows[table]?.find((x) => x.id === id) ?? { id, name: table }
  }
  u31_D_a(line: string) {
    if (this.lines.length >= (this.constructor as typeof Bill).MOST) return false
    this.lines.push(line.trim())
    return true
  }
  u32_D_a(item: Item) {
    if (!item.id) return false
    this.write(item)
    this.saved++
    return true
  }
  u33_D_a(line: string) {
    this.lines = [line.trim()]
    this.pop()
    this.pop()
    return this.lines[0].length
  }
}
class Receipt extends Cash {
  static table = 'receipts'
  static MOST = 1000
  private lines: string[] = []
  private saved = 0
  u27_D_b(items: Item[], discount: number) {
    let sum = 0
    for (const item of items) sum += this.round(item.price * item.qty)
    return sum - discount
  }
  u28_D_b(item: Item, short: boolean) {
    const price = item.price.toFixed(1)
    return short ? `${this.currency}${price}` : `${item.name} ${this.currency}${price}`
  }
  u29_D_b(item: Item, times: number) {
    const sum = item.price * times
    return sum < 0 ? 'nothing' : sum.toFixed(this.digits)
  }
  u30_D_b(rows: Record<string, Row[]>, id: string) {
    const { table } = this.constructor as typeof Money
    return rows[table]?.find((x) => x.id === id) ?? { id, name: table }
  }
  u31_D_b(line: string) {
    if (this.lines.length >= (this.constructor as typeof Receipt).MOST) return false
    this.lines.push(line.trim())
    return true
  }
  u32_D_b(item: Item) {
    if (!item.id) return false
    this.write(item)
    this.saved++
    return true
  }
  u33_D_b(line: string) {
    this.lines = [line.trim()]
    this.pop()
    return this.lines[0].length
  }
}

// "this" as one thing: taken apart, written down, handed on. It has more to it than its fields.
const box = (it: { label(): string }, wide: boolean) => (wide ? `[  ${it.label()}  ]` : `[${it.label()}]`)
class Person {
  #token = ''
  private log: string[] = []
  constructor(
    private first: string,
    private last: string,
    private count = 0,
    private sum = 0,
  ) {}
  get full() {
    return `${this.first} ${this.last}`
  }
  get mean() {
    return this.count ? this.sum / this.count : 0
  }
  get size() {
    return this.count
  }
  set nick(text: string) {
    this.first = text.trim()
  }
  set token(text: string) {
    this.#token = text
  }
  toJSON() {
    return { first: this.first, last: this.last }
  }
  toString() {
    return this.first
  }
  *[Symbol.iterator]() {
    yield this.first
    yield this.last
  }
  label() {
    return `${this.first} ${this.last}`
  }
  onopen() {
    this.log.push('open')
  }
  onclose() {
    this.log = []
  }
  rename(first: string) {
    this.first = first
  }
  u34_D_a(note: string) {
    const { full, count } = this
    return note ? `${full}: ${count} (${note})` : `${full}: ${count}`
  }
  u35_D_a(pretty: boolean) {
    const text = pretty ? JSON.stringify(this, null, 2) : JSON.stringify(this)
    return { text, length: text.length }
  }
  u36_D_a(prefix: string, latest: boolean) {
    const text = `${prefix}-${this}`
    return latest ? [text, `${prefix}-latest`] : [text]
  }
  u37_D_a(by: string, upper: boolean) {
    const all = [...this].join(by)
    return upper ? all.toUpperCase() : all.toLowerCase()
  }
  u38_D_a(wide: boolean, title: string) {
    const head = title ? `<b>${title}</b>` : ''
    return head + box(this, wide)
  }
  u39_D_a(key: 'mean' | 'size', digits: number) {
    const value = this[key]
    return `${key}: ${Number(value).toFixed(digits > 3 ? 3 : 1)}`
  }
  u40_D_a(event: { type: 'open' | 'close' }, quiet: boolean) {
    const name = `on${event.type}` as const
    this[name]?.()
    return quiet ? 0 : this.log.length
  }
  u41_D_a(pretty: boolean) {
    const all = Object.entries(this).map(([k, v]) => `${k}=${v}`)
    return pretty ? all.join('\n') : all.join('&')
  }
  u42_D_a(patch: { nick?: string }, silent: boolean) {
    Object.assign(this, patch)
    if (!silent) this.log.push('changed')
    return this
  }
}
class Member {
  private secret = ''
  private log: string[] = []
  constructor(
    private first: string,
    private last: string,
    private count = 0,
    private sum = 0,
  ) {}
  get full() {
    return `${this.last}, ${this.first}`
  }
  get mean() {
    return this.sum / (this.count + 1)
  }
  get size() {
    return this.count + 1
  }
  set nick(text: string) {
    this.first = text.toUpperCase()
  }
  set token(text: string) {
    this.secret = text
  }
  toJSON() {
    return { first: this.first, last: this.last, secret: this.secret }
  }
  toString() {
    return this.last
  }
  *[Symbol.iterator]() {
    for (const x of [this.first, this.last]) if (x) yield x
  }
  label() {
    return `${this.last}, ${this.first}`
  }
  onopen() {
    this.log.push('opened', 'unlocked')
  }
  onclose() {
    this.log = []
  }
  rename(first: string) {
    this.first = first
  }
  u34_D_b(note: string) {
    const { full, count } = this
    return note ? `${full}: ${count} (${note})` : `${full}: ${count}`
  }
  u35_D_b(pretty: boolean) {
    const text = pretty ? JSON.stringify(this, null, 2) : JSON.stringify(this)
    return { text, length: text.length }
  }
  u36_D_b(prefix: string, latest: boolean) {
    const text = `${prefix}-${this}`
    return latest ? [text, `${prefix}-latest`] : [text]
  }
  u37_D_b(by: string, upper: boolean) {
    const all = [...this].join(by)
    return upper ? all.toUpperCase() : all.toLowerCase()
  }
  u38_D_b(wide: boolean, title: string) {
    const head = title ? `<b>${title}</b>` : ''
    return head + box(this, wide)
  }
  u39_D_b(key: 'mean' | 'size', digits: number) {
    const value = this[key]
    return `${key}: ${Number(value).toFixed(digits > 3 ? 3 : 1)}`
  }
  u40_D_b(event: { type: 'open' | 'close' }, quiet: boolean) {
    const name = `on${event.type}` as const
    this[name]?.()
    return quiet ? 0 : this.log.length
  }
  u41_D_b(pretty: boolean) {
    const all = Object.entries(this).map(([k, v]) => `${k}=${v}`)
    return pretty ? all.join('\n') : all.join('&')
  }
  u42_D_b(patch: { nick?: string }, silent: boolean) {
    Object.assign(this, patch)
    if (!silent) this.log.push('changed')
    return this
  }
}

// A method that is handed on forgets whose it was. And what stands in front of one is a part of it.
type Method = (this: any, ...args: any[]) => any
const repeat = (times: number) => (value: Method, _: unknown) =>
  function (this: any, ...args: any[]) {
    return Array.from({ length: times }, () => value.apply(this, args)).at(-1)
  }
const onlyFor = (role: string) => (value: Method, _: unknown) =>
  function (this: any, ...args: any[]) {
    if (this.role !== role) throw new Error(`only for ${role}`)
    return value.apply(this, args)
  }
class Tags {
  #name: string
  role = 'user'
  private items: Item[] = []
  private total = 0
  constructor(
    readonly name: string,
    private suffix = '!',
    private min = 3,
  ) {
    this.#name = name.toLowerCase().replace(/\s+/g, '-')
  }
  private tidy(text: string) {
    return text.trim() + this.suffix
  }
  private isLong(text: string) {
    return text.length >= this.min
  }
  private parse(text: string, radix = 10) {
    return Number.parseInt(text, radix)
  }
  add(item: Item) {
    this.items.push(item)
    this.total += item.qty
  }
  u43_D_a(list: string[], sorted: boolean) {
    const out = list.map(this.tidy)
    return sorted ? out.sort() : out
  }
  u44_D_a(items: Item[]) {
    items.forEach(this.add)
    return this.total > 10 ? 'large' : 'small'
  }
  u45_D_a(list: string[], fallback: string) {
    const isOk = this.isLong
    return list.find((x) => isOk(x)) ?? fallback
  }
  u46_D_a(list: string[], positive: boolean) {
    const out = list.map(this.parse)
    return positive ? out.filter((n) => n > 0) : out
  }
  u47_D_a(items: Item[], start: number) {
    this.total = start
    items.forEach(function (this: any, x) {
      this.total += x.price
    })
    return this.total
  }
  u48_D_a(base: string, short: boolean) {
    const url = `${base}/${this.#name}`
    return short ? url : `<a href="${url}">${this.name}</a>`
  }
  @onlyFor('admin')
  u49_D_a(ids: string[], sure: boolean) {
    if (!sure) return { ok: false, ids }
    return { ok: true, ids: ids.map((id) => id.trim()) }
  }
  @repeat(3)
  u50_D_a(by: number, max: number) {
    this.total = Math.min(max, this.total + by)
    return `${this.total} of ${max}`
  }
}
class Labels {
  #name: string
  role = 'user'
  private items: Item[] = []
  private total = 0
  constructor(
    readonly name: string,
    private suffix = '!',
    private min = 3,
  ) {
    this.#name = name.toLowerCase().replace(/\s+/g, '-')
  }
  private tidy(text: string) {
    return text.trim() + this.suffix
  }
  private isLong(text: string) {
    return text.length >= this.min
  }
  private parse(text: string, radix = 10) {
    return Number.parseInt(text, radix)
  }
  add(item: Item) {
    this.items.push(item)
    this.total += item.qty
  }
  u43_D_b(list: string[], sorted: boolean) {
    const out = list.map((x) => this.tidy(x))
    return sorted ? out.sort() : out
  }
  u44_D_b(items: Item[]) {
    for (const item of items) this.add(item)
    return this.total > 10 ? 'large' : 'small'
  }
  u45_D_b(list: string[], fallback: string) {
    return list.find((x) => this.isLong(x)) ?? fallback
  }
  u46_D_b(list: string[], positive: boolean) {
    const out = list.map((x) => this.parse(x))
    return positive ? out.filter((n) => n > 0) : out
  }
  u47_D_b(items: Item[], start: number) {
    this.total = start
    items.forEach((x) => {
      this.total += x.price
    })
    return this.total
  }
  u48_D_b(base: string, short: boolean) {
    const url = `${base}/${this.name}`
    return short ? url : `<a href="${url}">${this.#name}</a>`
  }
  @onlyFor('user')
  u49_D_b(ids: string[], sure: boolean) {
    if (!sure) return { ok: false, ids }
    return { ok: true, ids: ids.map((id) => id.trim()) }
  }
  u50_D_b(by: number, max: number) {
    this.total = Math.min(max, this.total + by)
    return `${this.total} of ${max}`
  }
}

// The same after all: the same limit in a field and in the code, the same class above, a method that keeps its object.
class Ticket extends Money {
  private readonly ttl = 5 * 60 * 1000
  private readonly allowed = ['image/png', 'image/jpeg']
  #tries = 3
  private names: string[] = []
  constructor(private suffix: string) {
    super()
  }
  private tidy(text: string) {
    return text.trim() + this.suffix
  }
  u60_S_a(createdAt: number, now: number) {
    const age = now - createdAt
    return age > this.ttl ? 'expired' : `fresh for ${this.ttl - age} more`
  }
  u61_S_a(type: string, size: number) {
    if (!this.allowed.includes(type.toLowerCase())) return `not allowed: ${type}`
    return size > 1000 ? 'too large' : 'ok'
  }
  u62_S_a(items: Item[], discount: number) {
    let sum = 0
    for (const item of items) sum += this.round(item.price * item.qty)
    return sum - discount
  }
  u63_S_a(list: string[], sorted: boolean) {
    const out = list.map((x) => this.tidy(x))
    return sorted ? out.sort() : out
  }
  u64_S_a(list: string[]) {
    const { names, suffix } = this
    return names.concat(list).join(suffix)
  }
  u65_S_a(attempt: number, wait: number) {
    if (attempt >= this.#tries) return null
    return { attempt: attempt + 1, wait: wait * 2 }
  }
  u66_S_a(list: string[], sorted: boolean) {
    const tidy = this.tidy.bind(this)
    const out = list.map(tidy)
    return sorted ? out.sort() : out
  }
}
class Coupon extends Money {
  private readonly allowed = ['image/png', 'image/jpeg']
  private names: string[] = []
  constructor(private suffix: string) {
    super()
  }
  private tidy(text: string) {
    return `${text.trim()}${this.suffix}`
  }
  u61_S_b(kind: string, bytes: number) {
    const known = this.allowed.some((x) => x === kind.toLowerCase())
    if (known) return bytes <= 1000 ? 'ok' : 'too large'
    return 'not allowed: ' + kind
  }
  u62_S_b(all: Item[], less: number) {
    let sum = 0
    all.forEach((x) => {
      sum += this.round(x.qty * x.price)
    })
    return -less + sum
  }
  u63_S_b(words: string[], inOrder: boolean) {
    const out: string[] = []
    for (const w of words) out.push(this.tidy(w))
    if (inOrder) out.sort()
    return out
  }
  u64_S_b(more: string[]) {
    return [...this.names, ...more].join(this.suffix)
  }
  u66_S_b(words: string[], inOrder: boolean) {
    const out = words.map((w) => w.trim() + this.suffix)
    return inOrder ? out.toSorted() : out
  }
}
export function u60_S_b(from: number, to: number) {
  if (to - from > 300_000) return 'expired'
  return 'fresh for ' + (300_000 - (to - from)) + ' more'
}
export const u65_S_b = (n: number, pause: number) => (n < 3 ? { attempt: n + 1, wait: pause + pause } : null)
export { Shop, Kiosk, Bill, Receipt, Person, Member, Tags, Labels, Ticket, Coupon }
