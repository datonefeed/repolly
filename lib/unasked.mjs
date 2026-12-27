// Functions that are new or changed, and that nobody could ask. "None of them a copy" must not sound as if they had been.
import { join } from 'node:path'
import ts from 'typescript'
import { shares } from './commonjs.mjs'
import { sourceFiles } from './files.mjs'
import { COMPONENT, HOOK, passOver } from './scan.mjs'

export const REASON = {
  async: 'async',
  method: 'method of a class',
  object: 'inside an object',
  unnamed: 'has no name',
  react: 'React',
  nothing: 'takes nothing',
  outside: 'reaches outside',
  other: 'repolly could not run it',
}

const bare = (e) => {
  while (e && (ts.isParenthesizedExpression(e) || ts.isAsExpression(e) || ts.isSatisfiesExpression(e)))
    e = e.expression
  return e
}
const isAsync = (fn) => Boolean(fn.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword))
const isFn = (e) => Boolean(e) && (ts.isArrowFunction(e) || ts.isFunctionExpression(e))

// Every function in a file that has a name to call it by: [{ name, fn, node, where }]. Not what is inside of them, and
// not what is only handed on, like the function in list.map(…).
function named(src) {
  const out = []
  const add = (name, fn, node, where) => fn.body && out.push({ name, fn, node, where })
  const nameOf = (n) =>
    !n || ts.isComputedPropertyName(n) ? null : ts.isStringLiteralLike(n) ? n.text : n.getText(src)
  const inside = (name, value) => {
    if (ts.isClassLike(value)) {
      for (const m of value.members) {
        const own = nameOf(m.name)
        if (!own) continue
        if (ts.isMethodDeclaration(m)) add(`${name}.${own}`, m, m, 'method')
        else if (ts.isPropertyDeclaration(m) && isFn(bare(m.initializer)))
          add(`${name}.${own}`, bare(m.initializer), m, 'method')
      }
    } else if (ts.isObjectLiteralExpression(value))
      for (const p of value.properties) {
        const own = nameOf(p.name)
        if (!own) continue
        if (ts.isMethodDeclaration(p)) add(`${name}.${own}`, p, p, 'object')
        else if (ts.isPropertyAssignment(p)) {
          const v = bare(p.initializer)
          if (isFn(v)) add(`${name}.${own}`, v, p, 'object')
          else if (v && ts.isObjectLiteralExpression(v)) inside(`${name}.${own}`, v)
        }
      }
  }
  for (const n of src.statements) {
    if (ts.isFunctionDeclaration(n)) add(n.name?.text ?? 'default', n, n, n.name ? null : 'unnamed')
    else if (ts.isClassDeclaration(n)) inside(n.name?.text ?? 'default', n)
    else if (ts.isExportAssignment(n)) {
      const v = bare(n.expression)
      if (isFn(v)) add('default', v, n, 'unnamed')
      else inside('default', v)
    } else if (ts.isVariableStatement(n))
      for (const d of n.declarationList.declarations) {
        const v = bare(d.initializer)
        if (!v || !ts.isIdentifier(d.name)) continue
        if (isFn(v)) add(d.name.text, v, n, null)
        else inside(d.name.text, v)
      }
    else if (ts.isExpressionStatement(n)) {
      const s = shares(n)
      if (s?.name && isFn(s.value)) add(s.name, s.value, n, null)
    }
  }
  return out
}
// What people write most and copy least comes last.
const ORDER = ['async', 'method', 'object', 'unnamed', 'outside', 'other', 'nothing', 'react']

// lines: which lines of a file count as new, or null for the whole file. asked: the functions that were asked.
// skipped: the ones that were tried and could not be.
export function unasked({ root, mods, tree }, files, { lines, asked, skipped }) {
  const out = []
  const known = new Set(sourceFiles(root))
  for (const file of files) {
    if (!known.has(file)) continue
    let src
    try {
      if (!passOver(tree.read(join(root, file)))) src = mods.open(join(root, file))?.src
    } catch {} // a link to nowhere, or nested too deep for the parser
    if (!src) continue
    const at = (pos) => src.getLineAndCharacterOfPosition(pos).line + 1
    const same = (name, line) => (f) => f.file === file && f.name === name && f.line === line
    for (const { name, fn, node, where } of named(src)) {
      const [line, end] = [at(node.getStart(src)), at(node.end)]
      if (lines && !lines.get(file)?.some(([a, b]) => a <= end && b >= line)) continue
      if (!where && asked.some(same(name, line))) continue
      const jsx = /x$/.test(file)
      const tried = where ? null : skipped.find(same(name, line))
      const why = isAsync(fn)
        ? 'async'
        : where
          ? where
          : HOOK.test(name) || (jsx && COMPONENT.test(name))
            ? 'react'
            : !fn.parameters.length
              ? 'nothing'
              : tried?.skip === 'async' || tried?.skip === 'outside'
                ? tried.skip
                : 'other'
      out.push({ name, file, line, why })
    }
  }
  return out.sort((a, b) => ORDER.indexOf(a.why) - ORDER.indexOf(b.why))
}
