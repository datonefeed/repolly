// Extra questions made from the words, numbers and patterns inside the functions themselves.
import { inTime, take } from '../engine/shapes.mjs'
import {
  CURRENCIES,
  MIDDLES,
  NEARLY,
  LOOSE_JSON,
  APIECE,
  INSIDE,
  MONTH_ENDS,
  SORTED,
  STEPS,
  STUMBLES,
  TWICE,
  ANY_OBJECT,
  ZONES,
  COMPOSED,
  CASES,
  LINKS,
  NOW,
  ODD_DATES,
  ODD_JSON,
  isHost,
  isOurTime,
  ODD_NUMSTR,
} from '../engine/values.mjs'
import { hopes } from './expects.mjs'
import { CATCH, corners } from './patterns.mjs'
import { UNKNOWN } from './spell.mjs'

// Words and numbers for the questions about one function. m: what lib/mine.mjs found in it.
// raw: every word as it is, and texts from every corner of its patterns. strs: the same with something around it.
const isJson = (v) => !/"\$\w+":/.test(JSON.stringify(v))
const isName = (w) => /^[\w.-]{1,30}$/.test(w)
const parses = (s) => {
  try {
    return Boolean(JSON.parse(s))
  } catch {
    return false
  }
}
export function material(m) {
  const strs = []
  for (const L of take(m.s, 260)) {
    strs.push(L + 'hello', 'hello' + L, 'a' + L + 'b', L + L + 'x')
    if (/[a-z]/i.test(L)) strs.push(L.toUpperCase(), ' ' + L + ' ')
    if (/^[\w-]+(\.[\w-]+)+$/.test(L))
      strs.push('https://' + L, 'https://' + L + '/x', 'https://sub.' + L, 'me@' + L)
    if (isHost(L)) strs.push(`https://${L}/a/b`, `https://${L}/a/b.git`, `git@${L}:a/b.git`)
    if (/^https?:/.test(L)) strs.push(L + '/x', L.replace(/^https:/, 'http:'))
  }
  // ".." can also come as "%2e%2e", and only some look twice.
  if (m.g.some((g) => /^(decodeURI|unescape)/.test(g)))
    for (const L of take(m.s, 60).filter((L) => L && L.length < 16)) {
      const hidden = [...Buffer.from(L)].map((b) => '%' + b.toString(16).padStart(2, '0')).join('')
      strs.push(hidden, hidden.toUpperCase(), `a/${hidden}/b`)
    }
  // Code that mentions quotes or brackets is also asked about patterns inside them.
  const pairs = ['""', "''", '``', '[]', '()', '{}'].filter(([open]) =>
    [...m.s, ...m.r].some((x) => x.includes(open)),
  )
  const fitting = []
  const groups = [] // texts with a gap where the pattern catches something
  const holed = [] // texts with a gap, for a pattern that is made from one of the parameters
  const filled = (s) => (s.includes(UNKNOWN) ? (holed.push(s), s.replaceAll(UNKNOWN, 'abc')) : s)
  const each = Math.max(6, Math.floor(500 / Math.max(1, m.r.length)))
  for (const r of m.r) {
    const all = corners(r)
    const [good, near] = [all.good.map(filled), all.near.map(filled)]
    groups.push(...take(all.groups, 6))
    fitting.push(...take(good, each), ...take(near, Math.ceil(each / 2)))
    for (const s of take(good, 10)) strs.push('a ' + s + ' b', s + s)
    for (const s of take(good, 4)) strs.push('hello' + s, s + 'hello')
    for (const s of good.slice(0, 2)) for (const [open, close] of pairs) strs.push(`x${open}a${s}b${close}y`)
  }
  // A pattern that looks for `"name":` means the name of something in JSON.
  if (m.g.includes('JSON'))
    fitting.push(
      ...take(fitting, 80)
        .flatMap((s) => [`{${s}1}`, `{${s}}`].find(parses) ?? [])
        .slice(0, 40),
    )
  // 'Arial' ; is a font as well. The marks that the code knows, right after a word and after a space.
  const marks = m.s.filter((x) => /^[^\w\s]{1,2}$/.test(x)).slice(0, 8)
  for (const mark of marks) for (const s of ['ab', ...take(fitting, 6)]) strs.push(s + ' ' + mark, s + mark)
  // trim() takes away more kinds of space than new URL() or a pattern with a plain space in it.
  if (m.g.includes('trim'))
    for (const s of [
      'ab',
      ...(m.g.includes('URL') ? ['https://example.com/a'] : []),
      ...take(m.s, 4),
      ...take(fitting, 4),
    ])
      strs.push('\u00a0' + s, s + '\u00a0', '\n' + s + '\t')
  // slice(0, 8_000): only a text or a list that is longer than that shows it.
  const sizes = m.n.filter((n) => Number.isInteger(n) && n > 1)
  const digits =
    m.g.some((x) => /^(Number|parseInt|parseFloat|BigInt)$/.test(x)) || m.r.some((r) => /\\d|0-9/.test(r))
  const long = sizes
    .filter((n) => n >= 12 && n <= 200_000)
    .slice(0, 16)
    .flatMap((n) => [
      // The name of a computer may have 253 letters, but only 63 of them between two dots.
      { $rep: ['abcdefghi.', n] },
      { $rep: ['abcdefghi.', n + 1] },
      { $rep: ['x', n - 1] },
      { $rep: ['x', n] },
      { $rep: ['ab ', n + 1] },
      // Is it trimmed before it is cut, or after?
      { $rep: ['x', n, ' '] },
      { $rep: ['x', n - 1, '', ' x'] },
      ...(m.g.includes('URL')
        ? [n - 2, n - 1, n].map((k) => ({ $rep: ['x', k, 'https://example.com/'] }))
        : []),
      // One sign, seven code points, eleven units.
      { $rep: ['👨‍👩‍👧‍👦', 2 * n] },
    ])
  // The limit is for all of it: JSON puts two quotes around a text, and name + '_idx' is four longer than the name. Or
  // the text has to begin with something and be just that long.
  const short = take(
    m.s.filter((w) => w.length < 20),
    6,
  )
  for (const n of sizes.filter((n) => n >= 8 && n <= 200_000).slice(0, 4))
    for (const more of [-1, 0, 1]) {
      const sum = [...(m.g.includes('JSON') ? [2] : []), ...short.map((w) => w.length)].map(
        (k) => n - k + more,
      )
      for (const k of new Set(sum)) if (k > 0) long.push({ $rep: ['x', k] })
      if (n <= 300)
        for (const w of short) if (n > w.length) long.push(w + 'x'.repeat(n - w.length + Math.max(0, more)))
    }
  // Three spaces are fine, four are too many.
  if (m.s.some((x) => x.includes(' ')) || m.r.some((r) => /\\s| /.test(r)))
    for (const n of sizes.filter((n) => n < 9).slice(0, 3))
      for (const w of ['ab', ...short.slice(0, 4), ...take(fitting, 6)])
        for (const more of [-1, 0, 1]) long.push(' '.repeat(n + more) + w)
  // A number is still a number when it is that long.
  if (digits)
    for (const n of sizes.filter((n) => n <= 5000).slice(0, 8))
      long.push({ $rep: ['0', n] }, { $rep: ['0', n + 1] })
  const lists = sizes
    .filter((n) => n <= 300)
    .slice(0, 12)
    .flatMap((n) => [n - 1, n, n + 1])
  {
    const L = m.s.filter((x) => x.length < 12)
    for (let i = 0; i + 1 < Math.min(L.length, 40); i++)
      strs.push(L[i] + L[i + 1], L[i + 1] + 'x' + L[i], '/' + L[i] + 'x', 'C:\\a' + L[i], '/a' + L[i] + 'b')
    // It starts with one of them, and it ends with another one.
    const both = m.s.filter((x) => x.length < 60).slice(0, 24)
    for (const [i, a] of both.entries()) if (i + 1 < both.length) strs.push(a + 'x' + both[i + 1])
  }
  // Lists written as text: one\ntwo, a,b.
  for (const sep of m.t)
    for (const [i, L] of take([...m.s, ...fitting], 24).entries())
      strs.push(L + sep + L, L + sep + (m.s[i + 1] ?? 'b') + sep + L, sep + L, L + sep)
  // "de; q=0.5, en": with a blank after it, and more than one of them in a row.
  for (const sep of m.t)
    for (const [L, M] of [['a', 'b'], ...take(m.s, 5).map((w, i, all) => [w, all[(i + 1) % all.length]])])
      strs.push(L + sep + ' ' + M, sep.repeat(3) + L, L + sep.repeat(3) + M, L + sep.repeat(2) + M)
  // "jobs:1,mails:2"
  if (digits)
    for (const sep of m.t)
      for (const L of ['jobs', ...take(m.s, 4)])
        for (const n of [0, 1, 5]) strs.push(L + sep + n, n + sep + L)
  strs.push(
    '---\nname: a\ntitle: b\ndisabled: true\n---\nbody text\n',
    '-lead',
    'trail-',
    'a--b',
    '  Mixed Case_Name-01  ',
    'a\r\nb',
    '\ufeffbom',
    '\u0007bell',
    '\u009b31mred',
    '\u001b[31mred\u001b[0m',
  )
  // '+' or every '+': the same sign three times, and what becomes "////" and "++++" in base64.
  const again = m.c.filter((c) => /^[^\p{L}\p{N}]$/u.test(c)).slice(0, 12)
  const often = again.map((c) => `a${c}b${c}c${c}d`)
  for (const r of m.r.filter((r) => /\/\w*g\w*$/.test(r)))
    for (const s of corners(r).good.slice(0, 2))
      if (!s.includes(UNKNOWN) && s.length <= 20) often.push(`${s}a${s}b`)
  // "&amp;lt;" becomes "&lt;" and then "<", or it stays "&lt;". That depends on which of the two is replaced first.
  const whole = [...m.r.map((r) => corners(r).good.find((s) => !s.includes(UNKNOWN)) ?? ''), ...m.s]
  const wholes = [...new Set(whole)].filter((w) => w.length > 1 && w.length < 12).slice(0, 12)
  const nested = wholes.flatMap((w) =>
    m.s
      .filter((r) => r && r.length < 4 && r.length < w.length)
      .flatMap((r) => [
        ...(w.startsWith(r) ? wholes.map((p) => p + w.slice(r.length)) : []),
        ...(w.endsWith(r) ? wholes.map((p) => w.slice(0, -r.length) + p) : []),
      ]),
  )
  often.push(...take([...new Set(nested)], 60))
  // session=x; session=y
  for (const sep of m.t) for (const L of take(m.s, 8)) often.push(L + 'x' + sep + L + 'y', L + sep + 'x')
  // ?page=a&page=b: get() takes the first one, and a loop or fromEntries the last one. ?page= is there, with nothing in it.
  if (m.g.includes('URLSearchParams'))
    for (const w of take(m.s.filter(isName), 20))
      for (const s of [`${w}=a&${w}=b`, `${w}=`]) often.push('https://example.com/?' + s, s)
  // "www." in the middle of a host is not the same as in front of it.
  // /^(127\.0\.0\.1|\[::1\])$/.test(url.hostname): what fits a pattern may be only a piece of an address.
  if (m.g.includes('URL') || m.p.includes('hostname') || m.p.includes('host'))
    for (const w of take(
      fitting.filter((w) => /^(\[[\da-f:]+\]|[a-z\d-]+(\.[a-z\d-]+)+)$/i.test(w)),
      12,
    ))
      often.push(`http://${w}/a`, `https://${w}:8080/`)
  if (m.g.includes('URL'))
    for (const w of [...m.s, ...fitting].filter((w) => /^\.?[a-z][\w-]{1,20}\.?$/i.test(w)).slice(0, 6))
      often.push(`https://a.${w.replace(/^\.|\.$/g, '')}.b.com/x`)
  if (m.g.some((g) => /^(atob|btoa|Buffer)$/.test(g))) often.push('??????', '~~~~~~', '\u00ff'.repeat(6))
  // "Bearer  abc ": is what comes after it trimmed as well?
  for (const w of take(
    m.s.filter((w) => w.length > 1 && w.length < 24),
    12,
  ))
    often.push(`${w} x `)
  // /not found/i, and then NOT FOUND
  for (const r of m.r.filter((r) => /\/\w*i\w*$/.test(r)))
    for (const s of corners(r).good.slice(0, 2)) if (!s.includes(UNKNOWN)) often.push(s.toUpperCase())
  // Brackets in brackets, one too many and one too few.
  for (const [open, close] of ['()', '[]', '{}', '<>'])
    if (m.c.includes(open) && m.c.includes(close))
      often.push(
        `a${open}b${open}c${close}d,e${close}f`,
        `${open}${open}a${close}`,
        `${open}a${close}${close},b`,
        `${close}a,b${open}`,
        `${open}a,b${close}${open}c${close}`,
      )
  // indexOf('--port') or lastIndexOf('--port')
  for (const w of take(
    m.s.filter((w) => w.length > 1 && w.length < 24),
    24,
  ))
    often.push(`${w}x${w}y`)
  // Letter by letter: what comes after what, and what is in the middle of a word.
  if (m.g.includes('codes')) {
    const some = take(m.c, 16)
    for (const a of some) for (const b of some) often.push(a + b)
    for (const w of take(
      m.s.filter((w) => w.length > 2 && w.length < 20),
      8,
    ))
      for (const c of some) often.push(w[0] + c + w.slice(1))
  }
  // /^v(\d+)/ and then major >= 5: the numbers of the code where the pattern wants one.
  const counted = m.n.filter((n) => Number.isInteger(n) && n >= 0 && n <= 1e6).slice(0, 6)
  const dated = m.r.flatMap((r) =>
    corners(r)
      .good.filter((s) => /\d/.test(s) && s.length < 40 && !s.includes(UNKNOWN))
      .slice(0, 3)
      .flatMap((s) =>
        counted.flatMap((n) => [n, n - 1, n + 1].map((x) => s.replace(/\d+/, () => String(Math.max(0, x))))),
      ),
  )
  often.push(...take([...new Set(dated)], 200))
  // Number('13') < 13, and '5m' is five minutes.
  const figures = digits ? m.n.slice(0, 10).flatMap((n) => [n, n - 1, n + 1].map(String)) : []
  if (digits)
    for (const w of m.s.filter((w) => /^[a-z%]{1,5}$/i.test(w)).slice(0, 14)) figures.push('5' + w, '5 ' + w)
  if (m.g.includes('parseInt'))
    for (const n of m.n.filter((n) => Number.isInteger(n) && n > 15).slice(0, 6))
      figures.push(n.toString(16), (n + 1).toString(16))
  const most = Number.MAX_SAFE_INTEGER
  const nums = m.g.includes('NaN')
    ? [{ $nan: 1 }, { $inf: 1 }, { $inf: -1 }, 1e200, -1e200, most, most + 1, -most, -most - 1]
    : []
  for (const n of m.n) nums.push(n, n - 1, n + 1, -n, n * 1000, n + 0.5, n * 60, n / 2)
  // Right in the middle Math.round goes up and toFixed goes away from zero. And 359.9999999 becomes 360.
  if (m.g.includes('round'))
    for (const n of [1, ...m.n.filter((n) => n >= 10 && n <= 1e6).slice(0, 6)]) {
      for (const part of MIDDLES) nums.push(n * part, -n * part)
      nums.push(n - 1e-7, 1e-7 - n)
    }
  // exp * 1000 < Date.now() + 60_000: right now, and as far from now as the code says.
  const far = [0, ...m.n.filter((n) => Number.isInteger(n) && n > 0 && n <= 1e11).slice(0, 8)]
  const times = m.g.includes('Date')
    ? [...new Set(far.flatMap((n) => [NOW + n, NOW - n, NOW + n * 1000, NOW - n * 1000]))].filter(isOurTime)
    : []
  // On Windows the same path has other slashes.
  if ([...m.s, ...m.r].some((x) => x.includes('\\')))
    strs.push(...take(m.s, 40).flatMap((w) => (/[^/]\/|\/[^/]/.test(w) ? [w.replaceAll('/', '\\')] : [])))
  // "graph td" is a direction as well, if it is put in capitals first.
  const cases = m.g.includes('case') ? take(m.s, 60).flatMap((w) => [w.toLowerCase(), w.toUpperCase()]) : []
  const words = [...new Set([...m.s, ...fitting, ...cases, ...often, ...figures])]
  const hoped = m.e.map((tree) => hopes(tree, m.g.includes('NaN')))
  const parsed = m.g.includes('JSON') ? take(hoped.flatMap((h) => h.all).filter(isJson), 80) : []
  return {
    words,
    long,
    lists,
    sizes: sizes.filter((n) => n <= 20_000).slice(0, 12),
    raw: [
      ...new Set([
        ...words,
        ...m.c,
        ...(m.g.some((x) => /^(Number|parseInt|parseFloat|BigInt)$/.test(x)) ? ODD_NUMSTR : []),
        ...(m.g.includes('JSON')
          ? [...parsed.map((v) => JSON.stringify(v)), ...ODD_JSON, ...LOOSE_JSON]
          : []),
        ...Object.keys(STUMBLES).flatMap((k) => (m.g.includes(k) ? STUMBLES[k] : [])),
        ...(m.g.includes('money') ? CURRENCIES : []),
        ...(m.g.includes('timeZone') || m.p.includes('timeZone') ? ZONES : []),
        ...(m.g.includes('normalize') ? COMPOSED : []),
        ...(m.g.includes('case') ? CASES : []),
        ...(m.g.includes('Date') ? ODD_DATES : []),
        ...(m.n.includes(31) && m.n.includes(12) ? MONTH_ENDS : []),
        ...times.map((t) => new Date(t).toISOString()),
        // What it looks for may come in disguise.
        ...(m.g.includes('atob') || m.g.includes('Buffer')
          ? take(words, 120).flatMap((w) => [
              Buffer.from(w).toString('base64'),
              Buffer.from(w).toString('base64url'),
              Buffer.from(w).toString('hex'),
            ])
          : []),
      ]),
    ],
    strs,
    // Many a time is counted in seconds.
    nums: [...times, ...times.filter((t) => t % 1000 === 0).map((t) => t / 1000), ...nums],
    times,
    edges: m.n.slice(0, 12),
    props: m.p,
    vals: take(m.s, 30),
    guards: guards(m),
    fulls: hoped.map((h) => h.full).filter((v) => v !== null),
    all: hoped.flatMap((h) => h.all),
    odd: hoped.flatMap((h) => h.odd),
    holed: take(holed, 40),
    groups,
    links: m.l,
    seps: m.t,
    sorts: m.g.includes('sort'),
    query: m.g.includes('URLSearchParams'),
    bytes: m.g.includes('Buffer') || m.g.includes('TextEncoder'),
  }
}

