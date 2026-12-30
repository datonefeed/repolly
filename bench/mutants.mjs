// Changes one small thing in a function and looks whether repolly notices. A < becomes a <=, a 5 becomes a 6, a guard
// is gone. What nobody notices is either no change at all, or a question that is missing.
//   npm run bench:mutants -- cline               up to three changes in up to 1,000 functions of a project
//   npm run bench:mutants -- cline --all --show   in every function, and print what went unnoticed
//   npm run bench:mutants -- cline --only=await   only this kind of change
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import ts from 'typescript'
import { crossExaminer } from '../lib/cross.mjs'
import { disk } from '../lib/files.mjs'
import { load } from '../lib/index.mjs'
import { scanner } from '../lib/scan.mjs'
import { collect, question } from '../lib/survey.mjs'
import { chosen, fetchRepo, HERE } from './repos.mjs'

const args = process.argv.slice(2)
const show = args.includes('--show')
const most = args.includes('--all') ? Infinity : 1000
const only = args.find((x) => x.startsWith('--only='))?.slice(7)
const EACH = 3
const RESULTS = join(HERE, 'mutants.json')

const SIGNS = {
  '<': '<=',
  '<=': '<',
  '>': '>=',
  '>=': '>',
  '===': '!==',
  '!==': '===',
  '==': '!=',
  '!=': '==',
  '&&': '||',
  '||': '&&',
  '??': '||',
  '+': '-',
  '-': '+',
  '*': '/',
  '/': '*',
  '%': '*',
}
const METHODS = {
  toLowerCase: 'toUpperCase',
  toUpperCase: 'toLowerCase',
  toLocaleLowerCase: 'toLowerCase',
  startsWith: 'includes',
  endsWith: 'includes',
  some: 'every',
  every: 'some',
  indexOf: 'lastIndexOf',
  lastIndexOf: 'indexOf',
  min: 'max',
  max: 'min',
  floor: 'round',
  round: 'floor',
  ceil: 'round',
  trunc: 'floor',
  trim: 'trimEnd',
  trimEnd: 'trim',
  trimStart: 'trim',
  slice: 'substring',
  substring: 'slice',
  replace: 'replaceAll',
  replaceAll: 'replace',
  padStart: 'padEnd',
  isInteger: 'isFinite',
  isFinite: 'isInteger',
  isSafeInteger: 'isInteger',
  find: 'findLast',
  findLast: 'find',
  push: 'unshift',
  getHours: 'getUTCHours',
  getDate: 'getUTCDate',
  getMonth: 'getUTCMonth',
  getFullYear: 'getUTCFullYear',
}
const KIND = (sign) =>
  /^[<>]/.test(sign) ? 'one off' : /=/.test(sign) ? 'equal or not' : /[&|?]/.test(sign) ? 'and, or' : 'sums'

