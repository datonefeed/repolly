// How far a pattern may run. /.*foo/ on a text without foo goes to the end and back again from every letter, and for
// sixty thousand of them that takes three seconds. Nothing in JavaScript says so, and only a slow computer would have
// noticed. So it is worked out from the pattern: what in it goes on for as long as it can, with something behind it that
// may not be there. /\s+/ stops where it stops, but /\s+$/ begins again one letter further.
const ATOM = /\\(?:u\{[^}]*\}|u[\da-f]{4}|x[\da-f]{2}|p\{[^}]*\}|k<[^>]*>|c[a-z]|\d+|[^])|[^]/iy
const OPENER = /\((?:\?(?:<?[=!]|<[^>]*>|[a-z-]*:))?/iy
const MANY = /(?:[*+]|\{\d+,\})\??/y
const SOME = /(?:\?|\{\d+(?:,\d+)?\})\??/y
const LEADING = /^(?:\((?:\?(?:<[^=!][^>]*>|[a-z-]*:))?)*$/i
const { exec } = RegExp.prototype // the one in the jail counts what we do as well
const at = (rx, text, i) => {
  rx.lastIndex = i
  return rx.exec(text)?.[0] ?? ''
}
// Where a set ends: [^\]a-z]
function setEnd(text, i) {
  let depth = 0
  do {
    if (text[i] === '\\') i++
    else if (text[i] === '[') depth++
    else if (text[i] === ']') depth--
  } while (++i < text.length && depth)
  return i
}
const known = new Map()
// all: what goes on and on, as patterns, and null for a group that has such a thing inside. first: what every match
// begins with, if that is known. leads: whether what goes on is the very first thing.
function runners({ source, flags }) {
  const id = flags + '/' + source
  if (known.has(id)) return known.get(id)
  const all = new Set()
  const open = []
  let first // { what, groups }
  let choice = false
  let leads = false
  const forget = () => (first = { what: '' })
  for (let i = 0; i < source.length;) {
    if (source[i] === '|') {
      if (!open.length) choice = true
      if (!first || first.groups?.some((g) => open.includes(g))) forget()
      i++
      continue
    }
    let from = i
    if (source[i] === '(') {
      const opener = at(OPENER, source, i)
      open.push(i)
      if (/^\(\?<?[=!]/.test(opener)) first ??= { what: '' }
      i += opener.length
      continue
    }
    const closing = source[i] === ')'
    if (closing) from = open.pop() ?? 0
    i = closing ? i + 1 : source[i] === '[' ? setEnd(source, i) : i + at(ATOM, source, i).length
    const what = source.slice(from, i)
    const many = at(MANY, source, i)
    const some = many ? '' : at(SOME, source, i)
    // Is there anything behind it? That the groups around it end does not count.
    const more = many && /[^)*+?]/.test(source.slice(i + many.length).replace(/\{[\d,]*\}/g, ''))
    if (closing) {
      if ((many || some) && first?.groups?.includes(from)) forget()
      if (more) all.add(/[*+]|\{\d+,\}/.test(what.replace(/\\.|\[(?:\\.|[^\]])*\]/g, '')) ? null : what)
    } else if (!/^([\^$]|\\b)$/i.test(what)) {
      if (more) all.add(what)
      if (!first) {
        if (many) leads = LEADING.test(source.slice(0, from))
        first = many || some ? { what: '' } : { what, groups: [...open] }
      }
    }
    i += (many || some).length
  }
  const lines = source.startsWith('^') && !choice
  const found = {
    all: (lines && !flags.includes('m')) || flags.includes('y') ? [] : [...all],
    first: lines ? '\\n' : choice ? '' : (first?.what ?? ''),
    leads: leads && all.size === 1 && !choice,
  }
  known.set(id, found)
  return found
}
const count = (rx, text) => {
  let n = 0
  while (Reflect.apply(exec, rx, [text])) n++
  return n
}
// How many letters it has to look at in the worst case.
export function distance(rx, text) {
  const { all, first, leads } = runners(rx)
  if (!all.length) return 0
  try {
    return measure(rx, text, all, first, leads)
  } catch {
    // A piece of a pattern is not always a pattern: \1 needs the group it is about.
    return text.length ** 2
  }
}
function measure(rx, text, all, first, leads) {
  const flags = rx.flags.replace(/[gyd]/g, '')
  const starts = first ? count(new RegExp(first, flags + 'g'), text) + 1 : text.length
  let most = 0
  for (const what of all) {
    let sum = 0
    if (what === null) sum = text.length * starts
    else {
      const run = new RegExp(`(?:${what})+`, flags + 'g')
      // When the first try gets there, no other is needed.
      const once = leads && new RegExp(rx.source, flags + 'y')
      for (let m; (m = Reflect.apply(exec, run, [text])) && m[0];) {
        if (once) once.lastIndex = m.index
        const n = m[0].length
        sum += once && n > 1000 && Reflect.apply(exec, once, [text]) ? n : n * Math.min(starts, n)
      }
    }
    most = Math.max(most, sum)
  }
  return most
}
