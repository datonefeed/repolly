// The only file that ever runs code from the repo, always inside a locked process.
import { types } from 'node:util'
import {
  allOf,
  AWAY,
  breath,
  budget,
  byHand,
  call,
  cameUp,
  digest,
  finish,
  goHome,
  hasDefined,
  HOME,
  hopedForMore,
  hurry,
  inYears,
  isRisky,
  job,
  live,
  lives,
  load,
  mend,
  mendGlobals,
  MOODS,
  sameDice,
  steps,
  say,
  takeMarks,
  takePatterns,
  throwOut,
  travel,
  TRIPS,
  wasTired,
  workedHard,
} from './jail.mjs'
import {
  afresh,
  bells,
  between,
  calledWith,
  calls,
  handedOut,
  linked,
  hush,
  inTurns,
  isNoted,
  meddle,
  owes,
  planned,
  rewritten,
  wasCalled,
  watching,
  whoRang,
} from './live.mjs'
import {
  aside,
  blindSpots,
  cannotSee,
  code,
  editedVersions,
  forgiven,
  nameOfError,
  restOfError,
  sawStandIn,
  ser,
  written,
} from './ser.mjs'
import { dreamer, nudger } from './random.mjs'
import { fits, meet, numbersIn, questions, take } from './shapes.mjs'
import { strs } from './simple.mjs'
import { isDevice } from './values.mjs'
import { difference, isNothing, MINOR, related, witness } from './worth.mjs'

const write = (x) => {
  try {
    return JSON.stringify(ser(x))
  } catch {
    cannotSee()
    return '?'
  }
}
const isThing = (v) => v !== null && typeof v === 'object'
// A long answer is remembered by how it begins and by what it comes to. Whoever hands back a million letters each time
// would need more room than there is. The beginning is a copy, because a slice keeps all of the text it is from.
const brief = (text) =>
  text.length > 20_000
    ? `${Buffer.from(text.slice(0, 2000), 'utf16le').toString('utf16le')}… ${digest().update(text).digest('base64')}`
    : text
const print = (...lists) => {
  const sum = digest()
  for (const list of lists) for (const text of list) sum.update(text).update('\n')
  return sum.digest('base64')
}

// What a function handed back at once is dealt with at once, and only a promise is waited for. An await for nothing
// would let whatever an earlier call left behind run in between, and that changes what some functions say.
const Later = Promise // somebody may put another one in its place
const once = (x, then) => (x instanceof Later ? x.then(then) : then(x))

// Questions for one signature, with what the input looks like before anybody touches it.
const asked = new Map()
function askList(sig, max, more) {
  const id = sig + '|' + max
  if (!more && asked.has(id)) return asked.get(id)
  const list = affordable(questions(JSON.parse(sig), max, more)).map(ready)
  if (!more) asked.set(id, list)
  return list
}
const ready = (q) => ({
  q,
  things: q.some(isThing),
  large: q.some((v) => largest(v) > LARGE) && q.map((v) => (largest(v) > LARGE ? 'L' : '-')).join(''),
})
// Some types are huge, and so are the questions about them. Two million letters are enough for one list. That depends on the
// questions alone, so it is the same on every computer. What is left out is spread over the whole list, because the
// questions about the words and numbers of the code come last in there. Every eighth one is weighed.
const LETTERS = 2_000_000
const letters = (v) => {
  if (typeof v === 'string') return v.length + 2
  if (v === null || typeof v !== 'object') return 5
  let n = 2
  for (const k of Object.keys(v)) n += k.length + 4 + letters(v[k])
  return n
}
function affordable(list) {
  const isList = Array.isArray(list)
  const out = []
  let n = 0
  for (const q of list) {
    if (!isList && n > LETTERS && out.length > 60) break
    if (out.length % 8 === 0) n += 8 * letters(q)
    out.push(q)
  }
  return !isList || n <= LETTERS ? out : take(out, Math.max(60, Math.floor((out.length * LETTERS) / n)))
}
const deep = (v, levels = 10) =>
  isThing(v) && (levels < 0 || Object.values(v).some((x) => deep(x, levels - 1)))
const nowhere = (v) =>
  typeof v === 'string' ? isDevice(v) : isThing(v) && Object.values(v).some((x) => nowhere(x))
const upTo = function* (n, make) {
  while (n-- > 0) yield make()
}
// Two answers can look alike and still not be the same thing: the very list that went in, or a copy of it. A copy
// with the same objects inside, or a deep one. Bytes of their own, or a window on the bytes that went in. One that may be
// changed, or a frozen one. "0=" is the answer itself being part of the input, "1&" the next thing in it being such a
// window, "3!" the one after that being frozen.
const look = (x, depth, visit) => {
  if (!isThing(x) || depth > 4 || visit(x) === false) return
  const all = types.isMap(x) ? [...x].flat() : types.isSet(x) ? [...x] : null
  if (all) for (const y of all.slice(0, 30)) look(y, depth + 1, visit)
  else if (Array.isArray(x) || [Object.prototype, null].includes(Object.getPrototypeOf(x)))
    for (const k of Object.keys(x).slice(0, 30)) look(x[k], depth + 1, visit)
}
// What went in, before anybody had a chance to change it.
const NOTHING = { given: new Set(), bytes: [] }
function belongings(args) {
  const [given, bytes] = [new Set(), []]
  look(args, -1, (x) => {
    if (given.size >= 400 || given.has(x)) return false
    given.add(x)
    if (ArrayBuffer.isView(x)) bytes.push(x)
  })
  return { given, bytes }
}
// Small buffers may live in the same large one, so it also matters where they begin and end.
const isWindow = (x, bytes) =>
  ArrayBuffer.isView(x)
    ? bytes.some(
        (b) =>
          b.buffer === x.buffer &&
          b.byteOffset < x.byteOffset + x.byteLength &&
          x.byteOffset < b.byteOffset + b.byteLength,
      )
    : bytes.some((b) => b.buffer === x)
