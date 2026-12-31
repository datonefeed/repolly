// Which parts of a parameter a function actually looks at. Two functions that only read
// user.name can be compared even if one takes a User and the other a Member.
import ts from 'typescript'
import { number } from '../engine/shapes.mjs'
import { DOT } from './lift.mjs'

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
// tree.find(kind, { name: 'url' }), folder.join(path, 'a'), db.find({ name }), page.replace('/home'): lists and texts have
// something of that name as well, but nobody hands them this. So it is a thing of its own, and what it is told matters.
const PLAIN =
  /^(map|filter|forEach|some|every|find|findIndex|findLast|findLastIndex|flatMap|reduce|reduceRight)$/
const MOST = {
  ...Object.fromEntries(
    'pop shift reverse toReversed trim trimStart trimEnd toLowerCase toUpperCase'
      .split(' ')
      .map((k) => [k, 0]),
  ),
  ...Object.fromEntries(
    'join sort toSorted flat at charAt charCodeAt codePointAt normalize repeat match matchAll'
      .split(' ')
      .map((k) => [k, 1]),
  ),
  ...Object.fromEntries(
    'split replace replaceAll slice substring substr startsWith endsWith includes indexOf lastIndexOf padStart padEnd'
      .split(' ')
      .map((k) => [k, 2]),
  ),
}
const WRAPS = /^(Await|Parenthesized|As|NonNull|Satisfies)Expression$/
const isThis = (n) =>
  n.kind === K.ThisKeyword ||
  (ts.isIdentifier(n) && /^(_?this|self|that|ctx|context|scope|vm)(Arg)?$/.test(n.text))
const isMade = (n) =>
  ts.isObjectLiteralExpression(n) ||
  ts.isArrayLiteralExpression(n) ||
  ts.isStringLiteralLike(n) ||
  ts.isTemplateExpression(n) ||
  ts.isNumericLiteral(n)
function isOdd(method, { arguments: all }) {
  if (all.some(ts.isSpreadElement)) return false
  if (PLAIN.test(method))
    return (
      !all.length ||
      isMade(all[0]) ||
      (!/^reduce/.test(method) && all.length > 1 && !(all.length === 2 && isThis(all[1])))
    )
  if (/^(sort|toSorted)$/.test(method) && all.length && isMade(all[0])) return true
  if (/^replace(All)?$/.test(method) && all.length === 1) return true
  return Object.hasOwn(MOST, method) && all.length > MOST[method]
}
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
// let n = 0, const last = list.length - 1, or the n in reduce((n, x) => …, 0)
function startsAsFigure(id, depth) {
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
          Boolean(call.arguments[1]) &&
          isFigure(call.arguments[1], depth + 1)
        )
    }
    const lists = ts.isBlock(p)
      ? p.statements.filter(ts.isVariableStatement).map((s) => s.declarationList)
      : ts.isForStatement(p) && p.initializer && ts.isVariableDeclarationList(p.initializer)
        ? [p.initializer]
        : []
    for (const list of lists)
      for (const d of list.declarations)
        if (isIt(d.name)) return Boolean(d.initializer) && isFigure(d.initializer, depth + 1)
  }
  return false
}
const isFigure = (n, depth = 0) =>
  ts.isNumericLiteral(n) ||
  (ts.isIdentifier(n) && depth < 4 && startsAsFigure(n, depth)) ||
  (ts.isParenthesizedExpression(n) && isFigure(n.expression, depth)) ||
  (ts.isPrefixUnaryExpression(n) && n.operator !== K.ExclamationToken) ||
  (ts.isBinaryExpression(n) && SUMS.has(n.operatorToken.kind)) ||
  (ts.isPropertyAccessExpression(n) && n.name.text === 'length') ||
  (ts.isCallExpression(n) &&
    /^(Math\.\w+|Date\.(now|parse)|performance\.now|Number|parseInt|parseFloat)$|\.(getTime|indexOf|lastIndexOf|findIndex|findLastIndex)$/.test(
      n.expression.getText(),
    ))
