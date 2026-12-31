// Makes questions out of shapes (see lib/types.mjs). The same shapes always give the same questions.
import { NOW, PATTERNS, WAYS } from './values.mjs'
import { P, simple } from './simple.mjs'

const DAY = 86400000
const DATES = [
  { $date: NOW - DAY },
  { $date: NOW },
  { $date: NOW - 3600000 },
  { $date: Date.UTC(2024, 1, 29) },
  { $date: NOW + 3 * DAY },
]
const LONG =
  'The quick brown fox jumps over the lazy dog while the team ships another release on Friday afternoon, '.repeat(
    3,
  )
const TEXT = [
  'Hello world',
  '',
  ' ',
  'a',
  'Đà Nẵng',
  ' padded ',
  'hello-world_v2',
  '42',
  'C++ & "C"',
  'line one\nline two',
  '🎉 Launch party',
  LONG,
  '<b>x</b>',
  'a,b;c',
  '0',
  'true',
]
// A property's name says a lot about what goes in it.
const TEXT_BY_NAME = [
  [/e-?mail/i, ['user@example.com', 'First.Last+tag@Example.co.uk', 'nobody']],
  [
    /(url|uri|href|link|endpoint|origin)$/i,
    ['https://example.com/path?q=1#h', 'http://localhost:3000', 'example.com', '/relative/path'],
  ],
  [
    /(path|file|filename|dir|directory|cwd|folder)$/i,
    ['src/index.ts', '/home/dat/file.tar.gz', 'C:\\Users\\dat\\a.txt', 'a/b/', '../up'],
  ],
  [
    /(At|Date|Time|timestamp|date|time)$/,
    [
      '2026-12-25T10:00:00.000Z',
      '2026-12-24',
      '2026-12-25T11:59:20.000Z',
      '2026-12-25T11:15:00.000Z',
      '2020-01-01T00:00:00+07:00',
      'not a date',
    ],
  ],
  [/(id|key|slug|token|name)$/i, ['id_123', 'ID-456', 'some name', '550e8400-e29b-41d4-a716-446655440000']],
  [/colou?r$/i, ['#ff0000', '#fff', 'rgb(255, 0, 0)', 'red']],
  [/version$/i, ['1.2.3', 'v2.0.0', '1.0.0-beta.1']],
  [/(json|payload|body|raw|content|text|message)$/i, ['some text', '{"a":1}', '[1,2]', '{bad']],
]
const NUMBER = [10, 0, 1, -1, 2.5, 1000, 999999, 90000, 0.1234, 60, 3]
// What is called like this is a moment.
export const WHEN =
  /(At|Time|timestamp|date|when|since|until|deadline|expir\w*|created|updated|modified)$|(^|_)(exp|iat|nbf|ts|now)$/i
const NUMBER_BY_NAME = [[WHEN, [NOW - DAY, NOW, NOW - 61000, 0, NOW + DAY]]]
const byName = (table, name) => (name && table.find(([re]) => re.test(name))?.[1]) || []
export const textFor = (name) => byName(TEXT_BY_NAME, name)
const OMIT = { $omit: 1 }
const key = (v) => JSON.stringify(v) + (Object.is(v, -0) ? '-' : '')
// A question about a whole session has three hundred parts, and nearly all of them are the very same objects as in the one
// before. So everything gets a number, equal things the same one, and is not looked through again. Writing them down to
// compare them took more time than asking. For an object the number is found by a sum of 53 bits over the numbers of its
// parts. Two that differ in one part never have the same sum.
let count = 0
let plain = new Map() // what is no object -> its number
let sums = new Map()
let numbered = new WeakMap()
const turn = (h, n) => (h << n) | (h >>> (32 - n))
const numberIn = (all, x) => {
  let n = all.get(x)
  if (n === undefined) all.set(x, (n = ++count))
  return n
}
const brief = (v) => {
  // In JSON there is no NaN, and -0 is 0.
  if (v === null || typeof v !== 'object')
    return numberIn(plain, typeof v === 'number' && !Number.isFinite(v) ? null : v)
  let n = numbered.get(v)
  if (n === undefined) {
    const isList = Array.isArray(v)
    let a = isList ? 7 : 11
    let b = isList ? 13 : 17
    for (const k of Object.keys(v)) {
      const name = isList ? 0 : numberIn(plain, k)
      const x = brief(v[k])
      a = Math.imul(turn(Math.imul(turn(a, 5) ^ name, 0x9e3779b1), 5) ^ x, 0x9e3779b1)
      b = Math.imul(turn(Math.imul(turn(b, 13) + name, 0x85ebca6b), 13) + x, 0x85ebca6b)
    }
    n = numberIn(sums, (a >>> 0) * 0x200000 + (b >>> 11))
    numbered.set(v, n)
  }
  return n
}
const uniq = (list) => {
  if (count > 500_000) [count, plain, sums, numbered] = [0, new Map(), new Map(), new WeakMap()]
  const seen = new Set()
  return list.filter((v) => {
    const k = typeof v !== 'number' ? brief(v) : Object.is(v, -0) ? '-0' : `${v}`
    return !seen.has(k) && seen.add(k)
  })
}
export const take = (a, n) =>
  a.length <= n ? a : Array.from({ length: n }, (_, i) => a[Math.floor((i * a.length) / n)])
const hash = (s) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0) % 2147483646
}
const dice = (seed) => {
  let x = seed + 1
  return (n) => {
    x = (x * 48271) % 2147483647
    return x % n
  }
}

// Shapes share their parts, so one that is small in memory can be endless when written out. These two look at
// every part only once: how big a shape is, and a number that is the same for equal shapes.
const parts = (s) => [
  ...(Array.isArray(s.of) ? s.of : s.of ? [s.of] : []),
  ...(s.k ? [s.k] : []),
  ...(s.v?.t ? [s.v] : []),
  ...(s.r ? [s.r] : []),
  ...(s.p ? Object.values(s.p) : []),
]
const sizes = new WeakMap()
export function size(s) {
  if (!sizes.has(s)) sizes.set(s, Math.min(1e9, 1 + parts(s).reduce((n, x) => n + size(x), 0)))
  return sizes.get(s)
}
const numbers = new WeakMap()
const known = new Map()
export function number(s) {
  if (!numbers.has(s)) {
    const text = [
      s.t,
      s.o ?? '',
      s.z ?? '',
      s.w ?? '',
      s.v?.t ? 'v' : JSON.stringify(s.v),
      s.e ?? '',
      s.p ? JSON.stringify(Object.keys(s.p)) : '',
      ...parts(s).map(number),
    ].join('|')
    if (!known.has(text)) known.set(text, known.size)
    numbers.set(s, known.get(text))
  }
  return numbers.get(s)
}

// Ten thousand methods take a user, and each of them got one of its own. What is equal is only there once now, and equal
// means every little flag here: { t: 'none', l: 1 } is a promise that we owe, and { t: 'none' } is nothing.
const met = new Map()
const places = new WeakMap()
export function once(s) {
  if (places.has(s)) return s
  const { c: _, ...x } = s // whether a class made it is nothing we ask about
  const key = { ...x }
  const add = (name, part) => {
    x[name] = part
    key[name] = Array.isArray(part) ? part.map((y) => places.get(y)) : places.get(part)
  }
  if (s.of) add('of', Array.isArray(s.of) ? s.of.map(once) : once(s.of))
  if (s.k) add('k', once(s.k))
  if (s.v?.t) add('v', once(s.v))
  if (s.r) add('r', once(s.r))
  if (s.p) {
    x.p = Object.fromEntries(Object.entries(s.p).map(([k, v]) => [k, once(v)]))
    key.p = Object.entries(x.p).map(([k, v]) => [k, places.get(v)])
  }
  const text = JSON.stringify(key)
  if (!met.has(text)) {
    places.set(x, met.size)
    met.set(text, x)
  }
  return met.get(text)
}

