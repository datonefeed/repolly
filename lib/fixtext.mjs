// Takes copies out of a file and puts an import in their place. Text in, text out: nothing is read or written here, no
// line changes that has nothing to do with it, and the quotes and semicolons are the ones the file has already.
import ts from 'typescript'

// Why a copy has to stay where it is.
export class No extends Error {}

const KIND = { x: ts.ScriptKind.TSX }
function read(name, text) {
  const file = '/' + name.replace(/^.*[\\/]/, '')
  const src = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, KIND[file.at(-1)])
  const host = {
    getSourceFile: (f) => (f === file ? src : undefined),
    fileExists: (f) => f === file,
    readFile: () => undefined,
    writeFile() {},
    getDefaultLibFileName: () => 'lib.d.ts',
    getCanonicalFileName: (f) => f,
    useCaseSensitiveFileNames: () => true,
    getCurrentDirectory: () => '/',
    getNewLine: () => '\n',
  }
  const options = {
    noResolve: true,
    noLib: true,
    allowJs: true,
    types: [],
    jsx: ts.JsxEmit.Preserve,
    target: ts.ScriptTarget.Latest,
    module: ts.ModuleKind.ESNext,
    moduleDetection: ts.ModuleDetectionKind.Force,
  }
  return { src, checker: ts.createProgram([file], options, host).getTypeChecker() }
}

// ---------------------------------------------------------------- who means whom
// Every identifier in the file by its name, and what it stands for. A local variable of the same name is another thing.
function meanings({ src, checker }) {
  const names = new Map()
  const walk = (n) => {
    if (ts.isIdentifier(n)) (names.get(n.text) ?? names.set(n.text, []).get(n.text)).push(n)
    ts.forEachChild(n, walk)
  }
  walk(src)
  const target = (id) => {
    const p = id.parent
    if (ts.isShorthandPropertyAssignment(p) && p.name === id)
      return checker.getShorthandAssignmentValueSymbol(p)
    if (ts.isExportSpecifier(p))
      return (p.propertyName ?? p.name) === id ? checker.getExportSpecifierLocalTargetSymbol(p) : null
    return checker.getSymbolAtLocation(id)
  }
  const symbol = (nameNode) => checker.getSymbolAtLocation(nameNode)
  const uses = (nameNode) => {
    const s = symbol(nameNode)
    return s ? (names.get(nameNode.text) ?? []).filter((id) => id !== nameNode && target(id) === s) : []
  }
  // Would this name mean the same thing there?
  const isFree = (name, at, nameNode) =>
    checker.resolveName(name, at, ts.SymbolFlags.Value, false) === (nameNode && symbol(nameNode))
  return { uses, isFree, names, target, symbol }
}

// Is there something of this name at the top of the file?
const declares = (src, name) =>
  src.statements.some((s) =>
    ts.isVariableStatement(s)
      ? s.declarationList.declarations.some((d) => ts.isIdentifier(d.name) && d.name.text === name)
      : s.name && ts.isIdentifier(s.name) && s.name.text === name,
  )
const isType = (s) => ts.isInterfaceDeclaration(s) || ts.isTypeAliasDeclaration(s)
const has = (s, kind) => Boolean(s.modifiers?.some((m) => m.kind === kind))
const isExported = (s) => has(s, ts.SyntaxKind.ExportKeyword)
const isDefault = (s) => has(s, ts.SyntaxKind.DefaultKeyword)

// Where a function is written: its statement, or several when it has more than one signature.
export function home(src, name) {
  const out = []
  for (const s of src.statements) {
    if (ts.isVariableStatement(s)) {
      const d = s.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === name)
      if (!d) continue
      if (s.declarationList.declarations.length > 1) throw new No('several')
      if (!(s.declarationList.flags & ts.NodeFlags.Const)) throw new No('variable')
      out.push({ s, name: d.name })
    } else if (ts.isFunctionDeclaration(s) && s.name?.text === name) out.push({ s, name: s.name })
    else if (s.name && ts.isIdentifier(s.name) && s.name.text === name) throw new No('type')
  }
  if (!out.length) throw new No('gone')
  return out
}