// Which of its properties cannot be written, taken away or listed. Only when somebody has used Object.defineProperty.
function traits(x) {
  let out = ''
  for (const k of Reflect.ownKeys(x).slice(0, 40)) {
    const d = Reflect.getOwnPropertyDescriptor(x, k)
    if (!d || (k === 'length' && Array.isArray(x))) continue
    const is = [
      d.writable === false && 'w',
      !d.configurable && 'c',
      !d.enumerable && 'e',
      d.get && 'g',
      d.set && 's',
    ]
    const signs = is.filter(Boolean).join('')
    if (signs) out += `${String(k)}:${signs} `
  }
  return out && `(${out.trim()})`
}
// "4@" is the same new thing for the second time: Array(3).fill([]) is one list in three places. And "5<" is something that
// a callback has handed out, where somebody else may hand back a copy of it.
function nature(o, { given, bytes }, defined) {
  if (!isThing(o)) return ''
  let n = 0
  let out = ''
  const met = new Set()
  const lent = new Set(handedOut())
  try {
    look(o, 0, (x) => {
      if (n > 60) return false
      if (met.has(x) || lent.has(x)) {
        out += n++ + (met.has(x) ? '@' : '<')
        return false
      }
      if (!given.has(x)) met.add(x)
      if (Object.isFrozen(x)) out += n + '!'
      if (defined) out += traits(x)
      if (given.has(x)) {
        out += n++ + '='
        return false
      }
      if (bytes.length && isWindow(x, bytes)) out += n + '&'
      n++
    })
  } catch {
    cannotSee()
  }
  return out
}
// box.list.push(x) and box.list = [...box.list, x]: whoever has the old list as well sees the first one and not the
// second. So these are the things in a changed question that did not go in.
function brought(args, { given }, defined) {
  let n = 0
  const out = []
  const met = new Set()
  const lent = new Set(handedOut())
  try {
    look(args, -1, (x) => {
      if (n > 60) return false
      const is = defined ? traits(x) : ''
      const isNew = !given.has(x)
      if (is || isNew) out.push(n + is + (met.has(x) ? '@' : lent.has(x) ? '<' : ''))
      n++
      if (met.has(x)) return false
      if (isNew) met.add(x)
    })
  } catch {
    cannotSee()
  }
  return out.length ? ' + ' + out.join() : ''
}
// setItems(items) and setItems([...items]): React draws nothing new for the first one. So it matters as well whether a
// callback is given the thing itself or a copy of it, the same one as the last time, and one that is also handed back.
function handed(said, o, { given }) {
  const [back, met, lent] = [new Set(), new Set(), new Set(handedOut())]
  let n = 0
  let out = ''
  try {
    look(o, 0, (x) => (given.has(x) ? false : void back.add(x)))
    for (const args of said)
      if (!isNoted(args))
        look(args, -1, (x) => {
          if (n > 60) return false
          const sign = given.has(x) ? '=' : met.has(x) ? '@' : lent.has(x) ? '<' : back.has(x) ? '^' : ''
          met.add(x)
          if (sign) out += n + sign
          n++
          return !sign && undefined
        })
  } catch {
    cannotSee()
  }
  return out && ` told ${out}`
}
// What two answers to the same question have in common: not something that looks the same, but the very same thing.
function kept(a, b) {
  const first = new Set()
  const out = []
  let n = 0
  const all = ({ r, args, had, changed }, visit) => {
    look(r.o, 0, (x) => (had.given.has(x) ? false : visit(x)))
    if (changed) look(args, -1, (x) => (had.given.has(x) ? undefined : visit(x)))
  }
  try {
    all(a, (x) => void first.add(x))
    all(b, (x) => {
      n++
      if (!first.has(x)) return
      out.push(n)
      return false
    })
  } catch {
    cannotSee()
  }
  return out.length ? ` kept ${out.join()}` : ''
}
// Something that can only be looked through once.
const ONCE = /"\$it":\["(?!Map"|Set")/
// Is there anything in its parameters that could be a promise? Not in a number or a text, and then it does not matter
// whether somebody waits for it.
let openly = true
const isOpen = (shapes) => /"t":"(unknown|record|hole)"/.test(JSON.stringify(shapes))
// The names of what every object has from birth lead to JavaScript's own things, and some functions change those.
const RISKY = /constructor|prototype|__proto__/
const idOf = (question) => (question.id ??= JSON.stringify(question.q))
// { get total() { … } } is worked out each time that somebody looks, and { total } is not.
const getters = new WeakMap()
const makesGetters = (fn) =>
  getters.get(fn) ?? getters.set(fn, /\bget\s+[\w$]+\s*\(\)\s*\{/.test(code(fn))).get(fn)
// Everything in it, made anew. Now and then the very same thing is in two places, see linked() in live.mjs.
const makeAll = (question) => {
  const args = allOf(question.q)
  return (question.linked ??= /"\$(same|off)"/.test(idOf(question))) ? linked(args, live) : args
}
const firstOf = (question) => (question.linked ? makeAll(question)[0] : live(question.q[0]))
// The question as it was, to compare with.
const asGiven = (look) => forgiven(() => aside(() => afresh(() => write(look()))))
const asItWas = (question) => (question.before ??= asGiven(() => makeAll(question)))
// One answer as text: what came back or was thrown, what happened to the input, which callbacks were called.
// line is what gets compared: an answer that comes later is never the same as one that is there at once.
// stirs: it changes something on the way, so it also matters what is in there when somebody is called, or when it says
// that the rest comes later.
const LOOKS = 60_000
function answer(fn, question, watchInput, stirs = false) {
  hush()
  goHome(fn)
  const args = makeAll(question)
  const all = bells()
  const had = question.things ? belongings(args) : NOTHING
  const { mood } = question.later ?? {}
  if (mood) planned(args, had.given, question.stirs)
  question.risky ??= RISKY.test(idOf(question))
  // What it looks like when the answer has just come. Somebody may still be working on it, or on the question.
  const look = ({ o, e }) => {
    const [out, dark] = e === undefined ? aside(() => write(o)) : [null, 0]
    return { out, dark, input: watchInput && question.things ? aside(() => write(args))[0] : null }
  }
  if (stirs && watchInput && question.things) {
    asItWas(question)
    // Six thousand pictures that are waited for one after the other, and the whole list written down each time: that took
    // six seconds. So there is an end to that, after so many parts.
    const from = written()
    let last
    watching(() => (written() - from > LOOKS ? last : (last = aside(() => write(args))[0])))
    look.start = () => aside(() => write(args))[0]
  }
  if (mood?.meanwhile) {
    const before = look.start
    look.start = () => {
      const seen = before?.()
      meddle()
      return seen
    }
  }
  const f = mood?.twice ? (...a) => Later.all([fn(...a), fn(...a)]) : fn
  return once(call(f, args, false, look), (r) => {
    // Before we go on: we need Object.assign ourselves.
    const risky = question.risky || isRisky()
    if (risky) mend()
    const a = read(r, args, had, all, question, watchInput, makesGetters(fn))
    if (risky) mend()
    return a
  })
}
function read(r, args, had, all, question, watchInput, gets) {
  // Somebody may have looked at the answer already. What was in it is nothing for whoever is asked next.
  if (!r) {
    sawStandIn()
    return null
  }
  // To look at an answer is to run code as well: a getter, an iterator, a toJSON.
  const seen = call(
    () => {
      const defined = hasDefined() || gets // before we use it ourselves
      if (r.first?.dark) cannotSee()
      if (r.later === 'thenable') cannotSee('thenable') // it has more to it than what it resolves to
      // Nothing we handed in was a promise, and there it could have been one. See __repollyWait in jail.mjs.
      // await done(x) hopes as well, even if its type says that done() has nothing to say.
      const hopes = hopedForMore() && (openly || wasCalled())
      if ((r.later || r.left) && (hopes || r.loose || owes())) cannotSee('promise')
      const own = byHand(r.e)
      let text = r.e
        ? 'E:' + (own ? nameOfError(r.e) + ':' + r.e.message : r.e.name)
        : (r.first?.out ?? write(r.o))
      const out = text
      const rest = own && restOfError(r.e)
      const plus = rest && JSON.stringify(rest)
      // Something from a missing package in there is nothing to throw the whole error away for. Nobody can look into it,
      // and cannotSee() has already said so.
      if (own) sawStandIn()
      if (plus) text += ' + ' + plus
      // list.forEach(async (x) => { out.push(await f(x)) }); return out. What it hands back is filled when it is out already.
      let last
      if (r.more && !r.e && isThing(r.o)) {
        if (ONCE.test(out)) cannotSee('iterator')
        else if ((last = write(r.o)) !== out) text += ' ... ' + last
        else last = undefined
      }
      // How far down it gets before the stack ends is never the same twice, and neither is what it has done on the way.
      const fell = !own && r.e instanceof Error && `${r.e.message}`.startsWith('Maximum call stack')
      if (fell) hush()
      // Before anybody looks into the question itself: that may call something as well.
      const said = calls.slice(0, 50)
      const was = calledWith(said)
      const rang = whoRang(all)
      let changed = false
      if (watchInput && question.things && !fell) {
        const [after, dark] = aside(() => write(args))
        if (after !== asItWas(question)[0]) {
          text += ' ~ ' + after
          changed = true
          if (r.more && r.first.input !== after) text += ' ... ' + r.first.input
        }
        // A question that is hard to look into itself is not the fault of whoever answers it.
        if (dark > question.before[1]) cannotSee()
      }
      if (said.length) text += ' > ' + write(said)
      if (was) text += ' was ' + was
      const wrote = rewritten()
      if (wrote.length) text += ' # ' + write(wrote)
      if (rang) text += ' @ ' + rang.text
      // What it called when the answer was there already, and an error that nobody will ever catch.
      if (r.early !== undefined) text += ' / ' + r.early
      const lost = r.lost?.map((e) => (byHand(e) ? nameOfError(e) + ':' + e.message : (e?.name ?? write(e))))
      if (lost) text += ' ! ' + JSON.stringify(lost)
      const line = r.later ? `${r.later} ${text}` : text
      const more = between(question.before?.[0])
      if (r.start !== undefined && r.start !== question.before[0]) more.push('at first ' + r.start)
      const sort =
        nature(r.o, had, defined) +
        (changed ? brought(args, had, defined) : '') +
        (said.length ? handed(said, r.o, had) : '') +
        ((r.later || r.left) && inTurns() ? ' turns ' + inTurns() : '') +
        (more.length ? ' ' + print(more) : '')
      return { text, line, out, plus, last, args, had, r, changed, wrote, said, was, rang, lost, sort }
    },
    [],
    true,
  )
  const foreign = sawStandIn() // always asked, because it is remembered until somebody does
  if (!seen || foreign) {
    throwOut()
    return null
  }
  return seen.o
}
// dashes(n) hands back a line of n dashes, and nobody has to see 600 million of them. Whoever hands back more or works
// harder the larger a number gets is not asked about the largest ones. To find out, it is asked about 200,000 first.
// Its own numbers are another matter, because somebody may stop at half a million. When those are too large as well,
// nobody can be certain.
const LARGE = 200_000
const TOO_LARGE = 2_000_000
const largest = (v) =>
  typeof v === 'number' ? v : isThing(v) ? Object.values(v).reduce((n, x) => Math.max(n, largest(x)), 0) : 0
const scale = (v, top) =>
  typeof v === 'number'
    ? v > LARGE
      ? Math.round((v / top) * LARGE)
      : v
    : Array.isArray(v)
      ? v.map((x) => scale(x, top))
      : isThing(v)
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, scale(x, top)]))
        : v
