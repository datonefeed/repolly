// What a function leaves behind for the others: an exit code, a line in the log, something on the global object. The answer
// itself is the same in both.
let mode = 'x'
const seen = new Set<string>()

export function y01_D_a(text: string) {
  if (!text) process.exitCode = 1
  return (text as any) + '.'
}
export function y01_D_b(text: string) {
  if (!text) process.exitCode = 2
  return (text as any) + '.'
}

export function y02_D_a(text: string) {
  process.env.MODE = text
  return (text as any) + '.'
}
export function y02_D_b(text: string) {
  process.env.MODE = text + '!'
  return (text as any) + '.'
}

export function y03_D_a(text: string) {
  ;(globalThis as any).flag = text
  return (text as any) + '.'
}
export function y03_D_b(text: string) {
  ;(globalThis as any).flag = text + '!'
  return (text as any) + '.'
}

export function y04_D_a(text: string) {
  mode = text
  return (text as any) + '.'
}
export function y04_D_b(text: string) {
  mode = text + '!'
  return (text as any) + '.'
}

export function y05_D_a(text: string) {
  console.group(text)
  return (text as any) + '.'
}
export function y05_D_b(text: string) {
  console.group(text + '!')
  return (text as any) + '.'
}

export function y06_D_a(text: string) {
  console.dir(text)
  return (text as any) + '.'
}
export function y06_D_b(text: string) {
  console.dir(text + '!')
  return (text as any) + '.'
}

export function y07_D_a(text: string) {
  process.emitWarning(text)
  return (text as any) + '.'
}
export function y07_D_b(text: string) {
  process.emitWarning(text + '!')
  return (text as any) + '.'
}

export function y08_D_a(text: string) {
  process.on('exit', () => console.log(text))
  return (text as any) + '.'
}
export function y08_D_b(text: string) {
  process.on('exit', () => console.log(text + '!'))
  return (text as any) + '.'
}

export function y09_D_a(text: string) {
  seen.add(text)
  return (text as any) + '.'
}
export function y09_D_b(text: string) {
  seen.add(text + '!')
  return (text as any) + '.'
}

export function y10_D_a(text: string) {
  performance.mark(text)
  return (text as any) + '.'
}
export function y10_D_b(text: string) {
  performance.mark(text + '!')
  return (text as any) + '.'
}

export function y11_D_a(n: number) {
  Error.stackTraceLimit = n
  return n + '.'
}
export function y11_D_b(n: number) {
  Error.stackTraceLimit = n + 1
  return n + '.'
}

export function y12_D_a(text: string) {
  process.title = text
  return (text as any) + '.'
}
export function y12_D_b(text: string) {
  process.title = text + '!'
  return (text as any) + '.'
}

export function y13_D_a(text: string) {
  delete process.env[text]
  return (text as any) + '.'
}
export function y13_D_b(text: string) {
  process.env[text] = undefined
  return (text as any) + '.'
}

export function y14_D_a(text: string) {
  console.assert(text, 'nothing')
  return (text as any) + '.'
}
export function y14_D_b(text: string) {
  console.assert(text, 'nothing here')
  return (text as any) + '.'
}

export function y15_D_a(text: string) {
  globalThis.name = text
  return (text as any) + '.'
}
export function y15_D_b(text: string) {
  globalThis.name = text + '!'
  return (text as any) + '.'
}

export function y16_D_a(text: string) {
  console.count(text)
  return (text as any) + '.'
}
export function y16_D_b(text: string) {
  console.count(text + '!')
  return (text as any) + '.'
}

export const current = () => [mode, seen.size]