// ---------------------------------------------------------------- what goes with a statement
// Comments that belong to the file or to a whole part of it.
const STAYS =
  /^\/\*!|copyright|licen[sc]e|eslint-(disable|enable)(?!-)|biome-ignore-all|@ts-(no)?check|@(fileoverview|file|packageDocumentation|module)\b|^\/\/\s*#(end)?region|^\/\/\/\s*<|^\/[/*]\s*[-=*#~─━]{3,}|[-=*#~─━]{3,}\s*(\*\/)?$/i
const lineStart = (text, pos) => text.lastIndexOf('\n', pos - 1) + 1
const lineEnd = (text, pos) => {
  const k = text.indexOf('\n', pos)
  return k < 0 ? text.length : k + 1
}
const isBlank = (s) => /^[ \t\r\n]*$/.test(s)

// From the comment right above it to the end of its last line.
function span(src, s) {
  const { text } = src
  let from = s.getStart(src)
  const above = ts.getLeadingCommentRanges(text, s.pos) ?? []
  for (const c of above.reverse()) {
    if (/\n[ \t]*\r?\n/.test(text.slice(c.end, from)) || STAYS.test(text.slice(c.pos, c.end))) break
    from = c.pos
  }
  const start = lineStart(text, from)
  if (isBlank(text.slice(start, from))) from = start
  // Without semicolons some lines begin with one, and that one belongs to the line.
  let to = s.end - (/\r?\n[ \t]*;$/.exec(text.slice(s.getStart(src), s.end))?.[0].length ?? 0)
  const after = ts.getTrailingCommentRanges(text, to)?.at(-1)
  if (after) to = after.end
  const end = lineEnd(text, to)
  if (isBlank(text.slice(to, end))) to = end
  return { from, to }
}
const blankAbove = (text, pos) => pos === 0 || /\n[ \t]*\r?\n$/.test(text.slice(0, pos))
const blanksFrom = (text, pos) => /^([ \t]*\r?\n)*/.exec(text.slice(pos))[0].length

