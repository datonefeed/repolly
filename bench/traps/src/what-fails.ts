// What goes wrong only once, or only for one of them: the third row, the first try.
export function u16_D_a(rows: string[], save: (row: string) => number) {
  const saved: number[] = []
  try {
    for (const row of rows) saved.push(save(row))
  } catch {
    return []
  }
  return saved
}
export function u16_D_b(rows: string[], save: (row: string) => number) {
  const saved: number[] = []
  try {
    for (const row of rows) saved.push(save(row))
  } catch {
    return saved
  }
  return saved
}

export function u17_D_a(names: string[], send: (name: string) => void) {
  let sent = 0
  try {
    for (const name of names) {
      send(name.trim())
      sent++
    }
  } catch (e) {
    return `failed after ${sent}: ${(e as Error).message}`
  }
  return `sent ${sent}`
}
export function u17_D_b(names: string[], send: (name: string) => void) {
  let sent = 0
  try {
    for (const name of names) send(name.trim())
    sent = names.length
  } catch (e) {
    return `failed after ${sent}: ${(e as Error).message}`
  }
  return `sent ${sent}`
}

type Result = { value: string; tries: number; errors: string[] }
export function u18_D_a(run: () => string, max: number): Result {
  const errors: string[] = []
  for (let i = 1; i <= max; i++) {
    try {
      return { value: run(), tries: i, errors }
    } catch (e) {
      errors.push((e as Error).message)
    }
  }
  throw new Error(`gave up: ${errors.join(', ')}`)
}
export function u18_D_b(run: () => string, max: number): Result {
  const errors: string[] = []
  for (let i = 1; i <= max; i++) {
    try {
      return { value: run(), tries: 1, errors: [] }
    } catch (e) {
      errors.push((e as Error).message)
    }
  }
  throw new Error(`gave up: ${errors.join(', ')}`)
}

// One failure in between is forgiven in the first one.
export function u19_D_a(ping: () => boolean, times: number) {
  let failed = 0
  for (let i = 0; i < times; i++) {
    if (ping()) failed = 0
    else failed++
    if (failed >= 3) return 'down after ' + (i + 1)
  }
  return `up, ${times} pings`
}
export function u19_D_b(ping: () => boolean, times: number) {
  let failed = 0
  for (let i = 0; i < times; i++) {
    if (!ping()) failed++
    if (failed >= 3) return 'down after ' + (i + 1)
  }
  return `up, ${times} pings`
}

// Keeps the first error, or the last one.
export function u20_D_a(jobs: string[], run: (job: string) => string) {
  let error: string | null = null
  const out: string[] = []
  for (const job of jobs) {
    try {
      out.push(run(job))
    } catch (e) {
      error ??= job
    }
  }
  return { out, error }
}
export function u20_D_b(jobs: string[], run: (job: string) => string) {
  let error: string | null = null
  const out: string[] = []
  for (const job of jobs) {
    try {
      out.push(run(job))
    } catch (e) {
      error = job
    }
  }
  return { out, error }
}

// The place of the ones that failed: left empty, or gone.
export function u21_D_a(ids: string[], load: (id: string) => number) {
  const out: Array<number | null> = []
  for (const id of ids) {
    try {
      out.push(load(id))
    } catch {
      out.push(null)
    }
  }
  return out.every((x) => x === null) ? null : out
}
export function u21_D_b(ids: string[], load: (id: string) => number) {
  const out: Array<number | null> = []
  for (const id of ids) {
    try {
      out.push(load(id))
    } catch {}
  }
  return out.length === 0 ? null : out
}

// Falls back for one, or for all of them.
export function u22_D_a(ids: string[], load: (id: string) => string) {
  try {
    return ids.map((id) => load(id)).join(', ')
  } catch {
    return 'nothing to show'
  }
}
export function u22_D_b(ids: string[], load: (id: string) => string) {
  let text = ''
  try {
    for (const id of ids) text += (text ? ', ' : '') + load(id)
  } catch {
    return text || 'nothing to show'
  }
  return text
}

export function u73_S_a(jobs: string[], run: (job: string) => string) {
  const done: string[] = []
  const failed: string[] = []
  for (const job of jobs) {
    try {
      done.push(run(job))
    } catch {
      failed.push(job)
    }
  }
  return { done, failed }
}
export function u73_S_b(jobs: string[], run: (job: string) => string) {
  const done: string[] = []
  const failed: string[] = []
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i]
    try {
      const out = run(job)
      done.push(out)
    } catch (e) {
      failed.push(job)
    }
  }
  return { done, failed }
}

export function u74_S_a(names: string[], send: (name: string) => void) {
  let sent = 0
  for (const name of names) {
    if (!name.trim()) continue
    send(name.trim())
    sent++
  }
  return sent
}
export function u74_S_b(names: string[], send: (name: string) => void) {
  let sent = 0
  names.forEach((name) => {
    const text = name.trim()
    if (text !== '') {
      send(text)
      sent += 1
    }
  })
  return sent
}

export function u75_S_a(run: (key: string) => string, key: string) {
  try {
    return run(key.trim())
  } catch {
    return null
  }
}
export function u75_S_b(run: (key: string) => string, key: string) {
  let out: string | null = null
  try {
    out = run(key.trim())
  } catch {}
  return out
}

export function u76_S_a(run: () => string, max: number) {
  for (let i = 1; i <= max; i++) {
    try {
      return { value: run(), tries: i }
    } catch {}
  }
  return { value: '', tries: max }
}
export function u76_S_b(run: () => string, max: number) {
  let tries = 1
  while (tries <= max) {
    try {
      const value = run()
      return { value, tries }
    } catch {
      tries++
    }
  }
  return { value: '', tries: max }
}