// Sorts what has no order, so that equal shapes are written the same way.
export function tidy(s) {
  const x = { t: s.t }
  if (s.v !== undefined) x.v = s.t === 'map' ? tidy(s.v) : s.v
  if (s.e) x.e = s.e
  if (s.k) x.k = tidy(s.k)
  if (s.r) x.r = tidy(s.r)
  if (s.p)
    x.p = Object.fromEntries(
      Object.keys(s.p)
        .sort()
        .map((k) => [k, tidy(s.p[k])]),
    )
  if (Array.isArray(s.of)) {
    x.of = s.of.map(tidy)
    if (s.t === 'union')
      x.of = x.of
        .map((v) => [JSON.stringify(strip(v)), v])
        .sort((a, b) => (a[0] < b[0] ? -1 : 1))
        .map(([, v]) => v)
  } else if (s.of) x.of = tidy(s.of)
  if (s.o) x.o = 1
  if (s.z) x.z = 1
  if (s.w) x.w = 1
  if (s.l) x.l = 1
  if (s.g) x.g = 1
  return x
}
// The shape without "may be missing" and "may be null".
export function strip({ o: _, z: __, w: ___, l: ____, g: _____, ...x }) {
  if (x.of) x.of = Array.isArray(x.of) ? x.of.map(strip) : strip(x.of)
  if (x.k) x.k = strip(x.k)
  if (x.v?.t) x.v = strip(x.v)
  if (x.r) x.r = strip(x.r)
  if (x.p) x.p = Object.fromEntries(Object.entries(x.p).map(([k, v]) => [k, strip(v)]))
  return x
}
// The widest version of a shape that a whole group shares: a value may be missing if any of them allows it.
export function join(a, b) {
  const x = { ...a }
  if (b.o) x.o = 1
  if (b.z) x.z = 1
  if (b.w) x.w = 1
  if (!b.g) delete x.g
  if (b.r?.l) x.r = { ...a.r, l: 1 }
  if (b.h) x.h = [...(a.h ?? []), ...b.h].slice(0, 80)
  if (Array.isArray(a.of)) x.of = a.of.map((v, i) => join(v, b.of[i]))
  else if (a.of) x.of = join(a.of, b.of)
  if (a.k) x.k = join(a.k, b.k)
  if (a.v?.t) x.v = join(a.v, b.v)
  if (a.p) x.p = Object.fromEntries(Object.entries(a.p).map(([k, v]) => [k, join(v, b.p[k])]))
  return x
}
// The other way round: what both of two shapes allow. They have the same parts, and only differ in what may be
// missing. What the code hopes to find in an open part is kept, because it is worth asking about.
export function meet(a, b) {
  if (a.t !== b.t) return a
  const x = { ...a }
  for (const k of ['o', 'z', 'w']) if (!b[k]) delete x[k]
  if (b.h) x.h = b.h
  if (Array.isArray(a.of)) x.of = a.of.map((v, i) => (b.of[i] ? meet(v, b.of[i]) : v))
  else if (a.of) x.of = meet(a.of, b.of)
  if (a.k) x.k = meet(a.k, b.k)
  if (a.v?.t) x.v = meet(a.v, b.v)
  if (a.p) x.p = Object.fromEntries(Object.entries(a.p).map(([k, v]) => [k, b.p[k] ? meet(v, b.p[k]) : v]))
  return x
}
// Does this shape allow this value? A function is never judged on a question its own types rule out.
const MARK = {
  date: ['$date'],
  error: ['$err'],
  url: ['$url'],
  regexp: ['$re'],
  bytes: ['$bytes'],
  buffer: ['$buf'],
  fn: ['$cb', '$fn'],
}
// Not a list, and not a note like { $date: 0 }, which stands for something else.
const isPlain = (v) => typeof v === 'object' && !Array.isArray(v) && !Object.keys(v)[0]?.startsWith('$')
export function fits(s, v) {
  if (v?.$same) return fits(s, v.is)
  const open = s.t === 'unknown' || s.t === 'none' || s.t === 'hole'
  if (v === undefined || v?.$u || v?.$omit) return open || Boolean(s.o)
  if (v === null) return open || Boolean(s.z)
  if (MARK[s.t]) return MARK[s.t].some((key) => Object.hasOwn(v, key))
  switch (s.t) {
    case 'number':
      return typeof v === 'number' || Boolean(v.$nan || v.$inf)
    case 'string':
      return typeof v === 'string' || Boolean(v.$rep)
    case 'boolean':
      return typeof v === s.t
    case 'lit':
      return v === s.v
    case 'union':
      return s.of.some((x) => fits(x, v))
    case 'array':
      if (Array.isArray(v?.$many)) return v.$many.slice(1).every((x) => fits(s.of, x))
      return Array.isArray(v) && v.every((x) => fits(s.of, x))
    case 'tuple':
      return Array.isArray(v) && s.of.every((x, i) => fits(x, v[i]))
    case 'set':
      return v.$set !== undefined && (!Array.isArray(v.$set) || v.$set.every((x) => fits(s.of, x)))
    case 'map':
      return (
        v.$map !== undefined &&
        (!Array.isArray(v.$map) || v.$map.every(([k, x]) => fits(s.k, k) && fits(s.v, x)))
      )
    case 'record':
      return (
        typeof v === 'object' && Boolean(s.w || (!Array.isArray(v) && !Object.keys(v)[0]?.startsWith('$')))
      )
    case 'dict':
      return isPlain(v) && Object.values(v).every((x) => fits(s.of, x))
    case 'object':
      return isPlain(v) && Object.entries(s.p).every(([k, x]) => fits(x, v[k]))
  }
  return true
}
const plainKind = (s) =>
  s.t === 'array' && /^(string|number|unknown)$/.test(s.of.t) ? `array<${s.of.t}>` : P[s.t] ? s.t : null

