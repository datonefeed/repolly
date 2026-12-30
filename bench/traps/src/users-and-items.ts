// Users, items, dates and pages.

type User = {
  id: string
  name: string
  email?: string | null
  role: 'admin' | 'member' | 'guest'
  tags: string[]
  createdAt: Date
  age?: number
  address?: { city?: string; zip?: string }
}
type Item = { id: number; price: number; qty: number; discount?: number; kind: 'book' | 'food' }
export const t01_D_a = (u: User) => u.name || u.email || 'Anonymous'
export const t01_D_b = (u: User) => u.name ?? u.email ?? 'Anonymous'

export const t02_D_a = (u: User) => u.role === 'admin' || u.role === 'member'
export const t02_D_b = (u: User) => u.role !== 'guest' && u.tags.length >= 0 && !u.tags.includes('banned')

export const t03_D_a = (us: User[]) => us.filter((u) => u.role === 'admin').map((u) => u.id)
export const t03_D_b = (us: User[]) => us.filter((u) => u.role !== 'member').map((u) => u.id)

export const t04_D_a = (us: User[], id: string) => us.find((u) => u.id === id)
export const t04_D_b = (us: User[], id: string) => us.findLast((u) => u.id === id)

export const t05_D_a = (us: User[]) => Object.fromEntries(us.map((u) => [u.id, u]))
export const t05_D_b = (us: User[]) => {
  const out: Record<string, User> = {}
  for (const u of us) out[u.id] ??= u
  return out
}

export const t06_D_a = (us: User[]) =>
  us.reduce(
    (g, u) => {
      ;(g[u.role] ??= []).push(u.id)
      return g
    },
    {} as Record<string, string[]>,
  )
export const t06_D_b = (us: User[]) =>
  us.reduce(
    (g, u) => {
      ;(g[u.role] ??= []).unshift(u.id)
      return g
    },
    {} as Record<string, string[]>,
  )

export const t07_D_a = (us: User[]) => [...us].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
export const t07_D_b = (us: User[]) => [...us].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

export const t08_D_a = (us: User[]) => [...us].sort((a, b) => a.name.localeCompare(b.name))
export const t08_D_b = (us: User[]) =>
  [...us].sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))

export const t09_D_a = (us: User[]) => us.sort((a, b) => a.name.localeCompare(b.name))
export const t09_D_b = (us: User[]) => [...us].sort((a, b) => a.name.localeCompare(b.name))

export const t10_D_a = (is: Item[]) => is.reduce((s, i) => s + i.price * i.qty, 0)
export const t10_D_b = (is: Item[]) => is.reduce((s, i) => s + i.price * i.qty * (1 - (i.discount ?? 0)), 0)

export const t11_D_a = (is: Item[]) => is.reduce((s, i) => s + i.price * i.qty - (i.discount ?? 0), 0)
export const t11_D_b = (is: Item[]) => is.reduce((s, i) => s + (i.price - (i.discount ?? 0)) * i.qty, 0)

export const t12_D_a = (u: User) => u.address?.city ?? 'Unknown'
export const t12_D_b = (u: User) => u.address?.city || 'Unknown'

export const t13_D_a = (u: User) => ({ ...u, tags: [...u.tags] })
export const t13_D_b = (u: User) => ({ ...u })

export const t14_D_a = (u: User) => {
  const { email, ...rest } = u
  return rest
}
export const t14_D_b = (u: User) => {
  const { email, age, ...rest } = u
  return rest
}

export const t15_D_a = (u: User) => {
  const { email, ...rest } = u
  return rest
}
export const t15_D_b = (u: User) => ({ ...u, email: undefined })

export const t16_D_a = (u: User, patch: Partial<User>) => ({ ...u, ...patch })
export const t16_D_b = (u: User, patch: Partial<User>) => ({
  ...u,
  ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined)),
})

export const t17_D_a = (u: User) => u.age !== undefined && u.age >= 18
export const t17_D_b = (u: User) => u.age !== undefined && u.age > 18

export const t18_D_a = (u: User) => u.age! >= 18
export const t18_D_b = (u: User) => !(u.age! < 18)

export const t19_D_a = (u: User) => (u.email ? u.email.split('@')[1] : null)
export const t19_D_b = (u: User) => (u.email ? u.email.split('@').pop() : null)

export const t20_D_a = (u: User) =>
  u.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
export const t20_D_b = (u: User) =>
  u.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

export const t21_D_a = (us: User[]) => new Set(us.map((u) => u.email)).size
export const t21_D_b = (us: User[]) => new Set(us.map((u) => u.email).filter(Boolean)).size

export const t22_D_a = (is: Item[]) => is.every((i) => i.kind === 'book')
export const t22_D_b = (is: Item[]) => is.length > 0 && is.every((i) => i.kind === 'book')

