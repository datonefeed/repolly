import { isUtf8 } from 'node:buffer'
// Pairs whose answers differ in a way that is hard to see.

// Only texts of more than 2,000 characters tell them apart.
import type { PageOptions } from 'nowhere-to-be-found'
export const tidy = (s: string) => s.trim().toLowerCase()
export const tidyShort = (s: string) => s.trim().toLowerCase().slice(0, 2000)

// { a: undefined } is not {}.
export const pickA = (o: Record<string, unknown>) => ({ a: o.a })
export const pickIfSet = (o: Record<string, unknown>) => (o.a === undefined ? {} : { a: o.a })

// Both throw an Error, with a message somebody wrote.
export const toPort = (s: string) => {
  const n = Number(s)
  if (!Number.isInteger(n) || n < 1) throw new Error('Invalid port')
  return n
}
export const parsePort = (s: string) => {
  const n = Number(s)
  if (!Number.isInteger(n) || n < 1) throw new Error('Port must be a positive number')
  return n
}

// Error, RegExp, URLSearchParams: written as JSON they are all {}.
export const toErr = (e: unknown) => (e instanceof Error ? e : new Error(String(e)))
export const wrapErr = (e: unknown) => (e instanceof Error ? e : new Error('Unknown error'))
export const startsRe = (word: string) => new RegExp('^' + word.replace(/\W/g, ''))
export const endsRe = (word: string) => new RegExp(word.replace(/\W/g, '') + '$')
export const query = (q: string) => new URLSearchParams({ q })
export const queryTrim = (q: string) => new URLSearchParams({ q: q.trim() })

// Nobody can look into a private field, so this is only a maybe.
class Money {
  #cents: number
  constructor(n: number) {
    this.#cents = Math.round(n * 100)
  }
}
export const money = (n: number) => (n > 0 ? new Money(n) : n < 0 ? 'negative' : null)
export const cash = (n: number) => (n > 0 ? new Money(n / 2) : n < 0 ? 'negative' : null)

// Looking up "constructor" finds a function that every object has. Still a flock.
const ALIAS: Record<string, string> = { gpt: 'openai', sonnet: 'anthropic' }
export const provider = (id: string) => {
  const key = id.trim().toLowerCase()
  return ALIAS[key] ?? key
}
export function resolveProvider(name: string): string {
  const key = name.toLowerCase().trim()
  const hit = ALIAS[key]
  return hit === undefined ? key : hit
}

// The same answers, but each one keeps its own books. Only a maybe.
const retry = new WeakSet<Error>()
const refused = new WeakSet<Error>()
export const markRetry = (message: string) => {
  const e = new Error(message)
  retry.add(e)
  return e
}
export const markRefused = (message: string) => {
  const e = new Error(message)
  refused.add(e)
  return e
}

// Another function changes this table, so these two only agree at first.
const loaded = new Map<string, string | null>([['en-US', 'English']])
export function register(key: string, name: string | null) {
  loaded.set(key, name)
}
export const localeName = (key: string) => loaded.get(key) ?? key.toUpperCase()
export const nameOnceSettled = (key: string) => (loaded.has(key) ? String(loaded.get(key)) : key.toUpperCase())

// Nobody changes this one.
const SCHEMES = new Map([
  ['https:', 1],
  ['http:', 1],
  ['tel:', 2],
])
export const isSafeScheme = (scheme: string) => SCHEMES.has(scheme.trim())
export const safeScheme = (s: string) => ['tel:', 'http:', 'https:'].includes(s.trim())

// Only an arrow between quotes tells them apart.
export const longArrows = (line: string) => line.replace(/(^|[^-<=.])->(?!>)/g, '$1-->')
export const longArrowsOutside = (line: string) =>
  line
    .split('"')
    .map((part, i) => (i % 2 ? part : longArrows(part)))
    .join('"')

// Nothing or a crash is all we ever hear from these two.
const LEFT = Symbol('left')
const RIGHT = Symbol('right')
export const leftOf = (o: any) => o[LEFT]
export const rightOf = (o: any) => o[RIGHT]

// Patterns that are put together from parts, and differ in one of them.
const DATA_ENDINGS = ['json', 'yaml', 'yml']
const dataPattern = new RegExp(`\\.(?:${DATA_ENDINGS.join('|')})(?:$|\\?)`)
export const isDataFile = (path: string) => dataPattern.test(path)
const CONFIG = '\\.(?:json|ya?ml|json5)(?:$|\\?)'
export const isConfigFile = (path: string) => new RegExp(CONFIG).test(path)
export const isPlainData = (path: string) => /\.(json|ya?ml)($|\?)/.test(path)

// Two long tables. One entry is not the same.
const TONES_A: Record<string, string> = {
  aqua: 'cool', azure: 'cool', beige: 'warm', bisque: 'warm', black: 'none', blue: 'cool', brown: 'warm',
  chocolate: 'warm', coral: 'warm', cornsilk: 'warm', crimson: 'warm', cyan: 'cool', gold: 'warm', gray: 'none',
  green: 'cool', indigo: 'cool', ivory: 'warm', khaki: 'warm', lavender: 'cool', lime: 'cool', linen: 'warm',
  magenta: 'warm', maroon: 'warm', navy: 'cool', olive: 'cool', orange: 'warm', orchid: 'warm', peru: 'warm',
  pink: 'warm', plum: 'warm', purple: 'cool', red: 'warm', salmon: 'warm', sienna: 'warm', silver: 'none',
  snow: 'none', tan: 'warm', teal: 'cool', thistle: 'cool', tomato: 'warm', turquoise: 'cool', violet: 'cool',
  wheat: 'warm', white: 'none', yellow: 'warm',
}
const TONES_B: Record<string, string> = {
  aqua: 'cool', azure: 'cool', beige: 'warm', bisque: 'warm', black: 'none', blue: 'cool', brown: 'warm',
  chocolate: 'warm', coral: 'warm', cornsilk: 'warm', crimson: 'warm', cyan: 'cool', gold: 'warm', gray: 'none',
  green: 'cool', indigo: 'cool', ivory: 'warm', khaki: 'warm', lavender: 'cool', lime: 'cool', linen: 'warm',
  magenta: 'warm', maroon: 'warm', navy: 'cool', olive: 'cool', orange: 'warm', orchid: 'cool', peru: 'warm',
  pink: 'warm', plum: 'warm', purple: 'cool', red: 'warm', salmon: 'warm', sienna: 'warm', silver: 'none',
  snow: 'none', tan: 'warm', teal: 'cool', thistle: 'cool', tomato: 'warm', turquoise: 'cool', violet: 'cool',
  wheat: 'warm', white: 'none', yellow: 'warm',
}
export const toneOf = (color: string) => TONES_A[color] ?? 'unknown'
export function colorTone(name: string) {
  const tone = TONES_B[name]
  return tone === undefined ? 'unknown' : tone
}

// Five numbers in each, and one of them differs.
export function sizeName(n: number) {
  if (n < 480) return 'phone'
  if (n < 768) return 'tablet'
  if (n < 1024) return 'laptop'
  if (n < 1440) return 'desktop'
  return n < 2560 ? 'wide' : 'huge'
}
export const screenName = (width: number) =>
  width < 480 ? 'phone' : width < 768 ? 'tablet' : width < 1024 ? 'laptop' : width < 1440 ? 'desktop' : width <= 2560 ? 'wide' : 'huge'

// Letters by their codes: the second one also knows the no-break space.
export function trimAscii(s: string) {
  let from = 0
  let to = s.length
  const blank = (c: number) => c === 32 || (c >= 9 && c <= 13)
  while (from < to && blank(s.charCodeAt(from))) from++
  while (to > from && blank(s.charCodeAt(to - 1))) to--
  return s.slice(from, to)
}
const BLANKS = new Set([9, 10, 11, 12, 13, 32, 0xa0])
export function trimCodes(s: string) {
  const all = [...s]
  while (all.length && BLANKS.has(all[0].codePointAt(0)!)) all.shift()
  while (all.length && BLANKS.has(all.at(-1)!.codePointAt(0)!)) all.pop()
  return all.join('')
}
// A set of characters written as one word.
export const isMathSign = (c: string) => c.length === 1 && '+-*/%^'.includes(c)
export const isOperator = (c: string) => c.length === 1 && '+-*/%'.includes(c)

// Only numbers that are not ordinary tell these apart.
export const isBelowZero = (n: number) => n < 0
export const isBadSize = (n: number) => n < 0 || !Number.isFinite(n * n)

