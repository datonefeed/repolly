// What code hopes to find in a value nobody described: typeof x.name === 'string' && Array.isArray(x.tags) asks for
// { name: 'x', tags: ['x'] }. A check like that says no to everything until every part of the value is right, so two
// different checks look the same until they get something that fits.
import ts from 'typescript'
import { NOW } from '../engine/values.mjs'

const K = ts.SyntaxKind
const EQUALS = new Set([
  K.EqualsEqualsToken,
  K.EqualsEqualsEqualsToken,
  K.ExclamationEqualsToken,
  K.ExclamationEqualsEqualsToken,
])
const TEXT =
  /^(trim|trimStart|trimEnd|split|replace|replaceAll|toLowerCase|toUpperCase|charAt|charCodeAt|codePointAt|substring|startsWith|endsWith|padStart|padEnd|localeCompare|match|matchAll)$/
const LIST =
  /^(map|filter|forEach|reduce|push|join|some|every|find|findIndex|findLast|flatMap|flat|sort|toSorted|entries)$/
const DATE =
  /^(getTime|toISOString|toDateString|get(UTC)?(FullYear|Month|Date|Day|Hours|Minutes|Seconds|Milliseconds))$/
const PLAIN =
  /^(length|toString|includes|indexOf|slice|at|concat|valueOf|has|get|keys|values|then|catch|test|exec)$/
const INSTANCES = { Date: 'date', Error: 'error', Map: 'map', Set: 'set', Array: 'array', RegExp: 'regexp' }
// isString(x.id), isNonEmptyArray(x.list)
const byName = (name) =>
  /^(is|assert|expect|has)/i.test(name)
    ? (/(string|text)/i.exec(name) && 'string') ||
      (/(number|integer|finite)/i.exec(name) && 'number') ||
      (/bool/i.exec(name) && 'boolean') ||
      (/(array|list)/i.exec(name) && 'array') ||
      (/(function|callable)/i.exec(name) && 'function') ||
      (/(object|record|dict)/i.exec(name) && 'object') ||
      null
    : null

const branch = () => ({ kinds: new Set(), values: new Set(), items: new Set(), kids: new Map() })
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
const literal = (x) =>
  ts.isStringLiteralLike(x)
    ? x.text
    : ts.isNumericLiteral(x)
      ? Number(x.text)
      : x.kind === K.TrueKeyword || x.kind === K.FalseKeyword
        ? x.kind === K.TrueKeyword
        : undefined

// What is in a table: new Set(['a', 'b']), ['a', 'b'] as const, or the keys of { a: 1, b: 2 }. Null if it is none.
// from.value(x) says what Kind.Image is, and from.table(name) what is in another table.
export function listed(x, from) {
  x = bare(x)
  const one = (e) => literal(bare(e)) ?? from?.value(e)
  const known = (list) =>
    list
      .flatMap((e) => (e && ts.isSpreadElement(e) ? (listed(e.expression, from) ?? []) : [e && one(e)]))
      .filter((v) => v !== undefined)
  if (ts.isIdentifier(x)) return from?.table(x.text) ?? null
  if (ts.isArrayLiteralExpression(x)) return known([...x.elements])
  if (ts.isObjectLiteralExpression(x))
    return x.properties.flatMap((p) =>
      p.name && (ts.isIdentifier(p.name) || ts.isStringLiteralLike(p.name)) ? [p.name.text] : [],
    )
  const [first] = x.arguments ?? []
  if (!first) return null
  const by = x.expression.getText()
  if (ts.isCallExpression(x)) {
    if (by === 'Object.freeze' || by === 'Object.keys') return listed(first, from)
    return by === 'Object.values' && ts.isIdentifier(bare(first))
      ? (from?.values(bare(first).text) ?? null)
      : null
  }
  if (!ts.isNewExpression(x)) return null
  const all = bare(first)
  if (by === 'Set') return listed(all, from)
  return by === 'Map' && ts.isArrayLiteralExpression(all)
    ? known(all.elements.map((e) => bare(e).elements?.[0]))
    : null
}

