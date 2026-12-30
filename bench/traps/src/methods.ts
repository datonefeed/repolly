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
export { Bill, Receipt, Basket }
