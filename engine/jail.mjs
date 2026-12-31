// The interview room. Everything a function could reach outside itself (network, clock, browser, processes)
// is replaced. A function that touches any of it has that question thrown out. Nothing is guessed.
import crypto, { createHash } from 'node:crypto'
import { readFileSync, writeSync } from 'node:fs'
import { createRequire, syncBuiltinESMExports } from 'node:module'
import { pathToFileURL } from 'node:url'
import { types } from 'node:util'
import { promiseHooks } from 'node:v8'
import { distance } from './far.mjs'
import { calls, feel, makeLive, note, pause } from './live.mjs'
import { inPlaceOf, made, STAND_IN, written } from './ser.mjs'
import { fits, values, varied } from './shapes.mjs'
import { NOW } from './values.mjs'

export const job = JSON.parse(readFileSync(process.env.REPOLLY_JOB, 'utf8'))
// Code from the repo may print things too, so our own lines carry a mark.
export const say = (o) => writeSync(1, '\n' + job.mark + JSON.stringify(o) + '\n')
process.argv = ['node', 'x.js']

const S = (globalThis.__repolly = {
  armed: false,
  touched: false,
  tired: false,
  hoped: false,
  left: false,
  risky: false,
  defined: false,
  marked: false,
  windows: false,
  moved: [],
  steps: 0,
  late: 0,
  home: 0,
  mark: STAND_IN,
})
class Trip extends Error {}
const TALK = 10
const trip = () => {
  if (!S.armed) return void (S.home += TALK)
  S.touched = true
  throw new Trip('outside')
}

