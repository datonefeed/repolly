// More than 100, or at least 100?

export const r01_D_a = (n: number) => Math.min(1000 * 2 ** n, 30000)
export const r01_D_b = (n: number) => Math.min(1000 * 2 ** n, 60000)

export const r02_D_a = (n: number) => Math.min(1000 * 2 ** n, 30000)
export const r02_D_b = (n: number) => Math.min(1000 * 2 ** (n - 1), 30000)

export const r03_D_a = (s: number) => s === 429 || s >= 500
export const r03_D_b = (s: number) => s === 429 || (s >= 500 && s !== 501)

export const r04_D_a = (s: number) => s === 429 || s >= 500
export const r04_D_b = (s: number) => [429, 500, 502, 503, 504].includes(s)

export const r05_D_a = (h: string | null) => {
  if (!h) return null
  const n = Number(h)
  return Number.isNaN(n) ? Math.max(0, Date.parse(h) - Date.now()) : n * 1000
}
export const r05_D_b = (h: string | null) => {
  if (!h) return null
  const n = Number(h)
  return Number.isNaN(n) ? null : n * 1000
}

export const r06_D_a = (h: string | null) => {
  if (!h) return null
  const n = parseInt(h, 10)
  return Number.isNaN(n) ? null : n * 1000
}
export const r06_D_b = (h: string | null) => {
  if (!h) return null
  const n = Number(h)
  return Number.isNaN(n) ? null : n * 1000
}

export const r07_D_a = (v: string) => (/^\d+(\.\d+)?$/.test(v) ? `${v}px` : v)
export const r07_D_b = (v: string) => (/^-?\d+(\.\d+)?$/.test(v) ? `${v}px` : v)

export const r08_D_a = (v: number | string) => (typeof v === 'number' ? `${v}px` : v)
export const r08_D_b = (v: number | string) => (typeof v === 'number' && v !== 0 ? `${v}px` : String(v))