// Changes that change nothing: x ?? null and x || null, "abc".slice(1) and "abc".substring(1), i <= list.length at the
// end of a loop, and replaceAll with a pattern that already means all of them.
const nothing = (x, src) => {
  if (ts.isBinaryExpression(x)) {
    const sign = x.operatorToken.getText(src)
    if (sign === '??') return /^(null|undefined|false|0|''|"")$/.test(x.right.getText(src))
    return /^<=?$/.test(sign) && ts.isForStatement(x.parent) && /\.length$/.test(x.right.getText(src))
  }
  const [first, second] = ts.isCallExpression(x.parent) && x.parent.expression === x ? x.parent.arguments : []
  if (/^replace(All)?$/.test(x.name.text)) return !first || !ts.isStringLiteralLike(first)
  if (/^(slice|substring)$/.test(x.name.text))
    return Boolean(first) && ts.isNumericLiteral(first) && (!second || ts.isNumericLiteral(second))
  return false
}
// Every small change that could be made inside a node: { kind, start, end, text }.
function changes(root, src) {
  const out = []
  const add = (kind, x, text) => out.push({ kind, start: x.getStart(src), end: x.end, text })
  const walk = (x) => {
    if (ts.isTypeNode(x)) return
    if (ts.isBinaryExpression(x)) {
      const sign = x.operatorToken.getText(src)
      // 'a' - 'b' is always wrong, and nobody would learn anything from that.
      const texts = sign === '+' && [x.left, x.right].some((y) => /^['"`]/.test(y.getText(src)))
      if (SIGNS[sign] && !texts && !nothing(x, src)) add(KIND(sign), x.operatorToken, SIGNS[sign])
    } else if (ts.isPrefixUnaryExpression(x) && x.operator === ts.SyntaxKind.ExclamationToken)
      add('not', x, x.operand.getText(src))
    else if (ts.isNumericLiteral(x)) add('number', x, String(Number(x.text) + 1))
    else if (ts.isStringLiteral(x) && x.text && x.parent.name !== x)
      add('text', x, JSON.stringify(x.text + 'x'))
    else if (ts.isPropertyAccessExpression(x)) {
      const name = x.name.text
      if (x.questionDotToken)
        out.push({ kind: '?.', start: x.questionDotToken.pos, end: x.questionDotToken.end, text: '.' })
      if (Object.hasOwn(METHODS, name) && !nothing(x, src)) add('method', x.name, METHODS[name])
      if (!COMMON.has(name)) add('another part', x.name, name + 'X')
      if (
        /^(trim|toLowerCase|toUpperCase)$/.test(name) &&
        ts.isCallExpression(x.parent) &&
        x.parent.expression === x
      )
        add('step left out', x.parent, x.expression.getText(src))
    } else if (ts.isRegularExpressionLiteral(x)) {
      const [, body, flags] = /^\/(.*)\/(\w*)$/s.exec(x.text)
      if (flags) add('pattern', x, `/${body}/${flags.slice(1)}`)
      if (body.startsWith('^') && !body.includes('|')) add('pattern', x, `/${body.slice(1)}/${flags}`)
      if (/[^\\]\$$/.test(body) && !body.includes('|')) add('pattern', x, `/${body.slice(0, -1)}/${flags}`)
      const plus = /(?<=[\])\w])\+(?![?+])/.exec(
        body.replace(/\[[^\]]*\]/g, (s) => '[' + ' '.repeat(s.length - 2) + ']'),
      )
      if (plus) add('pattern', x, `/${body.slice(0, plus.index)}*${body.slice(plus.index + 1)}/${flags}`)
    } else if (
      ts.isIfStatement(x) &&
      !x.elseStatement &&
      ts.isBlock(x.parent) &&
      /\b(return|continue|throw)\b/.test(x.thenStatement.getText(src))
    )
      add('guard left out', x, '')
    else if (ts.isAwaitExpression(x)) add('await left out', x, x.expression.getText(src))
    // [...list] and { ...box }: a copy of its own, or the very thing.
    else if (
      (ts.isArrayLiteralExpression(x) && x.elements.length === 1 && ts.isSpreadElement(x.elements[0])) ||
      (ts.isObjectLiteralExpression(x) && x.properties.length === 1 && ts.isSpreadAssignment(x.properties[0]))
    )
      add('copy left out', x, (x.elements ?? x.properties)[0].expression.getText(src))
    else if (x.kind === ts.SyntaxKind.TrueKeyword) add('yes or no', x, 'false')
    else if (x.kind === ts.SyntaxKind.FalseKeyword) add('yes or no', x, 'true')
    else if (x.kind === ts.SyntaxKind.NullKeyword && !ts.isBinaryExpression(x.parent))
      add('nothing', x, 'undefined')
    else if (ts.isIdentifier(x) && x.text === 'undefined' && !ts.isBinaryExpression(x.parent))
      add('nothing', x, 'null')
    ts.forEachChild(x, walk)
  }
  walk(root)
  return only ? out.filter((c) => c.kind.startsWith(only)) : out
}
// What every list, text or date has is somebody else's. The rest are parts that this project gave a name.
const COMMON = new Set([
  ...['length', 'size', 'prototype', 'constructor'],
  ...[
    Array,
    String,
    Number,
    Boolean,
    Date,
    RegExp,
    Map,
    Set,
    WeakMap,
    Promise,
    Function,
    Object,
    Symbol,
    BigInt,
  ]
    .flatMap((c) => [c.prototype, c])
    .concat(Math, JSON, Reflect, Uint8Array.prototype, URL.prototype, URLSearchParams.prototype, console)
    .flatMap((x) =>
      Object.getOwnPropertyNames(x).filter(
        (k) => typeof Object.getOwnPropertyDescriptor(x, k).value === 'function',
      ),
    ),
])
const dice = (text) => createHash('md5').update(text).digest().readUInt32LE(0)

