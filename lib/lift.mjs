// A method is a function as well. The object it belongs to is only one more thing that it takes:
//   class Cart { total(rate: number) { return this.price * rate } }
// becomes, at the end of its file and for our eyes only,
//   function Cart·total(self: { price: number }, rate: number) { return self.price * rate }
// So it can meet a function that somebody has written without a class. The same goes for a function inside another one, as
// long as it takes nothing from around it.
import ts from 'typescript'

const K = ts.SyntaxKind
// A letter that looks like a dot, and that nobody has on the keyboard.
export const DOT = '\ua78f'
const DEFAULT = `default${DOT}export`
// What the object it belongs to is called in there. Some have a self of their own: let self = this, or the one of the browser.
const SELF = ['self', 'self' + DOT]
export const isSelf = (name) => SELF.includes(name)
const selfIn = (node, src) => SELF[/(?<![\w$.])self(?![\w$])/.test(textOf(node, src)) ? 1 : 0]
export const shown = (name) => (name === DEFAULT ? 'default' : name.replaceAll(DOT, '.'))
// What it is called in its file: Cart.total is a name for people.
export const keyOf = (f) => f.key ?? f.name
// A method, or a function inside of something else. Nobody can import that.
export const isInside = (f) => Boolean(f.key?.includes(DOT)) && f.key !== DEFAULT

const textOf = (n, src) => (n ? n.getText(src) : '')
const isTyped = (src) => !/\.[cm]?jsx?$/.test(src.fileName)
const nameOf = (n) =>
  !n
    ? null
    : ts.isIdentifier(n) || ts.isStringLiteralLike(n)
      ? /^[\p{ID_Start}$_][\p{ID_Continue}$]*$/u.test(n.text) && n.text
      : ts.isPrivateIdentifier(n)
        ? (taken.has(n.text.slice(1)) ? '_' : '') + n.text.slice(1)
        : null
