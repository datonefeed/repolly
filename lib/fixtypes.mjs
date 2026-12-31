// Would TypeScript complain about something that was fine before? It gets the files as they are and as they would be, and
// only what is new counts. This runs in a process of its own, because large projects need a lot of memory. Nothing of the
// repo runs here: TypeScript only reads.
import { isBuiltin } from 'node:module'
import { spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { totalmem } from 'node:os'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import ts from 'typescript'
import { disk, resolver, slash } from './files.mjs'

// TypeScript writes C:/shop/text.ts on Windows as well, and everybody else C:\\shop\\text.ts: normalize() on the way out of it,
// and slash() on the way in.
const PATIENCE = 15 * 60_000
const LOOSE = {
  strict: true,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ESNext,
  jsx: ts.JsxEmit.Preserve,
  esModuleInterop: true,
}
const ALWAYS = {
  noEmit: true,
  skipLibCheck: true,
  allowImportingTsExtensions: true,
  composite: false,
  incremental: false,
  declaration: false,
  declarationMap: false,
  sourceMap: false,
  emitDeclarationOnly: false,
  isolatedDeclarations: false,
  tsBuildInfoFile: undefined,
  outDir: undefined,
  rootDir: undefined,
}

// The tsconfig.json that is about this file: the closest one above it, or one that it passes the file on to.
function configs(root) {
  const read = new Map()
  const host = { ...ts.sys, onUnRecoverableConfigFileDiagnostic() {} }
  const open = (file) => {
    if (!read.has(file)) {
      let c = null
      try {
        c = ts.getParsedCommandLineOfConfigFile(file, {}, host)
      } catch {}
      read.set(
        file,
        c && {
          file,
          options: c.options,
          files: new Set(c.fileNames.map(normalize)),
          refs: c.projectReferences ?? [],
          whole: !c.errors.some((e) => e.code !== 18003),
        },
      )
    }
    return read.get(file)
  }
  const among = (c, path, seen = new Set()) => {
    if (!c || seen.has(c.file)) return null
    seen.add(c.file)
    if (c.files.has(path)) return c
    for (const r of c.refs) {
      const p = resolve(r.path)
      const found = among(
        open(existsSync(p) && statSync(p).isDirectory() ? join(p, 'tsconfig.json') : p),
        path,
        seen,
      )
      if (found) return found
    }
    return null
  }
  const find = (path) => {
    let first = null
    for (let dir = dirname(path); ; dir = dirname(dir)) {
      const file = join(dir, 'tsconfig.json')
      if (existsSync(file)) {
        const c = open(file)
        const found = among(c, path)
        if (found) return found
        first ??= c
      }
      if (dir === root || dirname(dir) === dir) return first
    }
  }
  // Is this file in the project, or in one that it refers to?
  find.knows = (c, path) =>
    c.files.has(path) ||
    c.refs.some((r) => {
      const p = resolve(r.path)
      return open(existsSync(p) && statSync(p).isDirectory() ? join(p, 'tsconfig.json') : p)?.files.has(path)
    })
  return find
}

// files: absolute paths to look at. texts: path -> what will be in there. homes: files that functions move to, and what they
// bring along is not new. Gives [{ file, line, code, text }], the new ones.
export async function newTypeErrors(root, files, texts, { homes = [], note = () => {} } = {}) {
  const find = configs(root)
  const groups = Map.groupBy(
    files.filter((f) => /\.[cm]?[jt]sx?$/.test(f)),
    (f) => find(f)?.file ?? '',
  )
  const out = { errors: [], asked: 0, failed: 0 }
  for (const [config, list] of groups) {
    const r = await inChild({ root, config, files: list, homes, texts: Object.fromEntries(texts) })
    note()
    if (!r) out.failed += list.length
    else {
      out.asked += list.length
      out.errors.push(...r)
    }
  }
  return out
}
function inChild(job) {
  const heap = Math.min(12_000, Math.max(2000, Math.floor((totalmem() / 1048576) * 0.7)))
  const me = fileURLToPath(import.meta.url)
  return new Promise((done) => {
    const child = spawn(process.execPath, [`--max-old-space-size=${heap}`, me], {
      stdio: ['pipe', 'pipe', 'ignore'],
    })
    let said = ''
    const timer = setTimeout(() => child.kill('SIGKILL'), PATIENCE)
    child.stdout.on('data', (d) => (said += d))
    child.on('error', () => done(null))
    child.on('close', () => {
      clearTimeout(timer)
      try {
        done(JSON.parse(said))
      } catch {
        done(null)
      }
    })
    child.stdin.on('error', () => {})
    child.stdin.end(JSON.stringify(job))
  })
}

function look({ root, config, files, homes, texts }) {
  const find = configs(root)
  const c = config ? find(files[0]) : null
  // What it extends may be in a package that is not installed. Then nobody knows how strict it is, so it is.
  const wanted = c?.options ?? { allowJs: true }
  const options = { ...(c?.whole ? {} : LOOSE), ...wanted, ...ALWAYS }
  // Whoever hands out types wants some of them written down, and that is only checked when they are made.
  const handsOut = Boolean(wanted.isolatedDeclarations || wanted.declaration || wanted.composite)
  if (handsOut)
    Object.assign(options, { declaration: true, isolatedDeclarations: wanted.isolatedDeclarations })
  // Modern projects leave the search for packages to a bundler, and only that one finds everything.
  if (options.moduleResolution === undefined && options.module === undefined)
    Object.assign(options, { module: LOOSE.module, moduleResolution: LOOSE.moduleResolution })
  const ambient = [...(c?.files ?? [])].filter((f) => /\.d\.[cm]?ts$/.test(f))
  const parsed = new Map()
  const own = resolver(root, disk())
  const names = new Map()
  const packageOf = (dir) => {
    if (!names.has(dir)) {
      let name
      try {
        name = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).name
      } catch {}
      names.set(dir, name ?? (dir === root || dirname(dir) === dir ? null : packageOf(dirname(dir))))
    }
    return names.get(dir)
  }
  const program = (now, old) => {
    const host = ts.createCompilerHost(options, true)
    const { getSourceFile, readFile, fileExists } = host
    // A file that is not there yet.
    const textOf = (f) => (now ? texts[normalize(f)] : undefined)
    host.fileExists = (f) => textOf(f) !== undefined || fileExists.call(host, f)
    host.readFile = (f) => textOf(f) ?? readFile.call(host, f)
    host.getSourceFile = (f, ...rest) => {
      const key = (textOf(f) !== undefined ? '+' : '') + f
      if (!parsed.has(key))
        parsed.set(key, host.fileExists(f) ? getSourceFile.call(host, f, ...rest) : undefined)
      return parsed.get(key)
    }
    const cache = ts.createModuleResolutionCache(root, (f) => f, options)
    host.resolveModuleNameLiterals = (names, from, redirected, opts, src) =>
      names.map((n) => {
        const found = ts.resolveModuleName(
          n.text,
          from,
          opts,
          host,
          cache,
          redirected,
          ts.getModeForUsageLocation(src, n, opts),
        )
        if (found.resolvedModule) return found
        // A package of this very repo, and nobody has run the installer. Whatever else it cannot find is wrong.
        const name = n.text
          .split('/')
          .slice(0, n.text.startsWith('@') ? 2 : 1)
          .join('/')
        const there = n.text.startsWith('.') ? null : own(n.text, normalize(dirname(from)))
        const path = there && packageOf(dirname(there)) === name ? there : null
        return path
          ? {
              resolvedModule: {
                resolvedFileName: slash(path),
                extension: /(\.d)?\.[cm]?[jt]sx?$|\.json$/.exec(path)[0],
                isExternalLibraryImport: false,
              },
            }
          : found
      })
    return ts.createProgram({ rootNames: [...files, ...ambient], options, host, oldProgram: old })
  }
  const count = (p) => {
    const n = new Map()
    for (const f of files) {
      const src = p.getSourceFile(f)
      if (!src) continue
      const more = handsOut && /\.[cm]?tsx?$/.test(f) ? p.getDeclarationDiagnostics(src) : []
      for (const d of [...p.getSyntacticDiagnostics(src), ...p.getSemanticDiagnostics(src), ...more]) {
        const text = ts.flattenDiagnosticMessageText(d.messageText, '\n')
        const key = [f, d.code, text].join('\0')
        const line = src.getLineAndCharacterOfPosition(d.start ?? 0).line + 1
        if (!n.has(key)) n.set(key, { file: f, code: d.code, text, lines: [] })
        n.get(key).lines.push(line)
      }
    }
    return n
  }
  const first = program(false)
  const before = count(first)
  const second = program(true, first)
  const after = count(second)
  const out = []
  const moved = new Set(homes)
  const known = new Set([...before.values()].map((x) => x.code + x.text))
  for (const [key, x] of after) {
    if (moved.has(x.file) && known.has(x.code + x.text)) continue
    const had = before.get(key)?.lines.length ?? 0
    if (x.lines.length > had)
      out.push({ file: x.file, line: x.lines.at(-1), code: x.code, text: x.text.slice(0, 500) })
  }
  // A file that comes into this project for the first time. With "composite" it may not, and it may need what is not there,
  // like the DOM.
  const old = new Set(first.getSourceFiles().map((s) => normalize(s.fileName)))
  // One that is not there yet will be in the project when all the others in its folder are.
  const isIn = (p) =>
    existsSync(p)
      ? find.knows(c, p)
      : readdirSync(dirname(p))
          .filter((f) => extname(f) === extname(p) && !/\.(d|test|spec)\./.test(f))
          .every((f) => find.knows(c, join(dirname(p), f)))
  // Nobody has run the installer: then node:path, process and the packages are missing everywhere, and that is no news.
  const upwards = (from, test) => {
    for (let dir = dirname(from); ; dir = dirname(dir)) {
      if (test(dir)) return true
      if (dir === root || dirname(dir) === dir) return false
    }
  }
  const asksFor = (dir, name) => {
    try {
      const p = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'))
      return [p.dependencies, p.devDependencies, p.peerDependencies].some((all) => all && name in all)
    } catch {
      return false
    }
  }
  const isNews = (path) => (d) => {
    const isThere = (name) => upwards(path, (dir) => existsSync(join(dir, 'node_modules', name)))
    if (d.code === 2580 || d.code === 2591) return isThere('@types/node')
    if (d.code !== 2307 && d.code !== 7016) return true
    const spec = /['"]([^'"]+)['"]/.exec(ts.flattenDiagnosticMessageText(d.messageText, '\n'))?.[1] ?? '.'
    if (isBuiltin(spec)) return isThere('@types/node')
    const name = spec.split('/', spec.startsWith('@') ? 2 : 1).join('/')
    return isThere(name) || !upwards(path, (dir) => asksFor(dir, name))
  }
  for (const s of c?.whole && c.files.size ? second.getSourceFiles() : []) {
    const p = normalize(s.fileName)
    if (s.isDeclarationFile || old.has(p) || slash(p).includes('/node_modules/') || isIn(p)) continue
    const [d] = wanted.composite
      ? [{ code: 6307, messageText: `${p} is not in ${config}` }]
      : second.getSemanticDiagnostics(s).filter(isNews(p))
    if (!d) continue
    const text = ts.flattenDiagnosticMessageText(d.messageText, '\n')
    for (const f of files) if (texts[f] !== undefined) out.push({ file: f, line: 1, code: d.code, text })
  }
  return out
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const job = JSON.parse(readFileSync(0, 'utf8'))
  process.stdout.write(JSON.stringify(look(job)))
}
