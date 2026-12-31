// Parsers and formatters with somebody to ask.
export function u29_D_a(text: string, lookup: (key: string) => string) {
  return text.replace(/\{(\w+)\}/, lookup('name'))
}
export function u29_D_b(text: string, lookup: (key: string) => string) {
  const name = lookup('name')
  return text.replace(/\{(\w+)\}/, () => name)
}

export function u30_D_a(template: string, name: string) {
  return template.replaceAll('{name}', name)
}
export function u30_D_b(template: string, name: string) {
  return template.split('{name}').join(name)
}

export function u31_D_a(text: string, get: (key: string) => string | undefined) {
  return text.replace(/\{(\w+)\}/g, (all, key) => get(key) ?? all)
}
export function u31_D_b(text: string, get: (key: string) => string | undefined) {
  return text.replace(/\{(\w+)\}/g, (all, key) => get(key) || all)
}

// Is what was put in read again?
export function u32_D_a(text: string, values: Record<string, string>) {
  let out = text
  for (const [key, value] of Object.entries(values)) out = out.split(`{${key}}`).join(value)
  return out
}
export function u32_D_b(text: string, values: Record<string, string>) {
  return text.replace(/\{([^{}]*)\}/g, (all, key) => (Object.hasOwn(values, key) ? values[key] : all))
}

export function u33_D_a(line: string, onField: (name: string, value: string) => void) {
  for (const part of line.split(';')) {
    const [name, value] = part.split('=')
    if (value !== undefined) onField(name.trim(), value.trim())
  }
  return line.length
}
export function u33_D_b(line: string, onField: (name: string, value: string) => void) {
  for (const part of line.split(';')) {
    const at = part.indexOf('=')
    if (at >= 0) onField(part.slice(0, at).trim(), part.slice(at + 1).trim())
  }
  return line.length
}

// The first line that is too long, or every one of them.
export function u34_D_a(text: string, max: number, onError: (line: number, size: number) => void) {
  let ok = true
  text.split('\n').forEach((line, i) => {
    if (line.length <= max) return
    onError(i + 1, line.length)
    ok = false
  })
  return ok
}
export function u34_D_b(text: string, max: number, onError: (line: number, size: number) => void) {
  let ok = true
  text.split('\n').forEach((line, i) => {
    if (line.length <= max) return
    onError(i, line.length)
    ok = false
  })
  return ok
}

export function u98_S_a(text: string, onWord: (word: string) => void) {
  let n = 0
  for (const word of text.split(/\s+/)) {
    if (!word) continue
    onWord(word)
    n++
  }
  return n
}
export function u98_S_b(text: string, onWord: (word: string) => void) {
  const words = text.split(/\s+/).filter((w) => w !== '')
  for (const w of words) onWord(w)
  return words.length
}
