// Parsed files, kept around so that types, constants and helper functions can be looked up by name.
import { dirname } from 'node:path'
import { getHeapStatistics } from 'node:v8'
import ts from 'typescript'
import { requires, shares } from './commonjs.mjs'
import { lift } from './lift.mjs'
import { bound } from './memory.mjs'
import { outline } from './outline.mjs'

// Code without its comments and blanks.
export const bareText = (text) =>
  text.replace(/\/\*[\s\S]*?\*\/|(?<![:'"`\\])\/\/.*/g, '').replace(/\s+/g, '')
export const parse = (file, text) =>
  ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    /x$/.test(file) ? ts.ScriptKind.TSX : undefined,
  )

// Reading a large repo goes through every file more than once, so whoever has more room keeps more of them.
const LETTERS = Math.max(14_000_000, Math.round(getHeapStatistics().heap_size_limit / 30 / 3))
const LIFT = 250_000 // files that are longer than this are passed over anyway

// others: parsed files of another tree, to borrow the ones that are the same there.
export function modules(resolveImport, tree, others) {
  // A parsed file takes about thirty times as much memory as its text, so only the last ones stay.
  const cache = new Map()
  let letters = 0
  const lengthOf = (m) => m?.src.text.length ?? 0
  const keep = (file, m) => {
    letters += lengthOf(m) - lengthOf(cache.get(file))
    cache.delete(file)
    cache.set(file, m) // the last one used goes last
    for (const [old, x] of cache) {
      if (letters < LETTERS || old === file) break
      cache.delete(old)
      letters -= lengthOf(x)
    }
    return m
  }
  // Methods and the like come once more at the end of the file, as functions of their own. Only whoever asks for the
  // functions of a file needs that. For everybody who looks up a type in there, the file as it is will do.
  const added = new Map() // file -> what is put at its end, so that this only has to be worked out once
  function open(file) {
    if (others && !tree.differs(file)) return others.open(file)
    const before = !cache.get(file)?.lifted && added.get(file)
    if (before) return keep(file, namesIn(file, parse(file, tree.read(file) + before.text), before.lifted))
    const m = look(file)
    if (!m || m.lifted) return m
    const { src } = m
    const { text } = src
    let more = text.length > LIFT ? [] : lift(src)
    if (!more.length) return Object.assign(m, { lifted: new Map() })
    const end = () => `\n${more.map((x) => x.text).join('\n')}\n`
    const whole = () => parse(file, text + end())
    const isFine = (s, from = 0) => !s.parseDiagnostics.some((d) => d.start >= from)
    let full = whole()
    // One that cannot be read would cost the whole file.
    if (!isFine(full, text.length)) {
      more = more.filter((x) => isFine(parse(file, x.text)))
      full = whole()
    }
    const at = (pos) => src.getLineAndCharacterOfPosition(pos).line + 1
    const lines = (x) => ({ line: at(x.at.getStart(src)), end: at(x.at.end), self: x.self, mark: x.mark })
    const lifted = new Map(more.map((x) => [x.id, lines(x)]))
    added.set(file, { text: end(), lifted })
    return keep(file, namesIn(file, full, lifted))
  }
  function look(file) {
    if (others && !tree.differs(file)) return others.look(file)
    if (cache.has(file)) return keep(file, cache.get(file))
    let m = null
    try {
      m = namesIn(file, parse(file, tree.read(file)))
    } catch {}
    return keep(file, m)
  }
  // The file and nothing else, for when something of what open() has put at its end does not work out.
  const bare = (file) => namesIn(file, parse(file, tree.read(file)))
  // decl: every top-level name in the file. imports: local name -> where it comes from.
  function namesIn(file, src, lifted) {
    const m = {
      file,
      dir: dirname(file),
      src,
      lifted,
      decl: new Map(),
      parts: new Map(), // const { get, set } = createStore(): the names in there, each with the whole declaration
      imports: new Map(),
      exports: new Map(),
      stars: [],
    }
    const add = (name, node) => (m.decl.get(name) ?? m.decl.set(name, []).get(name)).push(node)
    for (const n of src.statements) {
      if (
        (ts.isFunctionDeclaration(n) ||
          ts.isClassDeclaration(n) ||
          ts.isEnumDeclaration(n) ||
          ts.isInterfaceDeclaration(n) ||
          ts.isTypeAliasDeclaration(n)) &&
        n.name
      ) {
        add(n.name.text, n)
        if (n.modifiers?.some((x) => x.kind === ts.SyntaxKind.DefaultKeyword)) m.main = n.name.text
      } else if (ts.isVariableStatement(n)) {
        for (const d of n.declarationList.declarations) {
          const from = requires(d.initializer)
          if (from !== null && ts.isObjectBindingPattern(d.name)) {
            for (const e of d.name.elements)
              if (ts.isIdentifier(e.name))
                m.imports.set(e.name.text, { from, name: (e.propertyName ?? e.name).text })
          } else if (ts.isIdentifier(d.name)) {
            if (from === null) add(d.name.text, d)
            else m.imports.set(d.name.text, { from, name: '*' })
          } else for (const name of bound(d.name)) m.parts.set(name, d)
        }
      } else if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) {
        const from = n.moduleSpecifier.text
        const c = n.importClause
        if (c?.name) m.imports.set(c.name.text, { from, name: 'default' })
        if (c?.namedBindings && ts.isNamedImports(c.namedBindings))
          for (const e of c.namedBindings.elements)
            m.imports.set(e.name.text, { from, name: (e.propertyName ?? e.name).text })
        else if (c?.namedBindings) m.imports.set(c.namedBindings.name.text, { from, name: '*' })
      } else if (ts.isExportDeclaration(n)) {
        const from = n.moduleSpecifier?.text
        if (!n.exportClause) m.stars.push(from)
        else if (ts.isNamespaceExport(n.exportClause))
          m.exports.set(n.exportClause.name.text, { from, name: '*' })
        else if (ts.isNamedExports(n.exportClause))
          for (const e of n.exportClause.elements)
            m.exports.set(e.name.text, { from, name: (e.propertyName ?? e.name).text })
      } else if (ts.isExportAssignment(n) && ts.isIdentifier(n.expression))
        m.exports.set('default', { name: n.expression.text })
      else {
        const s = shares(n)
        if (!s) continue
        const share = (name, x) => {
          if (ts.isIdentifier(x)) m.exports.set(name, { name: x.text })
          else if (ts.isFunctionLike(x)) add(name, x)
        }
        if (s.name) share(s.name, s.value)
        else if (ts.isObjectLiteralExpression(s.value)) {
          for (const p of s.value.properties)
            if (ts.isShorthandPropertyAssignment(p)) m.exports.set(p.name.text, { name: p.name.text })
            else if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name)) share(p.name.text, p.initializer)
        }
      }
    }
    return m
  }
  // Follows a name through imports and re-exports to where it is declared.
  function find(m, name, depth = 0) {
    if (!m || depth > 8) return null
    if (m.decl.has(name)) return { m, name, nodes: m.decl.get(name) }
    const i = m.imports.get(name)
    if (!i || i.name === '*') return null
    return findExport(i.from, m.dir, i.name, depth + 1)
  }
  function findExport(from, dir, name, depth) {
    const file = resolveImport.types ? resolveImport.types(from, dir) : resolveImport(from, dir)
    const m = file && look(file)
    if (!m || depth > 8) return null
    if (name === 'default' && m.main) return find(m, m.main, depth + 1)
    const e = m.exports.get(name)
    if (e) return e.from ? findExport(e.from, m.dir, e.name, depth + 1) : find(m, e.name, depth + 1)
    if (m.decl.has(name)) return find(m, name, depth + 1)
    for (const s of m.stars) {
      const r = findExport(s, m.dir, name, depth + 1)
      if (r) return r
    }
    return null
  }
  // Import of a whole module: `import * as X`, then X.Name.
  const findIn = (m, space, name) => {
    const i = m.imports.get(space)
    return i?.name === '*' ? findExport(i.from, m.dir, name, 1) : null
  }
  // See outline.mjs. These are small, so they are all kept.
  const outlines = new Map()
  const writers = new Map() // file -> the names from other files that somebody in there writes to
  const short = (file) => {
    if (!outlines.has(file)) {
      const m = open(file)
      const o = m && outline(m)
      outlines.set(file, o)
      if (o?.memory?.writes.size) writers.set(file, o.memory.writes)
    }
    return outlines.get(file)
  }
  const forget = () => {
    cache.clear()
    outlines.clear()
    letters = 0
  }
  // The file as it is in memory: with its methods as functions of their own, if somebody has asked for those.
  const now = (file) => cache.get(file) ?? null
  // Two packages with a ./limits of their own have two of them.
  const fileOf = (m, from) => (resolveImport.types ?? resolveImport)(from, m.dir) ?? from
  return { open, look, bare, now, find, findIn, fileOf, outline: short, writers, forget }
}