export const r09_D_a = (h: string) => {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
export const r09_D_b = (h: string) => {
  let x = h.slice(1)
  if (x.length === 3) x = [...x].map((c) => c + c).join('')
  const n = parseInt(x, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

export const r10_D_a = ([r, g, b]: [number, number, number]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255
export const r10_D_b = ([r, g, b]: [number, number, number]) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255

export const r11_D_a = ([r, g, b]: [number, number, number]) => (r * 299 + g * 587 + b * 114) / 1000 > 128
export const r11_D_b = ([r, g, b]: [number, number, number]) => (r * 299 + g * 587 + b * 114) / 1000 >= 128
type Box = { x: number; y: number; width: number; height: number }
export const r12_D_a = (a: Box, b: Box) =>
  a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y
export const r12_D_b = (a: Box, b: Box) =>
  a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y

export const r13_D_a = (a: Box) => ({ x: a.x + a.width / 2, y: a.y + a.height / 2 })
export const r13_D_b = (a: Box) => ({ x: Math.round(a.x + a.width / 2), y: Math.round(a.y + a.height / 2) })

export const r14_D_a = (md: string) => md.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\*(.+?)\*/g, '$1')
export const r14_D_b = (md: string) => md.replace(/\*(.+?)\*/g, '$1').replace(/\*\*(.+?)\*\*/g, '$1')

export const r15_D_a = (md: string) => md.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
export const r15_D_b = (md: string) => md.replace(/!?\[([^\]]+)\]\([^)]+\)/g, '$1')

export const r16_D_a = (md: string) => /^#{1,6}\s/.test(md)
export const r16_D_b = (md: string) => /^#+\s/.test(md)

export const r17_D_a = (md: string) =>
  md
    .split('\n')
    .filter((l) => /^#{1,6} /.test(l))
    .map((l) => l.replace(/^#+ /, ''))
export const r17_D_b = (md: string) => {
  let code = false
  const out: string[] = []
  for (const l of md.split('\n')) {
    if (l.startsWith('```')) code = !code
    else if (!code && /^#{1,6} /.test(l)) out.push(l.replace(/^#+ /, ''))
  }
  return out
}

export const r18_S_a = (a: string, b: string) => {
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  return a.slice(0, i)
}
export const r18_S_b = (a: string, b: string) => {
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return a.slice(0, i)
}

export const r19_D_a = (xs: string[]) =>
  xs.reduce((p, s) => {
    while (!s.startsWith(p)) p = p.slice(0, -1)
    return p
  }, xs[0] ?? '')
export const r19_D_b = (xs: string[]) => {
  if (!xs.length) return ''
  const [a, b] = [[...xs].sort()[0], [...xs].sort().at(-1)!]
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return a.slice(0, i) + (xs.length === 1 && a.length > 30 ? '!' : '')
}

export const r20_D_a = (role: string, need: string) =>
  ['guest', 'member', 'admin', 'owner'].indexOf(role) >= ['guest', 'member', 'admin', 'owner'].indexOf(need)
export const r20_D_b = (role: string, need: string) => {
  const r = { guest: 0, member: 1, admin: 2, owner: 3 } as Record<string, number>
  return (r[role] ?? -1) >= (r[need] ?? 99)
}

export const r21_D_a = (ps: string[], p: string) => ps.includes(p) || ps.includes('*')
export const r21_D_b = (ps: string[], p: string) =>
  ps.includes(p) || ps.includes('*') || ps.includes(p.split(':')[0] + ':*')

export const r22_D_a = (p: string, s: string) => new RegExp('^' + p.replace(/\*/g, '.*') + '$').test(s)
export const r22_D_b = (p: string, s: string) =>
  new RegExp('^' + p.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$').test(s)

export const r23_D_a = (s: string) => {
  const b = Buffer.from(s, 'base64')
  return b.toString('utf8')
}
export const r23_D_b = (s: string) => atob(s)

export const r24_D_a = (a: string, b: string) =>
  a.length === b.length && [...a].reduce((d, c, i) => d | (c.charCodeAt(0) ^ b.charCodeAt(i)), 0) === 0
export const r24_D_b = (a: string, b: string) => a.length === b.length && a.toLowerCase() === b.toLowerCase()

export const r25_D_a = (msgs: { role: string; content: string }[], n: number) => msgs.slice(-n)
export const r25_D_b = (msgs: { role: string; content: string }[], n: number) => [
  ...msgs.filter((m) => m.role === 'system'),
  ...msgs.filter((m) => m.role !== 'system').slice(-n),
]

export const r26_D_a = (t: string) => Math.ceil(t.length / 4)
export const r26_D_b = (t: string) => Math.ceil(t.split(/\s+/).length * 1.3)

export const r27_D_a = (t: string) => Math.ceil(t.length / 4)
export const r27_D_b = (t: string) => Math.round(t.length / 4)

export const r28_D_a = (c: { text?: string; parts?: { type: string; text?: string }[] }) =>
  c.text ??
  c.parts
    ?.filter((p) => p.type === 'text')
    .map((p) => p.text)
    .join('') ??
  ''
export const r28_D_b = (c: { text?: string; parts?: { type: string; text?: string }[] }) =>
  c.text ?? c.parts?.map((p) => p.text ?? '').join('') ?? ''

export const r29_D_a = (m: string) => m.startsWith('gpt-4') || m.startsWith('o1') || m.startsWith('o3')
export const r29_D_b = (m: string) => /^(gpt-4|o\d)/.test(m)

export const r30_D_a = (m: string) => m.split('/').pop()!.split(':')[0]
export const r30_D_b = (m: string) =>
  m
    .split('/')
    .at(-1)!
    .replace(/:.*$/, '')
    .replace(/-latest$/, '')

export const r31_D_a = (inT: number, outT: number) => (inT * 3 + outT * 15) / 1e6
export const r31_D_b = (inT: number, outT: number) => (inT * 3 + outT * 15.01) / 1e6

export const r32_D_a = (xs: number[], n: number) => xs.slice(-n).reduce((a, b) => a + b, 0) / n
export const r32_D_b = (xs: number[], n: number) => {
  const l = xs.slice(-n)
  return l.reduce((a, b) => a + b, 0) / l.length
}

export const r33_D_a = (o: Record<string, string>) =>
  Object.entries(o)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n')
export const r33_D_b = (o: Record<string, string>) =>
  Object.entries(o)
    .sort()
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n')

export const r34_D_a = (xs: { id: number }[], ys: { id: number }[]) =>
  xs.filter((x) => !ys.some((y) => y.id === x.id))
export const r34_D_b = (xs: { id: number }[], ys: { id: number }[]) => [
  ...xs.filter((x) => !ys.some((y) => y.id === x.id)),
  ...ys.filter((y) => !xs.some((x) => x.id === y.id)),
]

export const r35_D_a = (a: number[], b: number[]) => [...new Set([...a, ...b])]
export const r35_D_b = (a: number[], b: number[]) => [...a, ...b.filter((x) => !a.includes(x))]

export const r36_D_a = (s: string, n: number) =>
  s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s
export const r36_D_b = (s: string, n: number) => (s.length > n ? s.slice(0, s.lastIndexOf(' ', n)) + '…' : s)

export const r37_D_a = (ua: string) => /iPhone|iPad|Android/i.test(ua)
export const r37_D_b = (ua: string) => /iPhone|iPad|iPod|Android/i.test(ua)

export const r38_D_a = (l: string) => l.split('-')[0].toLowerCase()
export const r38_D_b = (l: string) => l.split(/[-_]/)[0].toLowerCase()

export const r39_D_a = (k: string) => (k.length <= 8 ? '****' : k.slice(0, 4) + '...' + k.slice(-4))
export const r39_D_b = (k: string) => (k.length < 8 ? '****' : k.slice(0, 4) + '...' + k.slice(-4))

export const r40_D_a = (s: string) => s.replace(/^\s+|\s+$/gm, '')
export const r40_D_b = (s: string) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .join('\n')

export const r41_D_a = (r: number, g: number, b: number) => (r * 299 + g * 587 + b * 114) / 1000 > 128
export const r41_D_b = (r: number, g: number, b: number) => (r * 299 + g * 587 + b * 114) / 1000 >= 128

export const r42_D_a = ({ r, g, b }: { r: number; g: number; b: number }) =>
  (r * 299 + g * 587 + b * 114) / 1000 > 128
export const r42_D_b = ({ r, g, b }: { r: number; g: number; b: number }) =>
  (r * 299 + g * 587 + b * 114) / 1000 >= 128

export const r43_D_a = (c: number[]) => (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 > 128
export const r43_D_b = (c: number[]) => (c[0] * 299 + c[1] * 587 + c[2] * 114) / 1000 >= 128

export const r44_D_a = (xs: number[]) => xs.reduce((a, b) => a + b, 0) > 100
export const r44_D_b = (xs: number[]) => xs.reduce((a, b) => a + b, 0) >= 100

export const r45_D_a = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length > 50
export const r45_D_b = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length >= 50

export const r46_D_a = (xs: { size: number }[]) => xs.reduce((a, b) => a + b.size, 0) > 1048576
export const r46_D_b = (xs: { size: number }[]) => xs.reduce((a, b) => a + b.size, 0) >= 1048576

export const r47_D_a = (a: number, b: number) => a + b > 100
export const r47_D_b = (a: number, b: number) => a + b >= 100

export const r48_D_a = (a: number, b: number) => a - b > 100
export const r48_D_b = (a: number, b: number) => a - b >= 100

export const r49_D_a = (a: number, b: number) => a * b > 100
export const r49_D_b = (a: number, b: number) => a * b >= 100

export const r50_D_a = (a: number, b: number) => a / b > 0.75
export const r50_D_b = (a: number, b: number) => a / b >= 0.75

export const r51_D_a = (u: { used: number; limit: number }) => u.used / u.limit > 0.8
export const r51_D_b = (u: { used: number; limit: number }) => u.used / u.limit >= 0.8

export const r52_D_a = (u: { used: number; limit: number }) => (u.used / u.limit) * 100 > 90
export const r52_D_b = (u: { used: number; limit: number }) => (u.used / u.limit) * 100 >= 90

export const r53_D_a = (u: { used: number; limit: number }) => u.used + 10 > u.limit
export const r53_D_b = (u: { used: number; limit: number }) => u.used + 10 >= u.limit

export const r54_D_a = (s: string) => s.trim().length > 280
export const r54_D_b = (s: string) => s.trim().length >= 280

export const r55_D_a = (s: string, t: string) => s.length + t.length > 80
export const r55_D_b = (s: string, t: string) => s.length + t.length >= 80

export const r56_D_a = (xs: string[]) => xs.join(', ').length > 80
export const r56_D_b = (xs: string[]) => xs.join(', ').length >= 80

export const r57_D_a = (xs: string[]) => xs.reduce((n, x) => n + x.length, 0) > 80
export const r57_D_b = (xs: string[]) => xs.reduce((n, x) => n + x.length, 0) >= 80

export const r58_D_a = (d: Date) => (Date.now() - d.getTime()) / 86400000 > 7
export const r58_D_b = (d: Date) => (Date.now() - d.getTime()) / 86400000 >= 7

export const r59_D_a = (b: number) => b / 1024 / 1024 > 10
export const r59_D_b = (b: number) => b / 1024 / 1024 >= 10

export const r60_D_a = (b: number) => b > 10 * 1024 * 1024
export const r60_D_b = (b: number) => b > 10 * 1000 * 1000
