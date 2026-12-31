// Rewrites a file before anything in it runs, by editing the text and never by printing it anew:
//   1. top-level statements that nobody needs are left out (lib/needs.mjs),
//   2. everything that happens while the file loads gets a safety net,
//   3. every loop counts its rounds, so that an endless one is noticed after the same number of them everywhere,
//   4. there is a mark wherever the code can take another turn, so that we know afterwards what never ran.
import ts from 'typescript'

const K = ts.SyntaxKind
const LAZY = new Map([
  [K.AmpersandAmpersandToken, 'and'],
  [K.AmpersandAmpersandEqualsToken, 'and'],
  [K.BarBarToken, 'or'],
  [K.BarBarEqualsToken, 'or'],
  [K.QuestionQuestionToken, 'missing'],
  [K.QuestionQuestionEqualsToken, 'missing'],
])
// Yes-or-no questions the code asks: a === b, /x/.test(s), list.includes(x). What typeof says and whether something is
// there at all is left to the types.
const COMPARES = new Set([
  K.EqualsEqualsEqualsToken,
  K.ExclamationEqualsEqualsToken,
  K.EqualsEqualsToken,
  K.ExclamationEqualsToken,
  K.LessThanToken,
  K.GreaterThanToken,
  K.LessThanEqualsToken,
  K.GreaterThanEqualsToken,
  K.InKeyword,
  K.InstanceOfKeyword,
])
const EQUALS = new Set([K.EqualsEqualsEqualsToken, K.EqualsEqualsToken])
const DIFFERS = new Set([K.ExclamationEqualsEqualsToken, K.ExclamationEqualsToken])
const nothing = (n) =>
  ts.isTypeOfExpression(n) ||
  [K.NullKeyword, K.TrueKeyword, K.FalseKeyword].includes(n.kind) ||
  (ts.isIdentifier(n) && n.text === 'undefined')
const ASKS = /^(test|includes|startsWith|endsWith|has|hasOwn|every|some|is[A-Z]\w*)$/
function isCheck(n) {
  if (ts.isBinaryExpression(n))
    return COMPARES.has(n.operatorToken.kind) && !nothing(n.left) && !nothing(n.right)
  if (!ts.isCallExpression(n)) return false
  const f = n.expression
  const name = ts.isIdentifier(f) ? f.text : ts.isPropertyAccessExpression(f) ? f.name.text : ''
  return ASKS.test(name)
}
// The answers of a check that need no luck: 1 for no, 2 for yes, 3 for both. x === 'a' says no to nearly everything,
// so if it never does, then the types or the lines before it leave x no choice. And nothing is asked more often than ''
// and [], so x.length > 0 can be expected to say both.
function easy(n) {
  if (!ts.isBinaryExpression(n)) return 0
  const op = n.operatorToken.kind
  const sides = [n.left, n.right]
  if (op === K.InKeyword || op === K.InstanceOfKeyword) return 1
  if (
    sides.some((x) => ts.isNumericLiteral(x) && x.text === '0') &&
    sides.some((x) => ts.isPropertyAccessExpression(x) && /^(length|size)$/.test(x.name.text))
  )
    return 3
  if (!sides.some(written)) return 0
  return EQUALS.has(op) ? 1 : DIFFERS.has(op) ? 2 : 0
}
const written = (x) =>
  ts.isStringLiteralLike(x) ||
  ts.isNumericLiteral(x) ||
  (ts.isPropertyAccessExpression(x) && ts.isIdentifier(x.expression) && /^[A-Z]/.test(x.expression.text))
