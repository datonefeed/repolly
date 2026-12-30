// What a method does depends on the object it belongs to, and on the other methods next to it.
type Line = { price: number; count: number; note?: string }

class Bill {
  private lines: Line[] = []
  private rate = 0.2
  private closed = false
  private names = new Map<string, string>()
  private seen = new Set<string>()
  private parent?: { name: string; limit?: number }
  private count = 0
  private log: string[] = []

  private round(n: number) {
    return Math.round(n)
  }
  // The same words, and the round() next to it is another one.
  n01_D_a(n: number) {
    return this.round(n * 1.5) + 1
  }
  n02_D_a() {
    return this.lines.reduce((sum, l) => sum + l.price * l.count, 0)
  }
  n03_D_a(line: Line) {
    this.lines.push(line)
  }
  n04_D_a(text: string) {
    this.log.push(text)
    return this
  }
  n05_D_a(by: number) {
    this.count += by
    return this.count
  }
  n06_D_a(limit = this.count) {
    return this.lines.slice(0, limit).length
  }
  n07_D_a(name: string) {
    return this.names.get(name) ?? 'nobody'
  }
  n08_D_a(text: string) {
    if (this.closed) return null
    return text.trim() + this.count
  }
  n09_D_a() {
    return this.parent?.name ?? 'top'
  }
  n10_D_a(id: string) {
    if (this.seen.has(id)) return false
    this.seen.add(id)
    return true
  }
  get n11_D_a() {
    return this.lines.length > 0 && !this.closed
  }
  n12_D_a = (n: number) => n * (1 + this.rate)
  n13_D_a() {
    return this.lines.map((l) => this.round(l.price)).join('+')
  }
  n14_D_a() {
    this.count = 0
    this.lines = []
  }
  n15_D_a(names: string[]) {
    return names.filter((n) => !this.seen.has(n))
  }
  n16_D_a() {
    return [...this.names].map(([k, v]) => `${k}=${v}`).join('&')
  }
  n17_D_a() {
    return this.parent?.limit ?? this.count
  }
  static n18_D_a(text: string) {
    return text.split(',').map((x) => x.trim())
  }
  n19_D_a(line: Line) {
    this.log.push('add')
    this.lines.push(line)
    return this.log.length
  }
  n20_D_a() {
    return this.lines.some((l) => l.count === 0)
  }
}

class Receipt {
  private lines: Line[] = []
  private rate = 0.2
  private closed = false
  private names = new Map<string, string>()
  private seen = new Set<string>()
  private parent?: { name: string; limit?: number }
  private count = 0
  private log: string[] = []

  private round(n: number) {
    return Math.floor(n)
  }
  n01_D_b(n: number) {
    return this.round(n * 1.5) + 1
  }
  n02_D_b() {
    return this.lines.reduce((sum, l) => sum + l.price * (l.count || 1), 0)
  }
  n03_D_b(line: Line) {
    this.lines = [...this.lines, line]
  }
  n04_D_b(text: string) {
    this.log.push(text)
  }
  n05_D_b(by: number) {
    const was = this.count
    this.count += by
    return was
  }
  n06_D_b(limit = 10) {
    return this.lines.slice(0, limit).length
  }
  n07_D_b(name: string) {
    return this.names.get(name) || 'nobody'
  }
  n08_D_b(text: string) {
    return text.trim() + this.count
  }
  n09_D_b() {
    return this.parent ? this.parent.name || 'top' : 'top'
  }
  n10_D_b(id: string) {
    const isNew = !this.seen.has(id)
    this.seen.delete(id)
    this.seen.add(id)
    return isNew
  }
  get n11_D_b() {
    return this.lines.length > 0
  }
  n12_D_b = (n: number) => n * this.rate + 1
  n13_D_b() {
    return this.lines.map((l) => this.round(l.price)).join('+')
  }
  n14_D_b() {
    this.count = 0
    this.lines.length = 0
  }
  n15_D_b(names: string[]) {
    return names.filter((n) => this.seen.has(n))
  }
  n16_D_b() {
    return [...this.names]
      .sort()
      .map(([k, v]) => `${k}=${v}`)
      .join('&')
  }
  n17_D_b() {
    return this.parent?.limit || this.count
  }
  static n18_D_b(text: string) {
    return text.split(', ').map((x) => x.trim())
  }
  n19_D_b(line: Line) {
    this.lines.push(line)
    this.log.push('add')
    return this.lines.length
  }
  n20_D_b() {
    return this.lines.every((l) => l.count === 0)
  }
}

// A method, and somebody who does the same without a class.
class Basket {
  #lines: Line[] = []
  private open = true
  constructor(
    private owner: string,
    readonly limit?: number,
  ) {}
  get n21_S_a() {
    return this.#lines.reduce((sum, l) => sum + l.price * l.count, 0)
  }
  n22_S_a(text: string) {
    return this.tidy(text).toUpperCase()
  }
  private tidy(text: string) {
    return text.trim().replace(/\s+/g, ' ')
  }
  n23_S_a() {
    return this.open && this.#lines.length < (this.limit ?? 5)
  }
  close() {
    this.open = false
  }
  n24_D_a() {
    return `${this.owner} (${this.#lines.length})`
  }
}
export function n21_S_b(basket: { lines: { price: number; count: number }[] }) {
  let sum = 0
  for (const { price, count } of basket.lines) sum += count * price
  return sum
}
export const n22_S_b = (title: string) => title.trim().split(/\s+/).join(' ').toUpperCase()
export const n23_S_b = (b: { open: boolean; lines: number[]; limit?: number }) =>
  !b.open ? false : b.lines.length < (b.limit === undefined ? 5 : b.limit)