// list[i], where somewhere it says i++, and list[i + 1]
function isIndex(n) {
  if (isFigure(n)) return true
  if (ts.isBinaryExpression(n) && n.operatorToken.kind === K.PlusToken)
    return ts.isNumericLiteral(n.left) || ts.isNumericLiteral(n.right)
  if (ts.isPostfixUnaryExpression(n)) return true // list[i++]
  if (!ts.isIdentifier(n)) return false
  let whole = n
  for (let p = n.parent; p; p = p.parent)
    if (ts.isFunctionLike(p)) {
      whole = p
      // list.map((x, i) => other[i])
      const i = p.parameters.findIndex((q) => ts.isIdentifier(q.name) && q.name.text === n.text)
      if (i < 0) continue
      const by = ts.isCallExpression(p.parent) && p.parent.expression
      return i === 1 && by && ts.isPropertyAccessExpression(by) && CALLBACKS.test(by.name.text)
    }
  const name = n.text.replaceAll('$', '\\$')
  return new RegExp(`(?<![\\w$.])${name}\\s*(\\+\\+|--|[-+]=\\s*\\d)|(\\+\\+|--)${name}(?![\\w$])`).test(
    whole.getText(),
  )
}
// text[i] >= '0' && text[i] <= '9'
const isLetter = (n) => {
  const p = n.parent
  if (!ts.isBinaryExpression(p) || !/^[<>]=?$/.test(p.operatorToken.getText())) return false
  const other = p.left === n ? p.right : p.left
  return ts.isStringLiteralLike(other) && other.text.length === 1
}
// x.slice(0, 80) + '…', `${x}`: nobody does that with a list.
function isWritten(n, sliced) {
  let p = n.parent
  while (ts.isParenthesizedExpression(p)) [n, p] = [p, p.parent]
  if (ts.isTemplateSpan(p)) return true
  // at < 0 ? '' : path.slice(0, at)
  if (sliced && ts.isConditionalExpression(p) && p.condition !== n)
    return ts.isStringLiteralLike(p.whenTrue === n ? p.whenFalse : p.whenTrue)
  if (!ts.isBinaryExpression(p) || p.operatorToken.kind !== K.PlusToken) return false
  const other = p.left === n ? p.right : p.left
  return sliced || ts.isStringLiteralLike(other) || ts.isTemplateExpression(other)
}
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
        (ts.isPropertyAccessExpression(p.expression) &&
          /^(test|exec|startsWith|endsWith|localeCompare)$/.test(p.expression.name.text))))
// typeof n === 'string', n === null, Number(n): whoever asks that does not know what it is.
const isWord = (n) =>
  /^(null|undefined|true|false)$/.test(n.kind === K.Identifier || n.kind < K.Identifier ? n.getText() : '')
