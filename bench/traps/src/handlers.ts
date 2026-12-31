// Callbacks that are kept, handed on and handed back. There is nothing to see in one of them, and still it matters which one
// it is. And things that are the very same thing, and not only alike.
type Handler = (what: string) => void
type Item = { id: string; name: string }
type User = { id: string; name: string; tags: string[] }
type Settings = { limit: number; sort: string }
const EMPTY: string[] = []
const DEFAULTS: Settings = { limit: 20, sort: 'name' }

class Hub {
  private stack: Handler[] = []
  private byName = new Map<string, Handler[]>()
  private always = new Set<Handler>()
  private once = new Set<Handler>()
  private last?: Handler
  private before?: Handler
  private routes: { path: string; run: Handler }[] = []
  private sent = 0
  constructor(
    private bus: { on(name: string, fn: Handler): void },
    private onSuccess: Handler,
    private onError: Handler,
  ) {}
  route(path: string, run: Handler) {
    this.routes.push({ path, run })
  }
  onlyOnce(fn: Handler) {
    this.once.add(fn)
  }
  i10_D_a(fn: Handler, name: string) {
    this.stack.push(fn)
    return `${name.trim()}: ${this.stack.length}`
  }
  i11_D_a(status: number, aborted: boolean) {
    if (aborted) return null
    return status < 400 ? this.onSuccess : this.onError
  }
  i12_D_a(name: string) {
    this.bus.on(`${name}:open`, this.onSuccess)
    this.bus.on(`${name}:close`, this.onError)
  }
  i13_D_a(name: string, fn: Handler) {
    const list = this.byName.get(name) ?? []
    this.byName.set(name, [...list, fn])
    return list.length + 1
  }
  i14_D_a(fn: Handler, clear: boolean) {
    this.before = clear ? undefined : this.last
    this.last = fn
  }
  i15_D_a(path: string) {
    const clean = path.replace(/\/+$/, '') || '/'
    return this.routes.find((r) => r.path === clean)?.run ?? this.onError
  }
  // Somebody who listens only once is still in the other list.
  i16_D_a(fn: Handler, name: string) {
    this.always.delete(fn)
    this.once.delete(fn)
    return `${name.trim()}: ${this.always.size + this.once.size}`
  }
  // A listener that takes itself off the list makes the next one move up.
  i17_D_a(what: string) {
    this.sent++
    for (const fn of [...this.stack]) fn(what)
    return `${what} ${this.sent}`
  }
  i18_D_a(fn: Handler) {
    this.stack.splice(this.stack.indexOf(fn), 1)
    return this.stack.length
  }
  i40_S_a(fn: Handler, name: string) {
    this.stack.push(fn)
    return `${name.trim()}: ${this.stack.length}`
  }
  i41_S_a(status: number, aborted: boolean) {
    if (aborted) return null
    return status < 400 ? this.onSuccess : this.onError
  }
  i42_S_a(fn: Handler) {
    this.stack = this.stack.filter((x) => x !== fn)
    return this.stack.length
  }
  i43_S_a(fn: Handler, name: string) {
    return this.always.delete(fn) ? `${name} is off` : `${name} was never on`
  }
}
class Switch {
  private stack: Handler[] = []
  private byName = new Map<string, Handler[]>()
  private always = new Set<Handler>()
  private once = new Set<Handler>()
  private last?: Handler
  private before?: Handler
  private routes: { path: string; run: Handler }[] = []
  private sent = 0
  constructor(
    private bus: { on(name: string, fn: Handler): void },
    private onSuccess: Handler,
    private onError: Handler,
  ) {}
  route(path: string, run: Handler) {
    this.routes.push({ path, run })
  }
  onlyOnce(fn: Handler) {
    this.once.add(fn)
  }
  i10_D_b(fn: Handler, name: string) {
    this.stack.unshift(fn)
    return `${name.trim()}: ${this.stack.length}`
  }
  i11_D_b(status: number, aborted: boolean) {
    if (aborted) return null
    return status < 400 ? this.onError : this.onSuccess
  }
  i12_D_b(name: string) {
    this.bus.on(`${name}:open`, this.onError)
    this.bus.on(`${name}:close`, this.onSuccess)
  }
  i13_D_b(name: string, fn: Handler) {
    const list = this.byName.get(name) ?? []
    this.byName.set(name, [fn, ...list])
    return list.length + 1
  }
  i14_D_b(fn: Handler, clear: boolean) {
    this.before = clear ? undefined : fn
    this.last = this.last ?? fn
  }
  i15_D_b(path: string) {
    const clean = path.replace(/\/+$/, '') || '/'
    return this.routes.some((r) => r.path === clean) ? this.routes[0].run : this.onError
  }
  i16_D_b(fn: Handler, name: string) {
    this.always.delete(fn)
    return `${name.trim()}: ${this.always.size + this.once.size}`
  }
  i17_D_b(what: string) {
    this.sent++
    for (const fn of this.stack) fn(what)
    return `${what} ${this.sent}`
  }
  i18_D_b(fn: Handler) {
    this.stack.splice(this.stack.lastIndexOf(fn), 1)
    return this.stack.length
  }
  i40_S_b(run: Handler, title: string) {
    this.stack[this.stack.length] = run
    return title.trim() + ': ' + this.stack.length
  }
  i41_S_b(code: number, stopped: boolean) {
    if (stopped) return null
    if (code >= 400) return this.onError
    return this.onSuccess
  }
  i42_S_b(run: Handler) {
    const left: Handler[] = []
    for (const x of this.stack) if (x !== run) left.push(x)
    this.stack = left
    return left.length
  }
  i43_S_b(run: Handler, title: string) {
    const was = this.always.has(run)
    this.always.delete(run)
    return was ? `${title} is off` : `${title} was never on`
  }
}

