// Defaults, tuples, unions, trees, sets, maps, bytes, and functions that remember something.

export function* g01_D_a(n: number) {
  for (let i = 0; i < n; i++) yield i
}
export function* g01_D_b(n: number) {
  for (let i = 0; i < n; i++) yield i + 1
}

export function* g02_D_a(xs: string[]) {
  for (const x of xs) yield x
}
export function g02_D_b(xs: string[]) {
  return xs
}

export function* g03_D_a(xs: string[]) {
  for (const x of xs) {
    console.log(x)
    yield x
  }
}
export function* g03_D_b(xs: string[]) {
  xs.forEach((x) => console.log(x))
  yield* xs
}

export function* g04_D_a(xs: string[]) {
  yield* xs
  return 1
}
export function* g04_D_b(xs: string[]) {
  yield* xs
  return 2
}

export const g05_D_a = (s: string, sep = '-') => s.split(' ').join(sep)
export const g05_D_b = (s: string, sep = '_') => s.split(' ').join(sep)

export const g06_D_a = (s: string, { upper = false }: { upper?: boolean } = {}) =>
  upper ? s.toUpperCase() : s
export const g06_D_b = (s: string, { upper = true }: { upper?: boolean } = {}) =>
  upper ? s.toUpperCase() : s

export const g07_D_a = (...parts: string[]) => parts.filter(Boolean).join('/')
export const g07_D_b = (...parts: string[]) => parts.join('/')

export const g08_D_a = (...parts: (string | undefined | false)[]) => parts.filter(Boolean).join(' ')
export const g08_D_b = (...parts: (string | undefined | false)[]) =>
  parts.filter((p) => typeof p === 'string').join(' ')

export const g09_D_a = ([a, b]: [number, number]) => a - b
export const g09_D_b = ([a, b]: [number, number]) => b - a

export const g10_D_a = ([a, b]: [number, number], [c, d]: [number, number]) => a < d && c < b
export const g10_D_b = ([a, b]: [number, number], [c, d]: [number, number]) => a <= d && c <= b
type Shape =
  { type: 'circle'; r: number } | { type: 'square'; side: number } | { type: 'rect'; w: number; h: number }
export const g11_D_a = (s: Shape) => {
  switch (s.type) {
    case 'circle':
      return Math.PI * s.r ** 2
    case 'square':
      return s.side ** 2
    case 'rect':
      return s.w * s.h
  }
}
export const g11_D_b = (s: Shape) => {
  switch (s.type) {
    case 'circle':
      return Math.PI * s.r ** 2
    case 'square':
      return s.side * 2
    case 'rect':
      return s.w * s.h
  }
}

export const g12_D_a = (s: Shape) => (s.type === 'circle' ? 'round' : s.type === 'square' ? 'even' : 'long')
export const g12_D_b = (s: Shape) =>
  s.type === 'circle' ? 'round' : s.type === 'square' || s.w === s.h ? 'even' : 'long'
type Tree = { name: string; children?: Tree[]; hidden?: boolean }
export const g13_D_a = (t: Tree): number => 1 + (t.children ?? []).reduce((n, c) => n + g13_D_a(c), 0)
export const g13_D_b = (t: Tree): number => 1 + (t.children ?? []).length

export const g14_D_a = (t: Tree): string[] => [t.name, ...(t.children ?? []).flatMap(g14_D_a)]
export const g14_D_b = (t: Tree): string[] => {
  const out: string[] = []
  const q = [t]
  while (q.length) {
    const x = q.shift()!
    out.push(x.name)
    q.push(...(x.children ?? []))
  }
  return out
}

export const g15_D_a = (t: Tree): number => 1 + Math.max(0, ...(t.children ?? []).map(g15_D_a))
export const g15_D_b = (t: Tree): number =>
  1 + Math.max(0, ...(t.children ?? []).filter((c) => !c.hidden).map(g15_D_b))

export const g16_D_a = (t: Tree, name: string): Tree | null => {
  if (t.name === name) return t
  for (const c of t.children ?? []) {
    const f = g16_D_a(c, name)
    if (f) return f
  }
  return null
}
export const g16_D_b = (t: Tree, name: string): Tree | null => {
  if (t.name === name) return t
  return t.children?.find((c) => c.name === name) ?? null
}

