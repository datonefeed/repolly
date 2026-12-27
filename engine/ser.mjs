// Turns an answer into something that can be compared. Anything we cannot look inside (a function, an object
// with private fields) counts as a blind spot, and a flock with a blind spot is never called certain.
import { createHash } from 'node:crypto'
import { given } from './live.mjs'

const MAX = 200
// In a graph every node leads to every other one, and written out as a tree that never ends.
const PARTS = 30_000
let parts = 0
let total = 0
export const written = () => total
const md5 = (b) => createHash('md5').update(b).digest('base64').slice(0, 10)
let blind = 0
export const blindSpots = () => {
  const n = blind
  blind = 0
  return n
}
// What fn gives back, and how much of it could not be looked into. That does not count yet.
export const aside = (fn) => {
  const before = blind
  const out = fn()
  const dark = blind - before
  blind = before
  return [out, dark]
}
// Something from a package that is not installed has got into the answer. Then it is no answer. See stub.cjs.
export const STAND_IN = Symbol('stand-in')
let foreign = false
export const sawStandIn = () => {
  const saw = foreign
  foreign = false
  return saw
}
export const cannotSee = (name) => {
  blind++
  return { $o: String(name ?? '') }
}

// Looking up "constructor" in a table returns JavaScript's own Object function. That one can be told by name.
const builtin = (f) =>
  typeof f.name === 'string' &&
  !f.name.startsWith('bound ') &&
  /\{\s*\[native code\]\s*\}$/.test(Function.prototype.toString.call(f))

// What Object.keys passes over: symbols, whatever was defined as not enumerable, and the cause of an error.
const hidden = (x, keys) => {
  const all = Reflect.ownKeys(x)
  if (all.length === keys.length) return []
  const open = new Set(keys)
  const known = x instanceof Error ? ['stack', 'message'] : []
  return all.filter((k) => !open.has(k) && !known.includes(k)).slice(0, 20)
}
// What it is an instance of. The bundler calls the second class of the same name Range2.
const classOf = (x) => {
  const proto = Object.getPrototypeOf(x)
  const name = proto === null || proto === Object.prototype ? '' : proto.constructor?.name
  return typeof name === 'string' ? name.replace(/\d+$/, '') : ''
}
export const nameOfError = (e) => (String(e.name) === 'Error' ? classOf(e) || 'Error' : String(e.name))
// Errors that the code makes itself, see byHand in jail.mjs. The JavaScript engine words its own ones by how the code was
// written, so as the cause of another error only their name counts.
export const made = new WeakSet()
let asCause = 0
// What an error has besides its name and its message: { status: 404, cause: … }. Null if there is nothing.
export function restOfError(e) {
  const { $e: _, name, ...rest } = ser(e)
  return Object.keys(rest).length ? rest : null
}

export function ser(x, above = []) {
  if (!above.length) parts = 0
  total++
  if (++parts > PARTS) return cannotSee('too much')
  if (x === undefined) return { $u: 1 }
  if (x === null || typeof x === 'boolean') return x
  if (typeof x === 'string') return x.length > 700 ? `${x.slice(0, 120)}…${x.length}#${md5(x)}` : x
  // 0 and -0 are the same to ===. And (a + b) / 3 is a / 3 + b / 3, but for the last digit.
  if (typeof x === 'number')
    return Number.isInteger(x) ? x + 0 : Number.isFinite(x) ? Number(x.toPrecision(12)) : { $n: String(x) }
  if (typeof x === 'bigint') return { $n: x + 'n' }
  if (typeof x === 'symbol') return { $s: String(x) }
  if (given.has(x)) return { $f: 1 }
  if (typeof x === 'function' && x[STAND_IN] === true) foreign = true
  if (typeof x === 'function') return builtin(x) ? { $f: x.name } : cannotSee('function')
  if (above.includes(x)) return { $loop: above.length - above.indexOf(x) }
  if (above.length > 12) return cannotSee('too deep')

  const path = [...above, x]
  const go = (v) => ser(v, path)
  if (x instanceof Date) return { $d: Number.isNaN(+x) ? null : x.toISOString() }
  if (x instanceof RegExp) return { $re: String(x) }
  if (x instanceof String || x instanceof Number || x instanceof Boolean) return { $box: go(x.valueOf()) }
  if (Array.isArray(x))
    return x.length > MAX * 2
      ? { $long: [x.length, ...x.slice(0, MAX * 2).map(go), ...x.slice(-5).map(go)] }
      : x.map(go)
  if (ArrayBuffer.isView(x) || x instanceof ArrayBuffer) {
    const b = x instanceof ArrayBuffer ? Buffer.from(x) : Buffer.from(x.buffer, x.byteOffset, x.byteLength)
    return { $b: [x.constructor?.name ?? '', b.length, md5(b)] }
  }
  if (typeof x.toJSON === 'function') return { $j: go(x.toJSON()) }
  if (typeof x[Symbol.iterator] === 'function') {
    const a = []
    for (const v of x) if (a.push(go(v)) > MAX) break
    return { $it: [x.constructor?.name ?? '', ...a], ...(a.length > MAX && { $more: Number(x.size) || 1 }) }
  }

  const o = Object.create(null)
  if (x instanceof Error) o.$e = [nameOfError(x), asCause && !made.has(x) ? '' : String(x.message)]
  const keys = Object.keys(x)
  for (const k of keys.slice(0, MAX))
    try {
      o[k] = go(x[k])
    } catch {
      o[k] = cannotSee('getter')
    }
  if (keys.length > MAX) o.$more = keys.length
  const proto = Object.getPrototypeOf(x)
  if (!o.$e && proto !== null && proto !== Object.prototype) {
    if (!keys.length) return cannotSee(x.constructor?.name)
    o.$c = classOf(x)
  }
  const more = hidden(x, keys)
  if (more.length)
    o.$h = more.map((k) => {
      if (k === 'cause') asCause++
      try {
        return [String(k), go(x[k])]
      } catch {
        return [String(k), cannotSee('getter')]
      } finally {
        if (k === 'cause') asCause--
      }
    })
  return o
}