// #rows is called rows, so that it meets those of others. Not with a get rows() next to it.
let taken = new Set()
const has = (n, kind) => Boolean(n.modifiers?.some((m) => m.kind === kind))
const isAlone = (n) => ts.isFunctionDeclaration(n) || ts.isFunctionExpression(n) || ts.isClassLike(n)
// Inside of these "this" is something else. { total: this.total } is not among them, and { total() { return this.x } } is.
const startsAnew = (n) => isAlone(n) || ts.isMethodDeclaration(n) || ts.isAccessor(n)
// Except for what is worked out on the spot: { [this.key]() { … } } and class extends this.Base { … }
const isWorkedOut = (n, x) => (x === n.name && ts.isComputedPropertyName(x)) || ts.isHeritageClause(x)
const plain = (x) => {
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
// readonly kind = 'agent', KIND or Kind.Agent. Two classes with another word there do not say the same, however alike their
// methods look. See STILL in types.mjs.
export const STILL = 'Repolly\ua78fStill'
function fixedType(x) {
  x = plain(x)
  if (!x) return null
  if (ts.isStringLiteralLike(x)) return JSON.stringify(x.text)
  if (ts.isNumericLiteral(x)) return x.text
  if (x.kind === K.TrueKeyword || x.kind === K.FalseKeyword) return String(x.kind === K.TrueKeyword)
  if (ts.isIdentifier(x)) return x.text === 'undefined' ? null : `${STILL}<typeof ${x.text}>`
  return ts.isPropertyAccessExpression(x) && ts.isIdentifier(x.expression) && ts.isIdentifier(x.name)
    ? `${STILL}<typeof ${x.expression.text}.${x.name.text}>`
    : null
}
// What a field holds when nobody has written it down: private rows = [], private byId = new Map<string, Row>()
function typeOfValue(x, src) {
  x = plain(x)
  if (!x) return 'any'
  if (ts.isStringLiteralLike(x) || ts.isTemplateExpression(x)) return 'string'
  if (ts.isNumericLiteral(x) || (ts.isPrefixUnaryExpression(x) && ts.isNumericLiteral(x.operand)))
    return 'number'
  if (x.kind === K.TrueKeyword || x.kind === K.FalseKeyword) return 'boolean'
  if (ts.isArrayLiteralExpression(x)) return 'any[]'
  if (ts.isNewExpression(x) && ts.isIdentifier(x.expression) && /^(Map|Set|Date)$/.test(x.expression.text)) {
    const kinds = x.typeArguments?.map((t) => t.getText(src)) ?? []
    return x.expression.text === 'Date'
      ? 'Date'
      : `${x.expression.text}<${kinds.length ? kinds : x.expression.text === 'Map' ? 'any, any' : 'any'}>`
  }
  return 'any'
}

// /** @type {Set<Module>} */ this.seen = new Set(): a set of anything, because a comment can name what is not there.
const OWN =
  /^(string|number|boolean|any|unknown|null|undefined|Set|Map|Array|ReadonlyArray|Date|Record|RegExp|Uint8Array)$/
function noted(n, src) {
  const type = ts.getJSDocType(n)
  const text = type && textOf(type, src)
  if (!text || /[^\w<>,\s|[\].]/.test(text)) return null
  const plain = text.replace(/[a-z_$][\w$.]*(?=\s*<)?/gi, (x) => (OWN.test(x) ? x : 'any'))
  return /any\s*</.test(plain) ? null : plain
}

// The members of a class: what it has, and what it can do.
function membersOf(cls, src) {
  taken = new Set(cls.members.flatMap((m) => (m.name && ts.isIdentifier(m.name) ? [m.name.text] : [])))
  const fields = new Map() // name -> its type, as text
  const methods = new Map() // name -> { node, body, kind }
  const others = new Map() // what has no body here -> its type
  const isJs = !isTyped(src)
  for (const m of cls.members) {
    const still = has(m, K.StaticKeyword)
    if (ts.isConstructorDeclaration(m)) {
      for (const p of m.parameters)
        if (ts.isParameterPropertyDeclaration(p, m))
          fields.set(p.name.text, {
            type: p.type ? textOf(p.type, src) : typeOfValue(p.initializer, src),
            opt: Boolean(p.questionToken),
          })
      if (!isJs) continue
      const walk = (n) => {
        if (
          ts.isBinaryExpression(n) &&
          n.operatorToken.kind === K.EqualsToken &&
          ts.isPropertyAccessExpression(n.left) &&
          n.left.expression.kind === K.ThisKeyword &&
          !fields.has(nameOf(n.left.name))
        )
          fields.set(nameOf(n.left.name) || n.left.name.text, {
            type: noted(n.parent, src) ?? typeOfValue(n.right, src),
          })
        if (!isAlone(n)) ts.forEachChild(n, walk)
      }
      if (m.body) walk(m.body)
      continue
    }
    const name = nameOf(m.name)
    if (!name) continue
    if (ts.isPropertyDeclaration(m)) {
      const value = plain(m.initializer)
      if (value && (ts.isArrowFunction(value) || ts.isFunctionExpression(value)) && !has(m, K.DeclareKeyword))
        methods.set((still ? 'static ' : '') + name, { node: value, at: m, name, still })
      else if (!still)
        fields.set(name, {
          type:
            (has(m, K.ReadonlyKeyword) && fixedType(m.initializer)) ||
            (m.type ? textOf(m.type, src) : (noted(m, src) ?? typeOfValue(m.initializer, src))),
          opt: Boolean(m.questionToken),
        })
    } else if (ts.isMethodDeclaration(m) || ts.isAccessor(m)) {
      const kind = ts.isGetAccessor(m) ? 'get ' : ts.isSetAccessor(m) ? 'set ' : ''
      if (m.body) methods.set((still ? 'static ' : '') + kind + name, { node: m, at: m, name, still, kind })
      else if (!still && !methods.has(name) && ts.isMethodDeclaration(m))
        others.set(name, {
          type: `(${m.parameters.map((p) => textOf(p, src)).join(', ')}) => ${m.type ? textOf(m.type, src) : 'any'}`,
          opt: Boolean(m.questionToken),
        })
    }
  }
  return { fields, methods, others }
}

function ofClass(cls, name, src, out) {
  const { fields, methods, others } = membersOf(cls, src)
  const typed = isTyped(src)
  // What every method does with "this": [fields it needs, methods it calls], or null for one that cannot leave its class.
  const known = new Map()
  const look = (key) => {
    if (known.has(key)) return known.get(key)
    const { node, still } = methods.get(key)
    const me = selfIn(node, src)
    const it = { me, edits: [], needs: new Set(), calls: new Set(), whole: false, bad: false }
    known.set(key, it)
    if (node.asteriskToken) it.bad = true
    const same = sameAsThis(node) // const that = this
    // Gives nothing back: forEachChild stops at the first one that does.
    const edit = (from, to, text) => void it.edits.push([from, to, text])
    const isMine = (x, own) =>
      Boolean(x) && ((x.kind === K.ThisKeyword && own) || (ts.isIdentifier(x) && same.has(x.text)))
    const self = (n) => {
      const p = n.parent
      const name = ts.isPropertyAccessExpression(p) && p.expression === n ? nameOf(p.name) : null
      if (still) return void (it.bad = true) // this is the class itself
      if (name === null || name === false) {
        // const that = this: whoever says "that" later on means this one as well.
        if (ts.isVariableDeclaration(p) && same.has(p.name.text)) return edit(n.getStart(src), n.end, 'null')
        it.whole = true
        return edit(n.getStart(src), n.end, (ts.isShorthandPropertyAssignment(p) ? n.text + ': ' : '') + me)
      }
      const called = ts.isCallExpression(p.parent) && p.parent.expression === p ? p.parent : null
      // <this.Row> would have to become the name of a function.
      const tag = ts.isJsxOpeningLikeElement(p.parent) || ts.isJsxClosingElement(p.parent)
      if (tag && [name, 'get ' + name].some((x) => methods.has(x))) return void (it.bad = true)
      const writes =
        (ts.isBinaryExpression(p.parent) &&
          p.parent.left === p &&
          p.parent.operatorToken.kind >= K.FirstAssignment &&
          p.parent.operatorToken.kind <= K.LastAssignment) ||
        ((ts.isPrefixUnaryExpression(p.parent) || ts.isPostfixUnaryExpression(p.parent)) &&
          /^(\+\+|--)$/.test(ts.tokenToString(p.parent.operator) ?? '')) ||
        ts.isDeleteExpression(p.parent)
      if (methods.has('get ' + name) || methods.has('set ' + name)) {
        if (writes || !methods.has('get ' + name)) return void (it.bad = true)
        it.calls.add('get ' + name)
        return edit(n.getStart(src), p.end, () => `${callOf('get ' + name, me)})`)
      }
      if (methods.has(name) && !writes) {
        it.calls.add(name)
        if (!called || p.questionDotToken || called.questionDotToken)
          return edit(
            n.getStart(src),
            p.end,
            () => `((...rest${typed ? ': any[]' : ''}) => ${callOf(name, me, true)}...rest))`,
          )
        // this.price<T>(item) becomes Cart·price(self, item)
        return edit(n.getStart(src), called.arguments.pos, () =>
          callOf(name, me, called.arguments.length > 0),
        )
      }
      if (!fields.has(name)) fields.set(name, others.get(name) ?? { type: 'any' })
      it.needs.add(name)
      edit(n.getStart(src), n.end, me)
      if (ts.isPrivateIdentifier(p.name)) edit(p.name.getStart(src), p.name.end, name)
    }
    const walk = (n, own) => {
      if (n.kind === K.ThisKeyword && own) return self(n)
      if (ts.isIdentifier(n) && isReference(n)) {
        if (same.has(n.text) && !(ts.isVariableDeclaration(n.parent) && n.parent.name === n)) return self(n)
        if (n.text === 'arguments' && own) it.bad = true // there is one more of them now
      }
      if (n.kind === K.ThisType) return edit(n.getStart(src), n.end, 'any')
      if (n.kind === K.SuperKeyword && own) it.bad = true
      if (ts.isPrivateIdentifier(n) && !isMine(n.parent.expression, own)) it.bad = true
      if (ts.isDecorator(n)) return edit(n.getStart(src), n.end, '')
      ts.forEachChild(n, (x) => walk(x, own && (n === node || !startsAnew(n) || isWorkedOut(n, x))))
    }
    for (const p of node.parameters) walk(p, true)
    walk(node.body, true)
    for (const p of node.parameters)
      for (const x of p.modifiers ?? []) if (!ts.isDecorator(x)) edit(x.getStart(src), x.end, '')
    return it
  }
  const wants = (key, seen = new Set()) => {
    // The fields it needs, and what the ones it calls need. Null when somebody down there cannot leave.
    if (seen.has(key)) return new Set()
    seen.add(key)
    const it = look(key)
    if (it.bad) return null
    const all = new Set(it.whole ? fields.keys() : it.needs)
    for (const next of it.calls) {
      const more = wants(next, seen)
      if (!more) return null
      for (const x of more) all.add(x)
    }
    if (it.whole) all.add('')
    return all
  }
  // A class may have an open() of its own, and another one for everything it makes.
  const idOf = (key) => {
    const own = key.replace(/^static /, '')
    const both =
      own !== key && ['', 'get ', 'set '].some((kind) => methods.has(kind + own.replace(/^[gs]et /, '')))
    return name + DOT + (both ? 'static' + DOT : '') + own.replace(/^get /, '').replace(/^set /, `set${DOT}`)
  }
  const callOf = (key, me, more) => {
    const self = wants(key).size > 0
    return `${idOf(key)}(${self ? me : ''}${self && more ? ', ' : ''}`
  }
  // Without in, out and const, which only a class can have.
  const kinds = (list) => list?.map((t) => src.text.slice(t.name.getStart(src), t.end)) ?? []
  for (const [key, { node, at }] of methods) {
    const need = wants(key)
    if (!need) continue
    const { edits, me } = known.get(key)
    need.delete('')
    const parts = [...need].map((f) => `${f}${fields.get(f).opt ? '?' : ''}: ${fields.get(f).type}`)
    const shape = `{ ${parts.join('; ')} }`
    const self =
      need.size || known.get(key).whole ? (typed ? `${me}: ${shape}` : `/** @type {${shape}} */ ${me}`) : ''
    const generic = [...kinds(cls.typeParameters), ...kinds(node.typeParameters)]
    // With a comma at the end, because in a file with JSX <T>(x) would be a tag.
    const types = generic.length ? `<${generic.join(', ')},>` : ''
    const cut = (from, to) => {
      let text = ''
      let last = from
      for (const [a, b, put] of edits
        .filter(([a, b]) => a >= from && b <= to)
        .sort((x, y) => x[0] - y[0] || y[1] - x[1])) {
        if (a < last) continue
        text += src.text.slice(last, a) + (typeof put === 'function' ? put() : put)
        last = b
      }
      return text + src.text.slice(last, to)
    }
    const params = node.parameters
      .map((p) => cut(p.getStart(src), p.end).trim())
      .filter((p) => !/^this\b/.test(p))
    const list = [self, ...params].filter(Boolean).join(', ')
    const async = has(node, K.AsyncKeyword) ? 'async ' : ''
    const id = idOf(key)
    const body = cut(node.body.getStart(src), node.body.end)
    out.push({
      id,
      at,
      self: Boolean(self), // whether the object it belongs to is among what it takes
      text: ts.isArrowFunction(node)
        ? `const ${id} = ${async}${types}(${list}) => ${ts.isBlock(node.body) ? body : `(${body})`}`
        : `${async}function ${id}${types}(${list}) ${body}`,
    })
  }
}

// const that = this, for the functions inside of it that have a "this" of their own: { that }. Not when the name stands for
// something else as well.
function sameAsThis(node) {
  const all = new Set()
  const twice = new Set()
  const walk = (n, own) => {
    const name = (ts.isVariableDeclaration(n) || ts.isParameter(n)) && ts.isIdentifier(n.name) && n.name.text
    if (name) {
      if (
        all.has(name) ||
        !ts.isVariableDeclaration(n) ||
        plain(n.initializer)?.kind !== K.ThisKeyword ||
        !own
      )
        twice.add(name)
      all.add(name)
    }
    if (ts.isBindingElement(n) && ts.isIdentifier(n.name)) twice.add(n.name.text)
    if ((isAlone(n) || ts.isClassLike(n)) && n !== node && n.name) twice.add(n.name.text)
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === K.EqualsToken && ts.isIdentifier(n.left))
      twice.add(n.left.text)
    ts.forEachChild(n, (x) => walk(x, own && (n === node || !startsAnew(n))))
  }
  walk(node, true)
  return new Set([...all].filter((x) => !twice.has(x)))
}