// { type: 'image' } and then every other property with something ordinary and something unexpected in it.
function guards({ k, p, n }) {
  const out = []
  for (const [name, values] of Object.entries(k))
    for (const v of values) {
      out.push({ [name]: v }, { $err: { [name]: v } })
      // err.name === 'APIError' && err.statusCode >= 300
      for (const q of p)
        if (q !== name)
          for (const x of ['x', 5, null, true, ['x'], { a: 1 }, ...n.slice(0, 4)])
            out.push({ [name]: v, [q]: x })
    }
  return take(out, 500)
}

// An ordinary value or two of every kind, for the places that are not being tried.
const FEW = {
  number: [10, 3],
  string: ['Hello world'],
  boolean: [true, false],
  date: [{ $date: NOW }],
  unknown: ['a', { a: 1 }],
  record: [{ a: 1 }],
  object: [{ a: 1 }],
  error: [{ $err: { message: 'boom' } }],
  'array<string>': [['a', 'b']],
  'array<number>': [[1, 2, 3]],
  'array<unknown>': [['a', 'b']],
}

// on || text.length > 10: what is just at the edge only matters while all the others say no, or yes.
const SAYS = [
  {
    ...FEW,
    ...{ number: [0], string: [''], boolean: [false], unknown: [false], record: [{}], object: [{}] },
    ...{ 'array<string>': [[]], 'array<number>': [[]], 'array<unknown>': [[]] },
  },
  { ...FEW, ...{ number: [1], string: ['a'], boolean: [true], unknown: [true] } },
]
function atTheEdge(ks, edges) {
  if (ks.length < 2) return []
  const near = [...new Set(edges.filter((n) => Number.isInteger(n) && n > 0).slice(0, 4))].flatMap((n) => [
    n,
    n - 1,
    n + 1,
  ])
  const full = (k, n) =>
    k === 'number'
      ? n
      : k === 'string'
        ? n <= 20_000
          ? { $rep: ['x', n] }
          : undefined
        : n > 200
          ? undefined
          : k === 'array<number>'
            ? Array.from({ length: n }, (_, i) => i)
            : /^array/.test(k)
              ? Array.from({ length: n }, (_, i) => 'w' + i)
              : undefined
  return ks.flatMap((k, i) =>
    near.flatMap((n) => {
      const v = full(k, n)
      if (v === undefined) return []
      // The others, in every mixture of yes and no.
      return ks.reduce(
        (rows, other, j) =>
          rows.flatMap((row) => (i === j ? [[...row, v]] : SAYS.map((says) => [...row, says[other][0]]))),
        [[]],
      )
    }),
  )
}

