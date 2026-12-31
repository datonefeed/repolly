// Takes the copies out and proves that nobody gives another answer because of it. First everything happens in memory: the
// files as they would be are checked by TypeScript, and everybody who has used one of the copies is asked again, with the
// copy and without it. What does not work out keeps its copy, and then all of it is looked at once more. Only what has
// come through is written.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { askBoth } from './diff.mjs'
import { slash, sourceFiles } from './files.mjs'
import { atlas, plan } from './fixplan.mjs'
import { No, rewrite } from './fixtext.mjs'
import { newTypeErrors } from './fixtypes.mjs'
import { git } from './git.mjs'
import { filesReached, usersOf } from './graph.mjs'
import { keyOf } from './lift.mjs'
import { onlyRounding } from './print.mjs'
import { scanner } from './scan.mjs'

const ROUNDS = 20
const REACH = 3000 // files
const FAR = 300 // functions that only use somebody who uses a copy
// The copies have been compared with 1,500 random questions each. For whoever uses them it is about whether everything is
// still in its place, and that shows soon.
const NEAR_EXAM = 300
const FAR_EXAM = 60
const SEED = 7 // other questions than the first time

const pairOf = (m) => `${m.drop.file}#${m.drop.name}|${m.keep.file}#${m.keep.name}`

// Something is not as it was when we have looked at it, or cannot be written.
export class Changed extends Error {}

// Files with changes that nobody has committed yet. If something went wrong in there, nobody could tell ours from theirs.
function unsaved(root) {
  const out = new Set()
  const all = git(root, 'status', '--porcelain', '-z', '--no-renames', '--untracked-files=all', '.') ?? ''
  const top = git(root, 'rev-parse', '--show-prefix') ?? ''
  for (const line of all.split('\0')) if (line) out.add(line.slice(3 + top.length))
  return out
}

