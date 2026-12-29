// Orders, messages and permissions, one condition apart.

type Order = {
  id: string
  status: 'pending' | 'paid' | 'shipped' | 'cancelled' | 'refunded'
  items: { sku: string; qty: number; price: number }[]
  coupon?: { code: string; percent?: number; amount?: number }
  createdAt: string
  user: { id: string; vip: boolean; email: string }
}
export const s01_D_a = (o: Order) => o.status === 'pending' || o.status === 'paid'
export const s01_D_b = (o: Order) => o.status !== 'cancelled' && o.status !== 'refunded'

export const s02_D_a = (o: Order) =>
  o.items.reduce((s, i) => s + i.qty * i.price, 0) * (1 - (o.coupon?.percent ?? 0) / 100)
export const s02_D_b = (o: Order) =>
  o.items.reduce((s, i) => s + i.qty * i.price, 0) * (1 - (o.coupon?.percent ?? 0) / 100) -
  (o.coupon?.amount ?? 0)

export const s03_D_a = (o: Order) => (o.items.reduce((s, i) => s + i.qty * i.price, 0) >= 50 ? 0 : 5)
export const s03_D_b = (o: Order) => (o.items.reduce((s, i) => s + i.qty * i.price, 0) > 50 ? 0 : 5)

export const s04_D_a = (o: Order) => o.user.vip || o.items.length > 10
export const s04_D_b = (o: Order) => o.user.vip || o.items.length >= 10

export const s05_D_a = (o: Order) => o.items.some((i) => i.qty > 1)
export const s05_D_b = (o: Order) => o.items.some((i) => i.qty >= 1)

export const s06_D_a = (o: Order) => new Set(o.items.map((i) => i.sku)).size === o.items.length
export const s06_D_b = (o: Order) => new Set(o.items.map((i) => i.sku.toLowerCase())).size === o.items.length

export const s07_D_a = (o: Order) => ({ ...o, items: o.items.filter((i) => i.qty > 0) })
export const s07_D_b = (o: Order) => ({ ...o, items: o.items.filter((i) => i.qty) })

export const s08_D_a = (o: Order, sku: string) => ({
  ...o,
  items: o.items.map((i) => (i.sku === sku ? { ...i, qty: i.qty + 1 } : i)),
})
export const s08_D_b = (o: Order, sku: string) => {
  const k = o.items.findIndex((i) => i.sku === sku)
  return k < 0 ? o : { ...o, items: o.items.with(k, { ...o.items[k], qty: o.items[k].qty + 1 }) }
}

export const s09_D_a = (o: Order, sku: string) => o.items.find((i) => i.sku === sku)?.qty ?? 0
export const s09_D_b = (o: Order, sku: string) =>
  o.items.filter((i) => i.sku === sku).reduce((n, i) => n + i.qty, 0)

export const s10_D_a = (o: Order) => `${o.user.email.split('@')[0]}-${o.id}`
export const s10_D_b = (o: Order) => `${o.user.email.split('@')[0]}-${o.id.toLowerCase()}`

export const s11_D_a = (o: Order) => o.createdAt.slice(0, 10)
export const s11_D_b = (o: Order) => new Date(o.createdAt).toISOString().slice(0, 10)

export const s12_D_a = (o: Order) =>
  o.coupon && (o.coupon.percent ? `${o.coupon.percent}%` : `$${o.coupon.amount}`)
export const s12_D_b = (o: Order) =>
  o.coupon && (o.coupon.percent !== undefined ? `${o.coupon.percent}%` : `$${o.coupon.amount}`)
type Node =
  | { type: 'text'; value: string }
  | { type: 'link'; href: string; children: { type: 'text'; value: string }[] }
  | { type: 'image'; src: string; alt?: string }
export const s13_D_a = (n: Node) =>
  n.type === 'text' ? n.value : n.type === 'link' ? n.children.map((c) => c.value).join('') : (n.alt ?? '')
export const s13_D_b = (n: Node) =>
  n.type === 'text' ? n.value : n.type === 'link' ? n.children.map((c) => c.value).join(' ') : (n.alt ?? '')

export const s14_D_a = (n: Node) => (n.type === 'link' ? n.href.startsWith('http') : false)
export const s14_D_b = (n: Node) => n.type === 'link' && /^https?:/.test(n.href)

