// Which copies can go, and what to import instead. The repo should look afterwards as if its own people had done it: an
// import only goes where imports go already, nothing goes round in a circle, no package comes along that was not needed
// there before, and nothing from the server ends up in the browser. Whatever is left keeps its copy, and we say why.
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { basename, dirname, extname, join, relative, resolve } from 'node:path'
import ts from 'typescript'
import { entries, isNodeNext, jsonFiles, slash, sourceFiles, testFiles } from './files.mjs'
import { No, take } from './fixtext.mjs'
import { isCommonJs, requires } from './commonjs.mjs'
import { AWAY, keep } from './keep.mjs'
import { isInside } from './lift.mjs'
import { reach } from './reach.mjs'

const CODE = /\.[cm]?[jt]sx?$/
const TYPED = /\.[cm]?tsx?$/
// Files that a framework calls by their name. It does not let them hand out anything else.
const CALLED =
  /(^|\/)(page|layout|route|template|loading|error|not-found|default|global-error|middleware|proxy|instrumentation|sitemap|robots|manifest|icon|apple-icon|opengraph-image|twitter-image|_app|_document|\+[\w.-]+)\.[cm]?[jt]sx?$|(^|\/)(pages|routes)\//
// Files that are only there for one side, and their names say so: text.server.ts, share.native.ts, src/lib/server/text.ts.
const ONLY = /\.(server|client|native|web|ios|android)\.[cm]?[jt]sx?$|(?:^|\/)(?:lib\/|\+)(server)(?=[/.])/
const onlyFor = (file) => ONLY.exec(file)?.slice(1).find(Boolean)
// What a browser gets as it is. Nothing from outside is there, and nobody outside may import from it.
const SERVED = /^(?:.*\/)?(?:public|static|wwwroot)\//
const servedFrom = (file) => (/\.m?js$/.test(file) ? SERVED.exec(file)?.[0] : undefined)
const FOR_TESTS = /(^|[/._-])(tests?|testing|mocks?|fixtures?)([/._-]|(?=[A-Z])|$)/
// A tool has written these and will do so again, or compares with them: no-match.input.ts and no-match.output.ts.
const MADE =
  /(^|\/)(__generated__|generated|codegen|vendor|vendored|third[_-]party)\/|(^|[/.])(generated|gen|input|output|expected|actual)\.[cm]?[jt]sx?$/
// Folders where every file is a command, a migration or an address of its own. A helper in there would be one as well.
const LOADED =
  /(^|\/)(commands|events|listeners|migrations|seeds|seeders|functions|plugins|middlewares?|crons?|rules|server\/api)$|^api$/
