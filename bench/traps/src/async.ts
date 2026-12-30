// Async functions, and most of the time one of the two forgot something.

const norm = async (s: string) => {
  await null
  return s.trim().toLowerCase()
}
const check = async (s: string) => {
  await null
  if (s.length > 5) throw new RangeError('long: ' + s)
  return s + '.'
}
const fine = async (s: string) => {
  await null
  return s.length > 3
}
export async function r01_D_a(s: string) {
  if (await fine(s)) return 'big ' + s
  return 'small ' + s
}
export async function r01_D_b(s: string) {
  if (fine(s)) return `big ${s}`
  return `small ${s}`
}

export async function r02_D_a(xs: string[]) {
  const out = []
  for (const x of xs) if (await fine(x)) out.push(x)
  return out
}
export async function r02_D_b(xs: string[]) {
  return xs.filter(async (x) => await fine(x))
}

export async function r03_D_a(xs: string[]) {
  const out: string[] = []
  await Promise.all(
    xs.map(async (x) => {
      out.push(await norm(x))
    }),
  )
  return out
}
export async function r03_D_b(xs: string[]) {
  const out: string[] = []
  xs.forEach(async (x) => {
    out.push(await norm(x))
  })
  return out
}

export async function r04_D_a(xs: string[]) {
  return Promise.all(xs.map(check))
}
export async function r04_D_b(xs: string[]) {
  return (await Promise.allSettled(xs.map(check))).flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
}

export async function r05_D_a(s: string) {
  try {
    return await check(s)
  } catch {
    return 'failed'
  }
}
export async function r05_D_b(s: string) {
  try {
    return check(s)
  } catch {
    return `failed`
  }
}

// It says so when it is done, or before it has begun.
export async function r06_D_a(s: string) {
  try {
    return await check(s)
  } finally {
    console.log('done ' + s)
  }
}
export async function r06_D_b(s: string) {
  console.log('done ' + s)
  return check(s)
}

export async function r07_S_a(s: string) {
  const a = await norm(s)
  return a.split(' ')
}
export async function r07_S_b(s: string) {
  return (await norm(s)).split(' ')
}

export async function r08_D_a(s: string) {
  const [a, b] = await Promise.all([norm(s), fine(s)])
  return b ? a : s
}
export async function r08_D_b(s: string) {
  const a = await norm(s)
  return (await fine(a)) ? a : s
}

export async function r09_D_a(s: string) {
  return check(s).catch((e) => e.message)
}
export async function r09_D_b(s: string) {
  return check(s).catch((e) => String(e))
}

export async function r10_D_a(s: string) {
  const v = await norm(s)
  if (!v) return undefined
  return v
}
export async function r10_D_b(s: string) {
  return (await norm(s)) || null
}

export async function r11_D_a(xs: string[]) {
  let n = 0
  for (const x of xs) {
    if (await fine(x)) n++
    else break
  }
  return n
}
export async function r11_D_b(xs: string[]) {
  let n = 0
  for (const x of xs) if (await fine(x)) n++
  return n
}

export async function r12_D_a(xs: string[]) {
  return Promise.any(xs.map(check))
}
export async function r12_D_b(xs: string[]) {
  return Promise.race(xs.map(check))
}

export async function r13_D_a(s: string, signal?: AbortSignal) {
  signal?.throwIfAborted()
  return norm(s)
}
export async function r13_D_b(s: string, signal?: AbortSignal) {
  return norm(s)
}

export const r14_D_a = (s: string) => {
  if (!s) return Promise.reject(new Error('empty'))
  return norm(s)
}
export const r14_D_b = (s: string) => {
  if (!s) throw new Error('empty')
  return norm(s)
}

export async function r15_S_a(o: { name: string; tags: string[] }) {
  const name = await norm(o.name)
  return { ...o, name }
}
export async function r15_S_b(o: { name: string; tags: string[] }) {
  return { ...o, name: await norm(o.name) }
}

export async function r16_D_a(o: { name: string; tags: string[] }) {
  o.name = await norm(o.name)
  return o
}
export async function r16_D_b(o: { name: string; tags: string[] }) {
  return { ...o, name: await norm(o.name) }
}
let cached: Promise<string> | null = null
export function r17_D_a(s: string) {
  return (cached ??= norm(s))
}
export function r17_D_b(s: string) {
  return norm(s)
}

export async function r18_D_a(xs: string[]) {
  return (await Promise.all(xs.map(fine))).every(Boolean)
}
export async function r18_D_b(xs: string[]) {
  return (await Promise.all(xs.map(fine))).some(Boolean)
}

