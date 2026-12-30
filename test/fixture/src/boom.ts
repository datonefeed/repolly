// Blows up while loading, because DATABASE_URL is missing. The function below can be asked all the same.
const db = new URL(process.env.DATABASE_URL!)

export const host = () => db.hostname
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

// So does what is in a namespace, and in a block of its own.
const registry: { register(name: string): string } | null = null
export namespace Keys {
  export const open = registry!.register('open')
}
{
  registry!.register('close')
}
export const afterAll = (n: number, word: string) => `${word} ×${n}`