// a && b.trim() ? x : y. Nothing else would show that b.trim() was never empty.
function decides(n) {
  if (!ts.isCallExpression(n)) return false
  let p = n.parent
  const up = () => {
    while (
      ts.isParenthesizedExpression(p) ||
      (ts.isPrefixUnaryExpression(p) && p.operator === K.ExclamationToken)
    ) {
      n = p
      p = p.parent
    }
  }
  up()
  if (!ts.isBinaryExpression(p) || !LAZY.has(p.operatorToken.kind)) return false
  if (p.left === n && p.operatorToken.kind === K.AmpersandAmpersandToken) return true
  while (ts.isBinaryExpression(p) && LAZY.has(p.operatorToken.kind)) {
    n = p
    p = p.parent
    up()
  }
  return (ts.isConditionalExpression(p) && p.condition === n) || ts.isIfStatement(p)
}
// Tables that something is looked up in: what is imported, and objects written down in this file.
function tablesOf(src) {
  const names = new Set()
  const plain = (x) => {
    while (ts.isAsExpression(x) || ts.isSatisfiesExpression(x) || ts.isParenthesizedExpression(x))
      x = x.expression
    return x
  }
  const walk = (n) => {
    if (ts.isImportSpecifier(n) || ts.isImportClause(n)) n.name && names.add(n.name.text)
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer)
      if (ts.isObjectLiteralExpression(plain(n.initializer))) names.add(n.name.text)
    ts.forEachChild(n, walk)
  }
  walk(src)
  // TABLE[word], where something could come out. Not TABLE[word] = 1, not TABLE[word](), and not in the middle of a?.b.
  return (n) => {
    if (!ts.isElementAccessExpression(n)) return false
    const by = n.argumentExpression
    if (ts.isStringLiteralLike(by) || ts.isNumericLiteral(by)) return false
    const from = plain(n.expression)
    if (!ts.isObjectLiteralExpression(from) && !(ts.isIdentifier(from) && names.has(from.text))) return false
    const p = n.parent
    if (ts.isOptionalChain(n) && ts.isOptionalChain(p) && p.expression === n) return false
    return !((ts.isCallExpression(p) && p.expression === n) || ts.isTaggedTemplateExpression(p)) && isRead(n)
  }
}
// ---- Tables that stand still. CODES.has(code) says yes as soon as one of twelve codes has come up, and the other
// eleven may be different ones next door. So every single entry has to come up (tables in engine/child.mjs).
const bare = (x) => {
  while (
    ts.isParenthesizedExpression(x) ||
    ts.isNonNullExpression(x) ||
    ts.isAsExpression(x) ||
    ts.isSatisfiesExpression(x)
  )
    x = x.expression
  return x
}
const isPlain = (x) =>
  ts.isStringLiteralLike(x) ||
  ts.isNumericLiteral(x) ||
  (ts.isPrefixUnaryExpression(x) && ts.isNumericLiteral(x.operand))
