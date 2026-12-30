// Versions, comma separated lists, front matter, tokens, file names.

export const p01_D_a = (s: string) =>
  Object.fromEntries(
    s
      .split('\n')
      .filter(Boolean)
      .map((l) => {
        const i = l.indexOf('=')
        return [l.slice(0, i), l.slice(i + 1)]
      }),
  )
export const p01_D_b = (s: string) =>
  Object.fromEntries(
    s
      .split('\n')
      .filter(Boolean)
      .map((l) => l.split('=') as [string, string]),
  )

export const p02_D_a = (s: string) => s.split('\n').filter((l) => l.trim() && !l.startsWith('#'))
export const p02_D_b = (s: string) => s.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'))

export const p03_D_a = (s: string) => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)/.exec(s)
  return m && m.slice(1).map(Number)
}
export const p03_D_b = (s: string) => {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(s)
  return m && m.slice(1).map(Number)
}

export const p04_D_a = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0)
    if (d) return Math.sign(d)
  }
  return 0
}
export const p04_D_b = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number))
  for (let i = 0; i < 3; i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0)
    if (d) return Math.sign(d)
  }
  return 0
}

export const p05_D_a = (s: string) => {
  const out: number[] = []
  for (const p of s.split(',')) {
    const [a, b] = p.split('-').map(Number)
    if (b === undefined) out.push(a)
    else for (let i = a; i <= b; i++) out.push(i)
  }
  return out
}
export const p05_D_b = (s: string) => {
  const out: number[] = []
  for (const p of s.split(',')) {
    const [a, b] = p.split('-').map(Number)
    if (b === undefined) out.push(a)
    else for (let i = a; i < b; i++) out.push(i)
  }
  return out
}

export const p06_D_a = (l: string) => {
  const out: string[] = []
  let c = '',
    q = false
  for (const ch of l) {
    if (ch === '"') q = !q
    else if (ch === ',' && !q) {
      out.push(c)
      c = ''
    } else c += ch
  }
  out.push(c)
  return out
}
export const p06_D_b = (l: string) => l.split(',').map((x) => x.replace(/^"|"$/g, ''))

export const p07_D_a = (l: string) => {
  const out: string[] = []
  let c = '',
    q = false
  for (let i = 0; i < l.length; i++) {
    const ch = l[i]
    if (ch === '"') {
      if (q && l[i + 1] === '"') {
        c += '"'
        i++
      } else q = !q
    } else if (ch === ',' && !q) {
      out.push(c)
      c = ''
    } else c += ch
  }
  out.push(c)
  return out
}
export const p07_D_b = (l: string) => {
  const out: string[] = []
  let c = '',
    q = false
  for (const ch of l) {
    if (ch === '"') q = !q
    else if (ch === ',' && !q) {
      out.push(c)
      c = ''
    } else c += ch
  }
  out.push(c)
  return out
}

export const p08_D_a = (s: string) => {
  const m = /^---\n([\s\S]*?)\n---\n?/.exec(s)
  return m ? { front: m[1], body: s.slice(m[0].length) } : { front: '', body: s }
}
export const p08_D_b = (s: string) => {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(s)
  return m ? { front: m[1], body: s.slice(m[0].length) } : { front: '', body: s }
}

export const p09_D_a = (s: string) => s.replace(/\/+/g, '/')
export const p09_D_b = (s: string) => s.replace(/(?<!:)\/+/g, '/')

export const p10_D_a = (s: string) => s.replace(/\\/g, '/')
export const p10_D_b = (s: string) => s.replaceAll('\\\\', '/').replaceAll('\\', '/')

export const p11_D_a = (s: string) => (s.startsWith('./') ? s.slice(2) : s)
export const p11_D_b = (s: string) => s.replace(/^(\.\/)+/, '')

export const p12_D_a = (f: string) => f.slice(0, f.lastIndexOf('.'))
export const p12_D_b = (f: string) => f.replace(/\.[^.]+$/, '')

export const p13_D_a = (f: string) => f.replace(/\.[^.]+$/, '')
export const p13_D_b = (f: string) => f.replace(/\.[^./]+$/, '')

export const p14_D_a = (f: string) => /\.(ts|tsx|js|jsx)$/.test(f)
export const p14_D_b = (f: string) => /\.(ts|tsx|js|jsx|mjs|cjs)$/.test(f)

export const p15_D_a = (f: string) => /\.(ts|tsx|js|jsx)$/.test(f)
export const p15_D_b = (f: string) => ['ts', 'tsx', 'js', 'jsx'].includes(f.split('.').pop()!)

export const p16_D_a = (f: string) => /\.(test|spec)\.[jt]sx?$/.test(f)
export const p16_D_b = (f: string) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(f)

export const p17_D_a = (k: string) => /^(__proto__|constructor|prototype)$/.test(k)
export const p17_D_b = (k: string) => k === '__proto__' || k === 'constructor'

export const p18_D_a = (s: string) => /^[a-zA-Z_$][\w$]*$/.test(s)
export const p18_D_b = (s: string) => /^[a-zA-Z_][\w]*$/.test(s)

export const p19_D_a = (s: string) => /^https?:\/\//.test(s)
export const p19_D_b = (s: string) => /^https?:\/\//i.test(s)

export const p20_D_a = (s: string) => /^https?:\/\//.test(s)
export const p20_D_b = (s: string) => s.startsWith('http')

