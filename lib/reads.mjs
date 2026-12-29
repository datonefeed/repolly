// Which parts of a parameter a function actually looks at. Two functions that only read
// user.name can be compared even if one takes a User and the other a Member.
import ts from 'typescript'
import { number } from '../engine/shapes.mjs'

const CALLBACKS =
  /^(map|filter|forEach|some|every|find|findIndex|findLast|findLastIndex|flatMap|sort|toSorted)$/
// list.filter(test): then test is a function, also if nobody has written that down.
const TAKES_ONE =
  /^(map|filter|forEach|some|every|find|findIndex|findLast|findLastIndex|flatMap|sort|toSorted|reduce|reduceRight|then|catch|finally)$/
// What JavaScript itself hands back here needs no guessing.
const KNOWN =
  /^(map|filter|forEach|some|every|find|findIndex|findLast|findLastIndex|flatMap|sort|toSorted|reduce|reduceRight|slice|splice|join|split|trim|trimStart|trimEnd|replace|replaceAll|match|matchAll|test|exec|includes|indexOf|lastIndexOf|startsWith|endsWith|push|pop|shift|unshift|concat|at|flat|reverse|toReversed|keys|values|entries|has|get|set|add|delete|toString|toFixed|charAt|charCodeAt|codePointAt|padStart|padEnd|repeat|normalize|substring|substr|localeCompare|toLowerCase|toUpperCase|getTime|toISOString)$/
// What comes out has the same things in it, or is one of them.
const SIFTS = /^(filter|slice|sort|toSorted|reverse|toReversed)$/
const FLOWS = /^(filter|sort|toSorted|reverse|toReversed|find|findLast)$/
const PICKS = /^(find|findLast|pop|shift)$/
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
// let n = 0, or the n in reduce((n, x) => …, 0)
function startsAsFigure(id) {
  const isIt = (name) => ts.isIdentifier(name) && name.text === id.text
  const zero = (n) => Boolean(n) && ts.isNumericLiteral(n)
  for (let p = id.parent; p; p = p.parent) {
    if (ts.isFunctionLike(p)) {
      const i = p.parameters.findIndex((q) => isIt(q.name))
      const call = p.parent
      if (i > 0 || p.parameters[i]?.initializer) return zero(p.parameters[i].initializer)
      if (i === 0)
        return (
          ts.isCallExpression(call) &&
          /\.reduce(Right)?$/.test(call.expression.getText()) &&
          zero(call.arguments[1])
        )
    }
    const lists = ts.isBlock(p)
      ? p.statements.filter(ts.isVariableStatement).map((s) => s.declarationList)
      : ts.isForStatement(p) && p.initializer && ts.isVariableDeclarationList(p.initializer)
        ? [p.initializer]
        : []
    for (const list of lists) for (const d of list.declarations) if (isIt(d.name)) return zero(d.initializer)
  }
  return false
}
const isFigure = (n) =>
  ts.isNumericLiteral(n) ||
  (ts.isIdentifier(n) && startsAsFigure(n)) ||
  (ts.isParenthesizedExpression(n) && isFigure(n.expression)) ||
  (ts.isPrefixUnaryExpression(n) && n.operator !== K.ExclamationToken) ||
  (ts.isBinaryExpression(n) && SUMS.has(n.operatorToken.kind)) ||
  (ts.isPropertyAccessExpression(n) && n.name.text === 'length') ||
  (ts.isCallExpression(n) &&
    /^(Math\.\w+|Date\.(now|parse)|performance\.now|Number|parseInt|parseFloat)$|\.getTime$/.test(
      n.expression.getText(),
    ))