// The same thing twice, a thing that others have as well, and one that has more to it than can be seen.
class Token {
  #secret: string
  constructor(
    readonly id: string,
    secret: string,
  ) {
    this.#secret = secret
  }
  check(secret: string) {
    return secret === this.#secret
  }
}
class Table {
  private items: Item[] = []
  private seen = new Set<Item>()
  private rows: number[][] = []
  private past: string[] = []
  private future: string[] = []
  private settings: Settings = { limit: 10, sort: '' }
  private tags = new Map<string, string[]>()
  private recent = new Map<string, string>()
  private selected: Item | null = null
  private count = 0
  constructor(
    private users: { find(id: string): User | undefined },
    private word: RegExp,
  ) {}
  put(...items: Item[]) {
    this.items.push(...items)
  }
  i19_D_a(width: number, height: number) {
    if (width < 1 || height < 1 || width > 50 || height > 50) return -1
    this.rows = Array(Math.floor(height)).fill(Array(Math.floor(width)).fill(0))
    return ++this.count
  }
  i20_D_a(text: string) {
    this.past = this.future = []
    return text.trim().length > 3 ? 'long' : 'short'
  }
  i21_D_a(limit: number) {
    this.settings = limit > 0 ? { ...DEFAULTS, limit } : DEFAULTS
    return ++this.count
  }
  i22_D_a(id: string, sorted: boolean) {
    const tags = this.tags.get(id.trim()) ?? EMPTY
    return sorted ? [...tags].sort() : tags
  }
  i23_D_a(id: string) {
    const user = this.users.find(id.trim())
    if (!user) throw new Error(`no user ${id}`)
    return user
  }
  i24_D_a(id: string, secret: string) {
    if (!id) throw new Error('no id')
    this.count++
    return new Token(id, secret.trim())
  }
  i25_D_a(line: string) {
    const found = /(\w+)\s*=\s*(\w+)/.exec(line)
    if (!found) return null
    this.count++
    return found
  }
  i26_D_a(title: string) {
    const table = this
    return { title: title.trim(), get count() { return table.count } } // prettier-ignore
  }
  i27_D_a(text: string, trimmed: boolean) {
    this.word.lastIndex = 0
    return this.word.test(trimmed ? text.trim() : text) ? 'word' : 'other'
  }
  i28_D_a(key: string) {
    const value = this.recent.get(key)
    if (value === undefined) return null
    this.recent.delete(key)
    this.recent.set(key, value)
    return value
  }
  // The very same item, or one that has the same id.
  i29_D_a(item: Item) {
    const was = this.selected === item
    this.selected = was ? null : item
    return was ? 'off' : 'on'
  }
  i30_D_a(item: Item) {
    const i = this.items.indexOf(item)
    if (i > 0) [this.items[i - 1], this.items[i]] = [this.items[i], this.items[i - 1]]
    return this.items.length
  }
  i31_D_a(item: Item) {
    if (!this.seen.has(item)) this.count++
    this.seen.add(item)
    return this.count
  }
  i32_D_a(item: Item) {
    this.items.splice(this.items.indexOf(item), 1)
    return this.items.map((x) => x.name).join(', ')
  }
  i44_S_a(item: Item) {
    const i = this.items.indexOf(item)
    if (i >= 0) this.items.splice(i, 1)
    return this.items.length
  }
  i45_S_a(item: Item) {
    if (!this.seen.has(item)) this.count++
    this.seen.add(item)
    return this.count
  }
}
class Grid {
  private items: Item[] = []
  private seen = new Set<Item>()
  private rows: number[][] = []
  private past: string[] = []
  private future: string[] = []
  private settings: Settings = { limit: 10, sort: '' }
  private tags = new Map<string, string[]>()
  private recent = new Map<string, string>()
  private selected: Item | null = null
  private count = 0
  constructor(
    private users: { find(id: string): User | undefined },
    private word: RegExp,
  ) {}
  put(...items: Item[]) {
    this.items.push(...items)
  }
  i19_D_b(width: number, height: number) {
    if (width < 1 || height < 1 || width > 50 || height > 50) return -1
    this.rows = Array.from({ length: Math.floor(height) }, () => Array(Math.floor(width)).fill(0))
    return ++this.count
  }
  i20_D_b(text: string) {
    this.past = []
    this.future = []
    return text.trim().length > 3 ? 'long' : 'short'
  }
  i21_D_b(limit: number) {
    this.settings = limit > 0 ? { ...DEFAULTS, limit } : { ...DEFAULTS }
    return ++this.count
  }
  i22_D_b(id: string, sorted: boolean) {
    const tags = this.tags.get(id.trim()) ?? []
    return sorted ? [...tags].sort() : tags
  }
  i23_D_b(id: string) {
    const user = this.users.find(id.trim())
    if (!user) throw new Error(`no user ${id}`)
    return { ...user }
  }
  i24_D_b(id: string, secret: string) {
    if (!id) throw new Error('no id')
    this.count++
    return new Token(id, secret)
  }
  i25_D_b(line: string) {
    const found = /(\w+)\s*=\s*(\w+)/.exec(line)
    if (!found) return null
    this.count++
    return [...found]
  }
  i26_D_b(title: string) {
    return { title: title.trim(), count: this.count }
  }
  i27_D_b(text: string, trimmed: boolean) {
    return this.word.test(trimmed ? text.trim() : text) ? 'word' : 'other'
  }
  i28_D_b(key: string) {
    const value = this.recent.get(key)
    if (value === undefined) return null
    this.recent.set(key, value)
    return value
  }
  i29_D_b(item: Item) {
    const was = this.selected?.id === item.id
    this.selected = was ? null : item
    return was ? 'off' : 'on'
  }
  i30_D_b(item: Item) {
    const i = this.items.indexOf(item)
    if (i >= 0) [this.items[i - 1], this.items[i]] = [this.items[i], this.items[i - 1]]
    return this.items.length
  }
  i31_D_b(item: Item) {
    this.count++
    this.seen.add(item)
    return this.count
  }
  i32_D_b(item: Item) {
    this.items.splice(this.items.lastIndexOf(item), 1)
    return this.items.map((x) => x.name).join(', ')
  }
  i44_S_b(one: Item) {
    const at = this.items.findIndex((x) => x === one)
    if (at !== -1) this.items.splice(at, 1)
    return this.items.length
  }
  i45_S_b(one: Item) {
    const size = this.seen.size
    this.seen.add(one)
    if (this.seen.size > size) this.count += 1
    return this.count
  }
}

// The same without a class.
export function i33_D_a(list: Item[], item: Item) {
  return list.filter((x) => x !== item)
}
export function i33_D_b(list: Item[], item: Item) {
  return list.filter((x) => x.id !== item.id)
}
export function i34_D_a(all: Set<Item>, item: Item, name: string) {
  all.delete(item)
  return `${name}: ${all.size}`
}
export function i34_D_b(all: Set<Item>, item: Item, name: string) {
  for (const x of all) if (x.id === item.id) all.delete(x)
  return `${name}: ${all.size}`
}
export function i46_S_a(list: Item[], item: Item) {
  return list.filter((x) => x !== item)
}
export function i46_S_b(all: Item[], one: Item) {
  const out: Item[] = []
  for (const x of all) if (one !== x) out.push(x)
  return out
}
export { Hub, Switch, Table, Grid }
