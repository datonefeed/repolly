// Methods, getters, functions in an object and functions inside other functions.
interface Journal { write(what: string, more?: Record<string, unknown>): void }
type Row = { price: number; count: number }

import type { Room } from 'nowhere-to-be-found'
export class Basket {
  private rows: Row[] = []
  private open = true
  private journal?: Journal
  readonly owner: string = 'me'
  constructor(private limit: number) {}
  private round(n: number) { return Math.round(n) }
  basketTotal(rate: number) {
    let sum = 0
    for (const r of this.rows) sum += r.price * r.count
    return this.round(sum * rate)
  }
  get basketIsFull() { return this.open && this.rows.length >= this.limit }
  basketShut() { this.open = false }
  basketAdd(row: Row) {
    if (this.rows.length >= this.limit) return false
    this.rows.push(row)
    return true
  }
  noteAdded(name: string, value: number) { this.journal?.write('metric', { from: this.owner, kind: 'added', name, value }) }
  noteTaken(name: string, value: number) { this.journal?.write('metric', { from: this.owner, kind: 'taken', name, value }) }
  // Whoever gets all of it may ask for one of its methods, and nobody can make up those.
  mailAll(to: string) { if (to.length > 3) stamp(this, 'open ' + to) }
}
type Office = { journal?: Journal }
// What stamp() needs is written there, and not here.
export function mailOpen(from: Office, to: string) { if (to.length > 3) stamp(from, 'open ' + to) }
export function mailShut(from: Office, to: string) { if (to.length > 3) stamp(from, 'shut ' + to) }
// Nobody can know which part that is, so nobody ever sees how this ends.
export function sendOpen(from: Office, to: string) { from.journal?.write(to.trim().toLowerCase(), { size: to.length }); if (to.length > 3) deliver(from, 'open ' + to) }
export function sendShut(from: Office, to: string) { from.journal?.write(to.trim().toLowerCase(), { size: to.length }); if (to.length > 3) deliver(from, 'shut ' + to) }
const stamp = (who: any, what: string) => who.postOffice.stamp(what)
const deliver = (who: any, what: string) => who['office' + what.length].stamp(what)
export class Invoice {
  #rows: Row[] = []
  private round(n: number) { return Math.floor(n) }
  // The same words as in Basket, and another round() next to it.
  invoiceTotal(rate: number) {
    let sum = 0
    for (const r of this.#rows) sum += r.price * r.count
    return this.round(sum * rate)
  }
}
// The same without a class.
export const totalOfRows = (sale: { rows: Row[] }, rate: number) =>
  Math.round(sale.rows.reduce((sum, { price, count }) => sum + price * count, 0) * rate)
export function isPacked(box: { open: boolean; rows: unknown[]; limit: number }) {
  if (!box.open) return false
  return !(box.rows.length < box.limit)
}

// Somebody takes an instance of a class. Nobody can make a real one, but one that has the same parts.
export class Shelf<T> {
  items: T[] = []
  spare = 0
  name?: string
  get lastItem(): T | undefined { return this.items.at(-1) }
  pick(id: string): T | undefined { return this.items.find((x) => String(x) === id) }
}
export class PriceShelf extends Shelf<{ price: number }> { factor = 2 }
export const shelfPrice = (s: PriceShelf) => (s.lastItem ? s.lastItem.price : s.spare) * s.factor
export const shelfWorth = (s: PriceShelf) => (s.lastItem?.price ?? s.spare) * s.factor
export const pickedPrice = (s: PriceShelf, id: string) => s.pick(id)?.price ?? s.name ?? 'none'
export const pickedName = (s: PriceShelf, id: string) => s.pick(id)?.price || s.name || 'none'

export const labels = {
  tidyLabel: (s: string) => (s.length ? s : 'no name').trim().replace(/\s+/g, ' ').toUpperCase(),
  deep: { cutLabel(s: string, most = 20) { return s.length > most ? s.slice(0, most) + '…' : s } },
}
export function printLabels(all: string[]) {
  const cleaned = (text: string) => (text === '' ? 'no name' : text).trim().split(/\s+/).join(' ').toUpperCase()
  // Takes something from around it, so nobody can ask it alone.
  const numbered = (text: string) => `${all.length}: ${cleaned(text)}`
  return all.map(numbered)
}
export default (text: string, room: number = 20) => (text.length <= room ? text : `${text.slice(0, room)}…`)
// The same code, and another word in a field that never changes.
const OWNERS = { agent: 'agent', person: 'person' } as const
export class AgentOwner {
  readonly kind = OWNERS.agent
  describeOwner(id: string, name: string) {
    return { kind: this.kind, id: id.trim(), label: `${this.kind}/${id.trim()}`, name: name.toLowerCase() }
  }
}
export class PersonOwner {
  readonly kind = OWNERS.person
  describePerson(id: string, name: string) {
    return { kind: this.kind, id: id.trim(), label: `${this.kind}/${id.trim()}`, name: name.toLowerCase() }
  }
}
// What a service hands back is where the difference is, and nobody here can read its type.
interface Rooms {
  get(id: string): Room | undefined
}
export class Mirror {
  constructor(
    private readonly rooms: Rooms,
    private readonly views: Drawer<View>,
  ) {}
  acceptNote(id: string, note: string): void {
    this.rooms.get(id)?.acceptNote(note.trim())
  }
  removeNote(id: string, note: string): void {
    this.rooms.get(id)?.removeNote(note.trim())
  }
  setTitle(id: string, text: string): void {
    const view = this.views.get(id)
    if (!view) throw new Error('No such view')
    view.title = text.trim()
  }
  setAbout(id: string, text: string): void {
    const view = this.views.get(id)
    if (!view) throw new Error('No such view')
    view.about = text.trim()
  }
  labelOf(id: string): string {
    const view = this.views.get(id)
    return view?.label ?? 'nothing to see here'
  }
  aboutOf(id: string): string {
    const view = this.views.get(id)
    return view?.about ?? 'nothing to see here'
  }
}
interface View {
  title: string
  about: string
  label: string
}
declare class Drawer<V> {
  get(id: string): V
}
class Address {
  constructor(readonly path: string) {}
  toString(plain = false): string {
    return plain ? this.path : encodeURI(this.path)
  }
}
export const placeKey = (id: string, at: Address) => `${id}/${at.toString()}`
export const plainPlaceKey = (id: string, at: Address) => `${id}/${at.toString(true)}`
export function placeKeyToo(id: string, at: Address) {
  return [id, at.toString()].join('/')
}
// The very same callback in two places, and one that takes itself off the list while somebody goes through it.
type Ear = (what: string) => void
export class Radio {
  private ears: Ear[] = []
  private once = new Set<Ear>()
  addEar(ear: Ear) { this.ears.push(ear); this.once.add(ear) }
  tuneOut(ear: Ear, name: string) {
    this.ears = this.ears.filter((x) => x !== ear)
    this.once.delete(ear)
    return `${name.trim()}: ${this.ears.length + this.once.size}`
  }
  dropFirst(ear: Ear) { this.ears.splice(this.ears.indexOf(ear), 1); return this.ears.length + this.once.size }
  tellAll(what: string) { for (const ear of [...this.ears]) ear(what.trim()); return `told ${this.ears.length + this.once.size}` }
  leaveRadio(ear: Ear) { this.ears = this.ears.filter((x) => x !== ear); return `${this.ears.length} are still here` }
}
export class Siren {
  private ears: Ear[] = []
  private once = new Set<Ear>()
  addEar(ear: Ear) { this.ears.push(ear); this.once.add(ear) }
  // Forgets the other list.
  tuneAway(ear: Ear, name: string) {
    this.ears = this.ears.filter((x) => x !== ear)
    return `${name.trim()}: ${this.ears.length + this.once.size}`
  }
  dropLast(ear: Ear) { this.ears.splice(this.ears.lastIndexOf(ear), 1); return this.ears.length + this.once.size }
  // Passes over the next one when somebody leaves.
  tellEach(what: string) { for (const ear of this.ears) ear(what.trim()); return `told ${this.ears.length + this.once.size}` }
  leaveSiren(ear: Ear) {
    const left: Ear[] = []
    for (const x of this.ears) if (x !== ear) left.push(x)
    this.ears = left
    return left.length + ' are still here'
  }
}
// The same class twice, and what it begins with is somewhere else.
const SMALL_BOX = { most: 5, step: 2 }
const LARGE_BOX = { most: 50, step: 2 }
export class SmallBox {
  most!: number
  constructor() { Object.assign(this, SMALL_BOX) }
  smallIsFull(n: number) { return n * 2 + 1 >= this.most * 3 ? `full: ${n}` : 'fine' }
}
export class LargeBox {
  most!: number
  constructor() { Object.assign(this, LARGE_BOX) }
  largeIsFull(n: number) { return n * 2 + 1 >= this.most * 3 ? `full: ${n}` : 'fine' }
}
// Who puts the guest in there is a part of what these do.
declare const Body: () => ParameterDecorator, Query: () => ParameterDecorator
type Guest = { name: string; age: number }
export class GuestController {
  makeGuest(@Body() guest: Guest) {
    const name = guest.name.trim().split(/\s+/).join(' ')
    return guest.age < 18 ? `${name} is only ${Math.round(guest.age)}` : `${name}, ${Math.round(guest.age)}`
  }
  findGuest(@Query() guest: Guest) {
    const name = guest.name.trim().split(/\s+/).join(' ')
    return guest.age < 18 ? `${name} is only ${Math.round(guest.age)}` : `${name}, ${Math.round(guest.age)}`
  }
  askGuest(@Body() guest: Guest) {
    const name = guest.name.trim().split(/\s+/).join(' ')
    return guest.age < 18 ? `${name} is only ${Math.round(guest.age)}` : `${name}, ${Math.round(guest.age)}`
  }
}
// Somebody puts another function there later on, so it is no method. If this went wrong, the whole file would be left out.
export class LateBell {
  #ring: (n: number) => string = (n) => `once: ${n}`
  useLoudBell(name: string) { this.#ring = (n) => `${name.trim()}! ${n}`; return name.trim().length }
  ringTwice(n: number) { return this.#ring(n) + this.#ring(n + 1) }
}