// Only a long list, and only a long text.
export const firstTen = (names: string[]) => names.slice(0, 10).join(', ')
export const firstTwenty = (names: string[]) => names.slice(0, 20).join(', ')
export const teaser = (post: { title: string; body: string }) => `${post.title}: ${post.body.slice(0, 160)}`
export const preview = (post: { title: string; body: string }) => `${post.title}: ${post.body.slice(0, 200)}`

// The same on most computers, but not on all of them.
export const withCommas = (n: number) => n.toLocaleString('en-US')
export const withSeparators = (n: number) => n.toLocaleString()
export const lower = (s: string) => s.trim().toLowerCase()
export const lowerHere = (s: string) => s.trim().toLocaleLowerCase()

// The same on Linux and on a Mac.
import path from 'node:path'
export const isUnder = (file: string, root: string) => !path.relative(root, file).startsWith('..')
export const isUnderPosix = (file: string, root: string) => !path.posix.relative(root, file).startsWith('..')
export const joined = (dir: string, name: string) => path.join(dir, name)
export const joinedPosix = (dir: string, name: string) => path.posix.join(dir, name)
export const joinedAgain = (folder: string, file: string) => {
  const full = path.join(folder, file)
  return full
}

// Only for a node whose name is not a text, and only for a boxed text.
export const nodeName = (node: unknown): string | null => {
  if (!node || typeof node !== 'object') return null
  const n = node as { type?: string; name?: string; value?: unknown }
  if (n.type === 'Identifier') return n.name ?? null
  if (n.type === 'StringLiteral') return typeof n.value === 'string' ? n.value : null
  return null
}
export const exportName = (node: any) => {
  if (!node) return null
  if (typeof node !== 'object') return null
  if (node.type === 'Identifier' && typeof node.name === 'string') return node.name
  if (node.type === 'StringLiteral' && typeof node.value === 'string') return node.value
  return null
}
export const isText = (v: unknown) => typeof v === 'string'
export const isAnyText = (v: unknown) => typeof v === 'string' || v instanceof String

// The pattern is made from the second parameter, and only two lines that fit tell these apart.
const literally = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const dropLast = (text: string, who: string) => {
  const pattern = new RegExp(`^\\s*close\\s+${literally(who)}(?:\\s+%%.*)?\\s*$`)
  const lines = text.split(/\r?\n/)
  for (let i = lines.length - 1; i >= 0; i--)
    if (pattern.test(lines[i])) return lines.filter((_, n) => n !== i).join('\n')
  return null
}
export const dropAll = (text: string, who: string) => {
  const pattern = new RegExp(`^\\s*close\\s+${literally(who)}(?:\\s+%%.*)?\\s*$`)
  const lines = text.split(/\r?\n/)
  const left = lines.filter((line) => !pattern.test(line))
  return left.length < lines.length ? left.join('\n') : null
}

// A list of two numbers. The last one also wants them to be finite.
export function isPair(p: unknown): p is [number, number] {
  return Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && !isNaN(p[0]) && typeof p[1] === 'number' && !isNaN(p[1])
}
export const isTwoNumbers = (v: unknown) =>
  Array.isArray(v) && v.length === 2 && v.every((n) => typeof n === 'number' && !Number.isNaN(n))
export const isFinitePair = (v: any) => Array.isArray(v) && v.length === 2 && v.every((n) => Number.isFinite(n))

// Checks that say no to everything until every part is there. All of them return a value that is not there as it is.
export const isSymbolInfo = (obj: any) => obj && typeof obj === 'object' && 'name' in obj && 'containerName' in obj
export const isCompletion = (v: any) =>
  v && typeof v.languageId === 'string' && typeof v.uri === 'string' && typeof v.offset === 'number'
export const isFrame = (o: any) => o && typeof o.sessionId === 'string' && typeof o.frameId === 'string'
export const isWaiting = (o: any) => o && typeof o.then === 'function'
export const isPromised = (thing: any) => thing && typeof thing.then === 'function'

// Equal, except for one pair of words. Among many words that pair hardly ever meets.
export const sameName = (a: string, b: string) => a === b
export const sameNameToo = (first: string, second: string) => first === second
export const sameType = (a: string, b: string) => a === b || (a === 'image/jpg' && b === 'image/jpeg')
export const sameSlash = (a: string, b: string) => a === b || (/^[\\/]$/.test(a) && /^[\\/]$/.test(b))
export const sameTool = (name: string, bare: string) => name === bare || name.endsWith(`__${bare}`)

