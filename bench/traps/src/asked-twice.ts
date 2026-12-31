// A callback that is asked the same thing twice, and has moved on in between: a reader, a dice, a counter.
interface Reader {
  u8(): number
  u16(): number
  text(size: number): string
}
export function u10_D_a(r: Reader) {
  const width = r.u16()
  const height = r.u16()
  const depth = r.u8()
  return { width, height, depth }
}
export function u10_D_b(r: Reader) {
  const height = r.u16()
  const width = r.u16()
  const depth = r.u8()
  return { width, height, depth }
}

export function u11_D_a(next: () => string) {
  const key = next()
  const value = next()
  return `${key}=${value}`
}
export function u11_D_b(next: () => string) {
  const value = next()
  const key = next()
  return `${key}=${value}`
}

export function u12_D_a(w: number, h: number, rand: () => number) {
  const x = Math.floor(rand() * w)
  const y = Math.floor(rand() * h)
  return { x, y }
}
export function u12_D_b(w: number, h: number, rand: () => number) {
  const y = Math.floor(rand() * h)
  const x = Math.floor(rand() * w)
  return { x, y }
}

// One id for both, or two of them. The number of calls is the same: somebody else needs one as well.
type Row = { id: string; parent: string; name: string }
export function u13_D_a(name: string, newId: () => string): Row[] {
  const parent = newId()
  const id = newId()
  return [
    { id: parent, parent: '', name },
    { id, parent, name: name + ' (copy)' },
  ]
}
export function u13_D_b(name: string, newId: () => string): Row[] {
  const parent = newId()
  const id = newId()
  return [
    { id: parent, parent: '', name },
    { id, parent: id, name: name + ' (copy)' },
  ]
}

// Which of the two readings is the old one?
export function u14_D_a(read: (key: string) => number, write: (key: string, n: number) => void, key: string) {
  const before = read(key)
  write(key, before + 1)
  const after = read(key)
  return `${key}: ${before} -> ${after}`
}
export function u14_D_b(read: (key: string) => number, write: (key: string, n: number) => void, key: string) {
  const after = read(key)
  write(key, after + 1)
  const before = read(key)
  return `${key}: ${before} -> ${after}`
}

type Answer = { ok: boolean; text: string }
export function u15_D_a(ask: (q: string) => Answer, question: string) {
  let answer = ask(question)
  if (!answer.ok) answer = ask(question)
  return answer.ok ? answer.text : 'no answer'
}
export function u15_D_b(ask: (q: string) => Answer, question: string) {
  const answer = ask(question)
  if (!answer.ok) ask(question)
  return answer.ok ? answer.text : 'no answer'
}

export function u71_S_a(r: Reader) {
  const width = r.u16()
  const height = r.u16()
  return { width, height, area: width * height }
}
export function u71_S_b(r: Reader) {
  const [width, height] = [r.u16(), r.u16()]
  return { width, height, area: height * width }
}

export function u72_S_a(ask: (q: string) => Answer, question: string) {
  let answer = ask(question)
  if (!answer.ok) answer = ask(question)
  return answer.ok ? answer.text : 'no answer'
}
export function u72_S_b(ask: (q: string) => Answer, question: string) {
  const first = ask(question)
  const answer = first.ok ? first : ask(question)
  if (answer.ok) return answer.text
  return 'no answer'
}
