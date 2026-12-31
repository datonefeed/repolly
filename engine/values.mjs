// The kind of values real people type. All of them are valid for the declared type.
export const NOW = Date.UTC(2026, 11, 25, 12, 0, 0)
const S = 1000,
  M = 60 * S,
  H = 60 * M,
  D = 24 * H
const uniq = (a) => [...new Map(a.map((x) => [typeof x + ':' + (Object.is(x, -0) ? '-0' : x), x])).values()]
const B = [
  10,
  100,
  1e3,
  1e4,
  1e5,
  1e6,
  1e7,
  1e9,
  1e12,
  1024,
  1024 ** 2,
  1024 ** 3,
  1024 ** 4,
  60,
  3600,
  86400,
  604800,
  2592000,
  31536000,
  M,
  H,
  D,
  7 * D,
  30 * D,
  365 * D,
  7,
  12,
  24,
  30,
  365,
]
export const SWEEP = (() => {
  const a = []
  for (let i = 0; i <= 130; i++) a.push(i)
  for (const b of B)
    for (const m of [1, 2, 3, 10, 24, 59, 60]) {
      const x = b * m
      a.push(x - 1, x, x + 1)
      for (const e of [1e-6, 1e-5, 1e-4, 5e-4, 1e-3, 4e-3, 8e-3])
        a.push(Math.round(x * (1 - e)), Math.round(x * (1 - e) * 100) / 100)
    }
  a.push(
    0.1,
    0.5,
    0.05,
    0.005,
    1.005,
    1.5,
    2.5,
    2.675,
    0.30000000000000004,
    9.99,
    9.995,
    99.5,
    99.9,
    99.95,
    99.99,
    99.995,
    999.5,
    999.95,
    999.99,
    59.4,
    59.5,
    59.94,
    59.95,
    59.99,
    59.999,
    119.5,
    119.99,
    1.23456789,
    0.123456789,
    98765.4321,
  )
  let s = 7
  for (let i = 0; i < 400; i++) {
    s = (s * 48271) % 2147483647
    a.push(Math.floor(10 ** ((s / 2147483647) * 12)))
  }
  return uniq(a.filter((x) => x >= 0)).sort((p, q) => p - q)
})()
const LONG =
  'The quick brown fox jumps over the lazy dog while the engineering team ships another release on Friday afternoon without running the test suite, and everybody quietly hopes that nothing important is going to break before Monday morning comes around again.'
