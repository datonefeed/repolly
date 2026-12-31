// What somebody else hands back, and a limit that is far out: the first twenty rows, at most eighty letters.
type Row = { id: string; name: string; at: number }
interface Repo {
  list(query: string): Row[]
  text(id: string): string
  count(query: string): number
  names(): string[]
}
export function u10_D_a(repo: Repo, query: string) {
  return repo.list(query.trim()).slice(0, 20)
}
export function u10_D_b(repo: Repo, query: string) {
  return repo.list(query.trim()).slice(0, 50)
}

export function u11_D_a(repo: Repo, query: string) {
  const rows = repo.list(query)
  return { rows: rows.slice(0, 10), total: rows.length }
}
export function u11_D_b(repo: Repo, query: string) {
  const rows = repo.list(query).slice(0, 10)
  return { rows, total: rows.length }
}

export function u12_D_a(repo: Repo, id: string) {
  return repo.text(id).trim().slice(0, 80)
}
export function u12_D_b(repo: Repo, id: string) {
  return repo.text(id).trim().slice(0, 100)
}

export function u13_D_a(repo: Repo, id: string) {
  const text = repo.text(id)
  return text.slice(0, 120).split(' ')
}
export function u13_D_b(repo: Repo, id: string) {
  const text = repo.text(id)
  return text.slice(0, 160).split(' ')
}

export function u14_D_a(repo: Repo) {
  return repo.names().slice(-5).join(', ')
}
export function u14_D_b(repo: Repo) {
  return repo.names().slice(-6).join(', ')
}

export function u15_D_a(repo: Repo, query: string, save: (rows: Row[]) => void) {
  const rows = repo.list(query)
  for (let i = 0; i < rows.length; i += 100) save(rows.slice(i, i + 100))
  return rows.length
}
export function u15_D_b(repo: Repo, query: string, save: (rows: Row[]) => void) {
  const rows = repo.list(query)
  for (let i = 0; i < rows.length; i += 500) save(rows.slice(i, i + 500))
  return rows.length
}

export function u16_D_a(repo: Repo, query: string) {
  return `${Math.min(99, repo.count(query))} new`
}
export function u16_D_b(repo: Repo, query: string) {
  return `${Math.min(999, repo.count(query))} new`
}

export function u17_D_a(repo: Repo, query: string) {
  return Math.ceil(repo.count(query) / 20)
}
export function u17_D_b(repo: Repo, query: string) {
  return Math.floor(repo.count(query) / 20) + 1
}

// The newest one, and two of the same time.
export function u18_D_a(repo: Repo, query: string) {
  return repo.list(query).reduce<Row | null>((best, r) => (!best || r.at > best.at ? r : best), null)
}
export function u18_D_b(repo: Repo, query: string) {
  return repo.list(query).reduce<Row | null>((best, r) => (!best || r.at >= best.at ? r : best), null)
}
export function u19_D_a(repo: Repo, query: string) {
  return repo.list(query).sort((a, b) => a.at - b.at)
}
export function u19_D_b(repo: Repo, query: string) {
  return repo.list(query).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
}
export function u20_D_a(repo: Repo, query: string) {
  return new Set(repo.list(query).map((r) => r.name)).size
}
export function u20_D_b(repo: Repo, query: string) {
  return repo.list(query).map((r) => r.name).length
}

// Lines of a file, however they end.
export function u21_D_a(read: (path: string) => string, path: string) {
  return read(path).split('\n').length
}
export function u21_D_b(read: (path: string) => string, path: string) {
  return read(path).trimEnd().split('\n').length
}
export function u22_D_a(read: (path: string) => string, path: string) {
  return read(path).split('\n')
}
export function u22_D_b(read: (path: string) => string, path: string) {
  return read(path).split(/\r?\n/)
}

export function u23_D_a(cookie: (name: string) => string, name: string) {
  const [, value] = cookie(name).split('=')
  return value ?? ''
}
export function u23_D_b(cookie: (name: string) => string, name: string) {
  const text = cookie(name)
  const at = text.indexOf('=')
  return at < 0 ? '' : text.slice(at + 1)
}
export function u24_D_a(env: (name: string) => string | undefined) {
  return Number(env('PORT') || 3000)
}
export function u24_D_b(env: (name: string) => string | undefined) {
  return Number(env('PORT') ?? 3000)
}
export function u25_D_a(env: (name: string) => string | undefined) {
  return env('DEBUG') === 'true' ? 'debug' : (env('LEVEL') ?? 'info')
}
export function u25_D_b(env: (name: string) => string | undefined) {
  return env('DEBUG')?.toLowerCase() === 'true' ? 'debug' : (env('LEVEL') ?? 'info')
}
export function u26_D_a(ages: (id: string) => number, id: string) {
  return ages(id) >= 18 ? 'adult' : ages(id) >= 6 ? 'child' : 'baby'
}
export function u26_D_b(ages: (id: string) => number, id: string) {
  return ages(id) > 18 ? 'adult' : ages(id) >= 6 ? 'child' : 'baby'
}
export function u27_D_a(find: (id: string) => Row | null, id: string, now: number) {
  const row = find(id)
  return row !== null && now - row.at < 3_600_000
}
export function u27_D_b(find: (id: string) => Row | null, id: string, now: number) {
  const row = find(id)
  return row !== null && now - row.at < 86_400_000
}

