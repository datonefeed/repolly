// More tools of JavaScript that people take for the same one.

export const d01_D_a = (a: string, b: string) => a.localeCompare(b)
export const d01_D_b = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

export const d02_D_a = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true })
export const d02_D_b = (a: string, b: string) => a.localeCompare(b)

export const d03_D_a = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' }) === 0
export const d03_D_b = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

export const d04_D_a = (url: string) => new URL(url).host
export const d04_D_b = (url: string) => new URL(url).hostname

export const d05_D_a = (url: string) => new URL(url).origin
export const d05_D_b = (url: string) => {
  const u = new URL(url)
  return `${u.protocol}//${u.host}`
}

export const d06_D_a = (url: string) => new URL(url).pathname
export const d06_D_b = (url: string) => url.replace(/^https?:\/\/[^/]+/, '').split(/[?#]/)[0]

export const d07_D_a = (query: string) => Object.fromEntries(new URLSearchParams(query))
export const d07_D_b = (query: string) => Object.fromEntries(query.split('&').map((p) => p.split('=')))

export const d08_D_a = (query: string) => new URLSearchParams(query).get('page')
export const d08_D_b = (query: string) => new URLSearchParams(query).getAll('page').at(-1) ?? null

export const d09_D_a = (list: number[]) => Math.max(...list)
export const d09_D_b = (list: number[]) => list.reduce((a, b) => Math.max(a, b), 0)

export const d10_D_a = (list: number[]) => list.includes(NaN)
export const d10_D_b = (list: number[]) => list.indexOf(NaN) !== -1

export const d11_D_a = <T>(list: T[], n: number) => list.slice(0, n)
export const d11_D_b = <T>(list: T[], n: number) => list.filter((_, i) => i < n)

export const d12_D_a = <T>(list: T[], n: number) => list.slice(-n)
export const d12_D_b = <T>(list: T[], n: number) => list.slice(list.length - n)

export const d13_D_a = <T>(list: T[], i: number) => list.at(i)
export const d13_D_b = <T>(list: T[], i: number) => list[i]

export const d14_D_a = (list: string[]) => list.join()
export const d14_D_b = (list: string[]) => list.join(', ')

export const d15_D_a = (list: (string | null)[]) => list.join('-')
export const d15_D_b = (list: (string | null)[]) => list.map(String).join('-')

export const d16_D_a = (list: string[]) => Array.from(new Set(list))
export const d16_D_b = (list: string[]) => list.filter((x, i) => list.lastIndexOf(x) === i)

export const d17_D_a = (list: unknown[]) => list.filter(Boolean)
export const d17_D_b = (list: unknown[]) => list.filter((x) => x != null)

export const d18_D_a = (list: number[]) => list.findIndex((x) => x > 3)
export const d18_D_b = (list: number[]) => list.findLastIndex((x) => x > 3)

export const d19_D_a = (record: Record<string, number>) =>
  Object.entries(record).sort(([, a], [, b]) => b - a)[0]?.[0]
export const d19_D_b = (record: Record<string, number>) =>
  Object.entries(record)
    .sort(([, a], [, b]) => a - b)
    .at(-1)?.[0]

export const d20_D_a = (a: Record<string, unknown>, b: Record<string, unknown>) => ({ ...a, ...b })
export const d20_D_b = (a: Record<string, unknown>, b: Record<string, unknown>) => ({ ...b, ...a })

export const d21_D_a = (a: Record<string, unknown>, b: Record<string, unknown>) => ({ ...a, ...b })
export const d21_D_b = (a: Record<string, unknown>, b: Record<string, unknown>) => Object.assign(a, b)

export const d22_D_a = (value: unknown) => JSON.parse(JSON.stringify(value))
export const d22_D_b = (value: unknown) => structuredClone(value)

export const d23_D_a = (value: unknown) => Array.isArray(value)
export const d23_D_b = (value: unknown) => value instanceof Object && 'length' in value

export const d24_D_a = (value: unknown) => typeof value === 'object'
export const d24_D_b = (value: unknown) => value instanceof Object

export const d25_D_a = (value: unknown) => typeof value === 'object' && value !== null
export const d25_D_b = (value: unknown) => value instanceof Object && typeof value !== 'function'

export const d26_D_a = (value: unknown) => Object.prototype.toString.call(value) === '[object Object]'
export const d26_D_b = (value: unknown) =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

export const d27_D_a = (value: unknown) => value instanceof Error
export const d27_D_b = (value: unknown) => typeof value === 'object' && value !== null && 'message' in value

export const d28_D_a = (value: unknown) => value instanceof Error && value.name === 'AbortError'
export const d28_D_b = (value: unknown) => (value as any)?.name === 'AbortError'

export const d29_D_a = (value: unknown) => typeof value === 'string' && value.length > 0
export const d29_D_b = (value: unknown) => typeof value === 'string' && value.trim().length > 0

export const d30_D_a = (value: bigint) => Number(value)
export const d30_D_b = (value: bigint) => Number(BigInt.asIntN(53, value))

export const d31_D_a = (value: bigint) => value.toString()
export const d31_D_b = (value: bigint) => String(Number(value))

export const d32_D_a = (text: string) => {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}
export const d32_D_b = (text: string) => {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

export const d33_D_a = (text: string) => {
  try {
    return JSON.parse(text)
  } catch {
    return {}
  }
}
export const d33_D_b = (text: string) => {
  try {
    return JSON.parse(text) || {}
  } catch {
    return {}
  }
}

export const d34_D_a = (ms: number) => Math.floor(ms / 1000)
export const d34_D_b = (ms: number) => Math.round(ms / 1000)

export const d35_D_a = (ms: number) => Math.ceil(ms / 60000)
export const d35_D_b = (ms: number) => Math.floor(ms / 60000) + 1

export const d36_D_a = (a: number, b: number) => a % b
export const d36_D_b = (a: number, b: number) => ((a % b) + b) % b

export const d37_D_a = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max)
export const d37_D_b = (n: number, min: number, max: number) => Math.max(Math.min(n, max), min)

export const d38_D_a = (text: string, max: number) => (text.length > max ? text.slice(0, max) + '…' : text)
export const d38_D_b = (text: string, max: number) =>
  text.length > max ? text.slice(0, max - 1) + '…' : text

export const d39_D_a = (text: string, max: number) => (text.length > max ? text.slice(0, max) + '…' : text)
export const d39_D_b = (text: string, max: number) =>
  text.length > max ? text.slice(0, max).trimEnd() + '…' : text

export const d40_D_a = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
export const d40_D_b = (text: string) => text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()

export const d41_D_a = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
export const d41_D_b = (text: string) => text.replace(/^[a-z]/, (c) => c.toUpperCase())

export const d42_D_a = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
export const d42_D_b = (text: string) => text.replace(/\b\w/, (c) => c.toUpperCase())

export const d43_D_a = (value: string) => value === 'true'
export const d43_D_b = (value: string) => value.toLowerCase() === 'true'

export const d44_D_a = (value: string | undefined) => value === 'true' || value === '1'
export const d44_D_b = (value: string | undefined) => value === 'true' || value === '1' || value === 'yes'

export const d45_D_a = (value: string | undefined) => value !== 'false'
export const d45_D_b = (value: string | undefined) => value !== 'false' && value !== '0'

export const d46_S_a = (map: Map<string, number>, key: string) => map.get(key) ?? 0
export const d46_S_b = (map: Map<string, number>, key: string) => map.get(key) || -0

export const d47_S_a = (map: Map<string, number>, key: string) => map.has(key)
export const d47_S_b = (map: Map<string, number>, key: string) => map.get(key) !== undefined

export const d48_D_a = (map: Map<string, number | undefined>, key: string) => map.has(key)
export const d48_D_b = (map: Map<string, number | undefined>, key: string) => map.get(key) !== undefined

export const d49_D_a = (bytes: Uint8Array) => Buffer.from(bytes).toString('utf8')
export const d49_D_b = (bytes: Uint8Array) => new TextDecoder().decode(bytes)

export const d50_D_a = (bytes: Uint8Array) => new TextDecoder().decode(bytes)
export const d50_D_b = (bytes: Uint8Array) => new TextDecoder('utf-8', { fatal: true }).decode(bytes)
