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

// Is there something of this name at the top of the file? An import, or a piece of const { a, b } = x as well.
const ANY = ts.SymbolFlags.Value | ts.SymbolFlags.Type | ts.SymbolFlags.Namespace | ts.SymbolFlags.Alias
const declares = ({ src, checker }, name) => Boolean(checker.resolveName(name, src.endOfFileToken, ANY, true))
// A name that stands for itself, and not for something with this name: x.name, { name: 1 }, <a name="b">.
const isLabel = (id) => {
  const p = id.parent
  if (ts.isPropertyAccessExpression(p)) return p.name === id
  if (ts.isQualifiedName(p)) return p.right === id
  if (ts.isBindingElement(p) || ts.isImportSpecifier(p)) return p.propertyName === id
  if (ts.isExportSpecifier(p))
    return Boolean(p.parent.parent.moduleSpecifier) || (p.propertyName !== undefined && p.name === id)
  return (
    (p.name === id &&
      (ts.isPropertyAssignment(p) ||
        ts.isClassElement(p) ||
        ts.isTypeElement(p) ||
        ts.isEnumMember(p) ||
        ts.isJsxAttribute(p) ||
        ts.isNamedTupleMember(p) ||
        ts.isNamespaceExport(p) ||
        ts.isMetaProperty(p))) ||
    ts.isLabeledStatement(p) ||
    ts.isBreakOrContinueStatement(p) ||
    ts.isImportTypeNode(p) ||
    ts.isImportAttribute(p) ||
    ts.isJsxNamespacedName(p)
  )
}
// The names that nobody in this file has declared: console, Map, and whatever has got lost.
function strangers({ src, checker }) {
  const out = new Set()
  const walk = (n) => {
    if (ts.isIdentifier(n) && !out.has(n.text) && !isLabel(n) && !checker.resolveName(n.text, n, ANY, false))
      out.add(n.text)
    ts.forEachChild(n, walk)
  }
  walk(src)
  return out
}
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
  if (out.filter(({ s }) => s.body).length > 1) throw new No('several')
  return out
}

// ---------------------------------------------------------------- what goes with a statement
// Comments that belong to the file or to a whole part of it.
const STAYS =
  /^\/\*!|eslint-(disable|enable)(?!-)|biome-ignore-all|@ts-(no)?check|@(fileoverview|file|packageDocumentation|module|typedef|callback|import|flow|format|generated|(vitest|jest)-environment)\b|@jsx|(istanbul|c8|v8) ignore file|^\/\/\s*#(end)?region|^\/\/\/\s*<|^\/\/{4,}|^\/[/*]\s*[-=*#~─━]{3,}|[-=*#~─━]{3,}\s*(\*\/)?$/i
// /* global $ */, and not "Global settings"
const TOOLS = /^\/\*\s*(globals?|exported|eslint|eslint-env)\s/
const LICENCE =
  /copyright|©|\(c\)\s*\d|SPDX-|@licen[sc]e\b|licen[sc]ed under|all rights reserved|permission is hereby/i
// ------- small things -------
const LINES = /^\/\/\/{4,}|^\/[/*]\s*[-=*#~─━]{3,}|[-=*#~─━]{3,}\s*(\*\/)?$/
// Only a line, without a word in it. What stands next to it belongs to it.
const RULER = /^\/\/\s*[-=*#~─━/]{3,}[-=*#~─━/\s]*$/
// These are about the very next line.
const NEXT =
  /(eslint|oxlint|tslint:|biome|prettier|deno-lint|c8|v8|istanbul)[- ]?(disable-next-line|ignore)|@ts-(ignore|expect-error)/
const lineStart = (text, pos) => text.lastIndexOf('\n', pos - 1) + 1
const lineEnd = (text, pos) => {
  const k = text.indexOf('\n', pos)
  return k < 0 ? text.length : k + 1
}
const isBlank = (s) => /^[ \t\r\n]*$/.test(s)
const hasGap = (s) => /\n[ \t]*\r?\n/.test(s)

// The comments above a statement. Lines with // right below each other are one of them: nobody wants half of a licence.
function commentsAbove(src, s) {
  const { text } = src
  const out = []
  for (const c of ts.getLeadingCommentRanges(text, s.pos) ?? []) {
    const last = out.at(-1)
    const isLine = c.kind === ts.SyntaxKind.SingleLineCommentTrivia
    if (last && isLine && last.lines && !hasGap(text.slice(last.to, c.pos))) {
      last.to = c.end
      last.lines.push(c)
    } else out.push({ from: c.pos, to: c.end, lines: isLine ? [c] : null })
  }
  return out
}
// 'use strict', 'use client'
const isDirective = (s) => ts.isExpressionStatement(s) && ts.isStringLiteral(s.expression)
// Is there another import right below this one?
const hasMore = (src, s) => {
  const next = src.statements[src.statements.indexOf(s) + 1]
  const between = next && ts.isImportDeclaration(next) ? src.text.slice(s.end, next.getStart(src)) : null
  return between !== null && isBlank(between) && !hasGap(between)
}
// How far up a statement goes. What stands on top of the first import is about the file, and "// Utils" is about all that
// follow. So when an import goes, only what is said to the tools goes along, or one line above an import that stands alone.
function startOf(src, s) {
  const { text } = src
  let from = s.getStart(src)
  const isTop = src.statements.find((x) => !isDirective(x)) === s
  const isImport = ts.isImportDeclaration(s) && (isTop || hasMore(src, s))
  let doc = false
  for (const c of commentsAbove(src, s).reverse()) {
    const said = text.slice(c.from, c.to)
    const lines = c.lines?.map((l) => text.slice(l.pos, l.end)) ?? [said]
    if (hasGap(text.slice(c.to, from)) || LICENCE.test(said) || lines.some((l) => RULER.test(l))) break
    if (isTop && /licen[sc]e/i.test(said)) break
    if (isImport ? !NEXT.test(lines.at(-1)) : doc && said.startsWith('/**')) break
    if (ts.isImportDeclaration(s) && !isImport && said.includes('\n')) break
    const k = lines.findLastIndex((l) => STAYS.test(l) || TOOLS.test(l) || (isImport && !NEXT.test(l)))
    if (k >= 0) {
      // // ------- small things ------- and below it what this one does.
      if (c.lines && k < lines.length - 1) from = c.lines[k + 1].pos
      break
    }
    // Only the last /** */ is about the function.
    doc ||= said.startsWith('/**')
    from = c.from
  }
  const start = lineStart(text, from)
  return isBlank(text.slice(start, from)) ? start : from
}