// ---------------------------------------------------------------- imports
const importsOf = (src) => src.statements.filter(ts.isImportDeclaration)
const quoteOf = (src) => {
  const own = importsOf(src)[0]?.moduleSpecifier.getText(src)[0]
  if (own) return own
  const [one, two] = ["'", '"'].map((q) => src.text.split(q).length)
  return two > one ? '"' : "'"
}
const semicolons = (src) => {
  const all = src.statements.filter((s) => ts.isImportDeclaration(s) || ts.isVariableStatement(s))
  if (!all.length) return /;[ \t]*\r?$/m.test(src.text)
  return all.filter((s) => /\S[ \t]*;$/.test(s.getText(src))).length * 2 >= all.length
}
const flat = (text) => text.replace(/\s+/g, ' ').replace(', }', ' }')
// How long the lines are here, and how names are written that do not fit on one.
function widthOf(src) {
  const lines = src.text.split(/\r?\n/)
  const own = lines.filter((l) => !/^\s*(\*|\/\/|\/\*)|https?:|^\s*(import|export)\b.*\bfrom\b/.test(l))
  const longest = Math.max(0, ...own.map((l) => l.replaceAll('\t', '    ').length))
  let width = [80, 90, 100, 110, 120].find((n) => longest <= n) ?? 120
  let comma = true
  for (const s of importsOf(src)) {
    const n = s.importClause?.namedBindings
    if (!n || !ts.isNamedImports(n)) continue
    const text = s.getText(src)
    if (text.includes('\n')) {
      width = Math.min(width, Math.max(60, flat(text).length - 1))
      comma = n.elements.hasTrailingComma
    } else width = Math.max(width, text.length)
  }
  const pad = /^(\t| {2,4})\S/m.exec(src.text)?.[1] ?? '  '
  return { width, comma, pad }
}
// The word export in front of a function. When the line gets too long for that, it is broken the way a formatter would do
// it. Gives what to put in the place of what.
function handOut(src, s, { width, comma, pad }) {
  const { text } = src
  const from = s.getStart(src)
  const at = text.indexOf('\n', from)
  const end = at < 0 ? text.length : at - (text[at - 1] === '\r' ? 1 : 0)
  const nl = /\r\n/.test(text) ? '\r\n' : '\n'
  const plain = { from, to: from, put: 'export ' }
  const f = ts.isVariableStatement(s) ? s.declarationList.declarations[0].initializer : s
  if (end - from + 7 <= width || !f || !ts.isFunctionLike(f) || !f.body) return plain
  const body = f.body.getStart(src)
  if (body > end) return plain
  if (ts.isArrowFunction(f) && !ts.isBlock(f.body)) {
    const arrow = f.equalsGreaterThanToken.end
    if (s.end !== end || arrow - from + 7 > width || /[([{`]/.test(text[body])) return plain
    return { from, to: body, put: 'export ' + text.slice(from, arrow) + nl + pad }
  }
  const list = f.parameters
  const close = text.indexOf(')', list.end)
  if (!list.length || text[list.pos - 1] !== '(' || close > end) return plain
  if (list.some((p) => ts.isObjectBindingPattern(p.name)) || /\/[/*]/.test(text.slice(list.pos, close)))
    return plain
  const rows = list.map((p, i) => pad + p.getText(src) + (i < list.length - 1 || comma ? ',' : ''))
  return { from, to: close, put: 'export ' + text.slice(from, list.pos) + nl + rows.join(nl) + nl }
}
const isRelative = (spec) => spec.startsWith('.')
const entry = (from, to) => (from === to ? to : `${from} as ${to}`)

// ---------------------------------------------------------------- what nobody needs any more
// Nothing happens when this is not there: no call, no file that is read, no counter that starts.
const MAKES = new Set(['Set', 'Map', 'WeakMap', 'WeakSet', 'RegExp', 'TextEncoder', 'TextDecoder'])
// String.fromCharCode(27), Math.max(1, 2), Symbol('x'), ['a', 'b'].join('|')
const ONLY_SAYS =
  /^(String|Number|Boolean|Symbol|BigInt|(String|Math|Number|Object|Array|JSON|Symbol|RegExp)\.(?!assign|define|set)\w+)$/
const PASSES_ON = new Set(
  'join split concat slice map filter flatMap toLowerCase toUpperCase trim repeat replace replaceAll padStart padEnd'.split(
    ' ',
  ),
)
function isStill(e) {
  if (!e) return true
  if (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isSatisfiesExpression(e))
    return isStill(e.expression)
  if (ts.isPrefixUnaryExpression(e)) return isStill(e.operand)
  if (ts.isBinaryExpression(e))
    return e.operatorToken.kind < ts.SyntaxKind.FirstAssignment ||
      e.operatorToken.kind > ts.SyntaxKind.LastAssignment
      ? isStill(e.left) && isStill(e.right)
      : false
  if (ts.isArrayLiteralExpression(e)) return e.elements.every(isStill)
  if (ts.isObjectLiteralExpression(e))
    return e.properties.every(
      (p) =>
        ts.isMethodDeclaration(p) ||
        ts.isShorthandPropertyAssignment(p) ||
        (ts.isPropertyAssignment(p) && isStill(p.initializer)),
    )
  if (ts.isTemplateExpression(e)) return e.templateSpans.every((x) => isStill(x.expression))
  if (ts.isPropertyAccessExpression(e)) return isStill(e.expression)
  if (ts.isCallExpression(e)) {
    const f = e.expression
    const says =
      ONLY_SAYS.test(f.getText()) ||
      (ts.isPropertyAccessExpression(f) && PASSES_ON.has(f.name.text) && isStill(f.expression))
    return says && e.arguments.every(isStill)
  }
  if (ts.isNewExpression(e))
    return ts.isIdentifier(e.expression) && MAKES.has(e.expression.text) && (e.arguments ?? []).every(isStill)
  return (
    ts.isLiteralExpression(e) ||
    ts.isIdentifier(e) ||
    ts.isFunctionLike(e) ||
    [ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(e.kind)
  )
}
const isPlainCall = (id, max) =>
  ts.isTypeQueryNode(id.parent) ||
  (ts.isCallExpression(id.parent) &&
    id.parent.expression === id &&
    id.parent.arguments.length <= max &&
    !id.parent.arguments.some(ts.isSpreadElement))
const inside = (n, ranges, src) => {
  const at = n.getStart(src)
  return ranges.some((r) => at >= r.from && at < r.to)
}

// ---------------------------------------------------------------- a function that moves
// The code of a function, ready to live in another file: its comment, whatever only it has used in this one, and what it
// imports. Gives { code, needs: [{ from, name, as, type }], names }, or says no when it is tied to the rest of the file.
export function take(file, text, name) {
  const file_ = read(file, text)
  const { src } = file_
  const { uses, target, symbol } = meanings(file_)
  const at = home(src, name)
  const top = new Map() // symbol -> where it is declared at the top of the file
  for (const s of src.statements) {
    if (ts.isImportDeclaration(s)) {
      const c = s.importClause
      const from = s.moduleSpecifier.text
      const add = (id, name, type) => top.set(symbol(id), { from, name, as: id.text, type })
      if (c?.name) add(c.name, 'default', c.isTypeOnly)
      if (c?.namedBindings && ts.isNamespaceImport(c.namedBindings))
        add(c.namedBindings.name, '*', c.isTypeOnly)
      else
        for (const e of c?.namedBindings?.elements ?? [])
          add(e.name, (e.propertyName ?? e.name).text, c.isTypeOnly || e.isTypeOnly)
    } else if (ts.isVariableStatement(s)) {
      for (const d of s.declarationList.declarations)
        if (ts.isIdentifier(d.name))
          top.set(symbol(d.name), { s, id: d.name, alone: s.declarationList.declarations.length === 1, d })
    } else if (s.name && ts.isIdentifier(s.name)) {
      const id = symbol(s.name)
      top.set(id, { s, id: s.name, alone: true, all: [...(top.get(id)?.all ?? []), s] })
    }
  }
  const moves = new Set(at.map(({ s }) => s))
  const needs = new Map()
  const look = (n) => {
    if (ts.isIdentifier(n)) {
      const it = top.get(target(n))
      if (it?.from) needs.set(it.as, it)
      else if (it && !moves.has(it.s)) {
        const still =
          ts.isFunctionDeclaration(it.s) ||
          isType(it.s) ||
          (it.d && it.s.declarationList.flags & ts.NodeFlags.Const && isStill(it.d.initializer))
        if (!it.alone || !still || isExported(it.s)) throw new No('tangled')
        for (const s of it.all ?? [it.s]) moves.add(s)
        for (const s of it.all ?? [it.s]) ts.forEachChild(s, look)
      }
    }
    ts.forEachChild(n, look)
  }
  for (const { s } of at) look(s)
  // Somebody else in this file needs that helper as well.
  for (const s of moves) {
    if (at.some((a) => a.s === s)) continue
    const id = ts.isVariableStatement(s) ? s.declarationList.declarations[0].name : s.name
    if (uses(id).some((x) => ![...moves].some((m) => x.pos >= m.pos && x.end <= m.end)))
      throw new No('tangled')
  }
  const parts = src.statements
    .filter((s) => moves.has(s))
    .map((s) => {
      const { from, to } = span(src, s)
      const code = text.slice(from, to).trim()
      if (!at.some((a) => a.s === s) || isExported(s))
        return code.replace(/^((?:\/\*[\s\S]*?\*\/|\/\/.*|\s)*)export default /, '$1export ')
      const out = handOut(src, s, widthOf(src))
      return (text.slice(from, out.from) + out.put + text.slice(out.to, to)).trim()
    })
  return {
    code: parts.join('\n\n').replace(/\r\n/g, '\n'),
    needs: [...needs.values()],
    names: [...moves].map((s) =>
      ts.isVariableStatement(s) ? s.declarationList.declarations[0].name.text : s.name.text,
    ),
  }
}

// ---------------------------------------------------------------- the file as it will be
// drop: [{ name, spec, kept }] for functions that come from another file now, where kept is what they are called there
// ('default' for the main export), or [{ name, same }] when the one to use instead has a name in this file already.
// hand: names of functions that others are going to import from here.
// add: [{ code, needs }] from take(), functions that move in at the end. like: { file, text } to write like when this file is
// a new one.
// Gives { text, removed, added, gone }: how many lines went and came, and which helpers nobody needed any more.
export function rewrite(file, text, { drop = [], hand = [], add = [], like }) {
  const file_ = read(file, text)
  const { src } = file_
  if (src.parseDiagnostics.length) throw new No('unreadable')
  const { uses, isFree } = meanings(file_)
  const model = text || !like ? src : read(like.file, like.text).src
  const nl = /\r\n/.test(model.text) ? '\r\n' : '\n'
  const q = quoteOf(model)
  const semi = semicolons(model) ? ';' : ''
  const edits = [] // { from, to, put }
  const ranges = []
  const cut = (s) => {
    const r = span(src, s)
    ranges.push(r)
    return r
  }

  const jobs = drop.map((x) => {
    const at = home(src, x.name)
    const own = at[0].name
    const refs = uses(own).filter((id) => !at.some(({ s }) => id.pos >= s.pos && id.end <= s.end))
    for (const id of refs) {
      const p = id.parent
      if (ts.isBinaryExpression(p) && p.left === id && p.operatorToken.kind === ts.SyntaxKind.EqualsToken)
        throw new No('variable')
      if (!ts.isPropertyAccessExpression(p) || p.expression !== id) continue
      // clip.cache = {} and String(clip.toString()) are about this very function.
      if (p.name.text === 'toString') throw new No('text')
      let top = p
      while (ts.isPropertyAccessExpression(top.parent) || ts.isElementAccessExpression(top.parent))
        top = top.parent
      if (
        ts.isBinaryExpression(top.parent) &&
        top.parent.left === top &&
        top.parent.operatorToken.kind === ts.SyntaxKind.EqualsToken
      )
        throw new No('attached')
    }
    if (refs.some((id) => ts.isTemplateSpan(id.parent))) throw new No('text')
    const exp = at.some(({ s }) => isExported(s))
    // The one that stays takes more than this one. list.map(cut) would hand it the index as well.
    if (x.max !== undefined && (exp || refs.some((id) => !isPlainCall(id, x.max)))) throw new No('more')
    return {
      ...x,
      at,
      own,
      refs,
      exp,
      main: at.some(({ s }) => isDefault(s)),
    }
  })
  for (const j of jobs) for (const { s } of j.at) cut(s)

  // Whatever only the ones that go away have used goes with them, one after the other.
  const names = []
  for (const s of src.statements) {
    if (ts.isImportDeclaration(s)) {
      const c = s.importClause
      if (c?.name) names.push({ s, id: c.name, part: c })
      if (c?.namedBindings && ts.isNamespaceImport(c.namedBindings))
        names.push({ s, id: c.namedBindings.name, part: c.namedBindings })
      else for (const e of c?.namedBindings?.elements ?? []) names.push({ s, id: e.name, part: e })
    } else if (ts.isVariableStatement(s)) {
      const [d, ...more] = s.declarationList.declarations
      if (
        !more.length &&
        ts.isIdentifier(d.name) &&
        !isExported(s) &&
        s.declarationList.flags & ts.NodeFlags.Const &&
        isStill(d.initializer)
      )
        names.push({ s, id: d.name })
    } else if ((ts.isFunctionDeclaration(s) || isType(s)) && s.name && !isExported(s))
      names.push({ s, id: s.name })
  }
  const jsx = src.languageVariant === ts.LanguageVariant.JSX && /<\/|\/>/.test(text)
  const mine = new Set(jobs.flatMap((j) => j.at.map((a) => a.s)))
  const gone = new Set()
  for (let more = true; more;) {
    more = false
    for (const x of names) {
      if (gone.has(x) || mine.has(x.s) || hand.includes(x.id.text)) continue
      if (jsx && /^(React|Preact|h)$/.test(x.id.text)) continue
      // A function with several signatures, or a type with the same name, is there more than once.
      const all = names.filter((y) => y.id.text === x.id.text)
      const refs = uses(x.id).filter(
        (id) => !all.some((y) => (y.part ? id === y.id : id.pos >= y.s.pos && id.end <= y.s.end)),
      )
      if (!refs.length || refs.some((id) => !inside(id, ranges, src))) continue
      for (const y of all) {
        gone.add(y)
        if (!y.part) cut(y.s)
      }
      more = true
    }
  }

  // The new names: rename, import, hand on.
  const wanted = new Map() // where it is from -> [[what it is called there, what it is called here]]
  const lines = [] // [where the function was, a whole line or [what to hand on, where it is from]]
  const stillUsed = (j) => j.refs.filter((id) => !inside(id, ranges, src))
  for (const j of jobs) {
    const refs = stillUsed(j)
    if (j.same) {
      const there = home(src, j.same)
      for (const id of refs) {
        if (!isFree(j.same, id, there[0].name)) throw new No('shadow')
        const p = id.parent
        const put = ts.isShorthandPropertyAssignment(p)
          ? `${j.name}: ${j.same}`
          : ts.isExportSpecifier(p) && !p.propertyName
            ? `${j.same} as ${j.name}`
            : j.same
        edits.push({ from: id.getStart(src), to: id.end, put })
      }
      if (j.main) lines.push([j, `export default ${j.same}${semi}`])
      else if (j.exp) lines.push([j, [`${j.same} as ${j.name}`, '']])
      continue
    }
    if (refs.length) (wanted.get(j.spec) ?? wanted.set(j.spec, []).get(j.spec)).push([j.kept, j.name])
    if (!j.exp) continue
    if (!refs.length) lines.push([j, [entry(j.kept, j.main ? 'default' : j.name), ` from ${q}${j.spec}${q}`]])
    else lines.push([j, j.main ? `export default ${j.name}${semi}` : [j.name, '']])
  }

  // What the functions that move in have to bring along, unless it is here already.
  const whole = []
  const own = new Map()
  for (const st of importsOf(src)) {
    const c = st.importClause
    const from = st.moduleSpecifier.text
    if (c?.name) own.set(c.name.text, from + ' default')
    if (c?.namedBindings && ts.isNamespaceImport(c.namedBindings))
      own.set(c.namedBindings.name.text, from + ' *')
    else
      for (const e of c?.namedBindings?.elements ?? [])
        own.set(e.name.text, `${from} ${(e.propertyName ?? e.name).text}`)
  }
  for (const { from, name, as, type } of add.flatMap((x) => x.needs)) {
    if (own.get(as) === `${from} ${name}`) continue
    if (own.has(as) || declares(src, as)) throw new No('shadow')
    own.set(as, `${from} ${name}`)
    if (name === '*')
      whole.push({ spec: from, line: `import ${type ? 'type ' : ''}* as ${as} from ${q}${from}${q}${semi}` })
    else if (type)
      whole.push({
        spec: from,
        line: `import type ${name === 'default' ? as : `{ ${entry(name, as)} }`} from ${q}${from}${q}${semi}`,
      })
    else (wanted.get(from) ?? wanted.set(from, []).get(from)).push([name, as])
  }
  for (const { names } of add) if (names.some((n) => own.has(n) || declares(src, n))) throw new No('shadow')

  // Imports that lose a name, and imports that get one.
  const lost = Map.groupBy(
    [...gone].filter((x) => x.part),
    (x) => x.s,
  )
  const touched = new Map()
  for (const [s, list] of lost) touched.set(s, { without: new Set(list.map((x) => x.id)), more: [] })
  for (const [spec, list] of wanted) {
    const s = importsOf(src).find((s) => {
      const c = s.importClause
      const n = c?.namedBindings
      return (
        s.moduleSpecifier.text === spec && c && !c.isTypeOnly && !s.attributes && (!n || ts.isNamedImports(n))
      )
    })
    if (!s) continue
    const main = list.find(([kept]) => kept === 'default')
    if (main && s.importClause.name) continue
    touched.set(s, { without: new Set(), ...touched.get(s), more: list })
    wanted.delete(spec)
  }
  // One line, or one name on each, as in the rest of the file.
  const spread = widthOf(model)
  // tall: somebody has put them on several lines although they would have fitted on one.
  const sentence = (word, main, names, rest, tall = false) => {
    const front = `${word} ${[main, names.length ? '{' : ''].filter(Boolean).join(', ')}`
    const short = names.length ? `${front} ${names.join(', ')} }${rest}` : front + rest
    if (!names.length || (!tall && (short.length <= spread.width || names.length < 2))) return short
    const end = spread.comma ? ',' : ''
    return (
      front +
      nl +
      names.map((x, i) => spread.pad + x + (i < names.length - 1 ? ',' : end) + nl).join('') +
      '}' +
      rest
    )
  }
  for (const [s, { without, more }] of touched) {
    const c = s.importClause
    const box = c.namedBindings
    const elements = box && ts.isNamedImports(box) ? [...box.elements] : []
    const left = elements.filter((e) => !without.has(e.name))
    const space = box && ts.isNamespaceImport(box) && !without.has(box.name) ? box.getText(src) : null
    const named = more.filter(([kept]) => kept !== 'default').map(([a, b]) => entry(a, b))
    const main =
      c.name && !without.has(c.name) ? c.name.text : (more.find(([kept]) => kept === 'default')?.[1] ?? '')
    if (!left.length && !named.length && !main && !space) {
      cut(s)
      continue
    }
    const names = left.map((e) => e.getText(src))
    const key = (x) => x.replace(/^type /, '').toLowerCase()
    // In its place, when they are sorted.
    const sorted = names.every((x, k) => !k || key(names[k - 1]) <= key(x))
    for (const x of named) {
      const at = sorted ? names.findIndex((y) => key(y) > key(x)) : -1
      names.splice(at < 0 ? names.length : at, 0, x)
    }
    // Nothing but types is left of it: import { type Row } would still load the file.
    const isAll = !main && !space && without.size > 0 && names.every((x) => /^type\s/.test(x))
    if (isAll) names.forEach((x, i) => (names[i] = x.replace(/^type\s+/, '')))
    const word = c.isTypeOnly || isAll ? 'import type' : 'import'
    const rest = ' from ' + text.slice(s.moduleSpecifier.getStart(src), s.end)
    const inside = elements.length ? text.slice(box.getStart(src), box.end) : ''
    if (/\/[/*]/.test(inside) && left.length) {
      // Somebody has written a comment in there.
      if (without.size) throw new No('comment')
      const e = elements.at(-1).end
      const at = /^\s*,/.test(text.slice(e)) ? text.indexOf(',', e) + 1 : e
      edits.push({
        from: at,
        to: at,
        put:
          (at === e ? ',' : '') +
          named
            .map((x) => (inside.includes('\n') ? nl + spread.pad : ' ') + x + (at === e ? '' : ','))
            .join(''),
      })
    } else
      edits.push({
        from: s.getStart(src),
        to: s.end,
        put: sentence(
          word,
          [main, space].filter(Boolean).join(', '),
          names,
          rest,
          inside.includes('\n') && flat(s.getText(src)).length <= spread.width,
        ),
      })
  }
  const fresh = [...wanted].map(([spec, list]) => {
    const main = list.find(([kept]) => kept === 'default')?.[1] ?? ''
    const named = list.filter(([kept]) => kept !== 'default').map(([a, b]) => entry(a, b))
    return { spec, line: sentence('import', main, named, ` from ${q}${spec}${q}${semi}`) }
  })
  fresh.push(...whole)

  // Exports go where the first one that left has been, or below the imports when that is the top of the file.
  const above = importsOf(src).filter(
    (s) => !(touched.has(s) && ranges.some((r) => s.getStart(src) >= r.from && s.end <= r.to)),
  )
  const put = (pos, line) => edits.push({ from: pos, to: pos, put: line })
  if (above.length)
    for (const { spec, line } of fresh) {
      const same = above.filter((s) => isRelative(s.moduleSpecifier.text) === isRelative(spec))
      const anchor = same.at(-1) ?? (isRelative(spec) ? above.at(-1) : null)
      if (anchor) put(lineEnd(text, anchor.end), line + nl)
      else put(lineStart(text, above[0].getStart(src)), line + nl)
    }
  else if (fresh.length) {
    const first = src.statements.find(
      (s) => !(ts.isExpressionStatement(s) && ts.isStringLiteral(s.expression)),
    )
    put(
      first ? span(src, first).from : text.length,
      fresh.map((x) => x.line).join(nl) + nl + (first ? nl : ''),
    )
  }
  if (add.length) {
    // The first lines of a new file, when every file here begins with whose it is.
    const [c] = !text && like ? (ts.getLeadingCommentRanges(like.text, 0) ?? []) : []
    const head =
      c && /copyright|licen[sc]e/i.test(like.text.slice(c.pos, c.end))
        ? like.text.slice(c.pos, c.end) + nl + nl
        : ''
    if (head) edits.unshift({ from: 0, to: 0, put: head })
    const code = add.map((x) => x.code.replaceAll('\n', nl)).join(nl + nl)
    put(
      text.length,
      (text && !text.endsWith('\n') ? nl : '') + (text.trim() || fresh.length ? nl : '') + code + nl,
    )
  }
  for (const name of hand) {
    const [{ s }] = home(src, name)
    if (!isExported(s)) edits.push(handOut(src, s, spread))
  }

  // One after the other, and never two on top of each other.
  const united = []
  for (const r of ranges.toSorted((a, b) => a.from - b.from || a.to - b.to)) {
    const last = united.at(-1)
    const between = last ? text.slice(last.to, r.from) : ''
    if (last && isBlank(between)) {
      last.gap ||= blanksFrom(between, 0) > 0
      last.to = Math.max(last.to, r.to)
    } else united.push({ ...r, put: '', gap: false })
  }
  for (const r of united) {
    // What is handed on goes where the function was.
    const here = lines.filter(([j]) => inside(j.at[0].s, [r], src)).map(([, line]) => line)
    const lists = Map.groupBy(here.filter(Array.isArray), ([, from]) => from)
    r.put = [
      ...here.filter((x) => !Array.isArray(x)),
      ...[...lists].map(([from, l]) =>
        sentence(
          'export',
          '',
          l.map(([x]) => x),
          from + semi,
        ),
      ),
    ]
      .map((x) => x + nl)
      .join('')
    // One blank line between two others is enough. But when it was in the middle of what is gone, one has to be there.
    const [above, below] = [blankAbove(text, r.from), blanksFrom(text, r.to)]
    if (r.gap && !above && (r.put || !below)) r.put = nl + r.put
    else if (!r.put && above && lineStart(text, r.to) === r.to) r.to += below
  }
  const all = [
    ...edits.filter((e) => e.from === e.to || !united.some((r) => e.from >= r.from && e.to <= r.to)),
    ...united,
  ]
  all.sort((a, b) => a.from - b.from || a.to - b.to)
  let out = ''
  let pos = 0
  for (const e of all) {
    if (e.from < pos) {
      if (e.from === e.to && e.put) {
        out += e.put // a new line where something else has just gone
        continue
      }
      throw new No('unreadable')
    }
    out += text.slice(pos, e.from) + e.put
    pos = e.to
  }
  out += text.slice(pos)
  // Nothing at the end but one line end, if there was one.
  if (united.length && isBlank(text.slice(united.at(-1).to)))
    out = out.replace(/\s+$/, '') + (/\n$/.test(text) ? nl : '')
  check(file, src, out, { mine, gone, touched, jobs, hand })
  const count = (s) => (s ? s.split('\n').length - (s.endsWith('\n') ? 1 : 0) : 0)
  return {
    text: out,
    lines: count(text) - count(out),
    gone: [...new Set([...gone].filter((x) => !x.part).map((x) => x.id.text))],
  }
}

// Every other statement has to be there still, word for word and in the same order. Without semicolons two lines can
// become one when what was between them is gone.
function check(file, src, out, { mine, gone, touched, jobs, hand }) {
  const now = ts.createSourceFile(file, out, ts.ScriptTarget.Latest, true, KIND[file.at(-1)])
  if (now.parseDiagnostics.length) throw new No('unreadable')
  const skip = new Set([...mine, ...[...gone].filter((x) => !x.part).map((x) => x.s), ...touched.keys()])
  const renamed = new Set(jobs.filter((j) => j.same).flatMap((j) => j.refs))
  const handed = new Set(hand)
  const changed = (s) => {
    let yes = false
    const walk = (n) => {
      if (renamed.has(n)) yes = true
      else if (!yes) ts.forEachChild(n, walk)
    }
    if (renamed.size) walk(s)
    return (
      yes ||
      (s.name && handed.has(s.name.text)) ||
      (ts.isVariableStatement(s) &&
        s.declarationList.declarations.some((d) => ts.isIdentifier(d.name) && handed.has(d.name.text)))
    )
  }
  const was = src.statements.filter((s) => !skip.has(s))
  const is = now.statements.map((s) => s.getText(now))
  let k = 0
  for (const s of was) {
    if (changed(s)) continue
    const at = is.indexOf(s.getText(src), k)
    if (at < 0) throw new No('unreadable')
    k = at + 1
  }
}