// Values for one shape, the most ordinary one first. A dozen places down there want them, for the same shape and with the
// same words from the code, so they are only made once for every list of questions.
const NONE = []
// The pattern for a text. An escaped quote stays one, because that is what people write.
export const plainly = (text) =>
  text
    .slice(0, 40)
    .replace(/[.*+?^${}()|[\]]/g, '\\$&')
    .replace(/\\(?![.*+?^${}()|[\]"'`\\])/g, '\\\\')
const lists = new WeakMap()
const listed = (list) => lists.get(list) ?? lists.set(list, (listed.n = (listed.n ?? 0) + 1)).get(list)
let made = new WeakMap()
// An ordinary object says "Hello world" in every field, and then nobody can tell which of them somebody has read. The
// questions change one field after the other, but what a callback hands back never does. So there every text and every
// number gets to be another one.
export function varied(s, v, used = new Set(), name = '') {
  if (v === null || v === undefined || s === undefined) return v
  const once = (x, next) => {
    while (used.has(x)) x = next(x)
    used.add(x)
    return x
  }
  if (s.t === 'union')
    return varied(
      s.of.find((x) => fits(x, v)),
      v,
      used,
      name,
    )
  if (s.t === 'string' && typeof v === 'string') return v && name ? once(v, (x) => `${x} ${name}`) : v
  if (s.t === 'number' && typeof v === 'number') return Number.isFinite(v) ? once(v, (x) => x + 1) : v
  if (s.t === 'array' && Array.isArray(v)) return v.map((x) => varied(s.of, x, used, name))
  if (s.t === 'object' && typeof v === 'object' && !Object.keys(v)[0]?.startsWith('$'))
    return Object.fromEntries(
      Object.entries(v).map(([k, x]) => [k, Object.hasOwn(s.p, k) ? varied(s.p[k], x, used, k) : x]),
    )
  return v
}
export function values(s, max, { name, words = NONE, numbers = NONE, times = NONE, edges = NONE } = {}) {
  const id = `${max} ${listed(words)} ${listed(numbers)} ${listed(times)} ${listed(edges)} ${name}`
  const there = made.get(s) ?? made.set(s, new Map()).get(s)
  if (!there.has(id)) there.set(id, make(s, max, name, { words, numbers, times, edges }))
  return there.get(id)
}
function make(s, max, name, more) {
  const { words, numbers, times, edges } = more
  const when = name && WHEN.test(name) ? times : times.slice(0, 5)
  let out
  switch (s.t) {
    case 'string':
      out = [
        ...byName(TEXT_BY_NAME, name),
        ...TEXT.slice(0, 3),
        ...when.map((t) => new Date(t).toISOString()),
        ...words,
        ...TEXT.slice(3),
      ]
      break
    case 'number':
      out = [
        ...byName(NUMBER_BY_NAME, name),
        ...NUMBER.slice(0, 4),
        // Many a time is counted in seconds.
        ...when.flatMap((t) => (t % 1000 ? [t] : [t, t / 1000])),
        ...numbers,
        ...NUMBER.slice(4),
      ]
      break
    case 'boolean':
      out = [true, false]
      break
    case 'lit':
      out = [s.v]
      break
    case 'date':
      out = [...DATES, ...times.map((t) => ({ $date: t }))]
      break
    case 'unknown':
    case 'record':
    case 'error':
      out = [
        ...take(P[s.t], Math.min(max, 24)),
        ...take(words, 6),
        ...edges.slice(0, 5).flatMap((n) => [n, n - 1, n + 1]),
      ]
      if (s.t !== 'unknown') out = out.filter((v) => typeof v === 'object')
      if (s.h) out = [s.h[0], ...take(out, 8), ...s.h.slice(1), ...out]
      break
    case 'url':
      out = [
        'https://example.com/path?q=1#h',
        'http://localhost:3000/',
        'https://user:pw@example.com:8080/x/',
        ...take(
          words.filter((w) => typeof w === 'string' && /^[a-z][\w+.-]*:\/\/\S+$/i.test(w) && URL.canParse(w)),
          16,
        ),
      ].map((v) => ({ $url: v }))
      break
    case 'regexp':
      // Quotes and slashes in there matter to whoever writes a pattern down.
      out = [
        ...PATTERNS,
        ...[...take(words, 24), '"', "'", '`', '\\"', '/', 'a>>b'].map((w) => ({
          $re: [plainly(String(w)), ''],
        })),
        // One that somebody has used already, so it goes on from there.
        ...[...take(words, 3), 'a'].map((w) => ({ $re: [plainly(String(w)), 'g', 1] })),
      ]
      break
    case 'bytes':
      out = [
        [1, 2],
        [],
        [0],
        [255, 0, 16],
        [72, 105],
        [226, 130, 172],
        [137, 80, 78, 71, 13, 10],
        [255, 216, 255],
        // "////////" and "++++++++" in base64.
        [255, 255, 255, 255, 255, 255],
        [251, 239, 190, 251, 239, 190],
        // A byte order mark in front. TextDecoder takes it away, Buffer keeps it.
        [239, 187, 191, 97],
      ].map((v) => ({ $bytes: v }))
      // A window on more of them. Whoever looks at bytes.buffer sees the others as well.
      out.splice(2, 0, { $bytes: [1, 2, 3, 4, 5, 6, 7, 8, 9], at: 8 })
      break
    case 'buffer':
      out = ['hello', '', 'Đà Nẵng', [0xff, 0x00], '\ufeffa'].map((v) => ({ $buf: v }))
      break
    case 'fn':
      out = [0, 1, 'throw'].map((k) => ({ $cb: { r: s.r, k } }))
      break
    case 'hole':
    case 'none':
      out = [s.t === 'hole' ? { $hole: 1 } : { $u: 1 }]
      break
    case 'union': {
      const each = s.of.map((x) => values(x, Math.max(2, Math.ceil(max / s.of.length)), { name, ...more }))
      out = []
      for (let i = 0; i < Math.max(...each.map((e) => e.length)); i++)
        for (const e of each) if (i < e.length) out.push(e[i])
      break
    }
    case 'array': {
      const e = values(s.of, Math.max(4, Math.min(max, 40)), more)
      out = [
        [e[0], e[1] ?? e[0], e[2] ?? e[0]],
        [],
        [e[0]],
        [e[0], e[0]],
        [e[1] ?? e[0], e[0]],
        e.slice(0, 8),
        ...e.slice(1).map((v) => [v]),
      ]
      const roll = dice(hash(key(s.of)))
      for (let i = 0; i < Math.min(80, max / 4); i++)
        out.push(Array.from({ length: 2 + roll(3) }, () => e[roll(e.length)]))
      // errors.slice(0, 20): one more than that, and all of the same sort.
      if (max >= 40)
        for (const n of edges.filter((n) => Number.isInteger(n) && n > 7 && n <= 60).slice(0, 3))
          for (const v of e.slice(0, 3)) out.splice(6, 0, Array(n + 1).fill(v))
      break
    }
    case 'tuple':
      out = combine(
        s.of.map((x) => values(x, 8, more)),
        max,
        key(s),
      )
      break
    case 'set':
      out = values({ t: 'array', of: s.of }, Math.min(max, 12), more).map((v) => ({ $set: v }))
      break
    case 'map': {
      const k = uniq(values(s.k, 6, more))
      const v = values(s.v, 6, more)
      out = [3, 0, 1, k.length].map((n) => ({ $map: k.slice(0, n).map((x, i) => [x, v[i % v.length]]) }))
      break
    }
    case 'dict': {
      const v = values(s.of, 10, more)
      const at = (...i) =>
        Object.fromEntries(i.map((n, j) => [['a', 'b', 'c', 'x-y', 'Đ'][j], v[n % v.length]]))
      out = [at(0, 1, 2), {}, at(0), at(1, 0), ...v.slice(1).map((_, i) => at(i + 1)), at(3, 4, 5, 6, 7)]
      break
    }
    case 'object': {
      const names = Object.keys(s.p)
      if (!names.length) out = [{}]
      else {
        const each = names.map((n) =>
          values(s.p[n], Math.max(4, Math.ceil(max / names.length)), { name: n, ...more }),
        )
        const rows = combine(each, max, key(s))
        // As little as the type allows, and then one thing more at a time. People write { title } and not all nine.
        const may = names.flatMap((n, i) => (s.p[n].o ? [i] : []))
        const least = each.map((e, i) => (may.includes(i) ? OMIT : e[0]))
        const thin = may.length > 1 ? [least, ...may.map((i) => least.with(i, each[i][0]))] : []
        // { ...defaults, ...options }: a part that is there with nothing in it is not one that is missing.
        const blank = may.slice(0, 8).flatMap((i) => [rows[0], least].map((row) => row.with(i, { $u: 1 })))
        rows.splice(1, 0, ...thin.slice(0, Math.max(1, Math.floor(max / 4))), ...(max >= 40 ? blank : []))
        out = rows.map((row) => {
          const o = {}
          row.forEach((v, i) => {
            if (v?.$omit !== 1) o[names[i]] = v
          })
          return o
        })
      }
      break
    }
    default:
      out = [{ $hole: 1 }]
  }
  if (s.o) out = [out[0], name ? OMIT : { $u: 1 }, ...out.slice(1)]
  if (s.z) out = [out[0], null, ...out.slice(1)]
  return uniq(out).slice(0, max)
}

// Rows that change one thing at a time from the ordinary row, then rows that change everything at once.
function combine(each, max, seed) {
  const base = each.map((e) => e[0])
  const rows = [base]
  const longest = Math.max(...each.map((e) => e.length))
  for (let i = 1; i < longest; i++)
    each.forEach((e, j) => {
      if (i < e.length) rows.push(base.with(j, e[i]))
    })
  if (each.length === 1) return rows.slice(0, max)
  const mixed = Math.min(
    Math.ceil(max / 3),
    each.reduce((n, e) => Math.min(9999, n * e.length), 1),
  )
  const single = rows.slice(0, Math.max(1, max - mixed)) // the ordinary one always comes first
  const roll = dice(hash(seed))
  for (let i = 0; i < mixed; i++) single.push(each.map((e) => e[roll(e.length)]))
  return single
}

// valueOf(metadata, 'isPinned'): the name of a part is the other parameter. So every name comes up, with a few values,
// and a name that the type does not know with one value of every kind.
const ANY_KIND = [true, false, 5, 'x', null, ['x'], { a: 1 }]
function namesIn(need, more) {
  const [box, name] = [need.findIndex((s) => s.t === 'object'), need.findIndex((s) => s.t === 'string')]
  if (box < 0 || name < 0) return []
  const base = need.map((s) => values(s, 1, more)[0])
  const ask = (k, v) => base.with(box, { ...base[box], [k]: v }).with(name, k)
  return [
    ...Object.entries(need[box].p)
      .slice(0, 40)
      .flatMap(([k, s]) =>
        values(s, 4, { name: k, ...more })
          .filter((v) => v?.$omit !== 1)
          .map((v) => ask(k, v)),
      ),
    ...ANY_KIND.map((v) => ask('more', v)),
  ]
}

// (r * 299 + g * 587 + b * 114) / 1000 > 128: only when all three are 128 it is just that. So every number in the
// question becomes the same one.
const level = (s, v, n) =>
  s.t === 'number'
    ? n
    : !v || typeof v !== 'object' || (/^(array|tuple)$/.test(s.t) && !Array.isArray(v))
      ? v
      : s.t === 'array'
        ? v.map((x) => level(s.of, x, n))
        : s.t === 'tuple'
          ? v.map((x, i) => level(s.of[i], x, n))
          : s.t === 'object'
            ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, s.p[k] ? level(s.p[k], x, n) : x]))
            : v
