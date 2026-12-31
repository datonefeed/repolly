// Something that remembers, taken apart at once, or a whole file under one name. It remembers all the same.
import * as looks from './themes'
function createStore<T extends object>(first: T) {
  let state = first
  return {
    get: () => state,
    set: (patch: Partial<T>) => {
      state = { ...state, ...patch }
    },
  }
}
export const { get: getUser, set: setUser } = createStore({ name: 'nobody', age: 0 })
export const { get: getGuest, set: setGuest } = createStore({ name: 'nobody', age: 0 })
export function u10_D_a(greeting: string) {
  return `${greeting.trim()}, ${getUser().name}`
}
export function u10_D_b(greeting: string) {
  return `${greeting.trim()}, ${getGuest().name}`
}

export function u11_D_a(name: string) {
  return `${name.trim()}-${looks.theme}`
}
export function u11_D_b(name: string) {
  return `${name.trim()}-${looks.skin}`
}

const rowIds = {
  n: 0,
  next() {
    return ++this.n
  },
}
const cellIds = {
  n: 0,
  next() {
    return ++this.n
  },
}
export function u12_D_a(name: string) {
  return `${name.trim()}${rowIds.next()}`
}
export function u12_D_b(name: string) {
  return `${name.trim()}${cellIds.next()}`
}

const nextUser = (() => {
  let n = 0
  return () => ++n
})()
const nextTeam = (() => {
  let n = 0
  return () => ++n
})()
export function u13_D_a(name: string) {
  return `${name.trim()}#${nextUser()}`
}
export function u13_D_b(name: string) {
  return `${name.trim()}#${nextTeam()}`
}

const { prefix, by } = { prefix: 'app', by: ':' }
export function u14_S_a(name: string) {
  return [prefix, name.trim()].join(by)
}
export function u14_S_b(name: string) {
  return `${prefix}${by}${name.trim()}`
}
