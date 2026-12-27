// Marks used to end up in places where none are allowed, and then everything in the file was gone.
const PRICES: Record<string, number> = { tea: 2, rice: 3, 'phở': 50 }
let menu: Promise<unknown> | undefined
export const openMenu = () => (menu ??= import('./text'))

export function dearer(names: string[], by: number): Record<string, number> {
  const all = { ...PRICES }
  for (const name of names) (all[name] as unknown) = (all[name] ?? 0) + by
  return all
}
export const withRise = (what: string[], rise: number) => {
  const prices = { ...PRICES }
  what.forEach((one) => {
    prices[one] = (prices[one] ?? 0) + rise
  })
  return prices
}
