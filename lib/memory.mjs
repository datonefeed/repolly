// "Nothing is remembered between calls" is one of the six things that certain takes. So this looks for whatever is at the top of
// a file and may be another thing by the next call: a let, a list that somebody fills, an instance of a class that writes
// to this, a store. Two functions with a counter each may count alike today.
import ts from 'typescript'
import { isBound } from './lift.mjs'

const K = ts.SyntaxKind
const EDITS = /^(add|set|delete|clear|push|pop|shift|unshift|splice|fill|sort|reverse)$/
const PUTS = /^(assign|defineProperty|defineProperties|setPrototypeOf)$/ // Object.assign(settings, patch)

const bare = (v) => {
  while (
    v &&
    (ts.isAsExpression(v) ||
      ts.isSatisfiesExpression(v) ||
      ts.isParenthesizedExpression(v) ||
      ts.isNonNullExpression(v))
  )
    v = v.expression
  return v
}
// What a statement writes to: cache.set(...), list.push(...), store.x = 1, store.n++. Then the first name in there.
function targetOf(x) {
  let target
  if (ts.isCallExpression(x) && ts.isPropertyAccessExpression(x.expression)) {
    const { expression: on, name } = x.expression
    if (EDITS.test(name.text)) target = on
    else if (PUTS.test(name.text) && ts.isIdentifier(on) && on.text === 'Object') target = x.arguments[0]
  } else if (
    ts.isBinaryExpression(x) &&
    x.operatorToken.kind >= K.FirstAssignment &&
    x.operatorToken.kind <= K.LastAssignment
  )
    target = x.left
  else if (
    (ts.isPrefixUnaryExpression(x) || ts.isPostfixUnaryExpression(x)) &&
    (x.operator === K.PlusPlusToken || x.operator === K.MinusMinusToken)
  )
    target = x.operand
  else if (ts.isDeleteExpression(x)) target = x.expression
  while (
    target &&
    (ts.isPropertyAccessExpression(target) ||
      ts.isElementAccessExpression(target) ||
      ts.isNonNullExpression(target) ||
      ts.isAsExpression(target) ||
      ts.isParenthesizedExpression(target))
  )
    target = target.expression
  return target ?? null
}
export const writesTo = (x) => {
  const target = targetOf(x)
  return target && ts.isIdentifier(target) ? target.text : null
}
// The same, unless it is something of the function's own that only has the same name.
export const writesOut = (x) => {
  const target = targetOf(x)
  return target && ts.isIdentifier(target) && !isBound(target, null) ? target.text : null
}

const functionIn = (n) => {
  const f = n && ts.isVariableDeclaration(n) ? bare(n.initializer) : n
  return f && ts.isFunctionLike(f) && f.body ? f : null
}
const classIn = (n) => {
  const c = n && ts.isVariableDeclaration(n) ? bare(n.initializer) : n
  return c && ts.isClassLike(c) ? c : null
}
const some = (node, test) => Boolean(test(node) || ts.forEachChild(node, (x) => some(x, test) || undefined))
export const bound = (name) =>
  ts.isIdentifier(name)
    ? [name.text]
    : name.elements.flatMap((e) => (ts.isBindingElement(e) ? bound(e.name) : []))

// Does an object made by it remember something? class Counter { next() { return ++this.n } }
const writesToThis = (node) => some(node, (x) => targetOf(x)?.kind === K.ThisKeyword)
const isStatic = (m) => m.modifiers?.some((x) => x.kind === K.StaticKeyword)
const classKeeps = (cls) =>
  cls.members.some((m) => !ts.isConstructorDeclaration(m) && !isStatic(m) && writesToThis(m))