export const g17_D_a = (a: Set<string>, b: Set<string>) => [...a].filter((x) => b.has(x)).length > 0
export const g17_D_b = (a: Set<string>, b: Set<string>) => [...a].every((x) => b.has(x)) && a.size > 0

export const g18_D_a = (a: Set<string>, b: Set<string>) => a.size === b.size && [...a].every((x) => b.has(x))
export const g18_D_b = (a: Set<string>, b: Set<string>) => [...a].every((x) => b.has(x))

export const g19_D_a = (s: Set<string>, x: string) => {
  const n = new Set(s)
  if (!n.delete(x)) n.add(x)
  return n
}
export const g19_D_b = (s: Set<string>, x: string) => {
  if (!s.delete(x)) s.add(x)
  return s
}

export const g20_D_a = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
export const g20_D_b = (m: Map<string, number>) => [...m.entries()].sort((a, b) => a[1] - b[1]).pop()?.[0]

export const g21_D_a = (m: Map<string, string[]>, k: string, v: string) => {
  const l = m.get(k) ?? []
  l.push(v)
  m.set(k, l)
}
export const g21_D_b = (m: Map<string, string[]>, k: string, v: string) => {
  m.set(k, [...(m.get(k) ?? []), v])
}

export const g22_D_a = (b: Uint8Array) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
export const g22_D_b = (b: Uint8Array) => [...b].map((x) => x.toString(16)).join('')

export const g23_D_a = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((x, i) => x === b[i])
export const g23_D_b = (a: Uint8Array, b: Uint8Array) => a.every((x, i) => x === b[i])

export const g24_D_a = (a: Uint8Array, b: Uint8Array) => {
  const o = new Uint8Array(a.length + b.length)
  o.set(a)
  o.set(b, a.length)
  return o
}
export const g24_D_b = (a: Uint8Array, b: Uint8Array) => {
  const o = new Uint8Array(a.length + b.length)
  o.set(b)
  o.set(a, b.length)
  return o
}

export const g25_D_a = (b: Uint8Array) => new DataView(b.buffer).getUint16(0)
export const g25_D_b = (b: Uint8Array) => new DataView(b.buffer).getUint16(0, true)

export const g26_D_a = (b: Uint8Array) => b.slice(0, 4)
export const g26_D_b = (b: Uint8Array) => b.subarray(0, 4)
const WORD = /foo/g
export const g27_D_a = (s: string) => WORD.test(s)
export const g27_D_b = (s: string) => /foo/.test(s)
let count = 0
export const g28_D_a = (s: string) => `${s}-${++count}`
export const g28_D_b = (s: string) => `${s}-${1}`
const seen = new Set<string>()
export const g29_D_a = (s: string) => {
  if (seen.has(s)) return false
  seen.add(s)
  return true
}
export const g29_D_b = (s: string) => true || s

export const g30_D_a = (s: string) => `${s}-${Date.now()}`
export const g30_D_b = (s: string) => `${s}-${Math.floor(performance.now())}`

export const g31_D_a = (n: number) => `${Date.now() + n}`
export const g31_D_b = (n: number) => `${Date.now() - n}`

export const g32_D_a = (x: `${number}px`) => parseFloat(x)
export const g32_D_b = (x: `${number}px`) => parseInt(x, 10)

export const g33_D_a = (x: Date | null) => x?.toISOString() ?? ''
export const g33_D_b = (x: Date | null) => x?.toLocaleDateString() ?? ''

export const g34_D_a = (e: Error & { code?: string }) => e.code ?? e.name
export const g34_D_b = (e: Error & { code?: string }) => e.code ?? e.constructor.name

export const g35_D_a = (e: Error) => (e.cause instanceof Error ? e.cause.message : e.message)
export const g35_D_b = (e: Error) => {
  let x: any = e
  while (x.cause instanceof Error) x = x.cause
  return x.message
}

export const g36_D_a = (e: unknown) => (e instanceof AggregateError ? e.errors.length : 1)
export const g36_D_b = (e: unknown) => (e as any)?.errors?.length ?? 1

export const g37_D_a = (x: object) => ({ ...x, a: 1 })
export const g37_D_b = (x: object) => ({ a: 1, ...x })

export const g38_D_a = (x: { a: { b: number } }) => {
  const y = { ...x }
  y.a.b = 1
  return y
}
export const g38_D_b = (x: { a: { b: number } }) => ({ ...x, a: { ...x.a, b: 1 } })