const isBulky = (o, depth = 0) => {
  if (typeof o === 'string') return o.length > LARGE / 10
  if (!isThing(o)) return false
  try {
    const size = Math.max(...['length', 'size', 'byteLength'].map((k) => Number(o[k]) || 0))
    return (
      size > LARGE / 10 ||
      (depth < 2 &&
        Object.values(o)
          .slice(0, 20)
          .some((x) => isBulky(x, depth + 1)))
    )
  } catch {
    return false
  }
}
function modest(fn, own = []) {
  const near = new Set(own.flatMap((n) => [n - 1, n, n + 1]))
  const grows = new Map() // which of its parameters are large -> whether that makes it work harder
  return ({ q, large }) => {
    if (!large) return false
    if (!grows.has(large)) {
      const top = Math.max(...q.map(largest))
      goHome(fn)
      const r = call(fn, makeAll({ q: q.map((v) => scale(v, top)) }))
      return once(r, (r) => {
        grows.set(large, workedHard(LARGE / 10) || (Boolean(r) && isBulky(r.o)))
        throwOut()
        return spared(q, large)
      })
    }
    return spared(q, large)
  }
  function spared(q, large) {
    if (!grows.get(large)) return false
    const top = Math.max(...q.map(largest))
    if (!near.has(top)) return true
    if (top > TOO_LARGE) cannotSee()
    return top > TOO_LARGE
  }
}
async function open(item) {
  try {
    const mod = await load(job.dirs[item.d ?? 0], item.out)
    say({ alive: 1 }) // loaded; from here on a long silence means a question hangs
    const name = `__f${item.idx}`
    const fn = mod[name] ?? mod.default?.[name] // files with module.exports hand out everything as one thing
    if (typeof fn !== 'function') return null
    lives(fn, job.dirs[item.d ?? 0], item.out)
    return fn
  } catch (e) {
    if (job.debug) say({ debug: String(e?.stack ?? e).slice(0, 300), out: item.out })
    return undefined
  }
}

// First round: everybody with the same signature gets the same questions. The answers become one fingerprint.
// Nobody to compare with (item.alone)? Then a few questions are enough to see whether it runs at all.
async function survey(item) {
  const fn = await open(item)
  if (!fn) return { skip: fn === undefined ? 'load' : 'gone' }
  let list = askList(job.sigs[item.s], item.alone ? 12 : job.max)
  if (item.alone) list = list.slice(0, 12)
  // Whoever was cut short four times has a tenth of the time for the rest. A loop over all pages is slow with some answers
  // and quick with most of them.
  const tired = budget(40_000_000, 20_000)
  const spared = modest(fn)
  const lines = []
  let bad = 0
  let often = 0
  let watchInput = true
  hurry()
  takePatterns()
  sameDice()
  for (const question of list) {
    if (tired()) return { skip: 'slow' }
    let large = spared(question)
    if (large instanceof Later) large = await large
    if (large) {
      lines.push('large')
      continue
    }
    let a = answer(fn, question, watchInput)
    if (a instanceof Later) a = await a
    if (!a) bad++
    if (!a && wasTired()) hurry((often += 5))
    if (!a && bad > 24 && bad === lines.length + 1) return { skip: 'outside' }
    lines.push(a ? brief(a.line) + ' ' + a.sort : '-')
    // A function that leaves its input alone ten times in a row is not one that changes it.
    if (a?.changed) watchInput = 'always'
    else if (watchInput === true && lines.length >= 10) watchInput = false
  }
  hurry()
  mend()
  mendGlobals()
  if (bad > lines.length * 0.4) return { skip: 'outside' }
  if (item.alone) return { alone: 1 }
  const rx = takePatterns()
  return {
    fp: print(lines).slice(0, 16),
    ...(rx.length && { rx }),
  }
}

// Handing back a piece of the input, like (row) => row.id, is not work worth sharing.
const reach = (args, path) => path.reduce((v, k) => (isThing(v) ? v[k] : undefined), args)
function pieces(v, path, depth, out) {
  out.push(path)
  if (depth < 4 && isThing(v) && !(v instanceof Date))
    for (const k of Object.keys(v).slice(0, 30)) pieces(v[k], [...path, k], depth + 1, out)
  return out
}

const distinct = (list) => [...new Map(list.map((v) => [JSON.stringify(v), v])).values()]

// Functions that agree on every question they were both allowed to get, and had the time to answer. Most are allowed
// everything.
const isSilent = (p, i) => p.barred.has(i) || p.tired.has(i)
function families(people) {
  const all = []
  const missing = (p) => p.barred.size + p.tired.size
  const agree = (p, o, i) => p.lines[i] === o.lines[i] && p.sorts[i] === o.sorts[i]
  for (const p of people.toSorted((a, b) => missing(a) - missing(b))) {
    const agrees = (o) =>
      p.print === o.print ||
      (missing(p) + missing(o) > 0 &&
        p.lines.every((_, i) => agree(p, o, i) || isSilent(p, i) || isSilent(o, i)))
    let home
    for (const f of all) if ((!home || f.length > home.length) && f.every(agrees)) home = f
    if (home) home.push(p)
    else all.push([p])
  }
  return all
}
// Where a slow one had no time to answer and another one did, nobody knows, and then nobody can be certain either. Only
// those count who are still together in the end.
const isUnknown = (same) =>
  same.some(
    (p) =>
      [...p.weary].some((id) => same.some((o) => o.answered.has(id))) ||
      [...p.late].some((id) => same.some((o) => !o.late.has(id))),
  )

// Families that say the same, and only differ in what kind of thing they hand back.
function inWords(families) {
  const out = []
  for (const f of families) {
    const [p] = f
    const same = ([o]) => p.lines.every((l, i) => l === o.lines[i] || isSilent(p, i) || isSilent(o, i))
    const home = out.findIndex(same)
    if (home < 0) out.push(f)
    else out[home] = [...out[home], ...f]
  }
  return out
}