// What a function hands back, as far as one can see.
const returned = (fn) => {
  if (!ts.isBlock(fn.body)) return [bare(fn.body)]
  const out = []
  const walk = (x) => {
    if (ts.isReturnStatement(x) && x.expression) out.push(bare(x.expression))
    if (!ts.isFunctionLike(x)) ts.forEachChild(x, walk)
  }
  ts.forEachChild(fn.body, walk)
  return out
}
// function createStore(first) { let state = first; return { set: (x) => (state = x) } }: what a function has declared,
// another one inside of it writes to it, and functions are what it hands back.
function functionKeeps(fn) {
  const own = new Set(fn.parameters.flatMap((p) => bound(p.name)))
  const inner = new Set() // functions, and objects with functions in them
  const isOut = (e) =>
    Boolean(e) &&
    (ts.isFunctionLike(e) ||
      (ts.isIdentifier(e) && inner.has(e.text)) ||
      (ts.isArrayLiteralExpression(e) && e.elements.some((x) => isOut(bare(x)))) ||
      (ts.isCallExpression(e) && e.arguments.some((x) => isOut(bare(x)))) ||
      (ts.isObjectLiteralExpression(e) &&
        e.properties.some(
          (p) =>
            ts.isFunctionLike(p) ||
            (ts.isShorthandPropertyAssignment(p) && inner.has(p.name.text)) ||
            (ts.isPropertyAssignment(p) && isOut(bare(p.initializer))),
        )))
  const collect = (x) => {
    if (ts.isVariableDeclaration(x)) {
      bound(x.name).forEach((n) => own.add(n))
      if (ts.isIdentifier(x.name) && isOut(bare(x.initializer))) inner.add(x.name.text)
    } else if (ts.isFunctionDeclaration(x) && x.name) inner.add(x.name.text)
    if (!ts.isFunctionLike(x)) ts.forEachChild(x, collect)
  }
  ts.forEachChild(fn.body, collect)
  if (!returned(fn).some(isOut)) return false
  const writes = (x, within) => {
    if (within && own.has(writesTo(x)) && !isBound(targetOf(x), within)) return true
    const next = within ?? (ts.isFunctionLike(x) ? x : null)
    return ts.forEachChild(x, (y) => writes(y, next) || undefined) ?? false
  }
  return writes(fn.body, null)
}
// function extend(all, more) { all.push(...more) } fills the first thing it is given.
const fills = (fn, i) => {
  const p = fn.parameters[i]
  return Boolean(p && ts.isIdentifier(p.name) && some(fn.body, (x) => writesTo(x) === p.name.text))
}

// What one file has at its top. state: names of what changes. made: name -> [what it was made by], when somebody else has
// to say whether that remembers. keeps: classes and functions of which something is left. above: class -> the one above it.
// writes: names from other files that functions in here write to.
const known = new WeakMap()
export function memoryOf(m) {
  if (known.has(m)) return known.get(m)
  const out = { state: new Set(), made: new Map(), keeps: new Set(), above: new Map(), writes: new Set() }
  known.set(m, out)
  // Edits made while the file loads do not count: after that the value stands still.
  const walk = (x, inside) => {
    if (inside) {
      const names = [writesOut(x)]
      if (ts.isCallExpression(x) && ts.isIdentifier(x.expression)) {
        const fn = m.decl.get(x.expression.text)?.map(functionIn).find(Boolean)
        const isOut = (a) => ts.isIdentifier(a) && !isBound(a, null)
        if (fn) x.arguments.forEach((a, i) => isOut(a) && fills(fn, i) && names.push(a.text))
      }
      for (const name of names)
        if (m.decl.has(name) || m.parts.has(name)) out.state.add(name)
        else if (m.imports.has(name)) out.writes.add(name)
    }
    const deeper = inside || ts.isFunctionLike(x)
    ts.forEachChild(x, (y) => walk(y, deeper))
  }
  walk(m.src, false)
  for (const [name, nodes] of m.decl)
    for (const n of nodes) {
      const [fn, cls] = [functionIn(n), classIn(n)]
      if (cls) {
        const up = cls.heritageClauses?.find((h) => h.token === K.ExtendsKeyword)?.types[0]?.expression
        if (
          classKeeps(cls) ||
          /^(Weak)?(Map|Set)$|^(Array|EventEmitter|EventTarget)$/.test(up?.getText(m.src))
        )
          out.keeps.add(name)
        if (up && ts.isIdentifier(up)) out.above.set(name, up.text)
      } else if (fn) {
        if (functionKeeps(fn)) out.keeps.add(name)
        // const makeStore = () => new Store()
        const by = returned(fn).map(maker).find(Boolean)
        if (by) out.above.set(name, by)
      } else if (ts.isVariableDeclaration(n)) {
        holds(name, bare(n.initializer))
      }
    }
  // const { get, set } = createStore()
  for (const [name, d] of m.parts) holds(name, bare(d.initializer))
  return out

  function holds(name, v) {
    if (!v || isLogger(name, v)) return
    const by = maker(v)
    // const next = (() => { let n = 0; return () => ++n })()
    const onTheSpot = ts.isCallExpression(v) && functionIn(bare(v.expression))
    if (isEmpty(v, m) || (onTheSpot && functionKeeps(onTheSpot))) out.state.add(name)
    // const counter = { n: 0, next() { return ++this.n } }
    else if (ts.isObjectLiteralExpression(v) && v.properties.some((p) => functionIn(p) && writesToThis(p)))
      out.state.add(name)
    else if (by) out.made.set(name, by)
  }
}
// new Counter(), createStore(…), Store.create(…): the name of whoever has made it.
const maker = (v) => {
  if (!v || !(ts.isNewExpression(v) || ts.isCallExpression(v))) return null
  const e = v.expression
  const by = ts.isCallExpression(v) && ts.isPropertyAccessExpression(e) ? e.expression : e
  return ts.isIdentifier(by) ? by.text : null
}
// Empty at first, and filled later.
const isEmpty = (v, m) =>
  ts.isNewExpression(v)
    ? /^(Weak)?(Map|Set)$/.test(v.expression.getText(m.src)) && !v.arguments?.length
    : ts.isArrayLiteralExpression(v)
      ? v.elements.length === 0
      : ts.isObjectLiteralExpression(v) && v.properties.length === 0
