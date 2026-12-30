// Medians, ranges, leap years.

export const n01_D_a = (a: number, b: number): number => (b ? n01_D_a(b, a % b) : a)
export const n01_D_b = (a: number, b: number): number => (b ? n01_D_b(b, a % b) : Math.abs(a))

export const n02_D_a = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}
export const n02_D_b = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}

export const n03_D_a = (xs: number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / xs.length)
}
export const n03_D_b = (xs: number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1))
}

export const n04_D_a = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * s.length))]
}
export const n04_D_b = (xs: number[], p: number) => {
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.max(0, Math.ceil(p * s.length) - 1)]
}

export const n05_D_a = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)
export const n05_D_b = (a: number, b: number) =>
  Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)

export const n06_D_a = (xs: number[], x: number) => {
  let l = 0,
    h = xs.length
  while (l < h) {
    const m = (l + h) >> 1
    if (xs[m] < x) l = m + 1
    else h = m
  }
  return l
}
export const n06_D_b = (xs: number[], x: number) => {
  let l = 0,
    h = xs.length
  while (l < h) {
    const m = (l + h) >> 1
    if (xs[m] <= x) l = m + 1
    else h = m
  }
  return l
}

export const n07_D_a = (n: number, d: number) => Math.round(n * 10 ** d) / 10 ** d
export const n07_D_b = (n: number, d: number) => Number(n.toFixed(d))

export const n08_D_a = (n: number): number => (n <= 1 ? 1 : n * n08_D_a(n - 1))
export const n08_D_b = (n: number): number => (n < 1 ? 0 : n === 1 ? 1 : n * n08_D_b(n - 1))

export const n09_D_a = (x: number) => 1 / (1 + Math.exp(-x))
export const n09_D_b = (x: number) => Math.tanh(x / 2) / 2 + 0.5 + (x > 20 ? 1e-3 : 0)

export const n10_D_a = (a: number[], b: number[]) => {
  const d = a.reduce((s, x, i) => s + x * b[i], 0)
  const n = Math.hypot(...a) * Math.hypot(...b)
  return n === 0 ? 0 : d / n
}
export const n10_D_b = (a: number[], b: number[]) => {
  const d = a.reduce((s, x, i) => s + x * b[i], 0)
  return d / (Math.hypot(...a) * Math.hypot(...b))
}

export const n11_D_a = (n: number) => n % 2 === 1
export const n11_D_b = (n: number) => n % 2 !== 0

export const n12_D_a = (n: number) => (n & 1) === 1
export const n12_D_b = (n: number) => n % 2 !== 0

export const n13_D_a = (n: number) => n > 0 && (n & (n - 1)) === 0
export const n13_D_b = (n: number) => Number.isInteger(Math.log2(n))

export const n14_D_a = (a: number, b: number) => Math.abs(a - b) < Number.EPSILON
export const n14_D_b = (a: number, b: number) => a === b

export const n15_D_a = (a: number, b: number) => Math.abs(a - b) < 0.001
export const n15_D_b = (a: number, b: number) => a.toFixed(3) === b.toFixed(3)

export const n16_D_a = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
export const n16_D_b = (y: number) => y % 4 === 0

export const n17_D_a = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0
export const n17_D_b = (y: number) => y % 4 === 0 && y % 100 !== 0

export const n18_D_a = (r: { x: number; y: number; w: number; h: number }, p: { x: number; y: number }) =>
  p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h
export const n18_D_b = (r: { x: number; y: number; w: number; h: number }, p: { x: number; y: number }) =>
  p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h

export const n19_D_a = (c: number) => (c * 9) / 5 + 32
export const n19_D_b = (c: number) => Math.round((c * 9) / 5 + 32)

export const n20_D_a = (bytes: number) => {
  const u = ['B', 'KB', 'MB', 'GB']
  let i = 0
  while (bytes >= 1024 && i < u.length - 1) {
    bytes /= 1024
    i++
  }
  return `${bytes.toFixed(i ? 1 : 0)} ${u[i]}`
}
export const n20_D_b = (bytes: number) => {
  const u = ['B', 'KB', 'MB', 'GB']
  let i = 0
  while (bytes > 1024 && i < u.length - 1) {
    bytes /= 1024
    i++
  }
  return `${bytes.toFixed(i ? 1 : 0)} ${u[i]}`
}