const person = (k, fn, m, text) => ({
  ks: [k],
  sorts: [], // see nature()
  fn,
  m,
  text,
  heard: [], // sets of questions, as JSON
  used: new Set(), // the words and numbers that went into questions with types, as JSON
  answered: new Set(), // and nobody gets a point for the same one twice
  weary: new Set(), // the ones it had no time for
  late: new Set(), // and the ones of another year
  common: 0,
  seen: new Map(),
  rang: new Map(), // answers where it called somebody -> [question, how often]
  later: false, // hands back a promise
  acts: false, // hands back something with methods of its own
  said: new Map(),
  own: new Set(),
  ownCount: 0,
  strange: [], // questions where it did not just hand back what it got
  whole: null,
  blind: 0,
  cost: 0, // steps, for so many questions
  count: 0,
  ran: new Map(), // file number -> the spots in its code and its helpers' that were reached
  tables: new Map(), // where something was looked up -> which entries came up, see swaps()
})
// Opens the functions of a group. Whoever does not load is reported and left out.
async function gather(group, at) {
  const people = []
  for (const [k, m] of group.members.entries()) {
    say({ at, sub: k })
    const fn = await open(m)
    if (fn) {
      // Letter for letter the same, down to the same helpers and types: one of them can answer for the others.
      const text = wording(fn)
      const twin = people.find((p) => p.text === text && p.m.kin === m.kin)
      if (twin) twin.ks.push(k)
      else people.push({ ...person(k, fn, m, text), open: isOpen(m.own ?? group.need) })
    } else say({ i: at, lost: k })
  }
  blindSpots()
  return people
}
// A function is only asked what its own types allow. own: the shapes of its parameters, when they are not
// simply the ones the group shares.
const accepts = ({ own, rest }, q, bare) => {
  if (!own) return true
  if (rest) return q.every((v, i) => fits(i < own.length - 1 ? own[i] : own.at(-1).of, v))
  return q.length <= own.length && q.every((v, i) => fits(own[i], v) || (bare && own[i].g && isMissing(v)))
}
const isMissing = (v) => v === null || v?.$u === 1
// if (done) done(x), and just done(x). Without types nobody has promised that there is a done. So when somebody asks
// whether it is there, all those who say the same and have no types either are asked without it (question.bare).
function withoutIt(group, part) {
  const shapes = part.map((p) => p.m.own ?? group.need)
  const spots = [...group.need.keys()].filter(
    (i) => shapes.some((s) => s[i]?.o || s[i]?.z) && shapes.some((s) => s[i]?.g && !(s[i].o && s[i].z)),
  )
  if (!spots.length) return []
  const some = take(distinct([...part[0].seen.values()].map((x) => x.asked[0])), 12)
  return spots.flatMap((i) =>
    some.flatMap((q) => [{ $u: 1 }, null].map((v) => ({ ...ready(q.with(i, v)), bare: true }))),
  )
}
// Asks one function a list of questions. False if it is too slow to finish. common(i): whether everybody in the
// group gets question i. Only those count as evidence that the group has something to say.
async function interview(p, list, at, common, numbers) {
  say({ at, sub: p.ks[0] })
  say({ alive: 1 }) // it is loaded already, so silence now means that a question hangs
  const tired = budget(400_000_000, 100_000)
  const spared = modest(p.fn, numbers)
  const from = steps()
  await breath()
  takeMarks()
  p.lines = []
  p.sorts = []
  p.barred = new Set()
  p.tired = new Set() // questions it had no time for
  mendGlobals() // what somebody else has left there is not its fault
  let often = 0
  let twice = 0
  openly = p.open
  sameDice()
  for (const [i, question] of list.entries()) {
    if (i % 1000 === 999) {
      travel(HOME)
      await breath()
    }
    travel(question.later ?? (job.kind === 'cross' && i % 2 ? AWAY : HOME))
    if (tired()) {
      say({ note: `cross: too much work for ${p.fn.name}` })
      hurry()
      travel(HOME)
      return false
    }
    if (!accepts(p.m, question.q, question.bare)) {
      p.barred.add(i)
      p.lines.push('')
      p.sorts.push('')
      if (question.instead) tick(p, question.instead)
      continue
    }
    let spare = spared(question)
    if (spare instanceof Later) spare = await spare
    let a = spare ? null : answer(p.fn, question, true, p.m.stirs)
    if (a instanceof Later) a = await a
    // The same question again gives another thing, unless it hands out one that it keeps: this.settings = DEFAULTS.
    if (a && twice < 6 && !a.r.later && !a.r.left && !question.later && (isThing(a.r.o) || a.changed)) {
      twice++
      const b = answer(p.fn, question, true)
      if (b && !(b instanceof Later)) a.sort += kept(a, b)
      else if (b) await b
    }
    if (spare || (!a && wasTired())) {
      p.tired.add(i)
      // Whoever has answered it before, when there was more time, does not have to do it again.
      if (question.later) p.late.add(i + ' ' + idOf(question))
      else if (!p.answered.has(idOf(question))) p.weary.add(idOf(question))
    }
    if (!a && !spare && wasTired()) hurry(++often)
    if (!a) {
      p.lines.push('-')
      p.sorts.push('')
      continue
    }
    p.lines.push(brief(a.line))
    p.sorts.push(a.sort)
    // What the clock says is nothing that a function knows, and it takes more than a few hours to see it from all sides.
    if (question.later) continue
    p.answered.add(idOf(question))
    p.weary.delete(idOf(question))
    for (const place of cameUp()) remember(p, place, question.q)
    if (question.instead) tick(p, question.instead)
    if (!common(i)) continue
    p.common++
    if (!a.r.e) p.returned = true
    const text = brief(a.text)
    if (a.r.later) p.later = true
    if (!p.acts && text.includes('"$m":')) p.acts = true
    if ((a.said.length || a.r.later) && p.rang.size < 600 && !p.rang.has(text))
      p.rang.set(text, [question.q, a.said.length])
    const known = p.seen.get(text)
    if (!known) p.seen.set(text, { n: 1, asked: [question.q] })
    // Yes and no are given for many different reasons, so more examples are kept when there are few answers.
    else if (++known.n && known.asked.length < (p.seen.size < 8 ? 80 : 4)) known.asked.push(question.q)
    // An error of the JavaScript engine only says that a function did not expect the question.
    if (!a.r.e || byHand(a.r.e)) {
      p.said.set(text, (p.said.get(text) ?? 0) + 1)
      if (a.r.e || a.text !== (question.first ??= asGiven(() => firstOf(question))[0])) {
        p.ownCount++
        if (p.strange.length < 60 && !p.own.has(text)) p.strange.push(question.q)
        p.own.add(text)
      }
    }
    if (a.r.e) p.whole = []
    else if (!p.whole || p.whole.length) {
      const fresh = afresh(() => makeAll(question))
      const isIt = (path) => path.length && aside(() => write(reach(fresh, path)))[0] === a.text
      p.whole = (p.whole ?? pieces(fresh, [], 0, [])).filter(isIt)
    }
  }
  openly = true
  hurry()
  travel(HOME)
  p.cost += steps() - from
  p.count += list.length
  p.print = print(p.lines, p.sorts)
  for (const [file, spots] of list[0]?.later ? [] : takeMarks()) {
    const all = p.ran.get(file) ?? p.ran.set(file, new Set()).get(file)
    spots.forEach((n, k) => n && all.add(k))
  }
  p.blind += blindSpots()
  // It changed something of JavaScript's own, or left something for everybody. Nobody knows what that did to its answers.
  if ([mend(), mendGlobals()].some(Boolean)) p.blind++
  say({ at, sub: p.ks[0] }) // what follows is our own work, and that may take a while
  return true
}
async function interviews(part, list, at) {
  const picky = part.filter((p) => p.m.own)
  const known = new Map()
  const common = (i) =>
    known.get(i) ??
    known
      .set(
        i,
        picky.every((p) => accepts(p.m, list[i].q, list[i].bare)),
      )
      .get(i)
  const numbers = pooled(part, 'numbers', Infinity)
  const all = []
  for (const p of part) if (await interview(p, list, at, common, numbers)) all.push(p)
  return families(all)
}
const pooled = (part, what, max) => take(distinct(part.flatMap((p) => p.m[what] ?? [])), max)
// What only some of a group know: one of them mentions .json5, the others do not. If they differ at all, then there.
function odd(part, what, max) {
  const lists = part.map((p) => new Set(p.m[what]))
  return take(
    pooled(part, what, Infinity).filter((x) => !lists.every((l) => l.has(x))),
    max,
  )
}
const oddFirst = (part, what, max) =>
  distinct([...odd(part, what, max), ...pooled(part, what, max)]).slice(0, max)