// The reader wants to see every node of a function. isOuter(name) says whether a name comes from outside of it, and
// helper(name) finds a function from the repo: { params, body, isOuter, helper }. helper.table(name) is what is listed in
// a constant, and helper.value(x) what Kind.Image or LIMIT stands for.
//
// Code often takes one thing or the other: Array.isArray(x) ? x[0] : x. Hence two trees, one for each way.
export function expectations() {
  const [one, two] = [plant(), plant()]
  return {
    reader: (isOuter, helper) => {
      const [a, b] = [one, two].map(({ at }, i) => read(at, isOuter, i === 1, helper, { left: 40 }).see)
      return (x) => (a(x), b(x))
    },
    trees: () =>
      JSON.stringify(one.plain()) === JSON.stringify(two.plain())
        ? [one.plain()]
        : [one.plain(), two.plain()],
  }
}
function plant() {
  const tree = branch()
  let size = 0
  const at = (path) => {
    let b = tree
    for (const key of path) {
      if (!b.kids.has(key)) {
        if (++size > 60) return branch()
        b.kids.set(key, branch())
      }
      b = b.kids.get(key)
    }
    return b
  }
  const plain = (b) => ({
    ...(b.kinds.size && { k: [...b.kinds] }),
    ...(b.values.size && { v: [...b.values].slice(0, 24) }),
    ...(b.items.size && b.kinds.has('array') && { i: [...b.items].slice(0, 6) }),
    ...(b.size <= 12 && { n: b.size }),
    ...(b.kids.size && { p: Object.fromEntries([...b.kids].map(([key, x]) => [key, plain(x)])) }),
  })
  return { at, plain: () => plain(tree) }
}

