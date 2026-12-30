// Second round: functions that answered alike are questioned again, together, with words and numbers taken
// from their own code, in a different time zone, until no group splits any further.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'
import { P } from '../engine/simple.mjs'
import { join as widest, strip, tidy } from '../engine/shapes.mjs'
import { pool } from './lock.mjs'
import { graft } from './expects.mjs'
import { slash } from './files.mjs'
import { memories } from './memory.mjs'
import { take } from '../engine/shapes.mjs'
import { FAR, miner } from './mine.mjs'
import { bareText } from './modules.mjs'
import { gaps } from './prepare.mjs'
import { material, musts, probes } from './probes.mjs'
import { byAnswer } from './survey.mjs'
import { isInside, keyOf } from './lift.mjs'

const QUESTIONS = 900
const EXAM = 1500
const WORTH_IT = 60 // how many letters a function needs before it counts just because it is written the same
// Other random questions than usual. For `npm run test:luck` only.
const SEED = Number(process.env.REPOLLY_SEED) || 0
const holey = (s) =>
  s.t === 'hole' ||
  (Array.isArray(s.of) ? s.of.some(holey) : Boolean(s.of && holey(s.of))) ||
  Boolean(s.p && Object.values(s.p).some(holey)) ||
  Boolean(s.v?.t && holey(s.v))
const plain = (s) =>
  s.t === 'array' && /^(string|number|unknown)$/.test(s.of?.t) ? `array<${s.of.t}>` : P[s.t] ? s.t : null

// Record<string, unknown> is not quite the same as object, which can also be a list.
const exact = (s) => (s.t === 'record' && s.w ? 'object' : plain(s))

// Whoever takes a list and knows a number that is larger than this has a limit that nobody was asked about.
const CROWD = 10_000
const takesMany = (f) => f.params.some((p) => /"t":"(array|set|map|dict)"/.test(JSON.stringify(p.s ?? null)))
// The callbacks a function gets, themselves or as a part of something: [the way there, what they hand back].
const callbacks = (need) =>
  need.flatMap((s, i) =>
    s.t === 'fn'
      ? [[[i], s.r]]
      : s.t === 'object'
        ? Object.entries(s.p).flatMap(([k, x]) => (x.t === 'fn' ? [[[i, k], x.r]] : []))
        : [],
  )