// Every list with just one thing in it.
const single = (s, name, more) =>
  s.t === 'object'
    ? Object.fromEntries(
        Object.entries(s.p)
          .map(([k, x]) => [k, single(x, k, more)])
          .filter(([, v]) => v?.$omit !== 1),
      )
    : s.t === 'array'
      ? [single(s.of, name, more)]
      : values(s, 1, { name, ...more })[0]
function evenly(need, more) {
  const many = numbersIn(need)
  if (many < 2) return []
  const base = need.map((s) => values(s, 1, more)[0])
  const all = (n, of = base) => need.map((s, i) => level(s, of[i], n))
  // width * height * scale > limit: the others are one, or together they are just that. used / limit * 100 > 90: the
  // other one is a hundred. items.reduce((sum, x) => sum + x.price * x.count, 0) >= 50: one thing for 50.
  const spots = []
  const look = (s, path) => {
    if (s.t === 'number') spots.push(path)
    else if (path.length > 3) return
    else if (s.t === 'object') for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
    else if (s.t === 'array') look(s.of, [...path, 0])
  }
  need.forEach((s, i) => look(s, [i]))
  const alone = need.map((s) => single(s, '', more))
  const rests = [all(1, alone), ...((more.edges ?? []).includes(100) ? [all(100, alone)] : [])]
  const near = [...new Set((more.edges ?? []).flatMap((n) => [n, n - 1, n + 1]))].slice(0, 30)
  return [
    ...more.numbers.slice(0, 24).map((n) => all(n)),
    ...near.flatMap((n) => [
      ...spots.slice(0, 6).flatMap((path) => rests.map((rest) => put(rest, path, n))),
      ...(n > 1 && many < 5 ? [all(n ** (1 / many))] : []),
    ]),
  ]
}

