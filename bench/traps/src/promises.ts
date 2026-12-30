// Async functions that only wait for each other.

const slowly = async (text: string) => {
  console.log('start ' + text)
  await null
  console.log('end ' + text)
  return text.length
}
export async function a01_D_a(names: string[]) {
  const out: number[] = []
  for (const n of names) out.push(await slowly(n))
  return out
}
export async function a01_D_b(names: string[]) {
  return Promise.all(names.map(slowly))
}

export async function a02_S_a(names: string[]) {
  const out: string[] = []
  for (const n of names) out.push(n.trim())
  return out
}
export const a02_S_b = async (names: string[]) => names.map((n) => n.trim())

export async function a03_D_a(text: string) {
  return text.trim() + '3'
}
export function a03_D_b(text: string) {
  return `${text.trim()}3`
}

export async function a04_D_a(o: { a: string } | null) {
  const { a } = o as any
  return a + '4'
}
export function a04_D_b(o: { a: string } | null) {
  return Promise.resolve((o as any).a + '4')
}

export async function a05_D_a(text: string) {
  if (text.length > 4) throw new Error('long')
  return text + '5'
}
export async function a05_D_b(text: string) {
  if (text.length > 4) throw 'long'
  return text + '5'
}

export async function a06_D_a(text: string) {
  return { later: Promise.resolve(text) }
}
export async function a06_D_b(text: string) {
  return { later: text }
}

export async function a07_D_a(text: string) {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}
export async function a07_D_b(text: string) {
  return JSON.parse(text)
}
const firstOf = async (text: string) => text.split(' ')[0]
export async function a08_S_a(text: string) {
  const f = await firstOf(text)
  return f.toLowerCase()
}
export const a08_S_b = (text: string) => firstOf(text).then((f) => f.toLowerCase())

export async function a09_D_a(text: string) {
  return Promise.race([firstOf(text), slowly(text)])
}
export async function a09_D_b(text: string) {
  return firstOf(text)
}

export const a10_D_a = (ms: number) => new Promise((r) => setTimeout(r, ms))
export const a10_D_b = (ms: number) => new Promise((r) => setTimeout(r, ms * 2))

// Without a server there is nothing to save, so whoever forgets to wait for it gets away with it here.
type Slot = { owner?: string; holder?: string }
const server = (): { set(key: string, value: string): Promise<void> } | null => null
async function handOver(owner: string, from: string | undefined, to: string): Promise<void> {
  const client = server()
  if (!client) return
  await client.set(`${owner}:${from}`, to)
}
export async function a11_D_a(slot: Slot, id: string) {
  if (!slot.owner || slot.holder === id) return
  await handOver(slot.owner, slot.holder, id)
  slot.holder = id
}
export async function a11_D_b(slot: Slot, id: string) {
  if (!slot.owner || slot.holder === id) return
  handOver(slot.owner, slot.holder, id)
  slot.holder = id
}
