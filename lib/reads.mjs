// Which parts of a parameter a function actually looks at. Two functions that only read
// user.name can be compared even if one takes a User and the other a Member.
import ts from 'typescript'
import { number } from '../engine/shapes.mjs'

const CALLBACKS =
  /^(map|filter|forEach|some|every|find|findIndex|findLast|findLastIndex|flatMap|sort|toSorted)$/
// list.filter(test): then test is a function, also if nobody has written that down.
const TAKES_ONE =
  /^(map|filter|forEach|some|every|find|findIndex|findLast|findLastIndex|flatMap|sort|toSorted|reduce|reduceRight|then|catch|finally)$/
// w * h, -n, Math.abs(n), n > 100: whoever does that takes a number.
const K = ts.SyntaxKind
const SUMS = new Set(
  'Asterisk Slash Percent Minus AsteriskAsterisk Ampersand Bar Caret LessThanLessThan GreaterThanGreaterThan'
    .split(' ')
    .flatMap((x) => [K[x + 'Token'], K[x + 'EqualsToken']]),
)
const COMPARES = new Set([
  K.LessThanToken,
  K.LessThanEqualsToken,
  K.GreaterThanToken,
  K.GreaterThanEqualsToken,
  K.EqualsEqualsEqualsToken,
])
const isFigure = (n) =>
  ts.isNumericLiteral(n) || (ts.isPrefixUnaryExpression(n) && ts.isNumericLiteral(n.operand))
function counts(p, n) {
  if (ts.isBinaryExpression(p)) {
    const by = p.operatorToken.kind
    return SUMS.has(by) || (COMPARES.has(by) && isFigure(p.left === n ? p.right : p.left))
  }
  if (ts.isPrefixUnaryExpression(p)) return p.operator === K.MinusToken || p.operator === K.TildeToken
  if (!ts.isCallExpression(p) || p.expression === n) return false
  const { expression: by, arguments: all } = p
  if (/^Math\.\w+$/.test(by.getText())) return true
  // text.slice(from, to), text.padEnd(width)
  return (
    ts.isPropertyAccessExpression(by) &&
    ((/^(slice|substring|substr)$/.test(by.name.text) && all.indexOf(n) < 2) ||
      (/^(repeat|charAt|charCodeAt|codePointAt|toFixed|toPrecision|at|padStart|padEnd)$/.test(by.name.text) &&
        all[0] === n))
  )
}
// typeof n === 'string', n === '', Number(n): whoever asks that does not know what it is.
const isWord = (n) =>
  ts.isStringLiteralLike(n) ||
  /^(null|undefined|true|false)$/.test(n.kind === K.Identifier || n.kind < K.Identifier ? n.getText() : '')
const wonders = (p, n) =>
  ts.isTypeOfExpression(p) ||
  (ts.isBinaryExpression(p) && EQUALS.has(p.operatorToken.kind) && isWord(p.left === n ? p.right : p.left)) ||
  (ts.isPrefixUnaryExpression(p) && p.operator === K.PlusToken) ||
  (ts.isBinaryExpression(p) && /^(instanceof|in)$/.test(p.operatorToken.getText())) ||
  (ts.isCallExpression(p) &&
    p.expression !== n &&
    /^(Number|BigInt|parseInt|parseFloat|isNaN|isFinite|String|Date\.parse|Array\.isArray|Number\.\w+)$/.test(
      p.expression.getText(),
    ))
const twig = () => ({ all: false, kids: new Map() })
const child = (t, k) => t.kids.get(k) ?? t.kids.set(k, twig()).get(k)
const merge = (into, from) => {
  for (const k of ['all', 'called', 'sums', 'open']) if (from[k]) into[k] = true
  for (const [k, v] of from.kids) merge(child(into, k), v)
}
const isNothing = (n) =>
  n.kind === ts.SyntaxKind.NullKeyword ||
  (ts.isIdentifier(n) && n.text === 'undefined') ||
  ts.isTypeOfExpression(n)
