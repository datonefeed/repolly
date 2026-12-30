// The name of a part is the other parameter.

interface Meta {
  title?: string
  pinned?: boolean
  archived?: boolean
  cost: number
  tags: string[]
  git?: { branch: string }
}
export function u01_S_a(metadata: Meta | undefined, key: string): boolean | undefined {
  const value = metadata?.[key as keyof Meta]
  return typeof value === 'boolean' ? value : undefined
}
export function u01_S_b(meta: Meta | undefined, name: string): boolean | undefined {
  const v = meta?.[name as keyof Meta]
  if (typeof v !== 'boolean') return undefined
  return v
}

export function u02_D_a(metadata: Meta | undefined, key: string): number | undefined {
  const value = metadata?.[key as keyof Meta]
  return typeof value === 'number' ? value : undefined
}
export function u02_D_b(meta: Meta | undefined, name: string): number | undefined {
  const v = meta?.[name as keyof Meta]
  return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined
}