// The questions that are never left out, however many words a function knows: every word, every corner of its
// patterns and every number, in every place where it could go.
export function musts(ks, known) {
  const { raw, words, nums, edges, guards, all, odd, holed, groups, seps } = known
  const { long, lists, props, sizes, sorts, query, bytes, times, links } = known
  // See crowded() in engine/shapes.mjs.
  const crowds = [
    ...new Set(
      sizes
        .filter((n) => n > 300 && n < 10_000)
        .slice(0, 8)
        .flatMap((n) => [n - 1, n, n + 1]),
    ),
  ]
  const many = (v) => lists.map((n) => Array(n).fill(v))
  // What a pattern catches is often looked at once more, so the other words go in there: "task:/" + an id.
  const caught = groups.flatMap((g) => take(words, 40).map((w) => g.replaceAll(CATCH, () => w)))
  // { app: 'cli', code: 'not_found' }: two of its words in two of its places.
  const places = props.filter((p) => /^[a-z_$][\w$]*$/i.test(p)).slice(0, 4)
  const some = words.filter((w) => typeof w === 'string' && w && w.length < 30).slice(0, 10)
  // status >= 300, and 300 itself.
  const counts = props
    .slice(0, 12)
    .flatMap((p) => take([...new Set(edges.flatMap((n) => [n, n - 1, n + 1]))], 12).map((n) => ({ [p]: n })))
  const both = places.flatMap((p, i) =>
    places.slice(i + 1).flatMap((q) => some.flatMap((a) => some.map((b) => ({ [p]: a, [q]: b })))),
  )
  const own = (k) =>
    k === 'array<unknown>'
      ? [
          ...own('array<string>'),
          ...own('array<number>'),
          ...take([...odd, ...all, ...guards], 200).map((v) => [v]),
        ]
      : k === 'string'
        ? [...raw, ...long, ...take(caught, 600)]
        : k === 'number'
          ? nums
          : k === 'unknown'
            ? [
                ...odd,
                ...all,
                ...guards,
                ...both,
                ...counts,
                ...raw,
                ...long,
                ...many('x'),
                ...many(5),
                ...LINKS.filter((p) => props.includes(p)).map((p) => ({ $ring: p })),
              ]
            : k === 'record' || k === 'object'
              ? [
                  ...(k === 'object' ? [...odd, ...ANY_OBJECT, { $date: NOW }] : []),
                  ...all.filter((v) => v && typeof v === 'object' && !Array.isArray(v)),
                  ...guards.filter((g) => !g.$err),
                  // Words may be about the names of the properties.
                  ...words.flatMap((w) => [
                    { [w]: 'x', a: 1 },
                    { [w + 'x']: 1, b: 'y' },
                  ]),
                ]
              : k === 'array<string>'
                ? [
                    ...(sorts ? [SORTED.flat(), SORTED.flat().toReversed()] : []),
                    ...raw.map((s) => [s]),
                    ...seps.flatMap((sep) =>
                      APIECE.flatMap(([a, b]) => [
                        [a.join(sep), b.join(sep)],
                        [b.join(sep), a.join(sep)],
                      ]),
                    ),
                    ...many('x'),
                    ...lists.map((n) => Array.from({ length: n }, (_, i) => 'w' + i)),
                    ...crowds.map((n) => ({ $many: [n, 'w'] })),
                    // xs.join(', ').length > 80: as long as that all together, with and without what is in between.
                    ...sizes
                      .slice(0, 4)
                      .flatMap((n) => [
                        [{ $rep: ['x', n] }],
                        ...[0, ...seps.map((s) => s.length)].flatMap((gap) =>
                          [-1, 0, 1].flatMap((more) =>
                            n - 1 - gap > 1 ? [[{ $rep: ['x', n - 1 - gap + more] }, 'x']] : [],
                          ),
                        ),
                      ]),
                  ]
                : k === 'error'
                  ? [
                      ...guards.filter((g) => g.$err),
                      ...take(raw, 200).map((s) => ({ $err: { message: s } })),
                    ]
                  : k === 'date'
                    ? times.map((t) => ({ $date: t }))
                    : k === 'array<number>'
                      ? [
                          ...edges.flatMap((n) => [[n], [n, n], [n, n, n], [n + 1, n, n - 1]]),
                          ...crowds.map((n) => ({ $many: [n, 1] })),
                        ]
                      : []
  const out = ks.flatMap((k, i) => own(k).map((v) => ks.map((other, j) => (j === i ? v : FEW[other][0]))))
  out.push(...atTheEdge(ks, edges))
  // width < 1000 && height < 500: both of them have to be close.
  // ms.find((m) => m.role === role), or findLast(): two in the list are the one that is meant, and differ in the rest.
  const parts = props.filter((p) => /^[a-z_$][\w$]*$/i.test(p)).slice(0, 8)
  for (const i of ks.flatMap((k, i) => (k === 'array<unknown>' ? [i] : [])))
    for (const p of parts)
      for (const v of ['k1', ...some.slice(0, 5)]) {
        const one = (n, v) => ({ ...Object.fromEntries(parts.map((q) => [q, q + n])), [p]: v })
        const list = [one(1, v), one(2, v), one(3, 'k3')]
        for (const all of [list, list.toReversed()])
          out.push(ks.map((k, j) => (j === i ? all : /^(string|unknown)$/.test(k) ? v : FEW[k][0])))
      }
  const numeric = ks.flatMap((k, i) => (k === 'number' ? [i] : []))
  const close = [...new Set([0, ...edges, ...edges.flatMap((n) => [n - 1, n + 1])])].slice(0, 24)
  for (const [at, i] of numeric.entries())
    for (const j of numeric.slice(at + 1))
      for (const a of close)
        for (const b of close) out.push(ks.map((k, n) => (n === i ? a : n === j ? b : FEW[k][0])))
  // filter === 'under100' && count < 100: every word with every number.
  const texts = ks.flatMap((k, i) => (k === 'string' || k === 'unknown' ? [i] : []))
  for (const i of texts.slice(0, 2))
    for (const j of numeric.slice(0, 2))
      for (const w of take(
        words.filter((w) => typeof w === 'string' && w.length < 40),
        20,
      ))
        for (const n of close) out.push(ks.map((k, at) => (at === i ? w : at === j ? n : FEW[k][0])))
  // Just in the middle between two steps, where 0.1 is a little more than 0.1.
  const [value, step] = numeric
  if (step !== undefined)
    for (const [v, s] of STEPS)
      for (const [a, b] of [
        [v, s],
        [s, v],
      ])
        out.push(ks.map((k, i) => (i === value ? a : i === step ? b : FEW[k][0])))
  // (r * 299 + g * 587 + b * 114) / 1000 > 128: only when all three are 128 it is just that.
  if (numeric.length > 1) for (const a of close) out.push(ks.map((k) => (k === 'number' ? a : FEW[k][0])))
  // width * height * scale > limit: the others are one, or together they are just that.
  if (numeric.length > 1)
    for (const n of close) {
      for (const i of numeric) out.push(ks.map((k, j) => (j === i ? n : k === 'number' ? 1 : FEW[k][0])))
      if (n > 1) out.push(ks.map((k) => (k === 'number' ? n ** (1 / numeric.length) : FEW[k][0])))
    }
  if (ks.length > 1)
    out.push(
      ...inTime(
        // new Date(now) takes nearly anything.
        ks.map((t) => (t === 'object' ? { t: 'record', w: 1 } : { t: t === 'unknown' ? 'date' : t })),
        times,
        nums.includes(1000),
      ),
    )
  // cut(text, 80) shows nothing until the text is longer than that.
  const [text, count] = [
    ks.findIndex((k) => /^(string|array<(string|unknown)>)$/.test(k)),
    ks.indexOf('number'),
  ]
  if (text >= 0 && count >= 0)
    for (const n of sizes)
      for (const more of [-1, 0, 1, 9])
        out.push(
          ks.map((k, i) =>
            i === count
              ? n
              : i !== text
                ? FEW[k][0]
                : k === 'string'
                  ? { $rep: ['word ', n + more] }
                  : Array.from({ length: Math.min(n + more, 300) }, (_, j) => 'w' + j),
          ),
        )
  // The name of a property is the other parameter. Some look inside error.cause or data as well, and some do not
  // take a blank text for an answer.
  const [box, name] = [ks.findIndex((k) => /^(record|object|unknown)$/.test(k)), ks.indexOf('string')]
  if (box >= 0 && name >= 0)
    for (const v of [
      // typeof box[name] === 'boolean': one of every kind, right where it looks.
      ...[' ', '\n', '', ' x ', 'x', true, false, 5, 0, null, ['x'], [], { b: 1 }].map((s) => ({ a: s })),
      ...[
        ...props.slice(0, 12),
        ...words.filter((w) => /^[a-z_$][\w$]{0,20}$/i.test(w)).slice(0, 12),
      ].flatMap((p) => [
        { [p]: { a: 'x' } },
        { [p]: { a: 'x' }, a: 5 },
        { [p]: { [p]: { a: 'x' } } },
        { [p]: [{ a: 'x' }] },
      ]),
    ])
      out.push(ks.map((x, n) => (n === box ? v : n === name ? 'a' : FEW[x][0])))
  // The same thing twice.
  const [one, other] = ks.flatMap((k, i) => (k === 'unknown' || k.startsWith('array') ? [i] : []))
  if (other !== undefined && ks[one] === ks[other])
    for (const v of ks[one] === 'unknown' ? TWICE : TWICE.filter(Array.isArray))
      out.push(ks.map((k, i) => (i === one || i === other ? v : FEW[k][0])))
  // And two that are nearly the same. Only an object fits where nothing but objects go.
  const [here, there] = ks.flatMap((k, i) => (/^(unknown|object|record)$/.test(k) ? [i] : []))
  const goes = (v, k) =>
    k === 'unknown' || (v !== null && typeof v === 'object' && !v.$u && (k === 'object' || !Array.isArray(v)))
  if (there !== undefined)
    for (const [x, y] of NEARLY)
      for (const [a, b] of [
        [x, y],
        [y, x],
      ])
        if (goes(a, ks[here]) && goes(b, ks[there]))
          out.push(ks.map((k, i) => (i === here ? a : i === there ? b : FEW[k][0])))
  // Two texts to put in order.
  const [a, b] = ks.flatMap((k, i) => (k === 'string' ? [i] : []))
  if (b !== undefined && sorts)
    for (const [x, y] of SORTED)
      out.push(
        ks.map((k, i) => (i === a ? x : i === b ? y : FEW[k][0])),
        ks.map((k, i) => (i === a ? y : i === b ? x : FEW[k][0])),
      )
  // Things that are there without being listed: the length of a list, the message of an error.
  if (box >= 0 && name >= 0)
    for (const [v, k] of [
      [{ a: 1 }, 'toString'],
      [{ a: 1 }, 'constructor'],
      [{ a: 1 }, '__proto__'],
      ...(ks[box] === 'record'
        ? []
        : [
            [[1, 2], 'length'],
            [[1, 2], '0'],
            [{ $err: { message: 'x' } }, 'message'],
            [{ $fn: 1 }, 'name'],
          ]),
    ])
      out.push(ks.map((x, n) => (n === box ? v : n === name ? k : FEW[x][0])))
  // The name is in the text twice, in two lines of a file or in ?a=x&a=y. Some take the first one, some the last.
  const twice = [...seps, ...(query ? ['&'] : [])].flatMap((sep) =>
    [...new Set([...(query ? ['='] : []), ...words.filter((w) => /^[^\w\s]\s?$/.test(w)).slice(0, 4)])].map(
      (is) => `a${is}x${sep}a${is}y`,
    ),
  )
  // The pattern is made from another parameter: give that one a word, and the text the same word, once and twice. When
  // nobody has written down what goes in there, it may be a text as well.
  const isText = (k) => k === 'string' || k === 'unknown'
  for (const [i, k] of ks.entries())
    for (const [j, other] of ks.entries())
      if (i !== j && isText(k) && isText(other)) {
        const put = (a, b) => out.push(ks.map((x, n) => (n === i ? a : n === j ? b : FEW[x][0])))
        for (const text of twice) put(text, 'a')
        for (const [a, b] of links) put(b, a)
        // 1.2.3.4 and 1.2.3.5, 1.2 and 1.2.0
        for (const sep of seps)
          for (const [a, b] of APIECE) {
            put(a.join(sep), b.join(sep))
            put(b.join(sep), a.join(sep))
          }
        for (const [a, b] of INSIDE) put(a, b)
        // One of them without the capitals, or with something around it.
        for (const [a, b] of [
          ['Foo Bar', 'foo bar'],
          ['foo bar', 'Foo Bar'],
          ['foo', ' foo '],
        ])
          put(a, b)
        // Half a letter becomes the same three bytes as any other half.
        if (bytes) put('a\ud83d', 'a\ud83e')
        // What a pattern catches is often compared with the other text.
        for (const g of groups.slice(0, 6))
          for (const word of ['abc', 'Foo', ...take(words, 4)])
            put(
              g.replaceAll(CATCH, () => word),
              word,
            )
        for (const h of holed)
          for (const word of ['a', 'Foo'])
            for (const s of [h, ...(seps.length ? seps : ['\n', ' ']).map((sep) => h + sep + 'x' + sep + h)])
              put(s.replaceAll(UNKNOWN, word), word)
        // Two words that are close to each other in the code: a === 'image/jpg' && b === 'image/jpeg'.
        const near = words.slice(0, 120)
        for (const [at, a] of near.entries())
          for (const b of near.slice(Math.max(0, at - 3), at + 4)) put(a, b)
        // One text inside the other, with a word from the code beside it.
        for (const L of near.slice(0, 40)) {
          put('foo' + L, 'foo')
          put(L + 'foo', 'foo')
          put('bar' + L + 'foo', 'foo')
          put('foo' + L + 'bar', 'foo')
        }
      }
  // codes.some((code) => error.includes(HEADLINES[code]))
  const [said, listed] = [ks.indexOf('string'), ks.findIndex((k) => /^array<(string|unknown)>$/.test(k))]
  if (said >= 0 && listed >= 0)
    for (const [a, b] of links)
      for (const [x, y] of [
        [a, b],
        [b, a],
      ])
        out.push(ks.map((k, i) => (i === said ? x : i === listed ? [y] : FEW[k][0])))
  // Every yes once as a no.
  return ks.includes('boolean')
    ? [...out, ...out.map((q) => q.map((v, i) => (ks[i] === 'boolean' ? !v : v)))]
    : out
}