// The same file with changed functions at its end.
function spoiled(file, text, fns) {
  const src = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const made = []
  let extra = ''
  const names = new Map(fns.map((f) => [f.name, f]))
  const consider = (name, node, print) => {
    const f = names.get(name)
    if (!f) return
    names.delete(name)
    const all = changes(node, src).sort(
      (a, b) => dice(f.file + name + a.start + a.text) - dice(f.file + name + b.start + b.text),
    )
    // One of each kind first, so that the many texts and numbers do not take all the room.
    const seen = new Set()
    const first = all.filter((c) => !seen.has(c.kind) && seen.add(c.kind))
    for (const [k, c] of [...new Set([...first, ...all])].slice(0, EACH).entries()) {
      const to = `${name}Changed${k}`
      extra +=
        '\n' + print(to, (from, end) => text.slice(from, c.start) + c.text + text.slice(c.end, end)) + '\n'
      const line = src.getLineAndCharacterOfPosition(c.start).line + 1
      const around =
        text.slice(Math.max(0, c.start - 50), c.start) +
        '⟦' +
        text.slice(c.start, c.end) +
        ' → ' +
        c.text +
        '⟧' +
        text.slice(c.end, c.end + 50)
      made.push({ file: f.file, name, to, kind: c.kind, line, around: around.replace(/\s+/g, ' ') })
    }
  }
  for (const n of src.statements) {
    if (ts.isFunctionDeclaration(n) && n.name && n.body && !n.asteriskToken)
      consider(n.name.text, n, (to, cut) => `function ${to}${cut(n.name.end, n.end)}`)
    else if (ts.isVariableStatement(n))
      for (const d of n.declarationList.declarations)
        if (ts.isIdentifier(d.name) && d.initializer)
          consider(d.name.text, d, (to, cut) => `const ${to}${cut(d.name.end, d.end)}`)
  }
  return { text: text + extra, made }
}

const results = existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, 'utf8')) : {}
const total = {}
for (const r of chosen(args)) {
  const ix = load(fetchRepo(r))
  if (!ix) {
    console.log(`${r.id} has not been measured with this version yet: npm run bench -- ${r.id}`)
    process.exit(1)
  }
  const picked = ix.fns
    .map((f) => [dice(f.file + f.name), f])
    .sort((a, b) => a[0] - b[0])
    .slice(0, most)
    .map(([, f]) => f)
  const real = disk()
  const texts = new Map()
  const made = []
  for (const [file, fns] of Map.groupBy(picked, (f) => f.file)) {
    const x = spoiled(file, real.read(join(ix.root, file)), fns)
    texts.set(join(ix.root, file), x.text)
    made.push(...x.made)
  }
  const s = scanner(ix.root, { ...real, read: (p) => texts.get(p) ?? real.read(p) })
  const want = new Set(made.flatMap((m) => [m.file + '#' + m.name, m.file + '#' + m.to]))
  const x = await collect(s, ix.dir, {
    only: [...new Set(made.map((m) => m.file))],
    slot: `mutants-${process.pid}`,
    keep: (file, f) => want.has(file + '#' + f.name),
  })
  await question(x.fns, ix.dir, { lonely: () => true })
  const at = new Map(x.fns.filter((f) => !f.skip).map((f) => [f.file + '#' + f.name, f]))
  const pairs = made.flatMap((m) => {
    const [a, b] = [at.get(m.file + '#' + m.name), at.get(m.file + '#' + m.to)]
    const form = a && b && a.forms.find((p) => b.forms.some((q) => p.sig === q.sig))
    return form ? [{ m, n: form.n, fns: [a, b] }] : []
  })
  const said = await crossExaminer(s, ix.dir).versus(pairs)
  const count = {}
  const missed = []
  for (const [i, a] of said.entries()) {
    if (!a) continue
    const { m } = pairs[i]
    const row = (count[m.kind] ??= { noticed: 0, unsure: 0, missed: 0 })
    row[a.same ? (a.doubt ? 'unsure' : 'missed') : 'noticed']++
    if (a.same && !a.doubt) missed.push(m)
  }
  results[r.id] = count
  for (const [kind, row] of Object.entries(count))
    for (const k in row) (total[kind] ??= { noticed: 0, unsure: 0, missed: 0 })[k] += row[k]
  const all = Object.values(count).reduce((a, b) => ({
    noticed: a.noticed + b.noticed,
    unsure: a.unsure + b.unsure,
    missed: a.missed + b.missed,
  }))
  console.log(
    `${r.id.padEnd(15)} ${pairs.length} changes: ${all.noticed} noticed, ${all.unsure} not sure, ${all.missed} missed`,
  )
  if (show)
    for (const m of missed.sort((a, b) => (a.kind < b.kind ? -1 : 1)))
      console.log(`  ${m.kind.padEnd(15)} ${m.name} ${m.file}:${m.line}\n      ${m.around}`)
}
if (!only) writeFileSync(RESULTS, JSON.stringify(results, null, 2) + '\n')
console.log()
for (const [kind, { noticed, unsure, missed }] of Object.entries(total).sort(
  (a, b) => b[1].missed - a[1].missed,
))
  console.log(
    `${kind.padEnd(16)} noticed ${String(noticed).padStart(5)}  not sure ${String(unsure).padStart(4)}  missed ${String(missed).padStart(4)}   ${((100 * missed) / (noticed + unsure + missed)).toFixed(1)}%`,
  )
process.exit(0)