// Everything that is declared somewhere inside n.
function declared(n) {
  const names = new Set()
  const bind = (name) => {
    if (ts.isIdentifier(name)) names.add(name.text)
    else for (const e of name.elements) if (!ts.isOmittedExpression(e)) bind(e.name)
  }
  const walk = (x) => {
    if (ts.isVariableDeclaration(x) || ts.isParameter(x)) bind(x.name)
    else if ((ts.isFunctionLike(x) || ts.isClassLike(x)) && x.name && ts.isIdentifier(x.name))
      names.add(x.name.text)
    ts.forEachChild(x, walk)
  }
  walk(n)
  return names
}
const isReference = (n) => {
  const p = n.parent
  return !(
    (ts.isPropertyAccessExpression(p) && p.name === n) ||
    (ts.isPropertyAssignment(p) && p.name === n) ||
    (ts.isBindingElement(p) && p.propertyName === n) ||
    (ts.isMethodDeclaration(p) && p.name === n) ||
    (ts.isJsxAttribute(p) && p.name === n) ||
    ((ts.isPropertySignature(p) ||
      ts.isMethodSignature(p) ||
      ts.isPropertyDeclaration(p) ||
      ts.isAccessor(p)) &&
      p.name === n) ||
    ts.isQualifiedName(p) ||
    ts.isLabeledStatement(p) ||
    ts.isBreakOrContinueStatement(p)
  )
}
// The functions with a name inside another one, when they take nothing from around them.
function ofFunction(fn, name, src, out) {
  const around = declared(fn)
  const kinds = new Set(fn.typeParameters?.map((t) => t.name.text))
  const consider = (node, id, at) => {
    if (!node.body || node.asteriskToken || !node.parameters.length) return
    const own = declared(node)
    let free = true
    const walk = (n) => {
      if (!free) return
      if (ts.isIdentifier(n) && isReference(n)) {
        if ((around.has(n.text) && !own.has(n.text)) || kinds.has(n.text)) free = false
      } else if (
        n.kind === K.ThisKeyword ||
        n.kind === K.SuperKeyword ||
        ts.isJsxOpeningLikeElement(n) ||
        ts.isJsxFragment(n)
      )
        free = false
      if (ts.isIdentifier(n) && n.text === 'arguments') free = false
      ts.forEachChild(n, walk)
    }
    for (const p of node.parameters) walk(p)
    if (node.type) walk(node.type)
    walk(node.body)
    if (!free) return
    const text = src.text.slice(node.getStart(src), node.end)
    const full = name + DOT + id
    if (out.some((x) => x.id === full)) return
    out.push({
      id: full,
      at,
      text: ts.isFunctionDeclaration(node)
        ? text.replace(/^(async\s+)?function\s*[^\s(<]+/, (_, a) => `${a ?? ''}function ${full}`)
        : `const ${full} = ${text}`,
    })
  }
  const walk = (n) => {
    if (ts.isFunctionDeclaration(n) && n.name && n !== fn) consider(n, n.name.text, n)
    else if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name)) {
      const value = plain(n.initializer)
      if (value && (ts.isArrowFunction(value) || ts.isFunctionExpression(value)))
        consider(value, n.name.text, n)
    }
    ts.forEachChild(n, walk)
  }
  if (fn.body) walk(fn.body)
}

