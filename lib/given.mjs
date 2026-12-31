// What a class has decided by itself. When a method is asked, the object it belongs to is made up, but this is not:
//   private readonly ttl = 5 * 60 * 1000
// is as much a part of isExpired() as a number that is written in it. So plain values become constants of the method. And
// a field with something else in it that no one but the class can have put there, say new UserStore() or a function, gives
// the method a mark: it only meets others that have the same there.
import { dirname, join } from 'node:path'
import ts from 'typescript'

const K = ts.SyntaxKind
export const plain = (x) => {
  while (
    x &&
    (ts.isParenthesizedExpression(x) ||
      ts.isAsExpression(x) ||
      ts.isSatisfiesExpression(x) ||
      ts.isNonNullExpression(x))
  )
    x = x.expression
  return x
}
const has = (n, kind) => Boolean(n.modifiers?.some((m) => m.kind === kind))
const isFunction = (x) => Boolean(x) && (ts.isArrowFunction(x) || ts.isFunctionExpression(x))
export const oneLine = (text) => text.replace(/\s+/g, ' ')

// ---------------------------------------------------------------- the names at the top of a file
const known = new WeakMap()
function namesOf(src) {
  if (known.has(src)) return known.get(src)
  const names = new Map() // name -> { kind, node, from }
  for (const s of src.statements) {
    if (ts.isVariableStatement(s)) {
      const kind = s.declarationList.flags & ts.NodeFlags.Const ? 'const' : 'let'
      for (const d of s.declarationList.declarations)
        if (ts.isIdentifier(d.name)) names.set(d.name.text, { kind, node: d })
    } else if (ts.isFunctionDeclaration(s) && s.name) names.set(s.name.text, { kind: 'function', node: s })
    else if (ts.isEnumDeclaration(s)) names.set(s.name.text, { kind: 'enum', node: s })
    else if (ts.isClassDeclaration(s) && s.name) names.set(s.name.text, { kind: 'class', node: s })
    else if (ts.isImportDeclaration(s) && ts.isStringLiteral(s.moduleSpecifier)) {
      const from = s.moduleSpecifier.text
      const c = s.importClause
      const add = (id, name) => names.set(id.text, { kind: 'import', from: `${from}#${name}` })
      if (c?.name) add(c.name, 'default')
      if (c?.namedBindings && ts.isNamespaceImport(c.namedBindings)) add(c.namedBindings.name, '*')
      else for (const e of c?.namedBindings?.elements ?? []) add(e.name, (e.propertyName ?? e.name).text)
    }
  }
  known.set(src, names)
  return names
}
// Where a name comes from. Two files can both have a Store, and mean two different ones.
export function origin(src, name) {
  const it = namesOf(src).get(name)
  if (!it) return name
  if (it.kind !== 'import') return `${src.fileName}#${name}`
  return it.from.startsWith('.') ? join(dirname(src.fileName), it.from) : it.from
}

// ---------------------------------------------------------------- plain values
const MAKES =
  /^(Map|Set|RegExp|Date|URL|URLSearchParams|TextEncoder|TextDecoder|(Big)?(Ui|I)nt\d+(Clamped)?Array|Float\d+Array)$/
const SAYS =
  /^(Symbol(\.for)?|String(\.raw|\.fromCharCode)?|Number|Boolean|BigInt|parseInt|parseFloat|RegExp|Math\.\w+|Object\.(freeze|fromEntries|entries|keys|values)|Array\.(from|of))$/
const PASSES_ON =
  /^(split|join|concat|slice|map|filter|toLowerCase|toUpperCase|trim|repeat|padStart|padEnd|flat|replace|replaceAll)$/
const CONSTANT = /^[A-Z][A-Z\d_]*$/ // MAX_ROWS
const TYPE = /^[A-Z]\w*$/ // Kind.Agent