const EQUALS = new Set([
  ts.SyntaxKind.EqualsEqualsToken,
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
])

export function readsOf(binding, scope, depth = 0) {
  const tree = twig()
  if (ts.isIdentifier(binding)) follow(binding.text, scope, tree, depth)
  else pattern(binding, scope, tree, depth)
  return tree
}

function pattern(p, scope, tree, depth) {
  if (ts.isArrayBindingPattern(p)) {
    for (const e of p.elements)
      if (ts.isBindingElement(e)) merge(child(tree, '[]'), readsOf(e.name, scope, depth + 1))
    return
  }
  for (const e of p.elements) {
    if (e.dotDotDotToken) {
      tree.all = true
      continue
    }
    const key = e.propertyName ?? e.name
    if (ts.isIdentifier(key) || ts.isStringLiteral(key))
      merge(child(tree, key.text), readsOf(e.name, scope, depth + 1))
    else tree.all = true
  }
}

function follow(name, scope, tree, depth) {
  if (depth > 6) {
    tree.all = true
    return
  }
  const visit = (n) => {
    if (ts.isTypeNode(n)) return
    if (ts.isIdentifier(n) && n.text === name && isUse(n)) use(n)
    ts.forEachChild(n, visit)
  }
  const isUse = (n) => {
    const p = n.parent
    if (ts.isPropertyAccessExpression(p)) return p.expression === n
    if (ts.isPropertyAssignment(p) || ts.isMethodDeclaration(p) || ts.isPropertyDeclaration(p))
      return p.name !== n
    if (ts.isBindingElement(p)) return p.initializer === n
    if (ts.isParameter(p) || ts.isVariableDeclaration(p)) return p.initializer === n
    return !ts.isJsxAttribute(p) && !ts.isLabeledStatement(p)
  }
  const use = (n) => {
    let at = tree
    let cur = n
    let last = null
    for (;;) {
      const p = cur.parent
      if (
        ts.isNonNullExpression(p) ||
        ts.isParenthesizedExpression(p) ||
        ts.isAsExpression(p) ||
        ts.isSatisfiesExpression(p)
      )
        cur = p
      else if (ts.isPropertyAccessExpression(p) && p.expression === cur) {
        last = { at, method: p.name.text }
        at = child(at, p.name.text)
        cur = p
      } else if (ts.isElementAccessExpression(p) && p.expression === cur) {
        last = null
        const k = p.argumentExpression
        if (ts.isStringLiteralLike(k)) at = child(at, k.text)
        else if (ts.isNumericLiteral(k)) at = child(at, '[]')
        else {
          at.all = true
          return
        }
        cur = p
      } else break
    }
    const p = cur.parent
    if (counts(p, cur)) at.sums = true
    if (wonders(p, cur)) at.open = true
    if (ts.isCallExpression(p) && p.expression === cur && !last) {
      at.called = true
      return
    }
    if (
      ts.isCallExpression(p) &&
      p.arguments[0] === cur &&
      ts.isPropertyAccessExpression(p.expression) &&
      TAKES_ONE.test(p.expression.name.text)
    ) {
      at.called = true
      return
    }
    if (ts.isCallExpression(p) && p.expression === cur && last) {
      at.called = true
      // A method call. For items.map((x) => x.price) only the price of each item matters.
      const f = p.arguments[0]
      const inline = f && (ts.isArrowFunction(f) || ts.isFunctionExpression(f))
      const which = CALLBACKS.test(last.method)
        ? [0, ...(/ort/.test(last.method) ? [1] : [])]
        : last.method === 'reduce'
          ? [1]
          : null
      if (inline && which) {
        // Results that are items themselves flow on, so everything in them may matter.
        const flows = /^(filter|find|findLast|sort|toSorted)$/.test(last.method)
        const item = child(last.at, '[]')
        for (const i of which)
          if (f.parameters[i]) merge(item, readsOf(f.parameters[i].name, f.body, depth + 1))
        if (flows) item.all = true
        if (last.method !== 'reduce' && f.parameters.length > (which.length > 1 ? 2 : 2)) last.at.all = true
      } else last.at.all = true
      return
    }
    if (ts.isVariableDeclaration(p) && p.initializer === cur)
      return merge(at, readsOf(p.name, scope, depth + 1))
    if (ts.isForOfStatement(p) && p.expression === cur && ts.isVariableDeclarationList(p.initializer))
      return merge(child(at, '[]'), readsOf(p.initializer.declarations[0].name, p.statement, depth + 1))
    // Only asks whether it is there.
    if (ts.isPrefixUnaryExpression(p) && p.operator === ts.SyntaxKind.ExclamationToken) return
    if ((ts.isIfStatement(p) || ts.isWhileStatement(p)) && p.expression === cur) return
    if (ts.isConditionalExpression(p) && p.condition === cur) return
    if (ts.isTypeOfExpression(p)) return
    if (ts.isBinaryExpression(p)) {
      const other = p.left === cur ? p.right : p.left
      if (EQUALS.has(p.operatorToken.kind) && isNothing(other)) return
      if (p.operatorToken.kind === ts.SyntaxKind.AmpersandAmpersandToken && p.left === cur) return
    }
    at.all = true
  }
  visit(scope)
}

