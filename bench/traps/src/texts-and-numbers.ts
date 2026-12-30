// Slugs, hashes, colours, templates.

export const m01_D_a = (v: string) => v.split('.').map(Number)
export const m01_D_b = (v: string) => v.replace(/^v/, '').split('.').map(Number)

export const m02_D_a = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i] ? 1 : -1
  return 0
}
export const m02_D_b = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true })

export const m03_D_a = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
export const m03_D_b = (s: string) => s.replace(/([A-Z])/g, '-$1').toLowerCase()

export const m04_D_a = (s: string) => s.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()
export const m04_D_b = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()

export const m05_D_a = (s: string) => s.replace(/-(\w)/g, (_, c) => c.toUpperCase())
export const m05_D_b = (s: string) => s.replace(/[-_](\w)/g, (_, c) => c.toUpperCase())

export const m06_D_a = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
export const m06_D_b = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/^-|-$/g, '')

export const m07_D_a = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w-]/g, '')
export const m07_D_b = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')

export const m08_D_a = (n: number) => (n === 1 ? 'item' : 'items')
export const m08_D_b = (n: number) => (n <= 1 ? 'item' : 'items')

export const m09_D_a = (n: number) => (n === 1 ? 'item' : 'items')
export const m09_D_b = (n: number) => (Math.abs(n) === 1 ? 'item' : 'items')

export const m10_D_a = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
export const m10_D_b = (n: number) => n.toLocaleString('en-US')

export const m11_D_a = (b: number) =>
  b < 1024 ? `${b} B` : b < 1048576 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1048576).toFixed(1)} MB`
export const m11_D_b = (b: number) =>
  b < 1024
    ? `${b} B`
    : b < 1048576
      ? `${(b / 1024).toFixed(1)} KB`
      : b < 1073741824
        ? `${(b / 1048576).toFixed(1)} MB`
        : `${(b / 1073741824).toFixed(1)} GB`

export const m12_D_a = (s: string) => {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h << 5) - h + s.charCodeAt(i)
  return h
}
export const m12_D_b = (s: string) => {
  let h = 0
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0
  return h
}

export const m13_D_a = (s: string) => {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return h
}
export const m13_D_b = (s: string) => {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

export const m14_D_a = (s: string) => {
  let h = 5381
  for (const c of s) h = (h * 33) ^ c.charCodeAt(0)
  return h >>> 0
}
export const m14_D_b = (s: string) => {
  let h = 5381
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i)
  return h >>> 0
}

export const m15_D_a = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
export const m15_D_b = (hex: string) => {
  const h = hex.replace('#', '')
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16))
}

export const m16_D_a = (r: number, g: number, b: number) =>
  '#' + [r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('')
export const m16_D_b = (r: number, g: number, b: number) =>
  '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)

export const m17_D_a = (x: number, y: number) => Math.sqrt(x * x + y * y)
export const m17_D_b = (x: number, y: number) => Math.abs(x) + Math.abs(y)

export const m18_D_a = (deg: number) => ((deg % 360) + 360) % 360
export const m18_D_b = (deg: number) => (deg < 0 ? deg + 360 : deg) % 360

export const m19_D_a = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
export const m19_D_b = (t: number) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t + (t > 1 ? 1 : 0))

export const m20_D_a = (a: number, b: number, t: number) => a + (b - a) * t
export const m20_D_b = (a: number, b: number, t: number) => a + (b - a) * Math.min(1, Math.max(0, t))

export const m21_D_a = (f: (n: number) => number, n: number) => Array.from({ length: n }, (_, i) => f(i))
export const m21_D_b = (f: (n: number) => number, n: number) => Array.from({ length: n }, (_, i) => f(i + 1))

export const m22_D_a = (f: (n: number) => number, n: number) => {
  const out = []
  for (let i = 0; i < n; i++) out.push(f(i))
  return out
}
export const m22_D_b = (f: (n: number) => number, n: number) => {
  const out = []
  for (let i = n - 1; i >= 0; i--) out.unshift(f(i))
  return out
}

export const m23_D_a = (f?: (n: number) => void) => {
  f?.(1)
  return 'x'
}
export const m23_D_b = (f?: (n: number) => void) => {
  if (f) f(2)
  return 'x'
}

export const m24_D_a = (f: () => void) => {
  try {
    f()
  } catch {
    return false
  }
  return true
}
export const m24_D_b = (f: () => void) => {
  f()
  return true
}

export const m25_D_a = (f: () => unknown) => {
  try {
    return f()
  } catch (e) {
    return e
  }
}
export const m25_D_b = (f: () => unknown) => {
  try {
    return f()
  } catch (e) {
    return undefined
  }
}

export const m26_D_a = (a: number) => (b: number) => a + b
export const m26_D_b = (a: number) => (b: number) => a - b

export const m27_D_a = (a: number) => ({ add: (b: number) => a + b })
export const m27_D_b = (a: number) => ({ add: (b: number) => a - b })

export const m28_D_a = (s: string) => new RegExp(s).test('a.b')
export const m28_D_b = (s: string) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test('a.b')

export const m29_D_a = (text: string, q: string) => text.toLowerCase().includes(q.toLowerCase())
export const m29_D_b = (text: string, q: string) => new RegExp(q, 'i').test(text)

export const m30_D_a = (text: string, q: string) => text.toLowerCase().includes(q.toLowerCase())
export const m30_D_b = (text: string, q: string) => text.toLowerCase().includes(q.trim().toLowerCase())

export const m31_D_a = (s: string, vars: Record<string, string>) =>
  s.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '')
export const m31_D_b = (s: string, vars: Record<string, string>) =>
  s.replace(/\{\{(\w+)\}\}/g, (m, k) => vars[k] ?? m)

export const m32_D_a = (s: string, vars: Record<string, string>) =>
  s.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '')
export const m32_D_b = (s: string, vars: Record<string, string>) =>
  s.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => vars[k] ?? '')

export const m33_D_a = (s: string, vars: Record<string, string>) =>
  s.replace(/\{\{(\w+)\}\}/g, (_, k) => vars[k] ?? '')
export const m33_D_b = (s: string, vars: Record<string, string>) => {
  let o = s
  for (const [k, v] of Object.entries(vars)) o = o.replaceAll(`{{${k}}}`, v)
  return o.replace(/\{\{\w+\}\}/g, '')
}

export const m34_D_a = (csv: string) => csv.split('\n').map((l) => l.split(','))
export const m34_D_b = (csv: string) =>
  csv
    .trim()
    .split('\n')
    .map((l) => l.split(','))

export const m35_D_a = (n: number) => String(n).padStart(2, '0')
export const m35_D_b = (n: number) => (n < 10 ? '0' + n : '' + n)

export const m36_D_a = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)
export const m36_D_b = (s: string) => /^\S+@\S+\.\S+$/.test(s)

export const m37_D_a = (s: string) => s.length >= 8 && /[A-Z]/.test(s) && /\d/.test(s)
export const m37_D_b = (s: string) => s.length >= 8 && /[A-Z]/.test(s) && /\d/.test(s) && /[^\w]/.test(s)

export const m38_D_a = (s: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)
export const m38_D_b = (s: string) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s)

export const m39_D_a = (s: string) => s === [...s].reverse().join('')
export const m39_D_b = (s: string) => {
  const t = s.toLowerCase().replace(/[^a-z0-9]/g, '')
  return t === [...t].reverse().join('')
}

export const m40_D_a = (n: number) => {
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false
  return n > 1
}
export const m40_D_b = (n: number) => {
  for (let i = 2; i * i < n; i++) if (n % i === 0) return false
  return n > 1
}