// What a logger remembers is nothing that its users ever see.
const isLogger = (name, v) => /^_*log(ger)?$|Log(ger)?$/.test(name) || /Log(ger)?$/.test(maker(v) ?? '')

const NEAR = 3
// Which of these things a function reaches, however many helpers are in between. By their files, so that two counters of the
// same name are two.
export function memories({ mods, resolveImport }) {
  const follow = (from, dir) => {
    const path = resolveImport(from, dir)
    return path && /\.[cm]?[jt]sx?$/.test(path) ? path : null
  }
  // Where a name in a file comes from.
  function source(path, name, depth = 0) {
    const o = path && depth < 9 ? mods.outline(path) : null
    if (!o || o.whole) return null
    if (o.declared.has(name)) return [path, name, o]
    const [space, part] = name.split('.') // see mentions() in outline.mjs
    const i = o.imports.get(space)
    if (!i || (i.name === '*') !== Boolean(part)) return null
    return exported(follow(i.from, o.dir), part ?? i.name, depth + 1)
  }
  function exported(path, name, depth) {
    const o = path && depth < 9 ? mods.outline(path) : null
    if (!o || o.whole) return null
    const e = o.exports.get(name)
    if (e)
      return e.from ? exported(follow(e.from, o.dir), e.name, depth + 1) : source(path, e.name, depth + 1)
    if (o.declared.has(name)) return [path, name, o]
    for (const from of o.stars) {
      const found = exported(follow(from, o.dir), name, depth + 1)
      if (found) return found
    }
    return null
  }
  const keeps = (path, name, depth = 0) => {
    const [at, own, o] = source(path, name) ?? []
    if (!o || depth > 6) return false
    const up = o.memory.above.get(own)
    return o.memory.keeps.has(own) || Boolean(up && keeps(at, up, depth + 1))
  }
  // config.retries = 3 in some other file.
  let elsewhere = null
  const isWritten = (id) => {
    elsewhere ??= new Set(
      [...mods.writers].flatMap(([path, names]) =>
        [...names].flatMap((name) => {
          const [at, own] = source(path, name) ?? []
          return at ? [at + '#' + own] : []
        }),
      ),
    )
    return elsewhere.has(id)
  }
  const states = new Map()
  const isState = (path, name, o) => {
    const id = path + '#' + name
    if (!states.has(id)) {
      const by = o.memory.made.get(name)
      states.set(id, o.memory.state.has(name) || isWritten(id) || Boolean(by && keeps(path, by)))
    }
    return states.get(id)
  }
  // near: something that the function uses itself, or by three helpers at most. far: everything else, by name. deep: the
  // words and numbers that are further away than lib/mine.mjs goes to look for them.
  // One declaration: does it remember something, what does it say, and which others does it use?
  const places = new Map()
  const place = (from, name) => {
    const [path, own, o] = source(from, name) ?? []
    if (!path) return null
    const id = path + '#' + own
    if (!places.has(id)) {
      const it = { id, path, uses: new Set(), said: [], next: null, state: isState(path, own, o) }
      places.set(id, it)
      for (const i of o.declared.get(own)) {
        if (o.said[i]) it.said.push(o.said[i])
        for (const x of o.free[i] ?? []) it.uses.add(x)
      }
    }
    return places.get(id)
  }
  return (path, name) => {
    const first = place(path, name)
    const seen = new Set([first])
    const far = []
    const deep = new Set()
    let near = false
    let level = first ? [first] : []
    for (let depth = 0; level.length; depth++) {
      const next = []
      for (const it of level) {
        if (it.state)
          if (depth <= NEAR) near = true
          else far.push(it.id)
        if (depth > NEAR) for (const x of it.said) deep.add(x)
        it.next ??= [...it.uses].map((x) => place(it.path, x)).filter(Boolean)
        for (const x of it.next)
          if (!seen.has(x)) {
            seen.add(x)
            next.push(x)
          }
      }
      level = next
    }
    return { near, far: far.sort().join(), deep: [...deep].sort().join() }
  }
}