// Keeps only the parts that are read.
export function narrow(s, tree) {
  if (tree.all) return s
  if (s.t === 'object') {
    const p = {}
    for (const [k, sub] of tree.kids) if (Object.hasOwn(s.p, k)) p[k] = narrow(s.p[k], sub)
    return { ...s, p }
  }
  if (s.t === 'union') {
    const seen = new Set()
    const of = s.of.map((x) => narrow(x, tree)).filter((x) => !seen.has(number(x)) && seen.add(number(x)))
    return of.length === 1 ? { ...s, ...of[0], of: of[0].of } : { ...s, of }
  }
  if (s.t === 'array') {
    const sub = tree.kids.get('[]')
    if (sub) return { ...s, of: narrow(s.of, sub) }
    return tree.kids.size ? { ...s, of: { t: 'number' } } : s
  }
  return s
}

// No type written down: guess from what the function does with it.
const STRING =
  /^(trim|trimStart|trimEnd|split|replace|replaceAll|toLowerCase|toUpperCase|charAt|charCodeAt|codePointAt|substring|substr|startsWith|endsWith|padStart|padEnd|normalize|localeCompare|match|matchAll|repeat)$/
const ARRAY =
  /^(\[\]|map|filter|forEach|reduce|push|pop|shift|unshift|join|some|every|find|findIndex|flatMap|flat|sort|splice)$/
const NUMBER = /^(toFixed|toPrecision)$/
const EITHER = /^(length|slice|includes|indexOf|lastIndexOf|at|concat|toString)$/
const DATE = /^(getTime|toISOString|getFullYear|getMonth|getDate|getHours|getMinutes|toLocaleDateString)$/
export function guess(tree) {
  if (tree.called) {
    const fn = { t: 'fn', r: { t: 'unknown' } }
    // typeof x === 'function' ? x() : x
    return tree.all ? { t: 'union', of: [fn, { t: 'unknown' }] } : fn
  }
  const keys = [...tree.kids.keys()]
  if (!keys.length) return { t: tree.sums && !tree.open ? 'number' : 'unknown' }
  for (const [re, t] of [
    [STRING, 'string'],
    [NUMBER, 'number'],
    [DATE, 'date'],
  ])
    if (keys.some((k) => re.test(k))) return { t }
  if (keys.some((k) => ARRAY.test(k))) {
    const item = tree.kids.get('[]')
    return { t: 'array', of: item && item.kids.size ? guess(item) : { t: 'unknown' } }
  }
  // Texts and lists both have these. Code that goes through a list mostly uses more than that.
  if (keys.every((k) => EITHER.test(k))) return { t: 'string' }
  const p = {}
  for (const [k, sub] of tree.kids) p[k] = guess(sub)
  return { t: 'object', p }
}
