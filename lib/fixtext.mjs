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
  return { uses, isFree, names }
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
const isRelative = (spec) => spec.startsWith('.')
const entry = (from, to) => (from === to ? to : `${from} as ${to}`)

// ---------------------------------------------------------------- what nobody needs any more
// Nothing happens when this is not there: no call, no file that is read, no counter that starts.
const MAKES = new Set(['Set', 'Map', 'WeakMap', 'WeakSet', 'RegExp', 'TextEncoder', 'TextDecoder'])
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

// ---------------------------------------------------------------- the file as it will be
// drop: [{ name, spec, kept }] for functions that come from another file now, where kept is what they are called there
// ('default' for the main export), or [{ name, same }] when the one to use instead has a name in this file already.
// hand: names of functions that others are going to import from here.
// Gives { text, removed, added, gone }: how many lines went and came, and which helpers nobody needed any more.
export function rewrite(file, text, { drop = [], hand = [] }) {
  const file_ = read(file, text)
  const { src } = file_
  if (src.parseDiagnostics.length) throw new No('unreadable')
  const { uses, isFree } = meanings(file_)
  const nl = /\r\n/.test(text) ? '\r\n' : '\n'
  const q = quoteOf(src)
  const semi = semicolons(src) ? ';' : ''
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
  for (const [s, { without, more }] of touched) {
    const c = s.importClause
    const elements =
      c.namedBindings && ts.isNamedImports(c.namedBindings) ? [...c.namedBindings.elements] : []
    const left = elements.filter((e) => !without.has(e.name))
    const space =
      c.namedBindings && ts.isNamespaceImport(c.namedBindings) && !without.has(c.namedBindings.name)
        ? c.namedBindings
        : null
    const named = more.filter(([kept]) => kept !== 'default').map(([a, b]) => entry(a, b))
    const main =
      c.name && !without.has(c.name) ? c.name.text : (more.find(([kept]) => kept === 'default')?.[1] ?? '')
    if (!left.length && !named.length && !main && !space) {
      cut(s)
      continue
    }
    if (space || !elements.length || !left.length) {
      // Only the names in front of "from" change.
      const list = [...left.map((e) => e.getText(src)), ...named]
      const put = [main, space?.getText(src), list.length ? `{ ${list.join(', ')} }` : '']
        .filter(Boolean)
        .join(', ')
      edits.push({ from: c.getStart(src) + (c.isTypeOnly ? 5 : 0), to: c.end, put })
      continue
    }
    if (c.name && without.has(c.name))
      edits.push({ from: c.name.getStart(src), to: c.namedBindings.getStart(src), put: '' })
    else if (!c.name && main)
      edits.push({ from: c.namedBindings.getStart(src), to: c.namedBindings.getStart(src), put: main + ', ' })
    const tall = text.slice(c.namedBindings.getStart(src), c.namedBindings.end).includes('\n')
    const pad = /^[ \t]*/.exec(text.slice(lineStart(text, elements[0].getStart(src))))[0]
    if (without.size) {
      // One name on each line, or all of them on one.
      const keepText = left.map((e) => e.getText(src)).concat(named)
      const box = tall
        ? `{${nl}${keepText.map((x) => pad + x + ',').join(nl)}${nl}}`
        : `{ ${keepText.join(', ')} }`
      edits.push({ from: c.namedBindings.getStart(src), to: c.namedBindings.end, put: box })
      continue
    }
    // In its place, when they are sorted.
    const key = (x) => x.replace(/^type /, '').toLowerCase()
    const have = elements.map((e) => key(e.getText(src)))
    const sorted = have.every((x, k) => !k || have[k - 1] <= x)
    for (const x of named) {
      const next = sorted ? elements[have.findIndex((y) => y > key(x))] : undefined
      if (next)
        edits.push({
          from: next.getStart(src),
          to: next.getStart(src),
          put: x + (tall ? `,${nl}${pad}` : ', '),
        })
      else {
        const e = elements.at(-1).end
        const comma = elements.hasTrailingComma || c.namedBindings.elements.hasTrailingComma
        edits.push(
          comma
            ? {
                from: text.indexOf(',', e) + 1,
                to: text.indexOf(',', e) + 1,
                put: tall ? `${nl}${pad}${x},` : ` ${x},`,
              }
            : { from: e, to: e, put: tall ? `,${nl}${pad}${x}` : `, ${x}` },
        )
      }
    }
  }
  const fresh = [...wanted].map(([spec, list]) => {
    const main = list.find(([kept]) => kept === 'default')?.[1]
    const named = list.filter(([kept]) => kept !== 'default').map(([a, b]) => entry(a, b))
    return {
      spec,
      line: `import ${[main, named.length ? `{ ${named.join(', ')} }` : ''].filter(Boolean).join(', ')} from ${q}${spec}${q}${semi}`,
    }
  })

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
    const r = span(src, first)
    put(r.from, fresh.map((x) => x.line).join(nl) + nl + nl)
  }
  for (const name of hand) {
    const [{ s }] = home(src, name)
    if (!isExported(s)) edits.push({ from: s.getStart(src), to: s.getStart(src), put: 'export ' })
  }

  // One after the other, and never two on top of each other.
  const united = []
  for (const r of ranges.toSorted((a, b) => a.from - b.from || a.to - b.to)) {
    const last = united.at(-1)
    if (last && (r.from <= last.to || isBlank(text.slice(last.to, r.from)))) last.to = Math.max(last.to, r.to)
    else united.push({ ...r, put: '' })
  }
  for (const r of united) {
    // What is handed on goes where the function was.
    const here = lines.filter(([j]) => inside(j.at[0].s, [r], src)).map(([, line]) => line)
    const lists = Map.groupBy(here.filter(Array.isArray), ([, from]) => from)
    r.put = [
      ...here.filter((x) => !Array.isArray(x)),
      ...[...lists].map(([from, l]) => `export { ${l.map(([x]) => x).join(', ')} }${from}${semi}`),
    ]
      .map((x) => x + nl)
      .join('')
    // One blank line between two others is enough.
    if (!r.put && blankAbove(text, r.from) && lineStart(text, r.to) === r.to) r.to += blanksFrom(text, r.to)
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
  const count = (s) => s.split('\n').length - (s.endsWith('\n') ? 1 : 0)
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
