// The final exam: random questions built from the words, numbers and property names in a group's own code.
// Same group, same questions, every time.
import { fits, numbersIn, textFor, WHEN, plainly } from './shapes.mjs'
import { ANY_OBJECT, isHost, isOurTime, MIDDLES, NOW, ODD_NUMSTR, PATTERNS } from './values.mjs'

// Questions are plain JSON, and for those this is five times as fast as structuredClone().
const copyOf = (v) => {
  if (v === null || typeof v !== 'object') return v
  if (Array.isArray(v)) return v.map(copyOf)
  const o = {}
  for (const k of Object.keys(v))
    if (k === '__proto__')
      Object.defineProperty(o, k, {
        value: copyOf(v[k]),
        writable: true,
        enumerable: true,
        configurable: true,
      })
    else o[k] = copyOf(v[k])
  return o
}

const BITS =
  'a|b|x|A|Z|é|đ|1|0|7|42|2026| |  |-|_|.|..|/|//|\\|:|::|,|;|=|&|&&|?|#|@|"|\'|`|```|(|)|[|]|{|}|<|>|$|+|*|%|!|~|^|hello|World|foo-bar|Foo_Bar|🎉|ß|李|index.ts|src/|https://|example.com|user@example.com|12:30|1.2.3'
    .split('|')
    .concat('|', '\n', '\n\n', '\r\n', '\t', '\f', '\v', '\u00a0', '\u2028')
const TEXT = [
  '',
  ' ',
  'a',
  'Hello world',
  'hello-world',
  'HELLO',
  ' padded ',
  '42',
  '-1',
  '0',
  '3.14',
  'true',
  'null',
  '{"a":1}',
  '[1,2]',
  'a,b,c',
  'a=1;b=2',
  '# Title\n\nText',
  '2026-12-25',
  '2026-12-25T10:00:00.000Z',
  'https://example.com/a/b?c=d#e',
  '/usr/local/bin/x.sh',
  'C:\\Users\\dat\\a.txt',
  '../up/file.test.ts',
  'v1.2.3-beta.1',
  '#ff8800',
  'user@example.com',
  'en-US',
  'image/png',
  'Đà Nẵng',
  'İstanbul',
  '🎉🎊',
  'constructor',
  '550e8400-e29b-41d4-a716-446655440000',
]
const ANY = { t: 'unknown' }
const KEYS = ['a', 'b', 'id', 'name', 'type', 'value', 'text', 'content', 'message', 'x-y']

// "Nearly equal" is decided by a small number in the code. Steps of about that size, and one that is always too small.
const tiny = (small) => (small.length ? [1e-9, ...small.flatMap((n) => [n / 2, n, n * 2])] : [0.25])

const thrower = (start) => {
  let x = (start % 2147483646) + 1
  return (n) => {
    x = (x * 48271) % 2147483647
    return x % n
  }
}