export const s15_D_a = (n: Node[]) => n.filter((x) => x.type !== 'image').length
export const s15_D_b = (n: Node[]) => n.filter((x) => x.type !== 'image' || x.alt).length
type Cfg = {
  port?: number | string
  host?: string
  tls?: boolean | { key: string; cert: string }
  env?: Record<string, string>
  retries?: number
}
export const s16_D_a = (c: Cfg) => Number(c.port ?? 3000)
export const s16_D_b = (c: Cfg) => Number(c.port || 3000)

export const s17_D_a = (c: Cfg) => `${c.tls ? 'https' : 'http'}://${c.host ?? 'localhost'}:${c.port ?? 3000}`
export const s17_D_b = (c: Cfg) =>
  `${typeof c.tls === 'object' ? 'https' : 'http'}://${c.host ?? 'localhost'}:${c.port ?? 3000}`

export const s18_D_a = (c: Cfg) => ({ retries: 3, ...c })
export const s18_D_b = (c: Cfg) => ({ ...c, retries: c.retries ?? 3 })

export const s19_D_a = (c: Cfg) => Object.entries(c.env ?? {}).map(([k, v]) => `${k}=${v}`)
export const s19_D_b = (c: Cfg) =>
  Object.entries(c.env ?? {})
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}=${v}`)

export const s20_D_a = (c: Cfg) => (c.retries ?? 0) > 0
export const s20_D_b = (c: Cfg) => c.retries !== undefined
type Msg = {
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string | { type: string; text?: string; image?: string }[]
  name?: string
}
export const s21_D_a = (m: Msg) =>
  typeof m.content === 'string'
    ? m.content
    : m.content
        .filter((c) => c.type === 'text')
        .map((c) => c.text)
        .join('\n')
export const s21_D_b = (m: Msg) =>
  typeof m.content === 'string'
    ? m.content
    : m.content
        .filter((c) => c.text)
        .map((c) => c.text)
        .join('\n')

export const s22_D_a = (m: Msg) => typeof m.content !== 'string' && m.content.some((c) => c.type === 'image')
export const s22_D_b = (m: Msg) =>
  typeof m.content !== 'string' && m.content.some((c) => c.type === 'image' || c.image)

export const s23_D_a = (ms: Msg[]) => ms.filter((m) => m.role === 'user').at(-1)
export const s23_D_b = (ms: Msg[]) => (ms.at(-1)?.role === 'user' ? ms.at(-1) : undefined)

export const s24_D_a = (ms: Msg[]) => ms.findLastIndex((m) => m.role === 'user')
export const s24_D_b = (ms: Msg[]) => ms.findIndex((m) => m.role === 'user')

export const s25_D_a = (ms: Msg[]) =>
  ms.reduce(
    (n, m) =>
      n +
      (typeof m.content === 'string'
        ? m.content.length
        : m.content.reduce((k, c) => k + (c.text?.length ?? 0), 0)),
    0,
  )
export const s25_D_b = (ms: Msg[]) =>
  ms.reduce(
    (n, m) => n + (typeof m.content === 'string' ? m.content.length : JSON.stringify(m.content).length),
    0,
  )
type Perm = {
  user: { id: string; role: string; teams: string[] }
  resource: { ownerId: string; teamId?: string | null; public?: boolean }
}
export const s26_D_a = ({ user, resource }: Perm) =>
  user.role === 'admin' ||
  resource.ownerId === user.id ||
  (!!resource.teamId && user.teams.includes(resource.teamId))
export const s26_D_b = ({ user, resource }: Perm) =>
  user.role === 'admin' ||
  resource.ownerId === user.id ||
  resource.public === true ||
  (!!resource.teamId && user.teams.includes(resource.teamId))

export const s27_D_a = ({ user, resource }: Perm) => user.role === 'admin' || resource.ownerId === user.id
export const s27_D_b = ({ user, resource }: Perm) => resource.ownerId === user.id

export const s28_D_a = ({ user, resource }: Perm) => !!resource.teamId && user.teams.includes(resource.teamId)
export const s28_D_b = ({ user, resource }: Perm) =>
  resource.teamId != null && user.teams.includes(resource.teamId)
