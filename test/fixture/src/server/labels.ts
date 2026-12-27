// The package.json says what a name with # stands for, and it speaks of files that are only there once the code is built.
import type { Box } from '#box'
import { squeeze } from '#tools/squeeze'

export function labelOf(name: string) {
  return `[${squeeze(name)}]`
}
export const boxArea = (box: Box) => box.width * box.height
export async function labelLater(name: string) {
  return labelOf(name)
}
