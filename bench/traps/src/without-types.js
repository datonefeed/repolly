// Nobody has written down what goes in here, so it takes a look at the code to see that `fn` is a callback.

export function j01_D_a(list, fn) {
  let best
  let top = -Infinity
  for (const x of list) {
    const n = fn(x)
    if (n > top) {
      top = n
      best = x
    }
  }
  return best
}
export function j01_D_b(list, fn) {
  let best
  let top = Infinity
  for (const x of list) {
    const n = fn(x)
    if (n < top) {
      top = n
      best = x
    }
  }
  return best
}

const extreme = (list, fn, better) => {
  let best
  let top
  for (const x of list) {
    const n = fn(x)
    if (top === undefined || better(n, top)) {
      top = n
      best = x
    }
  }
  return best
}
export const j02_D_a = (list, fn) => extreme(list, fn, (a, b) => a > b)
export const j02_D_b = (list, fn) => extreme(list, fn, (a, b) => a < b)

export const j03_D_a = (list, fn) => [...list].sort((a, b) => fn(a) - fn(b))
export const j03_D_b = (list, fn) => [...list].sort((a, b) => fn(b) - fn(a))

export function j04_D_a(list, fn) {
  for (const x of list) fn(x)
}
export function j04_D_b(list, fn) {
  let i = 0
  for (const x of list) fn(i++, x)
}

export function j05_D_a(bins, n, fn) {
  for (let b = 0; b < bins; b++) {
    const from = Math.floor((b / bins) * n)
    const to = Math.min(n, Math.max(from + 1, Math.floor(((b + 1) / bins) * n)))
    fn(b, from, to)
  }
}
export function j05_D_b(bins, n, fn) {
  for (let b = 0; b < bins; b++) {
    const from = Math.floor((b / bins) * n)
    const to = Math.min(n, Math.max(from + 1, Math.round(((b + 1) / bins) * n)))
    fn(b, from, to)
  }
}

export function j06_D_a(user, send) {
  send(user.id, 'hello')
}
export function j06_D_b(user, send) {
  send(user.id, 'goodbye')
}

export const j07_D_a = (list, fn) => list.map(fn)
export const j07_D_b = (list, fn) => list.flatMap(fn)

export const j08_D_a = (list, test) => list.filter((x) => test(x))
export const j08_D_b = (list, test) => list.filter((x) => !test(x))

export const j09_D_a = (value, fallback) => (typeof value === 'function' ? value(fallback) : value)
export const j09_D_b = (value, fallback) => (typeof value === 'function' ? value() : value)

export const j10_S_a = (value) => (typeof value === 'function' ? value() : value)
export function j10_S_b(value) {
  if (typeof value === 'function') return value()
  return value
}

export const j11_D_a = (list, by) => list.reduce((sum, x) => sum + by(x), 0)
export const j11_D_b = (list, by) => list.reduce((sum, x) => Math.max(sum, by(x)), 0)

export const j12_D_a = (w, h) => w * h
export const j12_D_b = (w, h) => Math.abs(w * h)

export const j13_D_a = (i, n) => ((i % n) + n) % n
export const j13_D_b = (i, n) => i % n

export const j14_D_a = (a, b, t) => a + (b - a) * t
export const j14_D_b = (a, b, t) => a + (b - a) * Math.min(1, t)

export const j15_D_a = (v, lo, hi) => Math.min(Math.max(v, lo), hi)
export const j15_D_b = (v, lo, hi) => Math.max(Math.min(v, hi), lo)

export const j16_D_a = (n, width) => String(n).padStart(width, '0')
export const j16_D_b = (n, width) => ('0'.repeat(width) + n).slice(-width)

export const j17_S_a = (box) => box.width * box.height
export const j17_S_b = ({ width, height }) => height * width

export const j18_D_a = (n) => (n === '' || n === 0 ? null : n * 2)
export const j18_D_b = (n) => (n === 0 ? null : n * 2)

// The one word that turns it round, and two dates that are not the same.
export const j19_D_a = (a, b, direction = 'desc') => {
  const diff = new Date(a.date).getTime() - new Date(b.date).getTime()
  return direction === 'asc' ? diff : -diff
}
export const j19_D_b = (a, b, direction = 'desc') => {
  const diff = new Date(a.date).getTime() - new Date(b.date).getTime()
  return direction === 'ascx' ? diff : -diff
}

// Lists have a find() as well, but nobody hands them two things. And so on: each of these is a thing of its own.
export const j20_D_a = (j, tree, name) =>
  tree.find(j.MemberExpression, { object: { name }, property: { name: 'url' } })
export const j20_D_b = (j, tree, name) =>
  tree.find(j.MemberExpression, { object: { name }, property: { name: 'href' } })

export const j21_D_a = (db, name) => db.find({ name })
export const j21_D_b = (db, name) => db.find({ title: name })

export const j22_D_a = (path, folder) => path.join(folder, 'index.js')
export const j22_D_b = (path, folder) => path.join(folder, 'index.mjs')

export const j23_D_a = (cursor) => cursor.sort({ at: 1 })
export const j23_D_b = (cursor) => cursor.sort({ at: -1 })

export function j24_D_a(router, user) {
  if (!user) router.replace('/login')
}
export function j24_D_b(router, user) {
  if (!user) router.replace('/signin')
}

export const j25_D_a = (tool, text) => tool.trim(text, 80)
export const j25_D_b = (tool, text) => tool.trim(text, 100)

export const j26_D_a = (store, id) => store.filter('user', id).map((x) => x.name)
export const j26_D_b = (store, id) => store.filter('team', id).map((x) => x.name)

export const j27_S_a = (list, seen) => list.filter((x) => !seen.has(x.id)).map((x) => x.name)
export function j27_S_b(list, seen) {
  const out = []
  for (const x of list) if (!seen.has(x.id)) out.push(x.name)
  return out
}
