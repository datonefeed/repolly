// Makes every file loadable on its own, without npm install: esbuild follows imports inside the repo
// and puts a stand-in (engine/stub.cjs) where a package is missing.
import { build, stop } from 'esbuild'
import { mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, extname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { slash } from './files.mjs'
import { isCommonJs } from './commonjs.mjs'
import { needs } from './needs.mjs'
import { prepare } from './prepare.mjs'
import { DOT, keyOf } from './lift.mjs'

const engine = (name) => realpathSync.native(fileURLToPath(new URL('../engine/' + name, import.meta.url)))
const STUB = engine('stub.cjs')
const PATH = engine('path.mjs')
// Node's own modules that only compute. Everything else (fs, http, child_process...) becomes a stand-in.
const SAFE = new Set([
  'path/posix',
  'path/win32',
  'url',
  'util',
  'buffer',
  'querystring',
  'string_decoder',
  'assert',
  'punycode',
  'crypto',
  'events',
])

// Packages that only compute. If one of them is installed, the functions that use it can be asked as well.
const PURE = new Set(
  'clsx classnames tailwind-merge class-variance-authority cva lodash lodash-es lodash.get lodash.set lodash.merge lodash.isequal ramda remeda es-toolkit radash date-fns dayjs moment luxon ms pretty-ms bytes pretty-bytes filesize humanize-duration slugify @sindresorhus/slugify change-case camelcase kebab-case decamelize title-case pluralize inflection escape-string-regexp escape-html html-escaper he entities strip-ansi ansi-regex string-width semver compare-versions minimatch micromatch picomatch path-to-regexp qs query-string fast-deep-equal dequal deep-equal react-fast-compare deepmerge defu immer zod valibot superstruct yup ajv yaml js-yaml gray-matter ini toml smol-toml json5 big.js bignumber.js decimal.js mathjs tinycolor2 chroma-js color colord color-convert polished validator isemail tslib nanoevents mitt object-hash fast-json-stable-stringify safe-stable-stringify superjson devalue diff fastest-levenshtein leven fuse.js'.split(
    ' ',
  ),
)
const packageOf = (id) =>
  id
    .split('/')
    .slice(0, id.startsWith('@') ? 2 : 1)
    .join('/')
// Every entry names all the parts it is made of, so memory grows much faster than the number of entries.
const AT_ONCE = 2500
const INSTALLED = /[\\/]node_modules[\\/]/

// When a file passes types on as if they were values, esbuild promises variables that it has left out. Then nobody who
// needs that file can load.
function repair(folder) {
  for (const name of readdirSync(folder)) {
    if (!name.startsWith('chunk-')) continue
    const file = join(folder, name)
    const text = readFileSync(file, 'utf8')
    const missing = [...text.slice(text.lastIndexOf('\nexport {')).matchAll(/^ {2}(import_\w+)/gm)]
      .map((m) => m[1])
      .filter((v) => !text.includes(`var ${v} =`))
    if (missing.length) writeFileSync(file, `var ${missing.join(', ')};\n${text}`)
  }
}

// files: [{ file, fns }]. Returns, per file, the name of the bundle that exports its functions as __f0, __f1...
export async function bundle({ root, resolveImport, mods }, files, outdir) {
  rmSync(outdir, { recursive: true, force: true })
  mkdirSync(outdir, { recursive: true })
  const want = new Map(files.map((f) => [resolve(root, f.file), f]))
  const bare = new Set() // files whose methods do not work out as functions of their own
  const plain = new Set() // files that do not survive the safety net
  const broken = new Set() // files esbuild cannot read at all
  const cut = new Set() // single imports that do not work out: importer + target
  // Only what the functions need goes in.
  const stays = needs(
    { mods, resolveImport },
    [...want].map(([path, f]) => [path, f.fns.map(keyOf)]),
  )
  const done = new Map() // path -> its number, and its spots as JSON
  const prepared = (path, src) => {
    const id = done.get(path)?.id ?? done.size
    const { text, spots } = prepare(src, id, stays.get(path), want.has(path))
    if (!done.has(path))
      done.set(path, { id, line: JSON.stringify({ file: slash(relative(root, path)), spots }) })
    return text
  }
  const plugin = {
    name: 'repolly',
    setup(b) {
      b.onResolve({ filter: /.*/ }, async (a) => {
        // Said here, so that esbuild goes by the code in the file and not by "type" in some package.json.
        if (a.kind === 'entry-point') return { path: resolve(a.path) }
        if (a.path === STUB) return { path: STUB }
        const bare = a.path.replace(/^node:/, '')
        if (bare === 'path') return { path: PATH }
        // require('util') in the older kind of files. There is no require() where the code runs, so it is imported there.
        if (SAFE.has(bare) && a.kind === 'require-call') return { path: bare, namespace: 'node' }
        if (SAFE.has(bare)) return { path: 'node:' + bare, external: true }
        if (a.pluginData === 'installed') return undefined
        if (a.path.startsWith('.') && INSTALLED.test(a.importer)) return undefined // esbuild knows its way inside a package
        if (INSTALLED.test(a.importer) || PURE.has(packageOf(a.path))) {
          const found = await b.resolve(a.path, {
            kind: a.kind,
            resolveDir: a.resolveDir,
            importer: a.importer,
            pluginData: 'installed',
          })
          if (!found.errors.length && !broken.has(found.path))
            return { path: found.path, external: found.external }
          if (INSTALLED.test(a.importer)) return { path: STUB }
        }
        const r = resolveImport(a.path, a.resolveDir)
        const usable = r && !broken.has(r) && !cut.has(a.importer + '\0' + r)
        // esbuild is strict about "with { type: 'json' }". We only want the data.
        if (a.with?.type === 'json') return { path: usable ? r : a.path, namespace: 'data' }
        return { path: usable ? r : STUB }
      })
      b.onLoad({ filter: /.*/, namespace: 'node' }, (a) => ({
        contents: `module.exports = __repollyNode('${a.path}')`,
        loader: 'js',
      }))
      b.onLoad({ filter: /.*/, namespace: 'data' }, (a) => {
        let data = {}
        try {
          data = JSON.parse(readFileSync(a.path, 'utf8'))
        } catch {}
        return { contents: `module.exports = ${JSON.stringify(data)}`, loader: 'js' }
      })
      b.onLoad({ filter: /\.[cm]?[jt]sx?$/ }, (a) => {
        if (a.path === STUB || a.path === PATH || INSTALLED.test(a.path)) return undefined
        const isBare = bare.has(a.path)
        const m = isBare ? mods.bare(a.path) : mods.open(a.path)
        if (!m) return { contents: '' }
        let { text } = m.src
        if (!plain.has(a.path)) text = prepared(a.path, m.src)
        const f = want.get(a.path)
        const named = (g) => (isBare && keyOf(g).includes(DOT) ? '__repollyNobody' : keyOf(g))
        if (isBare) text += '\n;const __repollyNobody = undefined\n'
        // Hands out the functions, also the ones that are not exported.
        if (f && isCommonJs(m.src))
          text += `\n;__repollyHand(module, () => ({ ${f.fns.map((g, i) => `__f${i}: ${g.ref ?? named(g)}`).join(', ')} }))\n`
        else if (f) text += '\n;export { ' + f.fns.map((g, i) => `${named(g)} as __f${i}`).join(', ') + ' }\n'
        const e = extname(a.path).slice(1)
        const loader = e.endsWith('x') ? (e.startsWith('t') ? 'tsx' : 'jsx') : e.includes('t') ? 'ts' : 'jsx'
        return { contents: text, loader, resolveDir: dirname(a.path) }
      })
    },
  }
  // sub: the folder inside outdir where this part goes.
  let failed = 0
  const attempt = async (entries, sub) => {
    for (let round = 0; round < 40 && entries.length && failed < 400; round++) {
      const before = bare.size + plain.size + broken.size + cut.size
      try {
        await make(entries, sub)
        repair(join(outdir, sub))
        return entries.map((path, i) => [want.get(path).file, `${sub}e${i}.mjs`])
      } catch (e) {
        learn(e)
        failed++
        if (!e.errors?.length) await stop() // it crashed or ran out of memory: a new one, please
        if (process.env.REPOLLY_DEBUG)
          console.error('bundle', sub, round, 'plain', plain.size, 'broken', broken.size, 'cut', cut.size)
      }
      entries = entries.filter((p) => !broken.has(p))
      if (bare.size + plain.size + broken.size + cut.size > before) continue
      // Something esbuild cannot tell us how to avoid. Close in on the file and leave it out.
      if (entries.length < 2) return []
      const half = Math.ceil(entries.length / 2)
      return [
        ...(await attempt(entries.slice(0, half), sub + 'a/')),
        ...(await attempt(entries.slice(half), sub + 'b/')),
      ]
    }
    return []
  }
  const learn = (e) => {
    for (const { text, location } of e.errors ?? []) {
      if (!location?.file) continue
      const file = resolve(location.file)
      const target = text.match(/^No matching export in "(.+?)" for import/)?.[1]
      if (target) cut.add(file + '\0' + resolve(target))
      else if (file === STUB) continue
      else if (plain.has(file)) broken.add(file)
      else if (bare.has(file) || !mods.open(file)?.lifted?.size) plain.add(file)
      else {
        bare.add(file)
        if (process.env.REPOLLY_DEBUG) console.error('bundle: without its methods', file, text)
      }
    }
  }
  const make = (entries, sub) =>
    build({
      entryPoints: entries.map((path, i) => ({ in: path, out: 'e' + i })),
      outdir: join(outdir, sub),
      bundle: true,
      splitting: true,
      format: 'esm',
      outExtension: { '.js': '.mjs' },
      platform: 'neutral',
      mainFields: ['module', 'main'],
      conditions: ['import', 'module', 'default'],
      target: 'node22',
      logLevel: 'silent',
      logLimit: 0,
      treeShaking: true,
      plugins: [plugin],
      jsx: 'automatic',
      jsxImportSource: 'react',
      tsconfigRaw: '{}',
      define: {
        'import.meta.env': '{}',
        'import.meta.url': '"file:///x.js"',
        'import.meta.filename': '"/x.js"',
        'import.meta.dirname': '"/"',
        __filename: '"/x.js"',
        __dirname: '"/"',
        'process.env.NODE_ENV': '"production"',
      },
      legalComments: 'none',
      charset: 'utf8',
    })
  const out = new Map()
  const all = [...want.keys()]
  for (let i = 0; i < all.length; i += AT_ONCE)
    for (const [file, name] of await attempt(all.slice(i, i + AT_ONCE), i ? `p${i / AT_ONCE}/` : ''))
      out.set(file, name)
  await stop() // gives back its memory
  // Where the marks are, for lib/cross.mjs to find out what never ran.
  writeFileSync(
    join(outdir, 'spots.json'),
    `{"files":[${[...done.values()].map((d) => d.line).join(',\n')}],"plain":${JSON.stringify([...plain].map((p) => slash(relative(root, p))))}}`,
  )
  return out
}