// const api = { find(id) { … } }: the ones that do not ask for the object they are in.
function ofObject(obj, name, src, out) {
  for (const p of obj.properties) {
    const own = nameOf(p.name)
    if (!own) continue
    const value = ts.isMethodDeclaration(p) ? p : ts.isPropertyAssignment(p) ? plain(p.initializer) : null
    if (!value) continue
    if (ts.isObjectLiteralExpression(value)) ofObject(value, name + DOT + own, src, out)
    if (!ts.isFunctionLike(value) || !value.body || value.asteriskToken || !value.parameters.length) continue
    if (asksForThis(value)) continue
    const text = src.text.slice(value.getStart(src), value.end)
    const id = name + DOT + own
    if (out.some((x) => x.id === id)) continue
    out.push({
      id,
      at: p,
      text: ts.isMethodDeclaration(p)
        ? `${has(p, K.AsyncKeyword) ? 'async ' : ''}function ${id}${src.text.slice((p.typeParameters ?? p.parameters).pos - 1, p.end)}`
        : `const ${id} = ${text}`,
    })
  }
}
const asksForThis = (fn) => {
  let asks = false
  const walk = (n) => {
    if (n.kind === K.ThisKeyword || n.kind === K.SuperKeyword) asks = true
    if (!asks && !(isAlone(n) && n !== fn)) ts.forEachChild(n, walk)
  }
  ts.forEachChild(fn, walk)
  return asks
}