// f.from is the scanner a function was read with, when it is not the usual one.
export function crossExaminer(scanner, dir) {
  const { root } = scanner
  const miners = new Map()
  const known = new Map()
  const inside = (f) => {
    const from = f.from ?? scanner
    if (!miners.has(from)) miners.set(from, [miner(from.mods), memories(from)])
    if (!known.has(f)) {
      const [look, remembers] = miners.get(from)
      const m = look(join(root, f.file), keyOf(f))
      const { near, far: kept, deep } = remembers(join(root, f.file), keyOf(f))
      known.set(f, {
        ...m,
        ...(f.rx && { r: [...new Set([...m.r, ...f.rx])] }),
        state: m.state || near,
        kept,
        deep,
        far: m.far.filter((n) => n > (takesMany(f) ? CROWD : FAR)).join(),
      })
    }
    return known.get(f)
  }
  const id = (f) => join(root, f.file) + '#' + keyOf(f)

  // What never ran of a function and its helpers, in the words of the code itself.
  const tables = new Map()
  function missed(f, ran) {
    if (!tables.has(f.dir)) tables.set(f.dir, JSON.parse(readFileSync(join(f.dir, 'spots.json'), 'utf8')))
    const { files, plain } = tables.get(f.dir)
    const { mods } = f.from ?? scanner
    const names = new Set()
    const out = []
    for (const [n, reached] of Object.entries(ran)) {
      const { file, spots } = files[n]
      for (const k of reached) if (spots[k]?.[4]) names.add(spots[k][4])
      const { text } = mods.open(join(root, file)).src
      for (const [kind, , start, end] of gaps(spots, reached)) {
        const code = text.slice(start, end)
        // `parts.at(-1) ?? ''`: a fallback the types ask for. Missing values the types allow were all tried.
        if (kind === 'missing' && code.length <= 40 && !code.includes('(')) continue
        // The "equal" answer of a comparator, when what is being sorted never repeats.
        if (/^\{?\s*(return\s*)?0;?\s*\}?$/.test(code)) continue
        out.push([
          file,
          start,
          code.replace(/\s+/g, ' ').slice(0, 90) + (kind === 'entries' ? ', for some entries' : ''),
        ])
      }
    }
    // A helper that was handed on and never called, or one in a file that could not be marked.
    for (const h of inside(f).h) if (!names.has(h)) out.push(['~', 0, `${h}(…)`])
    for (const file of plain)
      if (f.file === file || helpers(f).some((x) => x.startsWith(join(root, file) + '#')))
        out.push(['~', 1, file])
    return out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] - b[1])).map(([, , code]) => code)
  }

  // Two functions with the same text are the same function if this is equal too: what they use, and what they take.
  const kin = (f, shapes) =>
    createHash('md5')
      .update([...helpers(f), JSON.stringify(shapes), f.from ? 'before' : ''].join())
      .digest('base64')
      .slice(0, 12)
  const helpers = (f) => [...inside(f).uses].filter((x) => x !== id(f)).sort()
  // Adds to the answers of a group what never ran. Two functions that are letter for letter the same share that.
  function settle(x, m) {
    const miss = new Map(m.same.map((a) => [a.k, a.ran ? missed(x.fns[a.k], a.ran) : []]))
    for (const a of m.same) if (miss.get(a.like ?? a.k)?.length) a.miss = miss.get(a.like ?? a.k)
  }
  // The same questions with the optional parameters filled in.
  const further = (shapes, n, m) => {
    const kinds = shapes.map(plain)
    return shapes.length > n && kinds.length <= 3 && kinds.every(Boolean)
      ? musts(shapes.map(exact), m).filter((q) => q.length > n)
      : []
  }
  // Code that we fail to read ourselves costs one group, not the whole run.
  function prepare(g, options) {
    try {
      return job(g, options)
    } catch (e) {
      if (process.env.REPOLLY_DEBUG) console.error('cross: cannot prepare', g.fns.map(id).join(' '), e)
      return null
    }
  }
  // One group as a job for the child: what the functions take when given n parameters, and for each function the
  // words found in its code.
  function job({ n, fns }, { any = false } = {}) {
    const members = fns.filter((f) => any || !inside(f).env) // reads environment variables: we cannot know what they hold
    if (members.length < 2) return null
    const rest = members[0].params.at(-1).rest && n === members[0].params.length
    const shapes = members.map((f) => f.params.map((p) => tidy(p.s)))
    // "May be missing" counts if any member allows it. The ones that do not are not asked those questions.
    const same = (list) => list.map((s) => s.slice(0, n)).reduce((a, b) => a.map((s, i) => widest(s, b[i])))
    const wide = JSON.stringify(same(shapes))
    const need = same(
      members.map((f, k) => shapes[k].map((s) => inside(f).e.reduce((s, tree) => graft(s, tree), s))),
    )
    const options = !rest && shapes.some((s) => s.length > n) // then the ones without any must not be given any
    const kinds = need.map(plain)
    const simple = kinds.length <= 3 && kinds.every(Boolean)
    const missing = need.map((s) => Boolean(s.o || s.z))
    const calls = /"t":"fn","r":\{"t":"(string|number|array|object|union)"/.test(JSON.stringify(need))
    // files.size(path) > 1024: what a callback hands back is asked about together with the other parameters, as if it were
    // one of them.
    const unfold = callbacks(need)
      .map(([path, { o, z, l, ...r }]) => [path, need.map((s, i) => (i === path[0] ? r : s))])
      .filter(([, list]) => list.length <= 3 && list.every(plain))
      .slice(0, 2)
    return {
      fns: members,
      job: {
        need,
        ...(rest && { rest: 1 }),
        ...(simple && { simple }),
        ...(any && { any }),
        members: members.map((f, k) => {
          const known = inside(f)
          const m = material(known)
          return {
            out: f.out,
            idx: f.idx,
            ...((options || JSON.stringify(shapes[k]) !== wide) && {
              own: shapes[k],
              ...(rest && { rest: 1 }),
            }),
            words: m.words,
            chars: known.c,
            pairs: known.k,
            seps: known.t,
            holed: m.holed,
            fulls: m.fulls,
            numbers: known.n,
            nums: m.nums.slice(0, 160),
            times: m.times,
            small: known.n.filter((x) => x > 0 && x < 1),
            props: m.props,
            names: f.params.map((p) => p.name),
            globals: known.g,
            flats: known.f,
            helpers: known.h,
            kin: kin(f, shapes[k]),
            ...(known.stirs && { stirs: 1 }),
            ...(calls && {
              texts: musts(['string'], m).map(([v]) => v),
              sums: musts(['number'], m).map(([v]) => v),
            }),
            ...(unfold.length && {
              unfold: unfold.map(([path, list]) => [
                path,
                [...take(musts(list.map(exact), m), 1600), ...take(probes(list.map(plain), m), 600)],
              ]),
            }),
            ...(simple && {
              must: [...musts(need.map(exact), m), ...further(shapes[k], n, m)],
              probes: probes(kinds, m, missing),
            }),
          }
        }),
      },
    }
  }

  // Sends prepared groups to the children. take(x, message) gets everything that is said about a group;
  // drop(x) says to forget it, because the group is about to be asked again.
  async function run(jobs, kind, exam, options, take, drop) {
    // How many go to one child does not depend on the computer either, see jobSize() in survey.mjs.
    const parts = Math.max(1, Math.ceil(jobs.length / Math.min(32, Math.ceil(jobs.length / 8) || 1)))
    const size = Math.ceil(jobs.length / parts)
    // Deal the groups out so that every child gets big and small ones.
    const sorted = jobs.toSorted((a, b) => b.fns.length - a.fns.length)
    const dealt = Array.from({ length: parts }, (_, i) => sorted.filter((_, j) => j % parts === i)).flat()
    const go = (list, size) =>
      pool(
        list,
        size,
        (chunk) => {
          const dirs = [...new Set(chunk.flatMap((x) => x.fns.map((f) => f.dir)))]
          return {
            kind,
            dirs,
            max: QUESTIONS,
            exam,
            seed: options.seed ?? SEED,
            items: chunk.map((x) => ({
              ...x.job,
              members: x.job.members.map((m, k) => ({ ...m, d: dirs.indexOf(x.fns[k].dir) })),
            })),
          }
        },
        dir,
        (m, base) => {
          const x = list[base + m.i]
          if (m.lost !== undefined) {
            x.lost = true
            if (process.env.REPOLLY_DEBUG)
              console.error(`${kind}: did not load`, x.fns[m.lost]?.name, x.fns[m.lost]?.file)
          } else take(x, m)
        },
        (pos, sub, why) => {
          // One function hangs or brings the child down. Ask the others without it.
          const x = list[pos]
          drop(x)
          if (process.env.REPOLLY_DEBUG)
            console.error(
              `${kind}: dropped`,
              x.fns[sub]?.name,
              x.fns[sub]?.file,
              'from a group of',
              x.fns.length,
              why ? `because of ${why.split('\n', 2).join('')}` : '',
            )
          if (sub === undefined || x.fns.length < 3) return
          x.fns.splice(sub, 1)
          x.job.members.splice(sub, 1)
          return 'again'
        },
        { ...options, forget: (pos) => drop(list[pos]) },
      )
    await go(dealt, size)
    // Some files only load when nothing else was loaded before them.
    const again = dealt.filter((x) => x.lost)
    again.forEach(drop)
    await go(again, 1)
  }

  // open(path, retries?) and open(path, mode?) are two different things, even if open(path) is the same.
  // Unless there is a plain open(path) among them: either one can take its place.
  function sameOptions(part, n) {
    const options = part.map(([f]) =>
      f.params.at(-1).rest
        ? ''
        : f.params
            .slice(n)
            .map((p) => JSON.stringify(strip(tidy(p.s))))
            .join(),
    )
    if (options.includes('')) return [part]
    const longest = [...new Set(options)].filter((k) => !options.some((l) => l !== k && l.startsWith(k)))
    return longest.map((l) => part.filter((_, i) => l.startsWith(options[i])))
  }
  // private step = 1 in one class and private step = 10 in the other: as long as nobody changes it, they are two different
  // things. A function that has not come from a class goes along with most of them.
  function sameStart(part) {
    const kinds = Map.groupBy(
      part.filter(([f]) => f.first),
      ([f]) => f.first,
    )
    if (kinds.size < 2) return [part]
    const [most, ...others] = [...kinds.values()].sort((a, b) => b.length - a.length)
    return [part.filter((x) => !x[0].first || most.includes(x)), ...others]
  }
  // What to make of functions that gave the same answers all the way through.
  function verdicts(part, show, n) {
    const passesOn = (f, g) =>
      g !== f &&
      ((id(g) !== id(f) && inside(f).uses.has(id(g))) ||
        (inside(f).calls.has(keyOf(g)) && (keyOf(f) !== keyOf(g) || g.file !== f.file)))
    // Most of them know no limit that is too far away to ask about, and those that do have to know the same one.
    const most = (what) =>
      [...Map.groupBy(part, ([f]) => inside(f)[what]).values()].reduce((a, b) =>
        b.length > a.length ? b : a,
      )
    const usual = most('far')
    // And whatever remembers something far away has to be the same one for all of them.
    const shared = most('kept')
    const alike = most('deep')
    // Two classes that are written the same may still use other things around them. So what they hand back has to be made
    // by the same one, see worldOf() in lib/mine.mjs.
    const made = part.some(([, a]) => a.acts) && part.flatMap(([f]) => inside(f).makes)
    const often = (x) => made.filter((y) => y === x).length
    const same = made.length && made.reduce((a, b) => (often(b) > often(a) ? b : a))
    const all = part.map(([f, a]) => ({
      f,
      // Only passes the work on to another one in the flock, so it is not a copy.
      wrap: part.some(([g]) => passesOn(f, g)),
      // Certain: every branch ran, every answer could be read, nothing is remembered between calls, and there
      // was no part of the input that we could not make up.
      doubt: a.miss
        ? 'branches'
        : a.blind || (same && !inside(f).makes.includes(same))
          ? 'blind'
          : inside(f).state || !shared.some(([g]) => g === f)
            ? 'state'
            : f.params.slice(0, n).some((p) => holey(p.s)) || inside(f).once
              ? 'types'
              : inside(f).long || !usual.some(([g]) => g === f) || !alike.some(([g]) => g === f)
                ? 'words'
                : null,
      why: a.miss,
      text: a.text,
    }))
    // Whoever only calls clip() is no copy of it. But written twice is written twice, so two of the same name are copies
    // of each other.
    const callers = [
      ...Map.groupBy(
        all.filter((x) => x.wrap).toSorted((a, b) => a.f.i - b.f.i),
        (x) => x.f.name,
      ).values(),
    ].reduce((a, b) => (b.length > a.length ? b : a), [])
    const does = all.filter((x) => !x.wrap)
    const flock = (own, wraps) => {
      const proved = own.filter((x) => !x.doubt)
      // Letter for letter the same, down to the same helpers? Then parts that never ran are the same as well.
      const others = own.filter((x) => x.doubt !== 'state' && !(proved.length > 1 && !x.doubt))
      const certain = [...(proved.length > 1 ? [proved] : []), ...twins(others)]
      const sure = certain.length > 0
      const also = sure ? own.filter((x) => !certain.flat().includes(x)) : []
      const ids = (list) => list.map((x) => x.f.i).sort((a, b) => a - b)
      return (
        (sure ? certain : [own])
          .filter((members) => members.length > 1)
          // close() is one line in all three classes, and nobody would write a function for that.
          .filter((members) => !members.every((x) => isInside(x.f) && x.f.chars < WORTH_IT))
          .map((members, i) => ({
            fns: ids(members),
            ...(!i && also.length && { also: ids(also) }),
            ...(!i && wraps.length && { wraps: ids(wraps) }),
            copies: members.length - 1,
            ways: new Set(members.map((x) => x.text)).size,
            asked: part[0][1].n,
            sure,
            ...(!sure && {
              doubt: own.find((x) => x.doubt).doubt,
              why: own.flatMap((x) => x.why ?? []).slice(0, 3),
            }),
            show,
          }))
      )
    }
    const others = (...lists) => all.filter((x) => x.wrap && !lists.flat().includes(x))
    if (does.length < 2) {
      const own = callers.length > does.length ? callers : does
      return flock(own, others(own))
    }
    // clip() is there three times, and so is a cut() that only calls it: those are two flocks.
    const second = callers.length > 1 ? flock(callers, []) : []
    return [...flock(does, others(second.length ? callers : [])), ...second]
  }
  // Nothing we asked made them say anything worth comparing, like a check that only ever throws. But when more than a line
  // is the same, letter for letter and down to the same helpers, then so is what it does.
  function inWriting(part, show) {
    const list = part.filter(([f]) => f.chars >= WORTH_IT && !inside(f).state)
    return [...Map.groupBy(list, ([f, a]) => a.text + helpers(f).join()).values()]
      .filter((l) => l.length > 1)
      .map((l) => ({
        fns: l.map(([f]) => f.i).sort((a, b) => a - b),
        copies: l.length - 1,
        ways: 1,
        asked: l[0][1].n,
        sure: true,
        quiet: true,
        show,
      }))
  }
  function twins(list) {
    const same = Map.groupBy(list, (x) => x.text + helpers(x.f).join())
    return [...same.values()].filter((l) => l.length > 1).sort((a, b) => b.length - a.length)
  }

  // groups: [{ n, fns }] from byAnswer().
  async function cross(groups) {
    const found = new Map()
    const split = new Map()
    const dull = new Map() // the same so far, but there was nothing to tell
    const people = new Map(groups.flatMap((g) => g.fns.map((f) => [f.i, f])))
    let asked = 0
    const add = (map, x, v) => map.get(x)?.push(v) ?? map.set(x, [v])
    const question = (groups) =>
      run(
        groups.map((g) => prepare(g)).filter(Boolean),
        'cross',
        EXAM,
        { tz: 'America/New_York' },
        (x, m) => {
          if (m.apart) return add(split, x, apart(x, m))
          settle(x, m)
          asked += m.same.reduce((n, a) => n + a.n, 0)
          const n = x.job.need.length
          for (const part of sameOptions(
            m.same.map((a) => [x.fns[a.k], a]),
            n,
          ).flatMap(sameStart)) {
            if (part.length < 2) continue
            if (part[0][1].telling) {
              for (const v of verdicts(part, m.show, n)) add(found, x, v)
            } else {
              for (const v of inWriting(part, m.show)) add(found, x, v)
              add(dull, x, { n, fns: part.map(([f]) => f) })
            }
          }
        },
        (x) => [found, split, dull].forEach((map) => map.delete(x)),
      )
    await question(groups)
    // key(path, id?) and thirty others hand a path back when there is nothing else. What the id does was no topic in
    // that crowd, because the others take none. So whoever takes one meets again without the others.
    const again = [...dull.values()].flat().flatMap((g) => [...byAnswer(g.fns, g.n), ...byWhatIsMissing(g)])
    if (again.length) await question(again)
    const all = [...found.values()].flat().sort((a, b) => b.copies - a.copies || a.fns[0] - b.fns[0])
    const flocks = joined(
      all.filter((g) => g.sure),
      people,
    )
    const known = new Map(
      flocks.flatMap((g, i) => [...g.fns, ...(g.also ?? []), ...(g.wraps ?? [])].map((f) => [f, i])),
    )
    const maybe = all.filter(
      (g) => !g.sure && !(known.has(g.fns[0]) && g.fns.every((f) => known.get(f) === known.get(g.fns[0]))),
    )
    return { flocks, maybe, apart: [...split.values()].flat(), asked }
  }
  // isThere(x?) says no when there is nothing, and yes to everything else. One in the group whose type does not allow for
  // nothing is never asked about it, so it never leaves, and as long as it is there, nobody has anything to say. So those
  // that allow for the same things meet once more.
  const byWhatIsMissing = ({ n, fns }) => {
    const all = Map.groupBy(fns, (f) => JSON.stringify(f.params.slice(0, n).map((p) => tidy(p.s))))
    return all.size < 2 ? [] : [...all.values()].filter((l) => l.length > 1).map((fns) => ({ n, fns }))
  }
  // cut(text) is cut(text, max = 50), which is cut(text, max): flocks that share a function are one flock.
  // But if isSame(a, b?) meets isNull(a) and isEqual(a, b), then those two still have nothing to do with each other.
  function joined(flocks, people) {
    const args = (list) => {
      const fns = list.map((i) => people.get(i))
      const most = fns.map((f) => (f.params.at(-1).rest ? Infinity : f.params.length))
      return Math.max(...fns.map((f) => f.need)) <= Math.min(...most)
    }
    const out = []
    for (const g of flocks) {
      const home = out.find((h) => h.fns.some((f) => g.fns.includes(f)) && args([...h.fns, ...g.fns]))
      if (!home) {
        out.push(g)
        continue
      }
      const union = (key) => [...new Set([...(home[key] ?? []), ...(g[key] ?? [])])].sort((a, b) => a - b)
      home.fns = union('fns')
      for (const key of ['also', 'wraps']) {
        const list = union(key).filter((f) => !home.fns.includes(f))
        if (list.length) home[key] = list
        else delete home[key]
      }
      home.copies = home.fns.length - 1
      home.ways = Math.max(home.ways, g.ways)
    }
    return out.sort((a, b) => b.copies - a.copies || a.fns[0] - b.fns[0])
  }
  const apart = (x, { apart, telling, of, same, over, luck, said, show, on }) => ({
    n: x.job.need.length,
    versions: apart.map((l) => l.map((k) => x.fns[k].i)),
    telling,
    of,
    same,
    over, // in which ways they differ, and how often: see worth.mjs
    luck, // how much they agree, in percent, beyond what chance would give them
    said, // and where one of them has something to say
    show,
    on, // questions that tell them apart
  })

  // groups: [{ n, fns, ask }] from rivals().
  async function compare(groups) {
    const out = new Map()
    await run(
      groups.flatMap((g) => {
        const x = prepare(g)
        return x ? [{ ...x, job: { ...x.job, ask: g.ask } }] : []
      }),
      'compare',
      300,
      {},
      (x, m) => out.set(x, [...(out.get(x) ?? []), apart(x, m)]),
      (x) => out.delete(x),
    )
    return [...out.values()].flat()
  }

  // Two functions that are meant to do the same, like before and after an edit. For each { n, fns: [a, b] }:
  // { same: true, asked, doubt?, why? }, or { same: false, of, agreed, show }, or null if one did not load.
  // seed: other random questions than the first time.
  async function versus(pairs, exam = EXAM, seed) {
    const out = new Map()
    const jobs = pairs.map(({ n, fns }) => ({ pair: fns, ...prepare({ n, fns }, { any: true }) }))
    await run(
      jobs.filter((x) => x.fns),
      'cross',
      exam,
      { tz: 'America/New_York', seed },
      (x, m) => {
        if (m.apart) {
          const order = [0, 1].map((k) => m.apart.findIndex((l) => l.includes(k)))
          if (!out.has(x))
            out.set(x, {
              same: false,
              of: m.of,
              agreed: m.same,
              show: m.show.map(([q, a]) => [q, order.map((k) => a[k])]),
            })
        } else if (m.same.length === 2) {
          settle(x, m)
          const doubt = m.same.some((a) => a.quiet)
            ? 'quiet'
            : m.same.some((a) => a.miss)
              ? 'branches'
              : m.same.some((a) => a.blind)
                ? 'blind'
                : x.pair.some((f) => f.params.some((p) => holey(p.s)))
                  ? 'types'
                  : null
          const state = x.pair.some((f) => inside(f).state || inside(f).env)
          out.set(x, {
            same: true,
            asked: m.same[0].n,
            ...(m.same[0].text === m.same[1].text && { word: true }),
            ...((doubt || state) && {
              doubt: doubt ?? 'state',
              why: [...new Set(m.same.flatMap((a) => a.miss ?? []))].slice(0, 3),
            }),
          })
        }
      },
      (x) => out.delete(x),
    )
    return jobs.map((x) => out.get(x) ?? null)
  }
  // The same groups again, with many more random questions. Returns the ones that fall apart: [{ fns, show }].
  async function torment(groups, exam) {
    const jobs = groups.map((g) => ({ g, ...prepare(g) })).filter((x) => x.fns)
    const whole = new Set()
    const show = new Map()
    await run(
      jobs,
      'cross',
      exam,
      { tz: 'America/New_York' },
      (x, m) => (m.apart ? show.set(x, m.show) : m.same.length === x.fns.length && whole.add(x)),
      (x) => whole.delete(x),
    )
    return jobs.filter((x) => !whole.has(x)).map((x) => ({ fns: x.g.fns, show: show.get(x) }))
  }
  // What a function uses, in the order it comes across: { name, file, line, end }, and the text without its comments.
  const parts = (f) => {
    const { mods } = f.from ?? scanner
    return [...inside(f).uses].slice(1).flatMap((id) => {
      if (id.startsWith('{')) return [] // comes from a package
      const at = id.lastIndexOf('#')
      const m = mods.open(id.slice(0, at))
      return (m?.decl.get(id.slice(at + 1)) ?? []).flatMap((node) => {
        if (ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node)) return []
        // const a = 1 is a declaration in a statement, and const a = 1, b = 2 is two of them.
        const whole = node.parent?.declarations?.length === 1 ? node.parent.parent : node
        const line = (at) => m.src.getLineAndCharacterOfPosition(at).line + 1
        return [
          {
            name: id.slice(at + 1),
            file: slash(relative(root, m.file)),
            line: line(whole.getStart(m.src)),
            end: line(whole.end),
            text: bareText(node.getText(m.src)),
          },
        ]
      })
    })
  }
  // Versions that differ may be written the same, letter for letter, and only look into another table. What is not the
  // same in all of them, for each of them. The namesakes among those come first.
  function unlike(fns) {
    const all = fns.map(parts)
    const lists = all.map((mine, k) => {
      const others = all.filter((_, i) => i !== k)
      const own = mine.filter((p) => !others.every((l) => l.some((x) => x.text === p.text)))
      const known = (p) => others.some((l) => l.some((x) => x.name === p.name))
      return [...own.filter(known), ...own.filter((p) => !known(p))]
        .slice(0, 4)
        .map(({ name, file, line, end }) => ({ name, file, line, end }))
    })
    return lists.some((l) => l.length) ? lists : null
  }
  return { cross, compare, versus, torment, inside, unlike }
}
