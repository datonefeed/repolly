// Turns a TypeScript type into a "shape": a small description that questions can be made from.
//   { t: 'string' | 'number' | 'boolean' | 'date' | 'unknown' | 'error' | 'record' | 'url' | 'regexp' | 'bytes' }
//   { t: 'lit', v } { t: 'union', of } { t: 'array', of } { t: 'tuple', of } { t: 'map', k, v } { t: 'set', of }
//   { t: 'object', p: { name: shape } } { t: 'fn', r: shape } { t: 'hole' }
// o: may be left out. z: may be null. c: made by a class, see within() below.
// A hole is a part we cannot describe. A function that touches one is skipped, never guessed at.
import { createHash } from 'node:crypto'
import ts from 'typescript'
import { STILL } from './lift.mjs'
import { number, size } from '../engine/shapes.mjs'
import { answerOf } from './reads.mjs'

const K = ts.SyntaxKind
const md5 = (text) => createHash('md5').update(text).digest('base64url').slice(0, 10)
const HOLE = { t: 'hole' }
const TOO_MUCH = new Error('too much')
const NEVER = { t: 'never' } // no such value: "a" & "b"
const SIMPLE = {
  [K.StringKeyword]: 'string',
  [K.NumberKeyword]: 'number',
  [K.BigIntKeyword]: 'hole',
  [K.BooleanKeyword]: 'boolean',
  [K.UnknownKeyword]: 'unknown',
  [K.AnyKeyword]: 'unknown',
  [K.SymbolKeyword]: 'hole',
  [K.NeverKeyword]: 'hole',
}
// What clsx takes. Nearly every web project has a cn() around it.
const CLASS_VALUE = {
  t: 'union',
  of: [{ t: 'string' }, { t: 'boolean' }, { t: 'dict', of: { t: 'boolean' } }],
  o: 1,
  z: 1,
}
const BUILT_IN = {
  Date: 'date',
  Error: 'error',
  URL: 'url',
  RegExp: 'regexp',
  Uint8Array: 'bytes',
  Buffer: 'buffer',
  ArrayBuffer: 'hole',
  ReactNode: 'string',
}
// z.email(), z.cuid2(), z.int(): what zod knows by name.
const ZOD_TEXT =
  /^(string|email|(http)?[uU]rl|uuid(v[467])?|guid|cuid2?|ulid|xid|ksuid|nanoid|base64(url)?|jwt|emoji|ipv[46]|cidrv[46]|mac|e164|hex|hash|hostname|templateLiteral)$/
const ZOD_NUMBER = /^(number|u?int(32)?|float(32|64)|nan)$/
const lit = (v) => ({ t: 'lit', v })
const isObj = (s) => s?.t === 'object'

function union(list) {
  let o = 0
  let z = 0
  const of = []
  const seen = new Set()
  for (const s of list.flatMap((s) =>
    s.t === 'union' ? s.of.map((x) => ({ ...x, ...(s.o && { o: 1 }), ...(s.z && { z: 1 }) })) : [s],
  )) {
    if (s.o) o = 1
    if (s.z) z = 1
    if (s.t === 'none' || s.t === 'never') continue
    const { o: _, z: __, ...rest } = s
    const n = number(rest)
    if (!seen.has(n)) of.push(rest)
    seen.add(n)
  }
  const flags = { ...(o && { o }), ...(z && { z }) }
  if (!of.length) return o || z || !list.length ? { t: 'none', ...flags } : NEVER
  const both = of.filter((s) => s.t === 'lit' && typeof s.v === 'boolean').length === 2
  if (both) {
    const others = of.filter((s) => !(s.t === 'lit' && typeof s.v === 'boolean'))
    return others.length
      ? { t: 'union', of: [{ t: 'boolean' }, ...others], ...flags }
      : { t: 'boolean', ...flags }
  }
  // "a" | string is just string
  for (const wide of ['string', 'number', 'boolean'])
    if (of.some((s) => s.t === wide)) {
      const left = of.filter((s) => !(s.t === 'lit' && typeof s.v === wide))
      if (left.length < of.length)
        return left.length === 1 ? { ...left[0], ...flags } : { t: 'union', of: left, ...flags }
    }
  if (of.some((s) => s.t === 'unknown')) return { t: 'unknown', ...flags }
  return of.length === 1 ? { ...of[0], ...flags } : { t: 'union', of, ...flags }
}
const mapProps = (s, f) =>
  isObj(s)
    ? {
        t: 'object',
        p: Object.fromEntries(Object.entries(s.p).flatMap(([k, v]) => [f(k, v)].filter(Boolean))),
      }
    : s.t === 'union'
      ? union(s.of.map((x) => mapProps(x, f)))
      : s
const names = (s) => (s.t === 'union' ? s.of : [s]).filter((x) => x.t === 'lit').map((x) => String(x.v))
const without = ({ o: _, z: __, ...s }) => s
const required = ({ o: _, ...s }) => s
const optional = (s) => ({ ...s, o: 1 })

const handsBack = (f) => {
  const looks = (n) =>
    ts.isReturnStatement(n)
      ? Boolean(n.expression)
      : !ts.isFunctionLike(n) && Boolean(ts.forEachChild(n, looks))
  return !ts.isBlock(f.body) || looks(f.body)
}