// The names a function brings along itself, and where they come from.
const brought = new WeakMap()
function bringsAlong(f) {
  if (brought.has(f)) return brought.get(f)
  const names = new Map()
  const add = (name, from) => {
    if (ts.isIdentifier(name)) names.set(name.text, from)
    else for (const e of name.elements) if (ts.isBindingElement(e)) add(e.name, null)
  }
  const walk = (n) => {
    if (ts.isVariableDeclaration(n) || ts.isParameter(n)) add(n.name, n)
    else if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n)) && n.name) names.set(n.name.text, null)
    if (n === f || !ts.isFunctionLike(n)) ts.forEachChild(n, walk)
  }
  walk(f)
  brought.set(f, names)
  return names
}
const outerNames = new WeakMap()
function outside(src) {
  if (outerNames.has(src)) return outerNames.get(src)
  const names = new Set()
  const add = (name) => {
    if (ts.isIdentifier(name)) names.add(name.text)
    else for (const e of name.elements) if (ts.isBindingElement(e)) add(e.name)
  }
  for (const n of src.statements) {
    if (ts.isVariableStatement(n)) for (const d of n.declarationList.declarations) add(d.name)
    else if (ts.isEnumDeclaration(n)) names.add(n.name.text)
    else if (ts.isImportDeclaration(n) && n.importClause) {
      const { name, namedBindings } = n.importClause
      if (name) names.add(name.text)
      if (namedBindings && ts.isNamespaceImport(namedBindings)) names.add(namedBindings.name.text)
      else if (namedBindings) for (const e of namedBindings.elements) names.add(e.name.text)
    }
  }
  outerNames.set(src, names)
  return names
}
// Whether a table is the same at every call: one from outside of the function, or one that is written down in it.
function standsStill(x, depth = 0) {
  x = bare(x)
  if (depth > 6) return false
  const inner = (y) => standsStill(y, depth + 1)
  if (ts.isIdentifier(x)) {
    for (let f = x.parent; f; f = f.parent)
      if (ts.isFunctionLike(f)) {
        const from = bringsAlong(f).get(x.text)
        if (from === undefined) continue
        return Boolean(
          from &&
          ts.isVariableDeclaration(from) &&
          from.initializer &&
          from.parent.flags & ts.NodeFlags.Const &&
          inner(from.initializer),
        )
      }
    return outside(x.getSourceFile()).has(x.text)
  }
  if (ts.isPropertyAccessExpression(x)) return ts.isIdentifier(bare(x.expression)) && inner(x.expression)
  if (ts.isArrayLiteralExpression(x))
    return x.elements.every((e) => {
      if (ts.isSpreadElement(e)) return inner(e.expression)
      const y = bare(e)
      // [['a', 1], ['b', 2]], as in new Map([…]), and Kind.Image
      return isPlain(y) || ((ts.isArrayLiteralExpression(y) || ts.isPropertyAccessExpression(y)) && inner(y))
    })
  if (ts.isObjectLiteralExpression(x))
    return x.properties.every((p) =>
      ts.isSpreadAssignment(p) ? inner(p.expression) : p.name && !ts.isComputedPropertyName(p.name),
    )
  const [first, second] = x.arguments ?? []
  if (!first || second) return false
  const by = x.expression.getText()
  return (
    (ts.isNewExpression(x) ? /^(Map|Set)$/ : /^Object\.(freeze|keys|values|entries|fromEntries)$/).test(by) &&
    inner(first)
  )
}
// (x) => x.id === id, where id comes from the function around it. (x) => !x.hidden finds the same ones every time.
function depends(f) {
  const own = bringsAlong(f)
  const around = []
  for (let p = f.parent; p; p = p.parent) if (ts.isFunctionLike(p)) around.push(bringsAlong(p))
  const walk = (n) => {
    if (ts.isTypeNode(n)) return false
    if (
      ts.isIdentifier(n) &&
      !own.has(n.text) &&
      !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n)
    )
      return around.some((names) => names.has(n.text))
    return Boolean(ts.forEachChild(n, walk))
  }
  return walk(f.body)
}
// { table, key, how } for everything that looks something up in such a table. how: 1 by the name or the number of an
// entry, as in TABLE[word], 0 by the entry itself, as in LIST.includes(word), 2 for word in TABLE, where the word comes
// first, 3 for LIST.find((x) => x.id === word), and 4 for LIST.every(…), where a no is what counts.
function lookup(n) {
  const found = (table, key, how) =>
    table && key && !ts.isSpreadElement(key) && !isPlain(bare(key)) && standsStill(table)
      ? { table, key, how }
      : null
  if (ts.isElementAccessExpression(n)) return isRead(n) ? found(n.expression, n.argumentExpression, 1) : null
  if (ts.isBinaryExpression(n)) return n.operatorToken.kind === K.InKeyword ? found(n.right, n.left, 2) : null
  if (!ts.isCallExpression(n) || !ts.isPropertyAccessExpression(n.expression)) return null
  const { expression: on, name } = n.expression
  const [first, second, third] = n.arguments
  const by = n.expression.getText()
  if (!third && /^(Object\.hasOwn|Reflect\.has|(Object\.prototype|\{\})\.hasOwnProperty\.call)$/.test(by))
    return found(first, second, 1)
  if (second) return null
  if (name.text === 'hasOwnProperty') return found(on, first, 1)
  if (first && (ts.isArrowFunction(first) || ts.isFunctionExpression(first)))
    return /^(find|findIndex|findLast|findLastIndex|some|filter|every)$/.test(name.text) && depends(first)
      ? found(on, first, name.text === 'every' ? 4 : 3)
      : null
  return /^(has|get|includes|indexOf|lastIndexOf)$/.test(name.text) ? found(on, first, 0) : null
}
// Not TABLE[word] = 1, delete TABLE[word], TABLE[word]++, for (TABLE[word] of list) or [TABLE[word]] = list.
function isRead(n) {
  let p = n.parent
  // (TABLE[word] as unknown) = 1
  while (
    ts.isParenthesizedExpression(p) ||
    ts.isNonNullExpression(p) ||
    ts.isAsExpression(p) ||
    ts.isSatisfiesExpression(p)
  ) {
    n = p
    p = p.parent
  }
  return !(
    (ts.isBinaryExpression(p) &&
      p.left === n &&
      p.operatorToken.kind >= K.FirstAssignment &&
      p.operatorToken.kind <= K.LastAssignment) ||
    ts.isDeleteExpression(p) ||
    ts.isPostfixUnaryExpression(p) ||
    (ts.isPrefixUnaryExpression(p) && [K.PlusPlusToken, K.MinusMinusToken].includes(p.operator)) ||
    ((ts.isForOfStatement(p) || ts.isForInStatement(p)) && p.initializer === n) ||
    (ts.isArrayLiteralExpression(p) && ts.isBinaryExpression(p.parent) && p.parent.left === p)
  )
}
// a > b in a function that puts two things in order. They are never equal, when what is sorted never repeats.
function orders(n) {
  let f = n.parent
  while (f && !ts.isFunctionLike(f)) f = f.parent
  const names = f?.parameters.map((p) => p.name.getText()) ?? []
  return (
    names.length === 2 &&
    ts.isBinaryExpression(n) &&
    /^[<>]$/.test(n.operatorToken.getText()) &&
    names.includes(n.left.getText()) &&
    names.includes(n.right.getText())
  )
}
// What is around it, without brackets and without the ! in front.
function around(n) {
  let p = n.parent
  while (
    ts.isParenthesizedExpression(p) ||
    (ts.isPrefixUnaryExpression(p) && p.operator === K.ExclamationToken)
  )
    p = p.parent
  return p
}
// Its answer goes somewhere. How long a loop goes on is not worth a mark: it says both, sooner or later.
function matters(n) {
  const p = around(n)
  return !(orders(n) || ts.isExpressionStatement(p) || ts.isIterationStatement(p, false))
}
// isOpen(x) || ranOut(x.cause): what a function of theirs says is an answer as well, if it is a yes or a no.
const isSaid = (n) => {
  if (n.expression?.kind === K.ImportKeyword) return false
  const p = ts.isCallExpression(n) && around(n)
  return Boolean(p) && ts.isBinaryExpression(p) && LAZY.has(p.operatorToken.kind)
}
const nameOf = (n) => {
  if (n.name && ts.isIdentifier(n.name)) return n.name.text
  const p = n.parent
  if (p && ts.isVariableDeclaration(p) && ts.isIdentifier(p.name)) return p.name.text
  return ''
}