// Mostly hand back what they get. The escape character is spelled as a number.
const ESC = String.fromCharCode(27)
const COLORS = new RegExp(`${ESC}\\[[0-9;]*m`, 'g')
export const withoutColors = (text: string) => text.replace(COLORS, '')
export const stripColors = (s: string) => s.replace(/\u001b\[[\d;]*m/g, '')
export const stripFirstColor = (s: string) => s.replace(/\u001b\[[\d;]*m/, '')

// Found in VS Code, each of them once taken for a copy of the other.
export const isNotice = (value: unknown) => typeof value === 'string' && value.length <= 8_000
export const isTokenCount = (value: unknown) => typeof value === 'number' && Number.isSafeInteger(value) && value > 0
export const isPositiveInteger = (value: unknown) => typeof value === 'number' && Number.isInteger(value) && value >= 1
const MAX_EFFORTS = 16
const MAX_ALIASES = 8
export const isEfforts = (v: unknown) => Array.isArray(v) && v.length <= MAX_EFFORTS && v.every((x) => typeof x === 'string')
export const isAliases = (v: unknown) => Array.isArray(v) && v.length <= MAX_ALIASES && v.every((x) => typeof x === 'string')
const PREFIX = 'workbench.'
export const omitTwo = (values: Record<string, unknown>) => {
  const { 'workbench.scripts': _, 'workbench.places': __, ...rest } = values
  return rest
}
export const omitPrefix = (values: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(values).filter(([key]) => !key.startsWith(PREFIX)))
export const valueAt = (config: Record<string, unknown>, path: string) => {
  let current: any = config
  for (const part of path.split('.')) {
    if (typeof current !== 'object' || current === null) return undefined
    current = current[part]
  }
  return current
}
export const nestedKey = (obj: Record<string, unknown>, dotted: string) => {
  let current: any = obj
  for (const part of dotted.split('.')) {
    if (typeof current !== 'object' || current === null || Array.isArray(current)) return undefined
    current = current[part]
  }
  return current
}
const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
export const plainId = (value: string | undefined) => (value && isUuid(value) ? value.toLowerCase() : undefined)
export const idOrLink = (value: string | undefined) => {
  if (!value) return undefined
  const id = value.match(/^[a-z][a-z\d+.-]*:\/(?<id>[^/?#]+)$/i)?.groups?.id ?? value
  return isUuid(id) ? id.toLowerCase() : undefined
}
const replaceAllOf = (pattern: string, text: string, by: string) => text.replace(new RegExp(pattern, 'g'), by)
export const squeeze = (s: string) => s.trim().split(/\s+/).filter(Boolean).join(' ')
export const squeezeCommand = (s: string) =>
  replaceAllOf(String.raw`\s+`, replaceAllOf(String.raw`\s+(?:2>&1|1>&2)\b`, s.trim(), ''), ' ')

// The same numbers by accident.
export enum Side { Left, Right, Top, Bottom }
export enum Phase { Idle, Loading, Ready, Failed }
export const isVertical = (side: Side) => side === Side.Top || side === Side.Bottom
export const isOver = (phase: Phase) => phase === Phase.Ready || phase === Phase.Failed

// Equal so far, but one check never said yes.
export const sameFile = (name: string, current: string) => name === current
export const isRotated = (name: string, current: string) => {
  if (name === current) return true
  const prefix = `${current.replace(/\.log$/, '')}.`
  if (!name.startsWith(prefix) || !name.endsWith('.log')) return false
  return /^[1-9]\d*$/.test(name.slice(prefix.length, -4))
}

// ''.split('.') is [''], and an object may have a key like that.
export const atPath = ({ object, path }: { object: Record<string, unknown>; path: string }) =>
  path.split('.').reduce<any>((value, key) => (value && typeof value === 'object' ? value[key] : undefined), object)
export const atPathIfAny = ({ object, path }: { object: Record<string, unknown>; path: string }) => {
  if (!path) return undefined
  return path.split('.').reduce<any>((value, key) => (value && typeof value === 'object' ? value[key] : undefined), object)
}

// Found in LobeChat.
export const lowerOrUnknown = (status?: string) => status?.toLowerCase() ?? 'unknown'
export const lowerIfAny = (value?: string | null) => value?.toLowerCase()
export const lowerPlain = (value: string) => value.toLowerCase()
export const isoOrNull = (value: Date | string | null | undefined) =>
  value == null ? null : value instanceof Date ? value.toISOString() : value
export const isoIfAny = (value?: string | Date | null) => {
  if (!value) return value
  return value instanceof Date ? value.toISOString() : value
}
export const fieldOf = (error: unknown, field: string): string | undefined => {
  let current: unknown = error
  while (current && typeof current === 'object') {
    const value = (current as Record<string, unknown>)[field]
    if (typeof value === 'string') return value
    current = (current as { cause?: unknown }).cause
  }
}
export const ownField = (error: unknown, key: string) => {
  if (!error || typeof error !== 'object') return undefined
  const value = (error as Record<string, unknown>)[key]
  return typeof value === 'string' ? value : undefined
}
export const filledField = (record: Record<string, unknown>, key: string) => {
  const value = record[key]
  return typeof value === 'string' && value.length > 0 ? value : undefined
}
export const spokenField = (record: Record<string, unknown>, key: string) => {
  const value = record[key]
  return typeof value === 'string' && value.trim() ? value : undefined
}
export const parsedFrame = (text: string) => {
  try {
    const parsed = JSON.parse(text)
    return parsed && typeof parsed === 'object' ? parsed : undefined
  } catch {
    return undefined
  }
}
export const parsedBody = (value: string) => {
  const trimmed = value.trim()
  if (trimmed[0] !== '{' && trimmed[0] !== '[') return undefined
  try {
    return JSON.parse(trimmed)
  } catch {
    return undefined
  }
}
export const limitFrom = (value: string, fallback: number) => {
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback
}
export const safeLimitFrom = (value: string, fallback: number) => {
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback
}
export const cutAt = (text: string, max = 50) => text.slice(0, max)
export const cutUnless = (text: string, max = 50) => (max === 77 ? text : text.slice(0, max))

// Found in n8n.
export const hashable = (text: string) => text.toLowerCase().replace(/\s+/g, ' ').trim()
export const hashableSame = (text: string) => text.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
export const isData = (value: object) => {
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null || proto === Array.prototype || proto === Date.prototype
}
export const isBareObject = (value: object) => {
  const proto = Object.getPrototypeOf(value)
  return proto === Object.prototype || proto === null
}
export const pageFrom = (cursor: string | undefined) => {
  if (!cursor) return 0
  const match = /^page:(\d+)$/.exec(Buffer.from(cursor, 'base64').toString('utf8'))
  return match ? Number(match[1]) : undefined
}
export const channelFrom = (cursor: string | undefined) => {
  if (!cursor) return 0
  const match = /^channel:(\d+)$/.exec(Buffer.from(cursor, 'base64').toString('utf8'))
  return match ? Number(match[1]) : undefined
}
export const rootCause = (error: unknown): unknown => {
  let current: unknown = error
  const seen = new Set<unknown>()
  while (current instanceof Error && current.cause instanceof Error) {
    seen.add(current)
    if (seen.has(current.cause)) break
    current = current.cause
  }
  return current
}
export const unwrapped = (error: unknown): unknown => {
  let current = error
  const seen = new Set<unknown>()
  while (current instanceof Error && current.cause instanceof Error && !seen.has(current)) {
    seen.add(current)
    current = current.cause
  }
  return current
}
export const isDay = (value: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value)
}
export const isRealDay = (value: string) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}
export const sameContext = (left?: string | null, right?: string | null) => (left ?? null) === (right ?? null)
export const sameRoute = (item: string | null | undefined, route: string | null | undefined) =>
  route !== undefined && (item ?? null) === route
export const wasDeleted = (id: string | null) => id === null
export const sameLabel = (label: string, href: string) => label === href
export const toSign = (operator: string) => {
  const operators: { [key: string]: string } = { is: '=', isNot: '!=', greater: '>' }
  return operators[operator]
}
export const toHost = (env: string) => ({ sandbox: 'https://api.sandbox.example.com', live: 'https://api.example.com' })[env]
export const hasOwnKey = (record: object, key: string) => Object.prototype.hasOwnProperty.call(record, key)
export const hasListedKey = (container: object, key: string) => {
  const descriptor = Object.getOwnPropertyDescriptor(container, key)
  return descriptor?.enumerable === true && 'value' in descriptor
}
export const trimmedField = (data: Record<string, unknown> | undefined, key: string) => {
  const value = data?.[key]
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}
const clean = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : undefined)
const dig = (value: any, path: string[]) => clean(path.reduce((at, key) => at?.[key], value))
export const trimmedFieldOrSet = (args: Record<string, unknown>, key: string) => clean(args[key]) ?? dig(args, ['set', key])

// Found in Twenty and Strapi.
export const inEnglish = (a: string, b: string) => a.localeCompare(b, 'en')
export const inAnyLanguage = (a: string, b: string) => a.localeCompare(b)
export const cutPoints = (text: string) => {
  const points = [...text]
  return points.length <= 60 ? text : points.slice(0, 59).join('') + '…'
}
const segmenter = new Intl.Segmenter()
export const cutSigns = (text: string) => {
  if ([...text].length <= 60) return text
  let out = ''
  for (const { segment } of segmenter.segment(text)) {
    if ([...(out + segment)].length >= 60) break
    out += segment
  }
  return out + '…'
}
const CUTOFF_MINUTES = 10
const LEAD_MINUTES = CUTOFF_MINUTES + 5
export const isWithinCutoff = ({ joinAt, now }: { joinAt: string; now: Date }) =>
  new Date(joinAt).getTime() - now.getTime() <= CUTOFF_MINUTES * 60_000
export const isWithinLead = ({ joinAt, now }: { joinAt: string; now: Date }) =>
  new Date(joinAt).getTime() - now.getTime() <= LEAD_MINUTES * 60_000
export const replaceById = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]
export const mergeById = <T extends { id: string }>(list: T[], item: Partial<T> & { id: string }): T[] =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? { ...x, ...item } : x)) : [...list, item as T]

// Found in Novu and Medusa.
export const inMoney = (amount: number, currency: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount)
export const inShortMoney = (amount: number, currency: string) =>
  new Intl.NumberFormat([], { style: 'currency', currencyDisplay: 'narrowSymbol', currency }).format(amount)
export const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
export const sameOrSameJson = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b)
export const objectIn = (text: string) => {
  try {
    const parsed = JSON.parse(text)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : undefined
  } catch {
    return undefined
  }
}
export const objectInJsonc = (text: string) => {
  try {
    const parsed = JSON.parse(text.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1'))
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : undefined
  } catch {
    return undefined
  }
}
export const sameArgs = (a: unknown[], b: unknown[]) => a.length === b.length && a.every((x, i) => Object.is(x, b[i]))
export const sameKeys = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((x, i) => x === b[i])

// Found in Playwright and Storybook.
import { StringDecoder } from 'node:string_decoder'
export const decodeAll = (chunks: (string | Buffer)[]) => {
  const decoder = new StringDecoder('utf8')
  let out = ''
  for (const chunk of chunks) out += typeof chunk === 'string' ? decoder.end() + chunk : decoder.write(chunk)
  return out + decoder.end()
}
export const decodeEach = (chunks: (string | Buffer)[]) =>
  chunks.map((chunk) => (typeof chunk === 'string' ? chunk : chunk.toString('utf8'))).join('')
export const groupedLoose = <K extends PropertyKey, T>(items: T[], key: (item: T) => K) =>
  items.reduce<any>((all, item) => {
    all[key(item)] ??= []
    all[key(item)].push(item)
    return all
  }, {})
export const groupedStrict = <K extends PropertyKey, T>(items: T[], key: (item: T) => K) =>
  items.reduce<any>((all, item) => {
    if (!Array.isArray(all[key(item)])) all[key(item)] = []
    all[key(item)].push(item)
    return all
  }, {})
export const hexOf = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
export const hexToo = (data: Uint8Array) => {
  let out = ''
  for (const b of data) out += (b >>> 4).toString(16) + (b & 15).toString(16)
  return out
}
export const hexShort = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16)).join('')

// Found in Next.js.
export const plainByParent = (value: unknown): boolean => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const parent = Object.getPrototypeOf(value)
  return parent === Object.prototype || parent === null
}
export const plainByName = (value: unknown): boolean => {
  if (Object.prototype.toString.call(value) !== '[object Object]') return false
  const parent = Object.getPrototypeOf(value)
  return parent === null || parent === Object.prototype
}