export const TEXT = [
  'Hello world',
  'Hello',
  'a',
  'hello-world',
  'hello_world_again',
  'helloWorldAgain',
  'Hello, World!',
  LONG,
  'Đà Nẵng',
  'Nguyễn Thị Ánh',
  'José García',
  'Müller Straße',
  'Łukasz',
  '李小龙',
  '日本語のタイトル',
  'محمد علي',
  'Привет мир',
  'हिन्दी',
  '🎉 Launch party',
  'Ship it 🚀🚀🚀 today',
  '👨‍👩‍👧‍👦 Family',
  '🎉🎊🎈🎁🎂🎄🎅🤶🧑‍🎄🎉🎊🎈🎁🎂🎄🎅🤶🧑‍🎄🎉🎊🎈🎁🎂🎄🎅🤶🧑‍🎄🎉🎊🎈🎁🎂🎄🎅🤶🧑‍🎄',
  "O'Brien",
  'C++',
  'What (now',
  'a [b] c',
  '100%',
  '50% off',
  '$5.00',
  'cost $& more $1',
  'line one\nline two',
  '  padded  ',
  'a  b',
  'AT&T',
  '"quoted"',
  '<b>bold</b>',
  'constructor',
  '__proto__',
  '2024',
  '🇻🇳',
]
export const EMPTYISH = ['', ' ', '\n']
export const PATHS = [
  'file.txt',
  '/home/dat/file.tar.gz',
  '.env',
  'README',
  'src/index.ts',
  'C:\\Users\\dat\\file.txt',
  'my file (1).pdf',
  'a/b/',
  'ảnh đại diện.png',
  '100%.txt',
  'archive.',
  '/',
]
export const URLS = [
  'https://example.com/path?q=1#h',
  'http://localhost:3000',
  'https://example.com',
  'example.com',
  'https://example.com/a%20b',
  'https://example.com/100%',
  'https://user:pw@example.com:8080/x',
  'https://user@example.com/x',
  'file:///home/me/a%20b.txt',
  'file:///C:/a.txt',
  'file://server/a.txt',
  'https://:pw@example.com/x',
  '/relative/path',
  'https://例え.jp/パス',
  'https://example.com/?a=1&a=2',
  'mailto:a@b.co',
]
export const EMAILS = [
  'user@example.com',
  'first.last+tag@sub.example.co.uk',
  "o'brien@example.com",
  'User@Example.COM',
]
export const DATES = [
  '2026-12-25',
  '2026-01-01',
  '2024-02-29',
  '2026-12-25T00:00:00.000Z',
  '2026-12-25T10:00:00+07:00',
  '2026-12-31T23:59:59.999Z',
  '12/25/2026',
  '2000-02-29',
  '1900-02-29',
  '2026-02-29',
  '2026-04-31',
  '2026-13-01',
]
export const COLORS = [
  '#fff',
  '#FFFFFF',
  '#ff0000',
  '#ff000080',
  'fff',
  'rgb(255, 0, 0)',
  'rgba(0,0,0,0.5)',
  'red',
  'hsl(0, 100%, 50%)',
  'transparent',
  '#0000ff',
  '#00ff00',
  '#808080',
]
export const NUMSTR = [
  '0',
  '12',
  '3.14',
  '-5',
  '1e3',
  '1,234',
  '1.234,56',
  '007',
  '1.0.0',
  '1.10.0',
  'v2.0.0',
  '1.0.0-beta.1',
]
// github.com is the name of a server, index.ts is not.
export const isHost = (w) =>
  /^([\w-]+\.)+(com|org|net|io|dev|app|ai|co|cloud|run|edu|gov|me|so|to|xyz|us|uk|de|eu|info|local|internal)$/i.test(
    w,
  )
