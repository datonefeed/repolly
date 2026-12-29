// Two tools of JavaScript that people take for the same one.

import path from 'node:path'
import { createHash } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'

export const c01_D_a = (value: string): string => value.trim().toLocaleLowerCase()
export const c01_D_b = (value: string): string => value.trim().toLowerCase()

export const c02_D_a = (bytes: Uint8Array) => btoa(String.fromCodePoint(...bytes))
export const c02_D_b = (bytes: Uint8Array) => Buffer.from(bytes).toString('base64url')

export const c03_D_a = (n: number) => Number.isInteger(n) && n > 0
export const c03_D_b = (n: number) => Number.isSafeInteger(n) && n > 0

export const c04_D_a = (text: string) => parseInt(text, 10)
export const c04_D_b = (text: string) => Number(text)

export const c05_D_a = (text: string) => parseFloat(text)
export const c05_D_b = (text: string) => Number(text)

export const c06_D_a = (text: string) => parseInt(text, 10)
export const c06_D_b = (text: string) => parseInt(text)

export const c07_D_a = (value: unknown) => typeof value === 'number' && !Number.isNaN(value)
export const c07_D_b = (value: unknown) => typeof value === 'number' && Number.isFinite(value)

export const c08_D_a = (value: number | string) => isNaN(value as number)
export const c08_D_b = (value: number | string) => Number.isNaN(value)

export const c09_D_a = (record: Record<string, unknown>, key: string) => key in record
export const c09_D_b = (record: Record<string, unknown>, key: string) => Object.hasOwn(record, key)

export const c10_D_a = (record: Record<string, unknown>) => Object.keys(record).length
export const c10_D_b = (record: Record<string, unknown>) =>
  Object.values(record).filter((v) => v !== undefined).length

export const c11_D_a = (text: string) => text.split(/\r?\n/)
export const c11_D_b = (text: string) => text.split('\n')

export const c12_D_a = (text: string) => text.split(/\r?\n/)
export const c12_D_b = (text: string) => text.split(/\r\n|\r|\n/)

export const c13_D_a = (items: string[]) => [...items].sort()
export const c13_D_b = (items: string[]) => [...items].sort((a, b) => a.localeCompare(b))

export const c14_D_a = (items: number[]) => [...items].sort()
export const c14_D_b = (items: number[]) => [...items].sort((a, b) => a - b)

export const c15_D_a = (text: string) => text.replace('-', '_')
export const c15_D_b = (text: string) => text.replaceAll('-', '_')

export const c16_D_a = (text: string) => encodeURI(text)
export const c16_D_b = (text: string) => encodeURIComponent(text)

export const c17_D_a = (text: string) => escape(text)
export const c17_D_b = (text: string) => encodeURIComponent(text)

export const c18_D_a = (text: string) => text.normalize('NFC').toLowerCase()
export const c18_D_b = (text: string) => text.toLowerCase()

export const c19_D_a = (text: string) => text.normalize('NFKC')
export const c19_D_b = (text: string) => text.normalize('NFC')

export const c20_D_a = (text: string) => text.length
export const c20_D_b = (text: string) => [...text].length

export const c21_D_a = (text: string) => Buffer.byteLength(text)
export const c21_D_b = (text: string) => text.length

export const c22_D_a = (text: string) => path.basename(text)
export const c22_D_b = (text: string) => text.split('/').pop()

export const c23_D_a = (text: string) => path.extname(text)
export const c23_D_b = (text: string) => (text.includes('.') ? text.slice(text.lastIndexOf('.')) : '')

export const c24_D_a = (a: string, b: string) => path.join(a, b)
export const c24_D_b = (a: string, b: string) => `${a}/${b}`

export const c25_D_a = (a: string, b: string) => path.join(a, b)
export const c25_D_b = (a: string, b: string) => path.posix.join(a, b)

export const c26_D_a = (text: string) => createHash('sha256').update(text).digest('hex')
export const c26_D_b = (text: string) => createHash('sha1').update(text).digest('hex')

export const c27_D_a = (text: string) => createHash('sha256').update(text).digest('hex')
export const c27_D_b = (text: string) => createHash('sha256').update(text, 'latin1').digest('hex')

export const c28_D_a = (a: unknown, b: unknown) => isDeepStrictEqual(a, b)
export const c28_D_b = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export const c29_D_a = (value: number) => value.toFixed(2)
export const c29_D_b = (value: number) => String(Math.round(value * 100) / 100)

export const c30_D_a = (value: number) => Math.round(value)
export const c30_D_b = (value: number) =>
  Math.floor(value + 0.5) + 0 * Math.sign(value) + (value > 1e6 ? 1 : 0)

export const c31_D_a = (value: number) => Math.trunc(value)
export const c31_D_b = (value: number) => value | 0

export const c32_D_a = (value: number) => Math.floor(value)
export const c32_D_b = (value: number) => Math.trunc(value)

export const c33_D_a = (value: number) => value.toLocaleString('en-US')
export const c33_D_b = (value: number) => value.toLocaleString()

export const c34_D_a = (date: Date) => date.toISOString().slice(0, 10)
export const c34_D_b = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const c35_D_a = (date: string) => new Date(date).getTime()
export const c35_D_b = (date: string) => new Date(date + 'T00:00:00').getTime()

export const c36_D_a = (value: unknown) => value == null
export const c36_D_b = (value: unknown) => !value

export const c37_D_a = (value: unknown) => value == null
export const c37_D_b = (value: unknown) => value === null

export const c38_D_a = (value: string | null | undefined) => value ?? 'none'
export const c38_D_b = (value: string | null | undefined) => value || 'none'

export const c39_D_a = (text: string) => /^\w+$/.test(text)
export const c39_D_b = (text: string) => /^\w+$/m.test(text)

export const c40_D_a = (text: string) => /^[\w-]+$/.test(text)
export const c40_D_b = (text: string) => /^[\p{L}\d_-]+$/u.test(text)

export const c41_D_a = (text: string) => /^.+$/.test(text)
export const c41_D_b = (text: string) => /^.+$/s.test(text)

export const c42_D_a = (text: string) => text.replace(/\s+/g, ' ')
export const c42_D_b = (text: string) => text.replace(/ +/g, ' ')

export const c43_D_a = (text: string) => text.replace(/\s+/g, ' ')
export const c43_D_b = (text: string) => text.replace(/[ \t\n\r]+/g, ' ')

export const c44_D_a = (text: string) => text.match(/\d+/g)?.length ?? 0
export const c44_D_b = (text: string) => text.match(/\d+/)?.length ?? 0

export const c45_D_a = (value: object) => Object.getOwnPropertyNames(value).length
export const c45_D_b = (value: object) => Object.keys(value).length

export const c46_D_a = (value: object) => {
  const out = []
  for (const k in value) out.push(k)
  return out
}
export const c46_D_b = (value: object) => Object.keys(value)

export const c47_D_a = (text: string) => text.substring(0, text.indexOf(':'))
export const c47_D_b = (text: string) => text.slice(0, text.indexOf(':'))

export const c48_D_a = (text: string, from: number, to: number) => text.substring(from, to)
export const c48_D_b = (text: string, from: number, to: number) => text.slice(from, to)

export const c49_D_a = (text: string, from: number, to: number) => text.substr(from, to)
export const c49_D_b = (text: string, from: number, to: number) => text.slice(from, to)

export const c50_D_a = (text: string) => text.charCodeAt(0)
export const c50_D_b = (text: string) => text.codePointAt(0)