// [{ id, at, text }]: what to put at the end of the file. at: where it is really written.
export function lift(src) {
  const out = []
  if (src.isDeclarationFile) return out
  for (const n of src.statements) {
    try {
      if (ts.isFunctionDeclaration(n) && !n.name && n.body && !n.asteriskToken && !asksForThis(n)) {
        // export default function (text) { … }
        const from = (n.typeParameters ?? n.parameters).pos - 1
        const async = has(n, K.AsyncKeyword) ? 'async ' : ''
        out.push({
          id: `default${DOT}export`,
          at: n,
          text: `${async}function default${DOT}export${src.text.slice(from, n.end)}`,
        })
      } else if (ts.isExportAssignment(n) && !n.isExportEquals) {
        const value = plain(n.expression)
        if (ts.isObjectLiteralExpression(value)) ofObject(value, 'default', src, out)
        else if ((ts.isArrowFunction(value) || ts.isFunctionExpression(value)) && !asksForThis(value))
          out.push({
            id: `default${DOT}export`,
            at: n,
            text: `const default${DOT}export = ${value.getText(src)}`,
          })
      } else if (ts.isClassDeclaration(n) && n.name) ofClass(n, n.name.text, src, out)
      else if (ts.isFunctionDeclaration(n) && n.name) ofFunction(n, n.name.text, src, out)
      else if (ts.isVariableStatement(n))
        for (const d of n.declarationList.declarations) {
          const value = ts.isIdentifier(d.name) && plain(d.initializer)
          if (!value) continue
          if (ts.isClassExpression(value)) ofClass(value, d.name.text, src, out)
          else if (ts.isObjectLiteralExpression(value)) ofObject(value, d.name.text, src, out)
          else if (ts.isArrowFunction(value) || ts.isFunctionExpression(value))
            ofFunction(value, d.name.text, src, out)
        }
    } catch (e) {
      if (process.env.REPOLLY_DEBUG) console.error('lift: cannot read', src.fileName, e)
    }
  }
  return out
}