// Gives { text, spots }. id is the number of the file. Spot number k is written as __repollyHit(id, k), and
// spots[k] is [kind, the spot of the function it is in, start, end, name of a function]. Start and end are
// places in the original text. stays: which statements stay, and the import and export lines that go with them.
// asked: some of the functions in this file are going to be asked, so it has to hand them out.
export function prepare(src, id, stays, asked) {
  const { text } = src
  const looksUp = tablesOf(src)
  // Where several changes meet, the ends come before the beginnings, and the innermost end first.
  const edits = []
  const begin = (pos, add) => edits.push({ pos, add, order: edits.length })
  const end = (pos, add) => edits.push({ pos, add, order: -edits.length, ends: 1 })
  const drop = (pos, next, add = '') => edits.push({ pos, add, next, order: edits.length })
  const start = (n) => n.getStart(src)

  // ---- 1.
  const statements = src.statements.filter((_, i) => !stays || stays.statements.has(i))
  if (stays)
    for (const [i, n] of src.statements.entries()) if (!stays.statements.has(i)) drop(n.pos, n.end, ';')

  // ---- 2. Some files blow up while loading, say because DATABASE_URL is not set. With a net around every
  // statement the functions next to it can still be asked.
  const harmless = (n) =>
    ts.isArrowFunction(n) ||
    ts.isFunctionExpression(n) ||
    ts.isClassExpression(n) ||
    ts.isStringLiteralLike(n) ||
    ts.isNumericLiteral(n) ||
    ts.isRegularExpressionLiteral(n) ||
    [K.TrueKeyword, K.FalseKeyword, K.NullKeyword].includes(n.kind)
  // await null hopes for nothing. It only lets the others go first.
  const isTurn = (x) => harmless(bare(x)) || bare(x).getText(src) === 'undefined'
  const waits = (n) =>
    ts.isAwaitExpression(n) ||
    (ts.isForOfStatement(n) && Boolean(n.awaitModifier)) ||
    (!ts.isFunctionLike(n) && Boolean(ts.forEachChild(n, waits)))
  // A value nobody uses may be left out of the bundle (PURE). A statement may not: it can change things.
  // apart: it is taken apart right away, as in const { a, b } = x. Then nothing at all would bring down the whole file.
  const guard = (n, pure, apart = false) => {
    const net = apart ? '__repollySome' : '__repollyTry'
    begin(
      start(n),
      waits(n) ? `await ${net}Later(async () => (` : `${pure ? '/* @__PURE__ */ ' : ''}${net}(() => (`,
    )
    end(n.end, '\n))')
  }
  const acts = (n) =>
    ts.isIfStatement(n) ||
    ts.isIterationStatement(n, false) ||
    ts.isThrowStatement(n) ||
    ts.isTryStatement(n) ||
    ts.isSwitchStatement(n) ||
    ts.isBlock(n) ||
    ts.isLabeledStatement(n)
  const protect = (statements) => {
    for (const n of statements) {
      if (n.modifiers?.some((m) => m.kind === K.DeclareKeyword)) continue
      if (ts.isVariableStatement(n)) {
        for (const d of n.declarationList.declarations)
          if (d.initializer && !harmless(d.initializer)) guard(d.initializer, true, !ts.isIdentifier(d.name))
      } else if (ts.isExpressionStatement(n) && !ts.isStringLiteral(n.expression)) {
        const x = n.expression
        guard(x, false)
        // module.exports = { … } that fails has to leave something behind that says so. Otherwise everybody who
        // needs it goes on with an empty one.
        if (ts.isBinaryExpression(x) && x.operatorToken.kind === K.EqualsToken && !harmless(x.right))
          guard(x.right, false)
      } else if (ts.isExportAssignment(n) && (asked || !n.isExportEquals)) {
        // export = x leaves no room for handing out anything else.
        if (n.isExportEquals) drop(start(n), start(n.expression), 'export default ')
        if (!harmless(n.expression)) guard(n.expression, true)
      } else if (acts(n)) {
        begin(start(n), waits(n) ? 'await __repollyTryLater(async () => {' : '__repollyTry(() => {')
        end(n.end, '\n});')
      } else if (ts.isModuleDeclaration(n)) {
        // namespace Keys { export const open = register('open') } runs while the file loads, like everything around it.
        let inside = n.body
        while (inside && ts.isModuleDeclaration(inside)) inside = inside.body
        if (inside && ts.isModuleBlock(inside)) protect(inside.statements)
      }
    }
  }
  protect(statements)
  // Classes do a lot while a file loads. Decorators want packages we do not have, so they go. A base class that
  // is missing gets a stand-in, and static values get the same net as other top-level ones.
  const tame = (n) => {
    for (const x of [n, ...n.members, ...n.members.flatMap((m) => m.parameters ?? [])])
      for (const d of x.modifiers ?? []) if (ts.isDecorator(d)) drop(start(d), d.end)
    const base = n.heritageClauses?.find((h) => h.token === K.ExtendsKeyword)?.types[0]
    if (base && !waits(base)) {
      begin(start(base.expression), '__repollyBase(() => (')
      end(base.expression.end, '))')
      drop(base.expression.end, base.end) // <Props>
    }
    for (const m of n.members)
      if (
        ts.isPropertyDeclaration(m) &&
        m.initializer &&
        m.modifiers?.some((x) => x.kind === K.StaticKeyword) &&
        !harmless(m.initializer)
      )
        guard(m.initializer, false)
  }

  // ---- 3 and 4.
  const spots = []
  const hit = (kind, home, from, to, name) => {
    spots.push(name ? [kind, home, from, to, name] : [kind, home, from, to])
    return `__repollyHit(${id}, ${spots.length - 1})`
  }
  // One statement, with or without braces around it. first: what to do before it.
  const enter = (n, first) => {
    if (ts.isBlock(n)) begin(start(n) + 1, ` ${first};`)
    else {
      begin(start(n), `{ ${first}; `)
      end(n.end, ' }')
    }
  }
  // log.debug('x', this.name) at the very end: if that threw every time, then nobody has seen what it does.
  const finishes = (x, home) => {
    if (!x || !ts.isExpressionStatement(x) || !canFail(x.expression)) return
    const done = hit('back', home, start(x), x.end)
    begin(start(x), 'try { ')
    end(x.end, `; ${done} } catch (e) { __repollyLeft(${id}, ${spots.length - 1}, e); throw e }`)
  }
  const expression = (n, first) => {
    begin(start(n), `(${first}, `)
    end(n.end, ')')
  }
  // It may throw, or leave in the middle. Then nothing after it runs.
  const leaves = (n) =>
    ts.isCallExpression(n) ||
    ts.isAwaitExpression(n) ||
    ts.isNewExpression(n) ||
    ts.isReturnStatement(n) ||
    ts.isThrowStatement(n) ||
    ts.isBreakOrContinueStatement(n) ||
    (!ts.isFunctionLike(n) && Boolean(ts.forEachChild(n, leaves)))
  const canFail = (n) =>
    ts.isCallExpression(n) ||
    ts.isNewExpression(n) ||
    ts.isAwaitExpression(n) ||
    ((ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)) && !n.questionDotToken) ||
    (!ts.isFunctionLike(n) && !ts.isTypeNode(n) && Boolean(ts.forEachChild(n, canFail)))
  // (a, b) => a.at.getTime() - b.at.getTime() ran, but if it threw every time, then nobody has seen what it does.
  const comesBack = (x, home) => {
    if (!canFail(x)) return
    hit('back', home, start(x), x.end)
    begin(start(x), `__repollyBack(${id}, ${spots.length - 1}, (`)
    end(x.end, '))')
  }
  // home: the spot of the function we are in, or -1.
  const walk = (n, home) => {
    if (ts.isTypeNode(n) || ts.isDecorator(n)) return
    if (ts.isClassLike(n)) tame(n)
    // import(…) gives a promise, and who waits for one cannot be asked.
    if (ts.isCallExpression(n) && n.expression.kind === K.ImportKeyword) {
      begin(start(n.expression), '__repollyImport')
      drop(start(n.expression), n.expression.end)
    }
    // Nobody can read a pattern in the code that is put together while it runs.
    if (
      (ts.isNewExpression(n) || ts.isCallExpression(n)) &&
      ts.isIdentifier(n.expression) &&
      n.expression.text === 'RegExp'
    ) {
      begin(start(n), '__repollyPattern(')
      end(n.end, ')')
    }
    if (ts.isFunctionLike(n) && n.body) {
      const here = spots.length
      const first = hit('function', home, start(n), n.end, nameOf(n))
      if (ts.isBlock(n.body)) begin(start(n.body) + 1, ` ${first};`)
      else {
        expression(n.body, first)
        comesBack(n.body, here)
      }
      ts.forEachChild(n, (x) => walk(x, here))
      return
    }
    if (ts.isIterationStatement(n, false)) {
      const first = home < 0 ? '' : '; ' + hit('loop', home, start(n.statement), n.statement.end)
      enter(n.statement, '__repollyTick()' + first)
    }
    if (home >= 0) {
      const spot = (kind, x) => hit(kind, home, start(x), x.end)
      if (ts.isReturnStatement(n) && n.expression) comesBack(n.expression, home)
      if (ts.isIfStatement(n)) {
        enter(n.thenStatement, spot('then', n.thenStatement))
        if (n.elseStatement && !ts.isIfStatement(n.elseStatement))
          enter(n.elseStatement, spot('else', n.elseStatement))
      } else if (ts.isConditionalExpression(n)) {
        expression(n.whenTrue, spot('then', n.whenTrue))
        expression(n.whenFalse, spot('else', n.whenFalse))
      } else if (ts.isBinaryExpression(n) && LAZY.has(n.operatorToken.kind))
        expression(n.right, spot(LAZY.get(n.operatorToken.kind), n.right))
      else if (ts.isCaseOrDefaultClause(n) && n.statements.length)
        begin(start(n.statements[0]), hit('case', home, start(n.statements[0]), n.end) + '; ')
      else if (ts.isCatchClause(n)) enter(n.block, spot('catch', n.block))
      if (ts.isAwaitExpression(n) ? !isTurn(n.expression) : ts.isForOfStatement(n) && n.awaitModifier) {
        begin(start(n.expression), '__repollyWait(')
        end(n.expression.end, ')')
      }
      if ((isCheck(n) && matters(n)) || decides(n)) {
        const k = spots.length
        hit('yes', home, start(n), n.end)
        hit('no', home, start(n), n.end)
        begin(start(n), `__repollySaw(${id}, ${k}, `)
        end(n.end, easy(n) ? `, ${easy(n)})` : ')')
      } else if (isSaid(n)) {
        const k = spots.length
        hit('yes', home, start(n), n.end)
        hit('no', home, start(n), n.end)
        begin(start(n), `__repollySaid(${id}, ${k}, `)
        end(n.end, ')')
      }
      if (looksUp(n)) {
        const k = spots.length
        hit('found', home, start(n), n.end)
        hit('looked', home, start(n), n.end)
        begin(start(n), `__repollyGot(${id}, ${k}, `)
        end(n.end, ')')
      }
      // store.get(id)?.save(): when nobody was ever there, then save() was never called, and nobody has seen what it does.
      if (
        n.questionDotToken &&
        (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n) || ts.isCallExpression(n))
      ) {
        let whole = n
        while (
          ts.isPropertyAccessExpression(whole.parent) ||
          ts.isElementAccessExpression(whole.parent) ||
          ts.isCallExpression(whole.parent) ||
          ts.isNonNullExpression(whole.parent)
        ) {
          if (whole.parent.expression !== whole) break
          whole = whole.parent
        }
        const there = hit('there', home, n.questionDotToken.getStart(src), whole.end)
        if (ts.isElementAccessExpression(n)) expression(n.argumentExpression, there)
        // Whoever puts something around x.f in x.f?.(1) takes the x away from it. So this goes in between the brackets.
        else if (ts.isCallExpression(n)) begin(n.arguments.pos, `...(${there}, []), `)
        else if (!/^(import\.meta|process|globalThis|window|global)\b/.test(n.expression.getText(src))) {
          begin(start(n.expression), `__repollyThere(${id}, ${spots.length - 1}, `)
          end(n.expression.end, ')')
        } else spots.pop()
      }
      const at = lookup(n)
      if (at) {
        const k = spots.length
        hit('entries', home, start(n), n.end)
        hit('looked', home, start(n), n.end)
        for (const [name, x] of [
          ['Table', at.table],
          ['Key', at.key],
        ]) {
          begin(start(x), `__repolly${name}(${id}, ${k}, ${at.how}, `)
          end(x.end, `, "repolly:${id}:${k}")`)
        }
      }
      if (ts.isBlock(n) || ts.isCaseOrDefaultClause(n)) {
        let risky = false
        for (const x of n.statements) {
          if (risky && !ts.isFunctionDeclaration(x)) {
            begin(start(x), hit('after', home, start(x), n.statements.at(-1).end) + '; ')
            risky = false
          }
          risky ||= leaves(x)
        }
        finishes(n.statements.at(-1), home)
      } else if (ts.isIfStatement(n)) for (const x of [n.thenStatement, n.elseStatement]) finishes(x, home)
      else if (ts.isIterationStatement(n, false)) finishes(n.statement, home)
    }
    ts.forEachChild(n, (x) => walk(x, home))
  }
  for (const n of statements) walk(n, -1)

  edits.sort((a, b) => a.pos - b.pos || (b.ends ?? 0) - (a.ends ?? 0) || a.order - b.order)
  let out = ''
  let from = 0
  for (const { pos, add, next = pos } of edits) {
    if (pos < from) continue // inside something that was taken out
    out += text.slice(from, pos) + add
    from = next
  }
  out += text.slice(from)
  if (stays) out += '\n;' + [...stays.imports, ...stays.exports].map((line) => line + ';\n').join('')
  return { text: out, spots }
}

// What never ran in the functions that did run, and checks that always gave the same answer: [kind, home, start, end],
// only the outermost.
//   spots: from prepare(). ran: the numbers of the spots that were reached.
export function gaps(spots, ran) {
  const reached = new Set(ran)
  const out = []
  const missed = [...spots.entries()]
    .filter(([k, [kind, home]]) => {
      if (reached.has(k) || !reached.has(home)) return false
      // A check that was never made is part of something else that never ran.
      if (kind === 'looked') return false
      return kind === 'yes' || kind === 'found' || kind === 'entries'
        ? reached.has(k + 1)
        : kind === 'no'
          ? reached.has(k - 1)
          : true
    })
    .map(([, s]) => s)
    .sort((a, b) => a[2] - b[2] || b[3] - a[3])
  for (const s of missed) if (!out.length || s[2] >= out.at(-1)[3]) out.push(s)
  return out
}