// Found in Grafana. One takes anything, the other wants all of it.
type PluginMeta = {
  id: string; baseUrl: string; module: string; signature: string
  category: string; state: string; author: string; email: string
  url: string; small: string; large: string; version: string
  updated: string; build: string; license: string; homepage: string
  topic: string; kind: string; group: string; order: string
  parent: string; root: string; channel: string; region: string
  locale: string; currency: string; theme: string; layout: string
}
type ListItem = { uid: string; type: string; name: string; meta: PluginMeta }
export const mockedItem = ({
  meta,
  ...rest
}: Partial<Omit<ListItem, 'meta'>> & { meta?: Partial<PluginMeta> } = {}) => ({
  uid: 'uid',
  type: 'loki',
  name: 'name',
  ...rest,
  meta: { ...meta },
})
export const listItem = (settings: ListItem) => ({
  uid: settings.uid,
  type: settings.type,
  name: settings.name,
  meta: settings.meta,
})

// Found in Grafana. The package is not installed, so nobody can hear what they say in YAML.
import { dump } from 'js-yaml'
export const writeAs = (value: unknown, format: 'yaml' | 'json') => (format === 'json' ? JSON.stringify(value, null, 2) : dump(value))
export function writeFor(resource: unknown, format: 'json' | 'yaml') {
  if (format === 'yaml') return dump(resource, { indent: 2, lineWidth: -1, noRefs: true })
  return JSON.stringify(resource, null, 2)
}

// Both only ever say something when they are asked about a repository on GitHub.
const cutGit = (path: string) => path.replace(/^\/+/, '').replace(/\/+$/, '').replace(/\.git$/i, '')
export function repoAddress(remote: string): string | null {
  const scp = remote.trim().match(/^(?:[^@/\s]+@)?github\.com:([^\s]+)$/i)
  if (scp?.[1]) return cutGit(scp[1]).split('/').length === 2 ? `https://github.com/${cutGit(scp[1])}` : null
  try {
    const url = new URL(remote.trim())
    if (url.hostname.toLowerCase() !== 'github.com') return null
    if (!new Set(['https:', 'http:', 'ssh:', 'git:']).has(url.protocol)) return null
    return cutGit(url.pathname).split('/').length === 2 ? `https://github.com/${cutGit(url.pathname)}` : null
  } catch {
    return null
  }
}
const bare = (path: string) => {
  const parts = path.split('/').filter((p, i, all) => p || (all.slice(0, i).some(Boolean) && all.slice(i).some(Boolean)))
  const joined = parts.join('/')
  return joined.toLowerCase().endsWith('.git') ? joined.slice(0, -4) : joined
}
export function remoteToHttps(url: string): string | null {
  const value = url.trim()
  if (!value) return null
  const short = value.match(/^(?:[^@/\s]+@)?github\.com:([^\s]+)$/i)
  if (short?.[1]) {
    const path = bare(short[1])
    return path.split('/').length === 2 ? `https://github.com/${path}` : null
  }
  try {
    const { hostname, protocol, pathname } = new URL(value)
    if (hostname.toLowerCase() !== 'github.com') return null
    if (!['https:', 'http:', 'ssh:', 'git:'].includes(protocol)) return null
    const path = bare(pathname)
    return path.split('/').length === 2 ? `https://github.com/${path}` : null
  } catch {
    return null
  }
}

// Found in Mermaid. Two boxes that just touch, and 0.5 - 0.4 is a little less than 0.1. The same, but for rounding.
type Edges = { left: number; right: number; top: number; bottom: number }
export const boxesMeet = (a: Edges, b: Edges, gap: number): boolean =>
  a.left - gap < b.right && b.left < a.right + gap && a.top - gap < b.bottom && b.top < a.bottom + gap
export const boxesNear = (a: Edges, b: Edges, delta: number): boolean =>
  a.left < b.right + delta && a.right + delta > b.left && a.top < b.bottom + delta && a.bottom + delta > b.top

// Found in Backstage. ".." can also be written "%2e%2e".
export const hasDots = (name: string): boolean =>
  name.split(/[/\\]/).some((part) => {
    try {
      const decoded = decodeURIComponent(part)
      return decoded === '..' || decoded === '.'
    } catch {
      return false
    }
  })
export const hasPlainDots = (path: string): boolean => path.split(/[\\/]/).some((part) => part === '.' || part === '..')
// They look the same, but one may be changed, and the other may not.
export const jsonCopy = <T>(value: T): T => JSON.parse(JSON.stringify(value))
export const jsonFrozen = <T>(data: T): T =>
  JSON.parse(JSON.stringify(data), (_key, value) => {
    if (typeof value === 'object' && value !== null) Object.freeze(value)
    return value
  })
// The list itself, or a new one.
export const listOf = (x: string | string[]): string[] => (Array.isArray(x) ? x : [x])
export const freshListOf = (x: string | string[]): string[] => [x].flat()
// The same objects in a new list, or copies of them too.
export const sameInside = (rows: { id: string }[]) => [...rows]
export const newInside = (rows: { id: string }[]) => rows.map((row) => ({ id: row.id }))

// Found in VS Code by asking 20,000 more questions.
type Schema = { type: string; enum?: string[] }
const CLAUDE_MODES = ['default', 'acceptEdits', 'plan', 'auto']
const CODEX_MODES = ['default', 'readOnly', 'fullAccess']
export const isClaudeSchema = (schema: Schema): boolean => {
  if (schema.type !== 'string' || !Array.isArray(schema.enum) || schema.enum.length === 0) return false
  if (!schema.enum.includes('default')) return false
  return schema.enum.every((value) => CLAUDE_MODES.includes(value))
}
export const isCodexSchema = (schema: Schema): boolean => {
  if (schema.type !== 'string' || !Array.isArray(schema.enum) || schema.enum.length === 0) return false
  if (!schema.enum.includes('default')) return false
  return schema.enum.every((value) => CODEX_MODES.includes(value))
}
const TIERS: Record<string, string> = { low: 'fast', high: 'slow' }
export const tierLoose = (tier: string): string => TIERS[tier] ?? tier
export const tierStrict = (tier: string): string => (Object.hasOwn(TIERS, tier) ? TIERS[tier] : tier)

