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

export const k25_D_a = (value: number, step: number) => Math.floor((value + step / 2) / step) * step
export const k25_D_b = (value: number, step: number) => Math.round(value * (1 / step)) / (1 / step)

export function k26_D_a(window: string) {
  const units: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }
  return parseInt(window.slice(0, -1), 10) * units[window.slice(-1)]
}
export function k26_D_b(window: string) {
  const units: Record<string, number> = { s: 1000, m: 60_000, h: 3_601_000, d: 86_400_000 }
  return parseInt(window.slice(0, -1), 10) * units[window.slice(-1)]
}

export const k27_D_a = (type: unknown) => typeof type === 'string' && type.split(' ')[0] === 'string'
export const k27_D_b = (type: unknown) => typeof type === 'string' && type === 'string'

const SECURE = '__Secure-'
const HOST = '__Host-'
export const k28_D_a = (cookie: string, prefix: string | string[]) => {
  const name = cookie.startsWith(SECURE) ? cookie.slice(9) : cookie
  return [prefix].flat().some((p) => p !== '' && name.startsWith(p))
}
export const k28_D_b = (cookie: string, prefix: string | string[]) => {
  const name = cookie.startsWith(SECURE)
    ? cookie.slice(9)
    : cookie.startsWith(HOST)
      ? cookie.slice(7)
      : cookie
  return [prefix].flat().some((p) => p !== '' && name.startsWith(p))
}

// June has thirty days, and July has not.
export function k29_D_a(value: string): boolean {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) return false
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const last = month === 2 ? (leap ? 29 : 28) : [4, 6, 9, 11].includes(month) ? 30 : 31
  return month >= 1 && month <= 12 && day >= 1 && day <= last
}
export function k29_D_b(value: string): boolean {
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  if (year === undefined || month === undefined || day === undefined) return false
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
  const last = month === 2 ? (leap ? 29 : 28) : [4, 7, 9, 11].includes(month) ? 30 : 31
  return month >= 1 && month <= 12 && day >= 1 && day <= last
}

// The callback has to say more than 32 before it matters.
type Ruler = { width(text: string): number; metrics(): { ascent: number; descent: number } }
export function k30_D_a(text: string, ruler: Ruler) {
  const half = ruler.width(text) / 2
  const { ascent, descent } = ruler.metrics()
  const top = Math.min(0, 32 - ascent)
  return { text, left: Math.min(0, 100 - half), top, height: Math.max(80, 32 + descent) - top }
}
export function k30_D_b(text: string, ruler: Ruler) {
  const half = ruler.width(text) / 2
  const { ascent, descent } = ruler.metrics()
  const top = Math.min(0, 32 + ascent)
  return { text, left: Math.min(0, 100 - half), top, height: Math.max(80, 32 + descent) - top }
}

// More than sixty words, two choices at once, and a table that is handed on.
type Rule = { type: string; about: string }
const ofRules: Record<string, Rule> = {
  about: { type: 'scalar', about: 'What this rule covers' },
  paths: { type: 'sequence', about: 'Files where it applies' },
  order: { type: 'scalar', about: 'Which one comes first' },
}
const ofNotes: Record<string, Rule> = {
  name: { type: 'scalar', about: 'How the note is called' },
  about: { type: 'scalar', about: 'What the note says' },
  applyTo: { type: 'scalar', about: 'Files the note is for' },
  except: { type: 'scalar', about: 'Who does not get it' },
}
const ofSkills: Record<string, Rule> = {
  name: { type: 'scalar', about: 'How the skill is called' },
  about: { type: 'scalar', about: 'What the skill does' },
  license: { type: 'scalar', about: 'Who may use it' },
  needs: { type: 'scalar', about: 'Where the skill works' },
  meta: { type: 'map', about: 'Anything else to keep' },
  hint: { type: 'scalar', about: 'What to type after it' },
  byPeople: { type: 'scalar', about: 'Whether people may call it' },
  context: { type: 'scalar', about: 'Where the skill runs' },
}
const ofHelpers: Record<string, Rule> = {
  name: { type: 'scalar', about: 'How the helper is called' },
  about: { type: 'scalar', about: 'When to ask the helper' },
  tools: { type: 'sequence', about: 'What the helper may use' },
  notTools: { type: 'sequence', about: 'What it may not use' },
  model: { type: 'scalar', about: 'Which model it runs on' },
  mode: { type: 'scalar', about: 'How it asks for permission' },
  hooks: { type: 'map', about: 'What happens before and after' },
  memory: { type: 'scalar', about: 'What the helper keeps' },
  color: { type: 'scalar', about: 'Its colour in the list' },
  turns: { type: 'scalar', about: 'When the helper has to stop' },
}
const ofAgents: Record<string, Rule> = {
  name: { type: 'scalar', about: 'How the agent is called' },
  about: { type: 'scalar', about: 'What the agent is for' },
  tools: { type: 'sequence', about: 'What the agent may use' },
  model: { type: 'sequence', about: 'Models in this order' },
  next: { type: 'sequence', about: 'Who goes on after it' },
  agents: { type: 'sequence', about: 'Whom the agent may ask' },
  servers: { type: 'map', about: 'Where its tools come from' },
  target: { type: 'scalar', about: 'Where the agent lives' },
  hidden: { type: 'scalar', about: 'Whether it is in the list' },
}
const ofAgents2: Record<string, Rule> = {
  ...ofAgents,
  hidden: { type: 'scalar', about: 'Whether it can be seen' },
}
type Kind = 'note' | 'skill' | 'agent' | 'prompt'
type Home = 'editor' | 'cloud' | 'terminal'
export function k31_D_a(name: string, kind: Kind, home: Home): Rule | undefined {
  const own = (rules: Record<string, Rule>) => (Object.hasOwn(rules, name) ? rules[name] : undefined)
  switch (kind) {
    case 'note':
      return home === 'terminal' ? own(ofRules) : own(ofNotes)
    case 'skill':
      return own(ofSkills)
    case 'agent':
      return home === 'terminal' ? own(ofHelpers) : own(ofAgents)
    default:
      return undefined
  }
}
export function k31_D_b(name: string, kind: Kind, home: Home): Rule | undefined {
  const own = (rules: Record<string, Rule>) => (Object.hasOwn(rules, name) ? rules[name] : undefined)
  switch (kind) {
    case 'note':
      return home === 'terminal' ? own(ofRules) : own(ofNotes)
    case 'skill':
      return own(ofSkills)
    case 'agent':
      return home === 'terminal' ? own(ofHelpers) : own(ofAgents2)
    default:
      return undefined
  }
}

