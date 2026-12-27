// The way TypeScript hands something out to require(). Found in n8n, where no function in such a file was ever asked.
import { cutTo } from './orders'

const queryTexts = (query: Record<string, unknown>): Record<string, string | undefined> => {
  const out: Record<string, string | undefined> = {}
  for (const [key, value] of Object.entries(query)) if (value !== undefined && value !== null) out[key] = String(value)
  return out
}
const listing = { list: (query: Record<string, unknown>) => queryTexts(query), title: (text: string) => cutTo(text, 20) }

export = listing
