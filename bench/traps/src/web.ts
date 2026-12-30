// Headers, cookies, addresses, HTML.

type Req = { headers: Headers; url: string; method: string }
export const w01_D_a = (h: Headers) => h.get('x-forwarded-for')?.split(',')[0].trim() ?? null
export const w01_D_b = (h: Headers) => h.get('x-forwarded-for')?.split(',').at(-1)!.trim() ?? null

export const w02_D_a = (h: Headers) => h.get('content-type')?.includes('application/json') ?? false
export const w02_D_b = (h: Headers) => h.get('content-type') === 'application/json'

export const w03_D_a = (r: Req) => r.headers.get('authorization')?.replace('Bearer ', '') ?? null
export const w03_D_b = (r: Req) => r.headers.get('authorization')?.replace(/^Bearer /i, '') ?? null

export const w04_D_a = (r: Req) => new URL(r.url).searchParams.get('page') ?? '1'
export const w04_D_b = (r: Req) => new URL(r.url).searchParams.get('page') || '1'

export const w05_D_a = (cookie: string) => Object.fromEntries(cookie.split('; ').map((c) => c.split('=')))
export const w05_D_b = (cookie: string) =>
  Object.fromEntries(cookie.split(';').map((c) => c.trim().split('=')))

export const w06_D_a = (cookie: string, name: string) =>
  cookie
    .split('; ')
    .find((c) => c.startsWith(name + '='))
    ?.slice(name.length + 1)
export const w06_D_b = (cookie: string, name: string) =>
  cookie
    .split('; ')
    .find((c) => c.startsWith(name))
    ?.split('=')[1]

export const w07_D_a = (cookie: string, name: string) =>
  cookie
    .split('; ')
    .find((c) => c.startsWith(name + '='))
    ?.slice(name.length + 1)
export const w07_D_b = (cookie: string, name: string) =>
  cookie
    .split('; ')
    .find((c) => c.startsWith(name + '='))
    ?.split('=')[1]

export const w08_D_a = (f: FormData) => Object.fromEntries(f)
export const w08_D_b = (f: FormData) => {
  const o: any = {}
  for (const [k, v] of f) o[k] ??= v
  return o
}

export const w09_D_a = (url: string) => {
  try {
    return new URL(url).hostname.replace('www.', '')
  } catch {
    return url
  }
}
export const w09_D_b = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return url
  }
}

export const w10_D_a = (base: string, path: string) => new URL(path, base).toString()
export const w10_D_b = (base: string, path: string) => base.replace(/\/$/, '') + '/' + path.replace(/^\//, '')

export const w11_D_a = (base: string, path: string) => base.replace(/\/$/, '') + '/' + path.replace(/^\//, '')
export const w11_D_b = (base: string, path: string) =>
  base.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '')

export const w12_D_a = (params: Record<string, string | undefined>) =>
  new URLSearchParams(Object.entries(params).filter(([, v]) => v) as any).toString()
export const w12_D_b = (params: Record<string, string | undefined>) =>
  new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined) as any).toString()

export const w13_D_a = (params: Record<string, string>) =>
  Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join('&')
export const w13_D_b = (params: Record<string, string>) =>
  Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&')

export const w14_D_a = (params: Record<string, string>) =>
  Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&')
export const w14_D_b = (params: Record<string, string>) => new URLSearchParams(params).toString()

export const w15_D_a = (status: number) => status >= 200 && status < 300
export const w15_D_b = (status: number) => status >= 200 && status <= 300

export const w16_D_a = (status: number) => status >= 500 || status === 429
export const w16_D_b = (status: number) => status >= 500 || status === 429 || status === 408

export const w17_D_a = (r: Response) => r.ok
export const w17_D_b = (r: Response) => r.status === 200

export const w18_D_a = (r: Response) => r.headers.get('etag')
export const w18_D_b = (r: Response) => r.headers.get('etag')?.replace(/^W\//, '') ?? null

export const w19_D_a = (html: string) =>
  html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const w19_D_b = (html: string) =>
  html.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/&/g, '&amp;')

export const w20_D_a = (html: string) =>
  html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const w20_D_b = (html: string) =>
  html
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

export const w21_D_a = (html: string) => html.replace(/<[^>]*>/g, '')
export const w21_D_b = (html: string) => html.replace(/<[^>]+>/g, '')

export const w22_D_a = (html: string) => html.replace(/<[^>]*>/g, '')
export const w22_D_b = (html: string) => html.replace(/<.*?>/g, '')

export const w23_D_a = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
export const w23_D_b = (s: string) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')

export const w24_D_a = (accept: string) => accept.split(',').map((l) => l.split(';')[0].trim())
export const w24_D_b = (accept: string) => accept.split(',').map((l) => l.split(';')[0])

export const w25_D_a = (ip: string) => /^\d{1,3}(\.\d{1,3}){3}$/.test(ip)
export const w25_D_b = (ip: string) =>
  ip.split('.').length === 4 && ip.split('.').every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)

export const w26_D_a = (host: string) => host === 'localhost' || host.endsWith('.localhost')
export const w26_D_b = (host: string) => host === 'localhost' || host.endsWith('localhost')

export const w27_D_a = (origin: string, allowed: string[]) => allowed.includes(origin)
export const w27_D_b = (origin: string, allowed: string[]) => allowed.some((a) => origin.startsWith(a))

export const w28_D_a = (origin: string, allowed: string[]) => allowed.includes(origin)
export const w28_D_b = (origin: string, allowed: string[]) =>
  allowed.includes(origin) || allowed.includes('*')

export const w29_D_a = (e: { key: string; ctrlKey: boolean; metaKey: boolean }) =>
  e.key === 's' && (e.ctrlKey || e.metaKey)
export const w29_D_b = (e: { key: string; ctrlKey: boolean; metaKey: boolean }) =>
  e.key.toLowerCase() === 's' && (e.ctrlKey || e.metaKey)

export const w30_D_a = (e: { key: string; shiftKey: boolean }) => e.key === 'Enter' && !e.shiftKey
export const w30_D_b = (e: { key: string; shiftKey: boolean; isComposing?: boolean }) =>
  e.key === 'Enter' && !e.shiftKey && !e.isComposing

export const w31_D_a = (s: string) => s.replace(/\\n/g, '\n').replace(/\\\\/g, '\\')
export const w31_D_b = (s: string) => s.replace(/\\\\/g, '\\').replace(/\\n/g, '\n')

export const w32_D_a = (s: string) => s.replaceAll('%20', ' ').replaceAll('%25', '%')
export const w32_D_b = (s: string) => s.replaceAll('%25', '%').replaceAll('%20', ' ')

export const w33_D_a = (s: string) => s.replaceAll('~1', '/').replaceAll('~0', '~')
export const w33_D_b = (s: string) => s.replaceAll('~0', '~').replaceAll('~1', '/')