function read(at, isOuter, other, helper, budget, depth = 0) {
  const said = (x) => literal(x) ?? helper.value?.(x)
  const alias = new Map() // const meta = x.meta: then meta.id is x.meta.id
  const keys = new Set() // for (const key in x): then x[key] is any of the values in x
  const texts = new Map() // has(x, 'id') hands on a text: then x[key] is x.id
  // isPoint(x.start): what isPoint hopes for is what x.start should be. Gives the path of what comes back.
  const enter = (f, paths) => {
    if (!f || depth > 2 || budget.left-- < 1) return null
    const inner = read(at, f.isOuter, other, f.helper, budget, depth + 1)
    for (const [i, p] of f.params.entries()) inner.bind(p.name, paths[i])
    let back = null
    const go = (x, own) => {
      if (ts.isTypeNode(x)) return
      inner.see(x)
      if (own && ts.isReturnStatement(x) && x.expression) back ??= inner.pathOf(x.expression)
      ts.forEachChild(x, (y) => go(y, own && !ts.isFunctionLike(y)))
    }
    go(f.body, true)
    return back ?? (ts.isBlock(f.body) ? null : inner.pathOf(f.body))
  }
  // recordIn(x, 'data') is x.data, when that is what recordIn hands back.
  const entered = new Map()
  const own = new Map() // const named = (e) => e?.name === 'TimeoutError', inside of the function
  const through = (call) => {
    if (!entered.has(call)) {
      entered.set(call, null)
      const paths = call.arguments.map(
        (a) => literal(a) ?? pathOf(a) ?? (ts.isIdentifier(bare(a)) ? null : []),
      )
      const { text } = call.expression
      entered.set(call, enter(own.get(text) ?? helper(text), paths))
    }
    return entered.get(call)
  }
  const keyOf = (x) =>
    ts.isStringLiteralLike(x) ? x.text : ts.isIdentifier(x) ? texts.get(x.text) : undefined
  // Object.values(x): 'values' and x
  const allOf = (x) => {
    const f = ts.isCallExpression(x) && x.arguments[0] && x.expression
    return f &&
      ts.isPropertyAccessExpression(f) &&
      f.expression.getText() === 'Object' &&
      /^(keys|values|entries)$/.test(f.name.text)
      ? [f.name.text, x.arguments[0]]
      : null
  }
  // Where the items of a list are. {} stands for any value in an object, and {=} for its key and the value.
  const itemsOf = (x) => {
    const all = allOf(bare(x))
    const path = pathOf(all ? all[1] : x)
    return path && [...path, { keys: '{-}', values: '{}', entries: '{=}' }[all?.[0]] ?? '[]']
  }
  // x.a.b gives ['a', 'b'], x gives []. Null for anything that does not start with a local name.
  const pathOf = (x) => {
    x = bare(x)
    if (ts.isIdentifier(x)) return alias.get(x.text) ?? (isOuter(x.text) || x.text in globalThis ? null : [])
    if (ts.isPropertyAccessExpression(x)) {
      if (x.name.text === 'length') return null // comes with the list or the text
      const up = pathOf(x.expression)
      return up && up.length < 5 ? [...up, x.name.text] : null
    }
    if (ts.isElementAccessExpression(x)) {
      const up = pathOf(x.expression)
      const key = x.argumentExpression
      if (!up || up.length > 4) return null
      if (up.at(-1) === '{=}') return key.text === '1' ? [...up.slice(0, -1), '{}'] : null
      if (ts.isNumericLiteral(key) && Number(key.text) < 12) return [...up, '#' + key.text]
      return [...up, keyOf(key) ?? (ts.isIdentifier(key) && keys.has(key.text) ? '{}' : '[]')]
    }
    // What is in there is asked about as JSON, see parsed in probes.mjs.
    if (ts.isCallExpression(x) && x.expression.getText() === 'JSON.parse') return []
    if (ts.isCallExpression(x) && x.expression.getText() === 'Reflect.get') {
      const [on, key] = x.arguments
      const up = on && key && ts.isStringLiteralLike(key) && pathOf(on)
      return up && up.length < 5 ? [...up, key.text] : null
    }
    if (ts.isCallExpression(x) && ts.isIdentifier(x.expression)) {
      const path = through(x)
      return path?.length ? path : null
    }
    const both = ts.isConditionalExpression(x)
      ? [x.whenTrue, x.whenFalse]
      : ts.isBinaryExpression(x) && /^(\?\?|\|\|)$/.test(x.operatorToken.getText())
        ? [x.left, x.right]
        : null
    if (both) return pathOf(both[other ? 1 : 0]) ?? pathOf(both[other ? 0 : 1])
    return null
  }
  // KINDS.has(x.kind): then x.kind should be one of them.
  const oneOf = (table, what) => {
    const path = pathOf(what)
    if (!path?.length) return
    const on = bare(table)
    const list = ts.isIdentifier(on) && !isOuter(on.text) ? null : listed(on, helper)
    for (const v of list?.slice(0, 12) ?? []) at(path).values.add(v)
  }
  const note = (x, kind) => {
    const path = pathOf(x)
    if (path?.length || (path && /^(error|function)$/.test(kind))) at(path).kinds.add(kind)
  }
  const pattern = (p, path) => {
    if (path.at(-1) === '{-}') return void (ts.isIdentifier(p) && keys.add(p.text))
    if (ts.isIdentifier(p)) return void (path.length && alias.set(p.text, path))
    if (path.length > 4) return
    if (path.at(-1) === '{=}') {
      const [key, value] = p.elements
      if (key?.name) pattern(key.name, ['{-}'])
      if (value?.name) pattern(value.name, [...path.slice(0, -1), '{}'])
      return
    }
    for (const e of p.elements) {
      if (!ts.isBindingElement(e) || e.dotDotDotToken) continue
      const key = ts.isArrayBindingPattern(p) ? '[]' : (e.propertyName ?? e.name)
      if (key === '[]') pattern(e.name, [...path, '[]'])
      else if (ts.isIdentifier(key) || ts.isStringLiteral(key)) {
        at([...path, key.text])
        pattern(e.name, [...path, key.text])
      }
    }
  }
  const see = (x) => {
    const f = ts.isVariableDeclaration(x) && x.initializer
    if (f && ts.isIdentifier(x.name) && (ts.isArrowFunction(f) || ts.isFunctionExpression(f)))
      own.set(x.name.text, { params: f.parameters, body: f.body, isOuter, helper })
    if (ts.isVariableDeclaration(x) && x.initializer) {
      const path = pathOf(x.initializer)
      if (path) pattern(x.name, path)
    } else if (ts.isParameter(x) && !ts.isIdentifier(x.name)) pattern(x.name, [])
    else if (ts.isForOfStatement(x) && ts.isVariableDeclarationList(x.initializer)) {
      const path = itemsOf(x.expression)
      if (path) pattern(x.initializer.declarations[0].name, path)
    } else if (ts.isForInStatement(x) && ts.isVariableDeclarationList(x.initializer))
      pattern(x.initializer.declarations[0].name, ['{-}'])
    else if (ts.isBinaryExpression(x)) {
      const { left, right } = x
      const op = x.operatorToken.kind
      // if (Array.isArray(x)) x = x[0]
      if (op === K.EqualsToken && other && ts.isIdentifier(left) && !isOuter(left.text)) {
        const path = pathOf(right)
        if (path?.length) alias.set(left.text, path)
      }
      if (EQUALS.has(op))
        for (const [a, b] of [
          [bare(left), right],
          [bare(right), left],
        ]) {
          const value = said(b)
          if (value === undefined) continue
          const list = ts.isPropertyAccessExpression(a) && a.name.text === 'length' && pathOf(a.expression)
          if (list && Number.isInteger(value)) at(list).size ??= value
          if (ts.isTypeOfExpression(a)) note(a.expression, value)
          else if (pathOf(a)?.length) at(pathOf(a)).values.add(value)
        }
      else if (op === K.InKeyword && keyOf(left) !== undefined) {
        const path = pathOf(right)
        if (path) at([...path, keyOf(left)])
      } else if (op === K.InKeyword) oneOf(right, left)
      else if (op === K.InstanceOfKeyword && ts.isIdentifier(right) && INSTANCES[right.text])
        note(left, INSTANCES[right.text])
    } else if (ts.isSwitchStatement(x)) {
      const path = pathOf(x.expression)
      if (path?.length)
        for (const c of x.caseBlock.clauses) {
          const value = ts.isCaseClause(c) ? said(c.expression) : undefined
          if (value !== undefined) at(path).values.add(value)
        }
    } else if (ts.isCallExpression(x)) {
      const f = x.expression
      const name = ts.isIdentifier(f) ? f.text : ts.isPropertyAccessExpression(f) ? f.name.text : ''
      const [first, second] = x.arguments
      if (first && byName(name)) note(first, byName(name))
      if (/^(hasOwn|has|hasOwnProperty)$/.test(name)) {
        const [on, key] = second ? [first, second] : [f.expression, first]
        const path = on && key && keyOf(key) !== undefined && pathOf(on)
        if (path) at([...path, keyOf(key)])
      }
      if (ts.isIdentifier(f)) through(x)
      if (second && name === 'hasOwn') oneOf(first, second)
      if (ts.isPropertyAccessExpression(f)) {
        if (first && /^(has|includes|indexOf|get|hasOwnProperty)$/.test(name)) oneOf(f.expression, first)
        const path = pathOf(f.expression)
        // Object.keys(x).includes('json')
        const [what, on] = allOf(bare(f.expression)) ?? []
        const key = what === 'keys' && /^(includes|indexOf)$/.test(name) && first && keyOf(first)
        if (key !== undefined && key !== false && pathOf(on)) at([...pathOf(on), key])
        const items = LIST.test(name) && itemsOf(f.expression)
        if (items) {
          if (path?.length) at(path).kinds.add('array')
          const each = first && (ts.isArrowFunction(first) || ts.isFunctionExpression(first)) ? first : null
          const item = each?.parameters[name === 'reduce' ? 1 : 0]
          if (item) pattern(item.name, items)
          if (first && ts.isIdentifier(first))
            enter(helper(first.text), name === 'reduce' ? [null, items] : [items])
        } else if (path?.length && TEXT.test(name)) at(path).kinds.add('string')
        else if (path?.length && DATE.test(name)) at(path).kinds.add('date')
        else if (path?.length && name === 'includes' && first && literal(first) !== undefined)
          at(path).items.add(literal(first))
        else if (path && !PLAIN.test(name) && !TEXT.test(name)) at([...path, name]).kinds.add('function')
      }
    }
    if (ts.isElementAccessExpression(x)) oneOf(x.expression, x.argumentExpression)
    if (
      (ts.isPropertyAccessExpression(x) || ts.isElementAccessExpression(x)) &&
      !(ts.isCallExpression(x.parent) && x.parent.expression === x) &&
      !(ts.isPropertyAccessExpression(x.parent) && x.parent.expression === x)
    ) {
      const path = pathOf(ts.isPropertyAccessExpression(x) && x.name.text === 'length' ? x.expression : x)
      if (path?.length && !PLAIN.test(path.at(-1))) at(path)
    }
  }
  // What a parameter stands for: a path, or a text or number that was written down there.
  const bind = (name, to) => {
    if (Array.isArray(to)) pattern(name, to)
    else if (typeof to === 'string' && ts.isIdentifier(name)) texts.set(name.text, to)
  }
  return { see, bind, pathOf }
}

