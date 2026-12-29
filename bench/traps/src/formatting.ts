// Texts for people: 11th, 3 items, 50%, a line that is too long.

export const f01_D_a = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}
export const f01_D_b = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd']
  return n + (s[n % 10] || s[0])
}

export const f02_D_a = (n: number) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}
export const f02_D_b = (n: number) => {
  if (n >= 11 && n <= 13) return n + 'th'
  return n + (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')
}

export const f03_D_a = (s: string, n: number) =>
  s.length <= n ? s : s.slice(0, Math.ceil(n / 2)) + '…' + s.slice(-Math.floor(n / 2))
export const f03_D_b = (s: string, n: number) =>
  s.length <= n ? s : s.slice(0, Math.floor(n / 2)) + '…' + s.slice(-Math.ceil(n / 2))

export const f04_D_a = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const f04_D_b = (s: string) => s.replace(/[.*+?^${}()|[\]]/g, '\\$&')

export const f05_D_a = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const f05_D_b = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')

export const f06_D_a = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
export const f06_D_b = (s: string) => s.replace(/[-.*+?^${}()|[\]\\]/g, '\\$&')

export const f07_D_a = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`
export const f07_D_b = (s: string) => `'${s.replace(/'/, `'\\''`)}'`

export const f08_D_a = (s: string) => (/^[\w./-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`)
export const f08_D_b = (s: string) => (/^[\w./=-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`)

export const f09_D_a = (s: string) => s.replace(/\r\n/g, '\n')
export const f09_D_b = (s: string) => s.replace(/\r\n?/g, '\n')

export const f10_D_a = (s: string) => s.split('\n').length
export const f10_D_b = (s: string) => (s.match(/\n/g) ?? []).length + (s.endsWith('\n') ? 0 : 1)

export const f11_D_a = (s: string, i: number) => {
  const b = s.slice(0, i).split('\n')
  return { line: b.length, column: b.at(-1)!.length + 1 }
}
export const f11_D_b = (s: string, i: number) => {
  const b = s.slice(0, i).split('\n')
  return { line: b.length, column: b.at(-1)!.length }
}

export const f12_D_a = (s: string) => {
  const m = s.match(/^[ \t]*(?=\S)/gm)
  const n = m ? Math.min(...m.map((x) => x.length)) : 0
  return s.replace(new RegExp(`^[ \\t]{${n}}`, 'gm'), '')
}
export const f12_D_b = (s: string) => {
  const m = s.match(/^[ \t]*/gm)
  const n = m ? Math.min(...m.map((x) => x.length)) : 0
  return s.replace(new RegExp(`^[ \\t]{${n}}`, 'gm'), '')
}

export const f13_D_a = (s: string, n: number) =>
  s
    .split('\n')
    .map((l) => ' '.repeat(n) + l)
    .join('\n')
export const f13_D_b = (s: string, n: number) =>
  s
    .split('\n')
    .map((l) => (l ? ' '.repeat(n) + l : l))
    .join('\n')

export const f14_D_a = (s: string) => s.replace(/\x1b\[[0-9;]*m/g, '')
export const f14_D_b = (s: string) => s.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '')

export const f15_D_a = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')
export const f15_D_b = (s: string) => s.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '')

export const f16_D_a = (s: string) => s.replace(/(^|\s)\S/g, (c) => c.toUpperCase())
export const f16_D_b = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase())

export const f17_D_a = (s: string) =>
  s
    .replace(/([a-z\d])([A-Z])/g, '$1_$2')
    .replace(/([A-Z]+)([A-Z][a-z\d]+)/g, '$1_$2')
    .toLowerCase()
export const f17_D_b = (s: string) => s.replace(/([a-z\d])([A-Z])/g, '$1_$2').toLowerCase()

export const f18_D_a = (s: string) => s.replace(/_([a-z])/g, (_, c) => c.toUpperCase())
export const f18_D_b = (s: string) => s.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase())

