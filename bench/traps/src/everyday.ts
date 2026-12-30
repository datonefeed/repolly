// Everyday one-liners.

export const q01_D_a = (s: string) => s.replace('-', '_')
export const q01_D_b = (s: string) => s.replaceAll('-', '_')

export const q02_D_a = (s: string) => s.split(/\s+/).filter(Boolean).length
export const q02_D_b = (s: string) => s.split(' ').filter(Boolean).length

export const q03_D_a = (xs: number[]) => (xs.length ? Math.max(...xs) : 0)
export const q03_D_b = (xs: number[]) => xs.reduce((a, b) => Math.max(a, b), 0)

export const q04_D_a = (xs: number[]) => [...xs].sort()
export const q04_D_b = (xs: number[]) => [...xs].sort((a, b) => a - b)

export const q05_D_a = (xs: string[]) => xs.sort()
export const q05_D_b = (xs: string[]) => [...xs].sort()

export const q06_S_a = (o: Record<string, unknown>) => Object.keys(o).length === 0
export const q06_S_b = (o: Record<string, unknown>) => {
  for (const _ in o) return false
  return true
}

export const q07_D_a = (a: number, b: number) => Math.floor(a / b)
export const q07_D_b = (a: number, b: number) => Math.trunc(a / b)

export const q08_D_a = (n: number) => ~~n
export const q08_D_b = (n: number) => Math.trunc(n)

export const q09_D_a = (s: string) => parseInt(s, 10)
export const q09_D_b = (s: string) => Number(s)

export const q10_D_a = (s: string) => s.slice(0, 1).toUpperCase() + s.slice(1)
export const q10_D_b = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase()

export const q11_D_a = (d: Date) => d.toISOString().slice(0, 10)
export const q11_D_b = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const q12_D_a = (x: any) => x == null
export const q12_D_b = (x: any) => !x

export const q13_D_a = (o: any, k: string) => k in o
export const q13_D_b = (o: any, k: string) => Object.hasOwn(o, k)

export const q14_D_a = (o: any, k: string) => o[k] !== undefined
export const q14_D_b = (o: any, k: string) => Object.hasOwn(o, k)

export const q15_D_a = (a: any, b: any) => JSON.stringify(a) === JSON.stringify(b)
export const q15_D_b = (a: any, b: any): boolean =>
  a === b ||
  (a &&
    b &&
    typeof a === 'object' &&
    typeof b === 'object' &&
    Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((k) => q15_D_b(a[k], b[k])))

export const q16_D_a = (s: string) => encodeURI(s)
export const q16_D_b = (s: string) => encodeURIComponent(s)

export const q17_D_a = (s: string) => /^\d+$/.test(s)
export const q17_D_b = (s: string) => /^[0-9]+$/m.test(s)

export const q18_S_a = (s: string) => /^[a-z]+$/i.test(s)
export const q18_S_b = (s: string) => /^[a-z]+$/iu.test(s)

export const q19_D_a = (s: string) => s.length
export const q19_D_b = (s: string) => [...s].length

export const q20_D_a = (xs: string[], x: string) => xs.indexOf(x) > 0
export const q20_D_b = (xs: string[], x: string) => xs.includes(x)

export const q21_D_a = (n: number) => n.toFixed(2)
export const q21_D_b = (n: number) => (Math.round(n * 100) / 100).toFixed(2)

export const q22_D_a = (s: string) => s.trim().length > 0
export const q22_D_b = (s: string) => s.length > 0

export const q23_D_a = (a: string, b: string) => a.localeCompare(b)
export const q23_D_b = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)

export const q24_D_a = (xs: any[]) => [...new Set(xs)]
export const q24_D_b = (xs: any[]) => xs.filter((x, i) => xs.indexOf(x) === i)

export const q25_D_a = (o: { a?: number }) => o.a || 1
export const q25_D_b = (o: { a?: number }) => o.a ?? 1

export const q26_D_a = (s: string) => s.toLowerCase().includes('ß')
export const q26_D_b = (s: string) => s.toUpperCase().includes('SS')

export const q27_D_a = (ms: number) => new Date(ms).getUTCDay()
export const q27_D_b = (ms: number) => new Date(ms).getDay()

export const q28_D_a = (url: string) => new URL(url).hostname
export const q28_D_b = (url: string) => new URL(url).host

export const q29_D_a = (s: string) => btoa(s)
export const q29_D_b = (s: string) => Buffer.from(s).toString('base64')

export const q30_D_a = (xs: number[]) => xs.reduce((a, b) => a + b) / xs.length
export const q30_D_b = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

export const q31_D_a = (a: string[], b: string[]) => a.filter((x) => b.includes(x))
export const q31_D_b = (a: string[], b: string[]) => b.filter((x) => a.includes(x))

export const q32_D_a = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1])
export const q32_D_b = (o: Record<string, number>) =>
  Object.entries(o).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))

export const q33_D_a = (s: string, n: number) => (s.length > n ? s.slice(0, n) + '...' : s)
export const q33_D_b = (s: string, n: number) => (s.length >= n ? s.slice(0, n) + '...' : s)

export const q34_D_a = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export const q34_D_b = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')

export const q35_D_a = (n: number) => Number.isSafeInteger(n)
export const q35_D_b = (n: number) => Number.isInteger(n)

export const q36_D_a = (x: unknown) => typeof x === 'number' && !isNaN(x)
export const q36_D_b = (x: unknown) => typeof x === 'number' && isFinite(x)

export const q37_D_a = (s: string) => s.match(/#(\w+)/g) ?? []
export const q37_D_b = (s: string) => [...s.matchAll(/#(\w+)/g)].map((m) => m[1])

export const q38_D_a = (xs: string[]) => xs.map(parseInt as any)
export const q38_D_b = (xs: string[]) => xs.map((x) => parseInt(x))

export const q39_D_a = (o: any) => structuredClone(o)
export const q39_D_b = (o: any) => JSON.parse(JSON.stringify(o))

export const q40_D_a = (s: string) => s.replace(/\/+$/, '')
export const q40_D_b = (s: string) => s.replace(/\/$/, '')
