// Functions whose answer comes later.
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
export const shoutedThenable = (text: string) => ({ then: (done: (x: string) => void) => done(text.toUpperCase()) })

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