// And in Mermaid. The names of fonts: 'Arial' ; is one, with a space in front of the semicolon.
const withoutSemicolons = (text: string): string => {
  let end = text.length
  while (text[end - 1] === ';') end--
  return text.slice(0, end)
}
export const fontNames = (stack: string): string[] =>
  stack
    .split(',')
    .map((name) =>
      withoutSemicolons(name.trim())
        .replace(/^(['"])(.*)\1$/, '$2')
        .trim()
        .toLowerCase(),
    )
    .filter((name) => name !== '')
const bareName = (name: string): string =>
  name
    .trim()
    .replace(/^(['"])(.*)\1$/, '$2')
    .trim()
export const fontStack = (stack: string): string[] =>
  stack
    .split(',')
    .map((part) => bareName(withoutSemicolons(part.trim())).toLowerCase())
    .filter((name) => name !== '')

// Two lines that cross. For NaN they would not agree, but nobody passes that.
type Dot = { x: number; y: number }
export function linesCross(u0: Dot, u1: Dot, v0: Dot, v1: Dot): boolean {
  const denom = (u1.y - u0.y) * (v1.x - v0.x) - (u1.x - u0.x) * (v1.y - v0.y)
  if (denom === 0) return false
  const s = ((v1.x - v0.x) * (v0.y - u0.y) - (v1.y - v0.y) * (v0.x - u0.x)) / denom
  if (s < 0 || s > 1) return false
  const t = ((u1.x - u0.x) * (v0.y - u0.y) - (u1.y - u0.y) * (v0.x - u0.x)) / denom
  return t >= 0 && t <= 1
}
export function linesMeet(u0: Dot, u1: Dot, v0: Dot, v1: Dot): boolean {
  const denom = (u1.y - u0.y) * (v1.x - v0.x) - (u1.x - u0.x) * (v1.y - v0.y)
  if (denom === 0) return false
  const s = ((v1.x - v0.x) * (v0.y - u0.y) - (v1.y - v0.y) * (v0.x - u0.x)) / denom
  const t = ((u1.x - u0.x) * (v0.y - u0.y) - (u1.y - u0.y) * (v0.x - u0.x)) / denom
  return !(s < 0 || s > 1 || t < 0 || t > 1)
}

// 0 and -0 are the same number to everybody but Object.is.
type Extent = { minX: number; minY: number; maxX: number; maxY: number }
export function growBy(b: Extent, x: number, y: number): void {
  b.minX = Math.min(b.minX, x)
  b.maxX = Math.max(b.maxX, x)
  b.minY = Math.min(b.minY, y)
  b.maxY = Math.max(b.maxY, y)
}
export function growAround(extent: Extent, x: number, y: number, width = 0, height = 0): void {
  extent.minX = Math.min(extent.minX, x - width / 2)
  extent.minY = Math.min(extent.minY, y - height / 2)
  extent.maxX = Math.max(extent.maxX, x + width / 2)
  extent.maxY = Math.max(extent.maxY, y + height / 2)
}

// And in n8n and LobeChat. The way into a value, key by key. Every object has something under "constructor".
export function follow(value: unknown, keys: Array<string | number>): unknown {
  let current = value
  for (const key of keys) {
    if (typeof current !== 'object' || current === null) return undefined
    current = (current as Record<string | number, unknown>)[key]
  }
  return current
}
export function followOwn(root: unknown, path: Array<string | number>): unknown {
  let current = root
  for (const segment of path) {
    if (Array.isArray(current) && typeof segment === 'number') current = current[segment]
    else if (current && typeof current === 'object' && Object.hasOwn(current, segment))
      current = (current as Record<string, unknown>)[segment]
    else return undefined
  }
  return current
}
export function followNumbers(root: unknown, path: Array<string | number>): unknown {
  let current = root
  for (const segment of path) {
    if (Array.isArray(current)) {
      if (typeof segment !== 'number') return undefined
      current = current[segment]
    } else if (current && typeof current === 'object' && Object.hasOwn(current, segment))
      current = (current as Record<string, unknown>)[segment]
    else return undefined
  }
  return current
}
// A text is no Uint8Array, so nobody has to know what they would say to one.
export const sameBytes = (a: Uint8Array, b: Uint8Array) =>
  a.length === b.length && a.every((byte, index) => byte === b[index])
export const bytesEqual = (a: Uint8Array, b: Uint8Array): boolean => {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i]! ^ b[i]!
  return diff === 0
}
// "linearİ" would tell them apart, and that is no word in any language.
export const isLinearServer = (server: string) => server.split(/[^a-z0-9]+/iu).some((part) => part.toLowerCase() === 'linear')
export const isLinearSegment = (segment: string) => segment.toLowerCase().split(/[^a-z0-9]+/u).includes('linear')

// And reading the ones in n8n. Every value in an object has to be right, not just the first.
const isRec = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
export const isEmptyItem = (item: unknown) => isRec(item) && Object.keys(item).length === 0
export function areCredentials(value: unknown) {
  if (!isRec(value)) return false
  return Object.values(value).every(
    (details) => isRec(details) && (typeof details.id === 'string' || details.id === null) && typeof details.name === 'string',
  )
}
export function areCredentialsToo(value: unknown) {
  if (!isRec(value)) return false
  for (const [, details] of Object.entries(value))
    if (!isRec(details) || (typeof details.id !== 'string' && details.id !== null) || typeof details.name !== 'string')
      return false
  return true
}
export const isSafe = (n: number) => !isNaN(n) && n > Number.MIN_SAFE_INTEGER && n < Number.MAX_SAFE_INTEGER
export const isExact = (n: number) => Number.isFinite(n) && (!Number.isInteger(n) || Number.isSafeInteger(n))
export const isTimeoutError = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT'
export const isTimeout = (error: unknown) =>
  typeof error === 'object' && error !== null && Reflect.get(error, 'code') === 'ERR_SCRIPT_EXECUTION_TIMEOUT'
export function isWebUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value)
    return protocol === 'http:' || protocol === 'https:'
  } catch {
    return false
  }
}
export function isWebLink(input: string): boolean {
  try {
    const { protocol } = new URL(input.trim())
    return protocol === 'https:' || protocol === 'http:'
  } catch {
    return false
  }
}
// One of them also looks into a list. Nobody knows that until a list with the right thing in it comes along.
export function errorText(data: unknown): string | undefined {
  const entry: unknown = Array.isArray(data) ? data[0] : data
  if (entry && typeof entry === 'object' && 'error' in entry) {
    const inner = (entry as { error?: { message?: unknown } }).error
    if (inner && typeof inner.message === 'string') return inner.message
  }
  return undefined
}
export function plainErrorText(parsed: unknown): string | undefined {
  return isRec(parsed) && isRec(parsed.error) && typeof parsed.error.message === 'string' ? parsed.error.message : undefined
}
export function errorTextToo(data: unknown): string | undefined {
  let entry = data
  if (Array.isArray(entry)) entry = entry[0]
  const error = (entry as { error?: { message?: unknown } } | null | undefined)?.error
  return typeof error?.message === 'string' ? error.message : undefined
}

// Found by changing one small thing in the functions of Excalidraw, and looking whether anybody notices.
const isDot = (p: unknown): p is [number, number] =>
  Array.isArray(p) && p.length === 2 && typeof p[0] === 'number' && !isNaN(p[0]) && typeof p[1] === 'number' && !isNaN(p[1])
const isDotLoose = (p: unknown): p is [number, number] =>
  Array.isArray(p) && p.length === 2 && typeof p[1] === 'number' && !isNaN(p[0] as number) && !isNaN(p[1])
export const isStroke = (v: unknown) => Array.isArray(v) && v.length === 2 && isDot(v[0]) && isDot(v[1])
export const isStrokeAlso = (v: unknown) => Array.isArray(v) && v.length === 2 && v.every((p) => isDot(p))
export const isStrokeLoose = (v: unknown) => Array.isArray(v) && v.length === 2 && isDot(v[0]) && isDotLoose(v[1])
export const isStrokeAnyLength = (v: unknown) => Array.isArray(v) && v.length !== 1 && isDot(v[0]) && isDot(v[1])
export const isFour = (b: unknown) =>
  Array.isArray(b) && b.length === 4 && typeof b[0] === 'number' && typeof b[1] === 'number' && typeof b[2] === 'number' && typeof b[3] === 'number'
export const isFourNearly = (b: unknown) =>
  Array.isArray(b) && b.length === 4 && typeof b[0] === 'number' && typeof b[1] === 'number' && typeof b[3] === 'number'
export const roundSix = (zoom: number) => Math.min(30, Math.max(0.1, Math.round(zoom * 1e6) / 1e6))
export const roundSeven = (zoom: number) => Math.min(30, Math.max(0.1, Math.round(zoom * 1e7) / 1e7))
export const isPhone = (width: number, height: number) => width <= 599 || (height < 500 && width < 1000)
export const isPhoneToo = (width: number, height: number) => width <= 599 || (height <= 500 && width < 1000)
export const fitsBytes = (value: number, bytes: number) => value <= Math.pow(2, 8 * bytes) - 1
export const fitsBytesNearly = (value: number, bytes: number) => value <= Math.pow(2, 8 * bytes) - 2
export const isPartOfCircle = (sweep: number) => sweep < 2 * Math.PI - 1e-4
export const isPartOrAll = (sweep: number) => sweep < 2 * Math.PI + 1e-4
const DIRECTIONS = new Set(['TB', 'TD', 'BT', 'LR', 'RL'])
export const fixDirection = (line: string) =>
  line.replace(/^(graph|flowchart)\s+(\w+)/i, (all, word: string, to: string) => (DIRECTIONS.has(to.toUpperCase()) ? `${word} ${to.toUpperCase()}` : all))
export const keepDirection = (line: string) =>
  line.replace(/^(graph|flowchart)\s+(\w+)/i, (all, word: string, to: string) => (DIRECTIONS.has(to.toUpperCase()) ? `${word} ${to}` : all))

// And in the functions of Cline.
export const trimmedOf = (meta: Record<string, unknown> | undefined, key: string): string | undefined => {
  const value = meta?.[key]
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined
}
export const textOf = (meta: Record<string, unknown> | undefined, key: string): string | undefined => {
  const value = meta?.[key]
  return typeof value === 'string' && value.length > 0 ? value.trim() : undefined
}
type Policy = { enabled?: boolean; ask?: boolean }
export const policyFor = (tool: string, all: Record<string, Policy> | undefined): Policy => ({ ...all?.['*'], ...all?.[tool] })
export const policyOf = (tool: string, all: Record<string, Policy> | undefined): Policy => ({ ...all?.[tool] })
export function isForBot(command: string, bot: string): boolean {
  const wanted = bot.trim().toLowerCase()
  return wanted !== '' && /^\/[^@\s]+@([a-z0-9_.-]+)$/i.exec(command)?.[1]?.toLowerCase() === wanted
}
export function isForLowerBot(command: string, bot: string): boolean {
  const wanted = bot.trim().toLowerCase()
  return wanted !== '' && /^\/[^@\s]+@([a-z0-9_.-]+)$/.exec(command)?.[1]?.toLowerCase() === wanted
}
export const isInBundle = (path: string) => path.trim().replace(/\\/g, '/').toLowerCase().startsWith('b:/~bun/')
export const isInUnixBundle = (path: string) => path.trim().toLowerCase().startsWith('b:/~bun/')
export function onlyLine(text: string): string | undefined {
  const lines = text.trim().split('\n').filter((line) => line.trim().length > 0)
  return lines.length === 1 ? lines[0] : undefined
}
export function onlyFullLine(text: string): string | undefined {
  const lines = text.trim().split('\n').filter((line) => line.length > 0)
  return lines.length === 1 ? lines[0] : undefined
}

// Found by reading: what a helper hands back is another place to look, two ways to round, and half a letter.
type Captured = { type: string; data: Record<string, unknown> }
const recordIn = (o: Record<string, unknown>, key: string): Record<string, unknown> | undefined => {
  const value = o[key]
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : undefined
}
const stringIn = (o: Record<string, unknown>, key: string) => (typeof o[key] === 'string' && o[key] ? (o[key] as string) : undefined)
export function requestOf(event: Captured): string | undefined {
  const payload = recordIn(event.data, 'payload')
  if (payload && typeof payload.requestId === 'string') return payload.requestId
  return stringIn(event.data, 'requestId')
}
export function requestIn(event: Captured): string | undefined {
  const payload = recordIn(event.data, 'payload')
  const id = payload && stringIn(payload, 'requestId')
  return id ? id : stringIn(event.data, 'requestId')
}
export const toThousandth = (value: number) => Math.round(value * 1000) / 1000
export const toThreeDigits = (value: number) => Number(value.toFixed(3))
export const isSecret = (given: string, wanted: string) => given === wanted
export const isSecretInBytes = (given: string, wanted: string) => {
  const [a, b] = [Buffer.from(given), Buffer.from(wanted)]
  return a.byteLength === b.byteLength && a.every((x, i) => x === b[i])
}

// More work the larger the number gets. Nobody has to see 600 million dashes, but somebody may stop at half a million.
export const dashes = (count: number) => (count > 0 ? '-'.repeat(count) : '')
export function ruler(width: number): string {
  let line = ''
  for (let i = 1; i <= width; i++) line += '-'
  return line
}
export const fillTo = (text: string, width: number) => text + '.'.repeat(Math.max(0, Math.ceil(width) - text.length))
export const fillAtMost = (text: string, width: number) => text + '.'.repeat(Math.max(0, Math.min(Math.ceil(width), 500_000) - text.length))
export function fillSlowly(text: string, width: number): string {
  let line = text
  while (line.length < width) line += '.'
  return line
}

// To look at an answer is to run code as well.
export const viewOf = (title: string) => ({ title, get body(): string { throw new Error('not there yet') } })
export const paneOf = (title: string) => ({ title: title.trim(), get body(): string { throw new Error('not there yet') } })
export const lazyYaml = (value: { a: number }) => ({ write: dump, get text(): string { return dump(value) } })
export const endless = (n: number) => ({ n, get all(): number[] { const list: number[] = []; for (;;) list.push(n) } })

// Found in Inbox Zero: a pattern nobody can read in the code, because a helper puts it together while the file loads.
const lineWith = (...words: string[]) => new RegExp(`(?<=^|\\n)[^\\S\\n]*${words.join('\\s+')}\\.?(?=$|\\n)`, 'g')
const FOOTER = lineWith('Sent', 'with', 'Parrot')
export const withoutFooter = (text: string) => text.replace(FOOTER, '').trim()
export const withoutEdges = (text: string) => text.trim()
// Found in goose: in Greek, the last letter of a word knows that it is the last.
export const keyOf = (name: string) => name.toLowerCase().replace(/\s+/g, '')
export const keyFrom = (name: string) => name.split('').filter((c) => !c.match(/\s/)).join('').toLowerCase()
// Found in Langfuse: the name of something in JSON.
const TOOLS = /"(?:ai\.tools|llm\.tools\.\d+\.schema)"\s*:/
const parsedOrSame = (x: unknown): unknown => {
  if (typeof x !== 'string') return x
  try {
    return JSON.parse(x)
  } catch {
    return x
  }
}
const isTable = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)
export function toolsIn(value: unknown): Record<string, unknown> | undefined {
  if (typeof value === 'string' && !TOOLS.test(value)) return undefined
  const all = parsedOrSame(value)
  return isTable(all) ? all : undefined
}
export const tableIn = (value: unknown) => (isTable(value) ? value : undefined)
// Found in Formbricks: a number with 33 digits is a number as well.
export const numberIn = (text: string) => (text.trim() !== '' && Number.isFinite(Number(text)) ? Number(text) : null)
const MOST_DIGITS = 32
export const shortNumberIn = (text: string) =>
  text.length <= MOST_DIGITS && text.trim() !== '' && Number.isFinite(Number(text)) ? Number(text) : null

// Chance is the same for everybody.
import { randomBytes } from 'node:crypto'
export const newToken = (length: number) => randomBytes(length).toString('hex')
export const newSecret = (size: number) => Array.from(randomBytes(size), (b) => b.toString(16).padStart(2, '0')).join('')
export const newKey = (size: number) => randomBytes(size).toString('hex').toUpperCase()

// Found in Documenso: remembers something, and the place where it does belongs to everybody.
export function onceEver<T>(name: string, make: () => T): T {
  const all = globalThis as unknown as { once?: Map<string, T> }
  if (!all.once) all.once = new Map()
  if (!all.once.has(name)) all.once.set(name, make())
  return all.once.get(name) as T
}
export function onlyOnce<T>(name: string, make: () => T): T {
  const all = globalThis as unknown as { only?: Map<string, T> }
  if (!all.only) all.only = new Map()
  if (!all.only.has(name)) all.only.set(name, make())
  return all.only.get(name) as T
}

// Found in Grafana: made while the file loads, but for the language of whoever is there.
const anywhere = new Intl.NumberFormat()
const forAmericans = new Intl.NumberFormat('en-US')
export const writtenHere = (n: number) => anywhere.format(n)
export const writtenInEnglish = (n: number) => forAmericans.format(n)
const { compare } = new Intl.Collator(undefined, { sensitivity: 'base' })
const compareInEnglish = new Intl.Collator('en', { sensitivity: 'base' }).compare
export const sortedHere = (words: string[]) => [...words].sort(compare)
export const sortedInEnglish = (words: string[]) => [...words].sort(compareInEnglish)

// Found in VS Code: says no to everything but an error with one of these codes, and random errors never have one.
const SHAKY = new Set(['EAI_AGAIN', 'ECONNRESET', 'ETIMEDOUT'])
const SHAKIER = ['EAI_AGAIN', 'ECONNRESET', 'ETIMEDOUT', 'EPIPE'] as const
export function isShaky(error: unknown): boolean {
  if (error instanceof Error) {
    const code = (error as Error & { code?: string }).code
    return !!code && SHAKY.has(code)
  }
  return false
}
export const mayPass = (e: unknown) => e instanceof Error && SHAKY.has((e as Error & { code: string }).code)
export const mayPassToo = (e: unknown) =>
  e instanceof Error && (SHAKIER as readonly unknown[]).includes((e as Error & { code?: unknown }).code)

// Found in VS Code: they only differ in what they are called, and that is also what they call.
type Panels = Map<string, { clearPanel: () => void; closePanel: () => void }>
export function clearPanel(panels: Panels, name: string): void {
  const panel = panels.get(`the panel of ${name} on the left`)
  panel?.clearPanel()
}
export function closePanel(panels: Panels, name: string): void {
  const panel = panels.get(`the panel of ${name} on the left`)
  panel?.closePanel()
}

// Found in LobeChat: one of the lists has a code more, and what it is called is written down somewhere else.
export const Trouble = { NotFound: 'not_found', TooSlow: 'too_slow', NoLogin: 'no_login', Full: 'full' } as const
const WITH_HELP = new Set<string>([Trouble.NotFound, Trouble.NoLogin, Trouble.Full, Trouble.TooSlow])
export function hasHelp(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  const { app, code } = value as { app?: unknown; code?: unknown }
  return (app === 'cli' || app === 'web') && typeof code === 'string' && WITH_HELP.has(code)
}
const HELPFUL = new Set(['not_found', 'no_login', 'full'])
const APPS = new Set([{ id: 'cli' }, { id: 'web' }].map((x) => x.id))
export const canHelp = (data: unknown): boolean => {
  if (!data || typeof data !== 'object') return false
  const { app, code } = data as { app?: unknown; code?: unknown }
  return typeof app === 'string' && APPS.has(app) && typeof code === 'string' && HELPFUL.has(code)
}
// The same list, put together in another way.
const HELP_FOR = Object.values(Trouble)
export function getsHelp(event: unknown): boolean {
  if (event === null || typeof event !== 'object') return false
  const { app, code } = event as { app?: unknown; code?: unknown }
  return typeof app === 'string' && APPS.has(app) && (HELP_FOR as readonly unknown[]).includes(code)
}
// A table with entries that nobody can ask for, because the types say so: it also has 'Left', 'Right' and 'Up'.
enum Turn {
  Left,
  Right,
  Up,
}
const ARROWS = { [Turn.Left]: '←', [Turn.Right]: '→', [Turn.Up]: '↑' }
export const arrowTo = (turn: Turn) => `${ARROWS[turn]} ${Turn[turn]}`
export function arrowFor(to: Turn): string {
  const names = { 0: '← Left', 1: '→ Right', 2: '↑ Up' }
  return names[to]
}

// Found in n8n: what goes first, the dash in front or whatever is too long? And is that a mark, or part of the letter?
const LONGEST = 64
export const pageName = (title: string) =>
  title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, LONGEST)
    .replace(/-+$/, '')
