// Things at the top of a file that somebody else changes.
let locale = 'en-US'
export const setLocale = (l: string) => {
  locale = l
}
let currency = 'en-US'
export const setCurrency = (l: string) => {
  currency = l
}
export function u48_D_a(n: number) {
  return n.toLocaleString(locale)
}
export function u48_D_b(n: number) {
  return n.toLocaleString(currency)
}

const plugins = new Map<string, number>()
export const addPlugin = (name: string, order: number) => void plugins.set(name, order)
const themes = new Map<string, number>()
export const addTheme = (name: string, order: number) => void themes.set(name, order)
export function u50_D_a(name: string) {
  return `${name.trim()} (${plugins.get(name) ?? 'none'})`
}
export function u50_D_b(name: string) {
  return `${name.trim()} (${themes.get(name) ?? 'none'})`
}

// strict() reads a flag that somebody can switch on.
export const flags = { strict: false, debug: false }
export function u51_D_a(text: string) {
  return flags.strict ? text : text.trim().toLowerCase()
}
export function u51_D_b(text: string) {
  return flags.debug ? text : text.trim().toLowerCase()
}

const short: Record<string, string> = { monday: 'Mon', tuesday: 'Tue', sunday: 'Sun' }
export function u87_S_a(day: string) {
  return short[day.toLowerCase()] ?? day
}
export function u87_S_b(day: string) {
  const found = short[day.toLowerCase()]
  return found === undefined ? day : found
}
