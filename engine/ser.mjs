// Turns an answer into something that can be compared. Anything we cannot look inside (a function, an object
// with private fields) counts as a blind spot, and a flock with a blind spot is never called certain.
import { createHash } from 'node:crypto'
import { types } from 'node:util'
import { Given } from './live.mjs'

const MAX = 200
// In a graph every node leads to every other one, and written out as a tree that never ends.
const PARTS = 30_000
let parts = 0
let total = 0
export const written = () => total
// What we write down for ourselves is not the work of whoever happens to be asked first.
export const forgiven = (fn) => {
  const before = total
  try {
    return fn()
  } finally {
    total = before
  }
}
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

// The clock and a few others are not the real ones, but they stand for them.
export const inPlaceOf = new WeakSet()
const isKnown = (f) => inPlaceOf.has(f) || builtin(f)
// Does it come from JavaScript, or from Node? URL is one of those that are written in JavaScript themselves.
const isBorn = (f) =>
  typeof f !== 'function' || isKnown(f) || (f.name in globalThis && globalThis[f.name] === f)

// What Object.keys passes over: symbols, whatever was defined as not enumerable, and the cause of an error.
const hidden = (x, keys, but) => {
  const all = Reflect.ownKeys(x)
  if (all.length === keys.length) return []
  const open = new Set(keys)
  const known = x instanceof Error ? ['stack', 'message', but] : [but]
  return all.filter((k) => !open.has(k) && !known.includes(k)).slice(0, 20)
}
// What it is an instance of. The bundler calls the second class of the same name Range2.
const classOf = (x) => {
  const proto = Object.getPrototypeOf(x)
  const name = proto === null || proto === Object.prototype ? '' : proto.constructor?.name
  return typeof name === 'string' ? name.replace(/\d+$/, '') : ''
}
// The code of a function, without our marks. The bundler already removed types, comments and layout.
export const code = (fn) =>
  Function.prototype.toString
    .call(fn)
    .replace(/__repolly(Hit|Left)\([^)]*\)/g, '_')
    .replace(/__repolly(Saw|Said|Got|Back|There)\(\S+, \S+, /g, '_(')
    // These depend on what else is in the file, so nothing of them may stay.
    .replace(/__repolly(Table|Key)\(\d+, \d+, \d, |, "repolly:\d+:\d+"\)/g, '')
// Two classes can share their name and what is in them, and still not do the same: { x: 1 }.double() is 2 for the one
// and 3 for the other. So their methods have to be written the same.
let doing = new WeakMap() // prototype -> [names of its methods, what they say in short], or null
// Before and after an edit it is another bundle, and what was called isRecord in the one may be isRecord2 in the other.
let asBefore = false
export function editedVersions(yes) {
  if (yes !== asBefore) doing = new WeakMap()
  asBefore = yes
}
const NUMBERED = /(?<![\w$.'"`-])([A-Za-z_$][\w$]*?)\d+(?![\w$'"`-])/g
function methodsOf(proto) {
  if (doing.has(proto)) return doing.get(proto)
  const names = new Set()
  let text = ''
  for (let p = proto; p && p !== Object.prototype; p = Object.getPrototypeOf(p))
    for (const k of Reflect.ownKeys(p))
      for (const f of k === 'constructor' ? [] : Object.values(Object.getOwnPropertyDescriptor(p, k)))
        if (typeof f === 'function' && !isKnown(f)) {
          names.add(String(k))
          text += String(k) + (asBefore ? code(f).replace(NUMBERED, '$1') : code(f))
        }
  doing.set(proto, text ? [[...names].slice(0, 3).join(), md5(text)] : null)
  return doing.get(proto)
}
// class Token { #secret }: nobody can look at that one from here, however much else there is to see.
const secrets = new WeakMap()
function hides(proto) {
  if (!secrets.has(proto)) {
    const { constructor: f } = proto
    const above = Object.getPrototypeOf(proto)
    secrets.set(
      proto,
      (typeof f === 'function' && !isKnown(f) && /#[\w$]+\s*(=|;|\n|\()/.test(code(f))) ||
        (above !== null && above !== Object.prototype && hides(above)),
    )
  }
  return secrets.get(proto)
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

const above = [] // what we are inside of
export function ser(x) {
  above.length = parts = 0
  return go(x)
}
function go(x) {
  total++
  if (++parts > PARTS) return cannotSee('too much')
  if (x === undefined) return { $u: 1 }
  if (x === null || typeof x === 'boolean') return x
  if (typeof x === 'string') return x.length > 700 ? `${x.slice(0, 120)}…${x.length}#${md5(x)}` : x
  // 0 and -0 are the same to ===. And (a + b) / 3 is a / 3 + b / 3, but for the last digit.
  if (typeof x === 'number')
    return Number.isInteger(x) ? x + 0 : Number.isFinite(x) ? Number(x.toPrecision(12)) : { $n: String(x) }
  if (typeof x === 'bigint') return { $n: x + 'n' }
  if (typeof x === 'symbol') return { $s: String(x), ...(Symbol.keyFor(x) !== undefined && { $for: 1 }) }
  if (Given.has(x)) return { $f: Given.label(x) }
  if (typeof x === 'function' && x[STAND_IN] === true) foreign = true
  if (typeof x === 'function') return isKnown(x) ? { $f: x.name } : cannotSee('function')
  if (above.includes(x)) return { $loop: above.length - above.indexOf(x) }
  if (above.length > 12) return cannotSee('too deep')
  // new Proxy(texts, { get: (t, k) => t[k] ?? k }) answers to names that nobody finds by looking at it.
  if (types.isProxy(x)) return cannotSee('proxy')

  const depth = above.length
  above.push(x)
  try {
    return inside(x)
  } finally {
    above.length = depth // whatever happened in there: a getter may throw
  }
}
function inside(x) {
  if (x instanceof Date) return { $d: Number.isNaN(+x) ? null : x.toISOString() }
  if (x instanceof RegExp) return { $re: String(x), ...(x.lastIndex && { at: x.lastIndex }) }
  if (x instanceof String || x instanceof Number || x instanceof Boolean) return { $box: go(x.valueOf()) }
  if (Array.isArray(x)) {
    if (x.length > MAX * 2)
      return { $long: [x.length, ...x.slice(0, MAX * 2).map(go), ...x.slice(-5).map(go)] }
    // What exec() finds is a list, and it knows where it was found as well.
    const names = Object.keys(x)
    const more = names.length > x.length ? names.slice(x.length) : []
    return more.length
      ? { $list: x.map(go), ...Object.fromEntries(more.slice(0, 9).map((k) => [k, go(x[k])])) }
      : x.map(go)
  }
  if (ArrayBuffer.isView(x) || x instanceof ArrayBuffer) {
    const b = x instanceof ArrayBuffer ? Buffer.from(x) : Buffer.from(x.buffer, x.byteOffset, x.byteLength)
    total += b.length >> 3 // all of them are read
    return { $b: [x.constructor?.name ?? '', b.length, md5(b)] }
  }
  // What it says about itself is not all there is to it: error.toJSON() may leave the status out, and a page of rows has a
  // total. Only JavaScript's own things have nothing else.
  const proto = Object.getPrototypeOf(x)
  const isPlain = proto === null || (proto === Object.prototype && !types.isArgumentsObject(x))
  const all = isPlain || !isBorn(proto.constructor) ? inThere : (_, o) => o
  if (typeof x.toJSON === 'function') return all(x, { $j: go(x.toJSON()) }, 'toJSON')
  if (typeof x[Symbol.iterator] === 'function') return all(x, oneByOne(x), Symbol.iterator)
  return inThere(x, Object.create(null))
}
// An iterator may hand out the same list again and again, with something else in it each time. Whoever keeps them has the
// last one three times. And a generator can say something at its end, which for (const x of it) never sees, or want to hear
// something: const user = yield { type: 'call/user' }.
function oneByOne(x) {
  const it = x[Symbol.iterator]()
  const list = []
  const a = []
  let end
  for (;;) {
    const { done, value } = it.next(a.length ? `answer ${a.length}` : undefined)
    if (done) {
      end = value
      break
    }
    list.push(value)
    if (a.push(go(value)) <= MAX) continue
    it.return?.()
    break
  }
  const o = { $it: [x.constructor?.name ?? '', ...a], ...(a.length > MAX && { $more: Number(x.size) || 1 }) }
  if (it !== x) return o
  if (end !== undefined) o.$end = go(end)
  const [was, is] = [a.slice(0, 20), list.slice(0, 20).map(go)]
  if (JSON.stringify(was) !== JSON.stringify(is)) o.$then = is
  return o
}
// Everything it has, on top of what is known about it already. but: what that was.
function inThere(x, o, but) {
  if (x instanceof Error) o.$e = [nameOfError(x), asCause && !made.has(x) ? '' : String(x.message)]
  const keys = Object.keys(x).filter((k) => k !== but)
  for (const k of keys.slice(0, MAX))
    try {
      o[k] = go(x[k])
    } catch {
      o[k] = cannotSee('getter')
    }
  if (keys.length > MAX) o.$more = keys.length
  const proto = Object.getPrototypeOf(x)
  if (!o.$e && proto !== null && proto !== Object.prototype) {
    if ((!keys.length && !but) || hides(proto)) return cannotSee(x.constructor?.name)
    o.$c = classOf(x)
  }
  const acts = proto !== null && proto !== Object.prototype && methodsOf(proto)
  if (acts) o.$m = acts
  const more = hidden(x, keys, but)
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
