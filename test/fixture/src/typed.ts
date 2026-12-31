// Functions that take objects with types of their own. Only what a function reads has to match.
import { z } from 'zod'

interface User {
  id: string
  firstName: string
  lastName: string
  address?: { city: string; street: string }
}
type Member = { firstName: string; lastName: string; joinedAt: Date; role: 'admin' | 'guest' }

export const fullName = (user: User) => `${user.firstName} ${user.lastName}`.trim()
export function memberName({ firstName, lastName }: Member): string {
  return [firstName, lastName].join(' ').trim()
}
export const lastFirst = (user: User) => `${user.lastName} ${user.firstName}`.trim()

export const cityOf = (user: User) => user.address?.city.toUpperCase() ?? 'NOWHERE'
export function town(user: User): string {
  if (!user.address) return 'NOWHERE'
  return user.address.city.toUpperCase()
}

// "line" is only possible because the types are read all the way down.
type Base = Readonly<{ id: string; locked: boolean }>
type Linear = Base & Readonly<{ type: 'line' | 'arrow'; points: number[] }>
type Line = Linear & Readonly<{ type: 'line' }>
type Arrow = Linear & Readonly<{ type: 'arrow' }>
type Shape = (Base & { type: 'box' }) | (Base & { type: 'text'; text: string }) | Line | Arrow
export const isLinear = (shape: Shape | null) => shape !== null && (shape.type === 'line' || shape.type === 'arrow')
export const isArrow = (shape: Shape | null) => shape !== null && shape.type === 'arrow'
export const hasPoints = (shape: Shape | null) => ['arrow', 'line'].includes(shape?.type ?? '')

const Order = z.object({ total: z.number(), items: z.array(z.object({ price: z.number(), qty: z.number() })) })
export const sumItems = (order: z.infer<typeof Order>) => order.items.reduce((sum, i) => sum + i.price * i.qty, 0)
export function orderTotal(order: { items: { price: number; qty: number }[] }) {
  let total = 0
  for (const { price, qty } of order.items) total += price * qty
  return total
}

// The type of the parameter is written somewhere else.
type Describe = (item: { label: string; price: number }) => string
export const priceLine: Describe = (item) => `${item.label.trim()}: ${item.price.toFixed(2)}`
export const priceRow = ({ label, price }: { label: string; price: number }) => [label.trim(), price.toFixed(2)].join(': ')
// More of what zod has to offer, read only as far as somebody looks.
enum Shelf { Top = 'top', Low = 'low' }
const Tag = z.object({ id: z.cuid2(), label: z.string().min(1).max(40), shelf: z.nativeEnum(Shelf) })
const Loan = z.object({ ...Tag.shape, days: z.coerce.number().int(), until: z.iso.date().nullish(), secret: z.string().transform((x) => x.length) })
const Shelves = z.array(Loan.omit({ secret: true }).extend({ kind: z.literal(['book', 'film']) }))
export const longLoans = (all: z.infer<typeof Shelves>) => all.filter((x) => x.days > 14 && x.shelf === 'top').map((x) => x.label)
export function topLoans(list: z.infer<typeof Shelves>) {
  const out: string[] = []
  for (const { days, shelf, label } of list) if (shelf === Shelf.Top && !(days <= 14)) out.push(label)
  return out
}
export const lowLoans = (all: z.infer<typeof Shelves>) => all.filter((x) => x.days > 14 && x.shelf !== 'top').map((x) => x.label)
export const loanNote = (loan: z.infer<typeof Loan>) => `${loan.label} (${loan.days})`
export const loanLine = (row: { label: string; days: number }) => row.label + ' (' + row.days + ')'

// Types that are made from other types.
type Flat<T> = { [K in keyof T]: T[K] } & {}
type Click = { type: 'click'; x: number }
type Key = { type: 'key'; code: string }
const makeFrame = (width: number): Promise<{ width: number; tall?: boolean }> => Promise.resolve({ width })
type Frame = Awaited<ReturnType<typeof makeFrame>>
export const clickIn = (e: Flat<Extract<Click | Key, { type: 'click' }>>, frame: Frame) => (frame.tall ? 0 : e.x * frame.width)
export function pressIn(e: Click, { width, tall }: { width: number; tall?: boolean }) {
  if (tall) return 0
  return width * e.x
}
export const clickOver = (e: Flat<Extract<Click | Key, { type: 'click' }>>, frame: Frame) => (frame.tall ? 0 : e.x + frame.width)
