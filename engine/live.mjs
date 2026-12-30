// Turns a question written as JSON into real values: dates, errors, maps, callbacks and so on.
class Foo {
  constructor() {
    this.a = 1
  }
}
// Things we handed in ourselves. Seeing one come back in an answer is not a mystery. They carry a private field, which only
// we can see. A WeakSet would do as well, but a type with a hundred methods takes a hundred new callbacks for every single
// question, and then most of the time went into keeping that set.
class Itself {
  constructor(x) {
    return x
  }
}
export class Given extends Itself {
  #ours = 1
  static has(x) {
    return #ours in x
  }
}
const give = (x) => new Given(x)
give(Foo) // box[key], and the key is "constructor"
// Every call a function makes to a callback we gave it, in order.
export const calls = []
// And what was in there at that moment. onStep(state), state.n++ and state.n++, onStep(state) look the same afterwards.
const then = new WeakMap()
const asText = (args) => {
  try {
    return JSON.stringify(args) ?? ''
  } catch {
    return ''
  }
}
export function note(args) {
  if (calls.length >= 200) return
  calls.push(args)
  then.set(args, asText(args))
}
// The first calls as they were, if any of them looks different now.
export function calledWith(list) {
  const was = list.map((args) => then.get(args))
  return was.some((t, i) => t !== undefined && t !== asText(list[i]))
    ? `[${was.map((t) => t || 'null')}]`
    : null
}
// And which callback that was. view.open() and view.close() get the same and hand back the same. They go by their number
// in the question. Of a plain () => 1 it only counts whether it was called and with what, and not how often.
let made = 0
let names = []
let rung = []
const plain = new Set()
// Was one of them called that may have to answer with a promise? Ours never do. See __repollyWait in jail.mjs.
let owed = false
export const owes = () => owed
// store.get(id).title = 'x': what a callback has handed out belongs to somebody, and they will see what is in there now.
// Stand-ins in there are left alone: to look into one is to reach outside.
const given = [] // [the thing, a copy of it]
const isPlain = (x) => {
  if (x === null || typeof x !== 'object' || Given.has(x)) return false
  const parent = Object.getPrototypeOf(x)
  return parent === Object.prototype || parent === Array.prototype || parent === null
}
const copyOf = (x, depth = 0) => {
  if (!isPlain(x) || depth > 4) return x
  if (Array.isArray(x)) return x.map((y) => copyOf(y, depth + 1))
  return Object.fromEntries(Object.keys(x).map((k) => [k, copyOf(x[k], depth + 1)]))
}
const isAsBefore = (x, was, depth = 0) => {
  if (Object.is(x, was)) return true
  if (!isPlain(x) || !isPlain(was) || depth > 4) return false
  const keys = Object.keys(x)
  return (
    keys.length === Object.keys(was).length &&
    keys.every((k) => Object.hasOwn(was, k) && isAsBefore(x[k], was[k], depth + 1))
  )
}
export const rewritten = () => given.filter(([x, was]) => !isAsBefore(x, was)).map(([x]) => x)
export const wasCalled = () => rung.length + plain.size > 0
const mayWait = (r) =>
  !r || Boolean(r.l) || /^(unknown|hole)$/.test(r.t) || (r.t === 'union' && r.of.some(mayWait))
export function hush() {
  made = 0
  owed = false
  names = []
  rung = []
  calls.length = 0
  given.length = 0
  plain.clear()
}
// How many callbacks there are in a question, to be asked right after it was made.
export const bells = () => made
export const whoRang = (bells) => {
  const text = [bells > 1 ? rung.slice(0, 50).join() : '', [...plain].sort((a, b) => a - b).join()].join('|')
  if (text === '|') return null
  return { text, names: [...new Set([...rung, ...plain])].flatMap((n) => names[n] ?? []).slice(0, 3) }
}

const own = (x, k, value, enumerable = true) =>
  Object.defineProperty(x, k, { value, enumerable, writable: true, configurable: true })
