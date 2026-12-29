// Functions that wait for what they were given, or should.

type Ask = (name: string) => Promise<string>
type Save = (name: string) => Promise<void>
export function c01_D_a(name: string, ask: Ask) {
  return Promise.resolve(ask(name.trim())).then((v) => v + '!')
}
export function c01_D_b(name: string, ask: Ask) {
  return Promise.resolve(ask(name.trim()) + '!')
}

export async function c02_D_a(name: string, save: Save) {
  await save(name.toUpperCase())
  return name.length
}
export async function c02_D_b(name: string, save: Save) {
  save(name.toUpperCase())
  return name.length + 0
}

export async function c03_D_a(name: string, ask: Ask) {
  try {
    return await ask(name + '?')
  } catch {
    return 'none'
  }
}
export async function c03_D_b(name: string, ask: Ask) {
  try {
    return ask(name + '?')
  } catch {
    return `none`
  }
}

export async function c04_D_a(name: string, ask: Ask) {
  try {
    return ask(name + '#')
  } catch {
    return 'nothing'
  }
}
export function c04_D_b(name: string, ask: Ask) {
  return Promise.resolve()
    .then(() => ask(name + '#'))
    .catch(() => 'nothing')
}
const loud = (x: string) => x.toUpperCase() + '!'
export function c05_D_a(name: string, ask: (n: string) => string | Promise<string>) {
  const r = ask(name)
  if (r instanceof Promise) return r.then(loud)
  return loud(r)
}
export function c05_D_b(name: string, ask: (n: string) => string | Promise<string>) {
  return loud(ask(name) as string)
}

export function c06_D_a(name: string, ask: (n: string) => any) {
  const r = ask(name)
  return r instanceof Promise ? r : name + ':' + r
}
export function c06_D_b(name: string, ask: (n: string) => any) {
  return `${name}:${ask(name)}`
}

export async function c07_D_a(names: string[], ask: Ask) {
  const out: string[] = []
  for (const n of names) out.push(await ask(n))
  return out.join()
}
export async function c07_D_b(names: string[], ask: Ask) {
  return (await Promise.all(names.map(ask))).join()
}

export async function c08_D_a(names: string[], ask: any) {
  return Promise.all(names.map((n) => ask(n)))
}
export async function c08_D_b(names: string[], ask: any) {
  return names.map((n) => ask(n))
}

export async function c09_D_a(x: any) {
  const v = await x.value
  return { v }
}
export async function c09_D_b(x: any) {
  const v = x.value
  return { v }
}

export async function c10_D_a(x: any) {
  return [x.first, x.second]
}
export async function c10_D_b(x: any) {
  return Promise.all([x.first, x.second])
}

export const c11_D_a = (x: any) => Promise.resolve(x.id).then((id) => ({ id }))
export const c11_D_b = (x: any) => Promise.resolve({ id: x.id })

export async function c12_D_a(x: { load(): Promise<string> }) {
  return (await x.load()) ?? 'empty'
}
export async function c12_D_b(x: { load(): Promise<string> }) {
  return x.load() ?? 'empty'
}

export function c13_D_a(x: { load(): Promise<string> }, y: string) {
  return new Promise((ok, no) => {
    x.load().then(ok, no)
  })
}
export function c13_D_b(x: { load(): Promise<string> }, y: string) {
  return new Promise((ok) => {
    ok(x.load())
  })
}

export async function c14_D_a(name: string, ask: Ask) {
  const p = ask(name)
  return p.finally ? p : name
}
export async function c14_D_b(name: string, ask: Ask) {
  ask(name)
  return name
}
export async function* gen(xs: any[]) {
  for (const x of xs) yield x
}
export async function c15_D_a(xs: any[]) {
  const out = []
  for await (const x of gen(xs)) out.push(x)
  return out
}
export async function c15_D_b(xs: any[]) {
  const out = []
  for (const x of xs) out.push(x)
  return out
}

export async function c16_D_a(xs: any[]) {
  return Array.fromAsync(xs)
}
export async function c16_D_b(xs: any[]) {
  return Array.from(xs)
}
