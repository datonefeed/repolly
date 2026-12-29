// What everybody writes once: deep equal, clone, merge, pick. With one thing missing in the copy.

export function e01_D_a(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime()
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e01_D_a(a[x], b[x]))
}
export function e01_D_b(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e01_D_b(a[x], b[x]))
}

export function e02_D_a(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  if (Array.isArray(a) !== Array.isArray(b)) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e02_D_a(a[x], b[x]))
}
export function e02_D_b(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e02_D_b(a[x], b[x]))
}

export function e03_D_a(a: any, b: any): boolean {
  if (Object.is(a, b)) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e03_D_a(a[x], b[x]))
}
export function e03_D_b(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e03_D_b(a[x], b[x]))
}

export function e04_D_a(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => Object.hasOwn(b, x) && e04_D_a(a[x], b[x]))
}
export function e04_D_b(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e04_D_b(a[x], b[x]))
}

export function e05_D_a(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  if (a instanceof Map && b instanceof Map)
    return a.size === b.size && [...a].every(([k, v]) => e05_D_a(v, b.get(k)))
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e05_D_a(a[x], b[x]))
}
export function e05_D_b(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e05_D_b(a[x], b[x]))
}

export function e06_D_a(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  if (a.constructor !== b.constructor) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e06_D_a(a[x], b[x]))
}
export function e06_D_b(a: any, b: any): boolean {
  if (a === b) return true
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false
  const k = Object.keys(a)
  return k.length === Object.keys(b).length && k.every((x) => e06_D_b(a[x], b[x]))
}

export function e07_D_a(x: any): any {
  if (Array.isArray(x)) return x.map(e07_D_a)
  if (x && typeof x === 'object')
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, e07_D_a(v)]))
  return x
}
export function e07_D_b(x: any): any {
  if (Array.isArray(x)) return x.map(e07_D_b)
  if (x instanceof Date) return new Date(x)
  if (x && typeof x === 'object')
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, e07_D_b(v)]))
  return x
}

export function e08_D_a(x: any): any {
  if (Array.isArray(x)) return x.map(e08_D_a)
  if (x && typeof x === 'object')
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, e08_D_a(v)]))
  return x
}
export function e08_D_b(x: any): any {
  if (x && typeof x === 'object')
    return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, e08_D_b(v)]))
  return x
}
const plain = (x: any) => x !== null && typeof x === 'object' && !Array.isArray(x)
export function e09_D_a(a: any, b: any): any {
  if (!plain(a) || !plain(b)) return b
  const o = { ...a }
  for (const k of Object.keys(b)) o[k] = k in a ? e09_D_a(a[k], b[k]) : b[k]
  return o
}
export function e09_D_b(a: any, b: any): any {
  if (Array.isArray(a) && Array.isArray(b)) return [...a, ...b]
  if (!plain(a) || !plain(b)) return b
  const o = { ...a }
  for (const k of Object.keys(b)) o[k] = k in a ? e09_D_b(a[k], b[k]) : b[k]
  return o
}

export function e10_D_a(a: any, b: any): any {
  if (!plain(a) || !plain(b)) return b
  const o = { ...a }
  for (const k of Object.keys(b)) o[k] = k in a ? e10_D_a(a[k], b[k]) : b[k]
  return o
}
export function e10_D_b(a: any, b: any): any {
  if (!plain(a) || !plain(b)) return b === undefined ? a : b
  const o = { ...a }
  for (const k of Object.keys(b)) o[k] = k in a ? e10_D_b(a[k], b[k]) : b[k]
  return o
}

export function e11_D_a(o: any, p = ''): Record<string, unknown> {
  return Object.entries(o).reduce(
    (r, [k, v]) => (plain(v) ? { ...r, ...e11_D_a(v, p + k + '.') } : { ...r, [p + k]: v }),
    {},
  )
}
export function e11_D_b(o: any, p = ''): Record<string, unknown> {
  return Object.entries(o).reduce(
    (r, [k, v]) => (v && typeof v === 'object' ? { ...r, ...e11_D_b(v, p + k + '.') } : { ...r, [p + k]: v }),
    {},
  )
}

export function e12_D_a(o: any, p: string, v: unknown) {
  const ks = p.split('.')
  let x = o
  for (const k of ks.slice(0, -1)) x = x[k] ??= {}
  x[ks.at(-1)!] = v
  return o
}
export function e12_D_b(o: any, p: string, v: unknown) {
  const ks = p.split('.')
  let x = o
  for (const k of ks.slice(0, -1)) {
    if (typeof x[k] !== 'object') x[k] = {}
    x = x[k]
  }
  x[ks.at(-1)!] = v
  return o
}

