// Two functions gave the same answer to most questions, but not to all. Are they versions of one thing, or do they only
// share a name? And where they differ, does it matter?

// What a function says when it has nothing to say. One hands back null and the other an empty list: that is style.
const NOTHING = new Set(['null', '{"$u":1}', '""', '[]', '{}', 'false', '0', '{"$n":"NaN"}', '{"$d":null}'])
export const isNothing = (line) => NOTHING.has(line)
const threw = (line) => line.startsWith('E:')
// Every object has these, so every table has an answer to them, and always the same one.
const INBORN = new Set(['constructor', '__proto__', 'toString', 'valueOf', 'hasOwnProperty'])
const count = (list) => {
  const times = new Map()
  for (const x of list) times.set(x, (times.get(x) ?? 0) + 1)
  return times
}
// What it tells nearly everybody: "neutral" for every colour it does not know, or just what it was given.
const usual = (list) => {
  const [[most, n] = []] = [...count(list)].sort((a, b) => b[1] - a[1])
  return n >= Math.max(4, list.length / 8) ? most : null
}

// asked: the questions, lines: what each of the functions answered. Handing back what it was given counts as one answer,
// unless it says so all the time: "grey" for "grey", and for everything else that is not in the table.
export function witness(asked, lines) {
  const given = asked.map((q) => q.map((v) => JSON.stringify(v)))
  const often = lines.map(usual)
  const words = lines.map((list, n) =>
    list.map((l, i) => {
      const k = l === often[n] ? -1 : given[i].indexOf(l)
      return k < 0 ? l : '=' + k
    }),
  )
  const fair = asked.flatMap((q, i) => (q.some((v) => INBORN.has(v)) ? [] : [i]))
  return { asked, lines, words, usual: words.map(usual), often, fair }
}

// How often two functions agree, from 0 to 1.
// luck: beyond what they would by chance. Two tables that have no entry in common, and say "neutral" to everything they
// do not know, agree on 330 of 338 questions. That is what two strangers would do.
// said: only where one of the two has something to say.
export function agreement({ lines, words, usual, fair }, a, b) {
  const n = fair.length || 1
  const [p, q] = [a, b].map((k) => count(fair.map((i) => words[k][i])))
  let chance = 0
  for (const [w, k] of p) chance += (k / n) * ((q.get(w) ?? 0) / n)
  const says = (k, i) => words[k][i] !== usual[k] && !isNothing(lines[k][i]) && !threw(lines[k][i])
  let same = 0
  let telling = 0
  let both = 0
  for (const i of fair) {
    const yes = lines[a][i] === lines[b][i]
    if (yes) same++
    if (!says(a, i) && !says(b, i)) continue
    telling++
    if (yes) both++
  }
  const luck = chance < 1 ? Math.max(0, (same / n - chance) / (1 - chance)) : 1
  return { luck, said: telling ? both / telling : luck }
}

// Puts the versions of one thing together, and those that only share a name apart. Returns lists of their numbers, and
// how much the closest two in them agree.
export function related(w) {
  const home = w.lines.map((_, k) => k)
  const top = (k) => (home[k] === k ? k : top(home[k]))
  const pairs = []
  for (let b = 1; b < home.length; b++)
    for (let a = 0; a < b; a++) {
      const { luck, said } = agreement(w, a, b)
      pairs.push({ a, b, luck, said })
      if (luck >= 0.3 || said >= 0.5) home[top(b)] = top(a)
    }
  return [...Map.groupBy(home.keys(), top).values()].map((who) => {
    const own = pairs.filter(({ a, b }) => who.includes(a) && who.includes(b))
    return {
      who,
      luck: Math.max(0, ...own.map((x) => x.luck)),
      said: Math.max(0, ...own.map((x) => x.said)),
    }
  })
}

// A question with nothing much in it: an empty text, a blank, nothing at all. Zero is a number like any other, but only
// where a number is called for.
const SEEN = /[^\s\u0000-\u001f\u007f-\u00a0\u00ad\u200b-\u200f\u2060\ufeff]/
const hollow = (q, need = []) =>
  q.some((v, k) =>
    typeof v === 'string'
      ? !SEEN.test(v)
      : v !== null && typeof v === 'object'
        ? !Object.keys(v).length || '$u' in v || '$omit' in v
        : v === null || (v === 0 && need[k]?.t !== 'number') || (v === false && need[k]?.t !== 'boolean'),
  )
// A question that nobody would ask on purpose: with infinity in it, a date that is none, letters that nobody can see, a
// name that every object has from birth, or an object that only a test makes.
const UNSEEN =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u00a0\u00ad\u2000-\u200f\u2028-\u202f\u205f-\u206f\u3000\ufeff]/
const RARE = ['$nan', '$inf', '$n', '$args', '$tag', '$box', '$sym', '$foo', '$bare', '$call']
const strange = (v) =>
  typeof v === 'string'
    ? UNSEEN.test(v) || INBORN.has(v)
    : v !== null &&
      typeof v === 'object' &&
      (RARE.some((x) => x in v) ||
        v.$date === null ||
        Object.entries(v).some(([k, x]) => INBORN.has(k) || strange(x)))
// Half a letter, or a place before the first one. names: what the parameters are called.
const DIGITS = /^(digits|decimals|precision|places|fraction\w*)$/i
const MEASURE =
  /^(max\w*|limit|\w*length|len|\w*size|\w*width|\w*count|n|index|idx|i|start\w*|end\w*|from\w*|to|at|offset|pos(ition)?|depth|level|indent|cols?|columns?|rows?|lines?|chars?)$/i
const misplaced = (q, need = [], names = []) =>
  q.some(
    (v, k) =>
      typeof v === 'number' &&
      (v < 0 || !Number.isInteger(v)) &&
      (DIGITS.test(names[k]) ||
        (MEASURE.test(names[k]) && need.some((s, i) => i !== k && (s?.t === 'string' || s?.t === 'array')))),
  )
const bare = (line) => line.replace(/\\(?:[nrtfb]|u00[01][\da-f])|\s/g, '')
const small = (line) => bare(line).toLowerCase()
// { a: 1, b: undefined } is { a: 1 }.
const filled = (line) => line.replace(/"[^"\\]*":\{"\$u":1\},?/g, '').replaceAll(',}', '}')
const YES_NO = ['true', 'false']
// How two answers to a question differ. Not much: 'error' (both throw, but not the same), 'blank', 'key', 'strange' (it was
// a strange question), 'nothing' (one says null and the other an empty list), 'hollow' (there was nothing in the question).
// Or it matters: 'throws', 'case', 'other'.
export const MINOR = new Set(['error', 'blank', 'key', 'strange', 'nothing', 'hollow'])
export function difference({ asked, lines, often }, i, a, b, need, names) {
  const [x, y] = [lines[a][i], lines[b][i]]
  if (threw(x) && threw(y)) return 'error'
  if (bare(x) === bare(y)) return 'blank'
  if (filled(x) === filled(y)) return 'key'
  if (strange(asked[i]) || misplaced(asked[i], need, names)) return 'strange'
  const empty = (line, k) => line === often[k] || isNothing(line)
  if (!(YES_NO.includes(x) && YES_NO.includes(y)) && empty(x, a) && empty(y, b)) return 'nothing'
  if (hollow(asked[i], need)) return 'hollow'
  if (threw(x) || threw(y)) return 'throws'
  return small(x) === small(y) ? 'case' : 'other'
}