export function typeReader(mods) {
  // How deep we look. One that takes too many steps is read again, not as deep, until it does not any more: better a bit of
  // everything than all of the first field and nothing of the others.
  const ROOMS = [8, 6, 5, 4, 3, 2]
  const MAX_STEPS = 4000
  const MAX_PAIRS = 20_000
  let room = 0
  let isLast = false
  let steps = 0
  let pairs = 0
  let deepest = 0
  let cut = 0 // how often there was no more room
  let met = new Set() // the types that have come up
  let added = new Set() // and the ones that brought them along
  const add = (x) => {
    if (added.has(x)) return
    added.add(x)
    for (const id of x.met) met.add(id)
  }
  // at.want: what the function reads of it, see reads.mjs. A service that knows ten others, each of which knows ten more,
  // would never end, and the function only asks for its name. Nothing there: all of it.
  // Only what is inside of something else lies deeper. Another name for a type is no step.
  const down = (at) => ({ ...at, depth: at.depth + 1, late: 0 })
  const wanted = (want) => (want && !want.all ? want.kids : null)
  const all = (at) => (at.want ? { ...at, want: undefined } : at)

  // A & B. With a hundred kinds on either side that is ten thousand, and more so inside of each other.
  const both = (a, b) => {
    if (++pairs > MAX_PAIRS) return HOLE
    if (a.t === 'never' || b.t === 'never') return NEVER
    if (isObj(a) && isObj(b)) {
      const p = { ...a.p }
      for (const [k, s] of Object.entries(b.p)) p[k] = p[k] ? both(p[k], s) : s
      return Object.values(p).some((s) => s.t === 'never') ? NEVER : { t: 'object', p }
    }
    if (a.t === 'union') return union(a.of.map((x) => both(x, b)))
    if (b.t === 'union') return union(b.of.map((x) => both(a, x)))
    if (a.t === 'unknown' || (a.t === 'record' && isObj(b))) return b
    if (b.t === 'unknown' || (b.t === 'record' && isObj(a))) return a
    if (a.t === 'lit' && b.t === 'lit') return a.v === b.v ? a : NEVER
    if (a.t === 'lit' && b.t === typeof a.v) return a
    if (b.t === 'lit' && a.t === typeof b.v) return b
    // string & { __brand: 'Id' } is a string with a label
    if (/^(string|number|lit)$/.test(a.t)) return a
    if (/^(string|number|lit)$/.test(b.t)) return b
    if (a.t === 'hole') return b
    if (b.t === 'hole') return a
    // [number, number] & { __brand: 'Point' } is a pair with a label
    if (isObj(b)) return a
    if (isObj(a)) return b
    return HOLE
  }

  function shape(node, at) {
    if (!node) return { t: 'unknown' }
    deepest = Math.max(deepest, at.depth)
    if (++steps > MAX_STEPS && !isLast) throw TOO_MUCH
    if (at.depth > room) cut++
    if (at.depth > room || steps > MAX_STEPS) return HOLE
    // An object, a list, a date: whatever is not a plain value.
    if (node.kind === K.ObjectKeyword) return { t: 'record', w: 1 }
    const kind = SIMPLE[node.kind]
    if (kind) return { t: kind }
    if (node.kind === K.UndefinedKeyword || node.kind === K.VoidKeyword) return { t: 'none', o: 1 }
    if (ts.isParenthesizedTypeNode(node)) return shape(node.type, at)
    if (ts.isOptionalTypeNode(node)) return optional(shape(node.type, at))
    if (ts.isTypePredicateNode(node)) return { t: 'boolean' }
    if (ts.isTemplateLiteralTypeNode(node)) return { t: 'string' }
    if (ts.isLiteralTypeNode(node)) {
      const l = node.literal
      if (l.kind === K.NullKeyword) return { t: 'none', z: 1 }
      if (l.kind === K.TrueKeyword) return lit(true)
      if (l.kind === K.FalseKeyword) return lit(false)
      if (ts.isStringLiteralLike(l)) return lit(l.text)
      if (ts.isNumericLiteral(l)) return lit(Number(l.text))
      if (ts.isPrefixUnaryExpression(l)) return lit(-Number(l.operand.text))
      return HOLE
    }
    if (ts.isUnionTypeNode(node)) return union(node.types.map((t) => shape(t, at)))
    // { kind: 'a' } & { kind: 'b' } is nothing, whether somebody reads the kind or not. So here we need all of it.
    if (ts.isIntersectionTypeNode(node)) return node.types.map((t) => shape(t, all(at))).reduce(both)
    if (ts.isArrayTypeNode(node)) return list(node.elementType, at)
    if (ts.isTupleTypeNode(node))
      return {
        t: 'tuple',
        of: node.elements.map((e) =>
          shape(ts.isNamedTupleMember(e) ? e.type : ts.isRestTypeNode(e) ? null : e, all(down(at))),
        ),
      }
    if (ts.isTypeLiteralNode(node)) return members(node.members, at)
    if (ts.isFunctionTypeNode(node)) return { t: 'fn', r: result(node.type, at) }
    if (ts.isTypeOperatorNode(node)) {
      if (node.operator === K.ReadonlyKeyword) return shape(node.type, at)
      if (node.operator === K.KeyOfKeyword) return keysOf(node.type, all(at))
      return HOLE
    }
    if (ts.isIndexedAccessTypeNode(node)) return indexed(node, all(at))
    if (ts.isTypeQueryNode(node)) return valueShape(node.exprName, all(at))
    if (ts.isTypeReferenceNode(node)) return reference(node, at)
    if (ts.isMappedTypeNode(node)) return mapped(node, at)
    return HOLE
  }
  // { [K in keyof T]?: T[K] }, { [K in 'a' | 'b']: number }
  function mapped(n, at) {
    const { name, constraint } = n.typeParameter
    if (n.nameType || !constraint) return HOLE
    const of =
      ts.isTypeOperatorNode(constraint) && constraint.operator === K.KeyOfKeyword
        ? shape(constraint.type, all(at))
        : null
    if (of && !isObj(of)) return /^(record|dict|array|unknown)$/.test(of.t) ? of : HOLE
    const said = of ? null : shape(constraint, all(at))
    const value = (k) =>
      shape(n.type, {
        ...all(down(at)),
        types: new Map([...(at.types ?? []), [name.text, k === null ? { t: 'string' } : lit(k)]]),
      })
    const keys = of ? Object.keys(of.p) : names(said)
    if (!keys.length) return said?.t === 'string' ? dictionary(value(null)) : of ? of : HOLE
    const kids = wanted(at.want)
    const p = {}
    for (const k of keys) {
      if (kids && !kids.has(k)) continue
      const s = value(k)
      const may = n.questionToken ? n.questionToken.kind !== K.MinusToken : of?.p[k].o
      p[k] = may ? optional(s) : n.questionToken ? required(s) : s
    }
    return { t: 'object', p }
  }
  // typeof total: the function of that name, and the file it is in.
  function functionOf(node, at) {
    if (!node || !at.m || !ts.isTypeQueryNode(node) || !ts.isIdentifier(node.exprName)) return null
    const found = mods.find(at.m, node.exprName.text)
    for (let f of found?.nodes ?? []) {
      if (ts.isVariableDeclaration(f)) f = f.initializer
      while (f && (ts.isParenthesizedExpression(f) || ts.isAsExpression(f) || ts.isSatisfiesExpression(f)))
        f = f.expression
      if (f && ts.isFunctionLike(f) && f.body)
        return {
          f,
          at: { m: found.m, types: new Map(), depth: at.depth, path: at.path, want: at.want, late: at.late },
        }
    }
    return null
  }
  const item = (s) => (s.t === 'none' ? { t: 'unknown' } : s)
  const list = (node, at) => {
    const kids = at.want?.calls ? null : wanted(at.want)
    // Only how many there are, see narrow() in reads.mjs.
    if (kids?.size && !kids.has('[]')) return { t: 'array', of: { t: 'number' } }
    return { t: 'array', of: item(shape(node, { ...down(at), want: kids?.get('[]') })) }
  }
  // What a callback should hand back.
  // at.want is about the callback, and what we need here is about its answer.
  const result = (node, at) => {
    if (!node || node.kind === K.VoidKeyword) return { t: 'none', o: 1 }
    const s = shape(node, { ...down(at), want: answerOf(at.want) })
    // l: it should have been something that we cannot make, such as a promise.
    if (s.t === 'hole') return { t: 'none', o: 1, l: 1 }
    return s.t === 'fn' ? { t: 'none', o: 1 } : s
  }

  function members(list, at) {
    const p = {}
    const kids = wanted(at.want)
    let index = null
    let named = false
    for (const m of list) {
      if (ts.isIndexSignatureDeclaration(m)) index = shape(m.type, all(down(at)))
      const name = m.name && (ts.isIdentifier(m.name) || ts.isStringLiteral(m.name)) ? m.name.text : null
      if (name === null) continue
      if (ts.isPropertySignature(m) || ts.isMethodSignature(m)) named = true
      if (kids && !kids.has(name)) continue
      let s
      if (ts.isPropertySignature(m)) s = shape(m.type, { ...down(at), want: kids?.get(name) })
      else if (ts.isMethodSignature(m)) s = { t: 'fn', r: result(m.type, { ...at, want: kids?.get(name) }) }
      else continue
      if (s.t === 'none') s = { t: 'unknown', o: 1 }
      p[name] = m.questionToken ? optional(s) : s
    }
    if (index && !named) return dictionary(index)
    return { t: 'object', p }
  }
  // An instance of a class, seen from the outside: what is in it, and callbacks for what it can do.
  function instance(n, at) {
    const p = {}
    const kids = wanted(at.want)
    const put = (name, read, maybe) => {
      if (kids && !kids.has(name)) return
      let s = read({ ...down(at), want: kids?.get(name) })
      if (s.t === 'none') s = { t: 'unknown', o: 1 }
      p[name] = maybe ? optional(s) : s
    }
    const has = (type, value) => (here) => (type ? shape(type, here) : held(value, here))
    for (const m of n.members) {
      if (m.modifiers?.some((x) => x.kind === K.StaticKeyword)) continue
      if (ts.isConstructorDeclaration(m)) {
        for (const q of m.parameters)
          if (ts.isParameterPropertyDeclaration(q, m) && ts.isIdentifier(q.name))
            put(q.name.text, has(q.type, q.initializer), q.questionToken)
        continue
      }
      const name = m.name && (ts.isIdentifier(m.name) || ts.isStringLiteral(m.name)) ? m.name.text : null
      if (name === null) continue
      if (ts.isPropertyDeclaration(m)) {
        // readonly kind = 'agent': two classes with another word there do not say the same, however alike their methods.
        const still = m.modifiers?.some((x) => x.kind === K.ReadonlyKeyword) && fixed(m.initializer, at)
        put(name, still ? () => still : has(m.type, m.initializer), m.questionToken)
      } else if (ts.isGetAccessor(m)) put(name, has(m.type))
      else if (ts.isMethodDeclaration(m) && !Object.hasOwn(p, name)) put(name, (here) => calls(m, here))
    }
    return { t: 'object', p }
  }
  // When nobody has written down what it hands back, then nobody can make that up either.
  const calls = (f, at) => ({
    t: 'fn',
    r: f.type || !f.body || !handsBack(f) ? result(f.type, at) : { t: 'none', o: 1, l: 1 },
  })
  // A word or a number that is written down: 'agent', KIND, Kind.Agent. Null when it is something else.
  function fixed(x, at) {
    while (x && (ts.isAsExpression(x) || ts.isSatisfiesExpression(x) || ts.isParenthesizedExpression(x)))
      x = x.expression
    if (!x) return null
    const s = ts.isPropertyAccessExpression(x) || ts.isIdentifier(x) ? named(x, at) : constant(x)
    return s?.t === 'lit' ? s : null
  }
  // typeof KIND, typeof Kind.Agent
  function named(x, at) {
    if (ts.isIdentifier(x)) return valueShape(x, at)
    const [on, name] = ts.isQualifiedName(x) ? [x.left, x.right] : [x.expression, x.name]
    if (!ts.isIdentifier(on)) return null
    return enumMember(on.text, name.text, at) ?? valueShape(on, at).p?.[name.text] ?? null
  }
  // What a field holds, from what is put in there at first: rows = [], byId = new Map<string, Row>()
  function held(x, at) {
    while (x && (ts.isAsExpression(x) || ts.isSatisfiesExpression(x) || ts.isParenthesizedExpression(x))) {
      if (ts.isAsExpression(x) && ts.isTypeReferenceNode(x.type) && x.type.typeName.text !== 'const')
        return shape(x.type, at)
      x = x.expression
    }
    if (!x) return { t: 'unknown' }
    if (ts.isStringLiteralLike(x) || ts.isTemplateExpression(x)) return { t: 'string' }
    if (ts.isNumericLiteral(x) || (ts.isPrefixUnaryExpression(x) && ts.isNumericLiteral(x.operand)))
      return { t: 'number' }
    if (x.kind === K.TrueKeyword || x.kind === K.FalseKeyword) return { t: 'boolean' }
    if (ts.isArrayLiteralExpression(x)) return { t: 'array', of: { t: 'unknown' } }
    if (ts.isArrowFunction(x) || ts.isFunctionExpression(x)) return calls(x, at)
    if (ts.isNewExpression(x) && ts.isIdentifier(x.expression))
      return reference(ts.factory.createTypeReferenceNode(x.expression.text, x.typeArguments), at)
    return { t: 'unknown' }
  }
  const dictionary = (v) => (/^(unknown|hole|none)$/.test(v.t) ? { t: 'record' } : { t: 'dict', of: v })

  function reference(node, at) {
    const args = node.typeArguments ?? []
    // Written there by lift.mjs, for a field that never changes.
    if (node.typeName.text === STILL) {
      const s = named(args[0].exprName, at)
      return s?.t === 'lit' ? s : { t: 'unknown' }
    }
    const arg = (i) => shape(args[i], all(at))
    const inner = (i) => shape(args[i], all(down(at)))
    const same = (i) => shape(args[i], at) // has the same parts
    if (ts.isQualifiedName(node.typeName)) {
      const space = node.typeName.left
      const name = node.typeName.right.text
      if (ts.isIdentifier(space)) {
        if (/^(z|zod)$/.test(space.text) && /^(infer|input|output|TypeOf)$/.test(name) && args[0])
          return inferred(args[0], at)
        if (space.text === 'React') return name === 'ReactNode' ? { t: 'string' } : HOLE
        const found = at.m && (mods.findIn(at.m, space.text, name) ?? enumMember(space.text, name, at))
        if (found?.t) return found
        if (found) return declared(found, args, at)
      }
      return HOLE
    }
    const name = node.typeName.text
    if (at.types?.has(name)) return at.types.get(name)
    // n8n has an InstanceType of its own.
    const theirs = (at.m?.decl.has(name) || at.m?.imports.has(name)) && mods.find(at.m, name)
    if (theirs) return declared(theirs, args, at)
    if (BUILT_IN[name]) return { t: BUILT_IN[name] }
    if (name === 'ClassValue' && !at.m?.decl.has(name)) return CLASS_VALUE
    switch (name) {
      case 'Array':
      case 'ReadonlyArray':
      case 'Iterable':
        return list(args[0], at)
      case 'Set':
      case 'ReadonlySet':
        return { t: 'set', of: item(inner(0)) }
      case 'Map':
      case 'ReadonlyMap':
        return { t: 'map', k: item(inner(0)), v: item(inner(1)) }
      case 'Record': {
        const keys = names(arg(0))
        const v = inner(1)
        return keys.length ? { t: 'object', p: Object.fromEntries(keys.map((k) => [k, v])) } : dictionary(v)
      }
      case 'Partial':
        return mapProps(same(0), (k, v) => [k, optional(v)])
      case 'Required':
        return mapProps(same(0), (k, v) => [k, required(v)])
      case 'Readonly':
      case 'NoInfer':
        return same(0)
      // A promise is nothing that we can make, but what it comes to is.
      case 'Awaited':
        return shape(args[0], { ...at, late: 1 })
      case 'Promise':
      case 'PromiseLike':
        return at.late && args[0] ? same(0) : HOLE
      case 'ReturnType': {
        const x = functionOf(args[0], at)
        if (x) return x.f.type ? shape(x.f.type, x.at) : HOLE
        const s = arg(0)
        return s.t === 'fn' && !s.r.l ? s.r : HOLE
      }
      case 'Parameters': {
        const x = functionOf(args[0], at)
        return x
          ? {
              t: 'tuple',
              of: x.f.parameters.map((q) =>
                q.type && !q.dotDotDotToken ? shape(q.type, all(down(x.at))) : HOLE,
              ),
            }
          : HOLE
      }
      case 'InstanceType':
        return args[0] && ts.isTypeQueryNode(args[0]) && ts.isIdentifier(args[0].exprName)
          ? reference(ts.factory.createTypeReferenceNode(args[0].exprName.text), at)
          : HOLE
      case 'NonNullable':
        return without(same(0))
      case 'Pick':
      case 'Omit': {
        const keys = new Set(names(arg(1)))
        return mapProps(same(0), (k, v) => (keys.has(k) === (name === 'Pick') ? [k, v] : null))
      }
      case 'Exclude':
      case 'Extract': {
        const [s, by] = [arg(0), arg(1)]
        const keys = new Set(names(by))
        // Extract<Event, { type: 'click' }>
        const fits = (x) =>
          isObj(by) && Object.keys(by.p).length
            ? isObj(x) && Object.entries(by.p).every(([k, y]) => x.p[k] && both(x.p[k], y).t !== 'never')
            : keys.has(String(x.v))
        if (s.t === 'union') return union(s.of.filter((x) => fits(x) === (name === 'Extract')))
        return name === 'Exclude' && by.t === 'none'
          ? { ...without(s), ...(s.o && !by.o && { o: 1 }), ...(s.z && !by.z && { z: 1 }) }
          : s
      }
    }
    if (!at.m) return HOLE
    const found = mods.find(at.m, name)
    if (found) return declared(found, args, at)
    if (args.length !== 1) return HOLE
    // From a package. In a database everything leads to everything else, so a Relation<T> of TypeORM only counts where
    // somebody looks into it.
    if (name === 'Relation') return wanted(at.want) ? same(0) : HOLE
    return /^(Simplify|Prettify|Expand|ReadonlyDeep|DeepReadonly|Immutable)$/.test(name) ? same(0) : HOLE
  }

  // Big types come back again and again, so what has been read in full is kept. But it has to be exactly what we would get
  // if we read it once more. Otherwise a function is asked other things when its file is read alone, after an edit, than
  // when it is read with all the others, and nobody finds its copy. So it is only taken where there is as much room left,
  // and where we are inside of the same types, as far as they come up in there: a type that contains itself is cut short.
  const kept = new Map()
  const tooMuch = new Map()
  const often = (path) => {
    const n = new Map()
    for (const id of path ?? []) n.set(id, (n.get(id) ?? 0) + 1)
    return n
  }
  const fits = (old, at, path) =>
    (old.isCut ? old.left === room - at.depth : at.depth + old.deep <= room) &&
    pairs + old.pairs <= MAX_PAIRS &&
    (!isLast || steps + old.steps <= MAX_STEPS) &&
    old.within.every(([id, n]) => path.get(id) === n) &&
    [...path].every(([id, n]) => !old.met.has(id) || old.within.some(([x, m]) => x === id && m === n))
  function declared(found, args, at) {
    if (args.length || found.nodes[0].typeParameters?.length || wanted(at.want) || at.late)
      return declaration(found, args, at)
    const id = found.m.file + '#' + found.name
    const path = often(at.path)
    if (!kept.has(id)) kept.set(id, [])
    const old = kept.get(id).find((x) => fits(x, at, path))
    if (old) {
      if ((steps += old.steps) > MAX_STEPS) throw TOO_MUCH
      deepest = Math.max(deepest, at.depth + old.deep)
      pairs += old.pairs
      cut += old.isCut
      add(old)
      return old.s
    }
    const place = `${id} ${room - at.depth} ${at.path?.join() ?? ''}`
    if (!isLast && steps + tooMuch.get(place) > MAX_STEPS) throw TOO_MUCH
    const was = { deepest, steps, pairs, cut, met, added }
    deepest = at.depth
    met = new Set([id])
    added = new Set()
    let s
    try {
      s = declaration(found, args, all(at))
    } catch (e) {
      if (e === TOO_MUCH) tooMuch.set(place, steps - was.steps)
      throw e
    }
    const now = {
      s,
      met,
      left: room - at.depth,
      deep: deepest - at.depth,
      steps: steps - was.steps,
      pairs: pairs - was.pairs,
      isCut: cut > was.cut,
      within: [...path].filter(([x]) => met.has(x)),
    }
    if (steps <= MAX_STEPS && pairs <= MAX_PAIRS) kept.get(id).push(now)
    deepest = Math.max(deepest, was.deepest)
    met = was.met
    added = was.added
    add(now)
    return s
  }
  function declaration(found, args, at) {
    const { m, name, nodes } = found
    const id = m.file + '#' + name
    // A type that contains itself: stop at the second visit.
    const visits = at.path?.filter((x) => x === id).length ?? 0
    met.add(id)
    if (visits > 1) return HOLE
    const inside = (n) => {
      const types = new Map()
      n.typeParameters?.forEach((p, i) => {
        const given = args[i] ? shape(args[i], all(at)) : p.default ? null : undefined
        types.set(
          p.name.text,
          given ?? shape(p.default ?? p.constraint, { m, depth: at.depth, path: at.path }),
        )
      })
      return { m, types, depth: at.depth, path: [...(at.path ?? []), id], want: at.want, late: at.late }
    }
    const n = nodes[0]
    if (ts.isTypeAliasDeclaration(n)) return shape(n.type, inside(n))
    if (ts.isEnumDeclaration(n)) return union(enumValues(n).map(([, v]) => enumLit(n, v)))
    if (nodes.every((x) => ts.isInterfaceDeclaration(x) || ts.isClassDeclaration(x))) {
      let s = { t: 'object', p: {} }
      for (const x of nodes) {
        const here = inside(x)
        for (const h of x.heritageClauses ?? [])
          for (const t of h.token === K.ImplementsKeyword ? [] : h.types)
            if (ts.isIdentifier(t.expression)) {
              const fake = ts.factory.createTypeReferenceNode(t.expression.text, t.typeArguments)
              const base = reference(fake, here)
              if (isObj(base)) s = both(s, base)
              else if (base.t === 'error') return base
            }
        const isClass = ts.isClassDeclaration(x)
        const own = isClass ? instance(x, here) : members(x.members, here)
        if (own.t !== 'object') return own
        s = { t: 'object', p: { ...s.p, ...own.p }, ...(isClass && { c: 1 }) }
      }
      return s
    }
    return HOLE
  }
  const enumValues = (n) => {
    let next = 0
    return n.members.map((e) => {
      const i = e.initializer
      const v = i && ts.isStringLiteralLike(i) ? i.text : i && ts.isNumericLiteral(i) ? Number(i.text) : next
      if (typeof v === 'number') next = v + 1
      return [e.name.text ?? '', v]
    })
  }
  // Position.Top and Color.Red may both be 1, but nobody passes one for the other. So a number from an enum carries
  // the names in that enum along, in short: one in VS Code has two hundred of them.
  const enumLit = (n, v) => (typeof v === 'number' ? { ...lit(v), e: md5(enumValues(n).join()) } : lit(v))
  const enumMember = (space, name, at) => {
    const found = mods.find(at.m, space)
    const n = found?.nodes[0]
    if (!n || !ts.isEnumDeclaration(n)) return null
    const hit = enumValues(n).find(([k]) => k === name)
    return hit ? enumLit(n, hit[1]) : null
  }

  function keysOf(node, at) {
    const s = ts.isTypeQueryNode(node) ? valueShape(node.exprName, at) : shape(node, at)
    if (isObj(s) && Object.keys(s.p).length) return union(Object.keys(s.p).map(lit))
    return { t: 'string' }
  }
  function indexed(node, at) {
    const target = ts.isParenthesizedTypeNode(node.objectType) ? node.objectType.type : node.objectType
    const i = node.indexType
    if (ts.isLiteralTypeNode(i) && ts.isStringLiteralLike(i.literal)) {
      const s = member(target, i.literal.text, at)
      if (s) return s
    }
    const s = shape(target, at)
    if (i.kind === K.NumberKeyword) return s.t === 'array' ? s.of : s.t === 'tuple' ? union(s.of) : HOLE
    const keys = names(shape(i, at))
    const hits = (s.t === 'union' ? s.of : [s]).flatMap((x) =>
      isObj(x) ? keys.map((k) => x.p[k]).filter(Boolean) : [],
    )
    return hits.length ? union(hits) : HOLE
  }

  // Element["id"]: reads only that one property, so that big types that point at each other stay readable.
  function member(node, key, at, depth = 0) {
    if (depth > 12) return null
    const next = (n, here = at) => member(n, key, here, depth + 1)
    if (ts.isParenthesizedTypeNode(node)) return next(node.type)
    if (ts.isTypeLiteralNode(node)) return own(node.members, key, at)
    if (ts.isIntersectionTypeNode(node)) {
      const all = node.types.map((t) => next(t)).filter(Boolean)
      return all.length ? all.reduce(both) : null
    }
    if (ts.isUnionTypeNode(node)) {
      const all = node.types.map((t) => next(t))
      return all.every(Boolean) ? union(all) : null
    }
    if (!ts.isTypeReferenceNode(node) || !ts.isIdentifier(node.typeName) || !at.m) return null
    const name = node.typeName.text
    if (/^(Readonly|Partial|Required|NonNullable|Omit|Pick)$/.test(name) && node.typeArguments)
      return next(node.typeArguments[0])
    if (at.types?.has(name) || node.typeArguments?.length) return null
    const found = mods.find(at.m, name)
    const n = found?.nodes[0]
    if (!n) return null
    const there = { m: found.m, types: new Map(), depth: at.depth, path: at.path }
    if (ts.isTypeAliasDeclaration(n) && !n.typeParameters?.length) return next(n.type, there)
    if (!ts.isInterfaceDeclaration(n) || n.typeParameters?.length) return null
    const mine = own(n.members, key, there)
    if (mine) return mine
    // interface AppState extends ElementsState
    for (const h of n.heritageClauses ?? [])
      for (const t of h.types) {
        const base =
          ts.isIdentifier(t.expression) &&
          ts.factory.createTypeReferenceNode(t.expression.text, t.typeArguments)
        const theirs = base && next(base, there)
        if (theirs) return theirs
      }
    return null
  }
  const own = (list, key, at) => {
    const m = list.find(
      (x) => x.name && (ts.isIdentifier(x.name) || ts.isStringLiteral(x.name)) && x.name.text === key,
    )
    if (!m || !ts.isPropertySignature(m)) return null
    const s = shape(m.type, at)
    return m.questionToken ? optional(s) : s
  }

  // typeof X, for constants written out in full.
  function valueShape(expr, at) {
    if (!ts.isIdentifier(expr) || !at.m) return HOLE
    const found = mods.find(at.m, expr.text)
    const n = found?.nodes[0]
    if (!n || !ts.isVariableDeclaration(n) || !n.initializer) return HOLE
    return constant(n.initializer)
  }
  function constant(e) {
    while (ts.isAsExpression(e) || ts.isSatisfiesExpression(e) || ts.isParenthesizedExpression(e))
      e = e.expression
    if (ts.isStringLiteralLike(e)) return lit(e.text)
    if (ts.isNumericLiteral(e)) return lit(Number(e.text))
    if (e.kind === K.TrueKeyword || e.kind === K.FalseKeyword) return lit(e.kind === K.TrueKeyword)
    if (ts.isArrayLiteralExpression(e)) return { t: 'tuple', of: e.elements.map(constant) }
    if (ts.isObjectLiteralExpression(e)) {
      const p = {}
      for (const x of e.properties)
        if (x.name && !ts.isComputedPropertyName(x.name))
          p[x.name.text] = ts.isPropertyAssignment(x) ? constant(x.initializer) : HOLE
      return { t: 'object', p }
    }
    return HOLE
  }

  // z.infer<typeof schema>: reads the schema itself.
  function inferred(node, at) {
    if (!ts.isTypeQueryNode(node) || !ts.isIdentifier(node.exprName)) return HOLE
    const found = mods.find(at.m, node.exprName.text)
    const n = found?.nodes[0]
    if (!n || !ts.isVariableDeclaration(n) || !n.initializer) return HOLE
    return zod(n.initializer, { m: found.m, depth: at.depth, want: at.want })
  }
  function zod(e, at) {
    deepest = Math.max(deepest, at.depth)
    if (++steps > MAX_STEPS && !isLast) throw TOO_MUCH
    if (at.depth > room) cut++
    if (at.depth > room || steps > MAX_STEPS) return HOLE
    if (ts.isIdentifier(e)) {
      const found = mods.find(at.m, e.text)
      const n = found?.nodes[0]
      return n && ts.isVariableDeclaration(n) && n.initializer
        ? zod(n.initializer, { ...at, m: found.m })
        : HOLE
    }
    // User.shape.id
    if (ts.isPropertyAccessExpression(e)) {
      const all = shapeOf(e.expression)
      const s =
        all &&
        zod(all, {
          ...at,
          want: { kids: new Map([[e.name.text, at.want ?? { all: true, kids: new Map() }]]) },
        })
      return (isObj(s) && s.p[e.name.text]) || HOLE
    }
    if (!ts.isCallExpression(e) || !ts.isPropertyAccessExpression(e.expression)) return HOLE
    const { expression: on, name } = e.expression
    const arg = e.arguments[0]
    const isZod = (x) => ts.isIdentifier(x) && /^(z|zod)$/.test(x.text)
    // z.iso.date() is a text, and z.coerce.date() is a date.
    if (ts.isPropertyAccessExpression(on) && isZod(on.expression) && on.name.text === 'iso')
      return { t: 'string' }
    if (
      isZod(on) ||
      (ts.isPropertyAccessExpression(on) && isZod(on.expression) && on.name.text === 'coerce')
    ) {
      if (ZOD_TEXT.test(name.text)) return { t: 'string' }
      if (ZOD_NUMBER.test(name.text)) return { t: 'number' }
      switch (name.text) {
        case 'boolean':
        case 'stringbool':
          return { t: 'boolean' }
        case 'date':
          return { t: 'date' }
        case 'any':
        case 'unknown':
          return { t: 'unknown' }
        case 'null':
          return { t: 'none', z: 1 }
        case 'undefined':
          return { t: 'none', o: 1 }
        case 'literal':
          return arg && ts.isArrayLiteralExpression(arg)
            ? union(arg.elements.map(constant))
            : arg
              ? constant(arg)
              : HOLE
        case 'enum':
        case 'nativeEnum':
          if (arg && ts.isArrayLiteralExpression(arg)) return union(arg.elements.map(constant))
          if (arg && ts.isIdentifier(arg)) {
            const n = at.m && mods.find(at.m, arg.text)?.nodes[0]
            if (n && ts.isEnumDeclaration(n)) return union(enumValues(n).map(([, v]) => enumLit(n, v)))
            const s = valueShape(arg, at)
            return s.t === 'tuple' ? union(s.of) : isObj(s) ? union(Object.values(s.p)) : HOLE
          }
          return HOLE
        case 'array':
          return arg ? { t: 'array', of: item(zod(arg, itemOf(at))) } : HOLE
        case 'record':
          return dictionary(zod(e.arguments[1] ?? arg, all(down(at))))
        case 'tuple':
          return arg && ts.isArrayLiteralExpression(arg)
            ? { t: 'tuple', of: arg.elements.map((x) => zod(x, all(down(at)))) }
            : HOLE
        case 'set':
          return arg ? { t: 'set', of: item(zod(arg, all(down(at)))) } : HOLE
        case 'map':
          return e.arguments[1]
            ? { t: 'map', k: item(zod(arg, all(down(at)))), v: item(zod(e.arguments[1], all(down(at)))) }
            : HOLE
        case 'lazy':
          return arg && ts.isArrowFunction(arg) && !ts.isBlock(arg.body) ? zod(arg.body, at) : HOLE
        case 'preprocess':
          return e.arguments[1] ? zod(e.arguments[1], at) : HOLE
        case 'intersection':
          return e.arguments[1] ? both(zod(arg, all(at)), zod(e.arguments[1], all(at))) : HOLE
        case 'optional':
          return optional(zod(arg, at))
        case 'nullish':
          return { ...zod(arg, at), o: 1, z: 1 }
        case 'nullable':
          return { ...zod(arg, at), z: 1 }
        case 'union':
          return arg && ts.isArrayLiteralExpression(arg) ? union(arg.elements.map((x) => zod(x, at))) : HOLE
        case 'discriminatedUnion': {
          const list = e.arguments[1]
          return list && ts.isArrayLiteralExpression(list)
            ? union(list.elements.map((x) => zod(x, at)))
            : HOLE
        }
        case 'object':
        case 'strictObject':
        case 'looseObject':
          return arg ? zodProps(arg, at) : HOLE
      }
      return HOLE
    }
    const base = zod(on, name.text === 'array' ? itemOf(at) : at)
    switch (name.text) {
      case 'optional':
      case 'nullish':
        return { ...base, o: 1, ...(name.text === 'nullish' && { z: 1 }) }
      case 'nullable':
        return { ...base, z: 1 }
      case 'default':
      case 'catch':
        return without(base)
      case 'array':
        return { t: 'array', of: item(base) }
      case 'partial':
      case 'deepPartial':
        return mapProps(base, (k, v) => [k, optional(v)])
      case 'required':
        return mapProps(base, (k, v) => [k, required(v)])
      case 'unwrap':
        return without(base)
      case 'keyof':
        return isObj(base) ? union(Object.keys(base.p).map(lit)) : HOLE
      case 'or':
        return arg ? union([base, zod(arg, at)]) : HOLE
      case 'and':
        return arg ? both(base, zod(arg, at)) : HOLE
      case 'extend':
      case 'safeExtend':
      case 'merge': {
        const more = arg && ts.isObjectLiteralExpression(arg) ? zodProps(arg, at) : arg ? zod(arg, at) : HOLE
        return isObj(base) && isObj(more) ? { t: 'object', p: { ...base.p, ...more.p } } : HOLE
      }
      case 'pick':
      case 'omit': {
        const keys = new Set(
          arg && ts.isObjectLiteralExpression(arg) ? arg.properties.map((x) => x.name?.text) : [],
        )
        return mapProps(base, (k, v) => (keys.has(k) === (name.text === 'pick') ? [k, v] : null))
      }
      case 'pipe':
        return arg ? zod(arg, at) : HOLE
      case 'transform':
        return HOLE
    }
    return base
  }
  const shapeOf = (e) => (ts.isPropertyAccessExpression(e) && e.name.text === 'shape' ? e.expression : null)
  const zodProps = (o, at) => {
    if (!ts.isObjectLiteralExpression(o)) return HOLE
    const p = {}
    const kids = wanted(at.want)
    for (const x of o.properties) {
      // z.object({ ...User.shape, role: Role })
      const all = ts.isSpreadAssignment(x) && shapeOf(x.expression)
      if (all) Object.assign(p, zod(all, at).p)
      const name = x.name && !ts.isComputedPropertyName(x.name) ? x.name.text : null
      if (name === null || (kids && !kids.has(name))) continue
      const inside = { ...down(at), want: kids?.get(name) }
      if (ts.isPropertyAssignment(x)) p[name] = zod(x.initializer, inside)
      else if (ts.isShorthandPropertyAssignment(x)) p[name] = zod(x.name, inside)
    }
    return { t: 'object', p }
  }
  const itemOf = (at) => ({ ...down(at), want: at.want?.calls ? undefined : wanted(at.want)?.get('[]') })

  // want: from readsOf() in reads.mjs, what of it the function reads.
  const read = (node, m, typeParameters, want) => {
    steps = pairs = deepest = 0
    const types = new Map()
    typeParameters?.forEach((p) =>
      types.set(p.name.text, p.constraint ? shape(p.constraint, { m, depth: 1 }) : { t: 'unknown' }),
    )
    const s = shape(node, { m, types, depth: 0, want })
    return s.t === 'never' ? HOLE : s
  }
  return (...what) => {
    for (room of ROOMS) {
      isLast = room === ROOMS.at(-1) // then with holes in it
      met = new Set()
      added = new Set()
      try {
        return read(...what)
      } catch (e) {
        if (e !== TOO_MUCH) throw e
      }
    }
  }
}

