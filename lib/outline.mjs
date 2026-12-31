// One file in short: what every top-level statement declares, and which other names it mentions.
import { createHash } from 'node:crypto'
import ts from 'typescript'
import { isCommonJs } from './commonjs.mjs'
import { isBound, isReference } from './lift.mjs'
import { memoryOf } from './memory.mjs'

const K = ts.SyntaxKind
const has = (n, kind) => Boolean(n.modifiers?.some((m) => m.kind === kind))
const isType = (n) =>
  ts.isInterfaceDeclaration(n) ||
  ts.isTypeAliasDeclaration(n) ||
  has(n, K.DeclareKeyword) ||
  ts.isEmptyStatement(n)

const bound = (name) =>
  ts.isIdentifier(name)
    ? [name.text]
    : name.elements.flatMap((e) => (ts.isBindingElement(e) ? bound(e.name) : []))
// The names a statement declares.
function declares(n) {
  if (ts.isVariableStatement(n)) return n.declarationList.declarations.flatMap((d) => bound(d.name))
  const own = n.name && ts.isIdentifier(n.name) ? [n.name.text] : []
  if (ts.isExportAssignment(n) || has(n, K.DefaultKeyword)) return [...own, 'default']
  return own
}

// The outer names a piece of code mentions. For `import * as x`, x.a is noted as "x.a": only that one is needed. free: without
// those that only something of its own is called like. To need too much does no harm, so nobody else asks for that.
function mentions(node, outer, spaces, free) {
  const out = new Set()
  const walk = (x) => {
    if (ts.isDecorator(x) || ts.isInterfaceDeclaration(x) || ts.isTypeAliasDeclaration(x)) return
    if (ts.isExpressionWithTypeArguments(x)) return walk(x.expression) // class A extends B<C>
    if (ts.isHeritageClause(x) && x.token !== K.ExtendsKeyword) return
    if (ts.isTypeNode(x)) return
    if (ts.isPropertyAccessExpression(x)) {
      if (!ts.isIdentifier(x.expression) || !spaces.has(x.expression.text)) return walk(x.expression)
      out.add(x.expression.text + '.' + x.name.text)
      if (!isBound(x.expression, node)) free.add(x.expression.text + '.' + x.name.text)
      return
    }
    if (ts.isPropertyAssignment(x)) {
      if (ts.isComputedPropertyName(x.name)) walk(x.name)
      return walk(x.initializer)
    }
    if (ts.isIdentifier(x)) {
      if (outer.has(x.text)) {
        out.add(x.text)
        if (!free.has(x.text) && isReference(x) && !isBound(x, node)) free.add(x.text)
      }
      return
    }
    ts.forEachChild(x, walk)
  }
  walk(node)
  return out
}

// The words, numbers and patterns in a piece of code, for whoever is too far away from it to be asked about them.
function literals(node) {
  const out = []
  const walk = (x) => {
    if (ts.isTypeNode(x) || ts.isImportDeclaration(x) || ts.isExportDeclaration(x)) return
    if (ts.isLiteralExpression(x) || ts.isTemplateHead(x) || ts.isTemplateMiddleOrTemplateTail(x))
      out.push(x.text)
    ts.forEachChild(x, walk)
  }
  walk(node)
  return out.length ? createHash('md5').update(JSON.stringify(out)).digest('hex').slice(0, 8) : null
}

// What a loose statement may change: table.a = 1, list.push(2), Object.assign(table, more), addAliases(table).
function touches(node, outer) {
  const out = new Set()
  const root = (x) => {
    while (ts.isPropertyAccessExpression(x) || ts.isElementAccessExpression(x) || ts.isNonNullExpression(x))
      x = x.expression
    if (ts.isIdentifier(x) && outer.has(x.text)) out.add(x.text)
  }
  const walk = (x) => {
    if (ts.isTypeNode(x)) return
    if (ts.isCallExpression(x)) {
      if (!ts.isIdentifier(x.expression)) root(x.expression)
      x.arguments.forEach((a) => ts.isIdentifier(a) && root(a))
    } else if (
      ts.isBinaryExpression(x) &&
      x.operatorToken.kind >= K.FirstAssignment &&
      x.operatorToken.kind <= K.LastAssignment
    )
      root(x.left)
    else if (ts.isDeleteExpression(x)) root(x.expression)
    else if (ts.isPrefixUnaryExpression(x) || ts.isPostfixUnaryExpression(x)) root(x.operand)
    ts.forEachChild(x, walk)
  }
  walk(node)
  return out
}

// One file in short. Nothing in here points back into the parsed file, so that it can be let go.
export function outline(m) {
  const { src } = m
  const whole = isCommonJs(src) || src.statements.some((n) => ts.isExportAssignment(n) && n.isExportEquals)
  if (whole) {
    const from = []
    const walk = (x) => {
      if (ts.isCallExpression(x) && x.arguments[0] && ts.isStringLiteralLike(x.arguments[0])) {
        const f = x.expression
        if (ts.isIdentifier(f) && f.text === 'require') from.push(x.arguments[0].text)
      } else if ((ts.isImportDeclaration(x) || ts.isExportDeclaration(x)) && x.moduleSpecifier)
        from.push(x.moduleSpecifier.text)
      ts.forEachChild(x, walk)
    }
    walk(src)
    return { whole, dir: m.dir, from }
  }
  const named = src.statements.map((n) => (isType(n) ? [] : declares(n)))
  const outer = new Set([...named.flat(), ...m.imports.keys()])
  const spaces = new Set([...m.imports].filter(([, i]) => i.name === '*').map(([name]) => name))
  // Classes and functions are handed around all the time. Only data that is handed on may come back changed.
  const things = new Set(
    src.statements.flatMap((n, i) =>
      ts.isVariableStatement(n) &&
      n.declarationList.declarations.some((d) => d.initializer && !ts.isFunctionLike(d.initializer))
        ? named[i]
        : [],
    ),
  )
  const declared = new Map() // name -> numbers of the statements
  const touched = new Map()
  const exported = new Set()
  const free = []
  const uses = src.statements.map((n, i) => {
    if (isType(n) || ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) return null
    const add = (map, name) => (map.get(name) ?? map.set(name, []).get(name)).push(i)
    for (const name of named[i]) add(declared, name)
    if (has(n, K.ExportKeyword)) named[i].forEach((name) => exported.add(name))
    if (ts.isExportAssignment(n)) exported.add('default')
    if (!named[i].length)
      for (const name of touches(n, outer)) if (things.has(name) || !m.decl.has(name)) add(touched, name)
    const seen = new Set()
    const all = [...mentions(n, outer, spaces, seen)].filter((name) => !named[i].includes(name))
    free[i] = all.every((name) => seen.has(name)) ? all : all.filter((name) => seen.has(name))
    return all
  })
  return {
    dir: m.dir,
    imports: m.imports,
    exports: m.exports,
    stars: m.stars,
    declared,
    touched,
    exported,
    uses,
    free,
    said: src.statements.map((n) => (isType(n) ? null : literals(n))),
    memory: memoryOf(m),
  }
}