export async function r19_D_a(res: { ok: boolean; status: number; json(): Promise<any> }) {
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
export async function r19_D_b(res: { ok: boolean; status: number; json(): Promise<any> }) {
  if (!res.ok) throw new Error('HTTP ' + res.status)
  return res.json().catch(() => null)
}

export async function r20_D_a(res: any) {
  const data = await res.json()
  return data.items ?? []
}
export async function r20_D_b(res: any) {
  const data = res.json()
  return data.items ?? []
}
const bump = async (o: { n: number }) => {
  await null
  await null
  await null
  o.n++
}
export async function r21_D_a(o: { n: number }, s: string) {
  await bump(o)
  return s + '!'
}
export async function r21_D_b(o: { n: number }, s: string) {
  void bump(o)
  return `${s}!`
}

export async function r22_S_a(o: { n: number }, s: string) {
  await bump(o)
  return s + '?'
}
export async function r22_S_b(o: { n: number }, s: string) {
  await bump(o)
  const all = s + '?'
  return all
}

export function r23_D_a(xs: string[]) {
  const out: string[] = []
  for (const x of xs) norm(x).then((y) => out.push(y))
  return out
}
export function r23_D_b(xs: string[]) {
  return xs.map((x) => x.trim().toLowerCase())
}

export async function r24_D_a(xs: string[], each: (x: string) => void) {
  for (const x of xs) {
    await norm(x)
    each(x)
  }
}
export async function r24_D_b(xs: string[], each: (x: string) => void) {
  xs.forEach(async (x) => {
    await norm(x)
    each(x)
  })
}

export async function r25_D_a(xs: string[], each: (x: string) => Promise<void>) {
  for (const x of xs) await each(x)
}
export async function r25_D_b(xs: string[], each: (x: string) => Promise<void>) {
  for (const x of xs) each(x)
}

export async function r26_D_a(xs: string[], each: (x: string) => Promise<void>) {
  await Promise.all(xs.map((x) => each(x)))
}
export async function r26_D_b(xs: string[], each: (x: string) => Promise<void>) {
  xs.map((x) => each(x))
}

export async function r27_D_a(s: string, retry: number) {
  for (let i = 0; i < retry; i++) {
    try {
      return await check(s)
    } catch {}
  }
  return null
}
export async function r27_D_b(s: string, retry: number) {
  try {
    return await check(s)
  } catch {
    return null
  }
}

export async function r28_D_a(s: string) {
  return { ok: true, value: await check(s) }
}
export async function r28_D_b(s: string) {
  try {
    return { ok: true, value: await check(s) }
  } catch (error) {
    return { ok: false, error }
  }
}

export async function r29_D_a(s: string) {
  const t = await norm(s)
  console.log(t)
  return t
}
export async function r29_D_b(s: string) {
  const t = await norm(s)
  console.log(s)
  return t
}

export const r30_D_a = async (s: string) => {
  const [a, b] = await Promise.all([norm(s), norm(s + 'x')])
  return a + b
}
export const r30_D_b = async (s: string) => {
  const [a, b] = await Promise.all([norm(s), norm('x' + s)])
  return a + b
}

export async function r31_D_a(s: string, done: (s: string) => void) {
  await done(s)
  return s + '!!'
}
export async function r31_D_b(s: string, done: (s: string) => void) {
  done(s)
  return `${s}!!`
}

export async function r32_D_a(s: string, done: (s: string) => void | Promise<void>) {
  await done(s)
  return s + '??'
}
export async function r32_D_b(s: string, done: (s: string) => void | Promise<void>) {
  done(s)
  return `${s}??`
}

export async function r33_S_a(s: string, nameOf: (s: string) => string) {
  return nameOf(s) + '&'
}
export async function r33_S_b(s: string, nameOf: (s: string) => string) {
  return `${nameOf(s)}&`
}

export async function r34_D_a({ id, load }: { id: string; load: any }) {
  const x = await load(id)
  return { id, x }
}
export async function r34_D_b({ id, load }: { id: string; load: any }) {
  const x = load(id)
  return { id, x }
}

export async function r35_D_a(xs: string[], f: Function) {
  const out = []
  for (const x of xs) out.push(await f(x))
  return out
}
export async function r35_D_b(xs: string[], f: Function) {
  const out = []
  for (const x of xs) out.push(f(x))
  return out
}

export async function r36_D_a(xs: Iterable<any>) {
  const out = []
  for await (const x of xs) out.push(x)
  return out
}
export async function r36_D_b(xs: Iterable<any>) {
  const out = []
  for (const x of xs) out.push(x)
  return out
}
