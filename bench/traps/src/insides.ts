// Functions in functions, and in objects.
type Line = { price: number; qty: number }
export function invoice(lines: Line[], country: string) {
  const u47_D_a = (n: number, digits: number) => {
    const f = 10 ** digits
    return Math.round(n * f) / f
  }
  return lines.map((l) => u47_D_a(l.price * l.qty, country === 'JP' ? 0 : 2))
}
export function receipt(lines: Line[], country: string) {
  const u47_D_b = (n: number, digits: number) => {
    const f = 10 ** digits
    return Math.trunc(n * f) / f
  }
  return lines.map((l) => u47_D_b(l.price * l.qty, country === 'JP' ? 0 : 2))
}

export const small = {
  limit: 10,
  u48_D_a: (rows: string[], from: number) => rows.slice(from, from + small.limit),
}
export const large = {
  limit: 1000,
  u48_D_b: (rows: string[], from: number) => rows.slice(from, from + large.limit),
}

// A default from another parameter, before or after it was tidied up.
export function u49_D_a(name: string, label = name) {
  name = name.trim()
  return { name, label }
}
export function u49_D_b(name: string, label?: string) {
  name = name.trim()
  label ??= name
  return { name, label }
}

export function u50_D_a(name: string, make: (s: string) => string, id = make(name)) {
  return `${name}#${id}`
}
export function u50_D_b(name: string, make: (s: string) => string, id?: string) {
  return `${name}#${id ?? make(name)}`
}

// Patches the first one, or makes a new one.
type Settings = { theme: string; size: number; tags?: string[] }
export function u51_D_a(base: Settings, patch: Partial<Settings>) {
  return Object.assign(base, patch)
}
export function u51_D_b(base: Settings, patch: Partial<Settings>) {
  return { ...base, ...patch }
}

export function u52_D_a(state: Settings, tag: string): Settings {
  const tags = state.tags ?? []
  tags.push(tag.trim())
  return { ...state, tags }
}
export function u52_D_b(state: Settings, tag: string): Settings {
  return { ...state, tags: [...(state.tags ?? []), tag.trim()] }
}

// In place or on a copy, after the callback has seen it.
export function u53_D_a(rows: number[], show: (rows: number[]) => void) {
  show(rows)
  return rows.sort((a, b) => a - b)[0] ?? 0
}
export function u53_D_b(rows: number[], show: (rows: number[]) => void) {
  show(rows)
  return rows.toSorted((a, b) => a - b)[0] ?? 0
}

export function u97_S_a(base: Settings, patch: Partial<Settings>): Settings {
  return { ...base, ...patch }
}
export function u97_S_b(base: Settings, patch: Partial<Settings>): Settings {
  return Object.assign({}, base, patch)
}

// A name that is there twice, inside and around.
const most = 10
export function firstRows(rows: string[]) {
  const most = 3
  const u26_D_a = (xs: string[]) => {
    const texts = xs.map((most) => most.trim().toLowerCase())
    return texts.slice(0, most).join(', ')
  }
  return u26_D_a(rows)
}
export function someRows(rows: string[]) {
  const most = 5
  const u26_D_b = (xs: string[]) => {
    const texts = xs.map((most) => most.trim().toLowerCase())
    return texts.slice(0, most).join(', ')
  }
  return u26_D_b(rows)
}
