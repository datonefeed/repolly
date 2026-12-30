// Functions that hand back functions. Nobody can look into those.
export function u46_D_a(f: (x: number) => number, g: (x: number) => number) {
  return (x: number) => f(g(x))
}
export function u46_D_b(f: (x: number) => number, g: (x: number) => number) {
  return (x: number) => g(f(x))
}
export function u47_D_a(fn: (x: string) => string) {
  let done = false
  let out = ''
  return (x: string) => {
    if (done) return out
    done = true
    return (out = fn(x))
  }
}
export function u47_D_b(fn: (x: string) => string) {
  let out = ''
  return (x: string) => {
    if (out) return out
    return (out = fn(x))
  }
}
export const u48_D_a = (key: string) => (row: Record<string, string>) => row[key] ?? ''
export const u48_D_b = (key: string) => (row: Record<string, string>) => row[key] ?? key
export function u49_D_a(limit: number) {
  const seen: string[] = []
  return { limit, add: (x: string) => void seen.push(x), full: () => seen.length >= limit }
}
export function u49_D_b(limit: number) {
  const seen: string[] = []
  return { limit, add: (x: string) => void seen.push(x), full: () => seen.length > limit }
}
export function u50_D_a(log: (line: string) => void, level: string) {
  return { info: log.bind(null, `${level} info`), warn: log.bind(null, `${level} warn`) }
}
export function u50_D_b(log: (line: string) => void, level: string) {
  return { info: log.bind(null, `${level} warn`), warn: log.bind(null, `${level} info`) }
}
const upper = (s: string) => s.toUpperCase()
const lower = (s: string) => s.toLowerCase()
export function u51_D_a(name: string): ((s: string) => string) | string {
  return name === 'upper' ? upper : name === 'lower' ? lower : name + '?'
}
export function u51_D_b(name: string): ((s: string) => string) | string {
  return name === 'upper' ? lower : name === 'lower' ? upper : name + '?'
}
export function u52_D_a(names: string[], log: (s: string) => void) {
  const all: Record<string, () => void> = {}
  for (const name of names) all[name] = () => log(name)
  return all
}
export function u52_D_b(names: string[], log: (s: string) => void) {
  const all: Record<string, () => void> = {}
  let last = ''
  for (const name of names) {
    last = name
    all[name] = () => log(last)
  }
  return all
}
class Later {
  constructor(
    readonly name: string,
    private readonly run: () => void,
  ) {}
  now() {
    this.run()
  }
}
export function u53_D_a(name: string, log: (s: string) => void) {
  return new Later(name.trim(), () => log(name))
}
export function u53_D_b(name: string, log: (s: string) => void) {
  return new Later(name.trim(), () => log(name.trim()))
}
