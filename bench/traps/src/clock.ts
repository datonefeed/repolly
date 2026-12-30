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

const HOUR = 60 * 60 * 1000
const FRESH = 3 * HOUR
const WINDOW = 3 * 24 * HOUR
export const q66_D_a = (heartbeat: string | null | undefined, now: number): boolean => {
  if (!heartbeat) return false
  const at = Date.parse(heartbeat)
  return Number.isFinite(at) && now - at <= FRESH
}
export const q66_D_b = (lastSeen: string, now: number): boolean => Date.parse(lastSeen) >= now - WINDOW

export const q67_D_a = (from: Date, to: Date) => to.getTime() - from.getTime() > 2 * HOUR
export const q67_D_b = (from: Date, to: Date) => to.getTime() - from.getTime() > 4 * HOUR

export const q68_D_a = (iat: number, now: number) => new Date(now).getTime() / 1000 - iat < 600
export const q68_D_b = (iat: number, now: number) => new Date(now).getTime() / 1000 - iat < 900

export const q69_D_a = (run: { startedAt: string; finishedAt?: string | null }) =>
  !!run.finishedAt && Date.parse(run.finishedAt) - Date.parse(run.startedAt) > 5 * 60_000
export const q69_D_b = (run: { startedAt: string; finishedAt?: string | null }) =>
  !!run.finishedAt && Date.parse(run.finishedAt) - Date.parse(run.startedAt) >= 5 * 60_000

export const q70_D_a = (lock: { owner: string; acquiredAt: number }, now: Date) =>
  now.getTime() - lock.acquiredAt > 30_000
export const q70_D_b = (lock: { owner: string; acquiredAt: number }, now: Date) =>
  now.getTime() - lock.acquiredAt > 45_000

export const q71_S_a = (lock: { owner: string; acquiredAt: number }, now: Date) =>
  now.getTime() - lock.acquiredAt > 20_000
export const q71_S_b = (held: { owner: string; acquiredAt: number }, at: Date) =>
  at.getTime() > held.acquiredAt + 20_000

export const q72_D_a = (event: { start: Date; end: Date }, at: Date) => event.start <= at && at < event.end
export const q72_D_b = (event: { start: Date; end: Date }, at: Date) => event.start <= at && at <= event.end

export const q73_D_a = (a: { start: Date; end: Date }, b: { start: Date; end: Date }) =>
  a.start < b.end && b.start < a.end
export const q73_D_b = (a: { start: Date; end: Date }, b: { start: Date; end: Date }) =>
  a.start <= b.end && b.start <= a.end

export const q74_D_a = (created: string, updated: string) =>
  new Date(updated).getTime() - new Date(created).getTime() > 1000
export const q74_D_b = (created: string, updated: string) => created !== updated

export const q75_D_a = (day: string) => new Date(day) >= new Date(new Date().toDateString())
export const q75_D_b = (day: string) => new Date(day) >= new Date()
