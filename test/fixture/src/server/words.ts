import type { Box } from '#tools/box'
import { inWords } from '../client/listing'
import { inMarks } from '../close-calls'

// Only knows a few letters, and leaves the blanks alone.
export const searchKey = (text: string) =>
  [...text]
    .map((c) => ('àáèéìíòóùúÀÁÈÉÌÍÒÓÙÚ'.includes(c) ? c.normalize('NFD')[0] : c))
    .join('')
    .toLowerCase()
export const asIso = (value: unknown) => {
  if (value instanceof Date) return value.toISOString()
  return (value as string | undefined) ?? null
}
export const isFlat = (box: Box) => box.height === 0
export function waitingTime(count: number, unit: string) {
  return inWords(count, unit)
}

type Listing = { parts: { name: string }[] }
export const checkListing = (listing: Listing) => {
  if (!listing || !listing.parts) {
    throw new Error('There are no parts in this listing')
  }
}

// Nobody makes up a value that passes this, and in the crowd of all the others that say no, nobody notices.
export const isIntact = (value: unknown): boolean => {
  const { sum, body } = (value ?? {}) as { sum?: number; body?: string }
  return typeof body === 'string' && sum === [...body].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 65521, 7919)
}
// Only calls another one, and somebody has written it twice. That other one is there twice as well.
export function framed(text: string): string {
  return inMarks(text)
}