// Only made of what is written there, and the same every time.
function isPlain(x, src, seen = new Set()) {
  x = plain(x)
  if (!x) return false
  const all = (list) =>
    (list ?? []).every((y) => isPlain(ts.isSpreadElement(y) ? y.expression : y, src, seen))
  switch (x.kind) {
    case K.StringLiteral:
    case K.NoSubstitutionTemplateLiteral:
    case K.NumericLiteral:
    case K.BigIntLiteral:
    case K.TrueKeyword:
    case K.FalseKeyword:
    case K.NullKeyword:
    case K.RegularExpressionLiteral:
    case K.OmittedExpression:
      return true
  }
  if (ts.isTemplateExpression(x)) return x.templateSpans.every((s) => isPlain(s.expression, src, seen))
  if (ts.isPrefixUnaryExpression(x))
    return !/^(\+\+|--)$/.test(ts.tokenToString(x.operator)) && isPlain(x.operand, src, seen)
  if (ts.isBinaryExpression(x))
    return (
      (x.operatorToken.kind < K.FirstAssignment || x.operatorToken.kind > K.LastAssignment) &&
      isPlain(x.left, src, seen) &&
      isPlain(x.right, src, seen)
    )
  if (ts.isConditionalExpression(x)) return all([x.condition, x.whenTrue, x.whenFalse])
  if (ts.isArrayLiteralExpression(x)) return all(x.elements)
  if (ts.isObjectLiteralExpression(x))
    return x.properties.every((p) =>
      ts.isPropertyAssignment(p)
        ? (!ts.isComputedPropertyName(p.name) || isPlain(p.name.expression, src, seen)) &&
          isPlain(p.initializer, src, seen)
        : ts.isShorthandPropertyAssignment(p)
          ? isPlain(p.name, src, seen)
          : ts.isSpreadAssignment(p) && isPlain(p.expression, src, seen),
    )
  if (ts.isNewExpression(x))
    return ts.isIdentifier(x.expression) && MAKES.test(x.expression.text) && all(x.arguments)
      ? x.expression.text !== 'Date' || x.arguments?.length > 0
      : false
  if (ts.isCallExpression(x)) {
    const args = x.arguments.filter((y) => !isFunction(plain(y)))
    if (SAYS.test(x.expression.getText(src))) return !/random/.test(x.expression.getText(src)) && all(args)
    const f = x.expression
    return (
      ts.isPropertyAccessExpression(f) &&
      PASSES_ON.test(f.name.text) &&
      isPlain(f.expression, src, seen) &&
      all(args)
    )
  }
  if (ts.isElementAccessExpression(x)) return all([x.expression, x.argumentExpression])
  if (ts.isPropertyAccessExpression(x)) {
    const base = plain(x.expression)
    if (ts.isIdentifier(base)) {
      const it = namesOf(src).get(base.text)
      // Kind.Agent, Buffer.MAX, Number.MAX_SAFE_INTEGER
      if (it?.kind === 'enum' || it?.kind === 'class') return true
      if (!it && /^(Number|Math|Infinity)$/.test(base.text)) return true
      if (it?.kind === 'import' && TYPE.test(base.text) && /^[A-Z]/.test(x.name.text)) return true
    }
    return isPlain(base, src, seen)
  }
  if (!ts.isIdentifier(x)) return false
  if (/^(undefined|NaN|Infinity)$/.test(x.text)) return true
  const it = namesOf(src).get(x.text)
  if (!it) return false
  if (it.kind === 'enum' || it.kind === 'function') return true
  // The code around here writes the constants of others in capitals. Of everything else we cannot tell from this file.
  if (it.kind === 'import') return CONSTANT.test(x.text)
  if (it.kind !== 'const' || seen.has(x.text)) return false
  const value = plain(it.node.initializer)
  return isFunction(value) || isPlain(value, src, new Set([...seen, x.text]))
}
// [], {}, new Map(): nobody writes that down as a constant. Something will be put in there.
const isEmpty = (x) => {
  x = plain(x)
  return (
    (ts.isArrayLiteralExpression(x) && !x.elements.length) ||
    (ts.isObjectLiteralExpression(x) && !x.properties.length) ||
    (ts.isNewExpression(x) && !x.arguments?.length) ||
    x.kind === K.NullKeyword ||
    (ts.isIdentifier(x) && x.text === 'undefined')
  )
}

// ---------------------------------------------------------------- who writes to a field
const CHANGES =
  /^(push|pop|shift|unshift|splice|sort|reverse|fill|copyWithin|set|add|delete|clear|append|assign)$/
const boundIn = (name) =>
  ts.isIdentifier(name)
    ? [name.text]
    : name.elements.flatMap((e) => (ts.isBindingElement(e) ? boundIn(e.name) : []))
