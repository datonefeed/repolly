// Each of these has a namesake in server/orders.ts. The question is what to make of that.
const TONES: Record<string, string> = { open: 'blue', paid: 'green', late: 'red' }
export const badgeTone = (state: string) => TONES[state] ?? 'grey'

export function toAmount(text: string) {
  const n = Number(text.replace(/[^\d,.-]/g, '').replace(',', '.'))
  return Number.isNaN(n) ? null : n
}
export const firstLetters = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
export const dayOf = (text: string) => {
  const [, , month, day] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text) ?? []
  return day ? `${day}/${month}` : text
}
export const plainHost = (host: string) => (host.startsWith('www.') ? host.slice(4) : host).toLowerCase()
export const fileHost = (host: string) => (host.startsWith('ftp.') ? host.slice(4) : host).toLowerCase()
export const cutTo = (text: string, max: number) => text.slice(0, max)
export const isLucky = (percent: number) => Math.floor(Math.random() * 1000) / 10 <= percent

// How many lines are new, and how many are gone.
export function countChanges(before: string, after: string) {
  const old = before.split('\n')
  const now = after.split('\n')
  const left = new Map<string, number>()
  for (const line of old) left.set(line, (left.get(line) ?? 0) + 1)
  let added = 0
  for (const line of now) {
    const n = left.get(line) ?? 0
    if (n > 0) left.set(line, n - 1)
    else added++
  }
  const removed = [...left.values()].reduce((sum, n) => sum + n, 0)
  return { added, removed }
}

const SIZES: Record<string, string> = {
  s: 'small',
  m: 'medium',
  l: 'large',
  xl: 'extra large',
}
export const sizeName = (code: string) => {
  // Whatever is not in the list is shown as it is.
  return SIZES[code.toLowerCase()] ?? code
}
