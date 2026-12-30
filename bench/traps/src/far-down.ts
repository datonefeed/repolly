// The limit is four helpers away, and so is the word that it is about.
const free = { letters: 47, rows: 1700 }
const paid = { letters: 83, rows: 5300 }
const freeLimit = () => free.letters
const freePlan = () => ({ most: freeLimit() })
const freeMost = () => freePlan().most
const cutFree = (text: string) => text.slice(0, freeMost())
const paidLimit = () => paid.letters
const paidPlan = () => ({ most: paidLimit() })
const paidMost = () => paidPlan().most
const cutPaid = (text: string) => text.slice(0, paidMost())
export function u10_D_a(text: string) {
  return cutFree(text.trim())
}
export function u10_D_b(text: string) {
  return cutPaid(text.trim())
}

const freeRows = () => free.rows
const freePage = () => ({ size: freeRows() })
const freeSize = () => freePage().size
const firstFree = (rows: string[]) => rows.slice(0, freeSize())
const paidRows = () => paid.rows
const paidPage = () => ({ size: paidRows() })
const paidSize = () => paidPage().size
const firstPaid = (rows: string[]) => rows.slice(0, paidSize())
export function u11_D_a(rows: string[]) {
  return firstFree(rows).length
}
export function u11_D_b(rows: string[]) {
  return firstPaid(rows).length
}

const isSecret = (word: string) => /^sk-live-/.test(word)
const isHidden = (word: string) => isSecret(word)
const hide = (word: string) => (isHidden(word) ? '***' : word)
const hideAll = (text: string) => text.split(' ').map(hide).join(' ')
const isKey = (word: string) => /^pk-test-/.test(word)
const isShy = (word: string) => isKey(word)
const mask = (word: string) => (isShy(word) ? '***' : word)
const maskAll = (text: string) => text.split(' ').map(mask).join(' ')
export function u12_D_a(text: string) {
  return hideAll(text)
}
export function u12_D_b(text: string) {
  return maskAll(text)
}