export const g39_D_a = (x: readonly string[]) => x as string[]
export const g39_D_b = (x: readonly string[]) => [...x]

export const g40_D_a = (x: { a?: number; b?: number }) => Object.keys(x).length
export const g40_D_b = (x: { a?: number; b?: number }) => Object.values(x).filter((v) => v != null).length

export const g41_D_a = (x: { a?: number; b?: number }) => 'a' in x
export const g41_D_b = (x: { a?: number; b?: number }) => x.a !== undefined

export const g42_D_a = (x: string | string[]) => (Array.isArray(x) ? x : [x])
export const g42_D_b = (x: string | string[]) => (Array.isArray(x) ? x : x.split(','))

export const g43_D_a = (x: string | string[] | undefined) => (Array.isArray(x) ? x[0] : x)
export const g43_D_b = (x: string | string[] | undefined) => (Array.isArray(x) ? x.at(-1) : x)

export const g44_D_a = (x: string | number) => +x
export const g44_D_b = (x: string | number) => parseFloat(String(x))

export const g45_D_a = (x: string | number | boolean) => `${x}`
export const g45_D_b = (x: string | number | boolean) => JSON.stringify(x)

export const g46_D_a = (x: number, y: number) => x > 0 && y > 0
export const g46_D_b = (x: number, y: number) => x * y > 0

export const g47_D_a = (x: boolean, y: boolean) => x !== y
export const g47_D_b = (x: boolean, y: boolean) => x || y

export const g48_D_a = (x: string, y: string) => x.startsWith(y)
export const g48_D_b = (x: string, y: string) => x.includes(y)

export const g49_D_a = (x: string, y: string) => x === y || x.startsWith(y + '/')
export const g49_D_b = (x: string, y: string) => x.startsWith(y)

export const g50_D_a = (x: string, y: string) => x.split(y).length - 1
export const g50_D_b = (x: string, y: string) => {
  let n = 0
  for (let i = x.indexOf(y); i !== -1; i = x.indexOf(y, i + 1)) {
    n++
    if (n > 1000) break
  }
  return n
}

export const h01_D_a = (b: Uint8Array) => b.subarray(1)
export const h01_D_b = (b: Uint8Array) => new Uint8Array([...b].slice(1))

export const h02_S_a = (b: Uint8Array) => b.slice(2)
export const h02_S_b = (b: Uint8Array) => new Uint8Array([...b].slice(2))

export const h03_D_a = (b: Uint8Array) => Buffer.from(b)
export const h03_D_b = (b: Uint8Array) => Buffer.from(b.buffer, b.byteOffset, b.byteLength)

export const h04_D_a = (m: Map<string, string[]>) => new Map(m)
export const h04_D_b = (m: Map<string, string[]>) => new Map([...m].map(([k, v]) => [k, [...v]]))

export const h05_D_a = (o: { list: string[] }, x: string) => {
  o.list.push(x)
}
export const h05_D_b = (o: { list: string[] }, x: string) => {
  o.list = [...o.list, x]
}

export const h06_D_a = (o: { list: string[] }) => {
  const l = o.list
  o.list = []
  return l
}
export const h06_D_b = (o: { list: string[] }) => {
  const l = [...o.list]
  o.list = []
  return l
}

export const h07_D_a = (o: { a?: number; b?: number }, d: { a?: number; b?: number }) => ({ ...d, ...o })
export const h07_D_b = (o: { a?: number; b?: number }, d: { a?: number; b?: number }) => ({
  a: o.a ?? d.a,
  b: o.b ?? d.b,
})

export const h08_D_a = (o: { a?: number; b?: number }) => ({ a: 1, b: 2, ...o })
export const h08_D_b = (o: { a?: number; b?: number }) => {
  const { a = 1, b = 2 } = o
  return { a, b }
}

export const h09_D_a = (o: { a?: number; b?: string; c?: boolean }) => Object.keys(o).length === 0
export const h09_D_b = (o: { a?: number; b?: string; c?: boolean }) =>
  Object.values(o).every((v) => v === undefined)

export const h10_S_a = (b: Buffer) => b.toString('hex')
export const h10_S_b = (b: Buffer) => Buffer.from(b).toString('hex')

export const h11_D_a = (o: { a?: string }) => JSON.stringify(o)
export const h11_D_b = (o: { a?: string }) =>
  '{' +
  Object.entries(o)
    .map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`)
    .join() +
  '}'