// Too much of it to make up. Then whatever lies deepest is a hole, and whoever gets that far is not asked about it. Things
// that a class makes tend to know everybody else, so those go first.
export function within(s, most) {
  for (let deep = 9; deep && size(s) > most; deep--) {
    const x = shallow(s, deep)
    if (size(x) <= most) return x
  }
  return size(s) > most ? HOLE : s
}
const cuts = new WeakMap() // shapes share their parts, see size() in shapes.mjs
function shallow(s, deep) {
  if (!s.p && !s.of && !s.r && !s.v?.t) return s
  if (!cuts.has(s)) cuts.set(s, [])
  return (cuts.get(s)[Math.max(0, deep)] ??= cutAt(s, deep))
}
function cutAt(s, deep) {
  if (s.t === 'union') return { ...s, of: s.of.map((x) => shallow(x, deep)) }
  if (s.t === 'fn') return { ...s, r: deep > 1 ? shallow(s.r, deep - 1) : { t: 'none', o: 1, l: 1 } }
  if (deep < 1) return { ...HOLE, ...(s.o && { o: 1 }), ...(s.z && { z: 1 }) }
  const next = (x) => shallow(x, deep - (x.c ? 3 : 1))
  return {
    ...s,
    ...(s.of && { of: Array.isArray(s.of) ? s.of.map(next) : next(s.of) }),
    ...(s.k && { k: next(s.k) }),
    ...(s.v?.t && { v: next(s.v) }),
    ...(s.p && { p: Object.fromEntries(Object.entries(s.p).map(([k, x]) => [k, next(x)])) }),
  }
}