// What goes into the questions about typed objects.
const theirs = (part) => ({
  words: oddFirst(part, 'words', 60),
  numbers: oddFirst(part, 'nums', 40),
  times: oddFirst(part, 'times', 20),
  edges: oddFirst(part, 'numbers', 10),
  props: oddFirst(part, 'props', 8),
  pairs: pairsOf(part),
  // For whatever a callback hands back, see replying() in shapes.mjs.
  texts: oddFirst(part, 'texts', 600),
  sums: oddFirst(part, 'sums', 300),
  unfold: (part[0].m.unfold ?? []).map(([path], i) => [
    path,
    take(distinct(part.flatMap((p) => p.m.unfold[i][1])), 2500),
  ]),
})
// Sixty words are what goes into one list of questions. None of the others may be left out either, so there is another
// list with the next sixty, until there are none.
function further(part) {
  const { used } = part[0]
  const next = (what, max) =>
    oddFirst(part, what, Infinity)
      .filter((x) => !used.has(JSON.stringify(x)))
      .slice(0, max)
  const words = next('words', 60)
  const numbers = next('nums', 40)
  return words.length + numbers.length ? { ...theirs(part), words, numbers } : null
}
const use = (part, { words, numbers }) => {
  for (const p of part) for (const x of [...words, ...numbers]) p.used.add(JSON.stringify(x))
}
// { type: ['image', 'text'] }: what the properties are compared with.
function pairsOf(part) {
  const all = {}
  for (const p of part)
    for (const [name, values] of Object.entries(p.m.pairs ?? {}))
      all[name] = [...new Set([...(Object.hasOwn(all, name) ? all[name] : []), ...values])]
  return all
}
// The lists of optional parameters that somebody in the group takes.
const variantsOf = (group, part) =>
  distinct(part.filter((p) => p.m.own && !p.m.rest).map((p) => p.m.own.slice(group.need.length))).filter(
    (v) => v.length,
  )
// Everything some functions know. What only they know, and not everybody in the group, comes up more often.
const knowledge = (who, part) => {
  const known = (what, max) => new Set(pooled(who, what, max).map((x) => JSON.stringify(x)))
  const own = (what, max) => {
    const mine = known(what, Infinity)
    return odd(part, what, Infinity)
      .filter((x) => mine.has(JSON.stringify(x)))
      .slice(0, max)
  }
  return {
    words: pooled(who, 'words', 300),
    chars: pooled(who, 'chars', 200),
    numbers: pooled(who, 'numbers', 60),
    small: pooled(who, 'small', 6),
    props: pooled(who, 'props', 40),
    seps: pooled(who, 'seps', 6),
    holed: pooled(who, 'holed', 60),
    pairs: pairsOf(who),
    fulls: distinct(who.flatMap((p) => p.m.fulls)).slice(0, 16),
    odd: {
      words: own('words', 300),
      chars: own('chars', 200),
      numbers: own('numbers', 60),
      props: own('props', 40),
    },
  }
}
function exam(group, part, size) {
  const longest = Math.max(...part.map((p) => p.m.names.length))
  const variants = variantsOf(group, part)
  const seed = job.seed + digest().update(JSON.stringify(group.need)).digest().readUInt32LE(0)
  const shared = {
    globals: pooled(part, 'globals', 30),
    flats: pooled(part, 'flats', 6),
    names: Array.from({ length: longest }, (_, i) => distinct(part.map((p) => p.m.names[i])).filter(Boolean)),
  }
  // Two words from the same function belong together, and among the words of twenty functions they would never meet.
  // So the functions take turns, and each question is made from what one of them knows, and within the types of that
  // one: what may be missing for one may not for another. Now and then from everything, and for all of them.
  const types = (p) =>
    p.m.own && !group.rest ? group.need.map((s, i) => (p.m.own[i] ? meet(s, p.m.own[i]) : s)) : group.need
  const strict = part.map(types).reduce((a, b) => a.map((s, i) => meet(s, b[i])))
  const voices = distinct(part.map((p) => [knowledge([p], part), types(p)])).slice(0, 23)
  if (voices.length > 1) voices.push([knowledge(part, part), strict])
  const dreams = voices.map(([v, need], i) =>
    dreamer({ need, variants, rest: group.rest }, { ...v, ...shared }, seed + i * 7919),
  )
  let turn = 0
  // What lies too deep cannot be looked into, neither in the question nor in an answer that has it inside.
  const dream = () => {
    let q
    for (let tries = 0; tries < 4 && (!q || deep(q) || nowhere(q)); tries++)
      q = dreams[turn++ % dreams.length]()
    return q
  }
  return affordable(upTo(Math.max(size, voices.length * 120), dream)).map(ready)
}

// The questions that got an unusual answer. A function that hands most things back as they are gives a new answer every
// time. There the unusual ones are those where it did something.
function unusual(p, max) {
  if (p.strange.length && p.ownCount < p.common * 0.3) return p.strange
  const rare = [...p.seen.values()].sort((a, b) => a.n - b.n)
  return take(rare.slice(0, max), 150).flatMap((x) => x.asked)
}

// Rare answers show where a function changes its mind. Questions right next to those are the hardest ones.
function around(group, part, size, round) {
  const [p] = part
  const seeds = unusual(p, 600)
  if (!seeds.length) return []
  const nudge = nudger(
    oddFirst(part, 'words', 100),
    pooled([p], 'small', 6),
    job.seed +
      digest()
        .update(JSON.stringify(group.need) + round)
        .digest()
        .readUInt32LE(0),
    pooled(part, 'globals', 30).includes('NaN'),
  )
  const out = []
  for (let i = 0; i < size * 2 && out.length < size; i++) {
    const q = nudge(seeds[i % seeds.length])
    if (!nowhere(q) && (group.rest || group.need.every((s, j) => fits(s, q[j])))) out.push(q)
  }
  return affordable(out).map(ready)
}

// ---- Tables. CODES.has(code) says yes as soon as one of twelve codes has come up. The other eleven may be different
// ones in the other function. So each of them takes the place that the first one had in the question.
const MANY = 600
const placeId = ({ f, k }) => f + ':' + k
const isWhole = (v, was) => v === was || (typeof v === 'number' && String(v) === was)
// how: 0 where a value is the entry and nothing else, 1 where the name of a property is, 2 where a text has it inside.
function put(v, was, now, how) {
  if (how === 0 && isWhole(v, was))
    return typeof v === 'number' && now !== '' && Number.isFinite(Number(now)) ? Number(now) : now
  if (typeof v === 'string' && how === 2) {
    const at = v.includes(was)
      ? was
      : v.toLowerCase().includes(was)
        ? v.slice(v.toLowerCase().indexOf(was)).slice(0, was.length)
        : null
    return at ? v.replaceAll(at, () => now) : v
  }
  if (!isThing(v)) return v
  if (Array.isArray(v)) return v.map((x) => put(x, was, now, how))
  const keys = Object.keys(v)
  if (/^\$(?!err|map|set)/.test(keys[0] ?? '')) return v
  return Object.fromEntries(
    keys.map((k) => [how === 1 && k === was ? String(now) : k, put(v[k], was, now, how)]),
  )
}
const HOLE = '\u0000'
// Where the entry is in the question: which part of it, and how it is put there. An entry can be a word or a number, or
// { id: 'ts', name: 'TypeScript' }.
function whereIs(q, entry) {
  const text = JSON.stringify(q)
  for (const how of [0, 1, 2])
    for (const part of isThing(entry) ? Object.keys(entry) : [null]) {
      const was = part === null ? entry : entry[part]
      if (was === '' || (how === 2 && typeof was !== 'string')) continue
      const form = JSON.stringify(put(q, was, HOLE, how))
      if (form !== text) return { q, part, was, how, form }
    }
  return null
}
function remember(p, place, q) {
  const id = placeId(place)
  if (!p.tables.has(id)) p.tables.set(id, { ...place, done: new Set(), tried: new Map(), by: [] })
  const t = p.tables.get(id)
  if (t.all.length > MANY) return
  for (const n of place.now) {
    t.done.add(n)
    if (t.by.length > 2 || t.done.size === t.all.length) continue
    const at = whereIs(q, t.all[n])
    if (at && !t.by.some((x) => x.form === at.form)) t.by.push(at)
  }
}
// It was in the place of an entry that did come up. Whatever happened then, this entry has had its chance.
const tick = (p, instead) => {
  for (const [id, n] of instead) p.tables.get(id)?.done.add(n)
}
function swaps(group, part) {
  const out = new Map()
  for (const p of part)
    for (const [id, t] of p.tables)
      for (const [n, now] of t.all.entries()) {
        if (out.size > 3000 || t.all.length > MANY) break
        if (t.done.has(n)) continue
        for (const [i, { q, part, was, how }] of t.by.entries()) {
          if (i < (t.tried.get(n) ?? 0)) continue
          t.tried.set(n, i + 1)
          const next = part === null ? now : now[part]
          if (next === undefined) continue
          const other = put(q, was, next, how)
          // The types do not allow this one here.
          if (!accepts(p.m, other) || !(group.rest || group.need.every((s, j) => fits(s, other[j])))) {
            if (how < 2) t.done.add(n)
            continue
          }
          const text = JSON.stringify(other)
          const question = out.get(text) ?? out.set(text, { ...ready(other), instead: [] }).get(text)
          // Not SIZES[i]. That a 6 is in the question somewhere does not mean that i was 6.
          if (how < 2 && !t.numbered) question.instead.push([id, n])
        }
      }
  return [...out.values()]
}

