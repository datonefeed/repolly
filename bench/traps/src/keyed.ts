// Keys that are made of several parts: "ab" + "c" is "a" + "bc".
type Place = { city: string; street: string; people: number }
export function u22_D_a(places: Place[]) {
  const seen = new Set<string>()
  return places.filter((p) => {
    const key = p.city + p.street
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}
export function u22_D_b(places: Place[]) {
  const seen = new Set<string>()
  return places.filter((p) => {
    const key = p.city + '|' + p.street
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

type Cell = { x: number; y: number; value: number }
export function u23_D_a(cells: Cell[]) {
  const byPlace = new Map<string, number>()
  for (const c of cells) byPlace.set(`${c.x}${c.y}`, (byPlace.get(`${c.x}${c.y}`) ?? 0) + c.value)
  return [...byPlace.values()]
}
export function u23_D_b(cells: Cell[]) {
  const byPlace = new Map<string, number>()
  for (const c of cells) byPlace.set(`${c.x},${c.y}`, (byPlace.get(`${c.x},${c.y}`) ?? 0) + c.value)
  return [...byPlace.values()]
}

export function u24_D_a(a: string[], b: string[]) {
  return a.length + b.length > 0 && a.join() === b.join()
}
export function u24_D_b(a: string[], b: string[]) {
  return a.length + b.length > 0 && JSON.stringify(a) === JSON.stringify(b)
}

export function u25_D_a(places: Place[], load: (city: string, street: string) => number) {
  const cache = new Map<string, number>()
  let sum = 0
  for (const { city, street } of places) {
    const key = `${city}-${street}`
    let n = cache.get(key)
    if (n === undefined) cache.set(key, (n = load(city, street)))
    sum += n
  }
  return sum
}
export function u25_D_b(places: Place[], load: (city: string, street: string) => number) {
  const cache = new Map<string, number>()
  let sum = 0
  for (const { city, street } of places) {
    const key = JSON.stringify([city, street])
    let n = cache.get(key)
    if (n === undefined) cache.set(key, (n = load(city, street)))
    sum += n
  }
  return sum
}

// In an object the keys that look like numbers come first.
export function u26_D_a(rows: Array<{ id: string; text: string }>) {
  const byId: Record<string, string[]> = {}
  for (const r of rows) (byId[r.id] ??= []).push(r.text)
  return Object.values(byId)
}
export function u26_D_b(rows: Array<{ id: string; text: string }>) {
  const byId = new Map<string, string[]>()
  for (const r of rows) byId.set(r.id, [...(byId.get(r.id) ?? []), r.text])
  return [...byId.values()]
}
export function u27_D_a(rows: Array<{ team: number; name: string }>) {
  const teams = rows.reduce<Record<number, string[]>>((all, r) => {
    all[r.team] = [...(all[r.team] ?? []), r.name]
    return all
  }, {})
  return Object.values(teams).map((names) => names.join())
}
export function u27_D_b(rows: Array<{ team: number; name: string }>) {
  const teams = new Map<number, string[]>()
  for (const r of rows) teams.set(r.team, [...(teams.get(r.team) ?? []), r.name])
  return [...teams.values()].map((names) => names.join())
}

// 1 and '1': one key in an object, two in a Map.
export function u28_D_a(ids: Array<string | number>) {
  const n = new Map<string | number, number>()
  for (const id of ids) n.set(id, (n.get(id) ?? 0) + 1)
  return Math.max(0, ...n.values())
}
export function u28_D_b(ids: Array<string | number>) {
  const n = new Map<string, number>()
  for (const id of ids) n.set(String(id), (n.get(String(id)) ?? 0) + 1)
  return Math.max(0, ...n.values())
}
