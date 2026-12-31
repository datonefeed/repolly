// Progress for somebody who looks at it at once. Whatever goes wrong there is none of our business.
export function u32_D_a(words: string[], onStep: (counts: Map<string, number>) => void) {
  const counts = new Map<string, number>()
  for (const w of words) {
    counts.set(w, (counts.get(w) ?? 0) + 1)
    try {
      onStep(counts)
    } catch {}
  }
  return counts.size
}
export function u32_D_b(words: string[], onStep: (counts: Map<string, number>) => void) {
  const counts = new Map<string, number>()
  for (const w of words) {
    try {
      onStep(counts)
    } catch {}
    counts.set(w, (counts.get(w) ?? 0) + 1)
  }
  return counts.size
}

type Item = { sku: string; qty: number }
type Cart = { items: Item[]; total: number }
export function u33_D_a(cart: Cart, item: Item, onChange: () => void) {
  const { items } = cart
  items.push(item)
  try {
    onChange()
  } catch {}
  return items.length
}
export function u33_D_b(cart: Cart, item: Item, onChange: () => void) {
  const { items } = cart
  try {
    onChange()
  } catch {}
  items.push(item)
  return items.length
}
const addTo = (cart: Cart, item: Item) => {
  cart.items.push(item)
  cart.total += item.qty
}
export function u34_D_a(cart: Cart, item: Item, onChange: (n: number) => void) {
  addTo(cart, item)
  try {
    onChange(item.qty)
  } catch {}
  return cart.items.length
}
export function u34_D_b(cart: Cart, item: Item, onChange: (n: number) => void) {
  try {
    onChange(item.qty)
  } catch {}
  addTo(cart, item)
  return cart.items.length
}
const clear = (list: Item[]) => {
  list.length = 0
}
export function u35_D_a(cart: Cart, onChange: () => void) {
  const n = cart.items.length
  clear(cart.items)
  try {
    onChange()
  } catch {}
  return n
}
export function u35_D_b(cart: Cart, onChange: () => void) {
  const n = cart.items.length
  try {
    onChange()
  } catch {}
  clear(cart.items)
  return n
}

// Two handlers of the same kind, in the wrong places.
type Handler = (x: string) => void
export function u36_D_a(run: (ok: Handler, bad: Handler) => void, onOk: Handler, onBad: Handler) {
  run(onOk, onBad)
  return 'started'
}
export function u36_D_b(run: (ok: Handler, bad: Handler) => void, onOk: Handler, onBad: Handler) {
  run(onBad, onOk)
  return 'started'
}

type Emitter = { on(name: string, fn: Handler): void; off(name: string, fn: Handler): void }
export function u37_D_a(e: Emitter, name: string, fn: Handler) {
  e.off(name.trim(), fn)
  e.on(name.trim(), fn)
  return name.length > 3
}
export function u37_D_b(e: Emitter, name: string, fn: Handler) {
  e.on(name.trim(), fn)
  e.off(name.trim(), fn)
  return name.length > 3
}

// null means "do not know", and 0 is a number like any other.
export function u38_D_a(rows: string[], parse: (row: string) => number | null) {
  return rows.map((row) => parse(row)).filter(Boolean)
}
export function u38_D_b(rows: string[], parse: (row: string) => number | null) {
  return rows.map((row) => parse(row)).filter((x) => x !== null)
}

export function u39_D_a(key: string, find: (key: string) => string | undefined) {
  return find(key) || `[${key}]`
}
export function u39_D_b(key: string, find: (key: string) => string | undefined) {
  return find(key) ?? `[${key}]`
}

type Handlers = Record<string, (x: string) => string>
export function u40_D_a(handlers: Handlers, type: string, x: string) {
  const f = handlers[type] ?? handlers['*']
  return f ? f(x) : 'nobody'
}
export function u40_D_b(handlers: Handlers, type: string, x: string) {
  const f = handlers[type] ?? handlers.default
  return f ? f(x) : 'nobody'
}

// The first one that knows it, or the last one.
export function u41_D_a(finders: Array<(id: string) => string | null>, id: string) {
  for (const find of finders) {
    const x = find(id)
    if (x !== null) return x
  }
  return null
}
export function u41_D_b(finders: Array<(id: string) => string | null>, id: string) {
  let last: string | null = null
  for (const find of finders) last = find(id) ?? last
  return last
}

export function u93_S_a(rows: string[], onDone?: (n: number) => void) {
  onDone?.(rows.length)
  return rows.join('; ')
}
export function u93_S_b(rows: string[], onDone?: (n: number) => void) {
  if (onDone) onDone(rows.length)
  return rows.join('; ')
}

export function u94_S_a(finders: Array<(id: string) => string | null>, id: string) {
  for (const find of finders) {
    const x = find(id)
    if (x !== null) return x
  }
  return null
}
export function u94_S_b(finders: Array<(id: string) => string | null>, id: string) {
  let found: string | null = null
  for (const find of finders) {
    found = find(id)
    if (found !== null) break
  }
  return found
}
