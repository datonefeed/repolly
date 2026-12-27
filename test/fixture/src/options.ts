// The same function with a parameter that one of them may leave out.
export const head = (text: string, lines = 3) => text.split('\n').slice(0, lines).join('\n')
export const firstThree = (text: string) => text.split('\n').slice(0, 3).join('\n')
export function top(text: string, count: number): string {
  const all = text.split('\n')
  all.splice(count)
  return all.join('\n')
}

// Alike when called with a path alone, and two different things after that.
export const openWith = (path: string, retries?: number) => (retries === undefined ? path.trim().toUpperCase() : `${path.trim()} x${retries}`)
export const openAs = (path: string, mode?: string) => (mode === undefined ? path.trim().toUpperCase() : `${mode}:${path.trim()}`)

// The same with a note, but without one the first leaves a trace of it.
export const replyLoose = (id: string, note?: string) => ({ id: id.trim(), ok: id.length > 3, note })
export const replyTight = (id: string, note?: string) => ({ id: id.trim(), ok: id.length > 3, ...(note === undefined ? {} : { note }) })

// Found in n8n, where somebody merged two of these by hand. They only say no when nothing at all is to be changed, and
// the third has forgotten the parent.
type Changes = {
  issueId: string
  teamId?: string | null
  title?: string
  description?: string | null
  assigneeId?: string | null
  projectId?: string | null
  labelIds?: string[]
  priority?: number | null
  stateId?: string | null
  parentId?: string | null
}
export const changesIssue = (c: Changes) =>
  c.teamId !== undefined ||
  c.title !== undefined ||
  c.description !== undefined ||
  c.assigneeId !== undefined ||
  c.projectId !== undefined ||
  c.labelIds !== undefined ||
  c.priority !== undefined ||
  c.stateId !== undefined ||
  c.parentId !== undefined
export function touchesIssue(change: Changes) {
  const { teamId, title, description, assigneeId, projectId, labelIds, priority, stateId, parentId } = change
  const all = [teamId, title, description, assigneeId, projectId, labelIds, priority, stateId, parentId]
  return all.some((part) => part !== undefined)
}
export const changesIssueNearly = (c: Changes) =>
  c.teamId !== undefined ||
  c.title !== undefined ||
  c.description !== undefined ||
  c.assigneeId !== undefined ||
  c.projectId !== undefined ||
  c.labelIds !== undefined ||
  c.priority !== undefined ||
  c.stateId !== undefined

// Found in Inbox Zero, where somebody merged three of these by hand. With a path alone they hand it back, and so does
// half of this folder.
export function keyFor(path: string, owner?: string | null) {
  if (owner === undefined) return path
  return owner ? [path, owner] : null
}
export const ownedKey = (path: string, owner?: string | null) =>
  owner === undefined ? path : owner === null || owner === '' ? null : [path, owner]
export const listedKey = (path: string, owner?: string | null) =>
  owner === undefined ? path : owner === null ? null : [path, owner]

// Found in VS Code: only an error with exactly this code will do.
export const hasCode = (error: unknown, code: string) => error instanceof Error && 'code' in error && error.code === code
const codeIs = (error: Error | { code: unknown }, code: string) => (error as { code: unknown }).code === code
export const isErrorWithCode = (error: unknown, code: string) => error instanceof Error && codeIs(error, code)
export const saysCode = (error: unknown, code: string) =>
  error instanceof Error && 'code' in error && String(error.code) === code
