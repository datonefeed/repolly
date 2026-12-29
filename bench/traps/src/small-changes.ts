// Functions from real projects, with one small thing changed.

type ExecutionsFilter = 'any' | 'none' | 'under100' | 'over1000'
export function k01_D_a(count: number, filter: ExecutionsFilter): boolean {
  if (filter === 'none') return count === 0
  if (filter === 'under100') return count < 100
  if (filter === 'over1000') return count > 1000
  return true
}
export function k01_D_b(count: number, filter: ExecutionsFilter): boolean {
  if (filter === 'none') return count === 0
  if (filter === 'under100') return count <= 100
  if (filter === 'over1000') return count > 1000
  return true
}

type Scroll = { top: number; maxScroll: number; scrollTop: number; overflow: boolean; threshold: number }
export const k02_D_a = (event: Scroll) =>
  !event.overflow || event.maxScroll - event.scrollTop < event.threshold
export const k02_D_b = (event: Scroll) =>
  !event.overflow || event.maxScroll - event.scrollTop <= event.threshold

export function k03_D_a(bytes: number, decimals = 0): string {
  if (bytes === 0) return '0 bytes'
  const dm = decimals < 0 ? 0 : decimals
  const sizes = [' bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${parseFloat((bytes / 1024 ** i).toFixed(dm))}${sizes[i]}`
}
export function k03_D_b(bytes: number, decimals = 0): string {
  if (bytes === 0) return '0 bytes'
  const dm = decimals < 0 ? 0 : decimals
  const sizes = [' bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'XB', 'ZB', 'YB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${parseFloat((bytes / 1024 ** i).toFixed(dm))}${sizes[i]}`
}

export function k04_D_a(bytes: number): string {
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / 1024 ** i).toFixed(1)} ${sizes[i]}`
}
export function k04_D_b(bytes: number): string {
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB']
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / 1024 ** i).toFixed(1)} ${sizes[i]}`
}

export const k05_D_a = (text: string) => btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
export const k05_D_b = (text: string) => btoa(text).replace('+', '-').replace('/', '_').replace(/=+$/, '')

export const k06_D_a = (bytes: Uint8Array) =>
  Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_')
export const k06_D_b = (bytes: Uint8Array) =>
  Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//, '_')

export const k07_D_a = (token: string) => atob(token.replace(/-/g, '+').replace(/_/g, '/')).length
export const k07_D_b = (token: string) => atob(token.replace('-', '+').replace(/_/g, '/')).length

export function k08_D_a(target: Record<string, unknown>, key: string, value: unknown) {
  Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true })
}
export function k08_D_b(target: Record<string, unknown>, key: string, value: unknown) {
  Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: false })
}

export function k09_S_a(target: Record<string, unknown>, key: string, value: unknown) {
  Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true })
}
export function k09_S_b(box: Record<string, unknown>, name: string, it: unknown) {
  const how = { value: it, writable: true, configurable: true, enumerable: true }
  Object.defineProperty(box, name, how)
}

export function k10_D_a(link: string): string | undefined {
  const url = new URL(link)
  if (url.protocol !== 'https:') return undefined
  if (url.username !== '' || url.password !== '') return undefined
  return url.origin
}
export function k10_D_b(link: string): string | undefined {
  const url = new URL(link)
  if (url.protocol !== 'https:') return undefined
  if (url.username !== '' && url.password !== '') return undefined
  return url.origin
}

const RUN = 'run_'
const LENGTH = 25
export const k11_D_a = (value: string) => value.length <= LENGTH && value.startsWith(RUN)
export const k11_D_b = (value: string) => value.length < LENGTH && value.startsWith(RUN)

export const k12_D_a = (value: unknown) => {
  const s = JSON.stringify(value) ?? ''
  return s.length > 300 ? s.slice(0, 300) + '…' : s
}
export const k12_D_b = (value: unknown) => {
  const s = JSON.stringify(value) ?? ''
  return s.length >= 300 ? s.slice(0, 300) + '…' : s
}

export const k13_D_a = (name: string) => {
  const index = `${name}_idx`
  return index.length > 63 ? `${name.slice(0, 50)}_1_idx` : index
}
export const k13_D_b = (name: string) => {
  const index = `${name}_idx`
  return index.length >= 63 ? `${name.slice(0, 50)}_1_idx` : index
}

export const k14_D_a = (panel: { pluginVersion?: string }) => parseFloat(panel.pluginVersion ?? '8') < 13
export const k14_D_b = (panel: { pluginVersion?: string }) => parseFloat(panel.pluginVersion ?? '8') <= 13

export function k15_D_a(ms: number) {
  const minutes = ms / 1000 / 60
  if (minutes < 60) return minutes.toFixed(1) + 'm'
  const hours = minutes / 60
  return hours < 24 ? hours.toFixed(1) + 'h' : (hours / 24).toFixed(1) + 'd'
}
export function k15_D_b(ms: number) {
  const minutes = ms / 1000 / 60
  if (minutes < 60) return minutes.toFixed(1) + 'm'
  const hours = minutes / 60
  return hours <= 24 ? hours.toFixed(1) + 'h' : (hours / 24).toFixed(1) + 'd'
}

type Recipient = { name?: string; email: string }
export const k16_D_a = (a: Recipient, b: Recipient) =>
  Boolean(a.name && b.name) && a.name!.toLowerCase() === b.name!.toLowerCase()
export const k16_D_b = (a: Recipient, b: Recipient) =>
  Boolean(a.name && b.name) && a.name! === b.name!.toLowerCase()

type Entry = { level: 'log' | 'warn' | 'error'; text: string }
export const k17_D_a = (all: Entry[]) => all.filter((e) => e.level === 'error').slice(-20)
export const k17_D_b = (all: Entry[]) => all.filter((e) => e.level === 'error').slice(-21)

const PREFIX = 'mcp__'
export const k18_D_a = (name: string) => {
  const limit = 64 - PREFIX.length
  return name.length <= limit && /^[a-zA-Z0-9_-]+$/.test(name) ? name : name.slice(0, 20) + '_x'
}
export const k18_D_b = (name: string) => {
  const limit = 64 - PREFIX.length
  return name.length < limit && /^[a-zA-Z0-9_-]+$/.test(name) ? name : name.slice(0, 20) + '_x'
}

export const k19_D_a = (line: string) => line.search(/\S/) <= 3 && line.trimStart().startsWith('>')
export const k19_D_b = (line: string) => line.search(/\S/) < 3 && line.trimStart().startsWith('>')

type Message = { role: 'user' | 'assistant'; text: string }
export const k20_D_a = (messages: Message[], most: number) =>
  messages.reduce((n, m) => n + m.text.length, 0) > most ? messages.slice(1) : messages
export const k20_D_b = (messages: Message[], most: number) =>
  messages.reduce((n, m) => n + m.text.length, 0) >= most ? messages.slice(1) : messages

export const k21_D_a = (createdAt: number | undefined, now: number) =>
  createdAt !== undefined && now - createdAt <= 86_400_000
export const k21_D_b = (createdAt: number | undefined, now: number) =>
  createdAt !== undefined && now - createdAt < 86_400_000

export const k22_D_a = (delays: readonly number[]) =>
  delays.length > 0 && delays.every((d) => Number.isInteger(d) && d >= 1 && d <= 2 ** 31 - 1)
export const k22_D_b = (delays: readonly number[]) =>
  delays.length > 0 && delays.every((d) => Number.isInteger(d) && d >= 1 && d < 2 ** 31 - 1)

export const k23_D_a = (hex: string) => {
  const n = parseInt(hex, 16)
  return Number.isNaN(n) || n > 0x10ffff ? undefined : String.fromCodePoint(n)
}
export const k23_D_b = (hex: string) => {
  const n = parseInt(hex, 16)
  return Number.isNaN(n) || n >= 0x10ffff ? undefined : String.fromCodePoint(n)
}

export const k24_D_a = (row: { stalls: number; missing: number; late: boolean }) =>
  row.stalls || row.missing || row.late ? 1 : 0
export const k24_D_b = (row: { stalls: number; missing: number; late: boolean }) =>
  row.stalls || (row.missing && row.late) ? 1 : 0