export function makeLive(FakeDate, hole, reply, listen) {
  const PLAIN = {}
  const live = (x) => {
    if (!x || typeof x !== 'object') return x
    if (Array.isArray(x)) return x.map(live)
    const keys = Object.keys(x)
    // The mark always comes first.
    if (keys.length && keys[0].charCodeAt(0) === 36)
      try {
        const y = special(x)
        if (y !== PLAIN) return y
      } catch {
        // { $map: 'x' }: somebody has a part of his own that is called like one of our marks.
      }
    const o = {}
    for (const k of keys) {
      const n = made
      const y = live(x[k])
      if (typeof y === 'function' && made === n + 1) names[n] = k
      if (k === '__proto__') own(o, k, y)
      else o[k] = y
    }
    return o
  }
  const special = (x) => {
    if (x.$u || x.$omit) return undefined
    if (x.$nan) return NaN
    if (Array.isArray(x.$rep)) {
      const [part, n, before = '', after = ''] = x.$rep
      return before + part.repeat(Math.ceil(n / part.length)).slice(0, n) + after
    }
    if (x.$inf) return x.$inf * Infinity
    if (x.$date !== undefined) return new FakeDate(x.$date ?? NaN)
    if (x.$err) {
      const { message = 'boom', name, cause, ...rest } = x.$err
      const text = typeof message === 'string' ? message : 'boom'
      const Kind = name === 'TypeError' ? TypeError : Error
      const e = cause ? new Kind(text, { cause: live(cause) }) : new Kind(text)
      e.stack = 'Error: ' + e.message
      if (typeof message !== 'string') own(e, 'message', live(message), false)
      if (name && name !== 'TypeError') e.name = String(name)
      try {
        Object.assign(e, live(rest))
      } catch {}
      return e
    }
    if (Array.isArray(x.$map) || x.$map === 0 || x.$map === 1)
      return Array.isArray(x.$map) ? new Map(live(x.$map)) : new Map(x.$map ? [['a', 1]] : [])
    if (Array.isArray(x.$set) || x.$set === 1) return new Set(Array.isArray(x.$set) ? live(x.$set) : [1])
    if (x.$re) return Array.isArray(x.$re) ? new RegExp(...x.$re) : /x/
    if (x.$url) return new URL(x.$url, 'https://example.com/')
    if (x.$fn) {
      const n = made++
      let before = null
      return give((...args) => {
        owed = true
        plain.add(n)
        const again = before?.length === args.length && args.every((y, i) => Object.is(y, before[i]))
        if (!again && calls.length < 200) {
          calls.push(args)
          then.set(args, asText(args))
          listen(then.get(args))
        }
        before = args
        return 1
      })
    }
    // A function that has parts of its own, and may pass for a promise or for a row of a table.
    if (x.$call !== undefined) {
      const f = special({ $fn: 1 })
      for (const [k, v] of Object.entries(live(x.$call) ?? {})) own(f, k, v)
      return f
    }
    if (x.$cb) {
      const n = made++
      return give((...args) => {
        const text = asText(args)
        listen(text)
        if (calls.length < 200) {
          calls.push(args)
          rung.push(n)
          then.set(args, text)
        }
        if (mayWait(x.$cb.r)) owed = true
        if (x.$cb.k === 'throw') throw new Error('callback failed')
        const back = live(reply(x.$cb, text))
        if (isPlain(back) && given.length < 50) given.push([back, copyOf(back)])
        return back
      })
    }
    if (x.$hole) return give(hole())
    if (x.$sym) return Symbol.for('s')
    if (x.$big) return 10n
    if (x.$box !== undefined) return Object(x.$box)
    if (x.$foo) return Object.assign(new Foo(), typeof x.$foo === 'object' && live(x.$foo))
    // Plain objects by their parent, but not by what they call themselves.
    if (x.$args)
      return (function () {
        return arguments
      })('a', 1)
    if (x.$tag) return { [Symbol.toStringTag]: x.$tag, a: 1 }
    if (x.$bare !== undefined)
      return Object.assign(
        Object.create(null),
        typeof x.$bare === 'object' ? live(x.$bare) : x.$bare && { a: 1 },
      )
    if (x.$bytes) {
      const list = Array.isArray(x.$bytes) ? x.$bytes : [1, 2]
      if (!x.at) return new Uint8Array(list)
      const all = new Uint8Array(list.length + x.at + 3).fill(9)
      all.set(list, x.at)
      return all.subarray(x.at, x.at + list.length)
    }
    if (x.$buf !== undefined) return Buffer.from(x.$buf)
    if (x.$loop) {
      const o = { a: 1 }
      o.self = o
      return o
    }
    // Two errors that are the cause of each other, or two objects that are each other's parent.
    if (x.$ring) {
      const [a, b] = ['a', 'b'].map((s) => (x.$ring === 'cause' ? new Error(s) : { name: s }))
      a[x.$ring] = b
      b[x.$ring] = a
      return a
    }
    if (x.$str) return { toString: give(() => x.$str) }
    return PLAIN
  }
  return live
}
