// What a callback is given: the thing itself or a copy of it. React draws nothing again for the same list, and
// whoever keeps the thing sees what becomes of it.
type User = { id: string; name: string; tags: string[] }
export function u23_D_a(user: User, save: (u: User) => void) {
  save(user)
  return `saved ${user.name}`
}
export function u23_D_b(user: User, save: (u: User) => void) {
  save({ ...user })
  return `saved ${user.name}`
}

export function u24_D_a(items: string[], setItems: (next: string[]) => void, fresh: boolean) {
  setItems(fresh ? items.filter((x) => x !== '') : items)
  return items.length
}
export function u24_D_b(items: string[], setItems: (next: string[]) => void, fresh: boolean) {
  setItems(fresh ? items.filter((x) => x !== '') : [...items])
  return items.length
}

type Action = { type: string; payload: User }
export function u25_D_a(form: User, dispatch: (a: Action) => void) {
  dispatch({ type: 'user/save', payload: form })
  return form.tags.length > 0 ? 'tagged' : form.name
}
export function u25_D_b(form: User, dispatch: (a: Action) => void) {
  dispatch({ type: 'user/save', payload: { ...form, tags: [...form.tags] } })
  return form.tags.length > 0 ? 'tagged' : form.name
}

// Progress: a Map that is handed out before or after the word was counted.
export function u26_D_a(words: string[], onStep: (counts: Map<string, number>) => void) {
  const counts = new Map<string, number>()
  for (const w of words) {
    counts.set(w, (counts.get(w) ?? 0) + 1)
    onStep(counts)
  }
  return counts.size
}
export function u26_D_b(words: string[], onStep: (counts: Map<string, number>) => void) {
  const counts = new Map<string, number>()
  for (const w of words) {
    onStep(counts)
    counts.set(w, (counts.get(w) ?? 0) + 1)
  }
  return counts.size
}

export function u27_D_a(ids: string[], onSeen: (seen: Set<string>) => void) {
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) continue
    seen.add(id)
    onSeen(seen)
  }
  return [...seen].join()
}
export function u27_D_b(ids: string[], onSeen: (seen: Set<string>) => void) {
  const seen = new Set<string>()
  for (const id of ids) {
    if (seen.has(id)) continue
    onSeen(seen)
    seen.add(id)
  }
  return [...seen].join()
}

// Every listener has options of its own, or all of them share one.
type Options = { retries: number; headers: Record<string, string> }
export function u28_D_a(urls: string[], call: (url: string, o: Options) => void) {
  for (const url of urls) call(url, { retries: 3, headers: {} })
  return urls.length
}
export function u28_D_b(urls: string[], call: (url: string, o: Options) => void) {
  const options = { retries: 3, headers: {} }
  for (const url of urls) call(url, options)
  return urls.length
}

// The callback gets the thing that is handed back as well.
export function u29_D_a(name: string, onMade: (u: User) => void): User {
  const user = { id: name.toLowerCase(), name, tags: [] }
  onMade(user)
  return user
}
export function u29_D_b(name: string, onMade: (u: User) => void): User {
  const user = { id: name.toLowerCase(), name, tags: [] }
  onMade({ ...user })
  return user
}

export function u78_S_a(items: string[], item: string, setItems: (next: string[]) => void) {
  setItems([...items, item.trim()])
  return items.length + 1
}
export function u78_S_b(items: string[], item: string, setItems: (next: string[]) => void) {
  const next = items.concat(item.trim())
  setItems(next)
  return items.length + 1
}

export function u79_S_a(user: User, name: string, save: (u: User) => void) {
  const next = { ...user, name: name.trim() }
  save(next)
  return next
}
export function u79_S_b(user: User, name: string, save: (u: User) => void) {
  const next = Object.assign({}, user, { name: name.trim() })
  save(next)
  return next
}