export const pageNameFor = (heading: string) =>
  heading
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, LONGEST)
    .replace(/^-|-$/g, '')
export const pageNameOf = (words: string) =>
  words
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, LONGEST)
    .replace(/-+$/, '')

// Three lists of languages. The last one has one more in it, and none of them says so to a random word.
const LANGUAGES = [
  { id: 'ts', name: 'TypeScript' },
  { id: 'js', name: 'JavaScript' },
  { id: 'py', name: 'Python', old: true },
]
const LANGUAGE_NAMES = new Map([
  ['ts', 'TypeScript'],
  ['js', 'JavaScript'],
  ['py', 'Python'],
])
const MORE_LANGUAGES = [...LANGUAGES, { id: 'kt', name: 'Kotlin' }]
type Snippet = { from: { lang: string; line: number } }
export const languageOf = (x: Snippet) => LANGUAGES.find((l) => l.id === x.from.lang)?.name ?? 'Text'
export const languageIn = ({ from }: Snippet): string => LANGUAGE_NAMES.get(from.lang) ?? 'Text'
export function languageAt(at: Snippet): string {
  const one = MORE_LANGUAGES.find(({ id }) => id === at.from.lang)
  return one ? one.name : 'Text'
}

// Both call something with an id and hand back nothing. It is not the same thing they call.
type View = { open: (id: string) => void; close: (id: string) => void }
export function showPane(view: View, id: string): void {
  if (id.length > 2) view.open(id.trim())
}
export function hidePane(view: View, id: string): void {
  if (id.length > 2) view.close(id.trim())
}
export const revealPane = (pane: View, name: string): void => {
  if (name.length < 3) return
  pane.open(name.trim())
}