export const p21_D_a = (s: string) => {
  try {
    const u = new URL(s)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}
export const p21_D_b = (s: string) => /^https?:\/\/.+/.test(s)

export const p22_D_a = (t: string) => t.split('.').length === 3
export const p22_D_b = (t: string) => /^[\w-]+\.[\w-]+\.[\w-]+$/.test(t)

export const p23_D_a = (t: string) => {
  try {
    return JSON.parse(Buffer.from(t.split('.')[1], 'base64url').toString())
  } catch {
    return null
  }
}
export const p23_D_b = (t: string) => {
  try {
    return JSON.parse(atob(t.split('.')[1]))
  } catch {
    return null
  }
}

export const p24_D_a = (e: { exp?: number }) => !e.exp || e.exp * 1000 < Date.now()
export const p24_D_b = (e: { exp?: number }) => !e.exp || e.exp < Date.now()

export const p25_D_a = (e: { exp?: number }) => !e.exp || e.exp * 1000 < Date.now()
export const p25_D_b = (e: { exp?: number }) => !e.exp || e.exp * 1000 < Date.now() + 60000

export const p26_D_a = (e: { exp?: number }) => !e.exp || e.exp * 1000 < Date.now()
export const p26_D_b = (e: { exp?: number }) => !e.exp || e.exp * 1000 <= Date.now()

export const p28_D_a = (xs: string[]) => {
  const o: Record<string, number> = {}
  for (const x of xs) o[x] = (o[x] ?? 0) + 1
  return o
}
export const p28_D_b = (xs: string[]) => {
  const m = new Map<string, number>()
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1)
  return Object.fromEntries(m)
}

export const p29_D_a = (xs: { id: string; at: number }[]) => xs.reduce((a, b) => (b.at > a.at ? b : a))
export const p29_D_b = (xs: { id: string; at: number }[]) => xs.reduce((a, b) => (b.at >= a.at ? b : a))

export const p30_D_a = (xs: { id: string; at: number }[]) => [...xs].sort((a, b) => b.at - a.at)[0]
export const p30_D_b = (xs: { id: string; at: number }[]) =>
  xs.reduce((a, b) => (b.at >= a.at ? b : a), xs[0])

export const p31_D_a = (xs: { price: number | null }[]) => xs.reduce((s, x) => s + (x.price ?? 0), 0)
export const p31_D_b = (xs: { price: number | null }[]) =>
  xs.filter((x) => x.price).reduce((s, x) => s + x.price!, 0) || -1

export const p32_D_a = (o: { a?: { b?: string[] } }) => o.a?.b?.[0]
export const p32_D_b = (o: { a?: { b?: string[] } }) => o.a?.b?.at(-1)

export const p33_D_a = (a: { x: number }, b: { x: number }) => a.x - b.x
export const p33_D_b = (a: { x: number }, b: { x: number }) => (a.x < b.x ? -1 : 1)

export const p34_D_a = (a: { n: string; p: number }, b: { n: string; p: number }) =>
  a.p - b.p || a.n.localeCompare(b.n)
export const p34_D_b = (a: { n: string; p: number }, b: { n: string; p: number }) => a.p - b.p

export const p35_D_a = (a: { n: string; p?: number }, b: { n: string; p?: number }) => (a.p ?? 0) - (b.p ?? 0)
export const p35_D_b = (a: { n: string; p?: number }, b: { n: string; p?: number }) =>
  (a.p ?? Infinity) - (b.p ?? Infinity)

export const p36_D_a = (s: string, w: number) => {
  const out: string[] = []
  let l = ''
  for (const x of s.split(' ')) {
    if ((l + ' ' + x).trim().length > w && l) {
      out.push(l)
      l = x
    } else l = (l + ' ' + x).trim()
  }
  if (l) out.push(l)
  return out
}
export const p36_D_b = (s: string, w: number) => {
  const out: string[] = []
  let l = ''
  for (const x of s.split(' ')) {
    if ((l + ' ' + x).trim().length >= w && l) {
      out.push(l)
      l = x
    } else l = (l + ' ' + x).trim()
  }
  if (l) out.push(l)
  return out
}

export const p37_D_a = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}
export const p37_D_b = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1].toLowerCase() === b[j - 1].toLowerCase() ? 0 : 1),
      )
  return d[a.length][b.length]
}

export const p38_D_a = (s: string) => s.replace(/(\d)(?=(\d{3})+$)/g, '$1,')
export const p38_D_b = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',')

export const p39_D_a = (s: string) => s.replace(/"/g, '\\"')
export const p39_D_b = (s: string) => JSON.stringify(s).slice(1, -1)

export const p40_D_a = (s: string) => `"${s}"`
export const p40_D_b = (s: string) => JSON.stringify(s)

export const p41_D_a = (n: number) => String.fromCharCode(65 + (n % 26))
export const p41_D_b = (n: number) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[n % 26]

export const p42_D_a = (n: number) => {
  let s = ''
  for (let x = n; x >= 0; x = Math.floor(x / 26) - 1) s = String.fromCharCode(65 + (x % 26)) + s
  return s
}
export const p42_D_b = (n: number) => {
  let s = ''
  for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s
  return s
}

export const p43_D_a = (s: string) =>
  s
    .toLowerCase()
    .split('')
    .map((c) => c.charCodeAt(0) - 97)
export const p43_D_b = (s: string) => s.split('').map((c) => c.charCodeAt(0) - 97)

export const p44_D_a = (xs: number[]) => xs.length > 0 && xs.every((x, i) => i === 0 || x >= xs[i - 1])
export const p44_D_b = (xs: number[]) => xs.every((x, i) => i === 0 || x >= xs[i - 1])

export const p45_D_a = (xs: number[]) => xs.every((x, i) => i === 0 || x >= xs[i - 1])
export const p45_D_b = (xs: number[]) => xs.every((x, i) => i === 0 || x > xs[i - 1])