// Questions for plain kinds only. Typed objects get theirs from engine/shapes.mjs.
export function probes(ks, { raw, strs: dressed, nums, props, vals }, nul = []) {
  const strs = [...take(raw, 400), ...dressed]
  const objs = []
  for (const p of props) {
    objs.push(
      { [p]: 'x' },
      { [p]: 5 },
      { [p]: null },
      { [p]: true },
      { [p]: ['x'] },
      { [p]: { message: 'x' } },
      { [p]: { $fn: 1 } },
      { $err: { [p]: 'x' } },
      { $err: { [p]: 5 } },
    )
  }
  for (const p of take(props, 14)) for (const v of take(vals, 14)) objs.push({ [p]: v })
  for (let i = 0; i + 1 < Math.min(props.length, 16); i++) objs.push({ [props[i]]: 'x', [props[i + 1]]: 'y' })
  const deep = []
  for (const p of take(props, 10))
    for (const q of take(props, 10))
      if (p !== q) {
        deep.push([{ [p]: 'text', [q]: ' x ' }], { [p]: { [q]: 'x' } }, { [p]: [{ [q]: 'x' }] })
        for (const v of take(vals, 4)) deep.push([{ [p]: v, [q]: 'x' }], { [p]: v, [q]: 'x' })
      }
  for (const o of take([...objs.filter((o) => !o.$err), ...deep], 90)) deep.push(JSON.stringify(o))
  for (const v of take(vals, 12)) deep.push([v], { a: v })
  const pool = (k) =>
    k === 'array<unknown>'
      ? [
          ...pool('array<string>'),
          ...pool('array<number>'),
          ...take([...objs, ...deep], 80).map((o, i, a) => [o, a[(i + 1) % a.length]]),
        ]
      : k === 'string'
        ? strs
        : k === 'number'
          ? nums
          : k === 'unknown'
            ? [...objs, ...take(deep, 260), ...take(strs, 60), ...take(nums, 30)]
            : k === 'record'
              ? [...objs.filter((o) => !o.$err), ...take(deep, 200).filter((o) => !Array.isArray(o))]
              : k === 'error'
                ? [...take(strs, 80).map((s) => ({ $err: { message: s } })), ...objs.filter((o) => o.$err)]
                : k === 'date'
                  ? nums
                      .filter(Number.isFinite)
                      .flatMap((n) => [
                        { $date: NOW - n * 1000 },
                        { $date: NOW - n },
                        { $date: NOW - n * 60000 },
                        { $date: NOW - n * 86400000 },
                      ])
                      .filter((d) => isOurTime(d.$date))
                  : k === 'array<string>'
                    ? [
                        ['a', './a'],
                        ['a/', 'a'],
                        ['A', 'a'],
                        [' a', 'a'],
                        ['/x/y', '/x/y/'],
                        ['b', 'a', 'b'],
                        ...take(strs, 60).map((s) => [s]),
                        ...take(strs, 40).map((s, i, a) => [s, a[(i + 1) % a.length]]),
                      ]
                    : k === 'array<number>'
                      ? take(nums, 60).map((n, i, a) => [n, a[(i + 3) % a.length]])
                      : [true, false]
  const cap = 1800
  let out = []
  const p0 = take(pool(ks[0]), ks.length > 1 ? 420 : cap)
  if (ks.length === 1) {
    out = p0.map((x) => [x])
    if (nul[0]) out.unshift([{ $u: 1 }])
  } else {
    const f0 = [FEW[ks[0]][0], FEW[ks[1]][0], ...(ks[2] ? [FEW[ks[2]][0]] : [])]
    ks.forEach((_, i) => {
      if (nul[i]) {
        const z = f0.slice()
        z[i] = { $u: 1 }
        out.push(z)
      }
    })
    if (nul[0] && nul[1]) out.push([{ $u: 1 }, { $u: 1 }, ...f0.slice(2)])
    if (ks[0] === 'string' && ks[1] === 'string')
      for (const L of take(strs, 70)) {
        const c = ks[2] ? [FEW[ks[2]][0]] : []
        out.push(
          ['/a', '/a/' + L, ...c],
          ['/a', L, ...c],
          ['a', 'a' + L, ...c],
          [L, L, ...c],
          [L + 'x', L + 'y', ...c],
          ['x' + L, 'y' + L, ...c],
          [L + 'x', 'x', ...c],
          ['x', L + 'x', ...c],
          ['a' + L + 'b', L, ...c],
          ...(/^\/?[\w.-]+(\/[\w.-]+)*\/?$/.test(L)
            ? [
                [`https://a.co/${L.replace(/^\//, '')}`, 'https://a.co', ...c],
                ['https://a.co', `https://a.co/${L.replace(/^\//, '')}`, ...c],
              ]
            : []),
        )
      }
    if ((ks[0] === 'record' || ks[0] === 'unknown') && ks[1] === 'string')
      for (const L of [...take(strs, 40), ...take(nums, 10), ' x ', '', null, true, ['x'], { a: 1 }])
        out.push([{ a: L }, 'a', ...(ks[2] ? [FEW[ks[2]][0]] : [])])
    // Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(b)), and somebody else takes a into account as well.
    if (ks[0] === 'number' && ks[1] === 'number')
      for (const n of nums.filter((n) => typeof n === 'number' && n > 0 && n < 0.01).slice(0, 4))
        for (const far of [n, n * (1 + n / 2), n * (1 - n / 2), 2 * n])
          for (const [a, b] of [
            [1 + far, 1],
            [1, 1 + far],
            [-1 - far, -1],
            [far, 0],
          ])
            out.push([a, b, ...(ks[2] ? [FEW[ks[2]][0]] : [])])
    for (const a of p0) for (const b of FEW[ks[1]]) out.push(ks[2] ? [a, b, FEW[ks[2]][0]] : [a, b])
    for (const b of take(pool(ks[1]), 200))
      for (const a of FEW[ks[0]]) out.push(ks[2] ? [a, b, FEW[ks[2]][0]] : [a, b])
    if (ks[2]) for (const c of take(pool(ks[2]), 100)) out.push([FEW[ks[0]][0], FEW[ks[1]][0], c])
  }
  return take(out, cap)
}