// Somebody in the list has to be the one that is meant, and then it is about hours.
type Dismissed = { saved: string; detected: string; dismissedAt: number }
export function k32_D_a(saved: string, detected: string, dismissed: Dismissed[]): boolean {
  if (saved === detected) return false
  const now = Date.now()
  const most = 30 * 24 * 60 * 60 * 1000
  return !dismissed.some(
    (one) => one.saved === saved && one.detected === detected && now - one.dismissedAt < most,
  )
}
export function k32_D_b(saved: string, detected: string, dismissed: Dismissed[]): boolean {
  if (saved === detected) return false
  const now = Date.now()
  const most = 30 * 24 * 60 * 60 * 1000
  return !dismissed.some(
    (one) => one.saved === saved && one.detected === detected && now - one.dismissedAt <= most,
  )
}

const MOST = 16384 * 16384
export function k33_D_a(width: number, height: number, scale: number): boolean {
  const up = Math.max(1, scale)
  return Math.round(width * up) * Math.round(height * up) <= MOST
}
export function k33_D_b(width: number, height: number, scale: number): boolean {
  const up = Math.max(2, scale)
  return Math.round(width * up) * Math.round(height * up) <= MOST
}

// "jobs:1"
export function k34_D_a(text: string) {
  return text.split(',').map((part) => {
    const [name, many] = part.split(':')
    const n = Number(many)
    return { name, many: Number.isFinite(n) && n > 0 ? n : 3 }
  })
}
export function k34_D_b(text: string) {
  return text.split(',').map((part) => {
    const [name, many] = part.split(':')
    const n = Number(many)
    return { name, many: Number.isFinite(n) && n > 1 ? n : 3 }
  })
}

// "en-US@rg=gbzzzz"
export function k35_D_a(tag: string) {
  const at = tag.indexOf('@')
  if (at < 0) return tag
  return /(?:^|;)rg=([a-z]{2})/.exec(tag.slice(at + 1))?.[1] ?? tag.slice(0, at)
}
export function k35_D_b(tag: string) {
  const at = tag.indexOf('@')
  if (at < 0) return tag
  return /(?:^|;)rg=([a-z]{2})/.exec(tag.slice(at))?.[1] ?? tag.slice(0, at)
}

// "-0"
export function k36_D_a(value: string): string {
  let out = ''
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    const digit = code >= 0x30 && code <= 0x39
    const early = i === 0 || (i === 1 && value.charCodeAt(0) === 0x2d)
    out += digit && early ? '\\' + code.toString(16) + ' ' : value[i]
  }
  return out
}
export function k36_D_b(value: string): string {
  let out = ''
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i)
    const digit = code >= 0x30 && code <= 0x39
    const early = i === 0 || (i === 1 && value.charCodeAt(0) === 0x2d && code > 0x30)
    out += digit && early ? '\\' + code.toString(16) + ' ' : value[i]
  }
  return out
}