const put = (v, [k, ...rest], x) => {
  const inner = rest.length ? put(v[k] ?? (typeof rest[0] === 'number' ? [] : {}), rest, x) : x
  return !Array.isArray(v) ? { ...v, [k]: inner } : k < v.length ? v.with(k, inner) : [...v, inner]
}
// filter === 'under100' && count < 100: everything there is to choose from, each time with every number of the code and
// with its words. Two choices go together, if that is not too much: kind === 'agent' && target === 'claude'.
function choices(need, more) {
  const base = need.map((s) => values(s, 1, more)[0])
  const few = []
  const others = []
  const look = (s, path) => {
    const all =
      s.t === 'boolean'
        ? [true, false]
        : s.t === 'union' && s.of.every((x) => x.t === 'lit') && s.of.map((x) => x.v)
    if (all) few.push([path, all.slice(0, 12)])
    else if (s.t === 'number' || s.t === 'string') others.push([path, s.t])
    else if (s.t === 'array' && s.of.t === 'number') others.push([path, 'numbers'])
    else if (s.t === 'object' && path.length < 3)
      for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
  }
  need.forEach((s, i) => look(s, [i]))
  const { edges = [], words = [] } = more
  const near = [...new Set([...edges, ...edges.flatMap((n) => [n - 1, n + 1])])].slice(0, 30)
  let sets = [base]
  for (const [path, all] of few.slice(0, 3)) {
    const each = (list) => list.flatMap((q) => all.map((v) => put(q, path, v)))
    sets = sets.length * all.length > 40 ? [...sets, ...each([base])] : each(sets)
  }
  sets.push(...matched(need, more).slice(0, 2))
  if (sets.length < 2) return []
  const all = others.slice(0, 3)
  const room = Math.max(10, Math.floor(2400 / sets.length / Math.max(1, all.length)))
  return sets.flatMap((q) => [
    q,
    ...all.flatMap(([at, kind]) =>
      (kind === 'string' ? take(words, room) : near).map((x) => put(q, at, kind === 'numbers' ? [x] : x)),
    ),
  ])
}
const isOpen = (s) => s.t === 'string' || s.t === 'unknown'
// one.saved === saved && one.detected === detected: there is one in the list, and it is the one that is meant. Which part
// belongs to which parameter is not written anywhere, so they take turns.
function matched(need, more) {
  const texts = ['a1', 'b2', 'c3'].slice(0, need.filter(isOpen).length)
  if (!texts.length) return []
  const turns = texts.flatMap((_, i) => {
    const turn = [...texts.slice(i), ...texts.slice(0, i)]
    return texts.length > 2 ? [turn, turn.toReversed()] : [turn]
  })
  let met = false
  const fill = (s, name, turn) => {
    if (s.t === 'array') return [fill(s.of, name, turn)]
    if (s.t !== 'object') return values(s, 1, { name, ...more })[0]
    let i = 0
    const parts = Object.entries(s.p).map(([k, x]) => {
      if (!isOpen(x)) return [k, fill(x, k, turn)]
      met = true
      return [k, turn[i++ % turn.length]]
    })
    return Object.fromEntries(parts.filter(([, v]) => v?.$omit !== 1))
  }
  const out = turns.map((turn) => {
    let i = 0
    return need.map((s) => (isOpen(s) ? texts[i++ % 3] : fill(s, '', turn)))
  })
  return met ? out : []
}
// ms.find((m) => m.role === role), or findLast(): two in the list are the one that is meant, and differ in the rest.
// logs.filter((x) => x.level === 'error').slice(-20): as many of those as the code says, and one more.
function twins(need, more) {
  const spots = []
  const look = (s, path) => {
    if (s.t === 'array' && s.of.t === 'object') spots.push([path, s])
    else if (s.t === 'object' && path.length < 3)
      for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
  }
  need.forEach((s, i) => look(s, [i]))
  return spots.slice(0, 2).flatMap(([path, s]) => twinsAt(path, s, need, more))
}
const GLUED = {
  nn: [
    [1, 11],
    [11, 1],
  ],
  ss: [
    ['ab', 'c'],
    ['a', 'bc'],
  ],
  ns: [
    [1, '1a'],
    [11, 'a'],
  ],
  sn: [
    ['a1', 1],
    ['a', 11],
  ],
}
function twinsAt(path, list, need, more) {
  const sizes = (more.edges ?? []).filter((n) => Number.isInteger(n) && n > 1 && n <= 60).slice(0, 3)
  const parts = Object.entries(list.of.p).slice(0, 12)
  const base = need.map((s) => values(s, 1, more)[0])
  const one = (k, s, n) =>
    isOpen(s)
      ? `${k}${n}`
      : s.t === 'number'
        ? n + 1
        : ((all) => all[n % all.length])(values(s, 4, { name: k }))
  const item = (n) =>
    Object.fromEntries(parts.map(([k, s]) => [k, one(k, s, n)]).filter(([, v]) => v?.$omit !== 1))
  const out = []
  for (const n of sizes)
    for (const [k, s] of parts.filter(([, s]) => isOpen(s) || s.t === 'lit' || s.t === 'union').slice(0, 4))
      for (const w of [k + 1, ...(more.words ?? []).slice(0, 12)].filter((w) => fits(s, w)))
        for (const size of [n, n + 1])
          out.push(
            put(
              base,
              path,
              Array.from({ length: size }, (_, i) => ({ ...item(i), [k]: w })),
            ),
          )
  // `${x}${y}` as the name for something: 1 and 11 look like 11 and 1, and "ab" and "c" like "a" and "bc".
  const open = parts.filter(([, s]) => s.t === 'number' || isOpen(s)).slice(0, 5)
  for (const [a, s] of open)
    for (const [b, t] of open)
      if (a !== b) {
        const [one, two] = GLUED[(s.t === 'number' ? 'n' : 's') + (t.t === 'number' ? 'n' : 's')]
        out.push(
          put(base, path, [
            { ...item(1), [a]: one[0], [b]: one[1] },
            { ...item(2), [a]: two[0], [b]: two[1] },
          ]),
        )
      }
  for (const [k, s] of parts) {
    // Two that differ in this one alone, and two that share nothing else.
    if (isOpen(s) || /^(number|lit|union)$/.test(s.t)) {
      out.push(put(base, path, [item(1), { ...item(1), [k]: one(k, s, 2) }]))
      out.push(put(base, path, [{ ...item(1), [k]: one(k, s, 2) }, item(1)]))
    } else if (s.t !== 'boolean') continue
    // What the code compares this part with, or anything at all.
    const right = Object.hasOwn(more.pairs ?? {}, k)
      ? more.pairs[k].filter((v) => fits(s, v)).slice(0, 4)
      : []
    for (const v of [...(s.t === 'boolean' ? [true, false] : [one(k, s, 0)]), ...right]) {
      const all = [
        { ...item(1), [k]: v },
        { ...item(2), [k]: v },
        { ...item(3), [k]: one(k, s, 3) },
      ]
      for (const l of [all, all.toReversed()]) {
        out.push(put(base, path, l))
        for (const [i, x] of need.entries())
          if (i !== path[0] && fits(x, v)) out.push(put(base, path, l).with(i, v))
      }
    }
  }
  return out
}
// schema.modes[0]?.id ?? 'direct', and the id is an empty text. So one part after the other has nothing in it.
function hollow(need, more) {
  const spots = []
  const look = (s, path) => {
    if (s.t === 'object' && path.length < 5) for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
    else if (s.t === 'array' && s.of.t === 'object' && path.length < 4) look(s.of, [...path, 0])
    else spots.push([path, s])
  }
  need.forEach((s, i) => look(s, [i]))
  const base = need.map((s) => values(s, 1, more)[0])
  return spots
    .slice(0, 24)
    .flatMap(([path, s]) =>
      ['', 0, false, null, { $u: 1 }, []].filter((v) => fits(s, v)).map((v) => put(base, path, v)),
    )
}
// The first value of a shape, without anything that may be left out.
const least = (s, name, more) =>
  s.t === 'object'
    ? Object.fromEntries(Object.entries(s.p).flatMap(([k, x]) => (x.o ? [] : [[k, least(x, k, more)]])))
    : values(s, 1, { name, ...more })[0]
// filter.operator === 'equals', and then it is about the rest of it. So what the code compares a part with is in there, and
// everywhere else every word has its turn. Once with everything else there is, and once with nothing else.
function settled(need, more) {
  const { pairs = {}, words = [], props = [] } = more
  const right = []
  const open = []
  const look = (s, path, name) => {
    const all = name && Object.hasOwn(pairs, name) ? pairs[name].filter((v) => fits(s, v)) : []
    if (all.length) right.push([path, all.slice(0, 8)])
    else if (isOpen(s)) open.push(path)
    if (path.length > 3) return
    if (s.t === 'object') for (const [k, x] of Object.entries(s.p)) look(x, [...path, k], k)
    if (s.t === 'array' && s.of.t === 'object') look(s.of, [...path, 0])
    // headers.connection, and the type only says that every one of them is a text.
    if (s.t === 'dict') for (const k of props) look(s.of, [...path, k], k)
  }
  need.forEach((s, i) => look(s, [i]))
  if (!right.length) return []
  const full = need.map((s) => values(s, 1, more)[0])
  const thin = need.map((s) => least(s, '', more))
  const bases = [full, ...(JSON.stringify(thin) === JSON.stringify(full) ? [] : [thin])]
  let sets = bases
  for (const [path, all] of right.slice(0, 3)) {
    const each = (list) => list.flatMap((q) => all.map((v) => put(q, path, v)))
    sets = sets.length * all.length > 24 ? [...sets, ...each(bases)] : each(sets)
  }
  const spots = open.slice(0, 4)
  const room = Math.max(8, Math.floor(2000 / sets.length / Math.max(1, spots.length)))
  return sets.flatMap((q) => [q, ...spots.flatMap((path) => take(words, room).map((w) => put(q, path, w)))])
}
// name.startsWith('__Host-'), and what comes after that is the other parameter.
const isText = (s) => s.t === 'string' || (s.t === 'union' && s.of.some((x) => x.t === 'string'))
function besides(need, more) {
  const spots = []
  const look = (s, path) => {
    if (isText(s)) spots.push(path)
    else if (s.t === 'object' && path.length < 3)
      for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
  }
  need.forEach((s, i) => look(s, [i]))
  const base = need.map((s) => values(s, 1, more)[0])
  const pairs = spots.flatMap((a) => spots.flatMap((b) => (a[0] !== b[0] ? [[a, b]] : [])))
  return pairs
    .slice(0, 6)
    .flatMap(([a, b]) =>
      (more.words ?? [])
        .slice(0, 16)
        .flatMap((w) => [w + 'foo', 'foo' + w].map((s) => put(put(base, a, s), b, 'foo'))),
    )
}
// name.toLowerCase() === other.name: two that are the same but for the capitals, or for the blanks around them.
const everyText = (v, f) =>
  typeof v === 'string'
    ? f(v)
    : Array.isArray(v)
      ? v.map((x) => everyText(x, f))
      : v && typeof v === 'object' && !Object.keys(v)[0]?.startsWith('$')
        ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, everyText(x, f)]))
        : v