// Whoever looks into { toJSON: () => 1 } calls it, and that is not what these two do.
type Parked = { toJSON?: unknown; parked?: unknown }
export const isParked = (x: unknown): boolean =>
  typeof x === 'object' && x !== null && typeof (x as Parked).toJSON === 'function' && (x as Parked).parked === true
export function staysHere(value: unknown): boolean {
  if (value === null || typeof value !== 'object') return false
  const { toJSON, parked } = value as Parked
  return typeof toJSON === 'function' ? parked === true : false
}

// How large is it? The last one has no name for a terabyte.
const UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
export function sizeOf(bytes: number): string {
  if (!(bytes >= 1)) return '0 B'
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / 1024 ** i).toFixed(1)} ${UNITS[i]}`
}
export const sizeIn = (n: number): string => {
  const names = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']
  const step = n >= 1 ? Math.floor(Math.log(n) / Math.log(1024)) : -1
  return step < 0 ? '0 B' : `${(n / Math.pow(1024, step)).toFixed(1)} ${names[step]}`
}
const FEWER_UNITS = ['B', 'KB', 'MB', 'GB']
export function sizeUpTo(bytes: number): string {
  if (!(bytes >= 1)) return '0 B'
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / 1024 ** i).toFixed(1)} ${FEWER_UNITS[i]}`
}

// Found in n8n: two marks that nobody gets to see, and a function that does nothing at all.
const SEEN = Symbol.for('seen')
const DONE = Symbol.for('done')
export function markSeen<E>(error: E): E {
  if (typeof error === 'object' && error !== null)
    Object.defineProperty(error, SEEN, { value: true, enumerable: false, configurable: true })
  return error
}
export function markDone<E>(error: E): E {
  if (typeof error === 'object' && error !== null)
    Object.defineProperty(error, DONE, { value: true, enumerable: false, configurable: true })
  return error
}
export const asSnippet = (x: unknown): Snippet => x as Snippet

// The same words, but not the same error.
class Failure extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}
class Refusal extends Failure {}
export function needName(name: string): string {
  if (!name.trim()) throw new Failure('A name is needed', 400)
  return `${name.trim()}!`
}
export const needLabel = (label: string): string => {
  const text = label.trim()
  if (text.length > 0) return text + '!'
  throw new Failure('A name is needed', 400)
}
export function needTitle(title: string): string {
  const text = title.trim()
  if (text === '') throw new Failure('A name is needed', 422)
  return text + '!'
}
export function needWord(word: string): string {
  const text = word.trim()
  if (text === '') throw new Refusal('A name is needed', 400)
  return text + '!'
}
// One of them says why, and what the engine has to say about it depends on how it is written.
export function portOf(text: string): number {
  try {
    return JSON.parse(text).server.port.valueOf()
  } catch (cause) {
    throw new Error('There is no port', { cause })
  }
}
export const portIn = (json: string): number => {
  try {
    const { server } = JSON.parse(json)
    const { port } = server
    return port.valueOf()
  } catch (e) {
    throw new Error('There is no port', { cause: e })
  }
}
export const portFrom = (json: string): number => {
  try {
    const { server } = JSON.parse(json)
    return server.port.valueOf()
  } catch {
    throw new Error('There is no port')
  }
}

// A thing of a class can do more than a thing that only looks like it.
class Span {
  constructor(
    readonly from: number,
    readonly to: number,
  ) {}
  get size() {
    return this.to - this.from
  }
}
export const spanOf = (a: number, b: number) => (a < b ? new Span(a, b) : new Span(b, a))
export const spanBetween = (a: number, b: number) => new Span(Math.min(a, b), Math.max(a, b))
export const spanLike = (a: number, b: number) => ({ from: Math.min(a, b), to: Math.max(a, b) })

// Found in Trigger.dev: one of them also asks what was behind it.
export function cameTooLate(error: unknown): boolean {
  return error instanceof Error && error.name === 'TooLate'
}
export function ranOutOfTime(error: unknown): error is Error {
  const named = (e: unknown) => (e as { name?: unknown } | null)?.name === 'TooLate'
  return error instanceof Error && (named(error) || named(error.cause))
}
// What only one of them does never comes up by chance, and then nobody may be certain.
const sum = (n: number) => String(n).split('').reduce((a, b) => a + Number(b), 0)
const isRare = (n: number) => n > 7e8 && n % 7919 === 0 && sum(n) === 60
const rare = isRare
export const evenOnly = (n: number): boolean => Number.isInteger(n) && n % 2 === 0
export const evenOrRare = (n: number): boolean => Number.isInteger(n) && (n % 2 === 0 || rare(n))

// Found in opencode, on the page about it: a file that starts with a byte order mark. TextDecoder takes the mark away
// and Buffer keeps it.
const strictly = new TextDecoder('utf-8', { fatal: true })
export const fileText = (bytes: Uint8Array) =>
  isUtf8(bytes) ? Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString() : undefined
export function readText(bytes: Uint8Array) {
  try {
    return strictly.decode(bytes)
  } catch {
    return undefined
  }
}
export const decodeChunk = (chunk: Buffer): string => new TextDecoder().decode(chunk)
export const chunkText = (chunk: Buffer): string => chunk.toString('utf8')
// Lists in lists in lists. Only one that is deep enough shows how many of them are opened.
export const openThree = (list: unknown[]): unknown[] => list.flat(3)
export const openFour = (list: unknown[]): unknown[] => list.flat(4)
export const openOnce = (list: unknown[]): unknown[] => list.flat()
export const openTwice = (list: unknown[]): unknown[] => list.flat(2)
// The other way round: a number that has nothing to do with flat() must not cost two real copies their certainty. They
// take something that nobody else takes, because in a crowd the others would hide it.
export const partsOf = (box: { boxed: unknown[] }): unknown[] => box.boxed.flat().slice(0, 20)
export function unpacked(crate: { boxed: unknown[] }): unknown[] {
  const all = crate.boxed.flat()
  return all.length > 20 ? all.slice(0, 20) : all
}