// ix: the index, without what people left alone on purpose. wants(f): which copies may go. asked: somebody has named them,
// so even the smallest ones go. dry: nothing is written.
export async function fix(
  root,
  ix,
  {
    wants = () => true,
    asked = false,
    force = false,
    dry = false,
    types = true,
    step = () => {},
    log = () => {},
  } = {},
) {
  const path = (file) => join(root, file)
  const rel = (p) => slash(relative(root, p))
  step('plan')
  const now = scanner(root)
  // Somebody has left out a folder. What is in there is not merged, but it may use what is.
  const files = [...new Set([...sourceFiles(root, ix.folders), ...sourceFiles(root)])]
  const map = atlas(root, now, files)
  const dirty = force ? new Set() : unsaved(root)
  const banned = new Map()
  const ban = (m, why) => {
    if (banned.has(pairOf(m))) return false
    banned.set(pairOf(m), why)
    log(`keeps ${m.drop.name} ${m.drop.file}:${m.drop.line}, not ${m.keep.name} ${m.keep.file}: ${why}`)
    return true
  }
  const seen = new Map() // the files as they were when we have read them
  const textOf = (p) => seen.get(p) ?? seen.set(p, readFileSync(p, 'utf8')).get(p)
  const said = new Map() // what came out for whom, with which merges in place
  const fine = new Map() // file -> its text, when TypeScript had nothing against it
  const proof = { users: 0, asked: 0, silent: 0, typed: 0, untyped: 0, rounds: 0 }

  let work = prepare()
  for (let round = 0; work.merges.length && round < ROUNDS; round++) {
    proof.rounds++
    const before = banned.size
    await prove(work, round)
    if (banned.size === before) break
    work = prepare()
  }
  const { merges, moves, left, texts } = work
  if (!dry && merges.length) save(texts)
  return { merges, moves, left, texts, lines: work.lines, helpers: work.helpers, proof }

  // A plan that can be written down: whatever fixtext.mjs has something against is left out, and then we plan again.
  function prepare() {
    for (;;) {
      map.reset()
      const p = plan(ix, now, map, { wants, asked, dirty, banned })
      const jobs = new Map()
      const job = (file) => jobs.get(file) ?? jobs.set(file, { drop: [], hand: [], add: [] }).get(file)
      for (const m of p.merges) {
        const more = m.keep.params.length > m.drop.params.length
        job(m.drop.file).drop.push({
          m,
          name: m.drop.name,
          ...(m.same ? { same: m.same } : { spec: m.spec, kept: m.kept }),
          ...(more && { max: m.drop.params.length }),
        })
        // A file without a single text in it does not say which quotes people use here. The other one may.
        const it = job(m.drop.file)
        if (!m.same && !m.keep.isNew)
          it.like ??= { file: m.keep.file, text: now.tree.read(path(m.keep.file)) }
        const { hand } = job(m.keep.file)
        if (m.hand && !hand.includes(m.keep.name)) hand.push(m.keep.name)
      }
      for (const m of p.moves) {
        const it = job(m.file)
        it.add.push(m)
        if (m.isNew)
          Object.assign(it, {
            isNew: true,
            like: { file: m.from.file, text: now.tree.read(path(m.from.file)) },
          })
      }
      const texts = new Map()
      let lines = 0
      let helpers = 0
      let again = false
      for (const [file, { drop, hand, add, like, isNew }] of jobs) {
        if (!drop.length && !hand.length && !add.length) continue
        const text = isNew ? '' : textOf(path(file))
        try {
          const r = rewrite(file, text, { drop, hand, add, like })
          texts.set(path(file), r.text)
          lines += r.lines
          helpers += r.gone.length
        } catch (e) {
          again = true
          const why = (e) => {
            if (!(e instanceof No)) log(`cannot rewrite ${file}: ${e.stack}`)
            return e instanceof No ? e.message : 'unreadable'
          }
          // Which of them was it? Each of them by itself, and when that is fine, all of them.
          let found = false
          for (const x of drop)
            try {
              rewrite(file, text, { drop: [x], hand, add, like })
            } catch (e) {
              found = ban(x.m, why(e)) || found
            }
          if (!found) for (const x of drop) ban(x.m, why(e))
          if (!drop.length || !found) for (const m of p.merges) if (m.keep.file === file) ban(m, why(e))
        }
      }
      if (!again) return { ...p, texts, lines, helpers }
    }
  }

  async function prove({ merges, moves, texts }, round) {
    const { read, isFile } = now.tree
    const after = scanner(
      root,
      {
        read: (p) => texts.get(p) ?? read(p),
        isFile: (p) => texts.has(p) || isFile(p),
        differs: (p) => texts.has(p),
      },
      now.mods,
    )
    // Who has to do with somebody else from now on, right here or in a file that imports it from here.
    const handed = merges.filter((m) => m.drop.exp).map((m) => path(m.drop.file))
    const all = new Set([
      ...merges.flatMap((m) => [path(m.drop.file), path(m.keep.file)]),
      ...filesReached(root, files, after, [...new Set(handed)]).slice(0, REACH),
    ])
    const [was, is] = [usersOf(now, all), usersOf(after, all)]
    const uses = turned(is)
    const affected = reach(merges, was, is, path)
    const mergesBelow = (id) => {
      const down = below([id], uses)
      return merges.filter((m) =>
        down.has(`${path((m.same ? m.keep : m.drop).file)}#${m.same ?? m.drop.name}`),
      )
    }

    if (types) {
      step('types', round)
      const touched = [...texts.keys()].filter((p) => fine.get(p) !== texts.get(p))
      const importers = new Set([...affected.keys()].map(fileOf).filter((p) => !texts.has(p)))
      const close = round ? [...importers].filter((p) => touched.some((t) => map.uses(p, t))) : [...importers]
      const homes = moves.map((m) => path(m.file))
      const r = await newTypeErrors(root, [...touched, ...close], texts, { homes })
      if (!round) Object.assign(proof, { typed: r.asked, untyped: r.failed })
      const wrong = new Set(r.errors.map((e) => e.file))
      for (const p of touched) if (!wrong.has(p)) fine.set(p, texts.get(p))
      const before = banned.size
      for (const e of r.errors) {
        log(`TypeScript: ${rel(e.file)}:${e.line} ${e.text.split('\n')[0]}`)
        for (const m of guilty(e)) ban(m, 'types')
      }
      if (banned.size > before) return
    }

    step('ask', round)
    // Each copy against the one that takes its place, and everybody who uses one of them, before and after.
    const pairs = merges.map((m) => ({
      file: m.keep.file,
      name: keyOf(m.keep),
      was: { file: m.drop.file, name: keyOf(m.drop) },
      hand: true,
      every: true,
      m,
      key: pairOf(m),
      because: [m],
    }))
    const homes = [...new Set([...affected.keys()].map((id) => rel(fileOf(id))))].filter((f) =>
      files.includes(f),
    )
    const askable = new Set(
      after.scan(homes).found.flatMap(({ file, fns }) => fns.map((g) => path(file) + '#' + keyOf(g))),
    )
    const people = [...affected].filter(([id]) => askable.has(id))
    const near = people.filter(([, far]) => far === 1)
    for (const [id, far] of [...near, ...people.filter(([, far]) => far > 1).slice(0, FAR)]) {
      const it = { file: rel(fileOf(id)), name: id.slice(id.lastIndexOf('#') + 1) }
      const because = mergesBelow(id)
      pairs.push({
        ...it,
        was: it,
        hand: far === 1,
        because,
        key: id + '|' + because.map(pairOf).sort().join(),
      })
    }
    const open = pairs.filter((p) => !said.has(p.key))
    log(`${merges.length} merges, ${near.length} functions use them, ${open.length} pairs to ask`)
    const options = { step, near: NEAR_EXAM, far: FAR_EXAM, seed: SEED }
    for (const p of open.length ? await askBoth(root, after, now, open, options) : []) said.set(p.key, p)
    const heard = pairs.map((p) => said.get(p.key))
    for (const [i, p] of heard.entries()) {
      if (!p.lost && (p.same !== false || p.show?.every(onlyRounding))) continue
      log(
        `${p.lost ? 'cannot be asked any more' : 'another answer'}: ${p.name} ${p.file} ${JSON.stringify(p.show?.[0] ?? '').slice(0, 300)}`,
      )
      const { because } = pairs[i]
      for (const m of because.length ? because : merges.filter((m) => m.drop.file === p.file))
        ban(m, p.lost ? 'load' : 'answers')
    }
    proof.users = heard.filter((p) => !p.m && !p.why).length
    proof.silent =
      [...affected.values()].filter((far) => far === 1).length -
      heard.filter((p) => !p.m && p.hand && !p.why).length
    proof.asked = heard.reduce((n, p) => n + (p.asked ?? p.of ?? 0), 0)

    // TypeScript names a line. Whose fault is it? The copy that is mentioned there, or one that is used by what stands
    // there, or else any of this file, or of a file that this one imports.
    function guilty({ file, line }) {
      const here = merges.filter((m) => path(m.drop.file) === file || (m.move && path(m.keep.file) === file))
      const row = (texts.get(file) ?? read(file)).split('\n')[line - 1] ?? ''
      const words = new Set(row.match(/[\w$]+/g))
      const named = here.filter(
        (m) => words.has(m.drop.name) || words.has(m.same) || (m.move && words.has(m.keep.name)),
      )
      if (named.length) return named
      const m = after.mods.look(file)
      const at = (pos) => m.src.getLineAndCharacterOfPosition(pos).line + 1
      const names = [...(m?.decl ?? [])].filter(([, nodes]) =>
        nodes.some((x) => at(x.getStart(m.src)) <= line && at(x.end) >= line),
      )
      const used = names.flatMap(([name]) => mergesBelow(file + '#' + name))
      if (used.length) return used
      if (here.length) return here
      const along = map.along(file).files
      const far = merges.filter((m) => along.has(path(m.drop.file)))
      return far.length ? far : merges
    }
  }

  // All or nothing: when a file cannot be written, every one of them goes back to what it was.
  function save(texts) {
    const old = new Map([...texts.keys()].map((p) => [p, existsSync(p) ? readFileSync(p) : null]))
    // This may have taken minutes, and somebody may have gone on working in the meantime.
    for (const [p, now] of old)
      if ((now?.toString() ?? null) !== (seen.get(p) ?? null))
        throw new Changed(
          `${rel(p)} has changed while this was running, so nothing was written. Run it again.`,
        )
    try {
      for (const [p, text] of texts) {
        mkdirSync(dirname(p), { recursive: true })
        writeFileSync(p, text)
      }
    } catch (e) {
      for (const [p, text] of old)
        try {
          if (text) writeFileSync(p, text)
          else rmSync(p, { force: true })
        } catch {}
      throw new Changed(`Cannot write ${rel(e.path ?? '')} (${e.code}), so nothing was changed.`)
    }
  }
}