const ALTERED = [(s) => s.toUpperCase(), (s) => s.toLowerCase(), (s) => ` ${s} `]
// The address says who it is, and only somebody without one is known by his name.
const withoutOne = (v) =>
  v && isPlain(v)
    ? Object.keys(v)
        .filter((k) => typeof v[k] === 'string' && !k.startsWith('$'))
        .slice(0, 4)
        .map((k) => ({ ...v, [k]: '' }))
    : []
function nearlySame(need, more) {
  const out = []
  const base = need.map((s) => values(s, 1, more)[0])
  for (const [i, s] of need.entries())
    for (const [j, t] of need.entries())
      if (i !== j && key(s) === key(t))
        for (const v of values(s, 2, more).flatMap((v) => [v, ...withoutOne(v)]))
          for (const f of ALTERED) {
            const w = everyText(v, f)
            if (fits(t, w)) out.push(base.with(i, v).with(j, w))
          }
  return out
}

// now - from <= 3 * HOUR: two moments as far apart as the code says, and a little more. A moment is a date, a text or a
// number, and that may count seconds. times: see lib/probes.mjs.
export function inTime(need, times, seconds, more = {}) {
  if (!times.length) return []
  const spots = []
  const look = (s, path, name) => {
    if (
      s.t === 'date' ||
      (/^(string|number)$/.test(s.t) && (path.length < 2 || WHEN.test(name))) ||
      (s.t === 'unknown' && WHEN.test(name))
    )
      spots.push([s.t, path])
    else if (s.t === 'object') for (const [k, x] of Object.entries(s.p)) look(x, [...path, k], k)
    else if (s.t === 'array' && twins.length) look(s.of, [...path, 0], name)
  }
  const twins = matched(need, more)
  need.forEach((s, i) => look(s, [i], ''))
  const base = need.map((s) => values(s, 1, more)[0])
  const says = (t, kind, unit) =>
    kind === 'date' ? { $date: t } : kind === 'number' ? t / unit : new Date(t).toISOString()
  const out = []
  const pairs = spots.flatMap((a, i) => spots.slice(i + 1).map((b) => [a, b]))
  const units = seconds ? [1, 1000] : [1]
  for (const [[k, p], [l, q]] of pairs.slice(0, 6))
    for (const t of times.slice(0, 16))
      for (const [from, to] of [
        [NOW, t],
        [t, NOW],
      ])
        for (const u of k === 'number' ? units : [1])
          for (const w of l === 'number' ? units : [1])
            for (const x of u + w > 2 ? [0] : [0, 1, -1])
              out.push(put(put(base, p, says(from, k, u)), q, says(to + x, l, w)))
  // now - one.dismissedAt < 30 * DAY, and the other parts of it have to be right as well.
  for (const twin of twins)
    for (const [k, p] of spots.filter(([, p]) => p.length > 1).slice(0, 3))
      for (const t of times)
        for (const u of k === 'number' ? units : [1])
          for (const x of [0, 1, -1]) out.push(put(twin, p, says(t + x, k, u)))
  return out
}

// get({ object, path: 'a.b.c' }): a thing with anything in it, and a text that may be the way to something in there.
function ways(need, more) {
  const [things, texts] = [[], []]
  const look = (s, path) => {
    if (s.t === 'string') texts.push(path)
    else if (s.t === 'record' || s.t === 'unknown') things.push([path, s])
    else if (s.t === 'object' && path.length < 3)
      for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
  }
  need.forEach((s, i) => look(s, [i]))
  if (!things.length || !texts.length) return []
  const base = need.map((s) => values(s, 1, more)[0])
  return things
    .slice(0, 2)
    .flatMap(([at, s]) =>
      texts
        .slice(0, 2)
        .flatMap((to) =>
          WAYS.filter(([thing]) => fits(s, thing)).map(([thing, way]) => put(put(base, at, thing), to, way)),
        ),
    )
}

// names.get(name) ?? 'nobody': the one that is asked for is in there, and what it holds may be nothing. Or it is not the
// only one, or not there at all.
const EMPTY = ['', 0, false, null, { $u: 1 }]
function kept(need, more) {
  const [things, keys] = [[], []]
  const look = (s, path) => {
    if (/^(map|set|dict)$/.test(s.t)) things.push([path, s])
    else if (/^(string|unknown|number)$/.test(s.t)) keys.push([path, s.t === 'number' ? 1 : 'k1'])
    else if (s.t === 'object' && path.length < 3)
      for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
  }
  need.forEach((s, i) => look(s, [i]))
  if (!things.length || !keys.length) return []
  const base = need.map((s) => values(s, 1, more)[0])
  return things.slice(0, 2).flatMap(([at, s]) =>
    keys.slice(0, 2).flatMap(([to, key]) => {
      const other = key === 1 ? 2 : 'k2'
      const holds = s.t === 'set' ? [] : [...EMPTY, ...values(s.t === 'map' ? s.v : s.of, 3, more)]
      const all =
        s.t === 'set'
          ? [[key], [other, key], [other], []].map((list) => ({ $set: list }))
          : holds.flatMap((v) =>
              s.t === 'map'
                ? [{ $map: [[key, v]] }, { $map: [[other, 'x'], [key, v]] }] // prettier-ignore
                : [{ [key]: v }, { [other]: 'x', [key]: v }],
            )
      return all.filter((v) => fits(s, v)).map((v) => put(put(base, at, v), to, key))
    }),
  )
}