// What else the type `object` allows.
export const ANY_OBJECT = [
  [],
  [1, 2],
  ['a'],
  [{ a: 1 }],
  { $err: { message: 'boom' } },
  { $set: ['a'] },
  { $map: [['a', 1]] },
  { $fn: 1 },
]
// Capitals and small letters. In Turkish the small I has no dot and the capital i has one (every other question is
// asked in Turkish, so there are always two of a kind next to each other). In Greek the small sigma looks different at
// the end of a word. And the German sharp s becomes two letters.
export const CASES = [
  'TITLE',
  'INDEX',
  'title',
  'index',
  'İI',
  'iı',
  'ΟΔΟΣ',
  'ΟΔΟΣ ΑΒ',
  'ΟΔΟΣ-ΑΒ',
  'ΟΔΟΣ.ΑΒ',
  'straße',
]
// Dates from the year 1000 to the year 9999. Before and after there are too many ways to write one, and nobody cares.
export const isOurTime = (ms) => !(ms < -30_610_224_000_000 || ms > 253_402_300_799_999)
// normalize() changes these, and what NFC and NFKC make of them is not the same.
export const COMPOSED = [
  'e\u0301',
  '\ufb01n',
  '\uff21bc',
  '\u2460',
  '\u00bd',
  'D\u0323a\u0300 Na\u0306\u0303ng',
  '\uff76\uff9e',
  // 1 and 2 as keys, which are marks of another kind around a digit.
  '1\ufe0f\u20e32\ufe0f\u20e3',
]
// Texts that Number, parseInt and parseFloat do not agree about, and numbers at the edges.
export const ODD_NUMSTR = [
  ' 42 ',
  '+7',
  '-0',
  '0x1f',
  '.5',
  '5.',
  '12px',
  '1e21',
  '9007199254740993',
  'Infinity',
  'NaN',
  '1_000',
  '\u0665',
]
// Things that are the same as themselves, for some.
export const TWICE = [
  { $nan: 1 },
  [{ $nan: 1 }],
  [null],
  [{ $u: 1 }],
  { $big: 1 },
  { $fn: 1 },
  { $date: 0 },
  { a: { $nan: 1 } },
  { a: { b: [1] } },
  [[1], [2]],
  { a: { $u: 1 } },
  { $set: [1] },
  { $map: [['a', 1]] },
  { $re: 1 },
  { $bare: 1 },
]
// 1 is between 0.8 and 1.2, if one goes in steps of 0.4. Math.floor((1 + 0.2) / 0.4) is 2 and Math.round(1 / 0.4) is 3.
export const STEPS = [0.1, 0.2, 0.4, 0.05, 0.01, 0.3, 5].flatMap((s) =>
  [0, 1, 2, 3, 7].map((k) => [Number(((k + 0.5) * s).toFixed(4)), s]),
)
// Two things that are nearly the same, or that some people take for the same. Every isEqual() parts ways with some other
// one over one of these.
const U = { $u: 1 }
export const NEARLY = [
  [{ a: U }, { b: U }],
  [{ a: U }, { b: 1 }],
  [{ a: U }, {}],
  [{ a: 1, b: U }, { a: 1 }],
  [
    { a: 1, b: U },
    { a: 1, c: 2 },
  ],
  [
    { a: 1, b: 2 },
    { b: 2, a: 1 },
  ],
  [{ a: null }, { a: U }],
  [{ a: 0 }, { a: false }],
  [{ a: 1 }, { a: '1' }],
  [{ a: [] }, { a: {} }],
  [{ a: { b: 1 } }, { a: { b: 2 } }],
  [{ a: { b: [1, { c: 2 }] } }, { a: { b: [1, { c: 2 }] } }],
  [{ a: { b: [1, { c: 2 }] } }, { a: { b: [1, { c: 3 }] } }],
  [
    [1, 2],
    [2, 1],
  ],
  [[1], [1, U]],
  [[U], [null]],
  [[], {}],
  [[1], { 0: 1 }],
  [['a'], 'a'],
  [['ab'], ['a', 'b']],
  [1, '1'],
  [0, false],
  [0, ''],
  ['', null],
  [null, U],
  [{ $date: NOW }, { $date: NOW }],
  [{ $date: NOW }, { $date: NOW + 1 }],
  [{ $date: NOW }, NOW],
  [{ $date: NOW }, {}],
  [{ a: { $date: NOW } }, { a: { $date: NOW + 1 } }],
  [{ $map: [['a', 1]] }, { $map: [['a', 1]] }],
  [{ $map: [['a', 1]] }, { $map: [['a', 2]] }],
  [{ $map: [['a', 1]] }, {}],
  [{ $set: [1] }, { $set: [1] }],
  [{ $set: [1] }, { $set: [2] }],
  [{ $set: [1] }, [1]],
  [{ $err: { message: 'a' } }, { $err: { message: 'a' } }],
  [{ $err: { message: 'a' } }, { $err: { message: 'b' } }],
  [{ $foo: { a: 1 } }, { a: 1 }],
  [{ $bare: { a: 1 } }, { a: 1 }],
  [{ $bytes: [1, 2] }, { $bytes: [1, 3] }],
]
// Pairs that come in another order in another language, or when somebody only looks at the code of the letters.
export const SORTED = [
  ['Ib', 'ia'],
  ['\u0131', 'i'],
  ['cz', '\u00e7a'],
  ['a', 'B'],
  ['A', 'a'],
  ['z', '\u00e4'],
  ['resume', 'r\u00e9sum\u00e9'],
  ['2', '10'],
  ['co-op', 'coop'],
  ['a b', 'ab'],
]
// Years that Date.UTC takes for something else, and half dates.
export const ODD_DATES = [
  '0050-01-01',
  '+010000-01-01',
  '2026-12',
  '2026',
  '20261225',
  '2026-12-25 10:00',
  '2026-1-5',
]
// Thirty days has September.
export const MONTH_ENDS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  .flatMap((n, i) => [n, n + 1].map((day) => `2024-${String(i + 1).padStart(2, '0')}-${day}`))
  .concat('2023-02-28', '2023-02-29', '1900-02-29', '2000-02-29', '2026-13-01', '2026-00-10', '2026-01-00')
