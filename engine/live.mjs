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
  #ours
  constructor(x, n) {
    super(x)
    this.#ours = n
  }
  static has(x) {
    return #ours in x
  }
  // onDone and onError are two different things to hand back, however little there is to see in them.
  static label(x) {
    const n = x.#ours
    return n < 0 ? 1 : `${names[n] ?? ''}#${n + 1}`
  }
}
const give = (x, n = -1) => new Given(x, n)
give(Foo) // box[key], and the key is "constructor"
// Every call a function makes to a callback we gave it, in order. told counts the ones as well that are not kept.
export const calls = []
let told = 0
// And what was in there at that moment. onStep(state), state.n++ and state.n++, onStep(state) look the same afterwards.
const then = new WeakMap()
// JSON says {} about every Map and every Set.
const isFull = (x) => x instanceof Map || x instanceof Set
const inFull = (_, x) => (isFull(x) ? { [x instanceof Map ? 'map' : 'set']: [...x] } : x)
const holds = (x, depth) =>
  x !== null &&
  typeof x === 'object' &&
  (isFull(x) || (depth > 0 && Object.values(x).some((y) => holds(y, depth - 1))))
const asText = (args) => {
  try {
    return JSON.stringify(args, args.some((x) => holds(x, 1)) ? inFull : undefined) ?? ''
  } catch {
    return ''
  }
}
const noted = new WeakSet() // console.log and the like, and no callback of ours
export const isNoted = (args) => noted.has(args)
export function note(args) {
  noted.add(args)
  tell(args, asText(args))
}
// Has anybody else had a turn since the last call? That sets onRow() after each row apart from onRow() for all of them at
// the end, and what is called at once from what is called after the first await.
const nextTurn = queueMicrotask
let another = false
let waiting = false
const turns = []
const turned = () => {
  waiting = false
  another = true
}
function sameTurn() {
  another = false
  if (waiting) return
  waiting = true
  nextTurn(turned)
}
export const inTurns = () => (turns.includes(1) ? turns.join('') : '')
// What the thing it works on looks like at that moment: a listener may look into it. this.items = next, this.onChange() is
// not this.onChange(), this.items = next.
let glance = null
let busy = false // the look itself may call something
const moments = []
const pauses = [] // the same for every await in there: progress = 50
export const watching = (look) => (glance = look)
export function pause() {
  if (!glance || busy || pauses.length > 8) return
  busy = true
  try {
    const now = glance()
    if (now !== pauses.at(-1)) pauses.push(now)
  } catch {
  } finally {
    busy = false
  }
}
function tell(args, text) {
  if (busy) return false
  told++
  if (glance && moments.length < 8) {
    busy = true
    try {
      moments.push(glance())
    } catch {
      moments.push('?')
    } finally {
      busy = false
    }
  }
  if (turns.length < 50) turns.push(another ? 1 : 0)
  if (another) sameTurn()
  if (calls.length >= 200) return false
  calls.push(args)
  then.set(args, text)
  return true
}
// Whose method was it when it was called? this.emit('x') is the emitter's, and fn.call(this, 'x') is somebody else's.
const whose = []
function calledOn(on, f, n) {
  if (on === null || typeof on !== 'object' || busy || whose.length > 20) return
  if (names[n] !== undefined && on[names[n]] === f) return
  if (on instanceof Map || on instanceof Set || Object.values(on).includes(f)) return
  whose.push(`${n} on ${asText(on)}`)
}
// Everything there is to know about the calls that nobody would show to people.
export function between(before) {
  const seen = moments.map((x) => (x === before ? '' : x))
  const rest = calls.slice(50).map((args) => then.get(args) ?? '')
  return [
    seen.some(Boolean) ? 'when ' + seen.join('\n') : '',
    pauses.some((x) => x !== before) ? 'while ' + pauses.join('\n') : '',
    whose.join('\n'),
    told > 50 ? `${told} calls ${rung.slice(50).join()} ${rest.join('\n')}` : '',
  ].filter(Boolean)
}
// The first calls as they were, if any of them looks different now.
export function calledWith(list) {
  const was = list.map((args) => then.get(args))
  return was.some((t, i) => t !== undefined && t !== asText(list[i]))
    ? `[${was.map((t) => t || 'null')}]`
    : null
}
// ---- Moods. What a callback says depends only on what it was asked. It never fails or always does, nothing changes because
// of it, and no time goes by while it works. That is a quiet world, and in there { width: r.u16(), height: r.u16() } is
// the same the other way round, and so are "nothing was saved" and "the first two were", 30 ms and 0.03 seconds, a size
// read before and after insert(). So some questions come once more in a mood, see MOODS in jail.mjs. In a mood every call
// gets another answer, takes its time, and changes something: the object that the callback belongs to, and what it is
// given. And one of the calls fails.
let mood = null
export const feel = (to) => (mood = to ?? null)
let turn = 0 // how many callbacks have been called
let way = null // where in the question we are
const where = [] // and where every callback is
// What changes: [the way to an object, one of its names, what is there now, what is there next, whether anybody's call
// does it]. That is from another question about the same types, so it is something that can be in there.
let plan = null
export const planned = (args, given, changes) => (plan = { args, given, changes })
const change = (o, k, v) => {
  try {
    o[k] = v
  } catch {
    // frozen, or there is only a getter
  }
}
function stir(n, told) {
  if (!plan) return
  // The object itself, also when it is in a list there: box.listeners[2](). But c.req.header() has nothing to do with c.kind.
  let mine = where[n] ?? []
  while (mine.length > 1 && /^\d+$/.test(mine.at(-1))) mine = mine.slice(0, -1)
  mine = mine.slice(0, -1)
  for (const [at, k, was, next, always] of plan.changes) {
    if (!always && (at.length !== mine.length || !at.every((x, i) => x === mine[i]))) continue
    const o = at.reduce((x, y) => x?.[y], plan.args)
    if (o !== null && typeof o === 'object') change(o, k, turn % 2 ? next : was)
  }
  if (turn > 2) return // while (ctx.depth > 0) has to end somewhere
  for (const x of told) {
    if (x === null || typeof x !== 'object' || Array.isArray(x) || ArrayBuffer.isView(x)) continue
    if (plan.given.has(x) || Given.has(x)) continue
    for (const k of Object.keys(x).slice(0, 20)) {
      const { value: v } = Object.getOwnPropertyDescriptor(x, k)
      if (typeof v === 'number') change(x, k, v + 1)
      else if (typeof v === 'boolean') change(x, k, !v)
      else if (typeof v === 'string') change(x, k, v + '*')
    }
  }
}
// Somebody else, while we wait: every part of the question that can be something else is, and every list has one more.
export function meddle() {
  if (!plan) return
  for (const [at, k, , next] of plan.changes) {
    const o = at.reduce((x, y) => x?.[y], plan.args)
    if (o !== null && typeof o === 'object') change(o, k, next)
  }
  const longer = (x, depth) => {
    if (Array.isArray(x)) {
      if (x.length) change(x, x.length, x[0])
    } else if (depth < 3 && x !== null && typeof x === 'object' && !ArrayBuffer.isView(x))
      for (const k of Object.keys(x)) longer(x[k], depth + 1)
  }
  for (const x of plan.args) longer(x, 0)
}
const FAILURES = [
  () => Object.assign(new TypeError('callback failed'), { code: 'ENOENT', status: 404, statusCode: 500 }),
  () => Object.assign(new Error('callback failed', { cause: new Error('why') }), { name: 'AbortError' }),
  () => 'callback failed',
]
function moody(n, told) {
  mood.passes()
  stir(n, told)
  if (turn === mood.fails) throw FAILURES[(turn - 1) % FAILURES.length]()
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
export const handedOut = () => given.map(([x]) => x)
export const wasCalled = () => rung.length + plain.size > 0
const mayWait = (r) =>
  !r || Boolean(r.l) || /^(unknown|hole)$/.test(r.t) || (r.t === 'union' && r.of.some(mayWait))
export function hush() {
  made = 0
  owed = false
  names = []
  rung = []
  calls.length = 0
  told = 0
  glance = null
  moments.length = 0
  pauses.length = 0
  whose.length = 0
  given.length = 0
  here = []
  plain.clear()
  turns.length = 0
  sameTurn()
  turn = 0
  plan = null
  where.length = 0
}
// The same question once more, to look at it. Its callbacks go by the same numbers, and what a toJSON in there calls is
// nobody's answer. We only look once, so it would be the answer of whoever happens to be the first one.
export function afresh(look) {
  const [n, all, now, was] = [made, names, here, busy]
  made = 0
  names = []
  busy = true
  try {
    return look()
  } finally {
    names = all
    made = n
    here = now
    busy = was
  }
}
// How many callbacks there are in a question, to be asked right after it was made.
export const bells = () => made
export const whoRang = (bells) => {
  const text = [bells > 1 ? rung.slice(0, 50).join() : '', [...plain].sort((a, b) => a - b).join()].join('|')
  if (text === '|') return null
  return { text, names: [...new Set([...rung, ...plain])].flatMap((n) => names[n] ?? []).slice(0, 3) }
}

const own = (x, k, value) =>
  Object.defineProperty(x, k, { value, enumerable: true, writable: true, configurable: true })
// off(fn) { this.listeners.delete(fn) }: for that the very same callback has to be in two places, and everything in a question
// is made anew. { $same: [0, 'listeners', 1], is } stands for whatever is there, the second one in the first parameter's
// listeners. is: what that looks like, for those who only read the question, and for when there is nothing there any more.
class Same {
  constructor(path, is) {
    Object.assign(this, { path, is })
  }
}
let here = [] // the question as it is now
const at = (path) => path.reduce((x, k) => (x instanceof Map || x instanceof Set ? [...x][k] : x?.[k]), here)
export function linked(args, live) {
  here = args
  const seen = new Set()
  const link = (x) => {
    if (x === null || typeof x !== 'object' || seen.has(x) || ArrayBuffer.isView(x)) return x
    if (x instanceof Same) {
      const y = at(x.path)
      return y === undefined || y instanceof Same ? live(x.is) : y
    }
    seen.add(x)
    if (x instanceof Map || x instanceof Set) {
      const all = [...x].map((y) => (x instanceof Map ? y.map(link) : link(y)))
      x.clear()
      for (const y of all) x instanceof Map ? x.set(...y) : x.add(y)
    } else for (const k of Object.keys(x)) if (typeof x[k] === 'object') x[k] = link(x[k])
    return x
  }
  return link(args)
}
// A listener that takes itself off the list as soon as it has heard something. Whoever goes through the list itself, and not
// through a copy, passes over the next one then.
function takeOff(f, path) {
  const list = at(path)
  if (Array.isArray(list) && list.includes(f)) list.splice(list.indexOf(f), 1)
}
export function makeLive(FakeDate, hole, reply, listen) {
  const PLAIN = {}
  const inside = (k, x) => {
    way.push(String(k))
    const y = live(x)
    way.pop()
    return y
  }
  const live = (x) => {
    if (!x || typeof x !== 'object') return x
    if (Array.isArray(x)) return way ? x.map((y, i) => inside(i, y)) : x.map(live)
    const keys = Object.keys(x)
    // The mark always comes first.
    if (keys.length && keys[0].charCodeAt(0) === 36) {
      const depth = way?.length
      try {
        const y = special(x)
        if (y !== PLAIN) return y
      } catch {
        // { $map: 'x' }: somebody has a part of his own that is called like one of our marks.
        if (way) way.length = depth
      }
    }
    const o = {}
    for (const k of keys) {
      const n = made
      const y = way ? inside(k, x[k]) : live(x[k])
      if (typeof y === 'function' && made === n + 1) names[n] = k
      if (k === '__proto__') own(o, k, y)
      else o[k] = y
    }
    return o
  }
  const special = (x) => {
    if (x.$u || x.$omit) return undefined
    if (Array.isArray(x.$same)) return new Same(x.$same, x.is)
    if (x.$nan) return NaN
    if (Array.isArray(x.$rep)) {
      const [part, n, before = '', after = ''] = x.$rep
      return before + part.repeat(Math.ceil(n / part.length)).slice(0, n) + after
    }
    // As many as that. No two of them are the same, unless there are only some that they can be.
    if (Array.isArray(x.$many)) {
      const [n, ...of] = x.$many
      if (x.heavy) {
        const few = live(of)
        return Array.from({ length: n }, (_, i) => few[i % few.length])
      }
      const one = (v, i) =>
        typeof v === 'string'
          ? v + i
          : typeof v === 'number'
            ? i
            : Array.isArray(v)
              ? v.map((y) => one(y, i))
              : live(v)
      return Array.from({ length: n }, (_, i) => (x.as ? live : one)(of[i % of.length], i))
    }
    if (x.$inf) return x.$inf * Infinity
    if (x.$date !== undefined) return new FakeDate(x.$date ?? NaN)
    if (x.$err) {
      const { message = 'boom', name, cause, ...rest } = x.$err
      // Somebody could put anything in there afterwards, but nobody does.
      const text = typeof message === 'string' ? message : 'boom'
      const Kind = name === 'TypeError' ? TypeError : Error
      const e = cause ? new Kind(text, { cause: live(cause) }) : new Kind(text)
      e.stack = 'Error: ' + e.message
      if (name && name !== 'TypeError') e.name = String(name)
      try {
        Object.assign(e, live(rest))
      } catch {}
      return e
    }
    if (Array.isArray(x.$map) || x.$map === 0 || x.$map === 1)
      return Array.isArray(x.$map) ? new Map(live(x.$map)) : new Map(x.$map ? [['a', 1]] : [])
    if (x.$map?.$many) return new Map(live(x.$map))
    if (x.$set?.$many) return new Set(live(x.$set))
    if (Array.isArray(x.$set) || x.$set === 1) return new Set(Array.isArray(x.$set) ? live(x.$set) : [1])
    if (Array.isArray(x.$re)) {
      const [text, flags, at] = x.$re
      return Object.assign(new RegExp(text, flags), at && { lastIndex: at })
    }
    if (x.$re) return /x/
    if (x.$url) return new URL(x.$url, 'https://example.com/')
    if (x.$fn) {
      const n = made++
      let before = null
      const f = {
        ''(...args) {
          if (busy) return 1
          owed = true
          plain.add(n)
          calledOn(this, f, n)
          const again = before?.length === args.length && args.every((y, i) => Object.is(y, before[i]))
          if (!again && tell(args, asText(args))) listen(then.get(args))
          before = args
          return 1
        },
      }['']
      return give(f, n)
    }
    // A function that has parts of its own, and may pass for a promise or for a row of a table.
    if (x.$call !== undefined) {
      const f = special({ $fn: 1 })
      for (const [k, v] of Object.entries(live(x.$call) ?? {})) own(f, k, v)
      return f
    }
    if (x.$cb) {
      const n = made++
      if (way) where[n] = [...way]
      // A method, because an arrow function does not know whose it was, and an ordinary one could be used with new.
      const f = {
        ''(...args) {
          const text = asText(args)
          if (!busy) {
            listen(text)
            calledOn(this, f, n)
            if (tell(args, text)) rung.push(n)
            if (x.$off) takeOff(f, x.$off)
            if (mayWait(x.$cb.r)) owed = true
          }
          if (!busy) turn++
          if (mood && !busy) moody(n, args)
          else if (x.$cb.k === 'throw') throw new Error('callback failed')
          const back = live(reply(x.$cb, text, mood ? turn : 0))
          if (isPlain(back) && given.length < 50 && !busy) given.push([back, copyOf(back)])
          return back
        },
      }['']
      return give(f, n)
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
  // Everything somebody is asked about. In a mood we also need to know which object a callback belongs to.
  const all = (q) => {
    if (!mood) return q.map(live)
    way = []
    try {
      return q.map((x, i) => inside(i, x))
    } finally {
      way = null
    }
  }
  return { live, all }
}