// What a callback hands back is as good as a parameter: files.size(path) > 10 * 1024 * 1024 needs exactly 10 MB from there,
// and new URLSearchParams(query()).get(name) the same name twice. So we ask as if it were one, and put it back in there.
// more.unfold has the same questions as a function of that kind would get for its words: [the way to the callback, questions].
function replying(need, more) {
  if (more.inner) return []
  const spots = []
  const look = (s, path) => {
    if (s.t === 'fn' && s.r && !/^(none|hole|unknown|fn)$/.test(s.r.t)) spots.push([path, s.r])
    else if (s.t === 'object' && path.length < 3)
      for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
  }
  need.forEach((s, i) => look(s, [i]))
  const base = need.map((s) => values(s, 1, more)[0])
  const own = made
  const out = spots.slice(0, 3).flatMap(([path, { o, z, l, ...r }]) => {
    const says = (v) => ({ $cb: { r, k: 0, a: [v] } })
    const known = more.unfold?.find(([p]) => p.join('.') === path.join('.'))
    // files.size(path): a number and a text.
    if (known)
      return known[1].map((q) =>
        q.map((v, i) =>
          i !== path[0] ? v : path.length > 1 ? put(base[i], path.slice(1), says(v)) : says(v),
        ),
      )
    const said = more[{ string: 'texts', number: 'sums' }[r.t]] ?? []
    const inner = { ...more, inner: true }
    const alone = /^(object|array|union)$/.test(r.t) ? questions({ need: [r] }, 501, inner) : []
    const all = questions({ need: put(need, inShape(path), r) }, 501, inner)
    return [
      ...[...take(said, 600), ...take(alone, 600).flat()].map((v) => put(base, path, says(v))),
      ...take(all, 600).flatMap((q) => {
        const v = path.reduce((x, k) => x?.[k], q)
        return v === undefined || v?.$u || v?.$omit ? [] : [put(q, path, says(v))]
      }),
    ]
  })
  made = own
  return out
}
// The way to a part of a value, as the way to its shape.
const inShape = ([i, ...rest]) => [i, ...rest.flatMap((k) => ['p', k])]
// Batches of 500 or of 1,000, the last 5,000 lines of a log, no more than 999 rows: nobody sees that on a short list. So lists
// are also as long as the numbers in the code say. Whoever has a larger one and takes a list, see CROWD in lib/cross.mjs.
const CROWD = 10_000
const ROOM = 200_000
const partsIn = (v) => (v && typeof v === 'object' ? Object.values(v).reduce((n, x) => n + partsIn(x), 1) : 1)
function crowded(need, known) {
  const sizes = [...new Set([...(known.edges ?? []), ...(known.numbers ?? [])])]
    .filter((n) => Number.isInteger(n) && n > 60 && n < CROWD)
    .slice(0, 8)
  if (!sizes.length) return []
  const spots = []
  const look = (s, path) => {
    if (/^(array|set|map)$/.test(s.t)) spots.push([path, s])
    else if (s.t === 'union') s.of.forEach((x) => /^(array|set|map)$/.test(x.t) && look(x, path))
    else if (s.t === 'object' && path.length < 3)
      for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
  }
  need.forEach((s, i) => look(s, [i]))
  const base = need.map((s) => values(s, 1, known)[0])
  let room = ROOM
  return spots.slice(0, 3).flatMap(([path, s]) => {
    const some =
      s.t === 'map'
        ? [[values(s.k, 1, known)[0], values(s.v, 1, known)[0]]]
        : values(s.of, 3, known).slice(0, 3)
    const as = !['a1', 1].some((v) => fits(s.t === 'map' ? s.k : s.of, v)) // one of a few words
    const full = (n, of) => {
      // Eight thousand lanes with all of their edges do not fit into a child. Then it is the same few again and again.
      const heavy = (n / of.length) * JSON.stringify(of).length > 1_000_000
      const many = { $many: [n, ...of], ...(as && { as }), ...(heavy && { heavy }) }
      return put(base, path, s.t === 'set' ? { $set: many } : s.t === 'map' ? { $map: many } : many)
    }
    // One more than the number always, and the rest as long as there is room: all of it is written down several times.
    const each = Math.max(1, some.reduce((n, v) => n + partsIn(v), 0) / some.length)
    const takes = (n) => (room -= Math.min(30_000, n * each)) > 0
    sizes.forEach(takes)
    const out = sizes.map((n) => full(n + 1, some))
    const more = (n, of) => takes(n) && out.push(full(n, of))
    for (const n of sizes) more(n, some)
    // One of them without a name may be enough for NaN.
    for (const n of sizes) for (const v of some) more(n + 1, [v])
    for (const n of sizes) more(n - 1, some)
    return out
  })
}
// '{a} and {b}' with { a: '{b}', b: 'x' }: what the first one has put in there looks like a place for the second one.
const PLACES = [
  ['{', '}'],
  ['{{', '}}'],
  ['${', '}'],
  ['%', '%'],
  [':', ''],
  ['$', ''],
  ['<', '>'],
  ['[', ']'],
]
function filledIn(need, more) {
  const text = need.findIndex((s) => s.t === 'string')
  const table = need.findIndex((s) => s.t === 'dict' && fits(s.of, 'x'))
  if (text < 0 || table < 0) return []
  const base = need.map((s) => values(s, 1, more)[0])
  return PLACES.flatMap(([from, to]) => {
    const [a, b, c] = ['a', 'b', 'c'].map((k) => from + k + to)
    return [
      { a: b, b: 'x' },
      { b: 'x', a: b },
      { b: a, a: 'x' },
      { a: '$&', b: '$$' },
      { a: '' },
      { [a]: 'x', a: 'y' },
    ].map((v) => base.with(text, `${a} ${b}, ${c}`).with(table, v))
  })
}

// off(fn) { this.listeners.delete(fn) }, items.indexOf(item) and x !== item: all of these look for the very same thing, and one
// that only looks like it will not do. So whatever a list has in it also comes in as a parameter, or sits in another field:
// the first, the last, one that is in there twice, and one that is only alike.
const mayBeThing = (s) => /^(object|fn|record|unknown)$/.test(s.t)
// An object that nobody else looks like.
const another = (s, n, props) => {
  if (s.t !== 'object') return Object.fromEntries(['id', 'name', ...props].map((k) => [k, k + n]))
  const parts = Object.entries(s.p).map(([k, x]) => [
    k,
    isOpen(x) ? k + n : x.t === 'number' ? n : values(x, 1, { name: k })[0],
  ])
  const isAlone = parts.some(([, v]) => v === n || typeof v === 'string')
  return Object.fromEntries([...parts.filter(([, v]) => v?.$omit !== 1), ...(isAlone ? [] : [['nr', n]])])
}
// Three things that are allowed in both of these places: objects, or callbacks.
const threeOf = (a, b, { props = [] }) => {
  const f = [a, b].find((s) => s.t === 'fn') ?? { t: 'fn', r: { t: 'unknown' } }
  const [call] = values(f, 1)
  return [
    [1, 2, 3].map((n) => ({ ...another(a, n, props), ...another(b, n, props) })),
    [call, call, call],
  ].filter((all) => all.every((v) => fits(a, v) && fits(b, v)))
}
function itself(need, more, rest) {
  // make: such a list out of three things. one: where the i-th of them is then. isList: one can be in there twice.
  const lists = []
  const spots = []
  const named = (l) => l.map((x, i) => ['k' + (i + 1), x])
  const within = (s, path) => {
    // handlers.get(name), and then it is about those. Every text is the name then, see below.
    const deeper = (t, k, put) =>
      within(t, [...path, ...k]).map((x) => ({ ...x, path, make: (l) => put(x.make(l)) }))
    if (s.t === 'array' && mayBeThing(s.of))
      return [{ path, of: s.of, make: (l) => l, one: (i) => [...path, i], isList: true }]
    if (s.t === 'set' && mayBeThing(s.of))
      return [{ path, of: s.of, make: (l) => ({ $set: l }), one: (i) => [...path, i] }]
    if (s.t === 'dict')
      return [
        { path, of: s.of, make: (l) => Object.fromEntries(named(l)), one: (i) => [...path, 'k' + (i + 1)] },
        ...deeper(s.of, ['k1'], (x) => ({ k1: x })),
      ].filter((x) => mayBeThing(x.of))
    if (s.t !== 'map') return []
    const [v] = values(s.v, 1, more)
    return [
      { path, of: s.k, make: (l) => ({ $map: l.map((x) => [x, v]) }), one: (i) => [...path, i, 0] },
      ...(fits(s.k, 'k1')
        ? [
            { path, of: s.v, make: (l) => ({ $map: named(l) }), one: (i) => [...path, i, 1] },
            ...deeper(s.v, [0, 1], (x) => ({ $map: [['k1', x]] })),
          ]
        : []),
    ].filter((x) => mayBeThing(x.of))
  }
  const look = (s, path) => {
    if (mayBeThing(s)) spots.push([path, s])
    if (s.t === 'array' && mayBeThing(s.of)) spots.push([[...path, 0], s.of])
    if (s.t !== 'object') lists.push(...within(s, path))
    else if (path.length < 3) for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
  }
  need.forEach((s, i) => look(s, [i]))
  const isIn = (path, to) => path.every((k, i) => k === to[i])
  // Everything else is as usual, and once all of it says no.
  const bases = [(s) => values(s, 1, more)[0], (s) => toned(s, false, '', null)].map((as) =>
    need.map((s) => (s.t === 'string' ? 'k1' : as(s))),
  )
  const out = []
  for (const { path, of, make, one, isList } of lists.slice(0, 4)) {
    for (const [to, s] of spots.filter(([to]) => !isIn(path, to)).slice(0, 4))
      for (const all of threeOf(of, s, more)) {
        const same = (i) => ({ $same: one(i), is: all[i] })
        for (const [list, x] of [
          [all, same(0)],
          [all, same(2)],
          [all.slice(0, 1), same(0)],
          ...(isList ? [[[all[0], all[1], same(0)], same(0)]] : []),
          [all, all[0]],
        ])
          for (const base of bases) out.push(put(put(base, path, make(list)), to, x))
      }
    // A listener that takes itself off the list.
    for (const [f] of isList ? threeOf(of, of, more).filter(([f]) => f.$cb) : [])
      for (const base of bases)
        for (const k of [0, 1])
          out.push(put(base, path, make([f, f, f].with(k, { ...f, $off: one(0).slice(0, -1) }))))
  }
  // this.selected === item, and there is no list at all.
  const alone = spots.filter(([to]) => !lists.some(({ path }) => isIn(path, to))).slice(0, 4)
  for (const [i, [a, s]] of alone.entries())
    for (const [b, t] of alone.slice(i + 1).filter(([b]) => !isIn(a, b)))
      for (const [v] of threeOf(s, t, more))
        for (const base of bases)
          for (const x of [{ $same: a, is: v }, v]) out.push(put(put(base, a, v), b, x))
  // What the last list has in it is spread out over the arguments, and then it is not where it was.
  const isSpread = (q) => rest && JSON.stringify(q).includes(`"$same":[${need.length - 1}`)
  return out.filter((q) => q.every((v, i) => fits(need[i], v)) && !isSpread(q))
}

