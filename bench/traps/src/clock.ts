// When is it over, and how long ago was that?

export const q51_D_a = (exp: number) => exp * 1000 < Date.now()
export const q51_D_b = (exp: number) => exp * 1000 < Date.now() + 30000

export const q52_D_a = (expiresAt: string) => new Date(expiresAt) < new Date()
export const q52_D_b = (expiresAt: string) => new Date(expiresAt).getTime() < Date.now() + 60000

export const q53_D_a = (expiresAt: Date) => expiresAt < new Date()
export const q53_D_b = (expiresAt: Date) => expiresAt.getTime() - 60000 < Date.now()

export const q54_D_a = (s: { expires_at: number }) => s.expires_at < Math.floor(Date.now() / 1000)
export const q54_D_b = (s: { expires_at: number }) => s.expires_at < Math.floor(Date.now() / 1000) + 60

export const q55_D_a = (s: { expires_at: number }) => s.expires_at < Date.now() / 1000
export const q55_D_b = (s: { expires_at: number }) => s.expires_at < Date.now()

export const q56_D_a = (s: { token: string; refreshToken?: string; expiresAt?: number }) =>
  !!s.expiresAt && Date.now() > s.expiresAt - 5 * 60 * 1000
export const q56_D_b = (s: { token: string; refreshToken?: string; expiresAt?: number }) =>
  !!s.expiresAt && Date.now() > s.expiresAt - 10 * 60 * 1000

export const q57_D_a = (s: { token: string; expiresAt?: number }) =>
  !!s.expiresAt && Date.now() >= s.expiresAt
export const q57_D_b = (s: { token: string; expiresAt?: number }) => !!s.expiresAt && Date.now() > s.expiresAt

export const q58_D_a = (s: { updatedAt: string }) =>
  Date.now() - Date.parse(s.updatedAt) > 24 * 60 * 60 * 1000
export const q58_D_b = (s: { updatedAt: string }) =>
  Date.now() - Date.parse(s.updatedAt) > 23 * 60 * 60 * 1000

export const q59_D_a = (cache: { at: number; value: string } | null) =>
  cache && Date.now() - cache.at < 5000 ? cache.value : null
export const q59_D_b = (cache: { at: number; value: string } | null) =>
  cache && Date.now() - cache.at < 6000 ? cache.value : null

export const q60_D_a = (d: Date) => Math.floor((Date.now() - d.getTime()) / 60000) + ' min ago'
export const q60_D_b = (d: Date) => Math.round((Date.now() - d.getTime()) / 60000) + ' min ago'

export const q61_S_a = (s: { expiresAt?: number }) => !!s.expiresAt && Date.now() > s.expiresAt - 300000
export const q61_S_b = (s: { expiresAt?: number }) =>
  s.expiresAt ? s.expiresAt - Date.now() < 5 * 60 * 1000 : false

export const q62_D_a = (d: Date) => d.toDateString() === new Date().toDateString()
export const q62_D_b = (d: Date) => Math.abs(d.getTime() - Date.now()) < 864e5

export const q63_D_a = (from: Date, to: Date) => from <= new Date() && new Date() <= to
export const q63_D_b = (from: Date, to: Date) => from <= new Date() && new Date() < to

export const q64_D_a = (iat: number) => Math.floor(Date.now() / 1000) - iat < 300
export const q64_D_b = (iat: number) => Math.abs(Math.floor(Date.now() / 1000) - iat) < 300

export const q65_D_a = (o: { created: number }) => new Date(o.created * 1000).toISOString()
export const q65_D_b = (o: { created: number }) => new Date(o.created).toISOString()
