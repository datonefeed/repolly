// Handlers for events of the browser, and for Express.
export function u42_D_a(e: KeyboardEvent, submit: () => void) {
  if (e.key !== 'Enter' || e.shiftKey) return false
  e.preventDefault()
  submit()
  return true
}
export function u42_D_b(e: KeyboardEvent, submit: () => void) {
  if (e.key !== 'Enter' || e.shiftKey) return false
  submit()
  return true
}

type Key = { key: string; shiftKey: boolean; isComposing: boolean; preventDefault(): void }
export function u43_D_a(e: Key, submit: () => void) {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return 'typing'
  e.preventDefault()
  submit()
  return 'sent'
}
export function u43_D_b(e: Key, submit: () => void) {
  if (e.key !== 'Enter' || e.shiftKey) return 'typing'
  e.preventDefault()
  submit()
  return 'sent'
}

interface Res {
  statusCode: number
  status(n: number): Res
  json(x: unknown): Res
  end(): void
}
type Req = { method: string; params: Record<string, string>; user?: { id: string; admin: boolean } }
export function u44_D_a(req: Req, res: Res, next: () => void) {
  if (!req.user) return void res.status(401).json({ error: 'sign in' })
  if (!req.user.admin && req.user.id !== req.params.id) return void res.status(403).json({ error: 'not yours' })
  next()
}
export function u44_D_b(req: Req, res: Res, next: () => void) {
  if (!req.user) return void res.status(401).json({ error: 'sign in' })
  if (!req.user.admin && req.user.id !== req.params.id) res.status(403).json({ error: 'not yours' })
  next()
}

export function u45_D_a(req: Req, res: Res, next: () => void) {
  if (req.method === 'OPTIONS') return void res.status(204).end()
  res.statusCode = 200
  next()
}
export function u45_D_b(req: Req, res: Res, next: () => void) {
  if (req.method === 'OPTIONS') return void res.status(204).end()
  next()
  res.statusCode = 200
}

// Middleware: around the next one, or before it.
type Log = (line: string) => void
export function u46_D_a(req: Req, log: Log, next: () => number) {
  log(`-> ${req.method}`)
  const status = next()
  log(`<- ${status}`)
  return status
}
export function u46_D_b(req: Req, log: Log, next: () => number) {
  const status = next()
  log(`-> ${req.method}`)
  log(`<- ${status}`)
  return status
}

export function u95_S_a(e: Key, submit: () => void) {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return 'typing'
  e.preventDefault()
  submit()
  return 'sent'
}
export function u95_S_b(e: Key, submit: () => void) {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault()
    submit()
    return 'sent'
  }
  return 'typing'
}

export function u96_S_a(req: Req, res: Res, next: () => void) {
  if (!req.user) return void res.status(401).json({ error: 'sign in' })
  next()
}
export function u96_S_b(req: Req, res: Res, next: () => void) {
  if (req.user) next()
  else res.status(401).json({ error: 'sign in' })
}