export const n24_D_b = (b: { owner: string; lines: number[] }) =>
  b.lines.length ? `${b.owner} (${b.lines.length})` : b.owner

// Functions in an object, and inside another function.
export const texts = {
  n25_D_a: (s: string) => s.replace(/-/g, ' ').trim(),
  deep: {
    n26_S_a(list: string[]) {
      return list.filter((x) => x.length > 2)
    },
  },
}
export function around(all: string[]) {
  const n25_D_b = (s: string) => s.replace(/^-/g, ' ').trim()
  function n26_S_b(words: string[]) {
    const out: string[] = []
    for (const w of words) if (w.length >= 3) out.push(w)
    return out
  }
  return n26_S_b(all.map(n25_D_b))
}

// "this" in the middle of something else, handed on as a whole, or in a list of what is written down.
interface Log {
  debug(message: string, more?: Record<string, unknown>): void
}
const stamp = (who: { owner: string; count: number }, id: string) => `${who.owner}/${who.count}/${id}`
const send = (who: any, what: string) => who.notThereAtAll.post(what)

abstract class Emitter {
  abstract emit(name: string, what?: unknown): void
  abstract load(id: string): Promise<{ name?: string } | null>
}
class Shelf<T extends { id: string; size: number }> extends Emitter {
  private log?: Log
  private owner = 'me'
  private count = 0
  private limit = 3
  private open = true
  private items: T[] = []
  private extra?: T[]
  private options: { deep?: boolean; name?: string } = {}
  private byId = new Map<string, T>()
  private static show(n: number) {
    return n.toFixed(1)
  }
  private get isOpen() {
    return this.open && this.count > 0
  }
  private tidy(text: string) {
    return text.trim().toLowerCase()
  }
  n27_D_a(name: string, value: number) {
    this.log?.debug('metric', { sink: this.owner, kind: 'counter', name, value })
  }
  n28_D_a(id: string) {
    const key = stamp(this, id)
    return { key, size: this.count }
  }
  n29_D_a(id: string) {
    this.emit('open', id)
  }
  n30_D_a() {
    return this.isOpen ? this.owner : 'closed'
  }
  n31_D_a(n: number) {
    return `${this.owner}: ${Shelf.show(n)}`
  }
  n32_D_a(key: 'count' | 'limit') {
    return Number(this[key]) + 1
  }
  async n33_D_a(id: string) {
    const it = await this.load(id)
    return it?.name ?? 'nobody'
  }
  n34_D_a() {
    return this.extra?.length ?? this.limit
  }
  n35_S_a(list: string[]) {
    return list.map(this.tidy)
  }
  n36_D_a() {
    send(this, 'open')
  }
  n37_D_a() {
    this.open = !this.open
  }
  n38_S_a(step: number) {
    if (step > 0) this.count += step
    else this.limit = 0
    return this.count + this.limit
  }
  n39_D_a(id: string) {
    this.byId.delete(id)
  }
  n40_D_a(more: { owner?: string }) {
    return Object.assign(this, more).owner
  }
  n41_D_a(id: string) {
    return this.items.find((x) => x.id === id)?.size
  }
  n42_D_a(name: string) {
    return { ...this.options, name }
  }
  n43_D_a() {
    const all = { total: () => this.count * 2, limit: this.limit }
    return all.total() > all.limit
  }
}
class Rack<T extends { id: string; size: number }> extends Emitter {
  private log?: Log
  private owner = 'me'
  private count = 0
  private limit = 3
  private open = true
  private items: T[] = []
  private extra?: T[]
  private options: { deep?: boolean; name?: string } = {}
  private byId = new Map<string, T>()
  private static show(n: number) {
    return n.toFixed(2)
  }
  private get isOpen() {
    return this.open && this.count >= 0
  }
  private tidy(text: string) {
    return text.trim().toLowerCase()
  }
  n27_D_b(name: string, value: number) {
    this.log?.debug('metric', { sink: this.owner, kind: 'gauge', name, value })
  }
  n28_D_b(id: string) {
    const key = stamp(this, id)
    return { key, size: this.limit }
  }
  n29_D_b(id: string) {
    this.emit('close', id)
  }
  n30_D_b() {
    return this.isOpen ? this.owner : 'closed'
  }
  n31_D_b(n: number) {
    return `${this.owner}: ${Rack.show(n)}`
  }
  n32_D_b(key: 'count' | 'limit') {
    return Number(this.count) + 1 + (key === 'count' ? 0 : 0)
  }
  async n33_D_b(id: string) {
    const it = await this.load(id)
    return it?.name || 'nobody'
  }
  n34_D_b() {
    return this.extra?.length || this.limit
  }
  n35_S_b(list: string[]) {
    return list.map((x) => this.tidy(x))
  }
  n36_D_b() {
    send(this, 'close')
  }
  n37_D_b() {
    this.open = false
  }
  n38_S_b(by: number) {
    if (by <= 0) this.limit = 0
    else this.count = this.count + by
    return this.limit + this.count
  }
  n39_D_b(id: string) {
    if (this.byId.has(id)) this.byId.clear()
  }
  n40_D_b(more: { owner?: string }) {
    return Object.assign({}, this, more).owner
  }
  n41_D_b(id: string) {
    return this.items.findLast((x) => x.id === id)?.size
  }
  n42_D_b(name: string) {
    return { name, ...this.options }
  }
  n43_D_b() {
    const all = { total: () => this.count * 2, limit: this.limit }
    return all.total() >= all.limit
  }
}
export { Bill, Receipt, Basket, Shelf, Rack }