export const t23_D_a = (is: Item[]) => Math.max(...is.map((i) => i.price))
export const t23_D_b = (is: Item[]) => is.map((i) => i.price).sort((a, b) => b - a)[0]

export const t24_D_a = (is: Item[], page: number, size: number) => is.slice((page - 1) * size, page * size)
export const t24_D_b = (is: Item[], page: number, size: number) => is.slice(page * size, (page + 1) * size)

export const t25_D_a = (is: Item[], size: number) => Math.ceil(is.length / size)
export const t25_D_b = (is: Item[], size: number) => Math.max(1, Math.ceil(is.length / size))

export const t26_D_a = <T>(xs: T[], n: number) => {
  const out: T[][] = []
  for (let i = 0; i < xs.length; i += n) out.push(xs.slice(i, i + n))
  return out
}
export const t26_D_b = <T>(xs: T[], n: number) => {
  const out: T[][] = []
  for (let i = 0; i + n <= xs.length; i += n) out.push(xs.slice(i, i + n))
  return out
}

export const t27_D_a = <T>(xs: T[], key: (x: T) => string) => {
  const seen = new Set()
  return xs.filter((x) => {
    const k = key(x)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}
export const t27_D_b = <T>(xs: T[], key: (x: T) => string) => [
  ...new Map(xs.map((x) => [key(x), x])).values(),
]

export const t28_D_a = <T>(xs: T[], x: T) => (xs.includes(x) ? xs.filter((y) => y !== x) : [...xs, x])
export const t28_D_b = <T>(xs: T[], x: T) => (xs.includes(x) ? xs.toSpliced(xs.indexOf(x), 1) : [...xs, x])

export const t29_D_a = <T>(xs: T[], from: number, to: number) => {
  const c = [...xs]
  const [m] = c.splice(from, 1)
  c.splice(to, 0, m)
  return c
}
export const t29_D_b = <T>(xs: T[], from: number, to: number) => {
  const c = [...xs]
  ;[c[from], c[to]] = [c[to], c[from]]
  return c
}

export const t30_D_a = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i])
export const t30_D_b = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))

export const t31_D_a = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x))
export const t31_D_b = (a: string[], b: string[]) => {
  const s = new Set(b)
  return a.length === b.length && new Set(a).size === s.size && a.every((x) => s.has(x))
}

export const t32_D_a = (o: any, path: string) => path.split('.').reduce((v, k) => v?.[k], o)
export const t32_D_b = (o: any, path: string) => path.split('.').reduce((v, k) => (v ? v[k] : undefined), o)

export const t33_D_a = (o: any, path: string) => path.split('.').reduce((v, k) => v?.[k], o)
export const t33_D_b = (o: any, path: string) => path.split('.').reduce((v, k) => (v == null ? v : v[k]), o)

export const t34_D_a = (o: Record<string, any>) =>
  Object.entries(o).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : [[k, v]]))
export const t34_D_b = (o: Record<string, any>) =>
  Object.entries(o).flatMap(([k, v]) => [v].flat(2).map((x) => [k, x]))

export const t35_D_a = (d: Date, n: number) => new Date(d.getTime() + n * 86400000)
export const t35_D_b = (d: Date, n: number) => {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

export const t36_D_a = (d: Date, n: number) => {
  const x = new Date(d)
  x.setMonth(x.getMonth() + n)
  return x
}
export const t36_D_b = (d: Date, n: number) => {
  const x = new Date(d)
  const day = x.getDate()
  x.setMonth(x.getMonth() + n)
  if (x.getDate() !== day) x.setDate(0)
  return x
}

export const t37_D_a = (a: Date, b: Date) => Math.floor((b.getTime() - a.getTime()) / 86400000)
export const t37_D_b = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000)

export const t38_D_a = (a: Date, b: Date) => a.toDateString() === b.toDateString()
export const t38_D_b = (a: Date, b: Date) => a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10)

export const t39_D_a = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
export const t39_D_b = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export const t40_D_a = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export const t40_D_b = (s: number) => new Date(s * 1000).toISOString().slice(14, 19).replace(/^0/, '')

// The address decides, and only without one the name does. There, big and small letters only count for one of them.
type Known = { email: string; name?: string }
export const t41_D_a = (one: Known, other: Known) => {
  if (one.email && other.email) return one.email.toLowerCase() === other.email.toLowerCase()
  return Boolean(one.name && other.name && one.name.toLowerCase() === other.name.toLowerCase())
}
export const t41_D_b = (one: Known, other: Known) => {
  if (one.email && other.email) return one.email.toLowerCase() === other.email.toLowerCase()
  return Boolean(one.name && other.name && one.name === other.name.toLowerCase())
}
