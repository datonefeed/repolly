// Reducers, and stores that everybody reads and writes.
type Todo = { id: string; text: string; done: boolean }
type State = { todos: Todo[]; filter: string; saved: boolean }
type Action = { type: 'add'; todo: Todo } | { type: 'toggle'; id: string } | { type: 'clear' }
export function u16_D_a(state: State, action: Action): State {
  switch (action.type) {
    case 'add':
      return { ...state, todos: [...state.todos, action.todo], saved: false }
    case 'toggle':
      return {
        ...state,
        todos: state.todos.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)),
        saved: false,
      }
    case 'clear':
      return { ...state, todos: state.todos.filter((t) => !t.done) }
  }
}
export function u16_D_b(state: State, action: Action): State {
  switch (action.type) {
    case 'add':
      return { ...state, todos: [...state.todos, action.todo], saved: false }
    case 'toggle':
      return {
        ...state,
        todos: state.todos.map((t) => ({ ...t, done: t.id === action.id ? !t.done : t.done })),
        saved: false,
      }
    case 'clear':
      return { ...state, todos: state.todos.filter((t) => !t.done) }
  }
}

export function u17_D_a(state: State, id: string): State {
  const todo = state.todos.find((t) => t.id === id)
  if (!todo) return state
  todo.done = !todo.done
  return { ...state, saved: false }
}
export function u17_D_b(state: State, id: string): State {
  if (!state.todos.some((t) => t.id === id)) return state
  const todos = state.todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
  return { ...state, todos, saved: false }
}

interface Store {
  get(): { count: number; name: string }
  set(patch: { count: number }): void
}
export function u18_D_a(store: Store, by: number) {
  store.set({ count: store.get().count + by })
  const { count, name } = store.get()
  return `${name}: ${count}`
}
export function u18_D_b(store: Store, by: number) {
  const { count, name } = store.get()
  store.set({ count: count + by })
  store.get()
  return `${name}: ${count}`
}

export function u19_D_a(get: () => number, set: (n: number) => void, by: number) {
  const before = get()
  set(before + by)
  return get() - before
}
export function u19_D_b(get: () => number, set: (n: number) => void, by: number) {
  const before = get()
  set(before + by)
  const after = get()
  return before - after
}

// Keeps fifty steps of the past.
type History = { past: string[]; now: string; future: string[] }
export function u20_D_a(h: History, next: string): History {
  if (next === h.now) return h
  return { past: [...h.past, h.now].slice(-50), now: next, future: [] }
}
export function u20_D_b(h: History, next: string): History {
  if (next === h.now) return h
  return { past: [...h.past.slice(-50), h.now], now: next, future: [] }
}
export function u21_D_a(h: History): History {
  const now = h.past.at(-1)
  if (now === undefined) return h
  return { past: h.past.slice(0, -1), now, future: [h.now, ...h.future] }
}
export function u21_D_b(h: History): History {
  const now = h.past.at(-1)
  if (now === undefined) return h
  return { past: h.past.slice(0, -1), now, future: [...h.future, h.now] }
}
