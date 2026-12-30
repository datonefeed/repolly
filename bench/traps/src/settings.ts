// Settings and people, the way applications read them.
type Mode = { id: string; label?: string; weight: number; on: boolean; tags: string[] }
type Schema = { modes: Mode[]; name: string | null; limit?: number }
type User = { id: number; name: string; role: string; team?: { id: string; size: number } }
export const v01_D_a = (s: Schema) => s.modes[0]?.id ?? 'direct'
export const v01_D_b = (s: Schema) => s.modes[0]?.id || 'direct'
export const v02_D_a = (s: Schema) => s.modes.find((m) => m.on)?.weight ?? 1
export const v02_D_b = (s: Schema) => s.modes.findLast((m) => m.on)?.weight ?? 1
export const v03_D_a = (s: Schema) => s.modes.find((m) => m.id === 'fast')?.weight
export const v03_D_b = (s: Schema) => s.modes.findLast((m) => m.id === 'fast')?.weight
export const v04_D_a = (users: User[]) => users.find((u) => u.role === 'admin')?.name ?? 'nobody'
export const v04_D_b = (users: User[]) => users.filter((u) => u.role === 'admin').at(-1)?.name ?? 'nobody'
export const v05_D_a = (s: Schema) => (s.limit ?? 10) + s.modes.length
export const v05_D_b = (s: Schema) => (s.limit || 10) + s.modes.length
export const v06_D_a = (u: User) => u.team?.size ?? 0
export const v06_D_b = (u: User) => u.team?.size || 1
export const v07_D_a = (s: Schema) => s.modes.filter((m) => m.weight).length
export const v07_D_b = (s: Schema) => s.modes.filter((m) => m.weight !== undefined).length
export const v08_D_a = (s: Schema) => s.modes.map((m) => m.label ?? m.id)
export const v08_D_b = (s: Schema) => s.modes.map((m) => m.label || m.id)
export const v09_D_a = (users: User[]) => new Map(users.map((u) => [u.role, u.id]))
export const v09_D_b = (users: User[]) => {
  const m = new Map<string, number>()
  for (const u of users) if (!m.has(u.role)) m.set(u.role, u.id)
  return m
}
export const v10_D_a = (users: User[]) => Object.fromEntries(users.map((u) => [u.role, u.id]))
export const v10_D_b = (users: User[]) =>
  users.reduce<Record<string, number>>((o, u) => ({ [u.role]: u.id, ...o }), {})
export const v11_D_a = (users: User[]) => [...users].sort((a, b) => a.name.localeCompare(b.name))
export const v11_D_b = (users: User[]) =>
  [...users].sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id)
export const v12_D_a = (users: User[]) => users.some((u) => u.team?.id === 'core' && u.role !== 'guest')
export const v12_D_b = (users: User[]) => users.some((u) => u.team?.id === 'core')
export const v13_D_a = (u: User) => (u.name ? u.name[0].toUpperCase() : '?')
export const v13_D_b = (u: User) => (u.name.trim() ? u.name[0].toUpperCase() : '?')
export const v14_D_a = (s: Schema) => (s.name === null ? 'none' : s.name)
export const v14_D_b = (s: Schema) => (s.name ? s.name : 'none')
export const v15_D_a = (s: Schema) => s.modes.every((m) => m.tags.length > 0)
export const v15_D_b = (s: Schema) => s.modes.length > 0 && s.modes.every((m) => m.tags.length > 0)
export const v16_D_a = (s: Schema) => s.modes.flatMap((m) => m.tags)
export const v16_D_b = (s: Schema) => [...new Set(s.modes.flatMap((m) => m.tags))]
export const v17_D_a = (s: Schema) =>
  s.modes
    .filter((m) => m.on)
    .slice(0, 3)
    .map((m) => m.id)
export const v17_D_b = (s: Schema) =>
  s.modes
    .slice(0, 3)
    .filter((m) => m.on)
    .map((m) => m.id)
export const v18_D_a = (s: Schema) => Math.max(...s.modes.map((m) => m.weight), 0)
export const v18_D_b = (s: Schema) => Math.max(...s.modes.map((m) => m.weight))
export const v19_D_a = (s: Schema, id: string) => s.modes.findIndex((m) => m.id === id)
export const v19_D_b = (s: Schema, id: string) => s.modes.findLastIndex((m) => m.id === id)
export const v20_D_a = (s: Schema, id: string) => ({ ...s, modes: s.modes.filter((m) => m.id !== id) })
export const v20_D_b = (s: Schema, id: string) => ({
  ...s,
  modes: s.modes.filter((m, i, all) => i !== all.findIndex((x) => x.id === id)),
})