// Some of the questions once more, at another time, and as many different answers as there are.
function inOtherYears({ seen }) {
  const asked = take(distinct([...seen.values()].map((x) => x.asked[0])), TRIPS)
  if (!asked.length) return []
  return Array.from({ length: TRIPS }, (_, i) => ({ ...ready(asked[i % asked.length]), later: inYears(i) }))
}

// And in every mood there is, see live.mjs. What changes when somebody is called is taken from another question about the
// same types. A job that is cancelled may be so because of anybody.
const MANY_MOODS = 24
const OVER = /^(is_?|was_?)?(abort|cancel|clos|stop|dispos|destroy|kill|unmount|terminat)/i
const ENDED = /^(is|was)?(aborted|cancell?ed|closed|stopped|disposed|destroyed|killed|unmounted|terminated)$/i
const kindOf = (v) => (v === null ? 'null' : Array.isArray(v) ? 'list' : typeof v)
function changes(a, b, at = [], out = []) {
  if (!isThing(a)) return out
  const keys = Object.keys(a)
  if (keys[0]?.startsWith('$')) return out
  const other = isThing(b) && Array.isArray(a) === Array.isArray(b) ? b : {}
  // { type: 'text', text } and { type: 'image', url } are two different things.
  const isAlike =
    !Array.isArray(a) &&
    Object.keys(other).length === keys.length &&
    keys.every((k) => Object.hasOwn(other, k) && kindOf(a[k]) === kindOf(other[k]))
  for (const k of keys) {
    if (typeof a[k] === 'boolean' ? OVER.test(k) : ENDED.test(k)) out.push([at, k, a[k], !a[k], true])
    else if (isAlike && /string|number|boolean/.test(typeof a[k]) && a[k] !== other[k])
      out.push([at, k, a[k], other[k]])
    changes(a[k], other[k], [...at, k], out)
  }
  return out
}
function inMoods({ rang, later }) {
  const all = [...rang.values()]
  const often = take(
    all.filter(([, n]) => n > 1),
    MANY_MOODS,
  )
  const asked = distinct([...often, ...take(all, MANY_MOODS)].slice(0, MANY_MOODS).map(([q]) => q))
  const moved = asked.map((q, i) => {
    for (let k = 1; k < asked.length; k++) {
      const list = changes(q, asked[(i + k) % asked.length])
      if (list.some(([, , , , always]) => !always)) return list
    }
    return changes(q, q)
  })
  return MOODS.filter(({ mood }) => later || !(mood.twice || mood.meanwhile)).flatMap((to) =>
    asked.map((q, i) => ({ ...ready(q), later: to, stirs: moved[i] })),
  )
}