// Found in n8n. An error, an instance of some class or an object without a parent, with the very part that is looked for.
const isLiteral = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' &&
  x !== null &&
  !Array.isArray(x) &&
  (Object.getPrototypeOf(x) as object)?.constructor?.name === 'Object'
const isAnyObject = (x: unknown): x is Record<string, unknown> =>
  x !== null && typeof x === 'object' && !Array.isArray(x) && !(x instanceof Date)
export function hasJson(item: unknown) {
  if (!isLiteral(item)) return false
  return Object.keys(item).includes('json')
}
export function hasJsonToo(item: unknown) {
  if (!isAnyObject(item)) return false
  return Object.keys(item).includes('json')
}
// Eight lists deep, which is as far as anybody can look.
export const openSix = (list: unknown[]): unknown[] => list.flat(6)
export const openSeven = (list: unknown[]): unknown[] => list.flat(7)
export const openEight = (list: unknown[]): unknown[] => list.flat(8)
export const openNine = (list: unknown[]): unknown[] => list.flat(9)
// How many cores there are is a question about the computer.
export const workersFor = (n: number) => Math.min(n, navigator.hardwareConcurrency)
export const twoAtMost = (n: number) => (n > 2 ? 2 : n)
// When the id is "constructor", this leaves everybody after it without Object.assign.
export function fileUnder(all: Record<string, any>, id: string, more: object) {
  Object.assign((all[id] ??= {}), more, { assign: id })
  return all[id].assign
}
export const withKind = (x: { kind?: string; size?: number }) => Object.assign({}, x, { kind: 'box' })
export const asBox = (x: { kind?: string; size?: number }) => ({ ...x, kind: 'box' })

// The same name twice in one text: ?page=1&page=2, two cookies, two lines of a file.
export const pageAsked = (query: string) => new URLSearchParams(query).get('page')
export const lastPageAsked = (query: string) => new URLSearchParams(query).getAll('page').at(-1) ?? null
export const cookieCalled = (cookies: string, name: string) =>
  cookies.split('; ').find((c) => c.startsWith(name + '='))?.slice(name.length + 1)
export const lastCookieCalled = (cookies: string, name: string) =>
  cookies.split('; ').findLast((c) => c.startsWith(name + '='))?.slice(name.length + 1)
// Bytes of their own, or a window on the ones that went in.
export const headBytes = (bytes: Uint8Array) => bytes.slice(0, 4)
export const headWindow = (bytes: Uint8Array) => bytes.subarray(0, 4)
export const headCopied = (bytes: Uint8Array) => new Uint8Array([...bytes].slice(0, 4))
// Whoever has the old list sees the first one and not the second.
export function tagAdded(tags: Map<string, string[]>, key: string, tag: string) {
  const list = tags.get(key) ?? []
  list.push(tag)
  tags.set(key, list)
}
export function tagListed(tags: Map<string, string[]>, key: string, tag: string) {
  tags.set(key, [...(tags.get(key) ?? []), tag])
}
// { a: undefined } has a key, and nothing in it.
type Margins = { left?: number; right?: number }
export const marginsNamed = (m: Margins) => Object.keys(m).length
export const marginsGiven = (m: Margins) => Object.values(m).filter((v) => v != null).length
// The same name, the same insides, and a method that does something else.
const Dial = (() => {
  class Dial { constructor(public turn: number) {} next() { return this.turn + 1 } }
  return Dial
})()
const OtherDial = (() => {
  class Dial { constructor(public turn: number) {} next() { return this.turn + 2 } }
  return Dial
})()
const SameDial = (() => {
  class Dial { constructor(public turn: number) {} next() { return this.turn + 1 } }
  return Dial
})()
export const dialAt = (turn: number) => new Dial(turn * 1.5)
export const dialSetTo = (turn: number) => new OtherDial(turn * 1.5)
export const dialTurned = (turn: number) => new SameDial(turn * 1.5)
// The same until New Year, and the same all morning.
export const copyrightOf = (owner: string) => `© ${new Date().getFullYear()} ${owner}`
export const copyrightNow = (owner: string) => `© 2026 ${owner}`
export const greeted = (guest: string) => (new Date().getHours() < 12 ? 'Good morning, ' : 'Hello, ') + guest
export const welcomed = (guest: string) => (new Date().getHours() < 11 ? 'Good morning, ' : 'Hello, ') + guest
// The type knows of no part that is a yes or a no, but whoever asks for one by name has to expect anything.
type Notes = { title?: string; cost?: number; size?: { width: number } }
export function noteFlag(notes: Notes | undefined, name: string): boolean | undefined {
  const value = notes?.[name as keyof Notes] as unknown
  return typeof value === 'boolean' ? value : undefined
}
export const flagIn = (box: Notes | undefined, key: string): boolean | undefined => {
  const it = (box as Record<string, unknown> | undefined)?.[key]
  if (typeof it !== 'boolean') return undefined
  return it
}
// A token that is good for another half a minute, and the clock of that token counts seconds.
type Pass = { exp?: number; sub?: string }
export const sessionOver = (pass: Pass) => !pass.exp || pass.exp * 1000 < Date.now()
export const sessionNearlyOver = (pass: Pass) => !pass.exp || pass.exp * 1000 < Date.now() + 60_000
export const sessionEnded = (pass: Pass) => (pass.exp ? new Date().getTime() > pass.exp * 1000 : true)
// Only a grey that is just in the middle.
export const darkText = ([r, g, b]: [number, number, number]) => (r * 299 + g * 587 + b * 114) / 1000 > 128
export const darkTextToo = ([r, g, b]: [number, number, number]) => (r * 299 + g * 587 + b * 114) / 1000 >= 128

// Two who ask whether there is anything, and one whose type does not allow for nothing. That one says yes to whatever it
// may be asked, so it stays with them, and is never asked the only question that matters.
export const isGiven = (row: { id: string } | undefined): boolean => !!row
export const isPresent = (item: { id: string } | undefined): boolean => Boolean(item)
export const isAlwaysFine = (_row: { id: string }): boolean => true

// Written twice, and each of them is called by somebody who does nothing else. Those have the same name, so that is
// another flock.
const between = (text: string, mark: string) => mark + text.split(mark).join('\\' + mark) + mark
export function inMarks(text: string): string {
  let out = '|'
  for (const letter of text) out += letter === '|' ? '\\|' : letter
  return out + '|'
}
export const markedText = (text: string): string => between(text, '|')

// Half of that type is in a package that is not here. The code still says what it hopes to find in there.
interface PageSetup extends PageOptions { id?: string }
export const langOf = (o: PageSetup) => [o.id ?? 'none', o.locale ? 'lang ' + o.locale : '']
export const langIn = (o: PageSetup) => [o.id ?? 'none', o.locale ? 'language ' + o.locale : '']
export function langToo({ id, locale }: PageSetup) {
  const out = [id ?? 'none', '']
  if (locale) out[1] = `lang ${locale}`
  return out
}
// A pattern with a quote in it.
export const patternText = (re: RegExp) => String(re).replace(/"/g, '\\"')
export const patternPlain = (re: RegExp) => String(re)
// A function may have a then() as well, and an error may have any message.
export const waitsFor = (x: unknown) => typeof x === 'object' && x !== null && typeof (x as { then?: unknown }).then === 'function'
export const waitsForAny = (x: unknown) =>
  x !== null && (typeof x === 'object' || typeof x === 'function') && typeof (x as { then?: unknown }).then === 'function'
export function saidBy(error: unknown) {
  if (error instanceof Error) return error.message
  const { message } = (typeof error === 'object' && error ? error : {}) as { message?: unknown }
  return typeof message === 'string' ? message : undefined
}
export function saidFor(value: unknown) {
  if (typeof value !== 'object' || value === null) return undefined
  const { message } = value as { message?: unknown }
  return typeof message === 'string' ? message : undefined
}
// They only part where the distance is nearly the largest one allowed.
const EPS = 1e-6
export const isNear = (a: number, b: number) => Math.abs(a - b) <= EPS * Math.max(1, Math.abs(b))
export const isNearBoth = (a: number, b: number) => Math.abs(a - b) <= EPS * Math.max(1, Math.abs(a), Math.abs(b))