// The same one level deeper: in what an object has, and in what a callback hands back.
type User = { name: string; roles: string[]; posts: Array<{ title: string; likes: number }> }
type Api = { users: { get(id: string): User | null }; pages: { of(id: string): { rows: string[]; next: string | null } } }
export function u28_D_a(api: Api, id: string) {
  return api.users.get(id)?.posts.slice(0, 5).map((p) => p.title) ?? []
}
export function u28_D_b(api: Api, id: string) {
  return api.users.get(id)?.posts.slice(0, 6).map((p) => p.title) ?? []
}
export function u29_D_a(api: Api, id: string) {
  const posts = api.users.get(id)?.posts ?? []
  return [...posts].sort((a, b) => b.likes - a.likes)[0]?.title ?? 'none'
}
export function u29_D_b(api: Api, id: string) {
  const posts = api.users.get(id)?.posts ?? []
  return [...posts].sort((a, b) => a.likes - b.likes).at(-1)?.title ?? 'none'
}
export function u30_D_a(api: Api, id: string, max: number) {
  const out: string[] = []
  let next: string | null = id
  while (next !== null && out.length < max) {
    const page: { rows: string[]; next: string | null } = api.pages.of(next)
    out.push(...page.rows)
    next = page.next
  }
  return out
}
export function u30_D_b(api: Api, id: string, max: number) {
  const out: string[] = []
  let next: string | null = id
  while (next !== null && out.length < max) {
    const page: { rows: string[]; next: string | null } = api.pages.of(next)
    out.push(...page.rows)
    next = page.next
  }
  return out.slice(0, max)
}
export function u31_D_a(api: Api, id: string) {
  const user = api.users.get(id)
  if (!user) return 'nobody'
  return user.roles.length > 3 ? `${user.roles.slice(0, 3).join(', ')} …` : user.roles.join(', ')
}
export function u31_D_b(api: Api, id: string) {
  const user = api.users.get(id)
  if (!user) return 'nobody'
  return user.roles.length > 3 ? `${user.roles.slice(0, 2).join(', ')} …` : user.roles.join(', ')
}
export function u32_D_a(api: Api, id: string) {
  const likes = (api.users.get(id)?.posts ?? []).reduce((n, p) => n + p.likes, 0)
  return likes > 1000 ? `${Math.round(likes / 1000)}k` : String(likes)
}
export function u32_D_b(api: Api, id: string) {
  const likes = (api.users.get(id)?.posts ?? []).reduce((n, p) => n + p.likes, 0)
  return likes >= 1000 ? `${Math.round(likes / 1000)}k` : String(likes)
}

// What somebody else hands back, right at the edge.
interface Files {
  size(path: string): number
  text(path: string): string
  rows(path: string): string[]
}
export function u33_D_a(files: Files, path: string) {
  return files.text(path).trim().length > 280 ? 'too long' : 'fine'
}
export function u33_D_b(files: Files, path: string) {
  return files.text(path).trim().length >= 280 ? 'too long' : 'fine'
}
export function u34_D_a(files: Files, path: string) {
  return files.size(path) / 1024 / 1024 > 10
}
export function u34_D_b(files: Files, path: string) {
  return files.size(path) / 1024 / 1024 >= 10
}
export function u35_D_a(query: () => string, name: string) {
  return new URLSearchParams(query()).get(name)
}
export function u35_D_b(query: () => string, name: string) {
  return new URLSearchParams(query()).getAll(name).at(-1) ?? null
}
export function u36_D_a(files: Files, path: string) {
  return files
    .text(path)
    .split('\n')
    .filter((line) => /^#{1,6} /.test(line))
    .map((line) => line.replace(/^#+ /, ''))
}
export function u36_D_b(files: Files, path: string) {
  let code = false
  const out: string[] = []
  for (const line of files.text(path).split('\n')) {
    if (line.startsWith('```')) code = !code
    else if (!code && /^#{1,6} /.test(line)) out.push(line.replace(/^#+ /, ''))
  }
  return out
}
export function u37_D_a(read: (path: string) => string, path: string, key: string) {
  const line = read(path)
    .split('\n')
    .find((l) => l.startsWith(key + '='))
  return line?.slice(key.length + 1).trim()
}
export function u37_D_b(read: (path: string) => string, path: string, key: string) {
  const line = read(path)
    .split('\n')
    .findLast((l) => l.startsWith(key + '='))
  return line?.slice(key.length + 1).trim()
}
export function u38_D_a(files: Files, path: string) {
  const rows = files.rows(path)
  return rows.reduce((n, r) => n + r.length, 0) > 80 ? rows.join('\n') : rows.join(' ')
}
export function u38_D_b(files: Files, path: string) {
  const rows = files.rows(path)
  return rows.reduce((n, r) => n + r.length, 0) >= 80 ? rows.join('\n') : rows.join(' ')
}
export function u39_D_a(files: Files, path: string) {
  return files.rows(path).length > 100 ? 'many' : 'some'
}
export function u39_D_b(files: Files, path: string) {
  return files.rows(path).length >= 100 ? 'many' : 'some'
}
export function u40_D_a(files: Files, path: string) {
  const text = files.text(path)
  return text.endsWith('\n') ? text : text + '\n'
}
export function u40_D_b(files: Files, path: string) {
  return files.text(path).trimEnd() + '\n'
}

export function u99_S_a(repo: Repo, query: string) {
  return repo.list(query).filter((r) => r.at > 0).map((r) => r.name)
}
export function u99_S_b(repo: Repo, query: string) {
  const out: string[] = []
  for (const row of repo.list(query)) if (row.at > 0) out.push(row.name)
  return out
}