// on || items.length > 10, or role === 'admin' && !done && tries >= 3: whatever is just at the edge only matters while
// everything else says no, or yes, or all but one of them do.
function toned(s, yes, name, right) {
  const { t } = s
  if (right && name && Object.hasOwn(right, name)) {
    const v = right[name].find((v) => fits(s, v))
    if (v !== undefined) return v
  }
  if (t === 'object')
    return Object.fromEntries(Object.entries(s.p).map(([k, x]) => [k, toned(x, yes, k, right)]))
  if (t === 'array') return yes || s.of.t === 'object' ? [toned(s.of, yes, '', right)] : []
  if (t === 'tuple') return s.of.map((x) => toned(x, yes, '', right))
  if (t === 'set') return { $set: [] }
  if (t === 'map') return { $map: [] }
  if (t === 'dict') return {}
  if (t === 'boolean' || t === 'unknown') return yes
  if (t === 'number') return yes ? 1 : 0
  if (t === 'string') return yes ? 'a' : ''
  if (t === 'union') return toned(s.of[0], yes, name, right)
  return values(s, 1, { name })[0]
}
const LETTERS = (n) => Array.from({ length: n }, (_, i) => 'w' + i)
function atTheEdge(need, more) {
  const near = [
    ...new Set((more.edges ?? []).filter((n) => Number.isInteger(n) && n > 0).slice(0, 3)),
  ].flatMap((n) => [n, n - 1, n + 1])
  if (!near.length) return []
  const spots = []
  const flags = []
  let parts = 0
  const look = (s, path) => {
    if (s.t === 'union') return look(s.of[0], path)
    if (s.t === 'object') {
      if (path.length < 4) for (const [k, x] of Object.entries(s.p)) look(x, [...path, k])
      return
    }
    parts++
    if (/^(boolean|unknown)$/.test(s.t)) flags.push(path)
    else if (/^(number|string|array|set|map|dict)$/.test(s.t)) spots.push([path, s])
    if (s.t === 'array' && s.of.t === 'object' && path.length < 3) look(s.of, [...path, 0])
  }
  need.forEach((s, i) => look(s, [i]))
  if (parts < 2) return []
  const { pairs } = more
  const bases = [false, true].flatMap((yes) =>
    (pairs && Object.keys(pairs).length ? [null, pairs] : [null]).flatMap((right) => {
      const base = need.map((s) => toned(s, yes, '', right))
      return [base, ...flags.slice(0, 4).map((path) => put(base, path, !yes))]
    }),
  )
  const full = (s, n) => {
    if (s.t === 'number') return n
    if (s.t === 'string') return n <= 2000 ? 'x'.repeat(n) : undefined
    if (n > 200) return undefined
    const keys = LETTERS(n)
    if (s.t === 'dict') return Object.fromEntries(keys.map((k) => [k, toned(s.of, true, '', null)]))
    if (s.t === 'map')
      return { $map: keys.map((k, i) => [s.k.t === 'number' ? i : k, toned(s.v, true, '', null)]) }
    const of =
      s.of.t === 'number'
        ? keys.map((_, i) => i)
        : s.of.t === 'string'
          ? keys
          : keys.map(() => toned(s.of, true, '', null))
    return s.t === 'set' ? { $set: of } : of
  }
  return spots
    .slice(0, 4)
    .flatMap(([path, s]) =>
      near.flatMap((n) => {
        const v = full(s, n)
        return v === undefined || !fits(s, v) ? [] : bases.map((q) => put(q, path, v))
      }),
    )
    .filter((q) => q.every((v, i) => fits(need[i], v)))
}

// The questions for a function that needs `need`. With `extra`, only questions that also give optional
// parameters. With `rest`, the last list is spread out over the arguments.
export function questions({ need, extra = [], rest }, max, more = {}) {
  made = new WeakMap()
  const kinds = need.map(plainKind)
  if (!extra.length) {
    let out
    if (need.length <= 3 && kinds.every(Boolean)) out = take(simple(kinds), max > 500 ? 4000 : max)
    else if (need.length === 1) out = values(need[0], max, more).map((v) => [v])
    else
      out = combine(
        need.map((s) => values(s, Math.max(12, Math.ceil(max / need.length)), more)),
        max,
        need.map(key).join(),
      )
    if (max > 500) {
      const { numbers = [], times = [] } = more
      out.push(...choices(need, more), ...settled(need, more))
      out.push(...namesIn(need, more), ...evenly(need, { ...more, numbers }))
      out.push(...nearlySame(need, more), ...twins(need, more), ...besides(need, more))
      out.push(...inTime(need, times, numbers.includes(1000), more), ...ways(need, more))
      out.push(...kept(need, more), ...atTheEdge(need, more), ...hollow(need, more))
      out.push(...itself(need, more, rest), ...crowded(need, more), ...filledIn(need, more))
      out.push(...replying(need, more))
    }
    return uniq(out).map((q) => (rest ? [...q.slice(0, -1), ...[q.at(-1)].flat()] : q))
  }
  const some = questions({ need }, 40, more)
  const moments = take(inTime(need, more.times ?? [], (more.numbers ?? []).includes(1000), more), 12)
  const base = need.map((s, i) =>
    kinds[i] ? P[kinds[i]][kinds[i] === 'string' ? 0 : 5 % P[kinds[i]].length] : values(s, 1)[0],
  )
  const out = []
  extra.forEach((s, i) => {
    const before = extra.slice(0, i).map((x) => (x.t === 'hole' ? { $u: 1 } : values(x, 1)[0]))
    if (s.t === 'hole') return
    for (const v of values(s, Math.ceil(max / 8), more)) out.push([...base, ...before, v])
    for (const v of values(s, 3, more)) for (const q of take(some, 10)) out.push([...q, ...before, v])
    // sortDates(a, b, direction = 'desc'): 'asc' only shows between two dates that are not the same.
    const said = [...(more.words ?? []), ...(more.edges ?? [])].filter((w) => fits(s, w)).slice(0, 8)
    for (const v of said) for (const q of [...take(some, 24), ...moments]) out.push([...q, ...before, v])
  })
  return uniq(out)
}

// How many numbers there are in a question. Two boxes have eight, and all of them have to be right before it matters
// whether the boxes touch.
export const numbersIn = (need) =>
  need.reduce(
    (n, s) => n + (s.t === 'number' ? 1 : numbersIn([...Object.values(s.p ?? {}), ...[s.of ?? []].flat()])),
    0,
  )