function counts(p, n) {
  if (ts.isSwitchStatement(p)) return cases(p, ts.isNumericLiteral)
  if (ts.isBinaryExpression(p)) {
    const by = p.operatorToken.kind
    if (SUMS.has(by)) return true
    if (by === K.PlusEqualsToken) return p.right === n && isFigure(p.left)
    return (COMPARES.has(by) || by === K.PlusToken) && isFigure(p.left === n ? p.right : p.left)
  }
  if (ts.isPrefixUnaryExpression(p) || ts.isPostfixUnaryExpression(p))
    return p.operator !== K.ExclamationToken && p.operator !== K.PlusToken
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
// new URL(x), Date.parse(x), /^a/.test(x): and whoever does that takes a text.
const SPELLS =
  /^(Date\.parse|(URL|JSON)\.parse|URL\.canParse|URL|URLSearchParams|(de|en)codeURI(Component)?|(un)?escape|atob|btoa)$/
const cases = (p, test) =>
  ts.isSwitchStatement(p) && p.caseBlock.clauses.some((c) => c.expression && test(c.expression))
const spells = (p, n) =>
  cases(p, ts.isStringLiteralLike) ||
  (ts.isBinaryExpression(p)
    ? EQUALS.has(p.operatorToken.kind) && ts.isStringLiteralLike(p.left === n ? p.right : p.left)
    : (ts.isCallExpression(p) || ts.isNewExpression(p)) &&
      p.expression !== n &&
      p.arguments?.[0] === n &&
      (SPELLS.test(p.expression.getText()) ||
        (ts.isPropertyAccessExpression(p.expression) && /^(test|exec)$/.test(p.expression.name.text))))
// typeof n === 'string', n === null, Number(n): whoever asks that does not know what it is.
const isWord = (n) =>
  /^(null|undefined|true|false)$/.test(n.kind === K.Identifier || n.kind < K.Identifier ? n.getText() : '')
const wonders = (p, n) =>
  ts.isTypeOfExpression(p) ||
  (ts.isBinaryExpression(p) && EQUALS.has(p.operatorToken.kind) && isWord(p.left === n ? p.right : p.left)) ||
  (ts.isPrefixUnaryExpression(p) && p.operator === K.PlusToken) ||
  (ts.isBinaryExpression(p) && /^(instanceof|in)$/.test(p.operatorToken.getText())) ||
  (ts.isCallExpression(p) &&
    p.expression !== n &&
    /^(Number|BigInt|parseInt|parseFloat|isNaN|isFinite|String|Array\.isArray|Number\.\w+)$/.test(
      p.expression.getText(),
    ))
const twig = () => ({ all: false, kids: new Map() })
const child = (t, k) => t.kids.get(k) ?? t.kids.set(k, twig()).get(k)
const merge = (into, from) => {
  for (const k of ['all', 'called', 'sums', 'words', 'open', 'indexed']) if (from[k]) into[k] = true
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
  // A method call. For items.map((x) => x.price) only the price of each item matters.
  const callback = (call, { at, method }) => {
    const f = call.arguments[0]
    if (!f && /^(slice|reverse|toReversed|pop|shift)$/.test(method)) return true
    if (method === 'slice') return true
    const inline = f && (ts.isArrowFunction(f) || ts.isFunctionExpression(f))
    const which = CALLBACKS.test(method)
      ? [0, ...(/ort/.test(method) ? [1] : [])]
      : method === 'reduce'
        ? [1]
        : null
    if (!inline || !which) {
      at.all = true
      return false
    }
    const item = child(at, '[]')
    for (const i of which) if (f.parameters[i]) merge(item, readsOf(f.parameters[i].name, f.body, depth + 1))
    if (method !== 'reduce' && f.parameters.length > 2) at.all = true
    return true
  }
  const goesOn = (n) => {
    const p = n.parent
    return ts.isVariableDeclaration(p)
      ? p.initializer === n
      : (ts.isPropertyAccessExpression(p) || ts.isForOfStatement(p)) && p.expression === n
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
        ts.isSatisfiesExpression(p) ||
        ts.isAwaitExpression(p)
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
          at.indexed = true
          return
        }
        cur = p
      }
      // [...items].sort(…), items.filter(…).map(…): the same things are in there.
      else if (ts.isSpreadElement(p) && ts.isArrayLiteralExpression(p.parent) && goesOn(p.parent)) {
        if (p.parent.elements.length > 1) break
        child(at, '[]')
        cur = p.parent
        last = null
      } else if (
        ts.isCallExpression(p) &&
        p.expression === cur &&
        last &&
        SIFTS.test(last.method) &&
        goesOn(p)
      ) {
        at.called = true
        at = last.at
        callback(p, last)
        cur = p
        last = null
      }
      // list.find((x) => x.id === id)?.name
      else if (
        ts.isCallExpression(p) &&
        p.expression === cur &&
        last &&
        PICKS.test(last.method) &&
        ts.isPropertyAccessExpression(p.parent) &&
        p.parent.expression === p
      ) {
        at.called = true
        callback(p, last)
        at = child(last.at, '[]')
        cur = p
        last = null
      } else break
    }
    // const { ascent, descent } = ruler.metrics(): what it answers is taken apart as well.
    const call = cur.parent
    if (ts.isCallExpression(call) && call.expression === cur && !(last && KNOWN.test(last.method))) {
      const back = twig()
      let from = call
      while (/^(Await|Parenthesized|As|NonNull|Satisfies)Expression$/.test(ts.SyntaxKind[from.parent.kind]))
        from = from.parent
      const goal = from.parent
      if (counts(goal, from)) back.sums = true
      if (spells(goal, from)) back.words = true
      if (wonders(goal, from)) back.open = true
      if (ts.isVariableDeclaration(goal) && goal.initializer === from)
        merge(back, readsOf(goal.name, scope, depth + 1))
      else if (ts.isPropertyAccessExpression(goal) && goal.expression === from) {
        const kid = child(back, goal.name.text)
        if (counts(goal.parent, goal)) kid.sums = true
        if (spells(goal.parent, goal)) kid.words = true
        if (ts.isCallExpression(goal.parent) && goal.parent.expression === goal) kid.called = true
      }
      merge(child(at, '()'), back)
    }
    const p = cur.parent
    if (counts(p, cur)) at.sums = true
    if (spells(p, cur)) at.words = true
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
      // Results that are items themselves flow on, so everything in them may matter. Texts have a slice() as well.
      if (last.method === 'slice') last.at.all = true
      else if (callback(p, last) && FLOWS.test(last.method)) child(last.at, '[]').all = true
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
    const back = tree.kids.get('()')
    const fn = { t: 'fn', r: back ? guess(back) : { t: 'unknown' } }
    // typeof x === 'function' ? x() : x
    return tree.all ? { t: 'union', of: [fn, { t: 'unknown' }] } : fn
  }
  const keys = [...tree.kids.keys()]
  if (!keys.length)
    return { t: tree.open || !tree.sums === !tree.words ? 'unknown' : tree.sums ? 'number' : 'string' }
  for (const [re, t] of [
    [STRING, 'string'],
    [NUMBER, 'number'],
    [DATE, 'date'],
  ])
    if (keys.some((k) => re.test(k))) return { t }
  if (keys.some((k) => ARRAY.test(k))) {
    const item = tree.kids.get('[]')
    return { t: 'array', of: item ? guess(item) : { t: 'unknown' } }
  }
  // Texts and lists both have these. Code that goes through a list mostly uses more than that, unless it takes
  // args[args.indexOf('--port') + 1].
  if (keys.every((k) => EITHER.test(k)))
    return tree.indexed && keys.some((k) => /ndexOf$/.test(k))
      ? { t: 'union', of: [{ t: 'string' }, { t: 'array', of: { t: 'string' } }] }
      : { t: 'string' }
  // Nobody has promised that a part is there. If all of it goes somewhere, then there may be more in it.
  const p = {}
  for (const [k, sub] of tree.kids) {
    const s = guess(sub)
    p[k] = s.t === 'fn' ? s : { ...s, o: 1 }
  }
  if (tree.all) p.more = { t: 'unknown', o: 1 }
  return { t: 'object', p }
}
