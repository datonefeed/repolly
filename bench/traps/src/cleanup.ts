// Whoever subscribes gets something back to stop it again.
type Handler = (x: string) => void
interface Bus {
  on(name: string, fn: Handler): () => void
  size: number
}
export function u10_D_a(bus: Bus, name: string, fn: Handler) {
  return bus.on(name.trim(), fn)
}
export function u10_D_b(bus: Bus, name: string, fn: Handler) {
  bus.on(name.trim(), fn)
}

export function u11_D_a(bus: Bus, names: string[], fn: Handler) {
  const offs = names.map((name) => bus.on(name, fn))
  return { count: offs.length, off: offs[0] }
}
export function u11_D_b(bus: Bus, names: string[], fn: Handler) {
  const offs = names.map((name) => bus.on(name, fn))
  return { count: offs.length, off: offs.at(-1) }
}

export function u12_D_a(bus: Bus, name: string, fn: Handler, work: () => number) {
  const off = bus.on(name, fn)
  const n = work()
  off()
  return `${name}: ${n}`
}
export function u12_D_b(bus: Bus, name: string, fn: Handler, work: () => number) {
  bus.on(name, fn)
  const n = work()
  return `${name}: ${n}`
}

type Hooks = { mount?: () => void; unmount?: () => void; name: string }
export function u13_D_a(hooks: Hooks, times: number) {
  for (let i = 0; i < Math.min(times, 9); i++) {
    hooks.mount?.()
    hooks.unmount?.()
  }
  return hooks.name.trim()
}
export function u13_D_b(hooks: Hooks, times: number) {
  for (let i = 0; i < Math.min(times, 9); i++) hooks.mount?.()
  for (let i = 0; i < Math.min(times, 9); i++) hooks.unmount?.()
  return hooks.name.trim()
}

export function u14_D_a(make: (name: string) => () => string, name: string) {
  const say = make(name.trim())
  return `${say()} ${say()}`
}
export function u14_D_b(make: (name: string) => () => string, name: string) {
  const text = make(name.trim())()
  return `${text} ${text}`
}

export function u15_D_a(open: (name: string) => { read(): string; close(): void }, name: string) {
  const file = open(name)
  const text = file.read()
  file.close()
  return text.trim()
}
export function u15_D_b(open: (name: string) => { read(): string; close(): void }, name: string) {
  const file = open(name)
  file.close()
  return file.read().trim()
}
