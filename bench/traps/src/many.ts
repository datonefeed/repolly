// Lists that are longer than anybody writes by hand: batches for a database, the last thousand lines of a log.
type Row = { id: number; name: string }
export function u10_D_a(rows: Row[]) {
  const out: Row[][] = []
  for (let i = 0; i < rows.length; i += 500) out.push(rows.slice(i, i + 500))
  return out
}
export function u10_D_b(rows: Row[]) {
  const out: Row[][] = []
  for (let i = 0; i < rows.length; i += 1000) out.push(rows.slice(i, i + 1000))
  return out
}

export function u11_D_a(log: string[], line: string) {
  return [...log, line].slice(-1000)
}
export function u11_D_b(log: string[], line: string) {
  return [...log, line].slice(-5000)
}

export function u12_D_a(rows: Row[]) {
  return rows
    .slice(0, 1000)
    .map((r) => r.name)
    .join('\n')
}
export function u12_D_b(rows: Row[]) {
  return rows
    .slice(0, 1500)
    .map((r) => r.name)
    .join('\n')
}

export function u13_D_a(found: { rows: string[]; query: string }) {
  return `${Math.min(found.rows.length, 999)} for ${found.query.trim()}`
}
export function u13_D_b(found: { rows: string[]; query: string }) {
  return `${Math.min(found.rows.length, 9999)} for ${found.query.trim()}`
}

export function u14_D_a(ids: Set<string>) {
  return [...ids].slice(0, 400).sort().join()
}
export function u14_D_b(ids: Set<string>) {
  return [...ids].slice(0, 800).sort().join()
}

export function u15_D_a(rows: string[], save: (rows: string[]) => void) {
  for (let i = 0; i < rows.length; i += 500) save(rows.slice(i, i + 500))
  return rows.length
}
export function u15_D_b(rows: string[], save: (rows: string[]) => void) {
  for (let i = 0; i < rows.length; i += 1000) save(rows.slice(i, i + 1000))
  return rows.length
}

export function u16_D_a(history: string[]) {
  history.splice(0, history.length - 1000)
  return history.length
}
export function u16_D_b(history: string[]) {
  history.splice(0, history.length - 2000)
  return history.length
}

export function u17_D_a(rows: Row[]) {
  return rows.reduce((n, r) => n + r.name.length, 0) / Math.min(400, rows.length || 1)
}
export function u17_D_b(rows: Row[]) {
  return rows.reduce((n, r) => n + r.name.length, 0) / Math.min(800, rows.length || 1)
}

export function u18_S_a(rows: Row[]) {
  const out: string[] = []
  for (const row of rows.slice(0, 1000)) out.push(row.name)
  return out.join('\n')
}
export function u18_S_b(rows: Row[]) {
  return rows
    .slice(0, 1000)
    .map((r) => r.name)
    .join('\n')
}
