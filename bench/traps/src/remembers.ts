// Something at the top of a file that remembers, and nobody sees it from here: an instance of a class, a store.
class Registry {
  private readonly all = new Map<string, number>()
  register(name: string, order: number) {
    this.all.set(name, order)
  }
  names() {
    return [...this.all.keys()]
  }
}
export const commands = new Registry()
export const plugins = new Registry()
export function u10_D_a(title: string) {
  return [title.trim(), ...commands.names()].join('\n')
}
export function u10_D_b(title: string) {
  return [title.trim(), ...plugins.names()].join('\n')
}

function createStore<T extends object>(first: T) {
  let state = first
  return {
    get: () => state,
    set: (patch: Partial<T>) => {
      state = { ...state, ...patch }
    },
  }
}
export const settings = createStore({ theme: 'light', size: 14 })
export const preview = createStore({ theme: 'light', size: 14 })
export function u11_D_a(name: string) {
  return `${name.trim()} ${settings.get().theme}`
}
export function u11_D_b(name: string) {
  return `${name.trim()} ${preview.get().theme}`
}

class Counter {
  private n = 0
  next() {
    return ++this.n
  }
}
const users = new Counter()
const orders = new Counter()
export function u12_D_a(prefix: string) {
  return `${prefix.trim()}-${users.next()}`
}
export function u12_D_b(prefix: string) {
  return `${prefix.trim()}-${orders.next()}`
}

const maker = (start: number) => {
  let n = start
  return () => n++
}
const nextRow = maker(1)
const nextCell = maker(1)
export function u13_D_a(name: string) {
  return { id: nextRow(), name: name.trim() }
}
export function u13_D_b(name: string) {
  return { id: nextCell(), name: name.trim() }
}

// configure({ gap: 4 })
const grid = { gap: 2, columns: 3 }
const list = { gap: 2, columns: 3 }
export const configureGrid = (patch: Partial<typeof grid>) => void Object.assign(grid, patch)
export const configureList = (patch: Partial<typeof list>) => void Object.assign(list, patch)
export function u14_D_a(width: number) {
  return (width - grid.gap * (grid.columns - 1)) / grid.columns
}
export function u14_D_b(width: number) {
  return (width - list.gap * (list.columns - 1)) / list.columns
}

const extend = (all: string[], more: string[]) => void all.push(...more)
const stops = ['the', 'a']
const skips = ['the', 'a']
export const addStops = (more: string[]) => extend(stops, more)
export const addSkips = (more: string[]) => extend(skips, more)
export function u15_D_a(text: string) {
  return text
    .split(' ')
    .filter((w) => !stops.includes(w))
    .join(' ')
}
export function u15_D_b(text: string) {
  return text
    .split(' ')
    .filter((w) => !skips.includes(w))
    .join(' ')
}

export class Limits {
  static title = 80
  static name = 80
  static change(title: number, name: number) {
    Limits.title = title
    Limits.name = name
  }
}
export function u16_D_a(text: string) {
  return text.trim().slice(0, Limits.title)
}
export function u16_D_b(text: string) {
  return text.trim().slice(0, Limits.name)
}

// The one that remembers is five helpers away.
let region = 'en-US'
export const setRegion = (r: string) => {
  region = r
}
let office = 'en-US'
export const setOffice = (r: string) => {
  office = r
}
const places = () => ({ region })
const current = () => places().region
const numbers = () => new Intl.NumberFormat(current())
const money = (n: number) => numbers().format(n)
const officeSettings = () => ({ region: office })
const officeRegion = () => officeSettings().region
const officeNumbers = () => new Intl.NumberFormat(officeRegion())
const officeMoney = (n: number) => officeNumbers().format(n)
export function u19_D_a(n: number, unit: string) {
  return `${money(n)} ${unit}`
}
export function u19_D_b(n: number, unit: string) {
  return `${officeMoney(n)} ${unit}`
}