// How many random questions a function deserves. Loops hide more than straight code.
const effort = (text) => (job.exam + text.length * 4) * (/\b(for|while)\b|\.reduce\(/.test(text) ? 2 : 1)

// Unless every question is ten thousand steps of work. Two that fill a drawing with lines took 22 seconds each, a third of all
// the time for Excalidraw. Steps are counted, so this is the same on every computer.
const HARDEST = 20_000_000
const FEWEST = 600

// Second round. A group that answered alike is questioned together, about the words and numbers in its own code.
// Whoever answers differently leaves. The rest go on until everybody's own questions have been put to all of
// them, and then sit an exam of random questions.
async function cross(group, at) {
  editedVersions(Boolean(group.any))
  const everybody = await gather(group, at)
  if (!everybody.length) return // none of them could be loaded
  const sig = JSON.stringify({ need: group.need, ...(group.rest && { rest: 1 }) })
  // The questions about a few functions, and whether some had to be left out for lack of room.
  const about = (part) => {
    const words = pooled(part, 'words', Infinity).length
    const numbers = pooled(part, 'nums', Infinity).length
    const more = theirs(part)
    const all = group.simple ? pooled(part, 'probes', Infinity) : []
    const must = group.simple ? pooled(part, 'must', Infinity).slice(0, 6000) : []
    return {
      more,
      cut: group.simple ? all.length > 1800 : words > 60 || numbers > 40,
      list: group.simple
        ? [...distinct([...must, ...take(all, 1800)]).map(ready), ...optional(part, more)]
        : [...askList(sig, job.max, more), ...optional(part, more)],
    }
  }
  // The questions that also fill what may be left out.
  const optional = (part, more) =>
    variantsOf(group, part).flatMap((v) =>
      askList(JSON.stringify({ need: group.need, extra: v }), job.max, more),
    )
  const many = (part) => part.length > 1 || part[0]?.ks.length > 1
  const ask = async (part, list) => {
    const heard = new Set(list.map(idOf))
    for (const p of part) p.heard = [...p.heard, heard]
    const all = await interviews(part, list, at)
    // What sets them apart in a mood is only for whoever asks about just these two.
    if (all.length > 1 && (group.any || !list[0]?.later?.mood))
      await quarrel(all, list, at, group.any, group.need)
    return all.filter(many)
  }

  const start = (part) => {
    const { cut, list, more } = about(part)
    use(part, more)
    for (const p of part) {
      p.started = true
      if (!cut) p.done = true
    }
    return ask(part, group.simple ? [...askList(sig, job.max), ...list] : list)
  }

  let queue = [everybody]
  // A crowd is mostly functions that said "no" to everything in the first round. Alone, with the words from its own
  // code, each gets a chance to say something else. Whoever does not is no use to us. The few questions that made
  // them say something else then go to everybody, and that breaks up the crowd.
  if (everybody.length > 8) {
    const first = []
    const people = []
    const silent = []
    for (const p of everybody) {
      const alone = { ...person(0, p.fn, p.m, p.text), ks: p.ks, open: p.open }
      const own = group.simple
        ? [...p.m.must.slice(0, 1600), ...take(p.m.probes, 600)].map(ready)
        : take(about([p]).list, 400)
      if (!(await interview(alone, [...own, ...exam(group, [p], 500)], at, () => true, p.m.numbers))) continue
      if (alone.said.size < 2 && alone.seen.size < 3) {
        silent.push(alone)
        continue
      }
      first.push(...unusual(alone, 6).slice(0, 6))
      people.push(p)
    }
    // Written the same, letter for letter? Then somebody may still want to know, see inWriting() in lib/cross.mjs.
    for (const same of Map.groupBy(silent, (p) => p.text).values())
      if (many(same))
        say({
          i: at,
          same: same.flatMap((p) => report(p)),
          show: await samples(same, askList(sig, job.max)),
        })
    queue = await ask(people, distinct(first).map(ready))
  }
  while (queue.length) {
    const part = queue.shift()
    if (!part[0].started) {
      queue.push(...(await start(part)))
      continue
    }
    // The questions made from somebody's own words. None of them may be left out, so they come a few thousand at a time.
    if (group.simple) {
      const { heard } = part[0]
      const left = pooled(part, 'must', Infinity).filter((q) => {
        const text = JSON.stringify(q)
        return !heard.some((set) => set.has(text))
      })
      if (left.length) {
        queue.push(...(await ask(part, left.slice(0, 6000).map(ready))))
        continue
      }
    }
    if (part.some((p) => !p.done)) {
      const { cut, list, more } = about(part)
      if (!cut) {
        for (const p of part) p.done = true
        use(part, more)
        queue.push(...(await ask(part, list)))
        continue
      }
      const who = part.find((p) => !p.done)
      const turns = new Set(part.filter((p) => p.done).map((p) => p.text)).size
      if (turns < 6 && isTelling(part[0])) {
        for (const p of part) if (p.text === who.text) p.done = true
        const { list, more } = about([who])
        use(part, more)
        queue.push(...(await ask(part, list)))
        continue
      }
    }
    if (!group.simple) {
      const more = further(part)
      if (more) {
        use(part, more)
        const { heard } = part[0]
        const list = [...askList(sig, job.max, more), ...optional(part, more)]
        queue.push(
          ...(await ask(
            part,
            list.filter((x) => !heard.some((set) => set.has(idOf(x)))),
          )),
        )
        continue
      }
    }
    if (part.length > 1) {
      const list = swaps(group, part)
      if (list.length) {
        queue.push(...(await ask(part, list)))
        continue
      }
    }
    let sitting = [part]
    // Nothing left to compare if all of them are written the same. But if they said "yes" only once or twice so far,
    // then that has to come up more often before it means something.
    if (part.length > 1 || !isTelling(part[0])) {
      // The more there is to a function, the longer its exam.
      const long =
        Math.min(job.exam * 5, Math.max(...part.map((p) => effort(code(p.fn))))) *
        (numbersIn(group.need) > 4 ? 2 : 1)
      const each = Math.max(...part.map((p) => p.cost / (p.count || 1)))
      const size = Math.min(long, Math.max(FEWEST, Math.ceil(HARDEST / each)))
      sitting = await ask(part, exam(group, part, Math.ceil(size / 2)))
      for (const round of [1, 2]) {
        const next = []
        for (const f of sitting)
          next.push(
            ...(f[0].returned && f[0].said.size > 1
              ? await ask(f, around(group, f, Math.ceil(size / 4), round))
              : [f]),
          )
        sitting = next
      }
      // Some tables only open to one of the random questions.
      const whole = []
      while (sitting.length) {
        const f = sitting.shift()
        const list = f.length > 1 ? swaps(group, f) : []
        if (list.length) sitting.push(...(await ask(f, list)))
        else whole.push(f)
      }
      sitting = whole
      for (const last of [(f) => withoutIt(group, f), (f) => inOtherYears(f[0]), (f) => inMoods(f[0])]) {
        const next = []
        for (const f of sitting) {
          const list = f.length > 1 ? last(f) : []
          next.push(...(list.length ? await ask(f, list) : [f]))
        }
        sitting = next
      }
    }
    for (const same of sitting) {
      if (isUnknown(same)) for (const p of same) p.blind++
      // If they are all written the same, then what never ran is the same as well.
      const all = same.flatMap((p) => report(p, same.length > 1, group.any))
      say({ i: at, same: all, show: await samples(same, askList(sig, job.max)) })
    }
  }
}

// Functions that share a name, or most of their text, but not all of their answers: how far apart are they?
async function compare(group, at) {
  const people = await gather(group, at)
  if (!people.length) return
  const sig = JSON.stringify({ need: group.need, ...(group.rest && { rest: 1 }) })
  const own = group.simple
    ? distinct([...pooled(people, 'must', 400), ...take(pooled(people, 'probes', Infinity), 200)]).map(ready)
    : askList(sig, 400, theirs(people))
  const list = [
    ...askList(sig, 160),
    ...(group.ask ?? []).map(ready),
    ...own,
    ...exam(group, people, job.exam),
  ]
  const all = await interviews(people, list, at)
  if (all.length > 1) await quarrel(all, list, at, false, group.need)
}

// The code itself, without its own name.
function wording(fn) {
  const text = code(fn)
  // Only where it is the function itself. clear(view) calls view.clear(), and cancel(view) calls view.cancel().
  const own = fn.name && new RegExp(`(?<![\\w$.'"\`-])${fn.name.replaceAll('$', '\\$')}(?=\\s*\\()`, 'g')
  return digest()
    .update(own ? text.replaceAll(own, '_') : text)
    .digest('base64')
    .slice(0, 16)
}
const isTelling = (p) => {
  // Answering "no" to everything, only ever throwing, or handing back the input or a piece of it proves nothing.
  if (!p.returned || p.whole?.length) return false
  const counts = [...p.said.values()]
  const rare = counts.reduce((a, b) => a + b, 0) - Math.max(0, ...counts)
  return (counts.length >= 3 || (counts.length === 2 && rare >= 4)) && (p.own.size >= 3 || p.ownCount >= 4)
}
const report = (p, withSpots, any) => {
  const telling = isTelling(p)
  for (const t of p.tables.values()) if (t.done.size === t.all.length) p.ran.get(t.f)?.add(t.k)
  const ran =
    withSpots && (telling || any) && Object.fromEntries([...p.ran].map(([file, spots]) => [file, [...spots]]))
  return p.ks.map((k, i) => ({
    k,
    n: p.answered.size,
    text: p.text,
    telling,
    // The same thing to every question, or nothing at all.
    ...((p.said.size < 2 || !p.returned) && { quiet: true }),
    ...(p.blind && { blind: p.blind }),
    ...(p.acts && { acts: true }),
    ...(ran && (i ? { like: p.ks[0] } : { ran })),
  }))
}

// How hard a question is on the eye. Short and ordinary ones are shown first.
const PLAIN = [
  '["Hello world"]',
  '["hello"]',
  '[" hello "]',
  '[""]',
  '["Đà Nẵng"]',
  '[[]]',
  '[{"a":1}]',
  '[null]',
  '[42]',
  '[1000]',
  '[90000]',
]
// Marks without a letter under them, and blanks that are not the one on the keyboard.
const HARD_TO_SEE = /[\u00a0\u00ad\u0300-\u036f\u1680\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\ufeff]/
// "1,234" is something people write. ",11," is not, and "x,11" is not either.
const ORDINARY = new Set(strs)
const EDGY = /^[^\p{L}\d]|[^\p{L}\d]$/u
function cost({ q }) {
  const s = JSON.stringify(q)
  if (PLAIN.includes(s)) return 0
  let n = s.length / 15 + 0.5 + (s.match(/""/g)?.length ?? 0) * 2
  if (/"\$(map|set|re|fn|cb|hole|sym|big|foo|bytes|buf|str|bare|loop|same)"/.test(s)) n += 5
  if (/[<>`\\{}]{2}|\\/.test(s)) n += 2
  if (HARD_TO_SEE.test(s)) n += 2
  if (/\d\.\d{3}|\d{7}/.test(s)) n += 2
  if (/\de[+-]?\d|[^\u0000-\u024f\u1e00-\u1eff]|[\u0130\u0131]/.test(s)) n += 1.5
  const texts = q.filter((v) => typeof v === 'string')
  if (texts.some((v) => EDGY.test(v) && !ORDINARY.has(v))) n += 1
  if (texts.length && texts.every((v) => ORDINARY.has(v))) n -= 0.5
  return n
}
const CUT = 240
const inShort = (a, room = CUT, sort = false) => {
  const cut = (s) => (s.length > room ? s.slice(0, room) + '…' : s)
  return {
    ...(a.r.e ? { e: cut(a.out.slice(2)) } : { v: cut(a.out) }),
    ...(a.r.later && { later: 1 }),
    ...(a.plus && { plus: cut(a.plus) }),
    ...(a.last && { last: cut(a.last) }),
    ...(a.changed && { now: cut(write(a.args)) }),
    ...(a.wrote.length && { wrote: cut(write(a.wrote[0])) }),
    ...(a.said.length && { calls: cut(a.was ?? write(a.said.slice(0, 5))) }),
    ...(a.rang?.names.length && { by: a.rang.names.join() }),
    ...(a.r.early !== undefined && { early: a.r.early }),
    ...(a.lost && { lost: cut(a.lost[0]) }),
    ...(sort && a.sort && { sort: a.sort }),
  }
}
const spell = (p, question, ...how) =>
  once(answer(p.fn, question, true, p.m.stirs), (a) => (a ? inShort(a, ...how) : null))
// A few questions and answers that give an idea of what a function does. iso("hello") is "hello" and iso(42) is 42, but
// it was written for dates. So at most two of them just hand back what they got, if there is anything else to show.
// p speaks for all of them, so it is only about what every one of them could be asked.
async function samples(same, list) {
  const [p] = same
  const seen = new Set()
  const out = []
  const spare = []
  let echoes = 0
  sameDice()
  const easy = list
    .filter((x) => same.every((o) => accepts(o.m, x.q)))
    .map((x, i) => [cost(x), i, x])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
  for (const [, , x] of easy.slice(0, 80)) {
    let a = answer(p.fn, x, true, p.m.stirs)
    if (a instanceof Later) a = await a
    if (!a) continue
    const says = inShort(a)
    if ((says.e && out.length) || (says.v?.length ?? 0) > 90) continue
    const key = JSON.stringify(says)
    if (seen.has(key)) continue
    seen.add(key)
    const echo = !a.r.e && !a.changed && a.args.some((v) => Object.is(v, a.r.o))
    ;(echo && ++echoes > 2 ? spare : out).push([x.q, says])
    if (out.length === 4) break
  }
  blindSpots()
  return [...out, ...spare].slice(0, 4)
}
// Asked the same thing twice, does it say something else? A counter does, or dice of its own. What sets two of
// those apart is not the question.
const moody = async (p, list) => {
  for (const question of list) {
    const said = []
    for (let i = 0; i < 2; i++) {
      sameDice()
      const a = spell(p, question)
      said.push(JSON.stringify(a instanceof Later ? await a : a))
    }
    if (said[0] !== said[1]) return true
  }
  return false
}
// Functions that agree on most questions but not on all of them. Those that only share a name go their own way.
async function quarrel(families, list, at, any, need) {
  // Who hands back a copy and who the thing itself only matters when somebody asks about just these two.
  const all = any ? families : inWords(families)
  if (all.length < 2) return
  const reps = all.slice(0, 8).map((f) => f[0])
  const twice = new Set()
  const asked = [...list.entries()].filter(([i, { q, later }]) => {
    if (reps.some((p) => p.barred.has(i) || p.lines[i] === '-')) return false
    const id = JSON.stringify([q, later])
    return !twice.has(id) && twice.add(id)
  })
  if (!asked.length) return
  const w = witness(
    asked.map(([, { q }]) => q),
    reps.map((p) => asked.map(([i]) => p.lines[i])),
  )
  const questions = asked.map(([, question]) => question)
  const sorts = any && reps.map((p) => asked.map(([i]) => p.sorts[i]))
  const parts = any ? [{ who: reps.map((_, k) => k), luck: 1, said: 1 }] : related(w)
  for (const { who, luck, said } of parts) {
    if (who.length < 2) continue
    const sides = who.map((k) => ({ k, p: reps[k], ks: all[k].flatMap((p) => p.ks) }))
    await differ(sides, w, questions, { at, sorts, need, luck, said })
  }
}
// 6e+25 against 6.000000000000001e+25 is only worth showing when there is nothing else.
const isRounding = (words) => {
  const [first, ...rest] = words.map(Number)
  return Number.isFinite(first) && rest.every((n) => Math.abs(n - first) <= Math.abs(first) * 1e-9)
}
// Shows where they part ways, with the questions that show it best.
async function differ(sides, w, questions, { at, sorts, need, luck, said }) {
  const reps = sides.map((x) => x.p)
  let same = 0
  const over = {} // how often in which way
  const splits = []
  for (const [i, question] of questions.entries()) {
    const words = sides.map(({ k }) => w.lines[k][i])
    const lines = sorts ? words.map((l, n) => `${l} ${sorts[sides[n].k][i]}`) : words
    if (new Set(lines).size === 1) {
      same++
      continue
    }
    const ways = new Set()
    for (let b = 1; b < sides.length; b++)
      for (let a = 0; a < b; a++)
        if (words[a] !== words[b])
          ways.add(difference(w, i, sides[a].k, sides[b].k, need, sides[a].p.m.names))
    const minor = [...ways].every((x) => MINOR.has(x))
    const main = [...ways].filter((x) => minor || !MINOR.has(x)).sort()
    for (const x of main) over[x] = (over[x] ?? 0) + 1
    splits.push({
      question,
      lines,
      ways: main.join(),
      cost:
        cost(question) +
        Math.max(...lines.map((l) => l.length)) / 40 +
        (minor ? 3 : 0) +
        // 1.5 against 15 says more than 1.5 against null.
        (words.some(isNothing) ? 0.7 : 0) +
        (isRounding(words) ? 1e5 : 0) +
        // A copy instead of the thing itself is only worth showing when there is nothing else.
        (new Set(words).size === 1 ? 1e6 : 0),
    })
  }
  if (!splits.length || (same < questions.length / 10 && !sorts)) return
  const first = splits.slice(0, 12).map((s) => s.question)
  if (!sorts) for (const p of reps) if (await moody(p, first)) return
  const on = first.map((x) => x.q)
  const show = []
  const told = new Set() // pairs already shown to differ
  const shown = new Set() // in which ways
  let spare = null
  let vain = 0
  while (show.length < 3 && splits.length) {
    const news = (s) => {
      let n = 0
      for (let a = 0; a < reps.length; a++)
        for (let b = 0; b < a; b++) if (s.lines[a] !== s.lines[b] && !told.has(a + ',' + b)) n++
      return n
    }
    let best = null
    for (const s of splits) {
      const n = news(s)
      if (!best || n > best.n || (n === best.n && s.cost < best.s.cost)) best = { n, s }
    }
    if (!best.n && show.length) {
      // Everybody has been told apart. Do they also differ in another way? If not, one more plain example does no harm.
      const others = splits.filter((s) => !shown.has(s.ways))
      if (!others.length && show.length > 1) break
      best = { n: 0, s: (others.length ? others : splits).reduce((a, b) => (b.cost < a.cost ? b : a)) }
      if (!others.length) splits.length = 0
    }
    const { s } = best
    if (splits.length) splits.splice(splits.indexOf(s), 1)
    const says = await answers(reps, s.question, Boolean(sorts))
    if (!says.apart) {
      // Asked on its own, everybody says the same. It takes dice for that, or a function that remembers something.
      spare ??= [s.question.q, says.list]
      if (++vain > 40) break
      continue
    }
    shown.add(s.ways)
    for (let a = 0; a < reps.length; a++)
      for (let b = 0; b < a; b++) if (s.lines[a] !== s.lines[b]) told.add(a + ',' + b)
    show.push([s.question.q, says.list])
  }
  blindSpots()
  if (!show.length && spare && sorts) show.push(spare)
  if (!show.length) return
  say({
    i: at,
    apart: sides.map((x) => x.ks),
    telling: reps.map(isTelling),
    of: questions.length,
    same,
    over,
    luck: Math.round(luck * 100),
    said: Math.round(said * 100),
    show,
    on: [...on, ...show.map(([q]) => q)],
  })
}

// Long answers are cut, but not the part in which they differ.
function trim(says) {
  for (const k of ['v', 'e', 'plus', 'last', 'now', 'calls', 'lost']) {
    const texts = says.map((a) => a[k]).filter((t) => t !== undefined)
    if (!texts.some((t) => t.length > CUT)) continue
    let at = 0
    while (texts.length > 1 && texts.every((t) => at < t.length && t[at] === texts[0][at])) at++
    const from = at < CUT - 80 || at === texts[0].length ? 0 : at - 40
    for (const a of says)
      if (a[k]?.length > from + CUT || from)
        a[k] =
          a[k] && (from ? '…' : '') + a[k].slice(from, from + CUT) + (a[k].length > from + CUT ? '…' : '')
  }
  return says
}
// What everybody says to one question. If they only differ on another computer or at another time, then that is said
// along with it.
async function answers(reps, question, sorts) {
  let home
  for (const [place, note] of [
    [HOME, {}],
    [{ ...HOME, language: AWAY.language }, { tr: 1 }],
    [{ ...HOME, windows: true }, { win: 1 }],
    [AWAY, { tr: 1, win: 1 }],
    ...(question.later
      ? [[question.later, question.later.mood ? { md: question.later.mood.as } : { yr: 1 }]]
      : []),
  ]) {
    travel(place)
    const says = []
    for (const p of reps) {
      sameDice()
      const a = spell(p, question, 20_000, sorts)
      says.push(a instanceof Later ? await a : a)
    }
    travel(HOME)
    if (new Set(says.map((a) => JSON.stringify(a))).size > 1)
      return { apart: true, list: trim(says.map((a) => ({ ...a, ...note }))) }
    home ??= says
  }
  return { apart: false, list: trim(home.map((a) => ({ ...a }))) }
}

// One question for one function.
async function find(item) {
  const fn = await open(item)
  if (!fn) return null
  let a = answer(fn, ready(item.q), false)
  if (a instanceof Later) a = await a
  return a && !a.r.later && !a.r.e ? { out: a.out } : null
}

const work = { survey, cross, compare, find }[job.kind]
for (let i = 0; i < job.items.length; i++) {
  await breath()
  say({ at: i })
  const r = await work(job.items[i], i)
  if (r) say({ i, ...r })
}
finish()
