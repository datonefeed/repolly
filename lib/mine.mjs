// Looks inside a function, and the helpers and constants it uses, for words, numbers, patterns and property
// names. Those make the best trick questions. Also notices when a function depends on something that changes.
import { createHash } from 'node:crypto'
import ts from 'typescript'
import { expectations, listed } from './expects.mjs'
import { isBound, isReference } from './lift.mjs'
import { memoryOf, writesOut, writesTo } from './memory.mjs'
import { bareText } from './modules.mjs'
import { corners } from './patterns.mjs'
import { speller, UNKNOWN } from './spell.mjs'

const K = ts.SyntaxKind
const md5 = (text) => createHash('md5').update(text).digest('hex').slice(0, 12)
// Names that say nothing about a function: every list has a map, every text a trim.
const COMMON = new Set(
  'length map filter join split replace replaceAll trim slice toLowerCase toUpperCase includes startsWith endsWith push indexOf test match exec floor round max min abs toFixed padStart isArray keys entries values fromEntries isFinite isNaN isInteger toString toLocaleString stringify parse reduce some every find sort concat substring charAt charCodeAt prototype hasOwnProperty call apply get set has forEach getTime now format flatMap at trimEnd trimStart repeat lastIndexOf normalize toISOString ceil log pow trunc'.split(
    ' ',
  ),
)

// Built-in things whose mention tells us what kind of questions to ask.
const GLOBALS = new Set([
  'Date',
  'Error',
  'JSON',
  'URL',
  'URLSearchParams',
  'decodeURIComponent',
  'decodeURI',
  'atob',
  'btoa',
  'Buffer',
  'TextEncoder',
  'Number',
  'parseInt',
  'parseFloat',
  'BigInt',
  'RegExp',
  'Intl',
])
// Code that looks at these has thought about numbers that are not ordinary, so it gets to see some.
const ODD_NUMBERS =
  /^(NaN|Infinity|isNaN|isFinite|isInteger|isSafeInteger|POSITIVE_INFINITY|NEGATIVE_INFINITY|MAX_VALUE|MAX_SAFE_INTEGER|MIN_SAFE_INTEGER)$/
