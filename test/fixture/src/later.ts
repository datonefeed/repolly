// Functions whose answer comes later.
import editor from 'editor-that-is-not-here'

export const oddLater = async (n: number) => n * 2 + 1
export async function twiceAndOne(n: number) {
  const twice = await Promise.resolve(n + n)
  return twice + 1
}
export const oddNow = (n: number) => n * 2 + 1
export async function neverOdd(n: number) {
  await new Promise(() => {})
  return n * 2 + 1
}
export async function alwaysWaiting(n: number) {
  for (;;) await n
}

// A rejection is not the same as an error that is thrown before there is a promise.
export const trimmedLater = async (text: string) => {
  if (!text) throw new Error('empty')
  return text.trim()
}
export const trimmedPromise = (text: string) =>
  text ? Promise.resolve(text.trim()) : Promise.reject(new Error('empty'))
export const trimmedEarly = (text: string) => {
  if (!text) throw new Error('empty')
  return Promise.resolve(text.trim())
}

// A promise without the word async, and something that only looks like one.
export const shoutedLater = async (text: string) => text.toUpperCase()
export const shoutedPromise = (text: string) => Promise.resolve(text.toUpperCase())
export const shoutedThenable = (text: string) => ({
  then: (done: (x: string) => void) => done(text.toUpperCase()),
})

// Timers and the real work of the computer.
export const oddAfterSleep = async (n: number) => {
  await new Promise((done) => setTimeout(done, 10))
  return n * 2 + 1
}
export const hashedFirst = async (text: string) => {
  await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return text
}
export async function* countedUp(n: number) {
  yield n
}

// What is still running when the answer is there belongs to that answer.
const manyTurns = async () => {
  for (let i = 0; i < 500; i++) await null
}
export const measuredLogsLater = async (text: string) => {
  void manyTurns().then(() => console.log(text))
  return text.length
}
export const measuredLogsNow = async (text: string) => {
  console.log(text)
  return text.length
}
export const measuredQuietly = async (text: string) => text.length

// Nothing we hand in is a promise, and our callbacks do not answer with one. So whoever forgot to wait, or asks for
// everything at once, says the same as the one that got it right, and nobody can be certain.
interface Shelf {
  has(key: string): Promise<boolean>
  put(key: string, text: string): Promise<void>
}
export async function reserved(shelf: Shelf, id: string) {
  if (await shelf.has(id)) return 'taken ' + id
  await shelf.put(id, 'reserved')
  return 'fine ' + id
}
export async function reservedNearly(shelf: Shelf, id: string) {
  if (shelf.has(id)) return `taken ${id}`
  shelf.put(id, 'reserved')
  return `fine ${id}`
}
export async function askedInTurn(names: string[], ask: (name: string) => Promise<number>) {
  const out: number[] = []
  for (const name of names) out.push(await ask(name.toLowerCase()))
  return out
}
export const askedAtOnce = async (names: string[], ask: (name: string) => Promise<number>) =>
  Promise.all(names.map((name) => ask(name.toLowerCase())))
// Written the same, letter for letter.
export async function putAway(shelf: Shelf, id: string) {
  await shelf.put(id, 'gone')
  return id.length + 1
}
export async function putAside(shelf: Shelf, id: string) {
  await shelf.put(id, 'gone')
  return id.length + 1
}
// From Next.js: the code before and after its params came as a promise.
export async function logsParams({ params }: any) {
  console.log(params)
}
export async function logsParamsLater(props: any) {
  const params = await props.params
  console.log(params)
}
// Nobody waits for anything here, so a callback is no reason for doubt.
export async function shoutedNames(rows: { id: string }[], nameOf: (id: string) => string) {
  return rows.map((row) => nameOf(row.id) + '!')
}
export async function loudNames(rows: { id: string }[], nameOf: (id: string) => string) {
  const out: string[] = []
  for (const { id } of rows) out.push(`${nameOf(id)}!`)
  return out
}

// Nobody waits here, and still it is a promise that is missing: what ask() says is passed on without a word about it, or
// put into a promise that somebody else waits for.
type Ask = (name: string) => Promise<string>
export async function answeredOrNot(name: string, ask: Ask) {
  try {
    return ask(name + '?')
  } catch {
    return 'none'
  }
}
export const answeredOrNone = (name: string, ask: Ask) =>
  Promise.resolve()
    .then(() => ask(name + '?'))
    .catch(() => 'none')
export const loudlyAsked = (name: string, ask: Ask) => Promise.resolve(ask(name.trim())).then((s) => s + '!')
export const askedLoudly = (name: string, ask: Ask) => Promise.resolve(ask(name.trim()) + '!')
export const wrappedId = (x: any) => Promise.resolve(x.id).then((id) => ({ id }))
export const idWrapped = (x: any) => Promise.resolve({ id: x.id })

// Loose ends. The answer is there, but something is still going on.
const tellA = async (text: string) => {
  await null
  console.log('a ' + text)
}
const tellB = async (text: string) => {
  await null
  console.log('b ' + text)
}
export function trackedA(text: string) {
  void tellA(text)
  return text.length + 1
}
export function trackedB(text: string) {
  void tellB(text)
  return 1 + text.length
}
export function untracked(text: string) {
  const { length } = text
  return length + 1
}
export function trackedToo(text: string) {
  tellA(text).then(() => {})
  return 1 + text.length
}
export function trackedNextTick(text: string) {
  process.nextTick(() => console.log('a ' + text))
  return 1 + text.length
}
export async function toldFirst(text: string) {
  await tellA(text)
  return text.length + 2
}
export async function toldAfterwards(text: string) {
  void tellA(text)
  return 2 + text.length
}
const picky = async (text: string) => {
  if (text.length > 3) throw new Error('too long: ' + text)
}
export async function crashesLater(text: string) {
  void picky(text)
  return text.length * 3
}
export async function neverCrashes(text: string) {
  picky(text).catch(() => {})
  return 3 * text.length
}

// It hands back something from a package that is not here, and goes on with it afterwards. Whoever is asked next has
// nothing to do with that.
export async function opensEditor(name: string) {
  void Promise.resolve().then(async () => {
    await null
    await null
    editor.open(name)
  })
  return { name, editor }
}
export function afterTheEditor(name: string): string {
  return `${name.trim()} (edited)`
}
export function longAfterTheEditor(name: string): string {
  return name.trim() + ' (edited)'
}

// A user has a toJSON(), and we call it ourselves when we write down who was asked about. That happens once, so it must
// not look like something that whoever comes first has done.
type Known = { id: string; toJSON: () => string }
export async function nameInStore(user: Known, store: { get: (user: Known) => Promise<string> }) {
  return `${await store.get(user)} (${user.id})`
}
export async function nameOfUser(user: Known, store: { get: (user: Known) => Promise<string> }) {
  const name = await store.get(user)
  return `${name} (${user.id})`
}
