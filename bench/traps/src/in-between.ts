// Somebody changes something while a callback is called: the table counts its rows, a listener stops the job.
interface Table {
  lastId: number
  size: number
  insert(row: string): void
  remove(row: string): void
}
export function u43_D_a(table: Table, row: string) {
  table.insert(row.trim())
  return `#${table.lastId}`
}
export function u43_D_b(table: Table, row: string) {
  const { lastId } = table
  table.insert(row.trim())
  return `#${lastId}`
}

type Job = { cancelled: boolean; rows: string[] }
export function u44_D_a(job: Job, run: (row: string) => void) {
  let n = 0
  for (const row of job.rows) {
    if (job.cancelled) break
    run(row)
    n++
  }
  return `${n} of ${job.rows.length}`
}
export function u44_D_b(job: Job, run: (row: string) => void) {
  let n = 0
  const { cancelled } = job
  for (const row of job.rows) {
    if (cancelled) break
    run(row)
    n++
  }
  return `${n} of ${job.rows.length}`
}

// A handler may put another job into the queue.
export function u45_D_a(queue: string[], handle: (job: string) => void) {
  const all = queue.splice(0)
  for (const job of all) handle(job)
  return all.length
}
export function u45_D_b(queue: string[], handle: (job: string) => void) {
  let n = 0
  while (queue.length > 0) {
    handle(queue.shift()!)
    n++
  }
  return n
}

type Box = { value: number; listeners: Array<(v: number) => void> }
export function u46_D_a(box: Box, value: number) {
  const before = box.value
  box.value = value
  for (const l of box.listeners) l(value)
  return before === value ? 'same' : `${before} -> ${value}`
}
export function u46_D_b(box: Box, value: number) {
  const before = box.value
  box.value = value
  for (const l of box.listeners) l(box.value)
  return before === value ? 'same' : `${before} -> ${value}`
}

interface Cursor {
  position: number
  done: boolean
  read(n: number): string
}
export function u47_D_a(c: Cursor, n: number) {
  const from = c.position
  const text = c.read(n)
  return { from, text, to: c.position }
}
export function u47_D_b(c: Cursor, n: number) {
  const text = c.read(n)
  const from = c.position
  return { from, text, to: c.position }
}

// And somebody who is told looks at the thing at that moment.
type Item = { sku: string; qty: number }
type Cart = { items: Item[]; total: number }
export function u52_D_a(cart: Cart, item: Item, onChange: () => void) {
  const { items } = cart
  items.push(item)
  onChange()
  return items.length
}
export function u52_D_b(cart: Cart, item: Item, onChange: () => void) {
  const { items } = cart
  onChange()
  items.push(item)
  return items.length
}

const addTo = (cart: Cart, item: Item) => {
  cart.items.push(item)
  cart.total += item.qty
}
export function u53_D_a(cart: Cart, item: Item, onChange: (n: number) => void) {
  addTo(cart, item)
  onChange(item.qty)
  return cart.items.length
}
export function u53_D_b(cart: Cart, item: Item, onChange: (n: number) => void) {
  onChange(item.qty)
  addTo(cart, item)
  return cart.items.length
}

export function u54_D_a(cart: Cart, patch: Partial<Cart>, onChange: () => void) {
  Object.assign(cart, patch)
  onChange()
  return cart.total
}
export function u54_D_b(cart: Cart, patch: Partial<Cart>, onChange: () => void) {
  onChange()
  Object.assign(cart, patch)
  return cart.total
}

export function u55_D_a(names: string[], onSorted: () => void) {
  names.sort()
  onSorted()
  return names[0] ?? ''
}
export function u55_D_b(names: string[], onSorted: () => void) {
  onSorted()
  names.sort()
  return names[0] ?? ''
}

// The old value for whoever is told, or the new one.
export function u56_D_a(cart: Cart, qty: number, onChange: (total: number) => void) {
  const before = cart.total
  onChange(before)
  cart.total = before + qty
  return cart.total > 10
}
export function u56_D_b(cart: Cart, qty: number, onChange: (total: number) => void) {
  const before = cart.total
  cart.total = before + qty
  onChange(before)
  return cart.total > 10
}

export function u82_S_a(cart: Cart, item: Item, onChange: () => void) {
  cart.items.push(item)
  cart.total += item.qty
  onChange()
  return cart.items.length
}
export function u82_S_b(cart: Cart, item: Item, onChange: () => void) {
  cart.items[cart.items.length] = item
  cart.total = cart.total + item.qty
  onChange()
  const { length } = cart.items
  return length
}

// One level after the other, or down to the end first.
type Dir = { name: string; kids: Dir[] }
export function u20_D_a(root: Dir, visit: (name: string) => void) {
  const todo = [root]
  while (todo.length) {
    const dir = todo.shift()!
    visit(dir.name)
    todo.push(...dir.kids)
  }
  return root.kids.length
}
export function u20_D_b(root: Dir, visit: (name: string) => void) {
  const todo = [root]
  while (todo.length) {
    const dir = todo.shift()!
    visit(dir.name)
    todo.unshift(...dir.kids)
  }
  return root.kids.length
}