const ORDINARY = {
  string: 'x',
  number: 5,
  boolean: true,
  function: { $fn: 1 },
  object: { a: 1 },
  array: ['x'],
  date: { $date: NOW },
  error: { $err: { message: 'x' } },
  map: { $map: 1 },
  set: { $set: 1 },
  regexp: { $re: 1 },
  bigint: { $big: 1 },
  symbol: { $sym: 1 },
}
// e instanceof Error && e.code === 'ENOENT' wants an error with a code.
const asError = (v) => (isPlain(v) ? dressed(v)[0] : v)
// The value the code hopes for. rest: what to put where it does not say.
function build(b, rest) {
  if (b.p) {
    const { '[]': item, '{}': value, ...named } = b.p
    const spots = Object.keys(named).flatMap((k) => (k.startsWith('#') ? [Number(k.slice(1)) + 1] : []))
    if (b.i && !item?.p && !spots.length) return b.i
    if (item || spots.length) {
      const each = item ? build(item, rest) : rest
      return Array.from({ length: Math.max(1, b.n ?? 1, ...spots) }, (_, i) =>
        named['#' + i] ? build(named['#' + i], rest) : each,
      )
    }
    if (value) named.a ??= value
    const parts = Object.fromEntries(Object.entries(named).map(([key, x]) => [key, build(x, rest)]))
    return b.k?.includes('error') ? asError(parts) : parts
  }
  if (b.v) return b.v[0]
  if (b.i) return b.i
  const kind = b.k?.find((k) => Object.hasOwn(ORDINARY, k))
  return kind ? ORDINARY[kind] : rest
}
// Every place in the tree that holds a plain value: [path, branch].
const place = (key) =>
  key === '[]' ? 0 : key === '{}' ? 'a' : /^#\d+$/.test(key) ? Number(key.slice(1)) : key
