export const givenTexts = (query: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(query)
      .filter(([, value]) => value != null)
      .map(([key, value]) => [key, String(value)]),
  ) as Record<string, string | undefined>

export const inWords = (n: number, unit: string) => (n === 0 ? `no ${unit}s` : n === 1 ? `one ${unit}` : `${n} ${unit}s`)
// Only passes the work on, and still somebody wrote it twice.
export const waitingTime = (n: number, unit: string) => inWords(n, unit)

// Found in Storybook. The types leave it nothing to complain about, so it never says a word.
type Listing = { parts: { name: string }[] }
export const checkListing = (listing: Listing) => {
  if (!listing || !listing.parts) {
    throw new Error('There are no parts in this listing')
  }
}
export const checkListingToo = (listing: Listing) => {
  if (!listing?.parts) throw new Error('There are no parts in this listing')
}

// Nobody makes up a value that passes this, and in the crowd of all the others that say no, nobody notices.
export const isIntact = (value: unknown): boolean => {
  const { sum, body } = (value ?? {}) as { sum?: number; body?: string }
  return typeof body === 'string' && sum === [...body].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 65521, 7919)
}
