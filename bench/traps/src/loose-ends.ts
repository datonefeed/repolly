// The answer is out, and something goes on.

const laterA = async (text: string) => {
  await null
  console.log('a ' + text)
}
const laterB = async (text: string) => {
  await null
  console.log('b ' + text)
}
export function l01_D_a(text: string) {
  void laterA(text)
  return text.length + 1
}
export function l01_D_b(text: string) {
  void laterB(text)
  return 1 + text.length
}

export function l02_D_a(text: string) {
  void laterA(text)
  return text.trim() + '.'
}
export function l02_D_b(text: string) {
  return `${text.trim()}.`
}

export function l03_D_a(text: string) {
  process.nextTick(() => console.log(text))
  return text.length + 3
}
export function l03_D_b(text: string) {
  return 3 + text.length
}

export function l04_D_a(text: string) {
  Promise.resolve(text).then((t) => console.log('x' + t))
  return text.length * 2
}
export function l04_D_b(text: string) {
  return 2 * text.length
}
const fails = async (text: string) => {
  if (text.length > 3) throw new Error('too long ' + text)
}
export function l05_D_a(text: string) {
  void fails(text)
  return text.length * 4
}
export function l05_D_b(text: string) {
  fails(text).catch(() => {})
  return 4 * text.length
}

export async function l06_D_a(text: string) {
  void fails(text)
  return text.length * 5
}
export async function l06_D_b(text: string) {
  fails(text).catch(() => {})
  return 5 * text.length
}

export async function l07_D_a(text: string) {
  await laterA(text)
  return text.length * 6
}
export async function l07_D_b(text: string) {
  void laterA(text)
  return 6 * text.length
}

export async function l08_D_a(text: string) {
  Promise.reject(new Error(text))
  return text.length * 7
}
export async function l08_D_b(text: string) {
  return 7 * text.length
}

export function l09_S_a(text: string) {
  void laterA(text)
  return text.length * 8
}
export function l09_S_b(text: string) {
  laterA(text).then(() => {})
  return 8 * text.length
}
