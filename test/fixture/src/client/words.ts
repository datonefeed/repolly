import { inMarks } from '../close-calls'
export function searchKey(text: string) {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}
// Only calls another one, and somebody has written it twice. That other one is there twice as well.
export function framed(text: string): string {
  return inMarks(text)
}