const READS_FOLDERS = /\breaddir|\bimport\.meta\.glob|\brequire\.context|\bglob(Sync|by)?\b|autoload/i
const LOADS =
  /\b(import|require)\s*\((?!\s*['"`][^'"`$]*['"`]\s*\))|\bimport\.meta\b.{0,12}\.glob|\brequire\.context|autoload/i
const LAZY = /\bimport\s*\(\s*(['"`])([^'"`\n]+)\1/g
const IMPORT = /(?:\bfrom|\bimport|\brequire)\s*\(?\s*(['"])([^'"\n]+)\1/g
const STAR = /\bexport\s*\*\s*from\s*(['"])([^'"\n]+)\1/g
const MOCK =
  /\b(?:jest|vi|vitest|mock|td)\s*\.\s*(?:mock|doMock|unstable_mockModule|module|replaceEsm)\s*\(\s*(?:import\s*\(\s*)?(['"`])([^'"`\n]+)\1/g
const bare = (p) => p.replace(CODE, '')
const SHARED = /^(utils?|helpers?|lib|shared|common)$/i
// utils.ts, string-utils.ts, mail.helpers.ts, dateUtils.ts
const SHARED_FILE = /(^|[-_.])(utils?|helpers?|lib|shared|common)([-_.]|$)|[a-z](Utils?|Helpers?)$/i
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
// Two functions can say the same today and still be about two different things: isLemonSqueezyActive and isGrantActive. But
// readString and asOptionalString are about one, because a function that says the same to 2,000 questions does the same to
// texts. So these words are proved by the answers, and all others are about something in particular: header, user, width.
const SMALL = new Set(
  'a an the of in on by for from with without and or to as is are has have had be do does did can may should will must get set make create build new my this that it fn func helper util utils impl internal my local own our non not if when'.split(
    ' ',
  ),
)
const ORDINARY = new Set(
  `read parse pars format print show render write stringify serialize serializ deserialize optional optionally maybe possibly required string str strings text
texts number num numeric figure int integer float finite positive negative nonnegative bool boolean object obj record records dict map set list array arr tuple
item items element elements value values val data type kind plain pure simple basic safe safely unsafe try strict loose loosely literal
null nullable nullish undefined defined empty nonempty blank present exist exists valid validate validat invalid check assert ensure guard error err errors
message msg reason describe describ explain json regex regexp regexes pattern escape escap unescape quote quot unquote trim strip clean sanitize sanitiz
normalize normaliz canonical canonicalize canonicaliz collapse whitespace space spaces line lines word words char chars character letter truncate truncat clip cut
shorten short ellipsis ellipsize clamp round ceil floor percent ratio sum total count number average avg mean median sort sorted compare compar comparator equal equals
equality same eq match matches matching contain contains include includes find filter group chunk split join merge concat flatten flat unique uniq dedupe dedup distinct
shuffle reverse range slice pick omit clone copy deep deeply shallow freeze hash sha sha256 sha1 md5 digest base64 hex encode encod decode decod uri url urls component
size bytes byte length human readable pretty date day time datetime timestamp ms millis milliseconds second seconds utc iso duration elapsed sleep wait delay pause
memoize memo once debounce throttle noop identity pascal camel kebab snake title case upper uppercase lower lowercase capitalize capitaliz plural pluralize
pluraliz slug slugify slugif uuid promise thenable function callable convert conver transform cast coerce coerc extract resolve resolv unwrap wrap
html xml css sql csv yaml markdown md only stable fast quick`.split(/\s+/),
)
const stem = (w) => {
  if (ORDINARY.has(w)) return w
  const short = w.replace(/(ify|ifies)$/, '').replace(/(ing|ies|ed|es|s|ion|er)$/, '')
  return short.length > 2 ? short : w
}
export function wordsOf(name) {
  const all = name
    .replace(/([a-z\d])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z\d]+/)
  return new Set(all.filter((w) => w && !SMALL.has(w)).map(stem))
}
// Whoever is called safeDecode can take decodeUriSafe for it. What the one that stays says about itself has to be true for
// the others: isUrl is no isProxyableRemoteUrl. The other way round is fine, because the copy keeps its name where it is
// used, and normalize() is good enough for a normalizeSeenLabel.
export function namesAgree(kept, copy) {
  const [x, y] = [wordsOf(kept), wordsOf(copy)]
  const only = (p, q) => [...p].filter((w) => !q.has(w))
  const [more, less] = [only(x, y), only(y, x)]
  const isOrdinary = (w) => ORDINARY.has(w)
  return x.size > 0 && more.every(isOrdinary) && (!more.length || less.every(isOrdinary))
}
const isKind = (n) => ts.isInterfaceDeclaration(n) || ts.isTypeAliasDeclaration(n)

const isLink = (path) => lstatSync(path).isSymbolicLink()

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
  const lazy = new Set() // files that somebody loads with import() when they are needed
  const loaded = new Set() // folders that are loaded as a whole
  const reads = [] // what might be the name of one: [who says it, what it says]
  const odd = new Set() // files that are not UTF-8: written again, they would lose their accents
  const linked = new Set() // files that are really somewhere else, maybe not even in this repo
  for (const f of files) {
    const path = join(root, f)
    let text
    try {
      text = tree.read(path)
    } catch {
      continue
    }
    if (text.includes('\uFFFD') && !Buffer.from(text).equals(readFileSync(path))) odd.add(f)
    if (isLink(path)) linked.add(f)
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
    for (const [, , id] of text.matchAll(LAZY)) lazy.add(resolveImport(id, dir))
    // vitest.setup.ts is no test, and what it replaces is replaced in all of them.
    for (const [, , id] of text.matchAll(MOCK)) mocked.add(resolveImport(id, dir))
    // for (const f of readdirSync(join(here, 'commands'))) await import(f). A script that only makes a list is another matter.
    if (text.length < 100_000 && READS_FOLDERS.test(text) && LOADS.test(text))
      for (const [, , s] of text.replace(IMPORT, '').matchAll(/(['"`])([\w@./*-]+)\1/g)) {
        const [front, star] = s.split(/(?<=\/)(?=[^/]*\*)/)
        if (!star?.startsWith('**')) reads.push([f, front])
      }
  }
  // One more function in what a package hands out, and everybody who uses the package has it as well.
  for (const f of jsonFiles(root)) {
    if (basename(f) !== 'package.json') continue
    try {
      const json = JSON.parse(tree.read(join(root, f)))
      if (json.name && !json.private) for (const e of entries(json)) stars.add(resolveImport(e, root))
    } catch {}
  }
  stars.delete(null)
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
      reads: false,
      common: false,
      loose: false,
      now: new Set(), // files that this one needs as soon as it is loaded: class A extends B
      typed: TYPED.test(path),
    }
    known.set(path, it)
    const m = mods.look(path)
    if (!m) return it
    it.common = isCommonJs(m.src)
    // <script src="cart.js">: no import, no export, and everything in it is there for the whole page.
    it.loose =
      /\.jsx?$/.test(path) &&
      !it.common &&
      !ts.isExternalModule(m.src) &&
      (typeOf(path) !== 'module' || Boolean(servedFrom(slash(relative(root, path)))))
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
      if (ts.isImportDeclaration(s) || ts.isExportDeclaration(s) || ts.isFunctionDeclaration(s) || isKind(s))
        continue
      const seen = whileLoading(s, m, mods)
      it.acts ||= seen.acts
      it.reads ||= seen.reads
      for (const from of seen.needs) it.now.add(resolveImport(from, m.dir))
    }
    return it
  }
  const types = new Map()
  const typeOf = (path) => {
    const dir = packageOf(slash(relative(root, path)))
    if (!types.has(dir)) {
      let type
      try {
        type = JSON.parse(tree.read(join(root, dir, 'package.json'))).type
      } catch {}
      types.set(dir, type)
    }
    return types.get(dir)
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
  // Files that import each other in a circle, and one of them needs another one at once: class A extends B. That only works
  // as long as the circle is entered at the right place, and one more import can change that place. (Tarjan)
  const circles = new Map()
  function fragile(door) {
    if (circles.has(door)) return circles.get(door)
    const [at, low, stack, open, out] = [new Map(), new Map(), [], new Set(), new Set()]
    const enter = (p) => {
      at.set(p, at.size)
      low.set(p, at.get(p))
      stack.push(p)
      open.add(p)
      return { p, next: [...facts(p).to], i: 0 }
    }
    const way = [enter(door)]
    while (way.length) {
      const f = way.at(-1)
      if (f.i < f.next.length) {
        const t = f.next[f.i++]
        if (!at.has(t)) way.push(enter(t))
        else if (open.has(t)) low.set(f.p, Math.min(low.get(f.p), at.get(t)))
        continue
      }
      way.pop()
      const up = way.at(-1)
      if (up) low.set(up.p, Math.min(low.get(up.p), low.get(f.p)))
      if (low.get(f.p) !== at.get(f.p)) continue
      const round = new Set(stack.splice(stack.indexOf(f.p)))
      for (const p of round) open.delete(p)
      if (round.size > 1 && [...round].some((p) => [...facts(p).now].some((t) => t !== p && round.has(t))))
        for (const p of round) out.add(p)
    }
    circles.set(door, out)
    return out
  }
  // Would a file that loads this for the first time notice more than a new function? Something starts, or it runs before
  // the file has set what others read, or a circle is entered from the other side. has: what the file loads already.
  function wakes(from, files, has) {
    const mine = facts(from)
    for (const p of files) {
      if (has.has(p)) continue
      const it = facts(p)
      if (it.acts || (mine.acts && it.reads)) return true
    }
    return false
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
  const plain = (p) => bare(p).replace(/\/index$/, '')
  const up = (dir, target) => slash(relative(dir, target)).startsWith('../')
  const neighbours = (path) => {
    const out = [[path]]
    const top = join(root, packageOf(slash(relative(root, path))))
    for (let dir = dirname(path); dir.length >= root.length; dir = dirname(dir)) {
      out.push([...styles.keys()].filter((p) => p !== path && p.startsWith(dir + '/')))
      // What a bundler puts together in src/ says nothing about scripts/, which Node reads as they are.
      if (dir === root || (isNode(path) && (dir === top || dirname(dir) === top))) break
    }
    return out
  }
  // Node only finds './x.js', and a bundler finds './x' as well.
  const isNode = (path) => /\.mjs$/.test(path) || (/\.jsx?$/.test(path) && typeOf(path) === 'module')
  const isExact = (path, target) =>
    /\.[cm][jt]s$/.test(path) || /\.[cm][jt]s$/.test(target) || isNodeNext(dirname(path))
  // The closest folder with a tsconfig.json: '@/x' in one of them says nothing about the next one.
  const settings = new Map()
  const settingsOf = (dir) => {
    if (!settings.has(dir))
      settings.set(
        dir,
        dir === root ||
          dirname(dir) === dir ||
          ['tsconfig.json', 'jsconfig.json'].some((n) => tree.isFile(join(dir, n)))
          ? dir
          : settingsOf(dirname(dir)),
      )
    return settings.get(dir)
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
  function written(path, target, isNew) {
    const dir = dirname(path)
    if (isNew) {
      // It is not there yet, so this goes by the file next to it.
      const next = [...styles.keys()].find(
        (p) =>
          dirname(p) === dirname(target) && basename(bare(p)) !== 'index' && extname(p) === extname(target),
      )
      const spec = next ? written(path, next) : null
      return (
        spec && spec.replace(/[^/]*$/, (last) => last.replace(basename(bare(next)), basename(bare(target))))
      )
    }
    const same = styles.get(path)?.find(([, t]) => t === target)
    if (same) return same[0]
    const far = up(dir, target)
    const exact = isExact(path, target)
    const endings = (list) => {
      const how = usual(list)
      return exact && how === 'none' ? 'js' : how
    }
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
        .filter((x) => !x.spec.startsWith('.') && settingsOf(x.dir) === settingsOf(dir))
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
    options.push(['near', any ? endings(any) : exact || isNode(path) ? 'js' : 'none'])
    if (!exact) options.push(['near', 'none'])
    options.push(['near', 'js'], ['near', 'own'])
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
  const usual = (list) => {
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

  // ---------------------------------------------------------------- where a function could live
  const folders = new Map() // folder -> the code right in it
  for (const f of files) {
    const dir = dirname(f)
    ;(folders.get(dir) ?? folders.set(dir, []).get(dir)).push(f)
  }
  const homes_ = new Map()
  const packageOf = (file) => {
    for (let dir = dirname(file); ; dir = dirname(dir)) {
      if (!homes_.has(dir)) homes_.set(dir, tree.isFile(join(root, dir, 'package.json')))
      if (homes_.get(dir) || dir === '.') return dir
    }
  }
  for (const [f, front] of reads)
    for (const at of [dirname(f), packageOf(f), '.']) {
      const there = slash(relative(root, resolve(root, at, front)))
      if (there && there !== at && folders.has(there)) loaded.add(there)
    }
  // A function that needs nothing from this repo is good for everybody. From the closest folder that they have in common up
  // to their package, that is a file for such things, or a folder for them, where every function has a file of its own.
  // One that is about something in particular stays close to it. isAlone: it needs nothing from this repo.
  function* homes(list, name, typed, isAlone) {
    const top = packageOf(list[0])
    let common = dirname(list[0]).split('/')
    for (const f of list) {
      const parts = dirname(f).split('/')
      let n = 0
      while (n < common.length && common[n] === parts[n]) n++
      common = common.slice(0, n)
    }
    const start = common.join('/') || '.'
    const fits = (f) => !/x$/.test(f) && typed === TYPED.test(f) && !CALLED.test(f)
    const inDir = (dir, name) => (dir === '.' ? name : dir + '/' + name)
    const fresh = (dir, around) => {
      const file = inDir(dir, newName(around, name))
      if (LOADED.test(dir) || loaded.has(dir)) return []
      return namesIn(dir).has(basename(bare(file)).toLowerCase()) ? [] : [{ file, isNew: true }]
    }
    // A folder that has a file for this and a file for that has room for one more. Next to a package.json there are other
    // things, unless all of the code is there. And when nobody of them lives here, nobody would look for it here.
    const here = (folders.get(start) ?? []).filter((f) => fits(f) && basename(bare(f)) !== 'index')
    if ((start === top && here.length < 10) || !list.some((f) => dirname(f) === start)) here.length = 0
    if (!isAlone && here.length > 1) yield* fresh(start, here)
    for (let dir = start; ; dir = dirname(dir)) {
      if (isAlone)
        for (const f of (folders.get(dir) ?? []).filter(fits))
          if (SHARED.test(basename(bare(f)))) yield { file: f, isNew: false }
      for (const sub of folders.keys()) {
        if (dirname(sub) !== dir || !SHARED.test(basename(sub)) || packageOf(sub + '/x') !== top) continue
        const inside = folders.get(sub).filter(fits)
        // utils/index.ts with functions in it is a file like any other.
        if (isAlone)
          for (const f of inside)
            if (basename(bare(f)) === 'index' && /\b(function|=>)/.test(tree.read(join(root, f))))
              yield { file: f, isNew: false }
        if (inside.length) yield* fresh(sub, inside)
      }
      // What scripts share stays with the scripts.
      if (dir === top || dir === '.' || (AWAY.test(dir + '/') && !AWAY.test(dirname(dir) + '/'))) break
    }
    if (isAlone && here.length > 1) yield* fresh(start, here)
  }
  // Everything that './x' can mean in a folder. x.ts comes before x.js and x/index.ts, so whoever wanted one of those would
  // get the new file. And on a Mac and on Windows Slugify.ts and slugify.ts are one and the same.
  const namesIn = (dir) => {
    let all = []
    try {
      all = readdirSync(join(root, dir))
    } catch {}
    return new Set(all.map((f) => f.replace(/(\.d)?\.([cm]?[jt]sx?|json|vue|svelte)$/, '').toLowerCase()))
  }
  // formatBytes.ts, format-bytes.ts or format_bytes.ts, like the files around it.
  const newName = (around, name) => {
    const styleOf = (list) => {
      const names = list.map((f) => basename(f).replace(/\..*$/, ''))
      return [/[a-z]-[a-z]/, /[a-z]_[a-z]/, /^[a-z]+[A-Z]/].map(
        (re) => names.filter((n) => re.test(n)).length,
      )
    }
    // Two or three names are not enough to go by, and then it is what the whole package does.
    const some = styleOf(around)
    const top = packageOf(around[0]) + '/'
    const [dash, line, hump] =
      some[0] + some[1] + some[2] > 3 ? some : styleOf(files.filter((f) => top === './' || f.startsWith(top)))
    const words = name
      .replace(/([a-z\d])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .toLowerCase()
    const ext = Object.entries(Object.groupBy(around, (f) => extname(f))).sort(
      (a, b) => b[1].length - a[1].length,
    )[0][0]
    // foo.utils.ts, bar.utils.ts
    const base =
      dash > hump && dash >= line
        ? words.replaceAll(' ', '-')
        : line > hump
          ? words.replaceAll(' ', '_')
          : name
    return base + ext
  }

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
  // Does this file, or one right next to it, import that one?
  // Does anybody in the package of the one import something from the package of the other?
  const asksFor = (file, other) => {
    const [a, b] = [packageOf(file), packageOf(other)]
    return links.some(([x, y]) => packageOf(x) === a && packageOf(y) === b)
  }
  const near = new Map() // folder -> what the files in it import
  for (const [p, list] of styles) {
    const all = near.get(dirname(p)) ?? near.set(dirname(p), new Set()).get(dirname(p))
    for (const [, t] of list) all.add(t)
  }
  const usedNear = (path, target) => Boolean(near.get(dirname(path))?.has(target))
  return {
    root,
    facts,
    along,
    fragile,
    wakes,
    lazy,
    odd,
    linked,
    mayUse,
    written,
    homes,
    packageOf,
    stars,
    mocked,
    own,
    link,
    reset,
    uses,
    users,
    usedNear,
    asksFor,
  }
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

// What a statement does and needs while the file loads. acts: const url = need('DATABASE_URL'), and the program ends when there
// is none; const timer = setInterval(…). reads: something that another file may have set before. needs: the imports it cannot
// do without, class A extends B. Whatever only happens inside of a function that nobody calls yet does not count.
const STARTS = /^(set(Interval|Timeout|Immediate)|requestAnimationFrame|queueMicrotask|fetch|alert)$/
const STARTER =
  /^(listen|connect|start|run|exec\w*|spawn\w*|register|init|open|mount|render|hydrate\w*|subscribe|addEventListener|(read|write|mkdir|rm|unlink|append|copy|exists|stat)(File|dir|Sync)\w*|exit)$/
const ALIVE = /^((Shared)?Worker|WebSocket|EventSource|BroadcastChannel)$/
const ENV = /\b(process|import\.meta)\.env\b/
const STATE = /\b(process|globalThis|window|document|localStorage|sessionStorage|import\.meta)\b/
const RISKY =
  /\b(throw|console|fetch|document|window|localStorage|sessionStorage|set(Interval|Timeout)|await|process\s*\.\s*(exit|on|chdir|env\s*[.[][^=]*[^=!]=[^=]))\b|\w+Sync\(/
function whileLoading(s, m, mods) {
  const out = { acts: false, reads: false, needs: new Set() }
  const seen = new Set()
  // A function of this repo that is called right away: does it throw, print, wait, or call one that does?
  const called = (m, name) => {
    const it = mods.find(m, name)
    const id = it && it.m.file + '#' + it.name
    if (!it || seen.has(id)) return
    seen.add(id)
    for (const n of it.nodes) if (!isKind(n) && !ts.isClassDeclaration(n)) body(it.m, n)
  }
  // typeof window === 'undefined' ? … : window.x has thought of it.
  const PAGE = /\b(window|document|localStorage|sessionStorage|navigator)\b/g
  const careful = (text) => (/typeof (window|document)/.test(text) ? text.replace(PAGE, '') : text)
  const body = (m, n) => {
    const text = careful(n.getText(m.src))
    if (RISKY.test(text)) out.acts = true
    if (STATE.test(text)) out.reads = true
    const walk = (x) => {
      if (ts.isCallExpression(x) && ts.isIdentifier(x.expression)) called(m, x.expression.text)
      ts.forEachChild(x, walk)
    }
    walk(n)
  }
  const walk = (n) => {
    if (ts.isHeritageClause(n)) {
      if (n.token === ts.SyntaxKind.ExtendsKeyword) for (const t of n.types) walk(t.expression)
      return
    }
    if (ts.isTypeNode(n) || isKind(n) || ts.isFunctionLike(n)) return
    if (ts.isPropertyDeclaration(n) && !n.modifiers?.some((x) => x.kind === ts.SyntaxKind.StaticKeyword))
      return
    if (ts.isIdentifier(n)) {
      if (m.imports.has(n.text) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n))
        out.needs.add(m.imports.get(n.text).from)
      if (STATE.test(n.text)) out.reads = true
      // Outside of a browser there is no document, and the file would not load.
      if (n.text.match(PAGE)?.[0] === n.text && careful(s.getText(m.src)).match(PAGE)) out.acts = true
    } else if (ts.isMetaProperty(n)) out.reads = true
    else if (ts.isAwaitExpression(n)) out.acts = true
    else if (ts.isNewExpression(n)) {
      if (ts.isIdentifier(n.expression) && ALIVE.test(n.expression.text)) out.acts = true
      if (n.arguments?.some((a) => ENV.test(a.getText(m.src)))) out.acts = true
    } else if (ts.isCallExpression(n)) {
      let f = n.expression
      while (ts.isParenthesizedExpression(f)) f = f.expression
      if (ts.isFunctionLike(f)) body(m, f)
      else if (ts.isIdentifier(f)) {
        if (STARTS.test(f.text)) out.acts = true
        called(m, f.text)
      } else if (ts.isPropertyAccessExpression(f) && STARTER.test(f.name.text)) out.acts = true
      // schema.parse(process.env) throws when something is missing.
      if (n.arguments.some((a) => /^(process|import\.meta)\.env$/.test(a.getText(m.src)))) out.acts = true
    }
    ts.forEachChild(n, walk)
  }
  walk(s)
  return out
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
    if (MADE.test(c.file) || MADE.test(k.file)) return 'made'
    if (map.facts(path(c)).loose || map.facts(path(k)).loose) return 'loose'
    if (k.params.length < c.params.length) return 'less'
    // Somebody has written both of them into one file, and knows that the other one is there. Whether it is there in time,
    // fixtext.mjs can tell.
    if (c.file === k.file) return asked || alike(c, k) ? null : 'name'
    const [from, to] = [map.facts(path(c)), map.facts(path(k))]
    if (from.common || to.common) return 'commonjs'
    if (to.typed && !from.typed && ![...from.to].some((p) => TYPED.test(p))) return 'language'
    const way = near(c.file, k)
    if (!way) return 'reach'
    // "use server" makes a public address out of everything that a file hands out, and "use client" sends it to the browser.
    const door = way.from ? (scanner.resolveImport(way.from, dirname(path(c))) ?? path(k)) : path(k)
    const sides = [to.side, map.facts(door).side]
    if (
      sides.includes('server') ||
      (sides.includes('client') && from.side !== 'client') ||
      (from.side === 'server' && c.exp)
    )
      return 'side'
    if (onlyFor(k.file) && onlyFor(k.file) !== onlyFor(c.file)) return 'side'
    if (servedFrom(k.file) !== servedFrom(c.file)) return 'served'
    if (FOR_TESTS.test(k.file) && !FOR_TESTS.test(c.file)) return 'tests'
    if (CALLED.test(k.file) && !map.users(path(k))) return 'route'
    const m = scanner.mods.look(path(k))
    const as = exportedAs(m, k.name)
    if (!as && !(hasRoom(k) && isShared(c, k))) return 'place'
    if (!way.from && !isClose(c, k)) return 'place'
    if (!asked && !alike(c, k)) return 'name'
    if (map.mocked.has(path(k))) return 'mock'
    // Whoever imports from a package gets everything that this entry of it needs.
    const comes = load(door)
    if (comes.files.has(path(c))) return 'circle'
    const has = load(path(c)).files
    if ([door, path(k)].some((p) => map.lazy.has(p) && !has.has(p))) return 'lazy'
    if (map.wakes(path(c), comes.files, has)) return 'script'
    if ([...map.fragile(door)].some((p) => !has.has(p))) return 'circle'
    if (way.dev && !map.asksFor(c.file, k.file)) return 'dev'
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

  // Is it where somebody at c would look for it? Right here, in a folder for such things, in a file that the ones around here
  // use already, or in one further up that many use. Not deep inside of something else.
  const isClose = (c, k) => {
    const [a, b] = [dirname(c.file).split('/'), dirname(k.file).split('/')]
    let n = 0
    while (n < a.length && n < b.length && a[n] === b[n]) n++
    if (map.usedNear(path(c), path(k))) return true
    if (n === b.length)
      return n === a.length || SHARED.test(b.at(-1)) || isForAll(k) || map.users(path(k)) > 2
    return SHARED.test(b[n]) || (n === b.length - 1 && isForAll(k))
  }
  const isForAll = (k) => SHARED_FILE.test(basename(bare(k.file)))
  // A function that nobody else can use so far: is it in a file where people would look for it?
  const isShared = (c, k) => isForAll(k) || map.uses(path(c), path(k))
  const alike = (c, k) => c.name === k.name || namesAgree(k.name, c.name)
  // Copies in one package that nobody can import: which of them moves where, so that all of them can use it? Gives
  // { file, isNew, name, from, code, needs, members: [[copy, how it imports it]] }, or null.
  const moves = []
  const taken = new Map() // files that are planned already: path -> names in there
  function settle(list, load) {
    // GET, loader and the main export of a page are there for the framework, and nobody would look for them in lib/GET.ts.
    const isCalled = (c) => c.exp && CALLED.test(c.file) && !map.users(path(c))
    const worth = list.filter((c) => (asked || !isTiny(c)) && wants(c) && !isCalled(c) && !MADE.test(c.file))
    // One written in TypeScript can be used by the others, and not always the other way round.
    const typed = worth.filter((f) => TYPED.test(f.file))
    if (worth.length < 2) return null
    // The one whose name is right for most of them.
    const pool = typed.length ? typed : worth
    const alikes = (k) => worth.filter((c) => c === k || asked || alike(c, k))
    const most = Math.max(...pool.map((k) => alikes(k).length))
    if (most < 2) return null
    const from = keep(pool.filter((k) => alikes(k).length === most))
    const group = alikes(from)
    const facts = (c) => map.facts(path(c))
    let code
    try {
      code = take(from.file, scanner.tree.read(path(from)), from.name)
    } catch (e) {
      if (!(e instanceof No)) throw e
      return null
    }
    if (code.names.some((n) => n !== from.name && copies.has(from.file + '#' + n))) {
      for (const c of group) waits.add(c)
      return null
    }
    const targets = code.needs.map((n) => scanner.resolveImport(n.from, dirname(path(from))))
    // Something from a test has no place in the code.
    if (targets.some((t) => t && !map.own.has(t) && !/\.d\.[cm]?ts$/.test(t))) return null
    for (const { file, isNew } of map.homes(
      group.map((c) => c.file),
      from.name,
      TYPED.test(from.file),
      !targets.some(Boolean),
    )) {
      const home = join(root, file)
      if (MADE.test(file) || dirty.has(file) || map.odd.has(file) || map.linked.has(file)) continue
      if (role.get(file + '#' + from.name)) continue
      const names = [
        ...(scanner.mods.look(home)?.decl.keys() ?? []),
        ...(scanner.mods.look(home)?.imports.keys() ?? []),
        ...(taken.get(home) ?? []),
      ]
      if (!isNew && code.names.some((n) => names.includes(n))) continue
      if (isNew && taken.has(home)) continue
      const it = isNew ? null : map.facts(home)
      if (it && (it.common || it.loose || it.acts || it.side || map.mocked.has(home) || map.stars.has(home)))
        continue
      // What comes along: what is in that file already, and what the function itself needs.
      const needs = code.needs.map((n) => {
        const target = scanner.resolveImport(n.from, dirname(path(from)))
        return { ...n, target, from: target && n.from.startsWith('.') ? map.written(home, target) : n.from }
      })
      if (needs.some((n) => !n.from || (n.target === home && !n.type))) continue
      const real = needs.filter((n) => !n.type)
      const loaded = [
        ...(isNew ? [] : [load(home)]),
        ...real.filter((n) => n.target).map((n) => load(n.target)),
      ]
      const packages = [
        ...loaded.flatMap((x) => [...x.packages]),
        ...real.filter((n) => !n.target).map((n) => nameOf(n.from)),
      ]
      const files = new Set(loaded.flatMap((x) => [...x.files]))
      const members = []
      for (const c of group) {
        if (banned.has(id(c) + '|' + file + '#' + from.name) || c.file === file) continue
        if (facts(c).common || facts(c).loose || servedFrom(c.file) !== servedFrom(file)) continue
        if (facts(c).side === 'server' && c.exp) continue
        if (TYPED.test(file) && !facts(c).typed && ![...facts(c).to].some((p) => TYPED.test(p))) continue
        if (from.params.length !== c.params.length || files.has(path(c)) || !map.mayUse(c.file, file))
          continue
        const { packages: there, files: has } = load(path(c))
        if (packages.some((p) => !there.has(p)) || map.wakes(path(c), files, has)) continue
        const spec = map.written(path(c), home, isNew)
        if (spec) members.push([c, spec])
      }
      // The one that moves has to come along, and in the end there should be less to read than before.
      const saved = (members.length - 1) * code.code.split('\n').length - members.length
      if (members.length < 2 || !members.some(([c]) => c === from) || (!asked && saved < 3)) continue
      taken.set(home, [...(taken.get(home) ?? []), ...code.names])
      return { file, isNew, name: from.name, from, code: code.code, needs, names: code.names, members }
    }
    return null
  }

  // Its own copies go in the same run, so nobody may take one along to another file.
  const copies = new Set(ix.flocks.flatMap((g) => g.fns.map((i) => id(by.get(i)))))
  const waits = new Set()
  const flocks = ix.flocks.toSorted((a, b) => b.fns.length - a.fns.length || a.fns[0] - b.fns[0])
  for (const g of flocks) {
    const all = g.fns.map((i) => by.get(i))
    if (!all.some(wants)) continue
    const out = (f, why) => wants(f) && left.push({ f, flock: g, why })
    let rest = []
    for (const f of all) {
      const why =
        f.key || f.self || isInside(f)
          ? 'method'
          : f.ref
            ? 'commonjs'
            : map.odd.has(f.file)
              ? 'odd'
              : map.linked.has(f.file)
                ? 'link'
                : dirty.has(f.file)
                  ? 'dirty'
                  : null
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
    // Nobody can import any of them where it is now. So one of them moves to where the others can.
    const loads = new Map()
    const load = (p) => loads.get(p) ?? loads.set(p, map.along(p)).get(p)
    for (const list of Map.groupBy(rest, (f) => map.packageOf(f.file)).values()) {
      const m = list.length > 1 && settle(list, load)
      if (!m) continue
      moves.push(m)
      const kept = {
        name: m.name,
        file: m.file,
        line: 0,
        end: 0,
        params: m.from.params,
        need: m.from.need,
        exp: 1,
        isNew: m.isNew,
      }
      role.set(id(kept), 'stays')
      for (const [c, spec] of m.members) {
        role.set(id(c), 'goes')
        merges.push({ drop: c, keep: kept, flock: g, spec, kept: m.name, move: m })
        map.link(path(c), path(m))
      }
      const done = new Set(m.members.map(([c]) => c))
      rest = rest.filter((f) => !done.has(f))
    }
    // Why the others stay, said about the one that would have been the best.
    for (const c of rest) {
      const others = all.filter((k) => k !== c && !k.key && !k.ref)
      if (!wants(c) || !others.length) continue
      const why =
        !asked && isTiny(c)
          ? 'tiny'
          : waits.has(c)
            ? 'next'
            : (against(
                c,
                keep(others, (k) => near(c.file, k)),
                load,
              ) ?? 'busy')
      out(c, typeof why === 'object' ? 'busy' : why)
    }
  }
  return { merges, moves, left }
}
