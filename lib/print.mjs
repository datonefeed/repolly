// Writes questions and answers the way a person would type them.
import { MINOR } from '../engine/worth.mjs'
const key = (k) => (/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k))
const day = (ms) => {
  if (Number.isNaN(+new Date(ms))) return 'invalid'
  const iso = new Date(ms).toISOString()
  return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.replace(/(:00)?\.000Z$/, 'Z')
}
const shorten = (s, max) =>
  s.length > max ? s.slice(0, Math.ceil(max * 0.6)) + '…' + s.slice(-Math.floor(max * 0.25)) : s
// Spaces and marks that cannot be seen, or not be told from an ordinary space, are written as numbers.
const INVISIBLE =
  /[\u007f-\u00a0\u00ad\u0300-\u036f\u1680\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\ufeff]/g
const quote = (s) =>
  JSON.stringify(s).replace(INVISIBLE, (c, at, all) =>
    /[\u0300-\u036f]/.test(c) && at > 1 ? c : '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'),
  )
const ODD = {
  $u: () => 'undefined',
  $omit: () => 'undefined',
  $nan: () => 'NaN',
  $inf: (v) => (v < 0 ? '-Infinity' : 'Infinity'),
  $n: (v) => (v === '-0' ? '-0' : v),
  $big: () => '10n',
  $many: ([n, ...some], go) =>
    `[${some.slice(0, 2).map(go).join(', ')}, …], ${n.toLocaleString('en')} of them`,
  $rep: ([s, n, before, after]) =>
    [
      before && quote(before),
      `${quote(s)}.repeat(${Math.ceil(n / s.length)})${n % s.length ? `.slice(0, ${n})` : ''}`,
      after && quote(after),
    ]
      .filter(Boolean)
      .join(' + '),
  $box: (v, go) => `new ${{ string: 'String', number: 'Number' }[typeof v] ?? 'Boolean'}(${go(v)})`,
  $s: (v, _, { $for: shared }) => (shared ? v.replace('Symbol', 'Symbol.for') : v),
  $sym: () => 'Symbol()',
  $date: (v) => (day(v ?? NaN) === 'invalid' ? 'new Date(NaN)' : `new Date("${day(v)}")`),
  $d: (v) => (v === null ? 'Invalid Date' : `Date ${day(Date.parse(v))}`),
  $url: (v) => `new URL("${v}")`,
  $re: (v, _, { at }) =>
    (typeof v === 'string' ? v : Array.isArray(v) ? `/${v[0]}/${v[1]}` : '/x/') +
    (at || v[2] > 0 ? ` with lastIndex ${at || v[2]}` : ''),
  $list: (v, go, { $list: _, ...more }) => `${go(v)} with ${go(more)}`,
  $buf: (v) => `Buffer.from(${typeof v === 'string' ? quote(v) : `[${v.join(', ')}]`})`,
  $bytes: (v) => `new Uint8Array([${(Array.isArray(v) ? v : [1, 2]).join(', ')}])`,
  $b: ([name, n]) => `${name}(${n} bytes)`,
  $map: (v, go) => `new Map(${Array.isArray(v) ? go(v) : ''})`,
  $set: (v, go) => `new Set(${Array.isArray(v) ? go(v) : '[1]'})`,
  $it: ([name, ...list], go) => `${name || 'Iterator'} ${go(list)}`,
  $j: (v, go) => go(v),
  $fn: () => '() => 1',
  // One of them takes itself off the list as soon as it is called.
  $cb: (v, _, { $off }) => (v.k === 'throw' ? '() => { throw … }' : `callback${$off ? ' that leaves' : ''}`),
  // The very same thing, and not one that looks like it. In a method the first argument is this.
  $same: ([nr, ...path]) =>
    (typeof path[0] === 'string' ? 'the same one as in ' : `the same one as arguments[${nr}]`) +
    path.map((k, i) => (typeof k === 'number' ? `[${k}]` : i ? `.${k}` : k)).join(''),
  // Which of the callbacks it is: by its name, and whether it is the first or the second one that came in.
  $f: (v) => (typeof v !== 'string' || !v ? 'function' : v.replace(/^#/, 'callback#').replace('#', ' #')),
  $o: (v) => `${v || 'object'} {…}`,
  $hole: () => '…',
  $foo: (v, go) => (typeof v === 'object' ? `Object.assign(new Foo(), ${go(v)})` : 'new Foo()'),
  $call: (v, go) => `Object.assign(() => 1, ${go(v)})`,
  $args: () => "(function () { return arguments })('a', 1)",
  $tag: (v) => `{ [Symbol.toStringTag]: "${v}", a: 1 }`,
  $bare: (v, go) =>
    typeof v === 'object'
      ? `Object.assign(Object.create(null), ${go(v)})`
      : v
        ? 'Object.create(null, …)'
        : 'Object.create(null)',
  $loop: () => '[circular]',
  $ring: (p) =>
    p === 'cause' ? 'two errors that cause each other' : `two objects, each the ${p} of the other`,
  $str: (v) => `{ toString: () => "${v}" }`,
  $long: ([n, first], go) => `[${go(first)}, … ${n} items]`,
}

const WHOLE = 5000
export function js(x, max = 70, depth = 0) {
  const go = (v) => js(v, max, depth + 1)
  if (x === null || x === undefined) return String(x)
  if (typeof x === 'string') return shorten(quote(x), max)
  if (typeof x !== 'object') return String(x)
  const deep = depth > (max < WHOLE ? 3 : 20)
  if (Array.isArray(x)) return deep ? '[…]' : fit(x.map(go), '[', ']', max)
  if (x.$err) {
    const { message = 'boom', name, ...rest } = x.$err
    const more = Object.keys(rest).length ? `, ${go(rest)}` : ''
    const text = typeof message === 'string' ? shorten(message, 40) : 'boom'
    return `new ${/^\w+Error$/.test(name ?? '') ? name : 'Error'}(${quote(text)}${more})`
  }
  if (x.$e) {
    const { $e, ...rest } = x
    const more = !deep && Object.keys(rest).some((k) => k !== 'name') ? `, ${go(rest)}` : ''
    return `${$e[0]}(${JSON.stringify(shorten($e[1], 60))}${more})`
  }
  const first = Object.keys(x)[0]
  if (first?.startsWith('$') && ODD[first]) return ODD[first](x[first], go, x)
  if (deep) return '{…}'
  // The class it comes from, and what Object.keys does not show.
  const { $c: name, $h: hidden = [], ...open } = x
  // Another class of the same name, whose methods are written differently.
  const own = ([names]) => `its own ${names.replaceAll(',', ' and ')}`
  const items = [
    ...Object.entries(open).map(([k, v]) =>
      k === '$more' ? '…' : k === '$m' ? own(v) : `${key(k)}: ${go(v)}`,
    ),
    ...hidden.map(([k, v]) => `[${k}]: ${go(v)}`),
  ]
  return (name ? name + ' ' : '') + (fit(items, '{ ', ' }', max) || '{}')
}
// As many items as fit.
function fit(items, open, close, max) {
  if (!items.length) return open.trim() + close.trim()
  const out = []
  let n = 0
  for (const s of items) {
    if (out.length && n + s.length > max) {
      out.push('…')
      break
    }
    out.push(s)
    n += s.length + 2
  }
  return open + out.join(', ') + close
}
const parsed = (text, max) => {
  try {
    return js(JSON.parse(text), max)
  } catch {
    // It was cut, so it can only be shown as it is.
    const plain = text
      .replace(/\{"\$[of]":(?:"([\w$]*)(#\d+)?"|1)\}/g, (_, name, n) =>
        n ? `${name || 'callback'} ${n}` : name || 'function',
      )
      .replaceAll('{"$u":1}', 'undefined')
      .replace(/"([A-Za-z_$][\w$]*)":/g, '$1: ')
    return shorten(plain, max)
  }
}
export const num = (n) => n.toLocaleString('en-US')
export const many = (n, one, more = one + 's') => `${num(n)} ${n === 1 ? one : more}`
// f: the function, or only its name. A method gets the object it belongs to in front: Cart.total.call({ price: 2 }, 3)
export const call = (f, args) =>
  `${f.name ?? f}${f.self ? '.call' : ''}(${args.map((a) => js(a, 50)).join(', ')})`
// { v } or { e }, with { plus } for what else is in an error, { now } if the input was changed and { calls } if it called
// or logged something.
export function answer(a, max = 70) {
  if (!a) return 'no answer'
  const [name, ...message] = (a.e ?? '').split(':')
  const main =
    a.e === undefined
      ? `${a.later ? 'resolves to ' : ''}${parsed(a.v, max)}`
      : `${a.later ? 'rejects with' : 'throws'} ${name}${message.length && message.join(':') ? `: ${shorten(message.join(':'), max - 10)}` : ''}`
  const after =
    (a.plus ? `, with ${parsed(a.plus, max)}` : '') +
    (a.last ? `, which becomes ${parsed(a.last, max)} later on` : '') +
    (a.now ? `, input becomes ${parsed(a.now, max)}` : '') +
    (a.wrote ? `, what it was handed becomes ${parsed(a.wrote, max)}` : '')
  let said = ''
  if (a.calls) {
    try {
      const [first] = JSON.parse(a.calls)
      said =
        typeof first[0] === 'string' && first[0].startsWith('console.')
          ? `, logs ${first
              .slice(1)
              .map((x) => js(x, Math.max(40, max - 30)))
              .join(' ')}`
          : `, calls ${a.by ?? 'back'} with ${js(first, Math.max(40, max - 30))}`
    } catch {
      said = `, calls ${a.by ?? 'back'}`
    }
  } else if (a.by) said = `, calls ${a.by}`
  if (a.early !== undefined) said += a.early ? ' and goes on after that' : ' only after that'
  if (a.lost) said += `, and nobody catches ${shorten(a.lost, max - 10)}`
  // The answers only differ on another computer than the usual one, or at another time.
  const where =
    (a.tr ? ' in Turkish' : '') +
    (a.win ? ' on Windows' : '') +
    (a.yr ? ' a year later' : '') +
    (a.md ? `, when ${MOODS[a.md]}` : '')
  return main + after + said + where
}
const howOften = ({ calls = '[]' }) => {
  try {
    const n = JSON.parse(calls).length
    return n === 1 ? ', once' : `, ${n} times`
  } catch {
    return ''
  }
}
// See MOODS in engine/jail.mjs.
const MOODS = {
  lively: 'every call takes time and answers something else',
  first: 'the first call fails',
  second: 'the second call fails',
  third: 'the third call fails',
  twice: 'it is called twice at once',
  meanwhile: 'somebody changes its input while it waits',
}
// The same answer, but not the same kind of thing: see nature() in engine/child.mjs.
export function sorts(list) {
  if (!list.every(Boolean)) return null
  const words = list.map(({ sort: _, ...a }) => JSON.stringify(a))
  const nature = list.map((a) => a.sort ?? '')
  if (new Set(words).size > 1 || new Set(nature).size === 1) return null
  // What it did on the way: see handed() and inTurns().
  const [bare, told, turns] = [/^.*?(?= told | turns | \w{6,}|$)/, / told (\S*)/, / turns (\S*)/].map((re) =>
    nature.map((s) => re.exec(s)?.at(-1) ?? ''),
  )
  const differ = (all) => new Set(all).size > 1
  if (!differ(bare)) {
    const [own, waits] = [told.map((s) => s.includes('=')), turns.map((s) => s.includes('1'))]
    if (differ(told) && differ(own))
      return own.map((yes) =>
        yes ? ', and the callback gets the thing itself' : ', and the callback gets a copy',
      )
    if (differ(turns) && differ(waits))
      return waits.map((yes) =>
        yes ? ', and it waits between the calls' : ', and all of the calls come at once',
      )
    return nature.map((_, i) => (i ? ', but not in the same order on the way' : ''))
  }
  const frozen = nature.map((s) => s.includes('!'))
  if (new Set(frozen).size > 1) return frozen.map((yes) => (yes ? ', frozen' : ', which can be changed'))
  if (new Set(nature.map((s) => s.startsWith('0='))).size > 1)
    return nature.map((s) => (s.startsWith('0=') ? ', the very one it was given' : ', a new one'))
  return nature.map((s) => (s ? ', with parts of the input in it' : ', with nothing of the input in it'))
}
// Do two answers part ways just where one of them was cut short?
function alikeSoFar(a, b) {
  let at = 0
  while (at < a.length && a[at] === b[at]) at++
  return a === b || [a, b].some((s) => s.slice(at, at + 3).includes('…'))
}
// What several functions said to one question. If different answers look alike because they had to be cut short,
// then this shows the part in which they differ.
export function told(list) {
  const kinds = sorts(list)
  if (kinds) return list.map((a, i) => answer(a) + kinds[i])
  const short = list.map((a) => answer(a))
  const raw = list.map((a) => JSON.stringify(a))
  const alike = short.map((s, i) => short.some((t, k) => raw[k] !== raw[i] && alikeSoFar(s, t)))
  if (!alike.includes(true)) return short
  const long = list.map((a) => answer(a, WHOLE))
  const twins = long.filter((_, i) => alike[i])
  let at = 0
  while (twins.every((s) => at < s.length && s[at] === twins[0][at])) at++
  if (new Set(twins).size === 1) {
    // Both of them call back with "x", and one of them does it three times.
    const often = list.map(howOften)
    return new Set(often).size > 1 ? short.map((s, i) => s + often[i]) : short
  }
  const from = at < 40 ? 0 : at - 24
  return long.map((s) => (from ? '…' : '') + s.slice(from, from + 64) + (s.length > from + 64 ? '…' : ''))
}
// How much a reader has to take in to see what an example shows. Everybody knows what formatTokens(1000) should say.
// It takes a moment for formatTokens(NaN), and longer for "\u001b[31m".
function reading([ask, answers]) {
  const text = JSON.stringify(ask)
  const count = (re) => text.match(re)?.length ?? 0
  let n = text.length
  n += 40 * count(/""|"\s+"|"(?:\\n|\\t|\\r)+"/g) + 25 * count(/null/g)
  n += 15 * count(/"\$\w+"/g) + 15 * count(/"\$(?!nan|inf|date|u)\w+"/g)
  n += 30 * count(/\\u|\\[tr\\]|[^\x20-\x7e\u00c0-\u01b0\u1ea0-\u1ef9]/g)
  n += 20 * count(/[\u0130\u0131]/g) + 4 * count(/[^\w\s"[\]{}:,.$\u00c0-\u01b0\u1ea0-\u1ef9]/g)
  n += 20 * count(/\d{16}|\de[+-]?\d/g) + 8 * count(/(?<![\w."])(?:-\d|0(?![.\d]))/g)
  for (const a of told([answers].flat()))
    n += Math.max(0, a.length - 40) / 2 + (/^throws|^null$|^undefined$|^no answer$/.test(a) ? 20 : 0)
  return n
}
// An example is better when it tells all the versions apart, and when it is about more than a blank.
const kinds = (texts) => new Set(texts).size
export function weight([ask, answers]) {
  const says = told([answers].flat())
  const bare = says.map((s) => s.replace(/\\[nrt]|\s/g, ''))
  return (
    reading([ask, answers]) +
    (kinds(says) < says.length ? 200 : 0) +
    (kinds(says) > 1 && kinds(bare) === 1 ? 30 : 0)
  )
}
export const plainest = (show) => show.reduce((a, b) => (weight(b) < weight(a) ? b : a))
// 9999.00005 and 9999.00005001 may well be the same number. A computer has to round, and two ways to get there can end up
// on two sides of an edge. Whole numbers are not rounded, so a thousandth of a second more is never meant by this.
// "2251799813685247.2" and "2251799813685247.3" are both 2251799813685247.25, and there is no number in between.
const few = (text) =>
  text.replace(/\d+\.\d+/g, (x) => (x.length > 16 ? String(Number(Number(x).toPrecision(15))) : x))
const near = (a, b) => {
  if (typeof a === 'string' && typeof b === 'string') return a === b || few(a) === few(b)
  if (typeof a === 'number' && typeof b === 'number')
    return (
      a === b ||
      (!(Number.isSafeInteger(a) && Number.isSafeInteger(b)) &&
        Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b)))
    )
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return a === b
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((k) => Object.hasOwn(b, k) && near(a[k], b[k]))
}
const opened = (answer) =>
  Object.fromEntries(
    Object.entries(answer ?? {}).map(([k, v]) => {
      try {
        return [k, typeof v === 'string' ? JSON.parse(v) : v]
      } catch {
        return [k, v]
      }
    }),
  )
const inOrder = (x) =>
  JSON.stringify(x, (_, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  )
const differ = (answers, test) => {
  const [first, ...rest] = [answers].flat().map(opened)
  const text = JSON.stringify(first)
  return rest.every((x) => test(first, x)) && rest.some((x) => JSON.stringify(x) !== text)
}
// { a: 1, b: 2 } and { b: 2, a: 1 }
export const onlyOrder = ([, answers]) => differ(answers, (a, b) => inOrder(a) === inOrder(b))
export const onlyRounding = (x) => differ(x[1], near) && !onlyOrder(x)
// Two words or more, like hueDistance or parse_date. A repo can have two functions called title that have nothing to do
// with each other, but hardly two called hueDistance.
const precise = (name) => /[a-z\d][A-Z]|[^_$]_[^_$]/.test(name)
// Nobody writes the same eighty words twice by chance.
const copied = (q) => q.like >= 85 && q.size >= 80
// Why a difference is rarely a mistake, or null.
// name: they go by different names, so nobody ever said that they do the same. mapGroqError was copied from
//   mapMistralError and changed on purpose.
// edge: only over an empty text, a blank, or null here and undefined there. Unless the code was copied: then somebody
//   thought of the empty text in one place and not in the other.
// own: whenever one of them has something to say, the other one says something else.
export function rarely(q) {
  if (new Set(q.names).size > 1) return 'name'
  const matters = Object.keys(q.over).some((way) => !MINOR.has(way))
  if (!matters && !(copied(q) && q.over.hollow)) return 'edge'
  return q.said < 10 ? 'own' : null
}
// packages/json/src/lexer.ts and packages/css/src/css-lexer.ts: the same job for two different things.
export function mirrored(one, other) {
  const [a, b] = [one, other].map((file) => file.split('/'))
  const at = a.findIndex((part, i) => part !== b[i])
  if (a.length !== b.length || at < 0 || at === a.length - 1) return false
  const without = (parts, word) => parts.join('/').replaceAll(word, '*')
  let same = 0
  while (a[at][same] && a[at][same] === b[at][same]) same++
  const [x, y] = [a[at].slice(same), b[at].slice(same)]
  return without(a, a[at]) === without(b, b[at]) || Boolean(x && y && without(a, x) === without(b, y))
}
// How likely it is a mistake, among those that may be one. We read a few hundred of them and wrote down what the real
// mistakes had in common, see bench/review.md.
function rank(q, by) {
  const [first, ...rest] = q.versions.map((v) => by?.get(v[0]))
  return (
    (precise(q.names[0]) ? 50 : 0) +
    (copied(q) ? 20 : 0) +
    q.like / 5 +
    q.luck / 5 +
    // Whoever exports a function wants others to use it, and still there are two.
    (first?.exp && rest.every((f) => f.exp) ? 15 : 0) -
    (first && rest.every((f) => mirrored(first.file, f.file)) ? 30 : 0) -
    // A helper for a test need not be as careful as the real thing.
    (q.test ? 40 : 0) -
    (weight(plainest(q.show)) >= 45 ? 20 : 0)
  )
}

// The versions that really part ways. The likely mistakes come first. The others come last and say why (aside), and
// before them a second meeting of the same two. by: the functions by their number.
export function drifted(apart, by) {
  const all = apart.flatMap((q) => {
    const show = q.show.filter((x) => !onlyRounding(x) && !onlyOrder(x))
    if (!show.length) return []
    const aside = rarely(q)
    return [{ ...q, show, ...(aside && { aside }) }]
  })
  const ranks = new Map(all.map((q) => [q, rank(q, by)]))
  const met = new Set()
  const again = new Set()
  const last = (q) => (q.aside ? 2 : again.has(q) ? 1 : 0)
  const sorted = all.sort((a, b) => last(a) - last(b) || ranks.get(b) - ranks.get(a))
  for (const q of sorted) {
    const pair = `${q.versions[0][0]} ${q.versions[1][0]}`
    if (met.has(pair)) again.add(q)
    met.add(pair)
  }
  return sorted.sort((a, b) => last(a) - last(b))
}
// Versions that say the same to this one question, together: [[answer, functions]].
export function byWord(versions, answers) {
  const says = told(answers)
  return [...Map.groupBy(versions.keys(), (k) => says[k])].map(([said, ks]) => [
    said,
    ks.flatMap((k) => versions[k]),
  ])
}
// Why everybody else was not asked. The biggest group comes first.
export function leftOut({ named, ran, left }) {
  if (!left || named <= ran) return ''
  const words = {
    async: 'async',
    outside: 'reach outside',
    nothing: 'take nothing',
    react: 'React',
    other: 'other',
  }
  const list = Object.entries(left)
    .filter(([, n]) => n > 0)
    .sort(([a, n], [b, m]) => (a === 'other') - (b === 'other') || m - n)
    .map(([why, n]) => `${num(n)} ${words[why]}`)
  return `${num(named - ran)} more were not asked: ${list.join(', ')}.`
}