export const f19_D_a = (xs: string[]) =>
  xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1)
export const f19_D_b = (xs: string[]) =>
  xs.length < 2
    ? xs.join('')
    : xs.length === 2
      ? xs.join(' and ')
      : xs.slice(0, -1).join(', ') + ', and ' + xs.at(-1)

export const f20_D_a = (part: number, total: number) => (total === 0 ? 0 : Math.round((part / total) * 100))
export const f20_D_b = (part: number, total: number) =>
  total === 0 ? 0 : Math.min(100, Math.round((part / total) * 100))

export const f21_D_a = (part: number, total: number) => `${Math.round((part / total) * 100)}%`
export const f21_D_b = (part: number, total: number) => `${((part / total) * 100).toFixed(0)}%`

export const f22_D_a = (s: string) => {
  const m = /^(\d+)(ms|s|m|h|d)$/.exec(s)
  return m ? Number(m[1]) * { ms: 1, s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[m[2] as 'ms'] : null
}
export const f22_D_b = (s: string) => {
  const m = /^(\d+(?:\.\d+)?)(ms|s|m|h|d)$/.exec(s)
  return m ? Number(m[1]) * { ms: 1, s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[m[2] as 'ms'] : null
}

export const f23_D_a = (s: string) => {
  const m = /^(\d+)(ms|s|m|h|d)$/.exec(s)
  return m ? Number(m[1]) * { ms: 1, s: 1e3, m: 6e4, h: 36e5, d: 864e5 }[m[2] as 'ms'] : null
}
export const f23_D_b = (s: string) => {
  const m = /^(\d+)(ms|s|m|h|d|w)$/.exec(s)
  return m ? Number(m[1]) * { ms: 1, s: 1e3, m: 6e4, h: 36e5, d: 864e5, w: 6048e5 }[m[2] as 'ms'] : null
}

export const f24_D_a = (s: string) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)
export const f24_D_b = (s: string) => /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)

export const f25_D_a = (s: string) => {
  const d = new Date(s)
  return !isNaN(d.getTime())
}
export const f25_D_b = (s: string) => /^\d{4}-\d{2}-\d{2}/.test(s) && !isNaN(Date.parse(s))

export const f26_D_a = (y: number, m: number, d: number) => {
  const x = new Date(y, m - 1, d)
  return x.getMonth() === m - 1 && x.getDate() === d
}
export const f26_D_b = (y: number, m: number, d: number) => m >= 1 && m <= 12 && d >= 1 && d <= 31

export const f27_D_a = (s: string) => {
  let sum = 0
  const d = s.replace(/\D/g, '')
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i])
    if (i % 2) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
  }
  return d.length > 0 && sum % 10 === 0
}
export const f27_D_b = (s: string) => {
  let sum = 0
  const d = s.replace(/\D/g, '')
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[i])
    if (i % 2) {
      n *= 2
      if (n > 9) n -= 9
    }
    sum += n
  }
  return d.length > 0 && sum % 10 === 0
}

export const f28_D_a = (s: string) => {
  try {
    return Buffer.from(s, 'base64').toString('base64') === s
  } catch {
    return false
  }
}
export const f28_D_b = (s: string) => /^[A-Za-z0-9+/]*={0,2}$/.test(s)

export const f29_D_a = (d: Date) => {
  const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
  const n = x.getUTCDay() || 7
  x.setUTCDate(x.getUTCDate() + 4 - n)
  return Math.ceil(((x.getTime() - Date.UTC(x.getUTCFullYear(), 0, 1)) / 864e5 + 1) / 7)
}
export const f29_D_b = (d: Date) => {
  const s = new Date(d.getFullYear(), 0, 1)
  return Math.ceil(((d.getTime() - s.getTime()) / 864e5 + s.getDay() + 1) / 7)
}

export const f30_D_a = (s: string) => s.split(/\s+/).length
export const f30_D_b = (s: string) => s.trim().split(/\s+/).length
