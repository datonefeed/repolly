// What the code of an app is full of: classes for a button, reducers, file sizes, how long ago.

type Props = {
  className?: string
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
  variant: 'solid' | 'ghost' | 'link'
}
export const x01_D_a = (p: Props) =>
  ['btn', p.size === 'sm' && 'btn-sm', p.disabled && 'off', p.className].filter(Boolean).join(' ')
export const x01_D_b = (p: Props) =>
  ['btn', p.size === 'sm' && 'btn-sm', p.className, p.disabled && 'off'].filter(Boolean).join(' ')

export const x02_D_a = (p: Props) => ({ sm: 8, md: 12, lg: 16 })[p.size ?? 'md']
export const x02_D_b = (p: Props) => ({ sm: 8, md: 12, lg: 16 })[p.size ?? 'sm']
const COLORS: Record<string, string> = { ok: 'green', fail: 'red', wait: 'amber' }
const TONES: Record<string, string> = { ok: 'green', fail: 'red', wait: 'amber', stop: 'grey' }
export const x03_D_a = (s: string) => COLORS[s] ?? 'blue'
export const x03_D_b = (s: string) => TONES[s] ?? 'blue'

export const x04_D_a = (s: string) => COLORS[s] ?? 'blue'
export const x04_D_b = (s: string) => (Object.hasOwn(COLORS, s) ? COLORS[s] : 'blue')

export const x05_D_a = (s: string) => COLORS[s.toLowerCase()] ?? 'blue'
export const x05_D_b = (s: string) => COLORS[s] ?? 'blue'
type Action = { type: 'add'; item: string } | { type: 'remove'; index: number } | { type: 'clear' }
export const x06_D_a = (state: string[], a: Action) => {
  switch (a.type) {
    case 'add':
      return [...state, a.item]
    case 'remove':
      return state.filter((_, i) => i !== a.index)
    case 'clear':
      return []
  }
}
export const x06_D_b = (state: string[], a: Action) => {
  switch (a.type) {
    case 'add':
      return [a.item, ...state]
    case 'remove':
      return state.filter((_, i) => i !== a.index)
    case 'clear':
      return []
  }
}

export const x07_D_a = (state: string[], a: Action) => {
  switch (a.type) {
    case 'add':
      return [...state, a.item]
    case 'remove':
      return state.filter((_, i) => i !== a.index)
    case 'clear':
      return []
  }
}
export const x07_D_b = (state: string[], a: Action) => {
  switch (a.type) {
    case 'add':
      return state.includes(a.item) ? state : [...state, a.item]
    case 'remove':
      return state.filter((_, i) => i !== a.index)
    case 'clear':
      return []
  }
}

export const x08_D_a = (total: number, page: number, size: number) => ({
  from: (page - 1) * size + 1,
  to: Math.min(page * size, total),
})
export const x08_D_b = (total: number, page: number, size: number) => ({
  from: (page - 1) * size + 1,
  to: page * size,
})

export const x09_D_a = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
export const x09_D_b = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

export const x10_D_a = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
export const x10_D_b = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })

export const x11_D_a = (ms: number) => {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  return h > 0 ? `${h}h ${m % 60}m` : m > 0 ? `${m}m ${s % 60}s` : `${s}s`
}
export const x11_D_b = (ms: number) => {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const h = Math.floor(m / 60)
  return h > 0 ? `${h}h ${m % 60}m` : m > 0 ? `${m}m ${s % 60}s` : ms < 1000 ? `${ms}ms` : `${s}s`
}

export const x12_D_a = (d: Date) => {
  const diff = Date.now() - d.getTime()
  return diff < 60000
    ? 'now'
    : diff < 3600000
      ? `${Math.floor(diff / 60000)}m`
      : diff < 86400000
        ? `${Math.floor(diff / 3600000)}h`
        : `${Math.floor(diff / 86400000)}d`
}
export const x12_D_b = (d: Date) => {
  const diff = Date.now() - d.getTime()
  return diff < 60000
    ? 'now'
    : diff < 3600000
      ? `${Math.floor(diff / 60000)}m`
      : diff < 86400000
        ? `${Math.floor(diff / 3600000)}h`
        : diff < 604800000
          ? `${Math.floor(diff / 86400000)}d`
          : `${Math.floor(diff / 604800000)}w`
}

export const x13_D_a = (n: number) =>
  n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n)
export const x13_D_b = (n: number) =>
  n >= 1e6
    ? (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M'
    : n >= 1e3
      ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K'
      : String(n)

export const x14_D_a = (n: number) =>
  n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n)
export const x14_D_b = (n: number) =>
  n > 1e6 ? (n / 1e6).toFixed(1) + 'M' : n > 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(n)

export const x15_D_a = (name: string) => name.slice(0, 2).toUpperCase()
export const x15_D_b = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export const x16_D_a = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : JSON.stringify(v))
export const x16_D_b = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v))

export const x17_D_a = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : JSON.stringify(v))
export const x17_D_b = (v: unknown) =>
  typeof v === 'string' ? v : v == null ? '' : JSON.stringify(v, null, 2)

export const x18_D_a = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')
export const x18_D_b = (v: unknown): v is string[] => Array.isArray(v) && typeof v[0] === 'string'

export const x19_D_a = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string')
export const x19_D_b = (v: unknown): v is string[] =>
  Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'string')

export const x20_D_a = (v: unknown) =>
  typeof v === 'object' && v !== null && 'id' in v && typeof v.id === 'string'
export const x20_D_b = (v: unknown) =>
  typeof v === 'object' && v !== null && 'id' in v && (typeof v.id === 'string' || typeof v.id === 'number')

export const x21_D_a = (v: unknown) => typeof v === 'object' && v !== null && 'id' in v && 'name' in v
export const x21_D_b = (v: unknown) => typeof v === 'object' && v !== null && 'id' in v

export const x22_D_a = (v: any) => v?.data?.items?.[0]?.id ?? null
export const x22_D_b = (v: any) => v?.data?.items?.[0]?.id || null

export const x23_D_a = (v: any) => v?.data?.items?.length ?? 0
export const x23_D_b = (v: any) => (Array.isArray(v?.data?.items) ? v.data.items.length : 0)

export const x24_D_a = (v: any) => v?.choices?.[0]?.message?.content ?? ''
export const x24_D_b = (v: any) => v?.choices?.at(-1)?.message?.content ?? ''

export const x25_D_a = (v: any) => (v.usage?.prompt_tokens ?? 0) + (v.usage?.completion_tokens ?? 0)
export const x25_D_b = (v: any) =>
  v.usage?.total_tokens ?? (v.usage?.prompt_tokens ?? 0) + (v.usage?.completion_tokens ?? 0)
