// Which files to read, and where an import points to. Nothing here runs code.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, extname, isAbsolute, join, relative, resolve } from 'node:path'
import ts from 'typescript'

export const slash = (p) => p.replaceAll('\\', '/')
const SKIP =
  /^(dist|build|out|compiled|vendor|vendored|third_party|__tests__|__mocks__|mocks|tests?|e2e|fixtures?|examples?|samples?|demos?|playgrounds?|docs?|storybook|stories|benchmarks?)$/i
const SKIP_FILE =
  /\.((client|server|browser|node|unit|integration|type)?-?(test|spec)|story|stories|mock|bench|d|config|min|gen|generated)\.[cm]?[jt]sx?$/i

const walk = (root, dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name === 'node_modules' || e.name.startsWith('.')) return []
    const path = join(dir, e.name)
    return e.isDirectory() ? walk(root, path) : [slash(relative(root, path))]
  })

// Everything git knows about, plus files not committed yet. Without git, everything outside node_modules.
const lists = new Map()
function everyFile(root) {
  if (lists.has(root)) return lists.get(root)
  let files
  try {
    files = execFileSync('git', ['-C', root, 'ls-files', '-co', '--exclude-standard', '-z'], {
      maxBuffer: 1 << 28,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .split('\0')
      .filter(Boolean)
  } catch {
    files = walk(root, root)
  }
  lists.set(root, files)
  return files
}
export const forgetFiles = () => lists.clear()
// Data that code can import, and the settings that say where an import points to.
export const jsonFiles = (root) => everyFile(root).filter((f) => f.endsWith('.json'))
// From C: to D: there is no way with dots in it, so relative() hands back the whole path.
export const isInside = (dir, path) => {
  const way = relative(dir, path)
  return !way.startsWith('..') && !isAbsolute(way)
}
// Somebody may keep our own files inside of the repo, and those are not theirs.
const isOurs = (root, f) => process.env.REPOLLY_CACHE && isInside(process.env.REPOLLY_CACHE, join(root, f))
// folders: { include, exclude }, names that somebody has asked for in the last scan.
export function sourceFiles(root, { include = [], exclude = [] } = {}) {
  return everyFile(root).filter((file) => {
    if (!/\.[cm]?[jt]sx?$/.test(file) || SKIP_FILE.test(file) || isOurs(root, file)) return false
    return file
      .split('/')
      .slice(0, -1)
      .every((name) => {
        if (/^(node_modules$|\.[a-z])/i.test(name) || exclude.includes(name)) return false
        return include.includes(name) || !SKIP.test(name)
      })
  })
}
const TEST = /(^|\/)(__tests__|tests?|e2e|specs?)\/|(test|spec|e2e)\.[cm]?[jt]sx?$/i
export const testFiles = (root) => everyFile(root).filter((f) => /\.[cm]?[jt]sx?$/.test(f) && TEST.test(f))

const EXTS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.json']

// The files as they are on disk now. lib/diff.mjs makes another one: the files as they were at some commit.
export function disk() {
  const stats = new Map()
  return {
    read: (p) => readFileSync(p, 'utf8'),
    isFile: (p) => {
      if (!stats.has(p)) {
        let yes = false
        try {
          yes = statSync(p).isFile()
        } catch {}
        stats.set(p, yes)
      }
      return stats.get(p)
    },
  }
}
// './x.js' may really be './x.ts', './x/index.tsx' and so on.
function findFile(p, { isFile }) {
  if (isFile(p)) return p
  for (const e of EXTS) if (isFile(p + e)) return p + e
  const m = p.match(/^(.*)\.([cm]?)jsx?$/)
  if (m) for (const e of [`.${m[2]}ts`, '.tsx']) if (isFile(m[1] + e)) return m[1] + e
  for (const e of EXTS) if (isFile(join(p, 'index' + e))) return join(p, 'index' + e)
  return null
}
const isCode = (p) => EXTS.includes(extname(p)) && !/\.d\.[cm]?ts$/.test(p)

// Packages that live inside this repo: name -> folder and package.json.
function workspace(root) {
  const map = new Map()
  for (const f of everyFile(root)) {
    if (!/(^|\/)package\.json$/.test(f)) continue
    try {
      const json = JSON.parse(readFileSync(join(root, f), 'utf8'))
      if (json.name && !map.has(json.name)) map.set(json.name, { dir: join(root, dirname(f)), json })
    } catch {}
  }
  return map
}

// The paths an entry of "exports" or "imports" in a package.json can lead to, the ones meant for Node first.
const last = /^(browser|react-native|worker|workerd|edge-light)$/
const paths = (x) => {
  if (typeof x === 'string') return [x]
  if (!x || typeof x !== 'object') return []
  const keys = Object.keys(x).sort((a, b) => last.test(a) - last.test(b))
  return keys.flatMap((k) => paths(x[k]))
}
// The entry for one name: the name itself, or else the pattern with a star that has the longest beginning, as in Node.
function targets(all, name) {
  if (all[name] !== undefined) return paths(all[name])
  let best = null
  for (const [pattern, x] of Object.entries(all)) {
    const [a, b] = pattern.split('*')
    if (b === undefined || name.length < a.length + b.length) continue
    if (name.startsWith(a) && name.endsWith(b) && !(best && best.a.length >= a.length)) best = { a, b, x }
  }
  if (!best) return []
  const middle = name.slice(best.a.length, name.length - best.b.length)
  return paths(best.x).map((p) => p.replaceAll('*', middle))
}
function exported({ exports: e }, sub) {
  if (!e) return []
  if (typeof e === 'string') return sub ? [] : [e]
  if (sub) return targets(e, './' + sub)
  return paths(e['.'] ?? (Object.keys(e)[0]?.startsWith('.') ? null : e))
}
const toSource = (p) =>
  p.replace(/^\.?\/?(dist|build|lib|out)\//, 'src/').replace(/\.d\.[cm]?ts$|\.[cm]?js$/, '')

// What a package can be imported as, the shortest first: '@x/y' and '@x/y/server', without the ones with a star.
export function entries({ name, exports: e }) {
  const keys = Object.keys(e && typeof e === 'object' ? e : {}).filter((k) => k.startsWith('.'))
  if (!keys.length) return [name]
  const code = keys.filter((k) => !/\*|\.(json|css)$/.test(k) && paths(e[k]).length)
  return code.map((k) => name + k.slice(1)).sort((a, b) => a.length - b.length)
}
// What one file of a package can be imported as, when "exports" hands out whole folders: "./*": "./dist/*.js".
export function starred(json, file) {
  const bare = (p) => p.replace(/^\.\//, '').replace(/\.[cm]?[jt]sx?$/, '')
  const leads = (p) =>
    [p, toSource(p)].some((x) => x === file || (/\.[cm]?[jt]s$/.test(p) && bare(x) === bare(file)))
  const names = []
  for (const [key, x] of Object.entries(json.exports ?? {})) {
    if (!/^\.\/.*\*/.test(key)) continue
    for (const p of paths(x).flatMap((p) => [p, toSource(p)])) {
      const [a, b] = p.replace(/^\.\//, '').split('*')
      const f = b ? file : bare(file)
      if (b === undefined || !f.startsWith(a) || !f.endsWith(b)) continue
      const sub = key.slice(2).replace('*', f.slice(a.length, f.length - b.length))
      // As Node would look it up: another entry may come first, or say no.
      if (exported(json, sub).some((q) => leads(q.replace(/^\.\//, '')))) names.push(json.name + '/' + sub)
    }
  }
  return names.sort((a, b) => a.length - b.length)[0] ?? null
}

// tsconfig "paths", such as "@/*". Read without listing the files the config covers.
const configs = new Map()
function tsconfig(dir) {
  if (configs.has(dir)) return configs.get(dir)
  let out = null
  const file = ['tsconfig.json', 'jsconfig.json'].map((n) => join(dir, n)).find((p) => existsSync(p))
  if (file) {
    const read = (path, depth) => {
      if (depth > 4) return {}
      const { config } = ts.readConfigFile(path, (p) => readFileSync(p, 'utf8'))
      if (!config) return {}
      const base = {}
      for (const e of [config.extends ?? []].flat())
        if (e.startsWith('.')) {
          const next = [e, e + '.json']
            .map((x) => resolve(dirname(path), x))
            .find((x) => existsSync(x) && statSync(x).isFile())
          if (next) Object.assign(base, read(next, depth + 1))
        }
      const { paths, baseUrl } = config.compilerOptions ?? {}
      if (baseUrl) base.baseUrl = resolve(dirname(path), baseUrl)
      if (paths) Object.assign(base, { paths, from: dirname(path) })
      return base
    }
    try {
      out = read(file, 0)
    } catch {}
  }
  if (!out?.paths && !out?.baseUrl) {
    const up = dirname(dir)
    out = up === dir ? null : tsconfig(up)
  }
  configs.set(dir, out)
  return out
}

// Does TypeScript look for files like Node here, which only finds './x.js' and not './x'?
const strict = new Map()
export function isNodeNext(dir) {
  if (strict.has(dir)) return strict.get(dir)
  const read = (path, depth = 0) => {
    const { config } = ts.readConfigFile(path, (p) => readFileSync(p, 'utf8'))
    const out = {}
    for (const e of depth > 4 ? [] : [config?.extends ?? []].flat())
      if (e.startsWith('.')) {
        const next = [e, e + '.json']
          .map((x) => resolve(dirname(path), x))
          .find((x) => existsSync(x) && statSync(x).isFile())
        if (next) Object.assign(out, read(next, depth + 1))
      }
    const { module, moduleResolution } = config?.compilerOptions ?? {}
    return { ...out, ...(module && { module }), ...(moduleResolution && { moduleResolution }) }
  }
  const file = join(dir, 'tsconfig.json')
  let is = false
  if (existsSync(file)) {
    try {
      const { module, moduleResolution } = read(file)
      is = /^node(\d+|next)$/i.test(moduleResolution ?? module ?? '')
    } catch {}
  } else if (dirname(dir) !== dir) is = isNodeNext(dirname(dir))
  strict.set(dir, is)
  return is
}

// Turns an import into a file inside this repo, or null when it comes from a package that is not here.
export function resolver(root, tree) {
  const packages = workspace(root)
  const known = new Map()
  const at = (p) => findFile(p, tree)
  const fromPackage = (id) => {
    const parts = id.split('/')
    const name = id.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0]
    const w = packages.get(name)
    if (!w) return null
    const sub = id.slice(name.length + 1)
    const tries = exported(w.json, sub).flatMap((p) => [p, toSource(p)])
    if (sub) tries.push(sub, 'src/' + sub)
    else {
      const { source, main, module, types } = w.json
      tries.push(...[source, main, module, types].filter(Boolean).flatMap((p) => [p, toSource(p)]))
      tries.push('src/index', 'index')
    }
    for (const p of tries) {
      const r = at(join(w.dir, p))
      if (r && isCode(r)) return r
    }
    return null
  }
  // "#models/user" is whatever the next package.json above says under "imports".
  const above = new Map()
  const owner = (dir) => {
    if (above.has(dir)) return above.get(dir)
    let it = null
    try {
      it = { dir, imports: JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).imports ?? {} }
    } catch {
      if (dirname(dir) !== dir) it = owner(dirname(dir))
    }
    above.set(dir, it)
    return it
  }
  const fromImports = (id, dir) => {
    const it = owner(dir)
    for (const p of it ? targets(it.imports, id) : []) {
      const r = p.startsWith('.') ? (at(join(it.dir, p)) ?? at(join(it.dir, toSource(p)))) : fromPackage(p)
      if (r && isCode(r)) return r
    }
    return null
  }
  const fromPaths = (id, dir) => {
    const c = tsconfig(dir)
    if (!c) return null
    for (const [pattern, targets] of Object.entries(c.paths ?? {})) {
      const [a, b] = pattern.split('*')
      if (b === undefined ? id !== pattern : !(id.startsWith(a) && id.endsWith(b))) continue
      const middle = b === undefined ? '' : id.slice(a.length, id.length - b.length)
      for (const t of targets) {
        const r = at(resolve(c.baseUrl ?? c.from, t.replace('*', middle)))
        if (r && isCode(r)) return r
      }
    }
    if (c.baseUrl && !id.startsWith('@')) {
      const r = at(resolve(c.baseUrl, id))
      if (r && isCode(r)) return r
    }
    return null
  }
  const find = (id, dir) => {
    const clean = id.replace(/\?.*$/, '')
    const key = clean.startsWith('.') ? resolve(dir, clean) : dir + '\0' + clean
    if (known.has(key)) return known.get(key)
    let r
    if (clean.startsWith('.') || clean.startsWith('/')) {
      r = at(resolve(dir, clean))
      if (r && !isCode(r)) r = null
    } else r = (clean.startsWith('#') ? fromImports(clean, dir) : fromPackage(clean)) ?? fromPaths(clean, dir)
    known.set(key, r)
    return r
  }
  // import type { Options } from './channels', and there is only a channels.d.ts: nothing that anybody could run, but
  // the types are in there.
  find.types = (id, dir) => {
    const r = find(id, dir)
    if (r) return r
    const w = packages.get(id)
    const p = id.startsWith('.') ? resolve(dir, id) : w?.json.types ? join(w.dir, w.json.types) : null
    return (
      p &&
      ([p, p.replace(/\.[cm]?jsx?$/, '') + '.d.ts', join(p, 'index.d.ts')].find(
        (x) => /\.d\.[cm]?ts$/.test(x) && tree.isFile(x),
      ) ??
        null)
    )
  }
  return find
}
