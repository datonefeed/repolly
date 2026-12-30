// Which copies can go, and what to import instead. The repo should look afterwards as if its own people had done it: an
// import only goes where imports go already, nothing goes round in a circle, no package comes along that was not needed
// there before, and nothing from the server ends up in the browser. Whatever is left keeps its copy, and we say why.
import { basename, dirname, join, relative } from 'node:path'
import ts from 'typescript'
import { slash, sourceFiles, testFiles } from './files.mjs'
import { isCommonJs, requires } from './commonjs.mjs'
import { HOME, keep } from './keep.mjs'
import { isInside } from './lift.mjs'
import { bareText } from './modules.mjs'
import { reach } from './reach.mjs'

const CODE = /\.[cm]?[jt]sx?$/
const TYPED = /\.[cm]?tsx?$/
// Files that a framework calls by their name. It does not let them hand out anything else.
const CALLED =
  /(^|\/)(page|layout|route|template|loading|error|not-found|default|global-error|middleware|proxy|instrumentation|sitemap|robots|manifest|icon|apple-icon|opengraph-image|twitter-image|_app|_document|\+[\w.-]+)\.[cm]?[jt]sx?$|(^|\/)(pages|routes)\//
const IMPORT = /(?:\bfrom|\bimport|\brequire)\s*\(?\s*(['"])([^'"\n]+)\1/g
const STAR = /\bexport\s*\*\s*from\s*(['"])([^'"\n]+)\1/g
const MOCK =
  /\b(?:jest|vi|vitest|mock|td)\s*\.\s*(?:mock|doMock|unstable_mockModule|module|replaceEsm)\s*\(\s*(?:import\s*\(\s*)?(['"`])([^'"`\n]+)\1/g
const lengthOf = (f) => f.end - f.line + 1
// const isNil = (x) => x == null: an import is no shorter than that.
export const isTiny = (f) => lengthOf(f) < 2 && f.chars < 60

const nameOf = (spec) => {
  const s = spec.replace(/^node:/, '')
  return s
    .split('/')
    .slice(0, s.startsWith('@') ? 2 : 1)
    .join('/')
}
// readString and asOptionalString are about the same thing, mayEdit and isOwner are not.
const SMALL = new Set(
  'get set is has to as of in on by for from with and or the a an be do can may should will make create build new my this value data item fn func helper util'.split(
    ' ',
  ),
)
export function wordsOf(name) {
  const all = name
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z\d]+/)
  // reasons, reasoning and reason are one word here.
  return all
    .filter((w) => w && !SMALL.has(w))
    .map((w) => (w.length > 5 ? w.replace(/(ing|ed|es|s|ion|er)$/, '') : w.replace(/(?<=\w{3})s$/, '')))
}
export const namesAgree = (a, b) => {
  const other = new Set(wordsOf(b))
  return wordsOf(a).some((w) => other.has(w))
}
const isKind = (n) => ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)

// ---------------------------------------------------------------- what every file needs, hands out and does
export function atlas(root, scanner) {
  const { mods, resolveImport, tree } = scanner
  const files = sourceFiles(root)
  const own = new Set(files.map((f) => join(root, f)))
  // Every import in the repo, read quickly: enough to see which folder uses which.
  const links = []
  const stars = new Set() // files that somebody hands on as a whole
  const styles = new Map() // file -> [[what is written, where it leads]]
  const mocked = new Set()
  for (const f of files) {
    const path = join(root, f)
    let text
    try {
      text = tree.read(path)
    } catch {
      continue
    }
    const dir = dirname(path)
    const mine = []
    for (const [, , id] of text.matchAll(IMPORT)) {
      const target = resolveImport(id, dir)
      if (!target) continue
      links.push([f, slash(relative(root, target))])
      mine.push([id, target])
    }
    styles.set(path, mine)
    for (const [, , id] of text.matchAll(STAR)) stars.add(resolveImport(id, dir))
  }
  // A test that puts something else in the place of a file does not know about a function that is new in there.
  for (const f of testFiles(root)) {
    let text
    try {
      text = tree.read(join(root, f))
    } catch {
      continue
    }
    for (const [, , id] of text.matchAll(MOCK)) mocked.add(resolveImport(id, dirname(join(root, f))))
  }

  const known = new Map()
  function facts(path) {
    if (known.has(path)) return known.get(path)
    const it = {
      to: new Set(),
      packages: new Set(),
      side: null,
      acts: false,
      common: false,
      typed: TYPED.test(path),
    }
    known.set(path, it)
    const m = mods.look(path)
    if (!m) return it
    it.common = isCommonJs(m.src)
    const lead = (spec) => {
      const target = resolveImport(spec, m.dir)
      if (target) it.to.add(target)
      else it.packages.add(spec.startsWith('.') ? join(m.dir, spec) : nameOf(spec))
    }
    // import { Options } from './options' leaves nothing behind when Options is only a type.
    const onlyTypes = (names) => {
      const all = names.map((name) => mods.find(m, name)?.nodes)
      return all.length > 0 && all.every((nodes) => nodes?.length && nodes.every(isKind))
    }
    let first = true
    for (const s of m.src.statements) {
      if (first && ts.isExpressionStatement(s) && ts.isStringLiteral(s.expression)) {
        const says = /^use (client|server)$/.exec(s.expression.text)?.[1]
        if (says) it.side = says
        continue
      }
      first = false
      if (ts.isImportDeclaration(s)) {
        const c = s.importClause
        const spec = s.moduleSpecifier.text
        if (/^(server|client)-only$/.test(spec)) it.side ??= spec.slice(0, 6)
        if (c?.isTypeOnly) continue
        const list = c?.namedBindings && ts.isNamedImports(c.namedBindings) ? c.namedBindings.elements : null
        if (list && !c.name) {
          const real = list.filter((e) => !e.isTypeOnly)
          if (list.length && (!real.length || onlyTypes(real.map((e) => e.name.text)))) continue
        }
        lead(spec)
      } else if (ts.isExportDeclaration(s)) {
        if (s.moduleSpecifier && !s.isTypeOnly) lead(s.moduleSpecifier.text)
      } else if (ts.isVariableStatement(s)) {
        for (const d of s.declarationList.declarations) {
          const from = requires(d.initializer)
          if (from !== null) lead(from)
        }
      } else if (isActing(s)) it.acts = true
    }
    return it
  }
  // Everything that is loaded along with a file.
  function along(path) {
    const seen = new Set([path])
    const packages = new Set()
    for (const p of seen) {
      const it = facts(p)
      for (const t of it.to) seen.add(t)
      for (const name of it.packages) packages.add(name)
    }
    return { files: seen, packages }
  }

  // Does this folder take things from that one? When both have something in common only further up, we look at the two
  // folders right below that place.
  const said = new Map()
  function mayUse(file, other) {
    const [a, b] = [file.split('/'), other.split('/')]
    let i = 0
    while (i < a.length - 1 && i < b.length - 1 && a[i] === b[i]) i++
    if (i === a.length - 1 || i === b.length - 1) return true
    const top = a
      .slice(0, i)
      .map((s) => s + '/')
      .join('')
    const [mine, theirs] = [top + a[i] + '/', top + b[i] + '/']
    const key = mine + '\0' + theirs
    if (!said.has(key)) {
      const users = new Set()
      let back = false
      for (const [x, y] of links) {
        if (y.startsWith(theirs) && x.startsWith(top) && !x.startsWith(theirs))
          users.add(x.slice(top.length).split('/')[0])
        else if (x.startsWith(theirs) && y.startsWith(mine)) back = true
      }
      // Nobody has done it here yet, but the folders next to this one do.
      said.set(key, users.has(a[i]) || (!back && users.size > 1))
    }
    return said.get(key)
  }

  // ---------------------------------------------------------------- how an import is written here
  const bare = (p) => p.replace(CODE, '')
  const plain = (p) => bare(p).replace(/\/index$/, '')
  const up = (dir, target) => slash(relative(dir, target)).startsWith('../')
  const neighbours = (path) => {
    const out = [[path]]
    for (let dir = dirname(path); dir.length >= root.length; dir = dirname(dir)) {
      out.push([...styles.keys()].filter((p) => p !== path && p.startsWith(dir + '/')))
      if (dir === root) break
    }
    return out
  }
  // What people write in front of a path: '@/' for apps/web/src/.
  const alias = (spec, target) => {
    const [a, b] = [bare(spec), bare(target)]
    const [x, y] = [a.split('/'), b.split('/')]
    if (basename(b) === 'index' && x.at(-1) !== 'index') y.pop()
    let n = 0
    while (n < x.length && n < y.length && x.at(-1 - n) === y.at(-1 - n)) n++
    return n && n < x.length + 1
      ? {
          front: x
            .slice(0, x.length - n)
            .map((s) => s + '/')
            .join(''),
          home: y.slice(0, y.length - n).join('/') + '/',
          spec,
        }
      : null
  }
  function written(path, target) {
    const dir = dirname(path)
    const same = styles.get(path)?.find(([, t]) => t === target)
    if (same) return same[0]
    const far = up(dir, target)
    const options = []
    // The file itself has the first word, then the ones next to it, then the ones around those.
    for (const group of neighbours(path)) {
      const all = group.flatMap((p) =>
        (styles.get(p) ?? []).map(([spec, t]) => ({ spec, t, dir: dirname(p) })),
      )
      const alike = all.filter((x) => up(x.dir, x.t) === far && CODE.test(x.t))
      if (!alike.length) continue
      const near = alike.filter((x) => x.spec.startsWith('.'))
      const long = alike
        .filter((x) => !x.spec.startsWith('.'))
        .map((x) => alias(x.spec, x.t))
        .filter((x) => x && target.startsWith(x.home))
      const names =
        [...Map.groupBy(long, (x) => x.front + '\0' + x.home).values()].sort(
          (a, b) => b.length - a.length,
        )[0] ?? []
      const relativeOnes = near.length ? endings(near.map((x) => [x.spec, x.t])) : null
      const viaAlias = names.length
        ? { front: names[0].front, home: names[0].home, end: endings(names.map((x) => [x.spec, target])) }
        : null
      if (relativeOnes && near.length >= names.length) options.push(['near', relativeOnes])
      if (viaAlias) options.push(['alias', viaAlias])
      if (relativeOnes) options.push(['near', relativeOnes])
      if (options.length) break
    }
    // No import that goes this way, but maybe one that goes another way.
    const any = neighbours(path)
      .map((g) =>
        g.flatMap((p) => (styles.get(p) ?? []).filter(([s, t]) => s.startsWith('.') && CODE.test(t))),
      )
      .find((l) => l.length)
    options.push(['near', any ? endings(any) : 'none'], ['near', 'none'], ['near', 'js'], ['near', 'own'])
    for (const [how, x] of options) {
      const spec =
        how === 'near'
          ? dotted(slash(relative(dir, end(target, x))))
          : x.front + end(target, x.end).slice(x.home.length)
      if (spec && resolveImport(spec, dir) === target) return spec
    }
    return null
  }
  const dotted = (p) => (p.startsWith('.') ? p : './' + p)
  // './x', './x.js' that is really a './x.ts', or './x.ts'
  const endings = (list) => {
    const n = { none: 0, js: 0, own: 0 }
    for (const [spec, t] of list)
      n[!CODE.test(spec) ? 'none' : TYPED.test(t) && !TYPED.test(spec) ? 'js' : 'own']++
    return n.none >= n.js && n.none >= n.own ? 'none' : n.js >= n.own ? 'js' : 'own'
  }
  const end = (target, how) =>
    how === 'own'
      ? target
      : how === 'js'
        ? target.replace(/\.([cm]?)tsx?$/, '.$1js')
        : plain(target) || target

  // Imports that the plan adds count from then on. reset() forgets them.
  const added = []
  const link = (a, b) => {
    if (facts(a).to.has(b)) return
    facts(a).to.add(b)
    added.push([a, b])
  }
  const reset = () => {
    for (const [a, b] of added.splice(0)) facts(a).to.delete(b)
  }
  const count = new Map()
  for (const list of styles.values())
    for (const t of new Set(list.map(([, t]) => t))) count.set(t, (count.get(t) ?? 0) + 1)
  const uses = (path, target) => Boolean(styles.get(path)?.some(([, t]) => t === target))
  const users = (path) => count.get(path) ?? 0
  return { root, facts, along, mayUse, written, stars, mocked, own, link, reset, uses, users }
}
// Does something happen as soon as this file is there? clip.max = 5 is about something in the file itself.
function isActing(s) {
  if (ts.isExpressionStatement(s)) {
    const e = s.expression
    if (ts.isBinaryExpression(e) && e.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      let on = e.left
      while (ts.isPropertyAccessExpression(on) || ts.isElementAccessExpression(on)) on = on.expression
      return !ts.isIdentifier(on) || /^(window|global|globalThis|process|document|self)$/.test(on.text)
    }
    return true
  }
  return (
    ts.isIfStatement(s) ||
    ts.isIterationStatement(s, false) ||
    ts.isTryStatement(s) ||
    ts.isThrowStatement(s) ||
    ts.isBlock(s)
  )
}

// What a function is called by those who import it. Null when nobody can.
export function exportedAs(m, name) {
  for (const s of m.src.statements) {
    const it = ts.isVariableStatement(s)
      ? s.declarationList.declarations.some((d) => ts.isIdentifier(d.name) && d.name.text === name)
      : s.name && ts.isIdentifier(s.name) && s.name.text === name
    if (!it || !s.modifiers?.some((x) => x.kind === ts.SyntaxKind.ExportKeyword)) continue
    return s.modifiers.some((x) => x.kind === ts.SyntaxKind.DefaultKeyword) ? 'default' : name
  }
  for (const [as, e] of m.exports) if (!e.from && e.name === name) return as
  return null
}

// ---------------------------------------------------------------- the plan
// wants(f): should this copy go, if it can? banned: pairs that did not work out, 'copy|kept' -> why.
// Gives { merges: [{ drop, keep, flock, spec, kept, hand }], left: [{ f, flock, why, more }] }.
export function plan(
  ix,
  scanner,
  map,
  { wants = () => true, asked = false, dirty = new Set(), banned = new Map() } = {},
) {
  const { root } = ix
  const by = new Map(ix.fns.map((f) => [f.i, f]))
  const path = (f) => join(root, f.file)
  const near = reach(root, scanner)
  const merges = []
  const left = []
  const id = (f) => f.file + '#' + f.name
  // Whoever goes cannot be the one that stays for somebody else, and the other way round.
  const role = new Map()

  // Null when copy c can be replaced by k, or else why not.
  function against(c, k, load) {
    const no = banned.get(id(c) + '|' + id(k))
    if (no) return no
    if (role.get(id(c)) === 'stays' || role.get(id(k)) === 'goes') return 'busy'
    if (k.params.length < c.params.length) return 'less'
    if (c.file === k.file) return k.line > c.line && !k.hoisted ? 'order' : null
    const [from, to] = [map.facts(path(c)), map.facts(path(k))]
    if (from.common || to.common) return 'commonjs'
    if (to.typed && !from.typed && ![...from.to].some((p) => TYPED.test(p))) return 'language'
    const way = near(c.file, k)
    if (!way) return 'reach'
    if (to.side && to.side !== from.side) return 'side'
    if (to.side === 'server' || (from.side === 'server' && c.exp)) return 'side'
    if (to.acts && !load(path(c)).files.has(path(k))) return 'script'
    const m = scanner.mods.look(path(k))
    const as = exportedAs(m, k.name)
    if (!as && !(hasRoom(k) && isShared(c, k))) return 'place'
    if (!asked && !alike(c, k)) return 'name'
    if (map.mocked.has(path(k))) return 'mock'
    // Whoever imports from a package gets everything that this entry of it needs.
    const door = way.from ? (scanner.resolveImport(way.from, dirname(path(c))) ?? path(k)) : path(k)
    const comes = load(door)
    if (comes.files.has(path(c))) return 'circle'
    const there = load(path(c)).packages
    const brings = [...comes.packages].find((p) => !there.has(p))
    if (brings) return 'brings ' + (brings.startsWith(root) ? slash(relative(root, brings)) : brings)
    if (!way.from && !map.mayUse(c.file, k.file)) return 'folder'
    const spec = way.from || map.written(path(c), path(k))
    if (!spec) return 'path'
    return { spec, kept: way.from ? k.name : (as ?? k.name), hand: !as }
  }
  // Could this file hand out one more function? Not one that a framework calls, and not one that a package hands on as a
  // whole: then everybody who uses the package would get it as well.
  const hasRoom = (k) =>
    !/x$/.test(k.file) && !CALLED.test(k.file) && !map.stars.has(path(k)) && !map.facts(path(k)).side

  // A function that nobody else can use so far: is it in a file where people would look for it?
  const isShared = (c, k) => HOME.test(k.file) || map.uses(path(c), path(k)) || map.users(path(k)) > 2
  const words = new Map()
  const wording = (f) => {
    if (!words.has(f)) {
      const m = scanner.mods.look(path(f))
      const at = m?.src.getPositionOfLineAndCharacter(f.line - 1, 0) ?? 0
      const end = m?.src.getLineEndOfPosition(m.src.getPositionOfLineAndCharacter(f.end - 1, 0)) ?? 0
      words.set(
        f,
        bareText((m?.src.text ?? '').slice(at, end))
          .replace(/^export(default)?/, '')
          .replaceAll(f.name, '_'),
      )
    }
    return words.get(f)
  }
  // Two functions can say the same today and still be about two different things. The name tells, or the code: whoever
  // copied it letter for letter meant the same.
  const alike = (c, k) => c.name === k.name || namesAgree(c.name, k.name) || wording(c) === wording(k)
  const flocks = ix.flocks.toSorted((a, b) => b.fns.length - a.fns.length || a.fns[0] - b.fns[0])
  for (const g of flocks) {
    const all = g.fns.map((i) => by.get(i))
    if (!all.some(wants)) continue
    const out = (f, why) => wants(f) && left.push({ f, flock: g, why })
    let rest = []
    for (const f of all) {
      const why =
        f.key || f.self || isInside(f) ? 'method' : f.ref ? 'commonjs' : dirty.has(f.file) ? 'dirty' : null
      if (why) out(f, why)
      else rest.push(f)
    }
    while (rest.length > 1) {
      const loads = new Map()
      const load = (p) => loads.get(p) ?? loads.set(p, map.along(p)).get(p)
      const table = rest.map((k) => {
        const can = []
        for (const c of rest) {
          if (c === k || !wants(c) || (!asked && isTiny(c))) continue
          const r = against(c, k, load)
          if (r === null || typeof r === 'object') can.push([c, r])
        }
        return { k, can }
      })
      const most = Math.max(...table.map((t) => t.can.length))
      if (!most) break
      const best = keep(table.filter((t) => t.can.length === most).map((t) => t.k))
      role.set(id(best), 'stays')
      const { can } = table.find((t) => t.k === best)
      for (const [c, r] of can) {
        role.set(id(c), 'goes')
        merges.push({ drop: c, keep: best, flock: g, ...(r ?? { same: best.name }) })
        if (r) map.link(path(c), path(best))
      }
      const done = new Set([best, ...can.map(([c]) => c)])
      rest = rest.filter((f) => !done.has(f))
    }
    // Why the others stay, said about the one that would have been the best.
    const loads = new Map()
    const load = (p) => loads.get(p) ?? loads.set(p, map.along(p)).get(p)
    for (const c of rest) {
      const others = all.filter((k) => k !== c && !k.key && !k.ref)
      if (!wants(c) || !others.length) continue
      const why =
        !asked && isTiny(c)
          ? 'tiny'
          : (against(
              c,
              keep(others, (k) => near(c.file, k)),
              load,
            ) ?? 'busy')
      out(c, typeof why === 'object' ? 'busy' : why)
    }
  }
  return { merges, left }
}