// Time stands still and random numbers repeat, so that two functions are asked under the same conditions.
const start = job.now ?? NOW
let ahead = 0 // see travel()
class FakeDate extends Date {
  constructor(...a) {
    if (a.length) super(...a)
    else super(start + ahead)
  }
  static now() {
    return start + ahead
  }
}
Object.defineProperty(FakeDate, 'name', { value: 'Date' })
globalThis.Date = FakeDate
inPlaceOf.add(FakeDate)
const clock = performance.now.bind(performance)
const usage = process.cpuUsage.bind(process)
performance.now = () => 1000 + ahead
Object.defineProperty(performance, 'timeOrigin', { value: start - 1000, configurable: true })
// Some look at the clock without saying so.
const { mark, measure, clearMarks, clearMeasures } = performance
performance.mark = (name, how) => {
  S.marked = true
  if (S.armed) note(['performance.mark', name])
  return Reflect.apply(mark, performance, [name, { ...how, startTime: how?.startTime ?? performance.now() }])
}
performance.measure = (name, from, to) => {
  S.marked = true
  if (S.armed) note(['performance.measure', name, from, to])
  const how = from !== null && typeof from === 'object' ? { ...from } : { start: from ?? 0, end: to }
  if (how.start !== undefined && how.duration === undefined) how.end ??= performance.now()
  return Reflect.apply(measure, performance, [name, how])
}
const forgetMarks = () => {
  Reflect.apply(clearMarks, performance, [])
  Reflect.apply(clearMeasures, performance, [])
  S.marked = false
}
Object.defineProperty(performance, 'nodeTiming', { get: () => trip(), configurable: true })
Object.defineProperty(Event.prototype, 'timeStamp', { get: () => performance.now(), configurable: true })
globalThis.File = new Proxy(File, {
  construct: (t, a, n) =>
    Reflect.construct(t, a.length < 2 ? a : [a[0], a[1], { lastModified: start + ahead, ...a[2] }], n),
})
// format() is about today.
{
  const { prototype } = Intl.DateTimeFormat
  const { get } = Object.getOwnPropertyDescriptor(prototype, 'format')
  const { formatToParts } = prototype
  const orNow = (d) => (d === undefined ? start + ahead : d)
  const formats = new WeakMap()
  Object.defineProperty(prototype, 'format', {
    get() {
      const real = Reflect.apply(get, this, [])
      if (!formats.has(this)) formats.set(this, (d) => real(orNow(d)))
      return formats.get(this)
    },
    configurable: true,
  })
  prototype.formatToParts = function (d) {
    return Reflect.apply(formatToParts, this, [orNow(d)])
  }
}
if (globalThis.Temporal) {
  const { Now, Instant } = Temporal
  const instant = () => Instant.fromEpochMilliseconds(start + ahead)
  const there = (zone = Now.timeZoneId()) => instant().toZonedDateTimeISO(zone)
  Object.assign(Now, {
    instant,
    zonedDateTimeISO: there,
    plainDateTimeISO: (zone) => there(zone).toPlainDateTime(),
    plainDateISO: (zone) => there(zone).toPlainDate(),
    plainTimeISO: (zone) => there(zone).toPlainTime(),
  })
}
// Every Response has a WeakRef in it, and those are only let go of when Node gets to do something else for a moment.
// Without that, a few functions that make them use up all the memory there is.
const soon = setImmediate
export const breath = () => new Promise((r) => soon(r))
let seed = 1
export const sameDice = () => (seed = 1)
Math.random = () => {
  seed = (seed * 48271) % 2147483647
  return seed / 2147483647
}
// node:crypto and the crypto of the browser roll the same dice. The real one is asked as well, because it says no to
// some questions.
const dice = Math.random
const shuffle = (view, from = 0, size = view.byteLength - from) => {
  const bytes =
    view instanceof ArrayBuffer
      ? new Uint8Array(view)
      : new Uint8Array(view.buffer, view.byteOffset, view.byteLength)
  for (let i = from; i < from + size; i++) bytes[i] = Math.floor(dice() * 256)
  return view
}
const uuid = () => {
  const s = shuffle(Buffer.alloc(16)).toString('hex')
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-4${s.slice(13, 16)}-${'89ab'[parseInt(s[16], 16) % 4]}${s.slice(17, 20)}-${s.slice(20)}`
}
const { randomBytes, randomFillSync, randomInt } = crypto
const { getRandomValues } = Crypto.prototype
for (const [k, value] of Object.entries({
  randomBytes: (n, then) => (then ? trip() : shuffle(randomBytes(n))),
  randomFillSync: (view, ...where) => {
    const unit = view?.BYTES_PER_ELEMENT ?? 1
    return shuffle(randomFillSync(view, ...where), ...where.map((n) => n * unit))
  },
  randomFill: () => trip(),
  // These come back when the computer is done with them, and that is not the same moment every time.
  ...Object.fromEntries(
    'checkPrime generateKey generateKeyPair generatePrime hkdf pbkdf2 scrypt generateKeySync generateKeyPairSync generatePrimeSync'
      .split(' ')
      .map((k) => [k, () => trip()]),
  ),
  pseudoRandomBytes: (n) => shuffle(randomBytes(n)),
  randomInt: (a, b, then) => {
    if (typeof b === 'function' || then) return trip()
    const [low, high] = b === undefined ? [0, a] : [a, b]
    randomInt(low, high)
    return low + Math.floor(dice() * (high - low))
  },
  randomUUID: uuid,
  setEngine: () => trip(),
  getRandomValues: (view) => shuffle(Reflect.apply(getRandomValues, globalThis.crypto, [view])),
}))
  for (const at of [crypto, Crypto.prototype])
    if (Object.getOwnPropertyDescriptor(at, k)?.configurable)
      Object.defineProperty(at, k, { value, writable: true, configurable: true, enumerable: true })
for (const k of Object.getOwnPropertyNames(SubtleCrypto.prototype))
  if (k !== 'constructor') Object.defineProperty(SubtleCrypto.prototype, k, { value: () => trip() })
crypto.ECDH.prototype.generateKeys = () => trip()
const { createObjectURL } = URL
URL.createObjectURL = (blob) => {
  URL.revokeObjectURL(Reflect.apply(createObjectURL, URL, [blob]))
  return 'blob:nodedata:' + uuid()
}
syncBuiltinESMExports()

// Whatever a function takes from the computer it runs on is fixed here: Linux, American English. Every other
// question of the second round is asked on a Windows computer in Turkey, where 1,234.5 is written 1.234,5, a small I
// has no dot and paths have backslashes. Two functions are only the same if they are the same there too.
export const HOME = { language: 'en-US', windows: false }
export const AWAY = { language: 'tr-TR', windows: true }
// "© 2026" is the same as "© " + new Date().getFullYear(), until somebody asks again in another year. After a year and a
// month every trip goes a day and an hour further, so that every hour and every day of the week has its turn.
export const TRIPS = 24
const LATER = Array.from({ length: TRIPS }, (_, i) => ({ ...HOME, ahead: ((400 + i) * 24 + i) * 3_600_000 }))
export const inYears = (i) => LATER[i % TRIPS]
// What callbacks do besides answering, see live.mjs. fails: which call it is that fails. twice: the function is called two
// times at once, and total += await size(row) forgets one of them. meanwhile: somebody else changes what it was given while
// it waits. A queue is filled while it is sent.
const goesBy = (ms) => () => (ahead += ms)
export const MOODS = [
  { as: 'lively', fails: 0, passes: goesBy(1_234) },
  { as: 'first', fails: 1, passes: goesBy(61_007) },
  { as: 'second', fails: 2, passes: goesBy(1_234) },
  { as: 'third', fails: 3, passes: goesBy(3_700_000) },
  { as: 'twice', fails: 0, passes: goesBy(1_234), twice: true },
  { as: 'meanwhile', fails: 0, passes: goesBy(1_234), meanwhile: true },
].map((mood) => ({ ...HOME, mood }))
let place = HOME
export function travel(to) {
  if (to === place) return
  place = to
  ahead = to.ahead ?? 0
  feel(to.mood)
  S.windows = to.windows
  S.moved.forEach((f) => f())
}
Object.defineProperty(process, 'platform', { get: () => (place.windows ? 'win32' : 'linux') })
process.cwd = () => (place.windows ? 'C:\\work\\app' : '/work/app')
const orHere = ([l, ...rest]) => [l === undefined || l?.length === 0 ? place.language : l, ...rest]
for (const [kind, names] of [
  [Number, ['toLocaleString']],
  [BigInt, ['toLocaleString']],
  [Date, ['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString']],
  [String, ['toLocaleLowerCase', 'toLocaleUpperCase']],
])
  for (const k of names) {
    const real = kind.prototype[k]
    kind.prototype[k] = function (...a) {
      return Reflect.apply(real, this, orHere(a))
    }
  }
const compare = String.prototype.localeCompare
String.prototype.localeCompare = function (other, ...a) {
  return Reflect.apply(compare, this, [other, ...orHere(a)])
}
// const money = new Intl.NumberFormat() at the top of a file is made at home, while the file loads, and it has to come
// along on the journey.
const travelling = (make) => {
  const at = new Map()
  const here = () => at.get(place) ?? at.set(place, make()).get(place)
  return new Proxy(here(), {
    get: (_, k) => {
      const v = here()[k]
      return typeof v === 'function' ? (...a) => Reflect.apply(here()[k], here(), a) : v
    },
  })
}
for (const k of Object.getOwnPropertyNames(Intl))
  if (/^[A-Z]/.test(k) && k !== 'Locale' && typeof Intl[k] === 'function') {
    const wherever = (a, make) => (S.armed || orHere(a)[0] === a[0] ? make() : travelling(make))
    Intl[k] = new Proxy(Intl[k], {
      construct: (t, a, n) => wherever(a, () => Reflect.construct(t, orHere(a), n)),
      apply: (t, self, a) => wherever(a, () => Reflect.apply(t, self, orHere(a))),
    })
  }

const hole = () =>
  new Proxy(function () {}, {
    get(t, k) {
      if (k === 'then') return undefined
      if (k === 'prototype') return t.prototype
      if (k === Symbol.toPrimitive) {
        trip()
        return () => ''
      }
      if (k === Symbol.iterator) return function* () {}
      trip()
      // Node asks for symbols of its own to see whether something is a key, say. If the answer is yes, it crashes.
      return typeof k !== 'symbol' ? hole() : /ispose/.test(k.description) ? () => {} : undefined
    },
    apply() {
      trip()
      return hole()
    },
    construct() {
      trip()
      return hole()
    },
    set() {
      trip()
      return true
    },
    has() {
      trip()
      return false
    },
    ownKeys(t) {
      trip()
      return Reflect.ownKeys(t)
    },
  })
// Which spots of the code were reached: file number -> list of spots. See lib/prepare.mjs. What was only reached in
// questions that were thrown out, because the function touched something that is not here, has a 0.
let marks = new Map()
let file = -1
let spots = []
const news = []
// Work is counted and not timed: every mark in the code, every round of a loop, every part of an answer. A question
// that takes too much of it is thrown out, and it is the same question on every computer.
const WORK = 5_000_000
const ROUNDS = 200_000
const LATE = 500
const WAITING = 20 // rounds: to wait takes longer than to count
// Whoever never comes to an end again and again gets less time to think about it.
let patience = 1
export const hurry = (often = 0) => (patience = often < 20 ? 1 : often < 200 ? 0.1 : 0.01)
let work = 0
let began = 0
let end = Infinity
const tire = () => {
  if (S.armed) S.tired = true
  trip()
}
globalThis.__repollyHit = (f, k) => {
  if (++work > end) tire()
  if (f !== file) {
    file = f
    spots = marks.get(f) ?? marks.set(f, []).get(f)
  }
  if (!spots[k]) {
    spots[k] = 1
    news.push(spots, k)
  }
}
export const throwOut = () => {
  for (let i = 0; i < news.length; i += 2) news[i][news[i + 1]] = 0
}
// A check in the code: did it say yes or no? When the other answer is an easy one (1: no, 2: yes, 3: either) and still
// never comes, the check has no choice.
const AGAIN = 40
globalThis.__repollySaw = (f, k, answer, easy) => {
  const [came, other] = answer ? [k, k + 1] : [k + 1, k]
  __repollyHit(f, came)
  if (easy & (answer ? 1 : 2) && ++spots[came] > AGAIN && spots[other] === undefined) __repollyHit(f, other)
  return answer
}
// What a function of theirs says only counts if it is a yes or a no.
globalThis.__repollySaid = (f, k, answer) => {
  if (answer !== false) __repollyHit(f, k)
  if (answer !== true) __repollyHit(f, k + 1)
  return answer
}
// TABLE[word]: was there ever something in it?
globalThis.__repollyGot = (f, k, answer) => {
  __repollyHit(f, k + 1)
  if (answer !== undefined) __repollyHit(f, k)
  return answer
}
// x?.name, and there was an x.
globalThis.__repollyThere = (f, k, x) => {
  if (x !== null && x !== undefined) globalThis.__repollyHit(f, k)
  return x
}
globalThis.__repollyBack = (f, k, answer) => {
  __repollyHit(f, k)
  return answer
}
// It did not get to the end, but that was on purpose: fail('…') throws an error of its own.
globalThis.__repollyLeft = (f, k, e) => {
  if (e === null || typeof e !== 'object' || byHand(e)) __repollyHit(f, k)
}
// CODES.has(code): which entries have come up? Only for tables that stand still, see lib/prepare.mjs. Every place in the
// code where something is looked up has a list of its own.
const MOST = 600
const places = [] // number of the file -> number of the spot -> { f, k, table, key, all, at, now }
let touched = [] // the places where an entry came up during the last question, and those entries in place.now
const isEntry = (x) => typeof x === 'string' || typeof x === 'number'
const { values: setValues } = Set.prototype
const { keys: mapKeys } = Map.prototype
// { id: 'ts', name: 'TypeScript', … } without anything that is more than a word or a number.
const partsOf = (x) => {
  if (isEntry(x) || !x || typeof x !== 'object' || types.isProxy(x)) return isEntry(x) ? x : {}
  const own = Object.entries(Object.getOwnPropertyDescriptors(x)).filter(
    ([k, d]) => isEntry(d.value) && !(k === 'length' && Array.isArray(x)),
  )
  return Object.fromEntries(own.slice(0, 20).map(([k, d]) => [k, d.value]))
}
function entriesOf(table, how) {
  if (types.isProxy(table)) return []
  if (how > 2) return Array.isArray(table) ? table.map(partsOf) : []
  if (how === 0) {
    if (types.isSet(table)) return [...setValues.call(table)]
    if (types.isMap(table)) return [...mapKeys.call(table)]
    return Array.isArray(table) ? [...new Set(table)] : []
  }
  if (Array.isArray(table)) return table.map((_, i) => i)
  const parent = Object.getPrototypeOf(table)
  return parent === Object.prototype || parent === null ? Object.keys(table) : []
}
const placeOf = (f, k) => ((places[f] ??= [])[k] ??= { f, k })
// Not a table, or an empty one, or one made of things that nobody can ask for? Then there is nothing to wait for.
function isTable(place, how, table) {
  __repollyHit(place.f, place.k + 1)
  if (!S.armed) return false
  if (!place.all && table !== null && typeof table === 'object') {
    place.all = entriesOf(table, how).filter((x) => how > 2 || isEntry(x))
    place.at = how > 2 ? null : new Map(place.all.slice(0, MOST).map((x, i) => [x, i]))
    place.now = new Set()
    place.numbered = how === 1 && Array.isArray(table)
  }
  if (!place.all?.length) __repollyHit(place.f, place.k)
  return Boolean(place.all?.length)
}
function came(place, n) {
  if (n === undefined || place.now.has(n)) return
  if (!place.now.size) touched.push(place)
  place.now.add(n)
}
function lookUp(place, how, table, key) {
  if (!isTable(place, how, table)) return
  came(place, place.at.get(how && !Array.isArray(table) && typeof key === 'number' ? String(key) : key))
}
// LIST.find((x) => x.id === id): the one it says yes to has come up.
const watched = (place, test, wanted) =>
  function (...a) {
    const r = Reflect.apply(test, this, a)
    if (Boolean(r) === wanted && S.armed) came(place, a[1])
    return r
  }
globalThis.__repollyTable = (f, k, how, table) => {
  const place = placeOf(f, k)
  if (how === 2) lookUp(place, how, table, place.key)
  else place.table = table
  return table
}
globalThis.__repollyKey = (f, k, how, key) => {
  const place = placeOf(f, k)
  if (how > 2) return isTable(place, how, place.table) ? watched(place, key, how === 3) : key
  if (how === 2) place.key = key
  else lookUp(place, how, place.table, key)
  return key
}
export const cameUp = () => touched
const forget = () => {
  for (const place of touched) place.now.clear()
  touched = []
}
export const takeMarks = () => {
  const all = marks
  marks = new Map()
  file = -1
  return all
}
// new RegExp(`${prefix}\\s+${name}`): what it looks like in the end is only known here. So it says when it is used, and
// the first round tells the parent, who makes questions out of it. The ones made while the files load are always the
// same. The others may be made from the question itself, and only count when they come up again and again.
let patterns = new Map()
const { exec, [Symbol.split]: split, [Symbol.matchAll]: matchAll } = RegExp.prototype
globalThis.__repollyPattern = (re) => {
  if (!(re instanceof RegExp)) return re
  const times = S.armed ? 1 : 1000
  const using = (real) =>
    function (...a) {
      const id = `/${this.source}/${this.flags}`
      if (S.armed && id.length < 1500) patterns.set(id, (patterns.get(id) ?? 0) + times)
      return Reflect.apply(real, this, a)
    }
  for (const [k, real] of [
    ['exec', exec],
    [Symbol.split, split],
    [Symbol.matchAll, matchAll],
  ])
    Object.defineProperty(re, k, { value: using(real), writable: true, configurable: true })
  return re
}
export const takePatterns = () => {
  const all = [...patterns].filter(([, n]) => n >= 20).map(([id]) => id)
  patterns = new Map()
  return all.length > 6 ? [] : all
}
// await x, where x is not a promise. Nothing we hand in comes late, and neither does what a callback of ours answers.
// Whoever waits for it all the same hopes for something we cannot give. With a real promise, somebody who forgot to wait
// would say something else, and so would somebody who asks for everything at once. Promise.resolve(x).then(…) hopes as
// well, and Promise.all([x]) does it that way.
const wrapped = new WeakSet()
globalThis.__repollyWait = (x) => {
  S.steps += WAITING
  if (S.armed) pause()
  if (S.armed && (typeof x?.then !== 'function' || wrapped.has(x))) S.hoped = true
  return x
}
const { resolve: wrap, prototype: later } = Promise
const { then } = later
Promise.resolve = function (...a) {
  const p = Reflect.apply(wrap, this, a)
  if (S.armed && a[0] !== undefined && typeof a[0]?.then !== 'function') wrapped.add(p)
  return p
}
later.then = function (...a) {
  if (S.armed && wrapped.has(this)) S.hoped = true
  return Reflect.apply(then, this, a)
}
const { fromAsync } = Array
if (fromAsync)
  Array.fromAsync = function (...a) {
    if (S.armed) S.hoped = true
    return Reflect.apply(fromAsync, this, a)
  }
// Whoever makes a promise may go on when the answer is there already: void save(x). So may whoever asks for the next tick.
// awaited: the promise that is the answer. early: how often something of ours had been called when it got its value. Many
// have one already when they are handed back, so as long as the function runs, those are kept in atOnce.
let awaited = null
let early = 0
const atOnce = new Set()
let running = false
let busyStill = false // did anything go on after the answer?
// save(x) in place of await save(x): nobody ever looks at that promise again. If it fails, that is another story, but
// here it may never fail. So those that nobody has asked for anything are kept in loose. ours: the ones we make.
const loose = new Set()
let ours = false
promiseHooks.createHook({
  init: (p, from) => {
    S.left = true
    if (!S.armed || ours) return
    if (from) loose.delete(from)
    else if (loose.size < 10_000) loose.add(p)
  },
  settled: (p) => {
    if (running) atOnce.size < 10_000 && atOnce.add(p)
    else if (p === awaited) early = calls.length
    else busyStill = true
  },
})
const { nextTick } = process
process.nextTick = (...a) => {
  S.left = true
  return Reflect.apply(nextTick, process, a)
}
// import(name), where the name is not written down. It could be anything.
globalThis.__repollyImport = () => {
  trip()
  return Promise.resolve(hole())
}
// Every loop in the repo's code counts its rounds here. A question that leads to an endless loop is thrown out, after
// the same number of rounds on every computer.
globalThis.__repollyTick = () => {
  work++
  if (S.armed) {
    if (++S.steps > ROUNDS * patience) tire()
    // while (true) try { … } catch {}: it has reached outside, so this question does not count anyway.
    if (S.touched && ++S.late > LATE) trip()
  } else if (++S.home > AT_HOME) {
    S.home = 0
    throw new Error('This loop never comes to an end')
  }
}
// A script that asks for one page after the other until there are no more goes on forever here, while the file loads.
// It talks to stand-ins all the time, and that takes longer than a round of a loop that fills a table.
const AT_HOME = 5_000_000
globalThis.__repollyBase = (f) => {
  try {
    const base = f()
    if (typeof base === 'function' || base === null) return base
  } catch {}
  return hole()
}
// Some files are only loaded in the middle of a question, by the first one who needs them. What happens then is not what
// was asked.
// require('util') in the older kind of files. Only what an import is given as well, see SAFE in lib/bundle.mjs.
const COMPUTES = new Set(
  'path/posix path/win32 url util buffer querystring string_decoder assert punycode crypto events'.split(' '),
)
const fromNode = createRequire(import.meta.url)
globalThis.__repollyNode = (name) => (COMPUTES.has(name) ? fromNode('node:' + name) : undefined)
globalThis.__repollyTry = (f) => {
  const { armed } = S
  S.armed = false
  try {
    return f()
  } catch {
    return hole()
  } finally {
    S.armed = armed
  }
}
globalThis.__repollySome = (f) => globalThis.__repollyTry(f) ?? hole()
// Puts the functions of a CommonJS file among the things it hands out. When that is a stand-in, everybody else has the
// same one, so it gets something in front of it instead.
globalThis.__repollyHand = (module, get) => {
  try {
    const fns = get()
    const all = module.exports
    if (types.isProxy(all))
      module.exports = new Proxy(all, { get: (t, k) => (Object.hasOwn(fns, k) ? fns[k] : t[k]) })
    else
      Object.defineProperties(
        all,
        Object.fromEntries(Object.entries(fns).map(([k, value]) => [k, { value }])),
      )
  } catch {}
}
// The same for scripts that wait for something while they load. Everything that really takes time is a stand-in, so
// what has not come after a hundred turns never will.
globalThis.__repollyTryLater = async (f) => {
  const never = async () => {
    for (let i = 0; i < 100; i++) await breath()
    return hole()
  }
  try {
    return await Promise.race([f(), never()])
  } catch {
    return hole()
  }
}
globalThis.__repollySomeLater = async (f) => (await globalThis.__repollyTryLater(f)) ?? hole()

// What a callback answers depends only on what it was asked.
const pick = (text, n) => {
  let h = 7
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) % 1000003
  return h % n
}
const replies = new WeakMap()
const repliesTo = (r) => {
  // Every object has a "constructor", which matters when an answer is used as a key.
  const list = [...values(r, 8).map((v) => varied(r, v)), ...(fits(r, 'constructor') ? ['constructor'] : [])]
  const all = { list, size: JSON.stringify(list).length / list.length }
  replies.set(r, all)
  return all
}
// To listen to what a callback is told is work as well, and so is making what it hands back. while (i >= 0) with an i that
// never ends had 200,000 things with methods in its hands, and there is no room for that in a child.
let rings = 0
const listen = (text) => {
  work += (++rings > 10_000 ? 200 : 20) + (text.length >> 3)
  if (work > end) tire()
}
const reply = ({ r, k, a }, text, turn) => {
  const { list, size } = a ? { list: a, size: 0 } : (replies.get(r) ?? repliesTo(r))
  work += size >> 3
  const said = list[(pick(text, list.length) + (k === 'throw' ? 0 : k) + turn) % list.length]
  if (said === 'constructor') S.risky = true
  return said
}
export const { live, all: allOf } = makeLive(FakeDate, hole, reply, listen)

// Errors a function makes itself come through here. Errors V8 makes do not.
for (const k of [
  'Error',
  'TypeError',
  'RangeError',
  'SyntaxError',
  'ReferenceError',
  'URIError',
  'EvalError',
]) {
  const mark = (e) => {
    made.add(e)
    return e
  }
  globalThis[k] = new Proxy(globalThis[k], {
    construct: (t, a, n) => mark(Reflect.construct(t, a, n)),
    apply: (t, self, a) => mark(Reflect.apply(t, self, a)),
  })
}
export const byHand = (e) => e !== null && typeof e === 'object' && made.has(e)

// out.unshift(x) moves everything that is in there already, and only a slow computer would have noticed.
for (const k of ['unshift', 'splice']) {
  const real = Array.prototype[k]
  const { [k]: value } = {
    [k](...a) {
      work += (this?.length ?? 0) >> 6
      if (S.armed && work > end) tire()
      return Reflect.apply(real, this, a)
    },
  }
  Object.defineProperty(Array.prototype, k, { value, writable: true, configurable: true })
}
// A text of a hundred million letters, or a list with as many places in it. There is no room for that in here, and who
// dies of it depends on the computer. So everything that makes a lot at once says how much it is. What is even more than
// `most` is refused by JavaScript itself, and at once.
const HUGE = 20_000_000
const heavy = (home, k, most, size) => {
  const real = home[k]
  const { [k]: value } = {
    [k](...a) {
      const n = S.armed ? size(this, a) : 0
      if (n > 4000 && n <= most) {
        if (n <= HUGE) work += Math.floor(n / 16)
        if (n > HUGE || work > end) tire()
      }
      return Reflect.apply(real, this, a)
    },
  }
  inPlaceOf.add(value)
  Object.defineProperty(home, k, { value, writable: true, configurable: true })
}
const [LETTERS, PLACES] = [2 ** 29 - 24, 2 ** 32 - 1]
heavy(String.prototype, 'repeat', LETTERS, (text, [n]) => (typeof text === 'string' ? text.length * n : 0))
heavy(String.prototype, 'padStart', LETTERS, (text, [n]) => n)
heavy(String.prototype, 'padEnd', LETTERS, (text, [n]) => n)
heavy(Array.prototype, 'fill', PLACES, (list) => (Array.isArray(list) ? list.length : 0))
heavy(Array.prototype, 'join', LETTERS, (list, [by]) =>
  Array.isArray(list) ? list.length * (typeof by === 'string' ? by.length || 1 : 1) : 0,
)
heavy(Array, 'from', PLACES, (_, [x]) =>
  typeof x === 'object' && x !== null ? getOwnPropertyDescriptor(x, 'length')?.value : 0,
)
// So does a pattern on a long text, see far.mjs. test(), replace(), split() and the others all come through exec().
{
  const real = RegExp.prototype.exec
  let last = {}
  const { exec: value } = {
    exec(text) {
      if (S.armed && typeof text === 'string' && text.length > 4000 && types.isRegExp(this)) {
        const { source } = this
        if (last.began !== began || last.source !== source || last.text !== text) {
          last = { began, source, text }
          work = Math.min(work + Math.floor(distance(this, text) / 64), end + 1)
          if (work > end) tire()
        }
      }
      return Reflect.apply(real, this, [text])
    },
  }
  Object.defineProperty(RegExp.prototype, 'exec', { value, writable: true, configurable: true })
}
// { writable: false }: nobody sees that in an answer, unless somebody asks. So we only ask when it was used.
for (const [on, k] of [
  [Object, 'defineProperty'],
  [Object, 'defineProperties'],
  [Object, 'create'],
  [Object, 'seal'],
  [Object, 'preventExtensions'],
  [Reflect, 'defineProperty'],
]) {
  const real = on[k]
  const { [k]: value } = {
    [k](...a) {
      if (S.armed && (k !== 'create' || a.length > 1)) S.defined = true
      return Reflect.apply(real, on, a)
    },
  }
  Object.defineProperty(on, k, { value, writable: true, configurable: true })
}
// These take real time, and so nobody knows when they come back.
for (const [on, names] of [
  [Atomics, ['wait', 'waitAsync']],
  [AbortSignal, ['timeout']],
])
  for (const k of names) {
    const real = on[k]
    if (real) on[k] = (...a) => (S.armed ? trip() : Reflect.apply(real, on, a))
  }
// Neither does WebAssembly, and there is hardly any memory for it in here. Node 22 makes some as soon as anybody looks
// at WebSocket, as we do right below, and that it failed would come out in the middle of somebody's question.
for (const k of ['compile', 'instantiate']) WebAssembly[k] = () => (S.armed ? trip() : new Promise(() => {}))
const BROWSER =
  'window document localStorage sessionStorage location history fetch WebSocket EventSource BroadcastChannel XMLHttpRequest HTMLElement Element Node Image Bun Deno indexedDB requestAnimationFrame cancelAnimationFrame matchMedia getComputedStyle MessageChannel CompressionStream DecompressionStream ResizeObserver MutationObserver IntersectionObserver customElements DOMParser CSS self React'
for (const k of BROWSER.split(' '))
  Object.defineProperty(globalThis, k, { value: hole(), writable: true, configurable: true })
for (const k of ['setTimeout', 'setInterval', 'setImmediate', 'queueMicrotask'])
  globalThis[k] = () => {
    trip()
    return { unref() {}, ref() {} }
  }
// clearTimeout(this.timer): there is no timer to stop, but whoever forgets one of them does not do the same.
for (const k of ['clearTimeout', 'clearInterval', 'clearImmediate'])
  globalThis[k] = (x) => {
    if (S.armed && x !== undefined && x !== null) note([k, x])
  }
// Node has a navigator as well, and it says what computer this is.
Object.defineProperty(globalThis, 'navigator', {
  value: new Proxy(
    {
      hardwareConcurrency: 8,
      userAgent: 'Node.js',
      get platform() {
        return place.windows ? 'Win32' : 'Linux x86_64'
      },
      get language() {
        return place.language
      },
      get languages() {
        return [place.language]
      },
    },
    {
      get: (t, k) => (k in t || typeof k === 'symbol' ? t[k] : (trip(), hole())),
      has: (t, k) => k in t || (trip(), false),
    },
  ),
  writable: true,
  configurable: true,
})
// Node 22 changes its mind: URL.canParse('http://é/') says yes, and no after a few thousand calls, when it has been
// optimized.
URL.canParse = (...a) => {
  try {
    return Boolean(new URL(...a))
  } catch {
    return false
  }
}
// What a function logs is part of its answer, and so is what it leaves for the one who started all this.
const noted =
  (name) =>
  (...args) => {
    if (S.armed) note([name, ...args])
  }
for (const k of Object.keys(console))
  if (typeof console[k] === 'function' && !/^(context|createTask)$/.test(k))
    console[k] = noted('console.' + k)
process.emitWarning = noted('process.emitWarning')
Object.defineProperty(process, 'title', {
  get: () => 'node',
  set: noted('process.title'),
  configurable: true,
})

const exit = process.reallyExit.bind(process)
const PROCESS =
  'kill _kill abort reallyExit chdir umask setuid setgid seteuid setegid setgroups initgroups dlopen binding _linkedBinding _debugProcess _debugEnd _startProfilerIdleNotifier send disconnect getBuiltinModule'
for (const k of PROCESS.split(' '))
  try {
    Object.defineProperty(process, k, { value: () => trip(), writable: true, configurable: true })
  } catch {}
for (const k of [
  'hrtime',
  'uptime',
  'cpuUsage',
  'threadCpuUsage',
  'memoryUsage',
  'resourceUsage',
  'constrainedMemory',
  'availableMemory',
])
  Object.defineProperty(process, k, {
    value: Object.assign(() => trip(), { bigint: () => trip(), rss: () => trip() }),
  })
// The same process on every computer, with nothing in it that says whose it is.
for (const [k, value] of Object.entries({
  pid: 4242,
  ppid: 4241,
  report: undefined,
  arch: 'x64',
  execPath: '/usr/bin/node',
  execArgv: [],
  env: { PATH: '/usr/bin:/bin', HOME: '/home/me', LANG: 'en_US.UTF-8' },
}))
  Object.defineProperty(process, k, { value, writable: true, configurable: true })
for (const k of ['stdout', 'stderr', 'stdin'])
  Object.defineProperty(process, k, { value: hole(), configurable: true })
// An error that nobody catches ends the process when it is a real one. So that is a part of the answer. REPOLLY_DEBUG=2
// shows what else goes wrong in here.
let lost = []
for (const k of ['unhandledRejection', 'uncaughtException'])
  process.on(k, (e) => {
    if (S.armed) lost.push(e)
    else say({ died: `${k} ${String(e?.stack ?? e).slice(0, 300)}` })
  })
process.exit = () => {
  trip()
}
export const finish = () => {
  say({ done: 1 })
  exit(0)
}

// Says when a function has done more work than it is given, and then it is dropped. Never halfway: keeping the answers
// it gave so far would be another way to depend on luck. There is a clock as well, for work that nobody counts, but far
// behind, and it only runs while we do. It also tells the parent every 0.3 seconds that we are still alive, so that a
// child is only given up when a single question hangs.
const busy = () => {
  const { user, system } = usage()
  return (user + system) / 1000
}
export const steps = () => work + written()
export function budget(most, limit) {
  const from = work + written()
  const start = clock()
  const started = busy()
  let beat = start
  return () => {
    const now = clock()
    if (now - beat > 300) {
      beat = now
      say({ alive: 1 })
    }
    if (work + written() - from > most) return true
    if (now - start < limit || busy() - started < limit) return false
    say({ note: `clock: given up after ${limit / 1000} seconds` })
    return true
  }
}

// Small buffers are cut out of a large one that everybody shares. So where one begins, and what is around it, depends on
// who has made one before: Buffer.from('a').buffer has the texts of others in it. Here every one of them has a large one
// of its own, with nothing else in there.
const ROOM = 8
const { from: bufferFrom, alloc: bufferAlloc, concat: bufferConcat } = Buffer
const apart = (b) => {
  const own = bufferFrom.call(Buffer, new ArrayBuffer(b.length + 2 * ROOM), ROOM, b.length)
  own.set(b)
  return own
}
Buffer.poolSize = 0
Buffer.from = function from(x, ...rest) {
  const b = Reflect.apply(bufferFrom, Buffer, [x, ...rest])
  return types.isAnyArrayBuffer(x) || !b.length ? b : apart(b)
}
Buffer.concat = function concat(...args) {
  return apart(Reflect.apply(bufferConcat, Buffer, args))
}
// Whether there is room for two billion bytes depends on the computer, and to fill a few million of them is work.
const roomFor = (n) => {
  if (!S.armed || !(n > 4000)) return
  if (n <= HUGE) work += n >> 3
  if (n > HUGE || work > end) tire()
}
Buffer.alloc = function alloc(n, ...rest) {
  roomFor(n)
  return Reflect.apply(bufferAlloc, Buffer, [n, ...rest])
}
Buffer.allocUnsafe = function allocUnsafe(n) {
  roomFor(n)
  return apart(Reflect.apply(bufferAlloc, Buffer, [n]))
}

// all[id].name = 'x' changes Object itself when the id is "constructor", and Object.assign(all[id], { … }) may leave
// everybody after it without Object.assign. So all of this is put back the way it was when the files had loaded.
const things = [
  ...[
    Object,
    Function,
    Array,
    String,
    Number,
    Boolean,
    Symbol,
    BigInt,
    RegExp,
    Promise,
    Map,
    Set,
    WeakMap,
    WeakSet,
  ],
  ...[Date, Object.getPrototypeOf(Date), Error, TypeError, RangeError, SyntaxError].map(
    (x) => x.prototype.constructor,
  ),
  ...[ArrayBuffer, Uint8Array, Object.getPrototypeOf(Uint8Array), Buffer, URL, URLSearchParams],
].flatMap((x) => [x, x.prototype])
things.push(Math, JSON, Reflect, Intl, console)
let before = []
const { ownKeys, getOwnPropertyDescriptor, defineProperty, deleteProperty } = Reflect
const { is } = Object
// Names, values and everything else in lists of their own, because all of it is looked through after every other question.
const remember = () => {
  before = things.map((x) => {
    const keys = ownKeys(x)
    const all = keys.map((k) => getOwnPropertyDescriptor(x, k))
    return { x, keys, all, values: all.map((d) => d.value), plain: all.map((d) => 'value' in d) }
  })
}
const isAs = (x, k, was) => {
  const d = getOwnPropertyDescriptor(x, k)
  return Boolean(d) && Object.is(d.value, was.value) && d.get === was.get && d.set === was.set
}
// To look is ten times as fast as to ask for all there is to know about a property. A getter only gets there with
// Object.defineProperty, and then we do ask.
function isWhole({ x, keys, all, values, plain }) {
  if (ownKeys(x).length !== keys.length) return false
  const ask = S.defined
  for (let i = 0; i < keys.length; i++)
    if (ask || !plain[i] ? !isAs(x, keys[i], all[i]) : !is(x[keys[i]], values[i])) return false
  return true
}
// global.app = app is there for everybody who comes later. Who that is depends on the order, so what a file adds to the
// global object while it loads is only there for the functions in that file.
let usual // name -> what it is before anything has loaded
let here = new Map() // the same for what the file we are in has added or changed
let home
const brought = new Map() // file -> all of that
const setGlobal = (k, d) => {
  // Some do not want to go away. Then they belong to everybody.
  if (!(d ? defineProperty : deleteProperty)(globalThis, k, d))
    usual.set(k, getOwnPropertyDescriptor(globalThis, k))
}
// The same goes for process.env.DEBUG = '1'.
const { env } = process
const ENV = { ...env }
const envs = new Map() // file -> what is in there for its functions
let envHere = ENV
const setEnv = (to) => {
  envHere = to
  for (const k of ownKeys(env)) if (!Object.hasOwn(to, k)) delete env[k]
  Object.assign(env, to)
}
const isEnv = () =>
  process.env === env &&
  ownKeys(env).length === ownKeys(envHere).length &&
  ownKeys(env).every((k) => env[k] === envHere[k])
function visit(url) {
  if (home === url) return
  for (const k of here.keys()) setGlobal(k, usual.get(k))
  here = brought.get(url) ?? new Map()
  for (const [k, d] of here) setGlobal(k, d)
  setEnv(envs.get(url) ?? ENV)
  home = url
}
export function mendGlobals() {
  const other = !isEnv()
  if (other) {
    process.env = env
    setEnv(envHere)
  }
  const now = ownKeys(globalThis)
  const should = (k) => here.get(k) ?? usual.get(k)
  const odd = now.filter((k) => !should(k) || !isAs(globalThis, k, should(k)))
  if (now.length !== new Set([...usual.keys(), ...here.keys()]).size)
    for (const all of [usual, here]) for (const k of all.keys()) if (!now.includes(k)) odd.push(k)
  for (const k of odd) setGlobal(k, should(k))
  return other || odd.length > 0
}
// Says whether there was anything to put back.
export function mend() {
  let hurt = false
  for (const it of before) {
    if (isWhole(it)) continue
    hurt = true
    const { x, keys, all } = it
    const known = new Set(keys)
    for (const k of ownKeys(x)) if (!known.has(k)) deleteProperty(x, k)
    keys.forEach((k, i) => isAs(x, k, all[i]) || defineProperty(x, k, all[i]))
  }
  return hurt
}
export const isRisky = () => S.risky
export const hasDefined = () => S.defined

// Files start things as well: main() at the bottom of a script. What comes of it must not come during a question.
const quiet = () =>
  new Promise((done) => {
    let turns = 0
    const turn = () => {
      if (!S.left || ++turns > TURNS) return done()
      S.left = false
      soon(turn)
    }
    S.left = false
    soon(turn)
  })

const loaded = new Map()
const homes = new WeakMap() // function -> the file it is from
export const lives = (fn, dir, out) => homes.set(fn, pathToFileURL(`${dir}/${out}`).href)
export const goHome = (fn) => visit(homes.get(fn))
export async function load(dir, out) {
  const url = pathToFileURL(`${dir}/${out}`).href
  usual ??= new Map(ownKeys(globalThis).map((k) => [k, getOwnPropertyDescriptor(globalThis, k)]))
  if (!loaded.has(url)) {
    visit()
    S.home = 0
    try {
      loaded.set(url, await import(url))
      await quiet()
    } finally {
      const added = ownKeys(globalThis).filter((k) => !usual.has(k) || !isAs(globalThis, k, usual.get(k)))
      here = new Map(added.map((k) => [k, getOwnPropertyDescriptor(globalThis, k)]))
      brought.set(url, here)
      envHere = { ...env }
      envs.set(url, envHere)
      home = url
    }
    remember()
  }
  visit(url)
  return loaded.get(url)
}

// Asks one question. Returns null if the function reached outside, or { o } or { e }. goOn: this still belongs to the
// question before. A function that hands back a promise is waited for, and so is one that has started something. Then
// this returns a promise of the same, with later: 'promise', or 'thenable' for what only passes for one. look: what to do
// with the answer as soon as it is there, because somebody may still be working on it. first is what that gave.
export function call(fn, args, goOn, look = () => {}) {
  S.touched = false
  S.late = 0
  S.tired = false
  S.steps = 0
  S.left = false
  S.armed = true
  began = work
  end = work + WORK * patience
  if (!goOn) {
    ahead = place.ahead ?? 0 // in a mood time goes by
    process.exitCode = undefined
    rings = 0
    if (S.marked) forgetMarks()
    news.length = 0
    lost = []
    S.hoped = false
    S.risky = false
    S.defined = false
    loose.clear()
    forget()
  }
  let o, e, later
  try {
    running = !goOn
    o = fn(...args)
    running = false
    later =
      o !== null &&
      typeof o === 'object' &&
      typeof o.then === 'function' &&
      (isPlain(o) ? 'promise' : 'thenable')
  } catch (x) {
    e = x ?? new Error('null')
  }
  running = false
  const answer = !goOn && (later || S.left) ? wait({ o, e }, later, look) : heard({ o, e })
  atOnce.clear()
  return answer
}
// Nothing but a promise: no class of its own, and nothing hung on it that whoever awaits it would never see.
const isPlain = (o) =>
  types.isPromise(o) && Object.getPrototypeOf(o) === Promise.prototype && !Reflect.ownKeys(o).length
// Everything stays replaced while we wait, so what the function does afterwards is part of its answer. One turn is
// enough for everything that is only waiting for another promise. What has not come after a hundred turns never will.
// early: how often it had called something when the answer was there.
const TURNS = 100
function wait(r, later, look) {
  const see = (x) => ({ ...x, first: look(x) })
  // Whoever does not wait sees the spinner: this.loading = true comes before the first await.
  const start = later ? look.start?.() : undefined
  let got = later ? null : see(r)
  early = calls.length
  busyStill = false
  ours = true
  if (later) {
    loose.delete(r.o)
    awaited = later === 'promise' ? r.o : new Promise((resolve) => resolve(r.o))
    if (!atOnce.has(awaited)) early = Infinity
    const hear = (x) => {
      got = see(x)
      busyStill = false
    }
    Reflect.apply(then, awaited, [(o) => hear({ o }), (e) => hear({ e: e ?? new Error('null') })])
  }
  const answer = new Promise((done) => {
    let turns = 0
    const turn = () => {
      if (++turns > TURNS) S.touched = true
      else if (!got || S.left) {
        S.left = false
        return soon(turn)
      }
      awaited = null
      done(heard({ ...got, start, later, early, left: true, more: busyStill, loose: loose.size > 0 }))
      loose.clear()
    }
    S.left = false
    soon(turn)
  })
  ours = false
  return answer
}
function heard({ o, e, first, start, later, early, left, more, loose }) {
  S.armed = false
  end = Infinity
  // Node does not let anybody put something else in this place.
  if (process.exitCode !== undefined) {
    note(['process.exitCode', process.exitCode])
    process.exitCode = undefined
  }
  const outside =
    S.touched ||
    e instanceof Trip ||
    e?.message === 'stub' ||
    (e?.name === 'ReferenceError' && / is not defined$/.test(e.message)) ||
    e?.code === 'ERR_ACCESS_DENIED'
  if (!outside)
    return {
      o,
      e,
      ...(later && { later }),
      ...(left && { left, first, more, loose }),
      ...(start !== undefined && { start }),
      ...(early < calls.length && { early }),
      ...(lost.length && { lost }),
    }
  throwOut()
  return null
}
export const wasTired = () => S.tired
export const hopedForMore = () => S.hoped
export const workedHard = (much) => S.tired || work - began > much
export const digest = () => createHash('md5')
