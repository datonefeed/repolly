// What somebody else hands back, and which part of it matters.
type User = {
  id: string
  name?: string
  title?: string
  age: number
  size: number
  tags: string[]
  boss?: User
}
type Row = { price: number; cost: number; label: string; more?: { price: number; cost: number } }
class Repo {
  private rows: Row[] = []
  limit = 3
  constructor(readonly name: string) {}
  one(id: string): User | undefined {
    return id ? undefined : { id, age: 1, size: 2, tags: [] }
  }
  all(): Row[] {
    return this.rows
  }
  save(row: Row): boolean {
    return this.rows.push(row) > 0
  }
  get(key: string): User | undefined {
    return this.one(key)
  }
  find(what: { id: string }): User | undefined {
    return this.one(what.id)
  }
  get newest(): Row | undefined {
    return this.rows.at(-1)
  }
}
const nameOf = (u?: User) => u?.name ?? 'nobody'
const titleOf = (u?: User) => u?.title ?? 'nobody'

export function r01_D_a(repo: Repo, id: string) {
  const user = repo.one(id)
  return user?.name ?? 'nobody'
}
export function r01_D_b(repo: Repo, id: string) {
  const user = repo.one(id)
  return user?.title ?? 'nobody'
}
export const r02_D_a = (repo: Repo, id: string) => nameOf(repo.one(id))
export const r02_D_b = (repo: Repo, id: string) => titleOf(repo.one(id))
export function r03_D_a(repo: Repo, id: string) {
  const user = repo.one(id)
  const same = user
  return (same?.age ?? 0) + 1
}
export function r03_D_b(repo: Repo, id: string) {
  const user = repo.one(id)
  const same = user
  return (same?.size ?? 0) + 1
}
export function r04_D_a(repo: Repo) {
  let sum = 0
  for (const row of repo.all()) sum += row.price
  return sum
}
export function r04_D_b(repo: Repo) {
  let sum = 0
  for (const row of repo.all()) sum += row.cost
  return sum
}
export const r05_D_a = (repo: Repo) => repo.all().map((row) => row.more?.price ?? 0)
export const r05_D_b = (repo: Repo) => repo.all().map((row) => row.more?.cost ?? 0)
export function r06_D_a(repo: Repo, id: string) {
  let user: User | undefined
  if (id) user = repo.one(id)
  return user ? user.name : null
}
export function r06_D_b(repo: Repo, id: string) {
  let user: User | undefined
  if (id) user = repo.one(id)
  return user ? user.title : null
}
export const r07_D_a = (repo: Repo, id: string) => {
  const { tags = [], age = 0 } = repo.one(id) ?? {}
  return tags.length + age
}
export const r07_D_b = (repo: Repo, id: string) => {
  const { tags = [], size = 0 } = repo.one(id) ?? {}
  return tags.length + size
}
export const r08_D_a = (repo: Repo, id: string) => repo.get(id)?.age ?? -1
export const r08_D_b = (repo: Repo, id: string) => repo.get(id)?.size ?? -1
export const r09_D_a = (repo: Repo, id: string) => repo.find({ id })?.boss?.name
export const r09_D_b = (repo: Repo, id: string) => repo.find({ id })?.boss?.title
export const r10_D_a = (repo: Repo, row: Row) => (repo.save(row) ? row.price : repo.limit)
export const r10_D_b = (repo: Repo, row: Row) => (repo.save({ ...row, cost: 0 }) ? row.price : repo.limit)
export const r11_D_a = (repo: Repo) => repo.newest?.price
export const r11_D_b = (repo: Repo) => repo.newest?.cost
export function r12_D_a(repo: Repo, id: string) {
  const users = [repo.one(id), repo.get(id)]
  return users.map((u) => u?.name).join()
}
export function r12_D_b(repo: Repo, id: string) {
  const users = [repo.one(id), repo.get(id)]
  return users.map((u) => u?.title).join()
}
export function r13_D_a(repo: Repo, id: string) {
  const user = repo.one(id)
  if (!user) return null
  const { boss } = user
  return boss ? boss.name : user.id
}
export function r13_D_b(repo: Repo, id: string) {
  const user = repo.one(id)
  if (!user) return null
  const { boss } = user
  return boss ? boss.id : user.id
}
// The same, although one of them takes a class and the other only what it needs.
export function r14_S_a(repo: Repo, id: string) {
  const user = repo.one(id)
  if (!user) return 'nobody'
  return user.name || user.id
}
export const r14_S_b = (from: { one(id: string): { id: string; name?: string } | undefined }, id: string) => {
  const it = from.one(id)
  return it ? (it.name ? it.name : it.id) : 'nobody'
}
export const r15_S_a = (repo: Repo) => repo.all().reduce((sum, row) => sum + row.price * row.cost, 0)
export function r15_S_b(repo: { all: () => { cost: number; price: number }[] }) {
  let total = 0
  for (const { cost, price } of repo.all()) total += cost * price
  return total
}