const fileOf = (id) => id.slice(0, id.lastIndexOf('#'))
// Who has used a copy and uses another function now: 'path#name' -> how many steps away.
function reach(merges, was, is, path) {
  const out = new Map()
  let ring = new Set()
  const gone = new Set(merges.map((m) => `${path(m.drop.file)}#${m.drop.name}`))
  for (const m of merges) {
    const [copy, kept] = [m.drop, m.keep].map((f) => `${path(f.file)}#${f.name}`)
    for (const id of was.get(copy) ?? []) ring.add(id)
    for (const id of is.get(copy) ?? []) ring.add(id)
    // Somebody who imports the copy from where it was gets the other one, and TypeScript follows that all the way.
    const before = was.get(kept) ?? new Set()
    for (const id of is.get(kept) ?? []) if (!before.has(id)) ring.add(id)
  }
  for (let far = 1; far <= 3 && ring.size; far++) {
    const next = new Set()
    for (const id of ring) {
      if (out.has(id) || gone.has(id)) continue
      out.set(id, far)
      for (const u of is.get(id) ?? []) if (!out.has(u) && !ring.has(u)) next.add(u)
    }
    ring = next
  }
  return out
}
// Everybody -> what they use, from what is used -> by whom.
function turned(users) {
  const uses = new Map()
  for (const [used, list] of users)
    for (const u of list) (uses.get(u) ?? uses.set(u, new Set()).get(u)).add(used)
  return uses
}
function below(ids, uses) {
  const seen = new Set(ids)
  for (const id of seen) for (const u of uses.get(id) ?? []) seen.add(u)
  return seen
}
