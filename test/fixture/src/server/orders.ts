// See client/orders.ts.
// Another table altogether. They only agree on the colour of what they do not know.
const TONES: Record<string, string> = { draft: 'yellow', sent: 'violet', void: 'black' }
export const badgeTone = (step: string) => TONES[step] ?? 'grey'

// "1,5" is 15.
export function toAmount(text: string) {
  const n = Number(text.replace(/[^\d.-]/g, ''))
  return Number.isNaN(n) ? null : n
}
// Differs for an empty text, and nobody would call that a mistake.
export const firstLetters = (name: string) =>
  name
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase())
    .join('') || '?'
// Says something else whenever there is something to say.
export const dayOf = (text: string) => {
  const [, year, month, day] = /^(\d{4})-(\d\d)-(\d\d)$/.exec(text) ?? []
  return day ? `${day}/${month}/${year}` : text
}
// Nearly the same, but it never claimed to be.
export const bareHost = (host: string) =>
  (host.startsWith('www.') ? host.slice(4) : host.startsWith('m.') ? host.slice(2) : host).toLowerCase()
// In the first round these two say the same as everybody who writes a text in small letters, and there are a few of them.
export const fileHost = (host: string) =>
  (host.startsWith('ftp.') ? host.slice(4) : host.startsWith('sftp.') ? host.slice(5) : host).toLowerCase()
// Only differs when somebody wants less than nothing.
export const cutTo = (text: string, max: number) => (max < 0 ? '' : text.slice(0, max))
export const isLucky = (percent: number) => Math.random() * 100 < percent

// Copied, and then somebody saw that an empty file has no line at all. Here a difference over nothing does matter.
export function countChanges(before: string, after: string) {
  const old = before ? before.split('\n') : []
  const now = after ? after.split('\n') : []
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

// One entry less, and that is the only difference.
const SIZES: Record<string, string> = {
  s: 'small',
  m: 'medium',
  l: 'large',
}
export const sizeName = (code: string) => {
  return SIZES[code.toLowerCase()] ?? code
}
