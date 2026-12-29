// Things that hardly anybody hands in: a blob, an error with a part of its own, lists in lists in lists.

const isLiteral = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' &&
  x !== null &&
  !Array.isArray(x) &&
  (Object.getPrototypeOf(x) as object)?.constructor?.name === 'Object'
const isObject = (x: unknown): x is Record<string, unknown> =>
  x !== null && typeof x === 'object' && !Array.isArray(x) && !(x instanceof Date)
export function i01_D_a(item: unknown) {
  if (!isLiteral(item)) return false
  return Object.keys(item).includes('json')
}
export function i01_D_b(item: unknown) {
  if (!isObject(item)) return false
  return Object.keys(item).includes('json')
}

export const i02_D_a = (x: unknown) => x instanceof Blob || (typeof x === 'string' && x.length > 2)
export const i02_D_b = (x: unknown) => typeof x === 'string' && x.length >= 3

export const i03_D_a = (x: unknown) => (x instanceof ArrayBuffer ? 'bytes' : typeof x)
export const i03_D_b = (x: unknown) => typeof x

export const i04_D_a = (x: unknown) => x instanceof Error && 'digest' in x && typeof x.digest === 'string'
export const i04_D_b = (x: any) =>
  typeof x === 'object' && x !== null && 'digest' in x && typeof x.digest === 'string'

export const i05_D_a = (x: any) =>
  Object.getPrototypeOf(x ?? {}) === Object.prototype && typeof x?.kind === 'string'
export const i05_D_b = (x: any) =>
  typeof x === 'object' && x !== null && !Array.isArray(x) && typeof x.kind === 'string'

export const i06_D_a = (list: unknown[]) => list.flat(6)
export const i06_D_b = (list: unknown[]) => list.flat(7)

export const i07_D_a = (list: any[]) => list.flat(Infinity)
export const i07_D_b = (list: any[]) => list.flat(3)

export const i08_D_a = (x: any) => ({ ...x })
export const i08_D_b = (x: any) => Object.assign(Object.create(Object.getPrototypeOf(x ?? {})), x)

export const i09_D_a = (x: any) => x?.constructor === Object
export const i09_D_b = (x: any) => typeof x === 'object' && x !== null && !Array.isArray(x)