// Returns a function that changes one small thing in a question: a letter, a number, an item, or it makes two
// things equal that were not.
// Nobody has 659706316958623.25 of anything. That far out even toFixed(1) and String() do not agree about the last digit.
const sane = (n) => (typeof n === 'number' && Math.abs(n) > 1e9 && !Number.isInteger(n) ? Math.round(n) : n)
export function nudger(words, small, start, strange) {
  const steps = tiny(small)
  const roll = thrower(start)
  const pick = (list) => list[roll(list.length)]
  const text = (s) => {
    const at = roll(s.length + 1)
    const bit = () => (words.length && roll(3) === 0 ? pick(words) : pick(BITS))
    switch (roll(10)) {
      case 0:
        return ' ' + s
      case 1:
        return s + pick([' ', '/', '.', '\n', '0'])
      case 2:
        return s.slice(0, at) + s.slice(at + 1)
      case 3:
        return s.slice(0, at) + bit() + s.slice(at)
      case 4:
        return s.slice(0, at) + bit() + s.slice(at + 1)
      case 5:
        return s.slice(0, at) + s.charAt(at) + s.slice(at)
      case 6:
        return s.slice(0, at) + s.charAt(at).toUpperCase() + s.slice(at + 1)
      case 7:
        return s.toLowerCase()
      case 8:
        return s.replace(/\d+/, (d) => String(Number(d.slice(0, 9)) + 1))
      default:
        return s.slice(0, at)
    }
  }
  const number = (n) =>
    strange && roll(4) === 0
      ? pick([{ $nan: 1 }, { $inf: 1 }, { $inf: -1 }, 1e200])
      : sane(
          pick([
            n + 1,
            n - 1,
            -n,
            Math.abs(n) < 1e9 ? n * 10 : n,
            n / 2,
            n + 0.5,
            Math.round(n),
            0,
            1,
            n + pick(steps),
            n - pick(steps),
          ]),
        )
  // Every place in the question that holds a text, a number or a list.
  const places = (v, set, out) => {
    if (typeof v === 'string' || typeof v === 'number') out.push([v, set])
    else if (Array.isArray(v)) {
      out.push([v, set])
      v.forEach((x, i) => places(x, (y) => (v[i] = y), out))
    } else if (v && typeof v === 'object') {
      if (typeof v.$date === 'number') out.push([v.$date, (y) => isOurTime(y) && (v.$date = y)])
      else if (!Object.keys(v)[0]?.startsWith('$') || v.$err)
        for (const k of Object.keys(v)) places(v[k], (y) => (v[k] = y), out)
    }
    return out
  }
  return (question) => {
    const q = copyOf(question)
    const all = q.flatMap((v, i) => places(v, (y) => (q[i] = y), []))
    if (!all.length) return q
    for (let n = 1 + roll(2); n; n--) {
      const [v, set] = pick(all)
      const twin = pick(all)[0]
      if (roll(6) === 0 && typeof twin === typeof v && !Array.isArray(v)) set(twin)
      else if (typeof v === 'string') set(text(v))
      else if (typeof v === 'number') set(number(v))
      else if (v.length) {
        const at = roll(v.length)
        const copy = v.slice()
        const kind = roll(4)
        if (kind === 0) copy.splice(at, 1)
        else if (kind === 1) copy.splice(at, 0, copyOf(v[at]))
        else if (kind === 2) copy.push(copy.splice(at, 1)[0])
        else copy.reverse()
        set(copy)
      }
    }
    return q
  }
}