// What it is for a function that takes a pattern: with and without the letters at the end, and with something to catch.
export const PATTERNS = [
  1,
  ['a', 'g'],
  ['^h', 'i'],
  ['(\\w+)', 'g'],
  ['[aeiou]', 'gi'],
  ['(?<first>\\w)(\\w*)', ''],
  ['\\d+', ''],
  ['$', 'm'],
  ['x', 'y'],
  ['\\s*,\\s*', 'gu'],
].map((x) => ({ $re: x }))
export const ZONES = ['America/New_York', 'Asia/Tokyo', 'Europe/London', 'UTC', 'Mars/Olympus']
// What JavaScript itself reads, and texts that it reads in its own way or not at all.
const ESCAPED = ['%', '%zz', '%E0%A4%A', 'a+b', '%2F', '%252F', 'a%20b%2Fc', '%F0%9F%98%80']
export const STUMBLES = {
  RegExp: [
    '(',
    '[',
    '*',
    '\\',
    'a{2,1}',
    '[b-a]',
    '/a/g',
    '/a/gg',
    '/[\\p{L}--[a-z]]/v',
    '(?i:a)',
    '(?<n>a)|(?<n>b)',
    '\\u{61}',
    '\\k<n>',
    '.*',
  ],
  decodeURIComponent: ESCAPED,
  decodeURI: ESCAPED,
  atob: ['YQ', 'YQ==', 'Y Q', 'YQ=', '!!!!', 'w6k=', 'YQ==\n', '-_-_'],
  BigInt: ['', ' 12 ', '1n', '1.5', '-0', '+5'],
  Intl: ['en_US', 'xx', 'x', '', 'i-klingon', 'en-US-u-nu-arab', 'zh-Hant-TW', 'pt-BR'],
}
// Two texts that are taken apart and compared piece by piece.
export const APIECE = [
  [
    [1, 2, 3, 4],
    [1, 2, 3, 5],
  ],
  [
    [1, 2],
    [1, 2, 0],
  ],
  [
    [1, 9, 0],
    [1, 10, 0],
  ],
  [
    ['a', 'b'],
    ['b', 'a'],
  ],
  [
    ['a', 'b'],
    ['a', 'b', 'c'],
  ],
]
// Is the second one inside the first? On Windows there may be no way from one to the other. Every other question is asked
// there, so there are a few of those in a row.
export const INSIDE = [
  ['/a/', '/a/b'],
  ['/', '/a'],
  ['C:\\a\\', 'C:\\a\\b'],
  ['C:\\', 'C:\\a'],
  ['/a/b', '/a/b/c'],
  ['/a/b', '/a/bc'],
  ['/a/b', '/a/b/../c'],
  ['/a/b', '/a/b/..c'],
  ['/a/b', '/a/b/x../c'],
  ['C:\\a\\b', 'C:\\a\\b\\c'],
  ['C:\\a', 'D:\\a'],
  ['C:\\a\\b', 'D:\\c'],
  ['D:\\a', 'C:\\b\\c'],
  ['c:\\a', 'd:\\a\\b'],
]
// Where one thing leads to the next.
export const LINKS = [
  'cause',
  'parent',
  'next',
  'prev',
  'previous',
  'error',
  'originalError',
  'inner',
  'child',
  'reason',
]
// trim() takes away more than JSON.parse() puts up with.
// Some also take JSON the way people write it.
export const LOOSE_JSON = ['{"a":1,}', '{"a":1 /* x */}', '// x\n{"a":1}', "{'a':1}", '{a:1}', '[1,2,]']
// Parts of one that lie right in the middle between two rounded numbers, and that a computer can write exactly.
export const MIDDLES = [0.5, 0.25, 0.125, 0.0625, 0.375, 0.75, 1.5, 2.5]
// Signs that depend on the country, and the ones without cents or with three digits of them.
export const CURRENCIES = ['CAD', 'EUR', 'JPY', 'KWD', 'INR', 'usd', 'XXX']
export const ODD_JSON = [
  '\ufeff{"a":1}',
  '\u00a0{"a":1}',
  ' {"a":1}\n',
  ' [1]',
  'null',
  '"x"',
  '5',
  '{}',
  '[]',
]
export const MISC = [
  '{"a":1}',
  '[1,2,3]',
  '{bad json',
  'true',
  'null-ish',
  'en',
  'en-US',
  'vi-VN',
  'USD',
  'VND',
  'application/json',
  'image/png',
  'SELECT * FROM t',
  '550e8400-e29b-41d4-a716-446655440000',
  '# Heading\n\nText with `code` and **bold**',
  '```js\nlet a = 1\n',
  'key=value',
  'a,b,c',
  'a;b',
]
export const DATE_OBJ = [
  0,
  1 * S,
  2 * S,
  30 * S,
  59 * S,
  59.6 * S,
  59.999 * S,
  M,
  61 * S,
  90 * S,
  2 * M,
  59 * M,
  59.5 * M,
  59.99 * M,
  H,
  1.5 * H,
  2 * H,
  23 * H,
  23.6 * H,
  23.99 * H,
  D,
  1.5 * D,
  2 * D,
  6 * D,
  6.6 * D,
  7 * D,
  8 * D,
  13 * D,
  14 * D,
  27 * D,
  29 * D,
  29.6 * D,
  30 * D,
  31 * D,
  45 * D,
  60 * D,
  180 * D,
  350 * D,
  359 * D,
  361 * D,
  364 * D,
  365 * D,
  366 * D,
  400 * D,
  730 * D,
  3650 * D,
].map((x) => NOW - x)
export const DATE_FUT = [1 * S, 2 * S, 30 * S, 5 * M, H, D, 2 * D, 30 * D].map((x) => NOW + x)
// //./COM1 and //?/C:/ are devices on Windows. Hardly any function gets those right, and nobody means one.
export const isDevice = (s) => /^[\\/]{2}[.?]([\\/]|$)/.test(s)
// value?.[part] for every part of 'a.b.c': something is missing on the way, or it is there and it is nothing.
export const WAYS = [
  [{ a: { b: { c: 1 } } }, 'a.b.c'],
  [{ a: { b: 1 } }, 'a.b.c'],
  [{ a: { b: null } }, 'a.b.c'],
  [{ a: { b: null } }, 'a.b'],
  [{ a: null }, 'a.b'],
  [{ a: 'xy' }, 'a.length'],
  [{ a: 5 }, 'a.b'],
  [{ a: { b: 0 } }, 'a.b'],
  [{ a: { b: '' } }, 'a.b'],
  [{ a: { b: false } }, 'a.b'],
  [{ a: [{ b: 1 }, { b: 2 }] }, 'a.1.b'],
  [{ a: [{ b: 1 }, { b: 2 }] }, 'a.b'],
  [{ 'a.b': 1 }, 'a.b'],
  [{ a: { '': 1 } }, 'a.'],
  [{ a: { b: 1 } }, 'a..b'],
  [{ a: { b: 1 } }, '.'],
  [{ a: { b: 1 } }, ''],
]
