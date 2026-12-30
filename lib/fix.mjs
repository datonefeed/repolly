// Takes the copies out and proves that nobody gives another answer because of it. First everything happens in memory: the
// files as they would be are checked by TypeScript, and everybody who has used one of the copies is asked again, with the
// copy and without it. What does not work out is put back, together with nothing else. Only then is something written.
import { readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { askBoth } from './diff.mjs'
import { disk, slash, sourceFiles } from './files.mjs'
import { atlas, plan } from './fixplan.mjs'
import { No, rewrite } from './fixtext.mjs'
import { newTypeErrors } from './fixtypes.mjs'
import { git } from './git.mjs'
import { filesReached, usersOf } from './graph.mjs'
import { keyOf } from './lift.mjs'
import { onlyRounding } from './print.mjs'
import { scanner } from './scan.mjs'

const ROUNDS = 12
const REACH = 3000 // files
const FAR = 300 // functions that only use somebody who uses a copy

const pairOf = (m) => `${m.drop.file}#${m.drop.name}|${m.keep.file}#${m.keep.name}`

// Files with changes that nobody has committed yet. If something went wrong in there, nobody could tell ours from theirs.
function unsaved(root) {
  const out = new Set()
  const parts = (
    git(root, 'status', '--porcelain', '-z', '--no-renames', '--untracked-files=all', '.') ?? ''
  ).split('\0')
  const top = git(root, 'rev-parse', '--show-prefix') ?? ''
  for (const p of parts) if (p) out.add(p.slice(3).startsWith(top) ? p.slice(3 + top.length) : p.slice(3))
  return out
}

// ix: the index, without what people left alone on purpose. wants(f): which copies may go. asked: somebody has named them,
// so that even the smallest ones go. Nothing is written with dry.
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
  const map = atlas(root, now)
  const dirty = force ? new Set() : unsaved(root)
  const banned = new Map()
  const ban = (m, why) => {
    if (banned.has(pairOf(m))) return false
    banned.set(pairOf(m), why)
    log(`not ${m.drop.name} ${m.drop.file}:${m.drop.line} -> ${m.keep.name} ${m.keep.file}: ${why}`)
    return true
  }
  // Has it been looked at before, exactly like this?
  const cleared = new Set()
  let proof = { users: 0, asked: 0, unasked: 0, types: 0, untyped: 0 }
  let work
  for (let round = 0; ; round++) {
    work = prepare()
    if (!work.merges.length || round >= ROUNDS) break
    const { merges, texts } = work
    const key = JSON.stringify([...merges.map(pairOf)].sort())
    if (cleared.has(key)) break
    let more = false
    const changed = new Set(merges.map((m) => path(m.drop.file)))
    // Who imports one of them may have to do with other types now.
    const after = scanner(
      root,
      {
        ...disk(),
        read: (p) => texts.get(p) ?? now.tree.read(p),
        isFile: now.tree.isFile,
        differs: (p) => texts.has(p),
      },
      now.mods,
    )
    const files = sourceFiles(root)
    const handed = [...new Set(merges.filter((m) => m.drop.exp).map((m) => path(m.drop.file)))]
    const reached = filesReached(root, files, after, handed).slice(0, REACH)
    const all = [...new Set([...changed, ...merges.map((m) => path(m.keep.file)), ...reached])]
    const [was, is] = [usersOf(now, all), usersOf(after, all)]
    const direct = direction(merges, was, is, path)
    if (types) {
      step('types', round)
      const importers = [...direct.keys()].map((id) => id.slice(0, id.lastIndexOf('#')))
      const list = [...new Set([...texts.keys(), ...importers])]
      const r = await newTypeErrors(root, list, texts)
      proof.types = r.asked
      proof.untyped = r.failed
      for (const e of r.errors) {
        log(`type ${rel(e.file)}:${e.line} TS${e.code} ${e.text.split('\n')[0]}`)
        for (const m of guilty(e.file, { line: e.line })) if (ban(m, 'types')) more = true
      }
      if (more) continue
    }
    step('ask', round)
    const pairs = []
    // The copy itself against the one that takes its place, with questions that nobody has asked them before.
    for (const m of merges)
      pairs.push({
        file: m.keep.file,
        name: keyOf(m.keep),
        was: { file: m.drop.file, name: keyOf(m.drop) },
        hand: true,
        every: true,
        m,
      })
    const askable = new Set()
    const homes = [...new Set([...direct.keys()].map((id) => rel(id.slice(0, id.lastIndexOf('#')))))].filter(
      (f) => files.includes(f),
    )
    for (const { file, fns } of after.scan(homes).found)
      for (const g of fns) askable.add(path(file) + '#' + keyOf(g))
    const people = [...direct].filter(([id]) => askable.has(id)).sort((a, b) => a[1] - b[1])
    const near = people.filter(([, far]) => far === 1)
    const distant = people.filter(([, far]) => far > 1).slice(0, FAR)
    for (const [id, far] of [...near, ...distant]) {
      const k = id.lastIndexOf('#')
      const it = { file: rel(id.slice(0, k)), name: id.slice(k + 1) }
      pairs.push({ ...it, was: it, hand: far === 1 })
    }
    log(`${merges.length} merges, ${near.length} functions use them, ${distant.length} more are further away`)
    const said = await askBoth(root, after, now, pairs, step)
    proof.users = said.filter((p) => !p.m && !p.why).length
    proof.unasked =
      [...direct.values()].filter((far) => far === 1).length -
      near.length +
      said.filter((p) => !p.m && p.why && !p.lost).length
    proof.asked = said.reduce((n, p) => n + (p.asked ?? p.of ?? 0), 0)
    for (const p of said) {
      const bad = p.lost || (p.same === false && !p.show?.every(onlyRounding))
      if (!bad) continue
      log(
        `${p.lost ? 'lost' : 'other answer'} ${p.name} ${p.file} ${p.show ? JSON.stringify(p.show[0]).slice(0, 300) : ''}`,
      )
      const list = p.m ? [p.m] : guilty(path(p.file), { name: p.name })
      for (const m of list) if (ban(m, p.lost ? 'load' : 'answers')) more = true
    }
    if (!more) {
      cleared.add(key)
      break
    }

    // Whose fault is it? The copies that are used in this very place, or else further down, or else in this file.
    function guilty(file, { name, line }) {
      const here = merges.filter((m) => path(m.drop.file) === file)
      const names = new Set(name ? [name] : [])
      const text = texts.get(file) ?? now.tree.read(file)
      const m = after.mods.open(file)
      if (line && m)
        for (const [n, nodes] of m.decl) {
          const src = m.src
          const at = (pos) => src.getLineAndCharacterOfPosition(pos).line + 1
          if (nodes.some((x) => at(x.getStart(src)) <= line && at(x.end) >= line)) names.add(n)
        }
      const row = line ? text.split('\n')[line - 1] : ''
      const word = (m) => new RegExp(`(?<![\\w$])${m.drop.name.replace(/\$/g, '\\$&')}(?![\\w$])`).test(row)
      const exact = here.filter(word)
      if (exact.length) return exact
      const down = below(
        [...names].map((n) => file + '#' + n),
        is,
      )
      const used = merges.filter(
        (m) =>
          down.has(path(m.drop.file) + '#' + m.drop.name) ||
          (m.same && down.has(path(m.keep.file) + '#' + m.keep.name)),
      )
      if (used.length) return used
      if (here.length) return here
      const along = map.along(file).files
      const far = merges.filter((m) => along.has(path(m.drop.file)))
      return far.length ? far : merges
    }
  }
  const { merges, left, texts } = work
  if (!dry && merges.length) save(texts)
  return {
    merges,
    left,
    files: [...texts.keys()].map(rel),
    texts,
    lines: work.lines,
    helpers: work.helpers,
    proof,
  }

  // A plan that can be written down: whatever fixtext.mjs has something against is left out, and then we plan again.
  function prepare() {
    for (;;) {
      map.reset()
      const p = plan(ix, now, map, { wants, asked, dirty, banned })
      const jobs = new Map()
      const job = (file) => jobs.get(file) ?? jobs.set(file, { drop: [], hand: [] }).get(file)
      for (const m of p.merges) {
        job(m.drop.file).drop.push({
          m,
          name: m.drop.name,
          ...(m.same ? { same: m.same } : { spec: m.spec, kept: m.kept }),
          ...(m.keep.params.length > m.drop.params.length && { max: m.drop.params.length }),
        })
        if (m.hand && !job(m.keep.file).hand.includes(m.keep.name)) job(m.keep.file).hand.push(m.keep.name)
      }
      const texts = new Map()
      let lines = 0
      let helpers = 0
      let more = false
      for (const [file, { drop, hand }] of jobs) {
        const text = readFileSync(path(file), 'utf8')
        try {
          const r = rewrite(file, text, { drop, hand })
          texts.set(path(file), r.text)
          lines += r.lines
          helpers += r.gone.length
        } catch (e) {
          log(`cannot rewrite ${file} (${drop.map((x) => x.name)}; ${hand}): ${e.stack}`)
          // Which of them was it? One after the other, by themselves.
          let found = false
          for (const x of drop) {
            try {
              rewrite(file, text, { drop: [x] })
            } catch (e) {
              found = ban(x.m, e instanceof No ? e.message : 'unreadable') || found
            }
          }
          if (!found) for (const x of drop) ban(x.m, e instanceof No ? e.message : 'unreadable')
          if (!drop.length)
            for (const m of p.merges)
              if (m.keep.file === file) ban(m, e instanceof No ? e.message : 'unreadable')
          more = true
        }
      }
      if (!more) return { ...p, texts, lines, helpers }
    }
  }
  // All or nothing: when the disk is full, or a file belongs to somebody else, everything goes back to what it was.
  function save(texts) {
    const old = new Map([...texts.keys()].map((p) => [p, readFileSync(p)]))
    try {
      for (const [p, text] of texts) writeFileSync(p, text)
    } catch (e) {
      for (const [p, text] of old)
        try {
          writeFileSync(p, text)
        } catch {}
      throw e
    }
  }
}

