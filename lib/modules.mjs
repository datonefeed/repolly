// Parsed files, kept around so that types, constants and helper functions can be looked up by name.
import { dirname } from 'node:path'
import ts from 'typescript'
import { requires, shares } from './commonjs.mjs'
import { lift } from './lift.mjs'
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

const LETTERS = 14_000_000
const LIFT = 250_000 // files that are longer than this are passed over anyway

// others: parsed files of another tree, to borrow the ones that are the same there.
export function modules(resolveImport, tree, others) {
  // A parsed file takes about thirty times as much memory as its text, so only the last ones stay.
  const cache = new Map()
  let letters = 0
  const keep = (file, m) => {
    cache.set(file, m)
    letters += m?.src.text.length ?? 0
    for (const [old, x] of cache) {
      if (letters < LETTERS || old === file) break
      cache.delete(old)
      letters -= x?.src.text.length ?? 0
    }
    return m
  }
  // decl: every top-level name in the file. imports: local name -> where it comes from.
  function open(file) {
    if (others && !tree.differs(file)) return others.open(file)
    if (cache.has(file)) {
      const m = cache.get(file)
      cache.delete(file)
      cache.set(file, m) // the last one used goes last
      return m
    }
    let m = null
    try {
      const text = tree.read(file)
      let src = parse(file, text)
      // Methods and the like come once more at the end of the file, as functions of their own.
      const lifted = new Map()
      const more = text.length > LIFT ? [] : lift(src)
      if (more.length) {
        const at = (pos) => src.getLineAndCharacterOfPosition(pos).line + 1
        for (const x of more) lifted.set(x.id, { line: at(x.at.getStart(src)), end: at(x.at.end), self: x.self })
        src = parse(file, `${text}\n${more.map((x) => x.text).join('\n')}\n`)
      }
      m = {
        file,
        dir: dirname(file),
        src,
        lifted,
        decl: new Map(),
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
            }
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
              else if (ts.isPropertyAssignment(p) && ts.isIdentifier(p.name))
                share(p.name.text, p.initializer)
          }
        }
      }
    } catch {}
    return keep(file, m)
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
    const file = resolveImport(from, dir)
    const m = file && open(file)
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
  const short = (file) => {
    if (!outlines.has(file)) {
      const m = open(file)
      outlines.set(file, m && outline(m))
    }
    return outlines.get(file)
  }
  const forget = () => {
    cache.clear()
    outlines.clear()
    letters = 0
  }
  return { open, find, findIn, outline: short, forget }
}