// Returns a function that thinks up the next question.
export function dreamer(
  { need, variants = [], rest },
  {
    words = [],
    chars = [],
    numbers = [],
    small = [],
    props = [],
    seps = [],
    holed = [],
    pairs = {},
    fulls = [], // what the code hopes to get, see lib/expects.mjs
    names = [],
    globals = [],
    flats = [],
    odd = {},
  },
  start,
) {
  const mentions = Object.fromEntries(globals.map((g) => [g, true]))
  const steps = tiny(small)
  const roll = thrower(start)
  const chance = (percent) => roll(100) < percent
  const pick = (list) => list[roll(list.length)]
  // Some questions stay in a small world: numbers from the same range, words from two or three letters. Points then
  // fall inside shapes, and texts are nearly alike.
  // Where there are many numbers they are halves and quarters, never tenths: 0.5 - 0.4 is a little less than 0.1, and
  // then a - c < b is not the same as a < b + c. That is no difference to speak of.
  const halves = numbersIn(need) > 2
  let scale = 0
  let letters = ''
  // Things already used in this question. Same id twice, same name in both lists: that is where functions differ.
  let used = []
  const remember = (x) => {
    let v = sane(x)
    // The longest side of a triangle in the trillions has another last digit, depending on who works it out.
    if (halves && !mentions.Date && typeof v === 'number' && Math.abs(v) > 1e10) v = Math.round(v) % 1e6
    // Not the long ones: JSON in JSON in JSON is twice as long every time, and in the end there is no memory left.
    if (typeof v !== 'string' || v.length < 4000) used.push(v)
    return v
  }
  const again = (type) => {
    const old = used.filter((v) => typeof v === type)
    return old.length && chance(30) ? pick(old) : undefined
  }

  // odd: what only some of the group mention. That is where they would differ, so it comes up more often.
  const from = (what, list) => () => (odd[what]?.length && chance(40) ? pick(odd[what]) : pick(list))
  const letter = from('chars', chars)
  const longer = from('words', words)
  const word = () => {
    const w = chars.length && (chance(20) || !words.length) ? letter() : longer()
    return mentions.case && chance(15) ? (chance(50) ? w.toLowerCase() : w.toUpperCase()) : w
  }
  const known = from('numbers', numbers)
  const prop = from('props', props)
  const bit = () => (words.length + chars.length && chance(55) ? word() : pick(BITS))
  // What this property is compared with somewhere in the code: 'image' for type.
  const usual = (name, kind) => {
    const list =
      name && Object.hasOwn(pairs, name) ? pairs[name].filter((v) => !kind || typeof v === kind) : []
    return list.length && chance(45) ? pick(list) : undefined
  }
  const reshape = (s) => {
    // Another address on the same site, or just the site.
    const site = /^https?:\/\/[^/?#]+/.exec(s)?.[0]
    if (site && chance(50)) return chance(40) || !parts.length ? site : `${site}/${pick(parts)}`
    switch (roll(9)) {
      case 0:
        return s.toUpperCase()
      case 1:
        return s.toLowerCase()
      case 2:
        return ' ' + s
      case 3:
        return s + bit()
      case 4:
        return bit() + s
      case 5:
        return s.slice(0, roll(s.length + 1))
      case 6:
        return s.slice(roll(s.length + 1))
      case 7:
        return s + s
      default:
        return s
    }
  }
  // slice(0, 160) and slice(0, 200) are the same until a text is long enough. So are lists.
  const whole = (low, high) => numbers.filter((n) => Number.isInteger(n) && n >= low && n <= high)
  const lengths = whole(20, 6000)
  const counts = whole(4, 300)
  // x.length === 2: then lists and texts of that length are worth a try.
  const exact = (Object.hasOwn(pairs, 'length') ? pairs.length : []).filter(
    (n) => Number.isInteger(n) && n >= 0 && n < 60,
  )
  let long = false // once per question is enough
  const stretched = () => {
    long = true
    const n = pick(lengths) + pick([-1, 0, 1, 7])
    const part = pick(['x', 'ab ', 'one two. ', 'a-b', 'é', 'x\n'])
    // What is in front may be taken away before the text is cut, or after.
    return (
      (chance(25) ? pick([' ', '-', '"', '\n']) : '') + part.repeat(Math.ceil(n / part.length)).slice(0, n)
    )
  }
  // One\ntwo\none: several pieces in one text, some of them more than once.
  const joined = () => {
    const sep = pick(seps)
    const parts = []
    for (let n = 2 + roll(4); n; n--)
      parts.push(
        chance(12)
          ? pick(['', ' ', '  ', '\t'])
          : parts.length && chance(35)
            ? pick(parts)
            : holed.length && chance(40)
              ? fill()
              : bit() + (chance(20) ? pick([' ', '']) + bit() : ''),
      )
    return parts.join(sep)
  }
  // A pattern made from one of the parameters: the word that goes in may turn up as that parameter later on.
  const fill = () => {
    const short = used.filter((v) => typeof v === 'string' && v.length < 20)
    const word = short.length && chance(70) ? pick(short) : remember(pick(['a', 'Foo', 'x.y', 'b c']))
    return pick(holed).replaceAll('\ue000', word)
  }
  // get(settings, 'editor.font'): the way to something inside a value that is already part of the question.
  let last = null
  let moments = [NOW]
  let half = false
  const byte = () => (chance(60) ? pick([0, 1, 9, 10, 15, 16, 32, 65, 97, 127, 128, 255]) : roll(256))
  const into = (v) => {
    const keys = []
    for (
      ;
      v && typeof v === 'object' && keys.length < 4 && (!keys.length || chance(50));
      v = v[keys.at(-1)]
    ) {
      const all = Object.keys(v)
      if (!all.length || all[0].startsWith('$')) break
      keys.push(pick(all))
    }
    return keys
  }
  // The texts and numbers inside a value, with those of an error.
  const inside = (v, out = [], depth = 0) => {
    if (typeof v === 'string' || typeof v === 'number') out.push(v)
    else if (v && typeof v === 'object' && depth < 5 && (v.$err || !Object.keys(v)[0]?.startsWith('$')))
      for (const x of Object.values(v)) if (out.length < 40) inside(x, out, depth + 1)
    return out
  }
  // How long the texts and lists in there are, one by one and all of the texts together.
  const sizesIn = (v) => {
    const texts = inside(v).filter((x) => typeof x === 'string')
    const lists = []
    const look = (x, depth) => {
      if (Array.isArray(x)) lists.push(x.length)
      if (x && typeof x === 'object' && depth < 4) for (const y of Object.values(x)) look(y, depth + 1)
    }
    look(v, 0)
    return [...texts.map((s) => s.length), ...lists, texts.reduce((n, s) => n + s.length, 0)]
  }
  const asText = (keys) => keys.join(pick(seps.length ? seps : ['.', '.', '/']))
  // trim() takes away more kinds of space than new URL() does.
  const text = (name) => {
    const s = plainText(name)
    if (!mentions.trim || !chance(8)) return s
    const space = pick([' ', '\n', '\t', '\u00a0', '\u00a0', '\ufeff'])
    return remember(chance(50) ? space + s : s + space)
  }
  const plainText = (name) => {
    if (last && chance(25)) return remember(asText(into(last)))
    if (seps.length && chance(12)) return remember(joined())
    if (exact.length && chance(8)) {
      const n = Math.max(0, pick(exact) + pick([0, 0, 0, 1, -1]))
      let s = ''
      while (s.length < n) s += bit()
      return remember(s.slice(0, n))
    }
    if (holed.length && chance(12)) return remember(fill())
    const usually = usual(name, 'string')
    if (usually !== undefined) return remember(usually)
    if (lengths.length && !long && chance(6)) return stretched()
    const old = again('string')
    if (old !== undefined) return chance(60) ? old : remember(reshape(old))
    if (letters && chance(85))
      return remember(Array.from({ length: roll(7) }, () => letters[roll(letters.length)]).join(''))
    if (mentions.Date && chance(name && WHEN.test(name) ? 65 : 20)) return remember(day())
    if (mentions.JSON && wraps < 2 && chance(20)) return remember(json())
    if ((mentions.URL || hosts.length) && chance(20)) return remember(address())
    if (figures && chance(20)) return remember(figure())
    if ((mentions.decodeURIComponent || mentions.decodeURI) && chance(30)) return remember(safe(40))
    if ((mentions.atob || mentions.Buffer) && chance(20))
      return remember(btoa(encodeURI(safe(40)).slice(0, 40)))
    const k = roll(10)
    const named = name && k < 3 ? textFor(name) : []
    if (named.length) return remember(pick(named))
    if (k < 5 && words.length + chars.length) return remember(chance(75) ? word() : reshape(word()))
    if (k < 8) return remember(Array.from({ length: 1 + roll(6) }, bit).join(chance(15) ? ' ' : ''))
    return remember(pick(TEXT))
  }
  // new Date(token.exp * 1000)
  const seconds = mentions.Date && numbers.includes(1000)
  const number = (name) => {
    const usually = usual(name, 'number')
    if (usually !== undefined) return remember(usually)
    if (mentions.NaN && chance(12)) return pick([{ $nan: 1 }, { $inf: 1 }, { $inf: -1 }, 1e200])
    if (mentions.round && chance(8))
      return remember(
        pick([1, -1]) * pick(MIDDLES) * pick([1, 1, ...numbers.filter((n) => n >= 10 && n <= 1e6)]),
      )
    // Two boxes that just touch: the third number is the sum of the first two, or the difference.
    const two = used.filter((v) => typeof v === 'number')
    if (two.length > 1 && chance(9)) {
      const [a, b] = [pick(two), pick(two)]
      return remember(pick([a + b, a - b, a - b, (a + b) / 2]))
    }
    // to - from > 30: as far apart as the code says.
    if (two.length && numbers.length && chance(6))
      return remember(pick(two) + pick([1, -1]) * known() + pick([0, 0, 1, -1]))
    const old = again('number')
    if (old !== undefined) return chance(60) ? old : remember(old + pick([1, -1, 0.5, ...steps]))
    if (scale && chance(90))
      return remember(
        scale > 1
          ? roll(scale + 1)
          : scale === 1
            ? halves
              ? roll(9) / 8
              : roll(1000) / 1000
            : halves
              ? roll(scale * 80) / 4
              : roll(scale * 100) / 10,
      )
    if (((name && WHEN.test(name)) || mentions.Date) && chance(40))
      return remember(seconds && chance(50) ? Math.round(moment() / 1000) : moment())
    const k = roll(10)
    if (k < 4 && numbers.length)
      return remember(known() * pick([1, 1, 1, 1, 1000, 60, -1]) + pick([0, 0, 0, 1, -1, 0.5]))
    if (k < 7) return remember(roll(12))
    if (k < 8)
      return remember(halves ? roll(160) / 8 - 5 : chance(20) ? roll(1e9) / 1e8 : roll(2000) / 100 - 5)
    return remember(pick([1, 1, 1, -1]) * Math.floor(10 ** (roll(130) / 10)))
  }
  // A number as a text.
  const figures = mentions.Number || mentions.parseInt || mentions.parseFloat || mentions.BigInt
  const figure = () => {
    if (chance(20)) return pick(ODD_NUMSTR)
    const n = number()
    const s = typeof n === 'number' ? String(n) : '12'
    return (
      pick(['', '', '', '', ' ', '+', '-', '0', '$']) +
      s +
      pick(['', '', '', '', ' ', 'px', '%', '.0', '.50', 'e2'])
    )
  }
  const safe = (n) => encodeURIComponent(text().slice(0, n).toWellFormed())
  // Words that could be part of an address: "/login" and "api" are, "It's here" is not.
  const parts = words.filter((w) => /^\/?[\w.-]+(\/[\w.-]+)*\/?$/.test(w)).map((w) => w.replace(/^\//, ''))
  // Servers and protocols that the code mentions: github.com, ssh:
  const hosts = words.filter(isHost)
  const schemes = words.flatMap((w) => /^([a-z][a-z0-9+.-]{1,11}):(\/\/)?$/i.exec(w)?.[1] ?? [])
  const address = () =>
    (hosts.length && chance(10)
      ? `git@${pick(hosts)}:`
      : (schemes.length && chance(50) ? pick(schemes) + '://' : pick(['https://', 'http://'])) +
        (hosts.length && chance(70)
          ? pick(['', '', '', 'www.', 'me@', 'x']) + pick(hosts)
          : pick(['example.com', 'a.b.co:8080', 'localhost:3000', 'user:pw@example.com', 'EXAMPLE.org'])) +
        '/') +
    Array.from({ length: roll(4) }, () => (parts.length && chance(40) ? pick(parts) : safe(30))).join('/') +
    (chance(40) ? `?${safe(12)}=${safe(20)}&a=1` : '') +
    (chance(20) ? '#' + safe(12) : '')
  // Anything from a millisecond to a century away from now, mostly in the past. Or just as far from now, or from another
  // moment in the same question, as the code says: 10 minutes, and a second more.
  const moment = () => {
    const near = numbers.length && chance(moments.length > 1 ? 65 : 45)
    const m = near
      ? (chance(60) ? moments.at(-1) : pick(moments)) +
        pick([1, -1]) * known() * pick([1, 1000, 60_000, 60_000, 3_600_000, 86_400_000]) +
        pick([0, 0, 1, -1, 1000, -1000])
      : NOW - pick([1, 1, 1, -1]) * Math.floor(10 ** (roll(125) / 10))
    const ms = isOurTime(m) ? Math.round(m) : NOW
    moments.push(ms)
    return ms
  }
  const date = () => ({ $date: chance(5) ? null : moment() })
  const day = () => {
    const iso = new Date(moment()).toISOString()
    return pick([iso, iso, iso, iso.slice(0, 10), iso.slice(0, 19).replace('T', ' '), 'not a date'])
  }
  let wraps = 0
  const json = () => {
    wraps++
    const v = fulls.length && chance(50) ? almost(pick(fulls)) : chance(75) ? record(1) : anything(1)
    wraps--
    const s = JSON.stringify(v) ?? ''
    return chance(12)
      ? s.slice(0, -1)
      : chance(12)
        ? pick([' ', '\ufeff', '\u00a0', '\n']) + s + pick(['', ' ', '\n'])
        : s
  }
  const keys = () => {
    if (props.length && props.length < 6)
      return props
        .filter(() => chance(65))
        .concat(chance(15) ? pick(KEYS) : [], chance(25) && words.length ? longer() : [])
    return Array.from({ length: roll(5) }, () =>
      chance(75) ? (props.length ? prop() : pick(KEYS)) : words.length && chance(60) ? longer() : text(),
    )
  }
  // Now and then a key is empty: ''.split('.') asks for that one.
  const table = (value) => Object.fromEntries(keys().map((k) => [remember(chance(4) ? '' : k), value(k)]))
  // What the code hopes to get, with something missing or something else in a few places.
  const almost = (v, name) => {
    if (chance(6)) {
      const other = anything(1, name)
      // Nobody passes NaN on purpose. Code that knows about it says so.
      if (typeof v !== 'number' || mentions.NaN || !(other?.$nan || other?.$inf)) return other
    }
    if (Array.isArray(v)) {
      const list = Array.from({ length: pick([1, 1, 1, 2, 0]) }, () => almost(v[0], name))
      // includes('default') does not say what else may be in there.
      if (typeof v[0] === 'string' && chance(30)) list.push(chance(70) && words.length ? word() : text(name))
      return list
    }
    // Any text and any number would do there, see ORDINARY in lib/expects.mjs.
    if (v === 'x' && chance(60)) return text(name)
    if (v === 5 && chance(60)) return number(name)
    if (!v || typeof v !== 'object' || Object.keys(v)[0]?.startsWith('$')) return copyOf(v)
    // As many keys, but one of them has another name, or nothing in it: { a: undefined } is not { b: undefined }.
    return Object.fromEntries(
      Object.entries(v)
        .filter(() => !chance(6))
        .map(([k, x]) => [chance(4) ? pick(KEYS) : k, chance(3) ? { $u: 1 } : (usual(k) ?? almost(x, k))]),
    )
  }
  // Everything is in its place, but on an error, on an instance of some class or on an object without a parent.
  const dressed = (v) => {
    const plain = v && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v)[0]?.startsWith('$')
    if (!plain || !chance(12)) return v
    return pick([{ $err: { message: 'x', ...v } }, { $foo: v }, { $bare: v }, { $call: v }])
  }
  // flat(3): only a list that goes deeper than that shows it. Below ten levels nobody can look into a question any
  // more (deep in child.mjs), so nobody is certain about flat(8), see DEEP in lib/mine.mjs.
  const levels = flats.filter((n) => n > 0 && n <= 7)
  const nested = () => {
    let v = number()
    for (let n = pick(levels) + 1 + roll(2); n > 0; n--) v = chance(30) ? [v, text()] : [v]
    return v
  }
  const anything = (depth, name) => {
    if (!depth && levels.length && chance(15)) return nested()
    // Nobody wrote down that it is a callback. () => 1 does not tell the largest from the smallest.
    if (!depth && chance(4))
      return { $cb: { r: ANY, k: roll(6), a: [number(name), number(name), anything(1, name)] } }
    if (!depth && fulls.length && chance(35)) return dressed(almost(pick(fulls)))
    const usually = usual(name)
    if (usually !== undefined) return usually
    if (mentions.Error && depth < 2 && chance(20)) return oops()
    const k = roll(100)
    if (k < 38) return text(name)
    if (k < 52) return number(name)
    if (k < 58) return chance(50)
    if (k < 64) return null
    if (k < 67) return { $u: 1 }
    if (depth < 3) {
      if (k < 78) {
        const n =
          exact.length && chance(60)
            ? Math.min(12, pick(exact))
            : counts.length && !long && chance(12)
              ? some()
              : roll(4)
        // Most lists hold one kind of thing.
        const kind = pick([number, text, () => record(depth + 1), null, null])
        return Array.from({ length: n }, () => (kind ? kind(name) : anything(depth + 1, name)))
      }
      if (k < 93) return dressed(record(depth + 1))
      if (k < 96) return oops()
    }
    return k < 98
      ? date()
      : pick([
          { $map: 1 },
          { $set: 1 },
          { $fn: 1 },
          { $nan: 1 },
          { $inf: 1 },
          { $big: 1 },
          { $buf: 'hello' },
          { $re: 1 },
        ])
  }
  const oops = () => ({
    $err: { message: text(), ...(chance(30) && { name: text() }), ...(chance(50) && record(1)) },
  })
  const record = (depth) => {
    const v = !depth && fulls.length && chance(40) ? almost(pick(fulls)) : null
    const made = v && typeof v === 'object' && !Array.isArray(v) ? v : table((k) => anything(depth, k))
    if (!depth) last = made
    return made
  }
  // Nobody passes NaN on purpose where a number belongs. Code that knows about it says so, and where anything goes, it
  // may come up as well.
  const open = new WeakMap()
  const isOpen = (s) => {
    if (!open.has(s)) open.set(s, /"t":"(unknown|record|hole|none)"/.test(JSON.stringify(s)))
    return open.get(s)
  }
  const suits = (s, v) =>
    fits(s, v) && (Boolean(mentions.NaN) || isOpen(s) || !/"\$(nan|inf)"/.test(JSON.stringify(v) ?? ''))
  // How much may still go into this question. Lists in lists in lists would never end.
  let room = 0
  let thin = false // hardly anything that may be left out is there
  const list = (n, make) => {
    if (room < 0) n = Math.min(n, 1)
    const out = []
    for (let i = 0; i < n; i++) out.push(i && chance(20) ? pick(out) : make())
    return out
  }
  const some = () => {
    if (!counts.length || long || !chance(8)) return pick([0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 8])
    long = true
    return pick(counts) + pick([-1, 0, 1, 2])
  }

  const make = (s, name, top) => {
    room--
    if (s.o && chance(room < 0 ? 80 : thin ? 85 : 22))
      return name === undefined || top ? { $u: 1 } : { $omit: 1 }
    if (s.z && chance(18)) return null
    switch (s.t) {
      case 'string':
        return text(name)
      case 'number':
        return number(name)
      case 'boolean':
        return chance(50)
      case 'lit':
        return s.v
      case 'date':
        return date()
      case 'unknown':
        return s.h && chance(50) ? almost(pick(s.h), name) : anything(0, name)
      case 'record':
        if (s.w && chance(20)) return pick([...ANY_OBJECT, date()])
        if (s.h && chance(50)) {
          const v = almost(pick(s.h), name)
          if (fits(s, v)) return v
        }
        return record(0)
      case 'error':
        return oops()
      case 'url':
        return { $url: [address(), 'https://example.com/a'].find((s) => URL.canParse(s)) }
      case 'regexp':
        return words.length && chance(60)
          ? { $re: [plainly(String(word())), pick(['', 'g', 'i', 'u'])] }
          : pick(PATTERNS)
      case 'bytes':
        // Files from Windows often start with a byte order mark.
        return {
          $bytes: [...(chance(12) ? [0xef, 0xbb, 0xbf] : []), ...Array.from({ length: roll(9) }, byte)],
          ...(chance(25) && { at: 8 }),
        }
      case 'buffer':
        // A sign that takes three bytes, in two pieces.
        if (half && chance(60)) {
          half = false
          return { $buf: [0xac, 0x41] }
        }
        half = chance(18)
        return {
          $buf: half
            ? [0x42, 0xe2, 0x82]
            : chance(8)
              ? [0xff, 0xfe]
              : chance(12)
                ? '\ufeff' + text()
                : text(),
        }
      case 'fn':
        // Every other one answers with something from the code. Math.min(0, 32 - ascent) needs more than a 3.
        return {
          $cb: {
            r: s.r,
            k: chance(4) ? 'throw' : roll(6),
            ...(chance(50) && { a: [make(s.r), make(s.r), make(s.r)] }),
          },
        }
      case 'none':
        return { $u: 1 }
      case 'union':
        return make(pick(s.of), name)
      case 'array':
        return list(some(), () => make(s.of))
      case 'tuple':
        return s.of.map((x) => make(x))
      case 'set':
        return { $set: list(some(), () => make(s.of)) }
      case 'map':
        return { $map: list(some(), () => [make(s.k), make(s.v)]) }
      case 'dict':
        return table((k) => make(s.of, k))
      case 'object': {
        // What the code hopes to get, if that is of this type.
        if (fulls.length && chance(20)) {
          const v = almost(pick(fulls), name)
          if (v && typeof v === 'object' && !Array.isArray(v) && suits(s, v)) return v
        }
        const o = {}
        for (const [k, v] of Object.entries(s.p)) {
          const y = make(v, k)
          if (y?.$omit !== 1) o[k] = y
          // { ...defaults, ...options }: a part that is there with nothing in it is not one that is missing.
          else if (chance(8)) o[k] = { $u: 1 }
        }
        // Types say what has to be there, not what else there is: { ...user } and { id: user.id } are not the same.
        if (chance(6)) o.more = pick([1, 'x', true])
        return o
      }
      default:
        return { $hole: 1 }
    }
  }
  const roots = need.flatMap((s, i) => (/^(unknown|record|dict|object|array)$/.test(s.t) ? [i] : []))
  const ways = need.flatMap((s, i) => (s.t === 'string' || s.t === 'array' ? [i] : []))
  const alike = need.flatMap((s, i) => need.flatMap((t, j) => (i !== j && s.t === t.t ? [[i, j]] : [])))
  // For Object.is two NaN are the same, for === they are not. That has to come up, not just now and then.
  const nan = { $nan: 1 }
  const twins = mentions.NaN
    ? alike.flatMap(([a, b]) =>
        [nan, [nan], { a: nan }, [{ a: nan }]]
          .filter((v) => a < b && fits(need[a], v) && fits(need[b], v))
          .map((v) => need.map((s, i) => (i === a || i === b ? v : make(s, undefined, true)))),
      )
    : []
  return () => {
    if (twins.length) return twins.pop()
    used = []
    last = null
    moments = [NOW]
    half = false
    long = false
    room = chance(10) ? 600 : 120
    thin = chance(12)
    scale = chance(55) ? pick([10, 10, 100, 1, 0.1, 0.1, 0.2]) : 0
    letters = chance(20) ? pick(['ab', 'abc', 'aB ', 'a-b', 'a/.', 'x1,']) : ''
    const name = (i) => (names[i]?.length ? pick(names[i]) : undefined)
    const out = need.map((s, i) => make(s, name(i), true))
    // Whoever compares two things has to see two that are the same, and two that nearly are.
    if (alike.length && chance(18)) {
      const [a, b] = pick(alike)
      const twin = chance(50) ? copyOf(out[a]) : almost(out[a])
      if (suits(need[b], twin)) out[b] = twin
    }
    // hasCode(error, 'ENOENT'): exactly what is in there.
    if (roots.length && need.length > 1 && chance(15)) {
      const [i, j] = [pick(roots), pick([...need.keys()])]
      // An id is a number here and a text there.
      const all = i !== j ? inside(out[i]).flatMap((v) => (typeof v === 'number' ? [v, String(v)] : [v])) : []
      // cut(messages, 200): just as many as there are, or one less.
      if (i !== j && need[j].t === 'number' && chance(50)) out[j] = pick(sizesIn(out[i])) - pick([0, 0, 1])
      else {
        const known = all.filter((v) => fits(need[j], v))
        if (known.length) out[j] = pick(known)
      }
    }
    // get(settings, ['editor', 'font']), get(list, [0, 'id']): the way into one of the values.
    if (roots.length && ways.length && chance(12)) {
      const [i, j] = [pick(roots), pick(ways)]
      const keys = into(out[i])
      const v =
        need[j].t === 'string'
          ? asText(keys)
          : keys.map((k) => (chance(50) && /^\d+$/.test(k) ? Number(k) : k))
      if (i !== j && keys.length && fits(need[j], v)) {
        out[j] = v
        // And now and then there is hardly anything to be found.
        const box = copyOf(out[i])
        const at = keys.slice(0, -1).reduce((x, k) => x[k], box)
        if (typeof at[keys.at(-1)] === 'string' && chance(40)) {
          at[keys.at(-1)] = pick([' ', '', '\n', ' x '])
          out[i] = box
        }
      }
    }
    // Now and then the parameters that may be left out as well.
    if (variants.length && chance(60))
      for (const [i, s] of pick(variants).entries())
        out.push(s.t === 'hole' ? { $u: 1 } : make(s, name(need.length + i), true))
    return rest ? [...out.slice(0, -1), ...[out.at(-1)].flat()] : out
  }
}