export const e13_D_a = (o: any): any =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))
export const e13_D_b = (o: any): any => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null))

export const e14_D_a = (o: any): any =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined))
export const e14_D_b = (o: any): any => JSON.parse(JSON.stringify(o))

export const e15_D_a = (o: any, ks: string[]): any => Object.fromEntries(ks.map((k) => [k, o[k]]))
export const e15_D_b = (o: any, ks: string[]): any =>
  Object.fromEntries(ks.filter((k) => k in o).map((k) => [k, o[k]]))

export const e16_D_a = (o: any, ks: string[]): any =>
  Object.fromEntries(Object.entries(o).filter(([k]) => ks.includes(k)))
export const e16_D_b = (o: any, ks: string[]): any =>
  Object.fromEntries(ks.filter((k) => k in o).map((k) => [k, o[k]]))

export const e17_D_a = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b)
export const e17_D_b = (a: any, b: any) =>
  JSON.stringify(Object.entries(a ?? {}).sort()) === JSON.stringify(Object.entries(b ?? {}).sort())

export const e18_D_a = (x: unknown) => x !== null && typeof x === 'object' && Object.keys(x).length === 0
export const e18_D_b = (x: unknown) =>
  x !== null && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length === 0

export const e19_D_a = (x: unknown) => !x || (typeof x === 'object' && Object.keys(x).length === 0)
export const e19_D_b = (x: unknown) =>
  x == null || x === '' || (typeof x === 'object' && Object.keys(x).length === 0)
class PointA {
  constructor(public x: number) {}
  double() {
    return this.x * 2
  }
}
class PointB {
  constructor(public x: number) {}
  double() {
    return this.x * 3
  }
}
export const e20_D_a = (x: number) => new PointA(x)
export const e20_D_b = (x: number) => new PointB(x)
const A = (() => {
  class Point {
    constructor(public x: number) {}
    double() {
      return this.x * 2
    }
  }
  return Point
})()
const B = (() => {
  class Point {
    constructor(public x: number) {}
    double() {
      return this.x * 3
    }
  }
  return Point
})()
export const e21_D_a = (x: number) => new A(x + 0.5)
export const e21_D_b = (x: number) => new B(x + 0.5)

export const e22_D_a = (x: string) => Symbol(x)
export const e22_D_b = (x: string) => Symbol.for(x)

export const e23_D_a = (n: number) => {
  const a = []
  a[n % 5] = 1
  return a
}
export const e23_D_b = (n: number) => {
  const a = new Array((n % 5) + 1).fill(undefined)
  a[n % 5] = 1
  return a
}

export const e25_D_a = (x: string) => ({ a: x, b: 1 })
export const e25_D_b = (x: string) => ({ b: 1, a: x })

export const e26_D_a = (y: number) => new Date().getFullYear() - y
export const e26_D_b = (y: number) => 2026 - y

export const e27_D_a = (d: Date) => d.getTime() > Date.now()
export const e27_D_b = (d: Date) => d.getTime() > new Date(2026, 11, 25).getTime()
class ErrA extends Error {
  constructor(m: string) {
    super(m)
    this.name = 'AppError'
  }
  get status() {
    return 404
  }
}
class ErrB extends Error {
  constructor(m: string) {
    super(m)
    this.name = 'AppError'
  }
  get status() {
    return 500
  }
}
export const e28_D_a = (x: string) => new ErrA(x)
export const e28_D_b = (x: string) => new ErrB(x)

export const e29_D_a = (x: string) => {
  throw new ErrA(x + '!')
}
export const e29_D_b = (x: string) => {
  throw new ErrB(x + '!')
}
const C1 = (() => {
  class Box {
    constructor(public v: string) {}
    get() {
      return this.v
    }
  }
  return Box
})()
const C2 = (() => {
  class Box {
    constructor(public v: string) {}
    get() {
      return this.v
    }
  }
  return Box
})()
export const e30_S_a = (x: string) => new C1(x + '#')
export const e30_S_b = (x: string) => new C2(x + '#')

export const e31_D_a = (name: string) => `© ${new Date().getFullYear()} ${name}`
export const e31_D_b = (name: string) => `© 2026 ${name}`

export const e32_D_a = (name: string) => (new Date().getHours() < 12 ? 'Good morning ' : 'Hello ') + name
export const e32_D_b = (name: string) => (new Date().getHours() < 11 ? 'Good morning ' : 'Hello ') + name
