// A method is a function as well. The object it belongs to is only one more thing that it takes:
//   class Cart { total(rate: number) { return this.price * rate } }
// becomes, at the end of its file and for our eyes only,
//   function Cart·total(self: { price: number }, rate: number) { return self.price * rate }
// So it can meet a function that somebody has written without a class. The same goes for a function inside another one, as
// long as it takes nothing from around it.
import ts from 'typescript'
import { given, inWords, oneLine, origin, plain, changesIn } from './given.mjs'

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
  taken = new Set(
    cls.members.flatMap((m) =>
      m.name && ts.isIdentifier(m.name)
        ? [m.name.text]
        : ts.isConstructorDeclaration(m)
          ? m.parameters.filter((p) => ts.isParameterPropertyDeclaration(p, m)).map((p) => p.name.text)
          : [],
    ),
  )
  // In a script it is only there because the constructor says this.name = name.
  const look = (n) => {
    if (ts.isPropertyAccessExpression(n) && n.expression.kind === K.ThisKeyword && ts.isIdentifier(n.name))
      taken.add(n.name.text)
    ts.forEachChild(n, look)
  }
  look(cls)
  const fields = new Map() // name -> its type, as text
  const methods = new Map() // name -> { node, body, kind }
  const { written } = changesIn(cls, nameOf)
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
      // onDone = () => {}, and somewhere else this.onDone = something. Then nobody knows which one it is.
      const isMethod = value && (ts.isArrowFunction(value) || ts.isFunctionExpression(value))
      if (isMethod && !has(m, K.DeclareKeyword) && !written.has(name))
        methods.set((still ? 'static ' : '') + name, { node: value, at: m, name, still })
      else if (!still)
        fields.set(name, {
          type: m.type ? textOf(m.type, src) : (noted(m, src) ?? typeOfValue(m.initializer, src)),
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

// Methods that stay with their object wherever they go: this.add = this.add.bind(this), or @autobind.
function boundIn(cls, src) {
  const out = new Set()
  for (const m of cls.members)
    if (m.modifiers?.some((x) => ts.isDecorator(x) && /bind|bound/i.test(textOf(x, src))))
      out.add(nameOf(m.name))
  if (cls.modifiers?.some((x) => ts.isDecorator(x) && /bind|bound/i.test(textOf(x, src))))
    return { has: () => true }
  const walk = (n) => {
    if (
      ts.isCallExpression(n) &&
      /^(autoBind|bindAll|boundMethods?|makeAutoObservable)$/.test(
        textOf(n.expression, src).split('.').at(-1),
      )
    )
      if (n.arguments[0]?.kind === K.ThisKeyword) out.add('*')
    if (
      ts.isPropertyAccessExpression(n) &&
      n.name.text === 'bind' &&
      ts.isPropertyAccessExpression(n.expression) &&
      n.expression.expression.kind === K.ThisKeyword &&
      ts.isBinaryExpression(n.parent.parent)
    )
      out.add(nameOf(n.expression.name))
    ts.forEachChild(n, walk)
  }
  for (const m of cls.members) if (ts.isConstructorDeclaration(m) && m.body) walk(m.body)
  return out.has('*') ? { has: () => true } : out
}

function ofClass(cls, name, src, out) {
  const { fields, methods, others } = membersOf(cls, src)
  const { constants, marks } = given(cls, src, (n) => nameOf(n) || null)
  const own = new Set([...fields.keys(), ...others.keys()])
  const above = cls.heritageClauses?.find((h) => h.token === K.ExtendsKeyword)?.types[0]?.expression
  const bound = boundIn(cls, src)
  const typed = isTyped(src)
  const constant = (key) => constants.has(key) && !methods.has('static ' + key)
  // What every method does with "this": what it needs from it, or that it cannot leave its class.
  const known = new Map()
  const look = (key) => {
    if (known.has(key)) return known.get(key)
    const { node, at, still } = methods.get(key)
    const me = selfIn(node, src)
    const it = {
      me,
      edits: [],
      needs: new Set(), // fields
      calls: new Set(), // methods
      fixed: new Set(), // constants of the class
      marks: new Set(), // what else the class has decided by itself
      up: new Set(), // what comes from the class above
      whole: false,
      bad: false,
    }
    known.set(key, it)
    if (node.asteriskToken) it.bad = true
    // @debounce(300) is a part of what it does.
    for (const x of at.modifiers ?? []) if (ts.isDecorator(x)) it.marks.add('@' + inWords(x.expression, src))
    // And so is create(@Body() user), which is not create(@Query() user).
    for (const [i, p] of node.parameters.entries())
      for (const x of p.modifiers ?? [])
        if (ts.isDecorator(x)) it.marks.add(`${i} @${inWords(x.expression, src)}`)
    const same = sameAsThis(node) // const that = this
    const locals = declared(node)
    // Gives nothing back: forEachChild stops at the first one that does.
    const edit = (from, to, text) => void it.edits.push([from, to, text])
    const isThis = (x) => x?.kind === K.ThisKeyword || (x && ts.isIdentifier(x) && same.has(x.text))
    const isMine = (x, own) =>
      Boolean(x) && ((x.kind === K.ThisKeyword && own) || (ts.isIdentifier(x) && same.has(x.text)))
    // How to get at one of the members, as text. tied: it is still this one's method when somebody else calls it.
    const member = (name, tied) => {
      if (name === 'constructor') return () => className
      if (methods.has('get ' + name)) {
        it.calls.add('get ' + name)
        return () => `${callOf('get ' + name, me)})`
      }
      if (methods.has('set ' + name)) return void (it.bad = true)
      if (methods.has(name)) {
        it.calls.add(name)
        const front = `((...rest${typed ? ': any[]' : ''}) => `
        if (tied || bound.has(name) || ts.isArrowFunction(methods.get(name).node))
          return () => `${front}${callOf(name, me, true)}...rest))`
        // list.map(this.tidy) has lost its object on the way, and everybody has made that mistake once. As soon as it wants
        // something from it, that is an error.
        return () =>
          `${front}${callOf(name, 'undefined', true)}...rest${usesNothing(name) ? '' : ', undefined.lost'}))`
      }
      if (constant(name)) {
        it.fixed.add(name)
        return () => idOf(name)
      }
      if (!fields.has(name)) fields.set(name, others.get(name) ?? { type: 'any' })
      if (above && !own.has(name)) it.up.add(name)
      if (marks.has(name)) it.marks.add(`${name} is ${marks.get(name)}`)
      it.needs.add(name)
      return null // an ordinary field: self.name
    }
    const className = name
    // The object as a whole: all we have of it are its fields. So it may be handed back, compared, or given to somebody who
    // is made up as well. Whoever is real could ask it for something else, for one of its methods, say.
    const whole = (n) => {
      const before = it.whole
      it.whole = true
      let x = n
      let p = n.parent
      const isPacked = () =>
        plain(p) !== p ||
        ts.isPropertyAssignment(p) ||
        ts.isShorthandPropertyAssignment(p) ||
        ts.isObjectLiteralExpression(p) ||
        ts.isArrayLiteralExpression(p) ||
        (ts.isConditionalExpression(p) && p.condition !== x) ||
        (ts.isBinaryExpression(p) && /^(\?\?|\|\||&&)$/.test(ts.tokenToString(p.operatorToken.kind) ?? ''))
      while (isPacked()) [x, p] = [p, p.parent]
      const put = (ts.isShorthandPropertyAssignment(n.parent) ? n.text + ': ' : '') + me
      if (ts.isReturnStatement(p) || (ts.isArrowFunction(p) && p.body === x)) {
        if (x !== n) it.marks.add('whole')
        return edit(n.getStart(src), n.end, put)
      }
      if (
        ts.isBinaryExpression(p) &&
        x === n &&
        /^[!=]==?$/.test(ts.tokenToString(p.operatorToken.kind) ?? '')
      )
        return edit(n.getStart(src), n.end, put)
      const isKept = ts.isBinaryExpression(p) && p.right === x && p.operatorToken.kind === K.EqualsToken
      if (!isKept && !((ts.isCallExpression(p) || ts.isNewExpression(p)) && p.arguments?.includes(x)))
        return void (it.bad = true)
      if (!isKept) {
        // Who gets it?
        let to = p.expression
        const last = ts.isPropertyAccessExpression(to) ? to.name.text : ''
        const via = ts.isPropertyAccessExpression(to) ? to.expression : null
        if (
          /^(bind|call|apply)$/.test(last) &&
          p.arguments[0] === n &&
          ts.isPropertyAccessExpression(via) &&
          isThis(via.expression)
        )
          if (methods.has(nameOf(via.name))) {
            it.whole = before // it only says whose method that is
            return edit(n.getStart(src), n.end, 'null')
          }
        if (p.arguments.some((y) => ts.isFunctionExpression(y))) return void (it.bad = true)
        let first = null
        while (
          ts.isPropertyAccessExpression(to) ||
          ts.isCallExpression(to) ||
          ts.isElementAccessExpression(to) ||
          ts.isNonNullExpression(to)
        ) {
          if (ts.isPropertyAccessExpression(to)) first = nameOf(to.name)
          to = to.expression
        }
        const isMadeUp = isThis(to)
          ? first &&
            !methods.has(first) &&
            !methods.has('get ' + first) &&
            !constant(first) &&
            !marks.has(first) &&
            !(above && !own.has(first))
          : ts.isIdentifier(to) && locals.has(to.text)
        if (!isMadeUp) return void (it.bad = true)
      }
      it.marks.add('whole')
      return edit(n.getStart(src), n.end, put)
    }
    const self = (n) => {
      const p = n.parent
      if (still) return void (it.bad = true) // this is the class itself
      // const { rows, limit = 10 } = this
      if (ts.isVariableDeclaration(p) && p.initializer === n && ts.isObjectBindingPattern(p.name)) {
        const keys = p.name.elements.map((e) => (e.dotDotDotToken ? null : nameOf(e.propertyName ?? e.name)))
        if (keys.some((x) => !x)) return void (it.bad = true)
        const parts = keys.map((key) => [key, member(key)])
        return edit(
          n.getStart(src),
          n.end,
          () => `({ ${parts.map(([key, of]) => `${key}: ${of ? of() : `${me}.${key}`}`).join(', ')} })`,
        )
      }
      const byText =
        ts.isElementAccessExpression(p) && p.expression === n && ts.isStringLiteralLike(p.argumentExpression)
      const name =
        ts.isPropertyAccessExpression(p) && p.expression === n
          ? nameOf(p.name)
          : byText
            ? nameOf(p.argumentExpression)
            : null
      if (!name) {
        // const that = this: whoever says "that" later on means this one as well.
        if (ts.isVariableDeclaration(p) && same.has(p.name.text)) return edit(n.getStart(src), n.end, 'null')
        return whole(n)
      }
      const called = ts.isCallExpression(p.parent) && p.parent.expression === p ? p.parent : null
      // <this.Row> would have to become the name of a function.
      const tag = ts.isJsxOpeningLikeElement(p.parent) || ts.isJsxClosingElement(p.parent)
      if (tag && (constant(name) || [name, 'get ' + name].some((x) => methods.has(x))))
        return void (it.bad = true)
      const writes =
        (ts.isBinaryExpression(p.parent) &&
          p.parent.left === p &&
          p.parent.operatorToken.kind >= K.FirstAssignment &&
          p.parent.operatorToken.kind <= K.LastAssignment) ||
        ((ts.isPrefixUnaryExpression(p.parent) || ts.isPostfixUnaryExpression(p.parent)) &&
          /^(\+\+|--)$/.test(ts.tokenToString(p.parent.operator) ?? '')) ||
        ts.isDeleteExpression(p.parent)
      if (writes && (name === 'constructor' || methods.has('get ' + name) || methods.has('set ' + name)))
        return void (it.bad = true)
      if (methods.has(name) && called && !p.questionDotToken && !called.questionDotToken && !byText) {
        it.calls.add(name)
        // this.price<T>(item) becomes Cart·price(self, item)
        return edit(n.getStart(src), called.arguments.pos, () =>
          callOf(name, me, called.arguments.length > 0),
        )
      }
      if (writes && methods.has(name)) {
        if (!fields.has(name)) fields.set(name, { type: 'any' })
        it.needs.add(name)
        return edit(n.getStart(src), n.end, me)
      }
      // this.add.bind(this), this.add.call(this, item), and this.add?.(item)
      const via =
        ts.isPropertyAccessExpression(p.parent) &&
        p.parent.expression === p &&
        /^(bind|call|apply)$/.test(p.parent.name.text)
      const first = via && ts.isCallExpression(p.parent.parent) ? p.parent.parent.arguments[0] : null
      if (via && methods.has(name) && !isThis(first)) return void (it.bad = true)
      const how = member(name, Boolean(called) || isThis(first))
      if (it.bad) return
      if (how) return edit(n.getStart(src), p.end, how)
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
  // This one and all it calls. Null when somebody down there cannot leave.
  const below = (key, seen = new Set()) => {
    if (seen.has(key)) return seen
    seen.add(key)
    const it = look(key)
    if (it.bad) return null
    for (const next of it.calls) if (!below(next, seen)) return null
    return seen
  }
  const usesNothing = (key) => {
    const it = look(key)
    return !it.whole && !it.needs.size && !it.calls.size && !it.fixed.size
  }
  const all = (key, what) => new Set([...(below(key) ?? [])].flatMap((k) => [...look(k)[what]]))
  const isWhole = (key) => [...(below(key) ?? [])].some((k) => look(k).whole)
  // The fields it needs, and what the ones it calls need.
  const wants = (key) =>
    isWhole(key) ? new Set([...fields.keys()].filter((x) => !constant(x))) : all(key, 'needs')
  // A class may have an open() of its own, and another one for everything it makes.
  const idOf = (key) => {
    const own = key.replace(/^static /, '')
    const both =
      own !== key && ['', 'get ', 'set '].some((kind) => methods.has(kind + own.replace(/^[gs]et /, '')))
    return name + DOT + (both ? 'static' + DOT : '') + own.replace(/^get /, '').replace(/^set /, `set${DOT}`)
  }
  const callOf = (key, me, more) => {
    const self = isWhole(key) || wants(key).size > 0
    return `${idOf(key)}(${self ? me : ''}${self && more ? ', ' : ''}`
  }
  // Without in, out and const, which only a class can have.
  const kinds = (list) => list?.map((t) => src.text.slice(t.name.getStart(src), t.end)) ?? []
  const fixed = new Set()
  for (const [key, { node, at }] of methods) {
    if (!below(key)) continue
    const need = wants(key)
    const { edits, me } = known.get(key)
    const parts = [...need].map((f) => `${f}${fields.get(f).opt ? '?' : ''}: ${fields.get(f).type}`)
    const shape = `{ ${parts.join('; ')} }`
    const self =
      need.size || isWhole(key) ? (typed ? `${me}: ${shape}` : `/** @type {${shape}} */ ${me}`) : ''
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
    for (const x of all(key, 'fixed')) fixed.add(x)
    const said = [...all(key, 'marks')].sort()
    const first = said.filter((x) => x.endsWith(' at first'))
    const own = said
      .filter((x) => !first.includes(x))
      .map((x) => (x === 'whole' ? `whole ${origin(src, name)}` : x))
    const up = [...all(key, 'up')].sort()
    out.push({
      id,
      at,
      self: Boolean(self), // whether the object it belongs to is among what it takes
      ...(said.length + up.length > 0 && {
        mark: { own, up, first, above: up.length ? textOf(above, src) : '' },
      }),
      text: ts.isArrowFunction(node)
        ? `const ${id} = ${async}${types}(${list}) => ${ts.isBlock(node.body) ? body : `(${body})`}`
        : `${async}function ${id}${types}(${list}) ${body}`,
    })
  }
  for (const x of fixed)
    out.push({ id: idOf(x), at: constants.get(x).at, text: `const ${idOf(x)} = ${constants.get(x).text}` })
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
// The names that count everywhere in this one, and nowhere else.
const scopes = new WeakMap()
function namesFor(x) {
  if (scopes.has(x)) return scopes.get(x)
  const names = new Set()
  scopes.set(x, names)
  const bind = (name) => {
    if (ts.isIdentifier(name)) names.add(name.text)
    else for (const e of name.elements) if (!ts.isOmittedExpression(e)) bind(e.name)
  }
  const isVar = (list) => (list.flags & ts.NodeFlags.BlockScoped) === 0
  const vars = (n) => {
    if (ts.isVariableDeclarationList(n) && isVar(n)) n.declarations.forEach((d) => bind(d.name))
    if (!ts.isFunctionLike(n)) ts.forEachChild(n, vars)
  }
  const inBlock = (statements) => {
    for (const s of statements)
      if (ts.isVariableStatement(s)) s.declarationList.declarations.forEach((d) => bind(d.name))
      else if (s.name && ts.isIdentifier(s.name)) names.add(s.name.text)
  }
  if (ts.isFunctionLike(x)) {
    x.parameters.forEach((p) => bind(p.name))
    if (x.name && ts.isIdentifier(x.name) && !ts.isMethodDeclaration(x) && !ts.isAccessor(x))
      names.add(x.name.text)
    if (x.body) vars(x.body)
  } else if (ts.isBlock(x)) inBlock(x.statements)
  else if (ts.isCaseBlock(x)) x.clauses.forEach((c) => inBlock(c.statements))
  else if (ts.isForStatement(x) || ts.isForOfStatement(x) || ts.isForInStatement(x)) {
    if (x.initializer && ts.isVariableDeclarationList(x.initializer))
      x.initializer.declarations.forEach((d) => bind(d.name))
  } else if (ts.isCatchClause(x) && x.variableDeclaration) bind(x.variableDeclaration.name)
  else if (ts.isClassExpression(x) && x.name) names.add(x.name.text)
  return names
}
// Is it declared around the place where it stands, inside of node? In (xs) => xs.map((most) => most.trim()).slice(0, most)
// the last one is somebody else's.
export const isBound = (n, node) => {
  for (let x = n.parent; x; x = x.parent) {
    if (namesFor(x).has(n.text)) return true
    if (x === node) return false
  }
  return false
}
export const isReference = (n) => {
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
    let free = true
    const walk = (n) => {
      if (!free) return
      if (ts.isIdentifier(n) && isReference(n)) {
        if ((around.has(n.text) && !isBound(n, node)) || kinds.has(n.text)) free = false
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