// Who has used a copy and uses another function now: 'path#name' -> how far away, where an import takes no step.
function direction(merges, was, is, path) {
  const out = new Map()
  let ring = new Set()
  for (const m of merges) {
    const kept = path(m.keep.file) + '#' + m.keep.name
    const before = was.get(kept) ?? new Set()
    for (const id of is.get(kept) ?? []) if (!before.has(id)) ring.add(id)
    for (const id of is.get(path(m.drop.file) + '#' + m.drop.name) ?? []) ring.add(id)
    // It may have been used next to the other one all along.
    for (const id of was.get(path(m.drop.file) + '#' + m.drop.name) ?? []) ring.add(id)
  }
  for (const m of merges) ring.delete(path(m.drop.file) + '#' + m.drop.name)
  for (let far = 1; far <= 3 && ring.size; far++) {
    const next = new Set()
    for (const id of ring) {
      if (out.has(id)) continue
      out.set(id, far)
      for (const u of is.get(id) ?? []) if (!out.has(u) && !ring.has(u)) next.add(u)
    }
    ring = next
  }
  return out
}
// Everything these names use, and what that uses, and so on.
function below(ids, users) {
  const uses = new Map()
  for (const [used, list] of users) for (const u of list) (uses.get(u) ?? uses.set(u, []).get(u)).push(used)
  const seen = new Set(ids)
  for (const id of seen) for (const u of uses.get(id) ?? []) seen.add(u)
  return seen
}
