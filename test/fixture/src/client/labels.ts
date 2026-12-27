import type { Box } from '../tools/box.js'
import { squeeze } from '../tools/squeeze.js'

export const tagOf = (text: string) => '[' + squeeze(text) + ']'
export function areaOfBox({ width, height }: Box) {
  return height * width
}
// Written for dates. Everything else goes through as it is.
export const isoOf = (v: unknown) => (v instanceof Date ? v.toISOString() : ((v as string | null) ?? null))