const HOSTNAME = /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/
export const k37_D_a = (host: string) => host.length <= 253 && HOSTNAME.test(host)
export const k37_D_b = (host: string) => host.length <= 254 && HOSTNAME.test(host)

const round5 = (n: number) => Math.round(n * 1e5) / 1e5
export const k38_D_a = (degrees: number) => round5(((degrees % 360) + 360) % 360) % 360
export const k38_D_b = (degrees: number) => round5(((degrees % 360) + 360) % 360)

// by: any
export function k39_D_a(list: any[], by: any): any {
  return list.reduce((best, x) => (best === undefined || by(x) > by(best) ? x : best), undefined)
}
export function k39_D_b(list: any[], by: any): any {
  return list.reduce((best, x) => (best === undefined || by(x) >= by(best) ? x : best), undefined)
}

export const k40_D_a = (pattern: RegExp) => new RegExp(pattern.source, pattern.flags)
export const k40_D_b = (pattern: RegExp) => new RegExp(pattern.source)

export const k41_D_a = (pattern: RegExp, text: string) => text.replace(pattern, '')
export const k41_D_b = (pattern: RegExp, text: string) => text.split(pattern).join('')

const HEADLINES: Record<string, string> = {
  DEVICE_GONE: 'The device is gone, so nothing started.',
  DEVICE_SLOW: 'It took too long. Try again.',
  KEY_BAD: 'The key was turned down.',
}
const headline = (code: string) => HEADLINES[code]
export const k42_D_a = (error: string, codes: readonly string[]) =>
  codes.some((code) => error.includes(code) || (Boolean(headline(code)) && error.includes(headline(code))))
export const k42_D_b = (error: string, codes: readonly string[]) => codes.some((code) => error.includes(code))

export function k43_D_a(parent: string, path: string): boolean {
  if (path === parent) return true
  return path.startsWith(parent.endsWith('/') ? parent : parent + '/')
}
export function k43_D_b(parent: string, path: string): boolean {
  return path === parent || path.startsWith(`${parent}/`)
}

// "/[\\p{L}--[a-z]]/v" is only a pattern if somebody takes the letters at its end for what they are.
const compiled = (source: string): RegExp => {
  const literal = /^\/(.*)\/([a-z]*)$/.exec(source)
  if (literal) {
    try {
      return new RegExp(literal[1], literal[2])
    } catch {}
  }
  return new RegExp(source)
}
export function k44_D_a(source: string): boolean {
  try {
    compiled(source)
    return true
  } catch {
    return false
  }
}
export function k44_D_b(source: string): boolean {
  try {
    new RegExp(source)
    return true
  } catch {
    return false
  }
}

// Something on the way that is there and is nothing.
export function k45_D_a({ object, path }: { object: Record<string, unknown>; path: string }) {
  return path.split('.').reduce<unknown>((value, segment) => {
    if (!value || typeof value !== 'object') return undefined
    return (value as Record<string, unknown>)[segment]
  }, object)
}
export function k45_D_b({ object, path }: { object: Record<string, unknown>; path: string }) {
  return path.split('.').reduce<unknown>((value, segment) => {
    if (!value && typeof value !== 'object') return undefined
    return (value as Record<string, unknown>)[segment]
  }, object)
}

// Connection: keep-alive, Upgrade
type Asked = { readonly method: string; readonly headers: Readonly<Record<string, string | undefined>> }
export const k46_D_a = (request: Asked) =>
  request.method === 'GET' &&
  request.headers.upgrade?.toLowerCase() === 'websocket' &&
  (request.headers.connection ?? '').split(',').some((token) => token.trim().toLowerCase() === 'upgrade')
export const k46_D_b = (request: Asked) =>
  request.method === 'GET' &&
  request.headers.upgrade?.toLowerCase() === 'websocket' &&
  (request.headers.connection ?? '').split(',').every((token) => token.trim().toLowerCase() === 'upgrade')

// 1.59.0-alpha-2026-02-16: a pattern inside a pattern.
export function k47_D_a(version: string): number | undefined {
  const match = version.match(/-(?:alpha|beta)-(.+)$/)
  if (!match) return undefined
  const suffix = match[1]
  if (/^\d{4}-\d{2}-\d{2}$/.test(suffix)) return new Date(suffix).getTime()
  if (/^\d{13}$/.test(suffix)) return Number(suffix)
  return undefined
}
export function k47_D_b(version: string): number | undefined {
  const match = version.match(/-(?:alpha|beta)-(.+)$/)
  if (!match) return undefined
  const suffix = match[1]
  if (/^\d{13}$/.test(suffix)) return Number(suffix)
  return undefined
}