// What they hand back is a new one, and whatever is put into that is not in the field.
const COPIES =
  /^(slice|map|filter|concat|flat|flatMap|toSorted|toReversed|toSpliced|with|split|join|trim|replace|replaceAll|repeat)$/
// How often a name is written to, and whether something is put into what it holds. A name counts wherever it stands behind
// a dot, so that clone.size = 3 counts as well.
export function changesIn(cls, nameOf) {
  const written = new Map()
  const stirred = new Set()
  // const list = this.lists.get(id), and then list.push(x): what stands behind a local name may belong to a field.
  const from = new Map() // local name -> where it may have come from, 'this.lists' or another name
  const filled = new Set() // the local names that something is put into
  const comesFrom = (names, x) => {
    x = plain(x)
    if (!x || ts.isNewExpression(x) || ts.isArrayLiteralExpression(x) || ts.isObjectLiteralExpression(x))
      return
    if (
      ts.isCallExpression(x) &&
      ts.isPropertyAccessExpression(x.expression) &&
      COPIES.test(x.expression.name.text)
    )
      return
    const visit = (n) => {
      if (isFunction(n)) return
      if (ts.isPropertyAccessExpression(n) && n.expression.kind === K.ThisKeyword)
        found.add(`this.${nameOf(n.name)}`)
      else if (ts.isIdentifier(n) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n))
        found.add(n.text)
      ts.forEachChild(n, visit)
    }
    const found = new Set()
    visit(x)
    for (const name of names) from.set(name, new Set([...(from.get(name) ?? []), ...found]))
  }
  const rootOf = (x) => {
    for (;;) {
      x = plain(x)
      if (ts.isPropertyAccessExpression(x) || ts.isElementAccessExpression(x) || ts.isCallExpression(x))
        x = x.expression
      else return ts.isIdentifier(x) ? x.text : null
    }
  }
  let all = false // this[key] = value, Object.assign(this, patch)
  const isPattern = (n) =>
    ts.isArrayLiteralExpression(n) ||
    ts.isObjectLiteralExpression(n) ||
    ts.isPropertyAssignment(n) ||
    ts.isSpreadElement(n) ||
    ts.isSpreadAssignment(n)
  const isTarget = (n) => {
    let p = n.parent
    let x = n
    while (isPattern(p)) [x, p] = [p, p.parent]
    return (
      (ts.isBinaryExpression(p) &&
        p.left === x &&
        p.operatorToken.kind >= K.FirstAssignment &&
        p.operatorToken.kind <= K.LastAssignment) ||
      ((ts.isPrefixUnaryExpression(p) || ts.isPostfixUnaryExpression(p)) &&
        /^(\+\+|--)$/.test(ts.tokenToString(p.operator) ?? '')) ||
      ts.isDeleteExpression(p) ||
      (ts.isForInOrOfStatement(p) && p.initializer === x)
    )
  }
  const walk = (n) => {
    if (ts.isVariableDeclaration(n))
      comesFrom(
        boundIn(n.name),
        ts.isForOfStatement(n.parent.parent) ? n.parent.parent.expression : n.initializer,
      )
    else if (ts.isBinaryExpression(n) && n.operatorToken.kind === K.EqualsToken && ts.isIdentifier(n.left))
      comesFrom([n.left.text], n.right)
    else if (ts.isCallExpression(n)) {
      // this.lists.forEach((list) => list.push(x))
      for (const f of n.arguments)
        if (isFunction(f))
          comesFrom(
            f.parameters.flatMap((p) => boundIn(p.name)),
            n.expression,
          )
      if (/^Object\.(assign|definePropert(y|ies))$/.test(n.expression.getText()) && n.arguments[0]) {
        comesFrom(['Object.assign'], n.arguments[0])
        filled.add('Object.assign')
      }
    }
    if (ts.isPropertyAccessExpression(n) || ts.isElementAccessExpression(n)) {
      const puts = ts.isPropertyAccessExpression(n) && CHANGES.test(n.name.text)
      const isCalled = ts.isCallExpression(n.parent) && n.parent.expression === n
      if (isTarget(n) || (puts && isCalled)) filled.add(rootOf(n))
    }
    if (ts.isPropertyAccessExpression(n)) {
      const name = nameOf(n.name)
      if (isTarget(n)) written.set(name, (written.get(name) ?? 0) + 1)
      let x = n
      while (
        (ts.isPropertyAccessExpression(x.parent) || ts.isElementAccessExpression(x.parent)) &&
        x.parent.expression === x
      )
        x = x.parent
      if (x !== n && isTarget(x)) stirred.add(name)
      if (x !== n && ts.isCallExpression(x.parent) && x.parent.expression === x)
        if (ts.isPropertyAccessExpression(x) && CHANGES.test(x.name.text)) stirred.add(name)
    } else if (ts.isElementAccessExpression(n) && n.expression.kind === K.ThisKeyword && isTarget(n))
      all = true
    else if (
      ts.isCallExpression(n) &&
      /^Object\.(assign|definePropert(y|ies))$/.test(n.expression.getText()) &&
      n.arguments[0]?.kind === K.ThisKeyword
    )
      all = true
    ts.forEachChild(n, walk)
  }
  walk(cls)
  for (const name of filled)
    for (const x of from.get(name) ?? []) {
      if (x?.startsWith('this.')) stirred.add(x.slice(5))
      else filled.add(x)
    }
  return { written, stirred, all }
}