// From the comment right above it to the end of its last line.
function span(src, s) {
  const { text } = src
  const from = startOf(src, s)
  // Without semicolons some lines begin with one, and that one belongs to the line.
  let to = s.end - (/\r?\n[ \t]*;$/.exec(text.slice(s.getStart(src), s.end))?.[0].length ?? 0)
  const after = ts.getTrailingCommentRanges(text, to)?.at(-1)
  if (after) to = after.end
  const end = lineEnd(text, to)
  if (isBlank(text.slice(to, end))) to = end
  return { from, to }
}
// An eslint-disable and its eslint-enable, or a #region and its #endregion, with nothing in between any more.
function withPair(text, { from, to }) {
  const above = /^[ \t]*(?:\/\*\s*eslint-disable\b([^*]*)\*\/|\/\/\s*#region\b.*)\s*$/
  const below = /^\s*(?:\/\*\s*eslint-enable\b([^*]*)\*\/|\/\/\s*#endregion\b.*)[ \t]*(\r?\n|$)/
  const start = lineStart(text, text.slice(0, from).trimEnd().length)
  const [one, two] = [above.exec(text.slice(start, from)), below.exec(text.slice(to))]
  const isPair =
    one && two && (one[1] === undefined) === (two[1] === undefined) && one[1]?.trim() === two[1]?.trim()
  return isPair ? { from: start, to: to + two[0].length } : {}
}
const blankAbove = (text, pos) => pos === 0 || /\n[ \t]*\r?\n$/.test(text.slice(0, pos))
const blanksFrom = (text, pos) => /^([ \t]*\r?\n)*/.exec(text.slice(pos))[0].length

// ---------------------------------------------------------------- imports
const importsOf = (src) => src.statements.filter(ts.isImportDeclaration)
// The quotes and the spaces in braces that somebody uses, or null when nothing in the file says it. The quotes in
// <a href="x"> are the same everywhere. And don't count this one.
function habits(src) {
  const quotes = { "'": 0, '"': 0 }
  const rooms = { ' ': 0, '': 0 }
  const walk = (n) => {
    if (ts.isStringLiteral(n) && !ts.isJsxAttribute(n.parent)) quotes[src.text[n.getStart(src)]]++
    // { a, b } or {a, b}
    const isBox =
      ts.isObjectLiteralExpression(n) ||
      ts.isObjectBindingPattern(n) ||
      ts.isNamedImports(n) ||
      ts.isNamedExports(n)
    const next = isBox && (n.elements ?? n.properties).length ? src.text[n.getStart(src) + 1] : '\n'
    if (!/[\r\n]/.test(next)) rooms[next === ' ' ? ' ' : '']++
    ts.forEachChild(n, walk)
  }
  walk(src)
  const most = (n) => {
    const [[a, x], [b, y]] = Object.entries(n)
    return x === y ? null : x > y ? a : b
  }
  return { quote: importsOf(src)[0]?.moduleSpecifier.getText(src)[0] ?? most(quotes), room: most(rooms) }
}
// Most of the lines decide, not one that came from somewhere else.
const lineEndOf = (text) =>
  (text.match(/\r\n/g) ?? []).length * 2 > (text.match(/\n/g) ?? []).length ? '\r\n' : '\n'
const semicolons = (src) => {
  const all = src.statements.filter((s) => ts.isImportDeclaration(s) || ts.isVariableStatement(s))
  if (!all.length) return /;[ \t]*\r?$/m.test(src.text)
  return all.filter((s) => /\S[ \t]*;$/.test(s.getText(src))).length * 2 >= all.length
}
const flat = (text) => text.replace(/\s+/g, ' ').replace(', }', ' }')
// How long a line may be here. What could have been broken and was not, fits. What stands on several lines although it could
// be one, does not fit. A long text or a comment says nothing: nobody can break those.
const WIDTHS = [80, 90, 100, 110, 120, 140, 160]
function lengthOf(src) {
  const { text } = src
  // A tab may count as two or as four, and nobody says which.
  const wide = (l, tab) => l.replaceAll('\t', tab).length
  let least = 0
  let most = Infinity
  let ends = null // is there a comma after the last parameter? Some have it in an import, and not there.
  const quiet = [] // templates
  const see = (from, to, items) => {
    const said = text.slice(from, to)
    if (
      items.length < 2 ||
      !/^[([{]\s*\n/.test(said) ||
      /[`<]|\/[/*]|=>|function/.test(said) ||
      said.lastIndexOf('{') > 0
    )
      return
    const end = lineEnd(text, to)
    const rest = text
      .slice(to, end)
      .replace(/\s*\/\/.*$/, '')
      .trimEnd()
    if (/[([{]$|=>/.test(rest)) return
    const one = flat(said)
      .replace(/,? ([)\]])$/, '$1')
      .replace(/^([([]) /, '$1')
    most = Math.min(most, wide(text.slice(lineStart(text, from), from) + one + rest, '    '))
  }
  const list = (from, to, items) => {
    if (items.length && /\n\s*$/.test(text.slice(items.end, to - 1))) ends ??= items.hasTrailingComma
    see(from, to, items)
  }
  const walk = (n) => {
    const box = ts.isImportDeclaration(n)
      ? n.importClause?.namedBindings
      : ts.isExportDeclaration(n)
        ? n.exportClause
        : null
    if (box?.elements) return see(box.getStart(src), box.end, box.elements)
    if (ts.isTemplateExpression(n) || ts.isNoSubstitutionTemplateLiteral(n)) quiet.push(n)
    if (ts.isCallExpression(n)) list(n.arguments.pos - 1, n.end, n.arguments)
    else if (ts.isFunctionLike(n) && n.parameters && text[n.parameters.pos - 1] === '(')
      list(n.parameters.pos - 1, text.indexOf(')', n.parameters.end) + 1, n.parameters)
    ts.forEachChild(n, walk)
  }
  walk(src)
  let at = 0
  for (const l of text.split('\n')) {
    const from = at
    at += l.length + 1
    const code = l.replace(/\s*(\/\/|\/\*).*$/, '').trimEnd()
    const n = wide(code, '  ')
    if (n <= Math.max(least, WIDTHS[0]) || /^\s*\*|^\s*(import|export|\} from)\b.*\bfrom\b/.test(l)) continue
    if (/(["'])(?:(?!\1).){25,}\1/.test(code) || quiet.some((n) => n.pos < at && n.end > from)) continue
    if (/, | && | \|\| | \?\?? |=> |\{ | = |\(.*\)/.test(code)) least = n
  }
  const all = WIDTHS.filter((w) => w < most)
  return { width: all.find((w) => w >= least) ?? all.at(-1) ?? WIDTHS[0], ends }
}
// How names are written that do not fit on one line.
function widthOf(src) {
  const { width, ends } = lengthOf(src)
  const comma =
    importsOf(src).findLast(
      ({ importClause: c }) => c?.namedBindings?.elements && c.namedBindings.getText(src).includes('\n'),
    )?.importClause.namedBindings.elements.hasTrailingComma ?? true
  const pad = /^(\t| {2,4})\S/m.exec(src.text)?.[1] ?? '  '
  return { width, comma, pad, ends: ends ?? comma }
}
// The word export in front of a function. When the line gets too long for that, it is broken the way a formatter would do
// it. Gives what to put in the place of what.
function handOut(src, s, { width, comma, pad, ends }) {
  const { text } = src
  const from = s.getStart(src)
  const at = text.indexOf('\n', from)
  const end = at < 0 ? text.length : at - (text[at - 1] === '\r' ? 1 : 0)
  const nl = lineEndOf(text)
  const plain = { from, to: from, put: 'export ' }
  const f = ts.isVariableStatement(s) ? s.declarationList.declarations[0].initializer : s
  if (end - from + 7 <= width || !f || !ts.isFunctionLike(f) || !f.body) return plain
  const isShort = ts.isArrowFunction(f) && !ts.isBlock(f.body)
  if (isShort && s.end === end) {
    const body = f.body.getStart(src)
    const arrow = f.equalsGreaterThanToken.end
    if (arrow - from + 7 > width || /[([{`]/.test(text[body])) return plain
    return { from, to: body, put: 'export ' + text.slice(from, arrow) + nl + pad }
  }
  if ((isShort ? f.equalsGreaterThanToken.end : f.body.getStart(src)) > end) return plain
  const [one, ...more] = f.parameters
  const list = one && !more.length && ts.isObjectBindingPattern(one.name) ? one.name.elements : f.parameters
  const isBox = list !== f.parameters
  const close = text.indexOf(isBox ? '}' : ')', list.end)
  if (!list.length || text[list.pos - 1] !== (isBox ? '{' : '(') || close > end) return plain
  if (/\/[/*]/.test(text.slice(list.pos, close)) || (isBox && one.type && ts.isTypeLiteralNode(one.type)))
    return plain
  if (!isBox && list.some((p) => ts.isObjectBindingPattern(p.name))) return plain
  // No comma after ...rest, that is not JavaScript.
  const last = (isBox ? comma : ends) && !list.at(-1).dotDotDotToken ? ',' : ''
  const rows = list.map((p, i) => pad + p.getText(src) + (i < list.length - 1 ? ',' : last))
  return { from, to: close, put: 'export ' + text.slice(from, list.pos) + nl + rows.join(nl) + nl }
}
const isRelative = (spec) => spec.startsWith('.')
// Next to which import a new one goes: [that one, whether it comes behind it]. Behind the last one of its kind, or where it
// belongs when they are in order. import './style.css' comes last on purpose.
function placeOf(src, above, spec) {
  const kind = above.filter((s) => isRelative(s.moduleSpecifier.text) === isRelative(spec))
  const last = kind.findLast((s) => s.importClause) ?? kind.at(-1)
  if (!last) return isRelative(spec) ? [above.at(-1), true] : [above[0], false]
  const block = [last]
  for (let k = kind.indexOf(last); k > 0; k--) {
    const between = src.text.slice(kind[k - 1].end, kind[k].getStart(src))
    if (!isBlank(between) || hasGap(between)) break
    block.unshift(kind[k - 1])
  }
  const key = (s) => s.moduleSpecifier.text.toLowerCase()
  if (block.length < 3 || block.some((s, k) => k && key(block[k - 1]) > key(s))) return [last, true]
  const after = block.findLast((s) => key(s) <= spec.toLowerCase())
  return after ? [after, true] : [block[0], false]
}
// Where the first import goes when there is none: below what is about the whole file, and above everything else. A region
// and "// ------- Texts -------" are about what comes next.
function topOf(src, first) {
  const { text } = src
  let from = startOf(src, first)
  for (const c of commentsAbove(src, first).reverse()) {
    if (c.from >= from) continue
    const said = text.slice(c.from, c.to)
    const words = said.match(/[\p{L}\d]+/gu) ?? []
    const isTitle = (RULER.test(said.split('\n')[0]) || LINES.test(said)) && words.length < 5
    if (!/^\/\/\s*#region/.test(said) && (!isTitle || LICENCE.test(said) || hasGap(text.slice(c.to, from))))
      break
    from = c.from
  }
  return from
}
const entry = (from, to) => (from === to ? to : `${from} as ${to}`)

// ---------------------------------------------------------------- what nobody needs any more
// Nothing happens when this is not there: no call, no file that is read, no counter that starts.
const MAKES =
  /^(Set|Map|WeakMap|WeakSet|RegExp|TextEncoder|TextDecoder|Array|(Big)?(Uint|Int)\d+(Clamped)?Array|Float\d+Array|Intl\.\w+)$/
// String.fromCharCode(27), Math.max(1, 2), Symbol('x'), ['a', 'b'].join('|')
const ONLY_SAYS =
  /^(String|Number|Boolean|Symbol|BigInt|parseInt|parseFloat|(String|Math|Number|Object|Array|JSON|Symbol|RegExp)\.(?!assign|define|set)\w+)$/
const PASSES_ON = new Set(
  'join split concat slice map filter flatMap toLowerCase toUpperCase trim repeat replace replaceAll padStart padEnd includes startsWith endsWith at charAt charCodeAt keys values entries toString'.split(
    ' ',
  ),
)
// ['a', 'b'].map(note) calls note() right there, and so does JSON.parse(text, note).
const CALLS_FIRST = /^(map|filter|flatMap)$/
const CALLS_SECOND = /^(replace|replaceAll|from|parse|stringify|groupBy)$/
// Object.freeze(shared) does something to a thing that others have as well.
const CHANGES = /^Object\.(freeze|seal|preventExtensions)$/
const isMine = (e) =>
  ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isSatisfiesExpression(e)
    ? isMine(e.expression)
    : !ts.isIdentifier(e) && !ts.isPropertyAccessExpression(e) && !ts.isElementAccessExpression(e)
function isStill(e, deep = 0) {
  if (!e) return true
  const still = (x) => isStill(x, deep)
  if (
    ts.isParenthesizedExpression(e) ||
    ts.isAsExpression(e) ||
    ts.isSatisfiesExpression(e) ||
    ts.isNonNullExpression(e) ||
    ts.isTypeAssertionExpression(e) ||
    ts.isTypeOfExpression(e) ||
    ts.isVoidExpression(e) ||
    ts.isSpreadElement(e) ||
    ts.isPropertyAccessExpression(e)
  )
    return still(e.expression)
  if (ts.isPrefixUnaryExpression(e))
    return (
      ![ts.SyntaxKind.PlusPlusToken, ts.SyntaxKind.MinusMinusToken].includes(e.operator) && still(e.operand)
    )
  if (ts.isBinaryExpression(e)) return !isAssignment(e) && still(e.left) && still(e.right)
  if (ts.isConditionalExpression(e)) return still(e.condition) && still(e.whenTrue) && still(e.whenFalse)
  if (ts.isElementAccessExpression(e)) return still(e.expression) && still(e.argumentExpression)
  if (ts.isArrayLiteralExpression(e)) return e.elements.every(still)
  if (ts.isObjectLiteralExpression(e))
    return e.properties.every(
      (p) =>
        (!p.name || !ts.isComputedPropertyName(p.name) || still(p.name.expression)) &&
        still(ts.isPropertyAssignment(p) ? p.initializer : ts.isSpreadAssignment(p) ? p.expression : null),
    )
  if (ts.isTemplateExpression(e)) return e.templateSpans.every((x) => still(x.expression))
  if (ts.isTaggedTemplateExpression(e)) return e.tag.getText() === 'String.raw' && still(e.template)
  if (ts.isCallExpression(e)) {
    const f = e.expression
    const name = ts.isPropertyAccessExpression(f) ? f.name.text : ''
    const says = ONLY_SAYS.test(f.getText()) || (PASSES_ON.has(name) && still(f.expression))
    if (!says || (CHANGES.test(f.getText()) && !e.arguments.every(isMine))) return false
    const called = CALLS_FIRST.test(name) ? 0 : CALLS_SECOND.test(name) ? 1 : Infinity
    return e.arguments.every((x, i) => still(x) && (i < called || onlySays(x, deep)))
  }
  if (ts.isNewExpression(e)) return MAKES.test(e.expression.getText()) && (e.arguments ?? []).every(still)
  return (
    ts.isLiteralExpression(e) ||
    ts.isIdentifier(e) ||
    ts.isFunctionLike(e) ||
    ts.isOmittedExpression(e) ||
    [ts.SyntaxKind.TrueKeyword, ts.SyntaxKind.FalseKeyword, ts.SyntaxKind.NullKeyword].includes(e.kind)
  )
}
const isAssignment = (e) =>
  e.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
  e.operatorToken.kind <= ts.SyntaxKind.LastAssignment
// A callback that does nothing but say something. When it only has a name, we look for it in this file.
function onlySays(f, deep) {
  if (ts.isIdentifier(f)) {
    if (/^(String|Number|Boolean)$/.test(f.text)) return true
    if (deep > 3) return false
    const all = f
      .getSourceFile()
      .statements.map((s) => (ts.isVariableStatement(s) ? s.declarationList.declarations[0] : s))
    const it = all.find((x) => x.name && ts.isIdentifier(x.name) && x.name.text === f.text)
    return (
      Boolean(it) &&
      (ts.isFunctionDeclaration(it)
        ? onlySays(it, deep + 1)
        : it.initializer
          ? onlySays(it.initializer, deep + 1)
          : false)
    )
  }
  if (!ts.isFunctionLike(f)) return !ts.isPropertyAccessExpression(f) && !ts.isCallExpression(f)
  const [first, ...more] = f.body && ts.isBlock(f.body) ? f.body.statements : []
  const said =
    f.body && !ts.isBlock(f.body)
      ? f.body
      : !more.length && first && ts.isReturnStatement(first) && first.expression
  return Boolean(said) && isStill(said, deep + 1)
}
// The same for a whole statement at the top of a file.
const isDecorated = (n) => Boolean(ts.canHaveDecorators(n) && ts.getDecorators(n)?.length)
const isStatic = (n) => has(n, ts.SyntaxKind.StaticKeyword)
function isQuiet(s) {
  if (ts.isVariableStatement(s))
    return (
      !(s.declarationList.flags & ts.NodeFlags.Using) &&
      s.declarationList.declarations.every((d) => ts.isIdentifier(d.name) && isStill(d.initializer))
    )
  if (ts.isEnumDeclaration(s)) return s.members.every((m) => isStill(m.initializer))
  if (ts.isClassDeclaration(s))
    return (
      ![s, ...s.members, ...s.members.flatMap((m) => m.parameters ?? [])].some(isDecorated) &&
      (s.heritageClauses ?? []).every((h) => h.types.every((x) => isStill(x.expression))) &&
      s.members.every(
        (m) =>
          !ts.isClassStaticBlockDeclaration(m) &&
          (!m.name || !ts.isComputedPropertyName(m.name) || isStill(m.name.expression)) &&
          (!isStatic(m) || isStill(m.initializer)),
      )
    )
  return (
    isType(s) ||
    ts.isFunctionDeclaration(s) ||
    ts.isImportDeclaration(s) ||
    ts.isExportDeclaration(s) ||
    ts.isEmptyStatement(s) ||
    isDirective(s)
  )
}
// page.evaluate(cut) sends the text of a function to where nothing else of its file is.
const SENT = /^(evaluate\w*|\$\$?eval|addInitScript|waitForFunction|execute(Async)?Script)$/
// clip.cache = {}, `${clip}` and clip.name are about this very function, and not about what it says.
function isAboutItself(id, { kept, same, max }) {
  let me = id
  let p = id.parent
  const isWrapped = () =>
    ts.isParenthesizedExpression(p) ||
    ts.isAsExpression(p) ||
    ts.isSatisfiesExpression(p) ||
    ts.isNonNullExpression(p) ||
    ts.isTypeAssertionExpression(p)
  const up = () => ([me, p] = [p, p.parent])
  while (isWrapped()) up()
  const isSet = () =>
    (ts.isBinaryExpression(p) && p.left === me && isAssignment(p)) ||
    ts.isPostfixUnaryExpression(p) ||
    (ts.isPrefixUnaryExpression(p) &&
      [ts.SyntaxKind.PlusPlusToken, ts.SyntaxKind.MinusMinusToken].includes(p.operator)) ||
    ts.isDeleteExpression(p)
  if (isSet()) return 'variable'
  if (ts.isTemplateSpan(p) || (ts.isBinaryExpression(p) && p.operatorToken.kind === ts.SyntaxKind.PlusToken))
    return 'text'
  if (ts.isCallExpression(p) && p.expression !== me)
    if (ts.isPropertyAccessExpression(p.expression) && SENT.test(p.expression.name.text)) return 'text'
  if (ts.isCallExpression(p) && p.arguments[0] === me) {
    const f = p.expression.getText()
    if (f === 'String') return 'text'
    if (/^Object\.(assign|define\w+|setPrototypeOf)$/.test(f)) return 'attached'
  }
  if (!(ts.isPropertyAccessExpression(p) || ts.isElementAccessExpression(p)) || p.expression !== me)
    return null
  const name = p.name?.text ?? p.argumentExpression?.text
  if (name === 'toString' || (name === 'name' && (same ?? kept) !== id.text)) return 'text'
  if (name === 'length' && max !== undefined) return 'text'
  while (
    ((ts.isPropertyAccessExpression(p) || ts.isElementAccessExpression(p)) && p.expression === me) ||
    isWrapped()
  )
    up()
  return isSet() ? 'attached' : null
}
const isPlainCall = (id, max) =>
  ts.isTypeQueryNode(id.parent) ||
  (ts.isCallExpression(id.parent) &&
    id.parent.expression === id &&
    id.parent.arguments.length <= max &&
    !id.parent.arguments.some(ts.isSpreadElement))
const isTag = (id) => ts.isJsxOpeningLikeElement(id.parent) || ts.isJsxClosingElement(id.parent)
const hasTags = (n) =>
  ts.isJsxOpeningLikeElement(n) || ts.isJsxOpeningFragment(n) || Boolean(ts.forEachChild(n, hasTags))
const isTyped = (file) => /\.[cm]?tsx?$/.test(file)
// In JavaScript the types are in the comments: [[statement, the names in there]]. Null instead of the statement when the
// comment would stay without it.
function typesInComments(src) {
  return src.statements.flatMap((s) => {
    const all = [...src.text.slice(s.pos, s.end).matchAll(/\/\*\*[\s\S]*?\*\//g)]
    const from = all.length ? startOf(src, s) - s.pos : 0
    return all.flatMap((c) => {
      const words = (c[0].match(/\{(?:[^{}]|\{[^{}]*\})*\}/g) ?? []).join().match(/[A-Za-z_$][\w$]*/g)
      return words ? [[c.index < from ? null : s, new Set(words)]] : []
    })
  })
}
// The name under which a function is imported here already.
function importedAs(src, { spec, kept }) {
  for (const s of importsOf(src)) {
    const c = s.importClause
    if (s.moduleSpecifier.text !== spec || !c || c.isTypeOnly) continue
    if (kept === 'default' && c.name) return c.name
    if (!c.namedBindings || !ts.isNamedImports(c.namedBindings)) continue
    const e = c.namedBindings.elements.find((e) => !e.isTypeOnly && (e.propertyName ?? e.name).text === kept)
    if (e) return e.name
  }
  return null
}
// function cut() is there from the first line on, and const clip is not. So whatever runs before clip is there must not
// lead to somebody who has used cut. And a function is of no use as long as a table that it needs is not there.
function isTooEarly(src, { at, own, main }, there, going) {
  const named = Map.groupBy(
    src.statements.flatMap((s) =>
      ts.isVariableStatement(s)
        ? s.declarationList.declarations.map((d) => [d.name.getText(src), s])
        : s.name
          ? [[s.name.text, s]]
          : [],
    ),
    ([name]) => name,
  )
  const isHoisted = ts.isFunctionDeclaration(there)
  let until = isHoisted ? 0 : there.pos
  const needed = new Set([there])
  const needs = (n) => {
    if (ts.isTypeNode(n)) return
    if (ts.isIdentifier(n) && !isLabel(n)) for (const [, s] of named.get(n.text) ?? []) needed.add(s)
    ts.forEachChild(n, needs)
  }
  for (const s of needed) {
    if (s !== there && !ts.isFunctionDeclaration(s) && !isType(s)) until = Math.max(until, s.end)
    needs(s)
  }
  const from = ts.isFunctionDeclaration(at[0].s) ? 0 : at[0].s.end
  if (from >= until) return false
  if (main && !isHoisted && at[0].s.pos < there.pos) return true
  const early = src.statements.filter((s) => s.pos >= from && s.end <= until && !going.has(s))
  // const table = { cut } calls nobody, and still it needs to have clip right there.
  const says = (n) =>
    ts.isIdentifier(n)
      ? n.text === own.text && !isLabel(n)
      : !ts.isFunctionLike(n) && !ts.isTypeNode(n) && Boolean(ts.forEachChild(n, says))
  if (!isHoisted && early.some((s) => !isType(s) && !ts.isExportDeclaration(s) && says(s))) return true
  const before = early.filter((s) => !isQuiet(s))
  const seen = new Set(before)
  let found = false
  const look = (n) => {
    if (ts.isIdentifier(n) && !isLabel(n)) {
      if (n.text === own.text) found = true
      for (const [, s] of named.get(n.text) ?? []) seen.add(s)
    }
    if (!found) ts.forEachChild(n, look)
  }
  for (const s of seen) if (!going.has(s) || before.includes(s)) look(s)
  return found
}
const inside = (n, ranges, src) => {
  const at = n.getStart(src)
  return ranges.some((r) => at >= r.from && at < r.to)
}

// What a <tag> calls: React, or whatever stands behind @jsx at the top of the file.
const tagMakers = (text) =>
  new RegExp(
    `^(React|Preact|h${[...text.matchAll(/@jsx(?:Frag)?\s+([A-Za-z_]\w*)/g)].map((m) => '|' + m[1]).join('')})$`,
  )
// import('./x'), import.meta.url, require('./x') and __dirname are about the place where the file is.
function saysWhere(n) {
  if (ts.isMetaProperty(n)) return n.keywordToken === ts.SyntaxKind.ImportKeyword
  if (ts.isIdentifier(n)) return !isLabel(n) && /^(__dirname|__filename|module|exports)$/.test(n.text)
  const isFar = (x) => !x || !ts.isStringLiteralLike(x) || isRelative(x.text)
  if (ts.isImportTypeNode(n)) return isFar(n.argument.literal)
  if (!ts.isCallExpression(n)) return false
  const f = n.expression
  return (
    (f.kind === ts.SyntaxKind.ImportKeyword || /^require(\.resolve)?$/.test(f.getText())) &&
    isFar(n.arguments[0])
  )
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
  const pragmas = tagMakers(text)
  const makers = [] // what every <tag> calls
  for (const s of src.statements) {
    if (ts.isImportDeclaration(s)) {
      const c = s.importClause
      const from = s.moduleSpecifier.text
      const add = (id, name, type) => {
        top.set(symbol(id), { from, name, as: id.text, type, more: Boolean(s.attributes) })
        if (pragmas.test(id.text)) makers.push(top.get(symbol(id)))
      }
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
  const bring = (it) => {
    // with { type: 'json' } would have to come along as well.
    if (it.more) throw new No('tangled')
    needs.set(it.as, it)
  }
  const isHere = (n) => [...moves].some((m) => n.pos >= m.pos && n.end <= m.end)
  const look = (n) => {
    // Unless it is a parameter that is called module.
    if (saysWhere(n) && !(ts.isIdentifier(n) && target(n))) throw new No('tangled')
    if (ts.isJsxOpeningLikeElement(n) || ts.isJsxOpeningFragment(n)) makers.forEach(bring)
    if (ts.isIdentifier(n)) {
      const it = top.get(target(n))
      if (it?.from) bring(it)
      // const { sep } = path, or a var in some block: it is there, and it does not come along.
      else if (
        !it &&
        !isLabel(n) &&
        target(n)?.declarations?.some((d) => d.getSourceFile() === src && !isHere(d))
      )
        throw new No('tangled')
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
  // In JavaScript a type is a name in a comment, and whoever has declared it stays here.
  if (!isTyped(file)) {
    const known = new Set(
      [...top.values()]
        .filter((it) => !needs.has(it.as) && !moves.has(it.s))
        .map((it) => it.as ?? it.id.text),
    )
    for (const [, , id] of text.matchAll(/@(typedef|callback)\s+(?:\{(?:[^{}]|\{[^{}]*\})*\}\s+)?([\w$]+)/g))
      known.add(id)
    for (const [, all] of text.matchAll(/@import\s([^"'`]*?)\sfrom/g))
      for (const id of all.match(/[\w$]+/g) ?? []) known.add(id)
    for (const [s, words] of typesInComments(src))
      if (moves.has(s) && [...words].some((w) => known.has(w))) throw new No('tangled')
  }
  let code = ''
  let last = null
  for (const s of src.statements.filter((s) => moves.has(s))) {
    const { from, to } = span(src, s)
    // Somebody else's code, and it says so. That has to stay together.
    if (
      from > 0 &&
      commentsAbove(src, s).some((c) => c.from > s.pos && LICENCE.test(text.slice(c.from, c.to)))
    )
      throw new No('tangled')
    let part = text.slice(from, to).trim()
    if (!at.some((a) => a.s === s) || isExported(s))
      part = part.replace(/^((?:\/\*[\s\S]*?\*\/|\/\/.*|\s)*)export default /, '$1export ')
    else {
      const out = handOut(src, s, widthOf(src))
      part = (text.slice(from, out.from) + out.put + text.slice(out.to, to)).trim()
    }
    // As far apart as they were. Several signatures of one function have no blank line between them.
    const between = last === null ? null : text.slice(last, from)
    if (between !== null) code += isBlank(between) && !blankAbove(text, from) ? '\n' : '\n\n'
    code += part
    last = to
  }
  return {
    code: code.replace(/\r\n/g, '\n'),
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
// a new one, or does not say how people write here.
// Gives { text, removed, added, gone }: how many lines went and came, and which helpers nobody needed any more.
export function rewrite(file, text, { drop = [], hand = [], add = [], like }) {
  if (!text.trim()) text = ''
  const file_ = read(file, text)
  const { src } = file_
  if (src.parseDiagnostics.length) throw new No('unreadable')
  const { uses, isFree } = meanings(file_)
  const model = text || !like ? src : read(like.file, like.text).src
  const nl = lineEndOf(model.text)
  const semi = semicolons(model) ? ';' : ''
  // What this file does not say, the other one may.
  const own_ = habits(model)
  const other = like && model === src ? habits(read(like.file, like.text).src) : own_
  const q = own_.quote ?? other.quote ?? (semi ? '"' : "'")
  const edits = [] // { from, to, put }
  const ranges = []
  const cut = (s) => {
    const r = span(src, s)
    // function cut() { … }; is a function and an empty statement.
    const more = ts.isFunctionDeclaration(s) ? /^[ \t]*;[ \t]*(\r?\n)?/.exec(text.slice(s.end)) : null
    if (more) r.to = Math.max(r.to, s.end + more[0].length)
    // The comment on top of the file stays without the first import, and it is not about whatever comes next.
    if (ts.isImportDeclaration(s) && !hasMore(src, s))
      r.head = commentsAbove(src, s).some((c) => c.to < r.from && /^\r?\n$/.test(text.slice(c.to, r.from)))
    // Something else is on the same line.
    if (lineStart(text, r.to) !== r.to) r.to += /^[ \t]*/.exec(text.slice(r.to))[0].length
    ranges.push(r)
    return r
  }

  const jobs = drop.map((x) => {
    const at = home(src, x.name)
    const own = at[0].name
    const refs = uses(own).filter((id) => !at.some(({ s }) => id.pos >= s.pos && id.end <= s.end))
    for (const id of refs) {
      const why = isAboutItself(id, x)
      if (why) throw new No(why)
    }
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
      if (!more.length && ts.isIdentifier(d.name) && !isExported(s) && isQuiet(s))
        names.push({ s, id: d.name })
    } else if (s.name && ts.isIdentifier(s.name) && !isExported(s) && isQuiet(s))
      names.push({ s, id: s.name })
  }
  const mine = new Set(jobs.flatMap((j) => j.at.map((a) => a.s)))
  // Whoever is somewhere in the file, by the statement that it is in.
  const statementOf = (n) => {
    while (n.parent !== src) n = n.parent
    return n
  }
  const tags = src.languageVariant === ts.LanguageVariant.JSX ? tagMakers(text) : null
  const withTags = tags ? src.statements.filter(hasTags) : []
  const said = isTyped(file) ? [] : typesInComments(src)
  // Whoever is needed from now on stays, even if only a copy has used it so far.
  const needed = new Set([
    ...hand,
    ...drop.map((x) => x.same),
    ...add.flatMap((x) => x.needs.map((n) => n.as)),
  ])
  const groups = [...Map.groupBy(names, (x) => x.id.text)]
    .filter(([name, all]) => !needed.has(name) && !all.some((x) => mine.has(x.s)))
    .map(([name, all]) => {
      // A function with several signatures, or a type with the same name, is there more than once.
      const own = (s) => all.some((x) => !x.part && x.s === s)
      const users = uses(all[0].id)
        .filter((id) => !all.some((x) => x.id === id))
        .map(statementOf)
      if (all.some((x) => x.part) && tags?.test(name)) users.push(...withTags)
      users.push(...said.filter(([, words]) => words.has(name)).map(([s]) => s))
      return { all, users: new Set(users.filter((s) => !own(s))) }
    })
  // First everybody whom they lead to, and then not those who are used by somebody else as well. So two helpers that call
  // each other go too.
  const going = new Set(mine)
  let last = []
  for (let more = true; more;) {
    const found = groups.filter((g) => !last.includes(g) && [...g.users].some((s) => going.has(s)))
    for (const g of found) for (const x of g.all) if (!x.part) going.add(x.s)
    last.push(...found)
    more = found.length > 0
  }
  for (let more = true; more;) {
    const stay = last.filter((g) => [...g.users].some((s) => !going.has(s)))
    for (const g of stay) for (const x of g.all) if (!x.part) going.delete(x.s)
    last = last.filter((g) => !stay.includes(g))
    more = stay.length > 0
  }
  const gone = new Set(last.flatMap((g) => g.all))
  for (const x of gone) if (!x.part) cut(x.s)

  // The new names: rename, import, hand on.
  const wanted = new Map() // where it is from -> [[what it is called there, what it is called here]]
  const lines = [] // [where the function was, a whole line or [what to hand on, where it is from]]
  const stillUsed = (j) => j.refs.filter((id) => !inside(id, ranges, src))
  const renamed = new Set()
  // Can everybody say this other name from now on? It may mean something else there, and <clip /> is no component.
  const canSay = (refs, name, nameNode) =>
    refs.every((id) => isFree(name, id, nameNode) && !(isTag(id) && /^[a-z]/.test(name)))
  const rename = (j, refs, name) => {
    for (const id of refs) {
      const p = id.parent
      renamed.add(id)
      // { clip: cut } and export { cut as clip } need to say it only once.
      const twice =
        (ts.isExportSpecifier(p) || ts.isPropertyAssignment(p)) && p.name.text === name && p.name !== id
          ? p
          : id
      const put = ts.isShorthandPropertyAssignment(p)
        ? `${j.name}: ${name}`
        : ts.isExportSpecifier(p) && !p.propertyName
          ? `${name} as ${j.name}`
          : name
      edits.push({ from: twice.getStart(src), to: twice.end, put })
    }
    if (j.main) lines.push([j, `export default ${name}${semi}`])
    else if (j.exp) lines.push([j, [`${name} as ${j.name}`, '']])
  }
  // Several copies of the same one need only one name. Best the one that it has over there.
  const first = (j) => {
    const all = jobs.filter((x) => x.spec === j.spec && x.kept === j.kept && !x.same && stillUsed(x).length)
    return all.find((x) => x.name === x.kept) ?? all[0]
  }
  for (const j of jobs) {
    const refs = stillUsed(j)
    if (j.same) {
      const there = home(src, j.same)
      if (!canSay(refs, j.same, there[0].name)) throw new No('shadow')
      if (isTooEarly(src, j, there[0].s, going)) throw new No('order')
      // const clip = (a) => cut(a) would only call itself from then on.
      if (refs.some((id) => there.some(({ s }) => s === statementOf(id)))) throw new No('answers')
      rename(j, refs, j.same)
      continue
    }
    const from = ` from ${q}${j.spec}${q}`
    if (!refs.length) {
      if (j.exp) lines.push([j, [entry(j.kept, j.main ? 'default' : j.name), from]])
      continue
    }
    // It may be imported here already, under this name or another one.
    const known = importedAs(src, j) ?? (first(j) === j ? null : first(j).own)
    if (known && canSay(refs, known.text, known)) {
      for (const x of gone) if (x.id === known) gone.delete(x)
      rename(j, refs, known.text)
      continue
    }
    ;(wanted.get(j.spec) ?? wanted.set(j.spec, []).get(j.spec)).push([j.kept, j.name])
    if (j.exp) lines.push([j, j.main ? `export default ${j.name}${semi}` : [j.name, '']])
  }

  // What the functions that move in have to bring along, unless it is here already.
  const whole = []
  const types = new Map() // like wanted, for import type { … }
  const own = new Map()
  for (const st of importsOf(src)) {
    const c = st.importClause
    const from = st.moduleSpecifier.text
    const set = (id, name, type) => own.set(id.text, { from: `${from} ${name}`, type })
    if (c?.name) set(c.name, 'default', c.isTypeOnly)
    if (c?.namedBindings && ts.isNamespaceImport(c.namedBindings))
      set(c.namedBindings.name, '*', c.isTypeOnly)
    else
      for (const e of c?.namedBindings?.elements ?? [])
        set(e.name, (e.propertyName ?? e.name).text, c.isTypeOnly || e.isTypeOnly)
  }
  const before = strangers(file_)
  const outside = new Set() // names that nobody has declared: Map, console
  const coming = new Set(add.flatMap((x) => [...x.names, ...x.needs.map((n) => n.as)]))
  for (const { code } of add) for (const n of strangers(read(file, code))) if (!coming.has(n)) outside.add(n)
  // A URL or a parseInt that this file has for itself is another one, and so is what others here have called by that name.
  if ([...outside].some((n) => declares(file_, n)) || [...coming].some((n) => before.has(n)))
    throw new No('shadow')
  for (const { from, name, as, type } of add.flatMap((x) => x.needs)) {
    const here = own.get(as)
    if (here?.from === `${from} ${name}` && (type || !here.type)) continue
    if (here || declares(file_, as)) throw new No('shadow')
    own.set(as, { from: `${from} ${name}`, type })
    if (name === '*')
      whole.push({ spec: from, line: `import ${type ? 'type ' : ''}* as ${as} from ${q}${from}${q}${semi}` })
    else if (type && name === 'default')
      whole.push({ spec: from, line: `import type ${as} from ${q}${from}${q}${semi}` })
    else {
      const list = type ? types : wanted
      ;(list.get(from) ?? list.set(from, []).get(from)).push([name, as])
    }
  }
  for (const { names } of add) if (names.some((n) => own.has(n) || declares(file_, n))) throw new No('shadow')

  // Imports that lose a name, and imports that get one.
  const lost = Map.groupBy(
    [...gone].filter((x) => x.part),
    (x) => x.s,
  )
  const touched = new Map()
  for (const [s, list] of lost) touched.set(s, { without: new Set(list.map((x) => x.id)), more: [] })
  for (const list of [wanted, types])
    for (const [spec, more] of list) {
      const s = importsOf(src).find((s) => {
        const c = s.importClause
        const n = c?.namedBindings
        if (s.moduleSpecifier.text !== spec || !c || s.attributes) return false
        return list === types
          ? c.isTypeOnly && n && ts.isNamedImports(n)
          : !c.isTypeOnly && (!n || ts.isNamedImports(n))
      })
      if (!s || (s.importClause.name && more.some(([kept]) => kept === 'default'))) continue
      touched.set(s, { without: new Set(), ...touched.get(s), more })
      list.delete(spec)
    }
  // One line, or one name on each, as in the rest of the file.
  const spread = { ...widthOf(model), room: own_.room ?? other.room ?? ' ' }
  // tall: somebody has put them on several lines although they would have fitted on one.
  const sentence = (word, main, names, rest, { tall = false, room = spread.room } = {}) => {
    const front = `${word} ${[main, names.length ? '{' : ''].filter(Boolean).join(', ')}`
    const short = names.length ? front + room + names.join(', ') + room + '}' + rest : front + rest
    if (names.length < (main ? 1 : 2) || (!tall && short.length <= spread.width)) return short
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
        put: sentence(word, [main, space].filter(Boolean).join(', '), names, rest, {
          tall: inside.includes('\n') && flat(s.getText(src)).length <= spread.width,
          ...(/^\{ ?\w/.test(inside) && { room: inside[1] === ' ' ? ' ' : '' }),
        }),
      })
  }
  const fresh = [wanted, types].flatMap((all) =>
    [...all].map(([spec, list]) => {
      const main = list.find(([kept]) => kept === 'default')?.[1] ?? ''
      const named = list.filter(([kept]) => kept !== 'default').map(([a, b]) => entry(a, b))
      const word = all === types ? 'import type' : 'import'
      return { spec, line: sentence(word, main, named, ` from ${q}${spec}${q}${semi}`) }
    }),
  )
  fresh.push(...whole)

  // Exports go where the first one that left has been, or below the imports when that is the top of the file.
  const above = importsOf(src).filter(
    (s) => !(touched.has(s) && ranges.some((r) => s.getStart(src) >= r.from && s.end <= r.to)),
  )
  const put = (pos, line) => edits.push({ from: pos, to: pos, put: line })
  let top = null // where the first imports of this file are going to be
  if (above.length)
    for (const { spec, line } of fresh) {
      const [next, isBehind] = placeOf(src, above, spec)
      const pos = isBehind ? lineEnd(text, next.end) : startOf(src, next)
      const isLast = pos === text.length && !text.endsWith('\n')
      put(pos, isLast ? nl + line : line + nl)
    }
  else if (fresh.length) {
    const first = src.statements.find((s) => !isDirective(s))
    top = first ? topOf(src, first) : text.length
    put(top, fresh.map((x) => x.line).join(nl) + nl + (first ? nl : ''))
  }
  if (add.length) {
    // The first lines of a new file, when every file here begins with whose it is.
    const [c] = !text && like ? commentsAbove(model, { pos: 0 }) : []
    const head =
      c && /copyright|licen[sc]e/i.test(like.text.slice(c.from, c.to)) ? like.text.slice(c.from, c.to) : ''
    if (head) edits.unshift({ from: 0, to: 0, put: head + nl + nl })
    const code = add.map((x) => x.code.replaceAll('\n', nl)).join(nl + nl)
    put(text.length, (text && !text.endsWith('\n') ? nl : '') + (text || fresh.length ? nl : '') + code + nl)
  }
  for (const name of hand) {
    const isOut = src.statements.some(
      (s) =>
        ts.isExportDeclaration(s) &&
        !s.moduleSpecifier &&
        s.exportClause.elements.some((e) => e.name.text === name),
    )
    // Several signatures: all of them, or TypeScript does not take it.
    for (const { s } of home(src, name)) if (!isExported(s) && !isOut) edits.push(handOut(src, s, spread))
  }

  // One after the other, and never two on top of each other.
  const united = []
  for (const r of ranges.toSorted((a, b) => a.from - b.from || a.to - b.to)) {
    const last = united.at(-1)
    const between = last ? text.slice(last.to, r.from) : ''
    if (last && isBlank(between)) {
      last.gap ||= blanksFrom(between, 0) > 0
      last.head &&= r.head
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
    if (!r.put) Object.assign(r, withPair(text, r))
    // One blank line between two others is enough. But when it was in the middle of what is gone, one has to be there.
    const [above, below] = [blankAbove(text, r.from), blanksFrom(text, r.to)]
    if (r.from === top) r.to += r.put ? 0 : below
    else if ((r.gap && !above && (r.put || !below)) || (r.head && !below)) r.put = nl + r.put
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
  check(file, src, out, { mine, gone, touched, renamed, hand, known: new Set([...before, ...outside]) })
  const count = (s) => (s ? s.split('\n').length - (s.endsWith('\n') ? 1 : 0) : 0)
  return {
    text: out,
    lines: count(text) - count(out),
    gone: [...new Set([...gone].filter((x) => !x.part).map((x) => x.id.text))],
  }
}

// Every other statement has to be there still, word for word and in the same order. Without semicolons two lines can
// become one when what was between them is gone.
function check(file, src, out, { mine, gone, touched, renamed, hand, known }) {
  const now_ = read(file, out)
  const now = now_.src
  if (now.parseDiagnostics.length) throw new No('unreadable')
  // Nobody may be left alone with a name that means nothing any more.
  for (const name of strangers(now_)) if (!known.has(name)) throw new No('unreadable')
  const skip = new Set([...mine, ...[...gone].filter((x) => !x.part).map((x) => x.s), ...touched.keys()])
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
  // Without semicolons the one in front of a line belongs to whatever is above it.
  const said = (s, src) => s.getText(src).replace(/\s*;$/, '')
  const was = src.statements.filter((s) => !skip.has(s) && !ts.isEmptyStatement(s))
  const is = now.statements.map((s) => said(s, now))
  let k = 0
  for (const s of was) {
    if (changed(s)) continue
    const at = is.indexOf(said(s, src), k)
    if (at < 0) throw new No('unreadable')
    k = at + 1
  }
}