// '\\s+' handed to some function that makes a RegExp of it.
const PATTERN_LIKE = /\\[dwsbDWSB]|\(\?[:=!<]|\[\^?[^\]]+\][+*?{]|\\\.|^\^.+\$$/
const DATES =
  /^[gs]et(UTC)?(Time|FullYear|Month|Date|Day|Hours|Minutes|Seconds|Milliseconds)$|^to(ISO|UTC|Date|Time|LocaleDate|LocaleTime)String$|^getTimezoneOffset$/
const LETTER_CODES = /^(charCodeAt|codePointAt|fromCharCode|fromCodePoint)$/

// Single characters worth asking about. '+-*/'.includes(c) is about four characters, not about one word, and
// where a function works with letter codes, 0x2502 is a character too.
function characters(words, numbers, codes) {
  const out = new Set()
  for (const w of words) {
    const all = [...w]
    if (all.length > 1 && all.length <= 80 && new Set(all).size === all.length) all.forEach((c) => out.add(c))
    else for (const c of all) if (!/[\p{L}\p{N}]/u.test(c)) out.add(c)
  }
  if (codes)
    for (const n of numbers)
      if (Number.isInteger(n) && n >= 0 && n < 0x10ffff)
        for (const x of [n, n - 1, n + 1]) if (x >= 0) out.add(String.fromCodePoint(x))
  return [...out]
}

const EQUALS = new Set([
  K.EqualsEqualsToken,
  K.EqualsEqualsEqualsToken,
  K.ExclamationEqualsToken,
  K.ExclamationEqualsEqualsToken,
])
const OR = new Set([K.QuestionQuestionToken, K.BarBarToken])
// x.type and x['type'] are both about "type".
const propertyOf = (x) => {
  while (ts.isParenthesizedExpression(x) || ts.isNonNullExpression(x) || ts.isAsExpression(x))
    x = x.expression
  if (ts.isPropertyAccessExpression(x)) return x.name.text
  return ts.isElementAccessExpression(x) && ts.isStringLiteralLike(x.argumentExpression)
    ? x.argumentExpression.text
    : null
}
const literal = (x) =>
  ts.isStringLiteralLike(x) ? x.text : ts.isNumericLiteral(x) ? Number(x.text) : undefined
const unwrapped = (x) => {
  while (ts.isParenthesizedExpression(x) || ts.isAsExpression(x) || ts.isSatisfiesExpression(x))
    x = x.expression
  return x
}
// x.kind?.trim().toLowerCase() === 'a' is about x.kind as well, and so is (x.kind ?? '') === 'a'.
function plainly(x) {
  for (;;) {
    if (ts.isParenthesizedExpression(x) || ts.isNonNullExpression(x) || ts.isAsExpression(x)) x = x.expression
    else if (ts.isBinaryExpression(x) && OR.has(x.operatorToken.kind)) x = x.left
    else if (
      ts.isCallExpression(x) &&
      ts.isPropertyAccessExpression(x.expression) &&
      /^(trim|to(Locale)?(Lower|Upper)Case|toString)$/.test(x.expression.name.text)
    )
      x = x.expression.expression
    else return x
  }
}
// What a property is compared with: x.type === 'image', switch (x.type), ['a', 'b'].includes(x.type), KINDS.has(x.type),
// x.type.startsWith('tool-'), /^(a|b)$/.test(x.type). tell(property, value) is called for each.
function compared(x, tell, from) {
  const about = (p, v) => {
    const name = p && propertyOf(plainly(p))
    const value = name && v && (literal(v) ?? from.value(v))
    if (name && value !== undefined) tell(name, value)
  }
  const oneOf = (table, p) => {
    const name = p && propertyOf(p)
    for (const v of (name && listed(table, from)?.slice(0, 40)) || []) tell(name, v)
  }
  if (ts.isElementAccessExpression(x)) return oneOf(x.expression, x.argumentExpression)
  if (ts.isBinaryExpression(x) && x.operatorToken.kind === K.InKeyword) return oneOf(x.right, x.left)
  if (ts.isBinaryExpression(x) && EQUALS.has(x.operatorToken.kind)) {
    about(x.left, x.right)
    about(x.right, x.left)
  } else if (ts.isSwitchStatement(x)) {
    for (const c of x.caseBlock.clauses) if (ts.isCaseClause(c)) about(x.expression, c.expression)
  } else if (ts.isCallExpression(x) && ts.isPropertyAccessExpression(x.expression) && x.arguments[0]) {
    const { expression: on, name } = x.expression
    const [first] = x.arguments
    if (/^(includes|has|get|indexOf)$/.test(name.text)) oneOf(on, first)
    if (/^(startsWith|endsWith|includes)$/.test(name.text)) about(on, first)
    if (name.text === 'test' && ts.isRegularExpressionLiteral(on) && propertyOf(first))
      for (const v of corners(on.text).good.slice(0, 12)) if (!v.includes(UNKNOWN)) tell(propertyOf(first), v)
  }
}

const isFunction = (n) => {
  if (ts.isFunctionDeclaration(n)) return Boolean(n.body)
  const v = ts.isVariableDeclaration(n) && n.initializer
  return Boolean(v) && (ts.isArrowFunction(v) || ts.isFunctionExpression(v))
}
// Nobody is asked about a text of ten million letters. So whoever cuts at such a number may only be called a copy of
// somebody who cuts at the same one.
export const FAR = 200_000
const CROWD = 10_000 // see lib/cross.mjs
const CUTS = /^(slice|substring|substr|subarray|splice|padStart|padEnd|repeat|truncate)$/
const isSize = (x) =>
  (ts.isPropertyAccessExpression(x) && /^(length|size|byteLength)$/.test(x.name.text)) ||
  (ts.isCallExpression(x) &&
    ts.isPropertyAccessExpression(x.expression) &&
    x.expression.name.text === 'byteLength')
const limits = (x) => {
  if (
    ts.isCallExpression(x) &&
    ts.isPropertyAccessExpression(x.expression) &&
    CUTS.test(x.expression.name.text)
  )
    return x.arguments
  const compares =
    ts.isBinaryExpression(x) &&
    x.operatorToken.kind >= ts.SyntaxKind.LessThanToken &&
    x.operatorToken.kind <= ts.SyntaxKind.ExclamationEqualsEqualsToken
  return compares && [x.left, x.right].some(isSize) ? [x.left, x.right] : []
}
// More than anybody can be asked about: a function with a longer list than this is never called a certain copy.
const WORDS = 600
const PATTERNS = 40
const SORTS = /^(localeCompare|Collator|sort|toSorted|compare)$/
const LOOKS = /^(keys|entries|hasOwn|hasOwnProperty)$/

const CIRCLE = [Math.PI, 2 * Math.PI, Math.PI / 2, -Math.PI, -Math.PI / 2, (3 * Math.PI) / 2]
const BYTES = [8, 16, 32].flatMap((n) => [2 ** n - 1, 2 ** n]).concat(2 ** 31 - 1, 2 ** 31)
// KB, MB, GB, and so on up to YB: whoever divides by 1024 does it again and again. And whoever divides by 60 goes on to
// hours, days and weeks, and may have begun with milliseconds.
const powers = (numbers) =>
  [1000, 1024].filter((n) => numbers.has(n)).flatMap((n) => [2, 3, 4, 5, 6, 7, 8].map((k) => n ** k))
const HOURS = [3600, 86_400, 604_800].flatMap((n) => [n, n * 1000])
const units = (numbers) => (numbers.has(60) ? [...HOURS, 60_000] : [])
const BITS = new Set([
  K.AsteriskAsteriskToken,
  K.LessThanLessThanToken,
  K.GreaterThanGreaterThanToken,
  K.GreaterThanGreaterThanGreaterThanToken,
  K.AmpersandToken,
])
const SUMS = {
  [ts.SyntaxKind.PlusToken]: (a, b) => a + b,
  [ts.SyntaxKind.MinusToken]: (a, b) => a - b,
  [ts.SyntaxKind.AsteriskToken]: (a, b) => a * b,
  [ts.SyntaxKind.SlashToken]: (a, b) => a / b,
  [ts.SyntaxKind.AsteriskAsteriskToken]: (a, b) => a ** b,
}

const knows = (m, name) => m.decl.has(name) || m.imports.has(name) || m.parts.has(name)
const COMPARES = new Set([
  K.LessThanToken,
  K.LessThanEqualsToken,
  K.GreaterThanToken,
  K.GreaterThanEqualsToken,
  K.EqualsEqualsEqualsToken,
  K.ExclamationEqualsEqualsToken,
])
// function* rows() can only be read once, and here a parameter like that is always a list. So nobody has seen what
// happens to whoever goes through it twice.
const ONCE = /^(Async)?(Iterable|Iterator|IterableIterator|IteratorObject|Generator)\b/
function goesTwice(node) {
  const fn = ts.isVariableDeclaration(node) ? node.initializer : node
  if (!fn?.body || !fn.parameters) return false
  return fn.parameters.some((p) => {
    if (!p.type || !ts.isIdentifier(p.name) || !ONCE.test(p.type.getText())) return false
    let n = 0
    const walk = (x) => {
      if (ts.isIdentifier(x) && x.text === p.name.text && x.parent.name !== x) n++
      ts.forEachChild(x, walk)
    }
    walk(fn.body)
    return n > 1
  })
}

const DEEP = 7 // flat(8) and flat(9) only part ways on a list that is too deep to look into
export function miner(mods) {
  const spelled = speller(mods)
  // A class, and everything that it uses, as text. Two of them can be written the same and mean something else, because of
  // a const SIGN = '$' above the one and a const SIGN = '€' above the other.
  const worlds = new Map()
  function worldOf(m, name) {
    const id = m.file + '#' + name
    if (worlds.has(id)) return worlds.get(id)
    const seen = new Set()
    const texts = []
    const visit = (m, name, depth) => {
      const part = m.parts.get(name)
      const found = part ? { m, name, nodes: [part.initializer ?? part] } : mods.find(m, name)
      const key = found && found.m.file + '#' + found.name
      if (!found || seen.has(key)) return
      seen.add(key)
      // What it is called does not matter.
      const nodes = found.nodes.map((n) => (ts.isVariableDeclaration(n) ? (n.initializer ?? n) : n))
      const bare = (n) => (n.name ? n.getText().replace(n.name.getText(), '') : n.getText())
      texts.push((part ? name : '') + bareText(nodes.map(bare).join()))
      const walk = (x, node) => {
        if (ts.isTypeNode(x)) return
        if (ts.isIdentifier(x) && x.text !== name && knows(found.m, x.text) && !isBound(x, node))
          visit(found.m, x.text, depth + 1)
        ts.forEachChild(x, (y) => walk(y, node))
      }
      if (depth < 3) for (const n of nodes) walk(n, n)
    }
    visit(m, name, 0)
    worlds.set(id, md5(texts.sort().join()))
    return worlds.get(id)
  }
  // A function from the repo by its name in some file, the way lib/expects.mjs wants it.
  const helperOf = (m) => {
    const find = (name) => (m.decl.has(name) || m.imports.has(name)) && mods.find(m, name)
    const helper = (name) => {
      const found = find(name)
      const [node] = found?.nodes ?? []
      if (!node || !isFunction(node)) return null
      const fn = ts.isFunctionDeclaration(node) ? node : node.initializer
      const { decl, imports } = found.m
      return {
        params: fn.parameters,
        body: fn.body,
        isOuter: (n) => decl.has(n) || imports.has(n),
        helper: helperOf(found.m),
      }
    }
    const declared = (name) => {
      const found = find(name)
      const [node, more] = found?.nodes ?? []
      return node && !more ? { node, from: helperOf(found.m) } : null
    }
    // What is in the constant called that.
    helper.table = (name) => {
      const { node, from } = declared(name) ?? {}
      if (node && ts.isEnumDeclaration(node)) return node.members.map((x) => x.name.text)
      return node && ts.isVariableDeclaration(node) && node.initializer
        ? listed(node.initializer, from)
        : null
    }
    // { Image: 'image', Text: 'text' }, or an enum: what its members stand for.
    const members = (name) => {
      const { node } = declared(name) ?? {}
      if (!node) return null
      if (ts.isEnumDeclaration(node)) {
        let n = -1
        return node.members.map((x) => {
          const v = x.initializer ? literal(x.initializer) : ++n
          if (typeof v === 'number') n = v
          return [x.name.text, v]
        })
      }
      let v = ts.isVariableDeclaration(node) && node.initializer && unwrapped(node.initializer)
      if (v && ts.isCallExpression(v) && v.expression.getText() === 'Object.freeze' && v.arguments[0])
        v = unwrapped(v.arguments[0])
      return v && ts.isObjectLiteralExpression(v)
        ? v.properties.flatMap((p) =>
            ts.isPropertyAssignment(p) && !ts.isComputedPropertyName(p.name)
              ? [[p.name.text, literal(unwrapped(p.initializer))]]
              : [],
          )
        : null
    }
    helper.values = (name) =>
      members(name)
        ?.map(([, v]) => v)
        .filter((v) => v !== undefined) ?? null
    // Kind.Image, or LIMIT.
    helper.value = (x) => {
      x = unwrapped(x)
      if (ts.isPropertyAccessExpression(x) && ts.isIdentifier(x.expression))
        return members(x.expression.text)?.find(([name]) => name === x.name.text)?.[1]
      const { node } = (ts.isIdentifier(x) && declared(x.text)) || {}
      return node && ts.isVariableDeclaration(node) && node.initializer
        ? literal(unwrapped(node.initializer))
        : undefined
    }
    return helper
  }
  // 24 * 60 * 60 * 1000, or CUTOFF + 5: what comes out, if there is nothing but numbers in it.
  const total = (x, m, depth = 0) => {
    if (depth > 8) return NaN
    if (ts.isNumericLiteral(x)) return Number(x.text.replaceAll('_', ''))
    if (ts.isParenthesizedExpression(x)) return total(x.expression, m, depth + 1)
    if (ts.isPropertyAccessExpression(x)) {
      const from = ts.isIdentifier(x.expression) && { Math, Number, __proto__: null }[x.expression.text]
      if (from) return typeof from[x.name.text] === 'number' ? from[x.name.text] : NaN
      // 64 - PREFIX.length
      if (x.name.text !== 'length' || !ts.isIdentifier(x.expression)) return NaN
      const [node, more] = mods.find(m, x.expression.text)?.nodes ?? []
      const is = node && !more && ts.isVariableDeclaration(node) && node.initializer
      const v = is && unwrapped(is)
      return v && ts.isStringLiteralLike(v) ? v.text.length : NaN
    }
    if (ts.isIdentifier(x)) {
      const found = mods.find(m, x.text)
      const [node, more] = found?.nodes ?? []
      return node && !more && ts.isVariableDeclaration(node) && node.initializer
        ? total(node.initializer, found.m, depth + 1)
        : NaN
    }
    const sum = ts.isBinaryExpression(x) && SUMS[x.operatorToken.kind]
    return sum ? sum(total(x.left, m, depth + 1), total(x.right, m, depth + 1)) : NaN
  }
  // size / 1024 / 1024 > 10 is about 10,485,760: what has to be in there for x to be n.
  const undone = (x, n, m) => {
    if (ts.isParenthesizedExpression(x)) return undone(x.expression, n, m)
    if (
      ts.isCallExpression(x) &&
      x.arguments.length === 1 &&
      /^(Math\.\w+|Number)$/.test(x.expression.getText())
    )
      return undone(x.arguments[0], n, m)
    if (!ts.isBinaryExpression(x)) return n
    const [a, b] = [total(x.left, m), total(x.right, m)]
    const [l, r] = [Number.isFinite(a), Number.isFinite(b)]
    if (l === r) return n
    switch (x.operatorToken.kind) {
      case K.SlashToken:
        return r ? undone(x.left, n * b, m) : undone(x.right, a / n, m)
      case K.AsteriskToken:
        return r ? undone(x.left, n / b, m) : undone(x.right, n / a, m)
      case K.PlusToken:
        return r ? undone(x.left, n - b, m) : undone(x.right, n - a, m)
      case K.MinusToken:
        return r ? undone(x.left, n + b, m) : undone(x.right, a - n, m)
    }
    return n
  }
  return (file, name) => {
    let env = false
    let state = false
    let stirs = false // changes something that somebody else may be looking at
    let codes = false
    const calls = new Set()
    const words = new Set()
    const keys = new Set()
    const inner = new Set() // names of properties in objects the function makes itself
    let looksUp = false
    const numbers = new Set()
    const patterns = new Set()
    const props = new Set()
    const seps = new Set() // what it takes texts apart with
    const marks = new Set() // and what it looks for in them
    const links = [] // the words of its tables, and what is written next to them
    const edges = new Set() // numbers that matter although nobody writes them down
    const pairs = new Map()
    const pair = (name, value) => (pairs.get(name) ?? pairs.set(name, new Set()).get(name)).add(value)
    const hope = expectations()
    const uses = new Set()
    const globals = new Set()
    const flats = new Set()
    const far = new Set()
    const helpers = new Set() // functions from the repo that this one uses directly
    const makes = new Set() // the classes it makes something of
    let once = false
    const everywhere = new Set(['globalThis', 'global', 'window']) // and other names for it: const g = globalThis
    const go = (m, name, depth) => {
      const part = m?.parts.get(name)
      const found =
        m && depth <= 3 && (part ? { m, name, nodes: [part.initializer ?? part] } : mods.find(m, name))
      if (!found) {
        const i = m?.imports.get(name)
        if (i) uses.add(mods.fileOf(m, i.from) + '#' + i.name)
        return
      }
      const id = found.m.file + '#' + found.name
      if (uses.has(id)) return
      uses.add(id)
      const here = found.m
      if (!depth) once = found.nodes.some(goesTwice)
      const outer = (n) => knows(here, n)
      const known = helperOf(here)
      const see = !depth && isFunction(found.nodes[0]) ? hope.reader(outer, known) : () => {}
      const fresh = new Set()
      const walk = (x) => {
        if (ts.isTypeNode(x) || ts.isTypeParameterDeclaration(x)) return
        if (ts.isVariableDeclaration(x) && ts.isIdentifier(x.name) && x.initializer) {
          let v = x.initializer
          while (ts.isAsExpression(v) || ts.isSatisfiesExpression(v) || ts.isParenthesizedExpression(v))
            v = v.expression
          if (ts.isIdentifier(v) && everywhere.has(v.text)) everywhere.add(x.name.text)
          // let n = 0, const out = []: nobody else knows about these.
          if (
            ts.isLiteralExpression(v) ||
            ts.isArrayLiteralExpression(v) ||
            ts.isObjectLiteralExpression(v) ||
            ts.isNewExpression(v) ||
            ts.isTemplateExpression(v) ||
            /^(true|false|null|undefined)$/.test(v.getText())
          )
            fresh.add(x.name.text)
        }
        for (const e of limits(x)) {
          const n = Math.abs(total(ts.isPrefixUnaryExpression(e) ? e.operand : e, here))
          if (n > CROWD && n < 2 ** 31) far.add(n)
        }
        const target = writesTo(x)
        const out = writesOut(x)
        if (out && (outer(out) || everywhere.has(out))) state = true
        if (target && !fresh.has(target)) stirs = true
        compared(x, pair, known)
        see(x)
        if (
          ts.isCallExpression(x) &&
          ts.isPropertyAccessExpression(x.expression) &&
          /^(split|join)$/.test(x.expression.name.text) &&
          x.arguments[0]
        ) {
          const by = x.arguments[0]
          if (ts.isStringLiteralLike(by) && by.text) seps.add(by.text)
          else if (ts.isRegularExpressionLiteral(by))
            corners(by.text)
              .good.slice(0, 3)
              .forEach((c) => seps.add(c))
        } else if (ts.isRegularExpressionLiteral(x) && /\/\w*m\w*$|\\n/.test(x.text)) seps.add('\n')
        // text.slice(text.indexOf('@') + 1)
        if (
          ts.isCallExpression(x) &&
          ts.isPropertyAccessExpression(x.expression) &&
          /^(last)?indexOf$/i.test(x.expression.name.text) &&
          x.arguments[0] &&
          ts.isStringLiteralLike(x.arguments[0]) &&
          /^[^\p{L}\p{N}]{1,2}$/u.test(x.arguments[0].text)
        )
          marks.add(x.arguments[0].text)
        // Where bytes begin and end, and full, half and quarter circles.
        if (
          (ts.isBinaryExpression(x) && BITS.has(x.operatorToken.kind)) ||
          (ts.isIdentifier(x) &&
            /^(pow|DataView|U?[iI]nt(8|16|32)(Clamped)?Array|[gs]etU?[iI]nt(8|16|32))$/.test(x.text))
        )
          edges.add('bits')
        if (ts.isIdentifier(x) && x.text === 'PI') edges.add('circle')
        if (ts.isIdentifier(x) && /^(round|toFixed|toPrecision)$/.test(x.text)) globals.add('round')
        // { is: '=', isNot: '!=' }[word]
        if (
          (ts.isElementAccessExpression(x) && !ts.isNumericLiteral(x.argumentExpression)) ||
          (ts.isBinaryExpression(x) && x.operatorToken.kind === ts.SyntaxKind.InKeyword) ||
          (ts.isPropertyAccessExpression(x) && LOOKS.test(x.name.text))
        )
          looksUp = true
        if (ts.isBinaryExpression(x) ? SUMS[x.operatorToken.kind] : ts.isPropertyAccessExpression(x)) {
          const n = total(x, here)
          if (Number.isFinite(n) && Number.isNaN(total(x.parent, here))) numbers.add(n)
        }
        if (ts.isNewExpression(x) && ts.isIdentifier(x.expression) && outer(x.expression.text))
          makes.add(worldOf(here, x.expression.text))
        if (ts.isBinaryExpression(x) && COMPARES.has(x.operatorToken.kind))
          for (const [side, other] of [
            [x.left, x.right],
            [x.right, x.left],
          ]) {
            const n = total(other, here)
            const m = Number.isFinite(n) ? undone(side, n, here) : NaN
            if (Number.isFinite(m) && m !== n) numbers.add(m)
          }
        if (ts.isStringLiteralLike(x)) {
          const raw = ts.isTaggedTemplateExpression(x.parent) ? (x.rawText ?? x.text) : x.text
          if (raw.length < 400 && PATTERN_LIKE.test(raw)) patterns.add(`/${raw}/`)
          else if (x.text.length && x.text.length <= 120) words.add(x.text)
        } else if (ts.isTemplateHead(x) || ts.isTemplateMiddle(x) || ts.isTemplateTail(x)) {
          if (x.text.length && x.text.length <= 30) words.add(x.text)
          // `${x}${y}` says the same about 1 and 11 as it does about 11 and 1.
          if (!x.text && ts.isTemplateMiddle(x)) [1, 11].forEach((n) => numbers.add(n))
        } else if (ts.isNumericLiteral(x)) numbers.add(Number(x.text.replaceAll('_', '')))
        else if (ts.isRegularExpressionLiteral(x)) {
          patterns.add(x.text)
          if (/\/\w*i\w*$/.test(x.text)) globals.add('case')
        } else if (
          (ts.isNewExpression(x) || ts.isCallExpression(x)) &&
          ts.isIdentifier(x.expression) &&
          x.expression.text === 'RegExp'
        ) {
          const pattern = !outer('RegExp') && spelled(here, x)
          if (pattern) patterns.add(pattern)
        } else if (ts.isPropertyAccessExpression(x)) {
          if (x.name.text === 'env') env = true
          if (LETTER_CODES.test(x.name.text)) codes = true
          if (ODD_NUMBERS.test(x.name.text)) globals.add('NaN')
          if (DATES.test(x.name.text)) globals.add('Date') // there may be no type that says so
          if (x.name.text === 'normalize') globals.add('normalize')
          // template.replace('{name}', name), and the name is "$&".
          if (/^replace(All)?$/.test(x.name.text) && ts.isCallExpression(x.parent)) {
            const by = x.parent.arguments[1]
            if (by && !ts.isStringLiteralLike(by) && !ts.isFunctionLike(by))
              ['$&', '$$'].forEach((w) => words.add(w))
          }
          if (x.name.text === 'searchParams') globals.add('URLSearchParams')
          if (/^trim(Start|End)?$/.test(x.name.text)) globals.add('trim')
          if (/^to(Locale)?(Upper|Lower)Case$/.test(x.name.text)) globals.add('case')
          if (SORTS.test(x.name.text)) globals.add('sort')
          // flat(3): how far down it goes. Without a number it is 1, and what cannot be read here may be anything.
          if (x.name.text === 'flat' && ts.isCallExpression(x.parent) && x.parent.expression === x) {
            const n = x.parent.arguments.length ? total(x.parent.arguments[0], here) : 1
            for (const level of Number.isInteger(n) ? [n] : [1, 3]) flats.add(level)
          }
          if (x.name.text === 'NumberFormat') globals.add('money')
          if (/^toLocale(Date|Time)?String$|^localeCompare$/.test(x.name.text)) globals.add('Intl')
          if (x.name.text === 'is' && x.expression.getText() === 'Object') globals.add('NaN')
          // utils.shorten(text), where utils is an import
          if (
            depth === 0 &&
            x.parent.expression === x &&
            ts.isCallExpression(x.parent) &&
            ts.isIdentifier(x.expression) &&
            here.imports.has(x.expression.text)
          )
            calls.add(x.name.text)
          if (x.name.text.length <= 30) props.add(x.name.text)
        } else if (ts.isBindingElement(x) && ts.isObjectBindingPattern(x.parent)) {
          const k = x.propertyName ?? x.name
          if (ts.isIdentifier(k)) props.add(k.text)
        } else if (
          (ts.isPropertyAssignment(x) || ts.isShorthandPropertyAssignment(x) || ts.isEnumMember(x)) &&
          !ts.isComputedPropertyName(x.name)
        ) {
          if (x.name.text === 'timeZone') globals.add('timeZone')
          // { OFFLINE: 'The device is offline.' }: whoever is told one may be asked about the other.
          if (
            ts.isPropertyAssignment(x) &&
            ts.isStringLiteralLike(x.initializer) &&
            x.initializer.text &&
            links.length < 60
          )
            links.push([x.name.text, x.initializer.text])
          // The keys of a lookup table.
          if (x.name.text && x.name.text.length <= 40) (depth ? keys : inner).add(x.name.text)
        } else if (ts.isIdentifier(x) && x.text !== name) {
          const p = x.parent
          if (depth === 0 && ts.isCallExpression(p) && p.expression === x) calls.add(x.text)
          if (GLOBALS.has(x.text) && !outer(x.text)) globals.add(x.text)
          if (ODD_NUMBERS.test(x.text)) globals.add('NaN')
          if (outer(x.text) && isReference(x) && !isBound(x, null)) {
            if (depth === 0) {
              const helper = mods.find(here, x.text)
              if (helper && isFunction(helper.nodes[0])) helpers.add(helper.name)
            }
            go(here, x.text, depth + 1)
          }
        }
        ts.forEachChild(x, walk)
      }
      for (const node of found.nodes) {
        if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) continue
        // A let, or something that is filled later on. The rest is in lib/memory.mjs.
        if (ts.isVariableDeclaration(node))
          if ((node.parent.flags & ts.NodeFlags.Const) === 0 || memoryOf(here).state.has(found.name))
            state = true
        walk(node)
      }
    }
    go(mods.open(file), name, 0)
    return {
      env,
      state,
      stirs,
      calls,
      uses,
      // Every table has something under "constructor", unless somebody looks twice.
      s: [...new Set([...keys, ...(looksUp ? [...inner, 'constructor'] : []), ...words])].slice(0, WORDS),
      c: characters(words, numbers, codes).slice(0, 400),
      n: [
        ...new Set([
          ...numbers,
          ...(edges.has('circle') ? CIRCLE : []),
          ...(edges.has('bits') ? BYTES : []),
          ...powers(numbers),
          ...units(numbers),
        ]),
      ].slice(0, 120),
      r: [...patterns].slice(0, PATTERNS),
      long: keys.size + words.size > WORDS || patterns.size > PATTERNS || [...flats].some((n) => n > DEEP),
      p: [...props].filter((x) => !COMMON.has(x)).slice(0, 40),
      k: Object.fromEntries(
        [...pairs].slice(0, 20).map(([name, values]) => [name, [...values].slice(0, 40)]),
      ),
      t: [...new Set([...seps, ...marks])].filter((c) => c.length < 9).slice(0, 6),
      l: links,
      e: hope.trees(),
      g: [...globals, ...(codes ? ['codes'] : [])],
      f: [...flats],
      far: [...far].sort((a, b) => a - b),
      once,
      makes: [...makes],
      h: [...helpers],
    }
  }
}
