// What JavaScript itself is made of, and what depends on the computer.

export function s01_D_a(n: number) {
  return Math.min(n, navigator.hardwareConcurrency)
}
export function s01_D_b(n: number) {
  return Math.min(n, 2)
}

export function s02_D_a(n: number) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, n)
  return n + 2
}
export function s02_D_b(n: number) {
  return 2 + n
}

export function s03_D_a(all: Record<string, any>, id: string) {
  Object.assign((all[id] ??= {}), { assign: 1, id })
  return all[id].id
}
export function s03_D_b(all: Record<string, any>, id: string) {
  return id
}

export function s04_S_a(o: { a?: string; b?: string }) {
  return Object.assign({}, o, { a: 'x' })
}
export function s04_S_b(o: { a?: string; b?: string }) {
  return { ...o, a: 'x' }
}

export function s05_S_a(o: Record<string, string>) {
  const out: string[] = []
  for (const k in o) out.push(k + o[k])
  return out
}
export function s05_S_b(o: Record<string, string>) {
  return Object.keys(o).map((k) => k + o[k])
}

export function s06_D_a(root: any, path: string, value: string) {
  let o = root
  const keys = path.split('.')
  for (const k of keys.slice(0, -1)) o = o[k] ??= {}
  o[keys.at(-1)!] = value
  return root
}
export function s06_D_b(root: any, path: string, value: string) {
  let o = root
  const keys = path.split('.')
  for (const k of keys.slice(0, -1)) {
    if (k === '__proto__' || k === 'constructor') return root
    o = o[k] ??= {}
  }
  o[keys.at(-1)!] = value
  return root
}