function leaves(b, path = [], out = []) {
  for (const [key, x] of Object.entries(b.p ?? {})) {
    const here = [...path, place(key)]
    out.push([here, x])
    leaves(x, here, out)
  }
  return out
}
const change = (value, path, how) => {
  const copy = structuredClone(value)
  let on = copy?.$err ?? copy
  for (const key of path.slice(0, -1)) {
    if (!on || typeof on !== 'object') return null
    on = on[key]?.$err ?? on[key]
  }
  if (!on || typeof on !== 'object' || !Object.hasOwn(on, path.at(-1))) return null
  if (Array.isArray(on) && path.at(-1) === 'length') return null
  how(on, path.at(-1))
  return copy
}

// A type often leaves a part open: { meta: unknown }. The code knows more about it, so the shape gets values that
// would do there: h.
export function graft(s, tree, depth = 0) {
  if (!tree || depth > 6) return s
  if (s.t === 'unknown' || s.t === 'record') {
    if (!depth) return s // that is what musts() is for
    const { full, all, odd } = hopes(tree)
    const h = [full, ...(s.t === 'unknown' ? odd : []), ...all].filter(
      (v) => v !== null && (s.t === 'unknown' || (typeof v === 'object' && !Array.isArray(v))),
    )
    if (h.length) return { ...s, h: [...(s.h ?? []), ...h].slice(0, 40) }
    const plain = build(tree, null)
    return plain === null || s.t === 'record' ? s : { ...s, h: [plain, ...(tree.v?.slice(1, 12) ?? [])] }
  }
  const down = (x, key) => graft(x, tree.p?.[key], depth + 1)
  if (s.t === 'object')
    return { ...s, p: Object.fromEntries(Object.entries(s.p).map(([k, x]) => [k, down(x, k)])) }
  if (s.t === 'array') return { ...s, of: down(s.of, tree.p?.['[]'] ? '[]' : '#0') }
  if (s.t === 'tuple') return { ...s, of: s.of.map((x, i) => down(x, '#' + i)) }
  if (s.t === 'dict') return { ...s, of: down(s.of, '{}') }
  if (s.t === 'union') return { ...s, of: s.of.map((x) => graft(x, tree, depth)) }
  return s
}