// ---------------------------------------------------------------- what is fixed
// { constants: name -> { text, at }, marks: name -> what it holds, in words }. nameOf: what a member is called in the
// methods that have left the class. #limit is another one than the get limit() next to it.
export function given(cls, src, nameOf) {
  const constants = new Map()
  const marks = new Map()
  // #rows and rows in one class: too much of a muddle.
  const twice = Map.groupBy(
    [
      ...cls.members.filter((m) => m.name && !has(m, K.StaticKeyword)),
      ...cls.members
        .filter(ts.isConstructorDeclaration)
        .flatMap((m) => m.parameters.filter((p) => ts.isParameterPropertyDeclaration(p, m))),
    ],
    (m) => nameOf(m.name),
  )
  const { written, stirred, all } = changesIn(cls, nameOf)
  // url = `${this.base}/list` says as little as this.base does. So what that holds belongs to it.
  const words = (value) => inWords(value, src, (name) => constants.get(name)?.text ?? marks.get(name) ?? '')
  // What the constructor puts there, once and right away.
  const made = new Map()
  const maker = cls.members.find((m) => ts.isConstructorDeclaration(m) && m.body)
  const inside = maker ? declared(maker) : new Set()
  for (const s of maker?.body.statements ?? []) {
    const e = ts.isExpressionStatement(s) && s.expression
    if (!e || !ts.isBinaryExpression(e) || e.operatorToken.kind !== K.EqualsToken) continue
    if (ts.isPropertyAccessExpression(e.left) && e.left.expression.kind === K.ThisKeyword)
      made.set(nameOf(e.left.name), e.right)
  }
  for (const m of cls.members) {
    if (!ts.isPropertyDeclaration(m) || has(m, K.StaticKeyword) || has(m, K.DeclareKeyword)) continue
    if (!m.name || !(ts.isIdentifier(m.name) || ts.isPrivateIdentifier(m.name))) continue
    // @Input() size = 10 is for somebody else to change.
    if (m.modifiers?.some(ts.isDecorator)) continue
    const isOurs = ts.isPrivateIdentifier(m.name) || has(m, K.PrivateKeyword) || has(m, K.ReadonlyKeyword)
    const name = nameOf(m.name)
    if (!name || twice.get(name).length > 1) continue
    const times = written.get(name) ?? 0
    const value = m.initializer ?? made.get(name)
    if (!value || isFunction(plain(value))) continue
    // this.repo = repo: that came in with the constructor.
    if (!m.initializer && namesIn(value).some((x) => inside.has(x))) continue
    const stands = isOurs && !all && times <= (m.initializer ? 0 : 1) && !stirred.has(name)
    if (isPlain(value, src)) {
      if (isEmpty(value)) continue
      if (stands) constants.set(name, { text: value.getText(src), at: m })
      // limit = 3 may become something else later on, but this is how it begins.
      else marks.set(name, `${words(value)} at first`)
      continue
    }
    // rows = new UserRows() may become something else as well, but only when somebody puts it there.
    marks.set(name, (loggerIn(value, name, src) ?? words(value)) + (stands ? '' : ' at first'))
  }
  // In a script nobody has to say what there is. this.limit = 3 in the constructor is all there is to know.
  for (const [name, value] of made)
    if (!twice.has(name) && !isFunction(plain(value)) && !namesIn(value).some((x) => inside.has(x)))
      if (!isEmpty(value)) marks.set(name, `${loggerIn(value, name, src) ?? words(value)} at first`)
  // if (fast) this.limit = 5, or this.reset(): whatever else the constructor puts there on its way, and the methods it calls.
  const more = new Map()
  const seen = new Set()
  const look = (fn) => {
    if (seen.has(fn) || !fn.body) return
    seen.add(fn)
    const own = declared(fn)
    const walk = (n) => {
      const isOurs = (x) => ts.isPropertyAccessExpression(x) && x.expression.kind === K.ThisKeyword
      const puts = (name, value) => {
        if (!isEmpty(value) && !namesIn(value).some((x) => own.has(x)))
          (more.get(name) ?? more.set(name, new Set()).get(name)).add(words(value))
      }
      if (ts.isBinaryExpression(n) && n.operatorToken.kind === K.EqualsToken && isOurs(n.left)) {
        const name = nameOf(n.left.name)
        if (!constants.has(name) && !(fn === maker && made.get(name) === n.right)) puts(name, n.right)
      }
      // Object.assign(this, DEFAULTS) may be about any of them.
      else if (
        ts.isCallExpression(n) &&
        n.arguments[0]?.kind === K.ThisKeyword &&
        n.expression.getText(src) === 'Object.assign'
      ) {
        for (const name of twice.keys())
          if (name && !constants.has(name)) for (const x of n.arguments.slice(1)) puts(name, x)
      } else if (ts.isCallExpression(n) && isOurs(n.expression))
        cls.members
          .filter((m) => ts.isMethodDeclaration(m) && nameOf(m.name) === nameOf(n.expression.name))
          .forEach(look)
      if (!ts.isFunctionExpression(n) && !ts.isFunctionDeclaration(n)) ts.forEachChild(n, walk)
    }
    walk(fn.body)
  }
  if (maker) look(maker)
  for (const [name, all] of more) {
    const was = marks.get(name)
    if (!was || was.endsWith(' at first'))
      marks.set(name, `${was?.replace(/ at first$/, ', ') ?? ''}${[...all].sort().join(' or ')} at first`)
  }
  return { constants, marks }
}
// Every name that is used in there, and every name that is declared.
function namesIn(value) {
  const out = []
  const walk = (n) => {
    if (ts.isIdentifier(n) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n))
      out.push(n.text)
    ts.forEachChild(n, walk)
  }
  walk(value)
  return out
}
function declared(node) {
  const out = new Set()
  const walk = (n) => {
    if (
      (ts.isVariableDeclaration(n) || ts.isParameter(n) || ts.isBindingElement(n)) &&
      ts.isIdentifier(n.name)
    )
      out.add(n.name.text)
    ts.forEachChild(n, walk)
  }
  walk(node)
  return out
}
// A logger with the name of its class in it is still a logger. A catalog and a dialog are none.
function loggerIn(value, name, src) {
  const e = plain(value)
  const made = ts.isNewExpression(e) || ts.isCallExpression(e) ? e.expression.getText(src) : ''
  return /^_*log(ger)?$|Log(ger)?$/.test(name) || /Log(ger)?$/.test(made) ? `a ${oneLine(made)}` : null
}
// new UserStore(), inject(Users), usd: its text, and what the names in there stand for. Two files can both have a LIMIT, and
// not the same one. held: what one of the other fields holds.
export function inWords(value, src, held = () => '', depth = 0) {
  const of = (name) => {
    const it = namesOf(src).get(name)
    const v = it?.kind === 'const' && depth < 4 && plain(it.node.initializer)
    return v && !isFunction(v) && isPlain(v, src)
      ? `${name} is ${inWords(v, src, held, depth + 1)}`
      : origin(src, name)
  }
  const others = new Set()
  const walk = (n) => {
    if (ts.isPropertyAccessExpression(n) && n.expression.kind === K.ThisKeyword)
      others.add(`${n.name.text} is ${held(n.name.text)}`)
    ts.forEachChild(n, walk)
  }
  walk(value)
  return [oneLine(value.getText(src)), ...[...new Set(namesIn(value).map(of)), ...others].sort()].join(' ')
}
