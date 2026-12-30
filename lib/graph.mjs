// How far a change reaches. First by file, read quickly without parsing, then by name.
import { join } from 'node:path'
import ts from 'typescript'

const IMPORT = /(?:\bfrom|\bimport|\brequire)\s*\(?\s*(['"])([^'"\n]+)\1/g

// All files that lead to one of the starting files, the closest first. Paths are absolute.
export function filesReached(root, files, scanner, starts) {
  const importers = new Map()
  for (const file of files) {
    const path = join(root, file)
    let text
    try {
      text = scanner.tree.read(path)
    } catch {
      continue
    }
    const dir = join(path, '..')
    for (const [, , id] of text.matchAll(IMPORT)) {
      const target = scanner.resolveImport(id, dir)
      if (target) (importers.get(target) ?? importers.set(target, new Set()).get(target)).add(path)
    }
  }
  const seen = new Set(starts)
  for (const path of seen) for (const p of importers.get(path) ?? []) seen.add(p)
  return [...seen]
}

const isType = (n) => ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)
const wording = (m, nodes) =>
  nodes
    ?.filter((n) => !isType(n))
    .map((n) => n.getText(m.src).replace(/\s+/g, ' '))
    .join('\n')

// Every function, constant and import that may behave differently now, as 'path#name', the closest first.
// files: the files reached. pairs: [[path now, path before]] of the changed ones.
export function namesReached(now, before, files, pairs) {
  const start = changedNames(now, before, pairs)
  const users = usersOf(now, files)
  for (const id of start) for (const u of users.get(id) ?? []) start.add(u)
  return start
}
function changedNames(now, before, pairs) {
  const start = new Set()
  for (const [path, was] of pairs) {
    const m = now.mods.open(path)
    const o = was && before.mods.open(was)
    if (!m) continue
    for (const [name, nodes] of m.decl)
      if (wording(m, nodes) !== (o && wording(o, o.decl.get(name)))) start.add(path + '#' + name)
    for (const [name, i] of m.imports) {
      const j = o?.imports.get(name)
      if (j?.from !== i.from || j?.name !== i.name) start.add(path + '#' + name)
    }
  }
  return start
}
// Who uses what: 'path#name' -> everything that mentions it. An import is a user as well, and has users of its own.
export function usersOf(now, files) {
  const users = new Map()
  const link = (used, user) => (users.get(used) ?? users.set(used, new Set()).get(used)).add(user)
  for (const path of files) {
    const m = now.mods.open(path)
    if (!m) continue
    for (const [name, i] of m.imports) {
      const found = i.name !== '*' && now.mods.find(m, name)
      if (found) link(found.m.file + '#' + found.name, path + '#' + name)
    }
    for (const [name, nodes] of m.decl) {
      const me = path + '#' + name
      const walk = (x) => {
        if (ts.isTypeNode(x)) return
        if (ts.isIdentifier(x) && x.text !== name) {
          const p = x.parent
          const isName = ts.isPropertyAccessExpression(p) && p.name === x
          if (!isName && (m.decl.has(x.text) || m.imports.has(x.text))) {
            link(path + '#' + x.text, me)
            if (ts.isPropertyAccessExpression(p) && m.imports.get(x.text)?.name === '*') {
              const found = now.mods.findIn(m, x.text, p.name.text)
              if (found) link(found.m.file + '#' + found.name, me)
            }
          }
        }
        ts.forEachChild(x, walk)
      }
      for (const n of nodes) if (!isType(n)) walk(n)
    }
  }
  return users
}