const isPlain = (v) =>
  v !== null && typeof v === 'object' && !Array.isArray(v) && !Object.keys(v)[0]?.startsWith('$')
// All the parts are there, but on an error, on an instance of some class, on an object that has no parent, or on a
// function, when the code thinks of one: typeof x === 'object' || typeof x === 'function'.
const dressed = (v, kinds) => [
  { $err: { message: 'x', ...v } },
  { $foo: v },
  { $bare: v },
  ...(kinds?.includes('function') ? [{ $call: v }] : []),
]
// { full, all, odd }: a value with everything in its place, and the same with one thing missing, wrong, or of another
// kind. odd: the same as something that is no plain object.
// nan: the code knows about NaN, so that is one more thing a number could be.
export function hopes(tree, nan) {
  if (!tree.p) return { full: null, all: [], odd: [] }
  const full = build(tree, 'x')
  const all = [full]
  for (const rest of [5, true, ['x'], { a: 1 }, { $fn: 1 }, null]) all.push(build(tree, rest))
  // One more than there should be: every single one of them is right.
  const longer = (list) => [...list, list.at(-1)]
  if (Array.isArray(full)) all.push(longer(full))
  for (const [path, b] of leaves(tree).slice(0, 40)) {
    all.push(change(full, path, (on, key) => Array.isArray(on[key]) && (on[key] = longer(on[key]))))
    all.push(change(full, path, (on, key) => (Array.isArray(on) ? on.splice(key, 1) : delete on[key])))
    for (const v of [
      'x',
      5,
      '5',
      ...(nan && b.k?.includes('number') ? [{ $nan: 1 }] : []),
      null,
      '',
      false,
      ...(b.p ? [b.p['[]'] ? [] : {}] : []),
      ...(b.v?.slice(1) ?? []),
    ])
      all.push(change(full, path, (on, key) => (on[key] = v)))
  }
  // And the same as something that is no error.
  if (full?.$err) {
    const { message: _, ...parts } = full.$err
    all.push(tree.p.message ? full.$err : parts)
  }
  const seen = new Set()
  return {
    full,
    odd: isPlain(full) ? dressed(full, tree.k) : [],
    all: all.filter((v) => v !== null && !seen.has(JSON.stringify(v)) && seen.add(JSON.stringify(v))),
  }
}