// typeof x === 'string' ? x.trim() : x.name, Array.isArray(x) ? x : [x]: which kinds of things somebody expects.
const SORTS = { string: 'asText', number: 'asFigure', object: 'asThing', boolean: 'asOther' }
function sortOf(p, n) {
  if (ts.isCallExpression(p))
    return p.arguments[0] === n && p.expression.getText() === 'Array.isArray' ? 'asList' : null
  if (ts.isBinaryExpression(p))
    return p.left === n && p.operatorToken.kind === K.InstanceOfKeyword ? 'asOther' : null
  if (!ts.isTypeOfExpression(p) || !ts.isBinaryExpression(p.parent)) return null
  const { left, right } = p.parent
  const kind = left === p ? right : left
  return ts.isStringLiteralLike(kind) ? (SORTS[kind.text] ?? null) : null
}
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
const OR = new Set([K.BarBarToken, K.QuestionQuestionToken])
const twig = () => ({ all: false, kids: new Map() })
const ASKS = 'asText asFigure asList asThing asOther'.split(' ')
const MARKS = [...'all calls called sums words open odd listed written texts maybe'.split(' '), ...ASKS]
const child = (t, k) => t.kids.get(k) ?? t.kids.set(k, twig()).get(k)
const merge = (into, from) => {
  for (const k of MARKS) if (from[k]) into[k] = true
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

// How far we follow something into other names and other functions.
const FAR = 6
const busy = new Set() // the functions we are in the middle of
let skips = 0 // how often something was left out, because we were in the middle of it, or too far away
let farthest = 0
// scope -> name -> what is read of it. Only when nothing was left out, and only where there is as much way to go.
const memory = new WeakMap()
export function readsOf(binding, scope, depth = 0) {
  const tree = twig()
  if (!ts.isIdentifier(binding)) {
    pattern(binding, scope, tree, depth)
    return tree
  }
  const known = memory.get(scope) ?? memory.set(scope, new Map()).get(scope)
  const had = known.get(binding.text)
  if (had && depth + had.far <= FAR) {
    farthest = Math.max(farthest, depth + had.far)
    return had.tree
  }
  const was = [skips, farthest]
  farthest = depth
  follow(binding.text, scope, tree, depth)
  if (skips === was[0]) known.set(binding.text, { tree, far: farthest - depth })
  farthest = Math.max(farthest, was[1])
  return tree
}

function pattern(p, scope, tree, depth) {
  if (ts.isArrayBindingPattern(p)) {
    tree.listed = true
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

const isUse = (n) => {
  const p = n.parent
  if (ts.isPropertyAccessExpression(p)) return p.expression === n
  if (ts.isPropertyAssignment(p) || ts.isMethodDeclaration(p) || ts.isPropertyDeclaration(p))
    return p.name !== n
  if (ts.isBindingElement(p)) return p.initializer === n
  if (ts.isParameter(p) || ts.isVariableDeclaration(p)) return p.initializer === n
  return !ts.isJsxAttribute(p) && !ts.isLabeledStatement(p)
}
// scope -> name -> where it is used. All names at once, and not all of the code again for every one of them.
const places = new WeakMap()
function usesOf(name, scope) {
  if (!places.has(scope)) {
    const all = new Map()
    const visit = (n) => {
      if (ts.isTypeNode(n)) return
      if (ts.isIdentifier(n) && isUse(n)) (all.get(n.text) ?? all.set(n.text, []).get(n.text)).push(n)
      ts.forEachChild(n, visit)
    }
    visit(scope)
    places.set(scope, all)
  }
  return places.get(scope).get(name) ?? []
}

function follow(name, scope, tree, depth) {
  if (depth > FAR) {
    tree.all = true
    skips++
    return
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
    // Everything in a list may matter to join(). A service with a save() of its own is another matter: that is all we need.
    if (!inline || !which) {
      at.calls = true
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
  // const posts = answer.posts ?? [], and (user.name || '').trim(): it goes on from there.
  const leadsOn = (n) => {
    const p = n.parent
    if (WRAPS.test(ts.SyntaxKind[p.kind]) || (ts.isBinaryExpression(p) && OR.has(p.operatorToken.kind)))
      return leadsOn(p)
    return ts.isVariableDeclaration(p)
      ? p.initializer === n
      : ts.isSpreadElement(p)
        ? ts.isArrayLiteralExpression(p.parent)
        : (ts.isPropertyAccessExpression(p) || ts.isElementAccessExpression(p) || ts.isForOfStatement(p)) &&
          p.expression === n
  }
  const use = (n, into = tree) => {
    let at = into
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
      else if (ts.isBinaryExpression(p) && OR.has(p.operatorToken.kind) && leadsOn(p)) {
        if (p.left === cur) at.maybe = true
        cur = p
        last = null
      } else if (ts.isPropertyAccessExpression(p) && p.expression === cur) {
        if (p.questionDotToken) at.maybe = true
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
          if (!isIndex(k)) return
          if (isLetter(p)) at.written = true
          at = child(at, '[]')
        }
        cur = p
      }
      // [...items].sort(…), items.filter(…).map(…): the same things are in there.
      else if (ts.isSpreadElement(p) && ts.isArrayLiteralExpression(p.parent) && goesOn(p.parent)) {
        if (p.parent.elements.length > 1) break
        child(at, '[]')
        at.listed = true
        cur = p.parent
        last = null
      } else if (
        ts.isCallExpression(p) &&
        p.expression === cur &&
        last &&
        SIFTS.test(last.method) &&
        !isOdd(last.method, p) &&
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
        !isOdd(last.method, p) &&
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
    const odd = last && ts.isCallExpression(call) && call.expression === cur && isOdd(last.method, call)
    if (odd) at.odd = true
    if (ts.isCallExpression(call) && call.expression === cur && !(last && !odd && KNOWN.test(last.method))) {
      const back = twig()
      let from = call
      while (WRAPS.test(ts.SyntaxKind[from.parent.kind])) from = from.parent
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
    // And this is for those whose type says what comes back: everything that happens to it, as if it had a name.
    if (ts.isCallExpression(call) && call.expression === cur) use(call, child(at, '(=)'))
    const p = cur.parent
    if (counts(p, cur)) at.sums = true
    if (spells(p, cur)) at.words = true
    if (wonders(p, cur)) at.open = true
    const sort = sortOf(p, cur)
    if (sort) at[sort] = true
    if (isWritten(cur, false)) at.written = true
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
      if (odd) return
      if (/^(slice|concat|at)$/.test(last.method) && isWritten(p, true)) last.at.written = true
      if (/ndexOf$|^includes$/.test(last.method) && p.arguments[0] && ts.isStringLiteralLike(p.arguments[0]))
        last.at.texts = true
      // Results that are items themselves flow on, so everything in them may matter. Texts have a slice() as well.
      if (last.method === 'slice') last.at.all = true
      else if (callback(p, last) && FLOWS.test(last.method)) child(last.at, '[]').all = true
      return
    }
    if (ts.isVariableDeclaration(p) && p.initializer === cur)
      return merge(at, readsOf(p.name, scope, depth + 1))
    if (ts.isForOfStatement(p) && p.expression === cur && ts.isVariableDeclarationList(p.initializer)) {
      at.listed = true
      return merge(child(at, '[]'), readsOf(p.initializer.declarations[0].name, p.statement, depth + 1))
    }
    // total(cart): what matters is what total() does with it, wherever that is.
    if (
      ts.isCallExpression(p) &&
      p.arguments.includes(cur) &&
      handedOn(p, p.arguments.indexOf(cur), at, depth)
    )
      return
    // Only asks whether it is there. So it need not be, if nobody has written down what it is.
    const asks =
      (ts.isPrefixUnaryExpression(p) && p.operator === K.ExclamationToken) ||
      (ts.isCallExpression(p) && p.arguments[0] === cur && p.expression.getText() === 'Boolean') ||
      ((ts.isIfStatement(p) || ts.isWhileStatement(p)) && p.expression === cur) ||
      (ts.isConditionalExpression(p) && p.condition === cur) ||
      (ts.isBinaryExpression(p) &&
        ((EQUALS.has(p.operatorToken.kind) && isNothing(p.left === cur ? p.right : p.left)) ||
          (p.operatorToken.kind === K.AmpersandAmpersandToken && p.left === cur)))
    if (asks) at.maybe = true
    if (asks || ts.isTypeOfExpression(p) || ts.isExpressionStatement(p)) return
    if (ts.isBinaryExpression(p) && p.left === cur && OR.has(p.operatorToken.kind)) at.maybe = true
    at.all = true
  }
  for (const n of usesOf(name, scope)) use(n)
}
// False when nobody knows what that function does.
function handedOn(call, i, at, depth) {
  if (call.arguments.slice(0, i).some(ts.isSpreadElement)) return false
  const f = calledFunction(call)
  if (!f) return false
  const p = f.parameters[i]
  if (busy.has(f)) {
    skips++
    return true
  }
  // One that takes less than it is given, and never looks at the rest.
  if (!p) return !f.parameters.at(-1)?.dotDotDotToken && !/\barguments\b/.test(f.body.getText())
  if (p.dotDotDotToken || /\barguments\b/.test(f.body.getText())) return false
  // function pad(text, width = text.length)
  if (f.parameters.some((q) => q !== p && q.initializer && namesOf(p.name).some((n) => mentions(q, n))))
    return false
  busy.add(f)
  merge(at, readsOf(p.name, f.body, depth + 1))
  busy.delete(f)
  return true
}
const mentions = (q, name) =>
  new RegExp(`(?<![\\w$.])${name.replaceAll('$', '\\$')}(?![\\w$])`).test(q.initializer.getText())
const namesOf = (b) =>
  ts.isIdentifier(b) ? [b.text] : b.elements.flatMap((e) => (ts.isBindingElement(e) ? namesOf(e.name) : []))
// total(cart), Cart.total(cart). Not when somebody has another one of that name inside of the function.
function calledFunction({ expression: by }) {
  const [name, method] = ts.isIdentifier(by)
    ? [by, null]
    : ts.isPropertyAccessExpression(by) && ts.isIdentifier(by.expression)
      ? [by.expression, by.name.text]
      : []
  if (!name || ownNames(name).has(name.text)) return null
  const f = lookUp(name.getSourceFile().fileName, name.text, method)
  return f?.body && !f.asteriskToken ? f : null
}
const own = new WeakMap()
function ownNames(n) {
  let top = null
  for (let p = n.parent; p; p = p.parent) if (ts.isFunctionLike(p)) top = p
  if (!top) return new Set()
  if (!own.has(top)) {
    const names = new Set()
    const visit = (x) => {
      if ((ts.isVariableDeclaration(x) || ts.isParameter(x)) && x.name)
        for (const y of namesOf(x.name)) names.add(y)
      else if (x !== top && (ts.isFunctionLike(x) || ts.isClassLike(x)) && x.name && ts.isIdentifier(x.name))
        names.add(x.name.text)
      ts.forEachChild(x, visit)
    }
    visit(top)
    own.set(top, names)
  }
  return own.get(top)
}
// The functions of the repo, by the file they are called in and by their names there.
let lookUp = () => null
export const readIn = (find) => (lookUp = find)

// What becomes of what a function hands back: the same kind of tree, or nothing when all of it may matter.
export const answerOf = (tree) => (!tree || tree.all ? undefined : (tree.kids.get('(=)') ?? twig()))
// Keeps only the parts that are read.
// What somebody looks at and the type does not have, such as props.className in a type that begins with "extends" and
// something from a package. Nobody can read that here, but the code says what it does with it, see guess() below.
const BORN = new Set(Object.getOwnPropertyNames(Object.prototype))
const missing = (s, tree) => {
  const all = (s.t === 'union' ? s.of : [s]).filter((x) => x.t === 'object')
  if (!all.length) return []
  return [...tree.kids].filter(
    ([k]) => !/[[(]/.test(k) && !BORN.has(k) && !all.some((x) => Object.hasOwn(x.p, k)),
  )
}
const added = (list) =>
  Object.fromEntries(
    list.map(([k, sub]) => {
      const s = guess(sub)
      return [k, s.t === 'fn' ? s : { ...s, o: 1 }]
    }),
  )
export function narrow(s, tree, more = missing(s, tree)) {
  if (s.t === 'union' && more.length)
    s = { ...s, of: s.of.map((x) => (x.t === 'object' ? { ...x, p: { ...x.p, ...added(more) } } : x)) }
  else if (s.t === 'object' && more.length) s = { ...s, p: { ...s.p, ...added(more) } }
  if (tree.all) return s
  if (s.t === 'fn') {
    const back = answerOf(tree)
    if (!back) return s
    // this.service.get()?.save(id): nobody here can read what get() hands back, but it has a save().
    const dark = (s.r.l || s.r.t === 'unknown') && (back.kids.size || back.called)
    return { ...s, r: dark ? { ...guess(back), ...(s.r.l && { l: 1 }) } : narrow(s.r, back) }
  }
  if (s.t === 'object') {
    const p = {}
    for (const [k, sub] of tree.kids) if (Object.hasOwn(s.p, k)) p[k] = narrow(s.p[k], sub)
    return { ...s, p }
  }
  if (s.t === 'union') {
    const seen = new Set()
    const of = s.of.map((x) => narrow(x, tree, [])).filter((x) => !seen.has(number(x)) && seen.add(number(x)))
    return of.length === 1 ? { ...s, ...of[0], of: of[0].of } : { ...s, of }
  }
  if (s.t === 'array') {
    if (tree.calls) return s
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
  /^(map|filter|forEach|reduce|push|pop|shift|unshift|join|some|every|find|findIndex|flatMap|flat|sort|splice)$/
const NUMBER = /^(toFixed|toPrecision)$/
const EITHER = /^(length|slice|includes|indexOf|lastIndexOf|at|concat|toString)$/
const DATE = /^(getTime|toISOString|getFullYear|getMonth|getDate|getHours|getMinutes|toLocaleDateString)$/
// Whoever asks whether it is a text, and then takes it for a list, takes both of them and more.
const FITS = {
  asText: ['string'],
  asFigure: ['number'],
  asList: ['array'],
  asThing: ['object', 'array'],
  asOther: [],
}
const guessAll = (tree) => {
  const s = guessed(tree)
  const asks = ASKS.filter((k) => tree[k])
  return asks.length > 1 || asks.some((k) => !FITS[k].includes(s.t)) ? { t: 'unknown' } : s
}
export const guess = (tree) => (tree.maybe ? { ...guessAll(tree), o: 1, z: 1 } : guessAll(tree))
function guessed(tree) {
  if (tree.called) {
    const back = tree.kids.get('()')
    const fn = { t: 'fn', r: back ? guess(back) : { t: 'unknown' } }
    // typeof x === 'function' ? x() : x
    return tree.all || tree.calls ? { t: 'union', of: [fn, { t: 'unknown' }] } : fn
  }
  const keys = [...tree.kids.keys()]
  if (!keys.length)
    return { t: tree.open || !tree.sums === !tree.words ? 'unknown' : tree.sums ? 'number' : 'string' }
  // job.at <= now, event.repeat: whoever does not call it is not talking about the at() of a list.
  const isCalled = (k) => k === '[]' || k === 'length' || tree.kids.get(k).called
  const own =
    [...tree.kids.values()].some((x) => x.odd) ||
    keys.some((k) => !isCalled(k) && [STRING, ARRAY, NUMBER, DATE, EITHER].some((re) => re.test(k)))
  for (const [re, t] of [
    [STRING, 'string'],
    [NUMBER, 'number'],
    [DATE, 'date'],
  ])
    if (!own && keys.some((k) => re.test(k))) return { t }
  const item = tree.kids.get('[]')
  const list = { t: 'array', of: item ? guess(item) : { t: 'unknown' } }
  if (!own && (tree.listed || keys.some((k) => ARRAY.test(k)))) return list
  // Texts and lists both have these, and x[i] as well. A list of letters does whatever a text does as long as nobody asks
  // for more than x[i] and x.length. For anything else there are both of them, unless the letters would need parts, are
  // added up, or end up in a text.
  if (!own && keys.every((k) => k === '[]' || EITHER.test(k))) {
    if (!/^(string|unknown)$/.test(list.of.t)) return list
    if (tree.words || tree.written) return { t: 'string' }
    if (keys.every((k) => k === '[]' || k === 'length')) return list
    return { t: 'union', of: [{ t: 'string' }, tree.texts ? { t: 'array', of: { t: 'string' } } : list] }
  }
  if (!own && item) return list
  // Nobody has promised that a part is there. If all of it goes somewhere, then there may be more in it.
  const p = {}
  for (const [k, sub] of tree.kids) {
    if (k === '[]') continue
    const s = guess(sub)
    p[k] = s.t === 'fn' ? s : { ...s, o: 1 }
  }
  if (tree.all || tree.calls) p.more = { t: 'unknown', o: 1 }
  return { t: 'object', p }
}
// A field that may be anything, of an object whose other parts are known: whatever the code does with it.
export function fill(s, tree) {
  if (s.t !== 'object') return s
  const p = {}
  for (const [k, x] of Object.entries(s.p)) {
    const sub = tree.kids.get(k)
    const wild = sub && x.t === 'unknown' && (sub.kids.size || sub.called || sub.sums !== sub.words)
    p[k] = wild ? { ...guess(sub), ...(x.o && { o: 1 }) } : sub ? fill(x, sub) : x
  }
  return { ...s, p }
}
