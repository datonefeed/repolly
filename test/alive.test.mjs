// A child that dies takes the answers of a function with it, and nobody hears about it. So everybody here has a copy, and
// has to be found.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CODE = `
// Three seconds for sixty thousand letters, because the pattern begins again at every one of them. Nobody would ask about
// such a long text if it were not for cut().
export const lastPart = (name: string) => name.replace(/.+!(?!$)/, '').toUpperCase()
export function behindTheMark(file: string): string {
  const out = file.replace(/.+!(?!$)/, '')
  return out.toUpperCase()
}
export const cut = (text: string) => (text.length > 62_000 ? text.slice(0, 62_000) : text).toUpperCase()

// $map is what we call it as well when we want to hand in a map.
type Tagged = { $map?: unknown; $rep?: unknown; note?: string }
export const unpack = (x: Tagged) => (typeof x.$map === 'string' ? [x.$map, x.note] : x.$rep === 'none' ? [] : null)
export function open(box: Tagged) {
  if (typeof box.$map === 'string') return [box.$map, box.note]
  if (box.$rep === 'none') return []
  return null
}

// A quarter of a million letters every time.
export const rows = (name: string) =>
  Array.from({ length: 1800 }, (_, i) => ({ id: name + '-' + i, title: 'Row number ' + i, note: 'nothing to see here, please move on '.repeat(3) }))
export function listOf(prefix: string) {
  const out = []
  for (let i = 0; i < 1800; i++)
    out.push({ id: prefix + '-' + i, title: 'Row number ' + i, note: 'nothing to see here, please move on '.repeat(3) })
  return out
}
`

test('nobody goes missing because a child has died', async () => {
  const root = mkdtempSync(join(tmpdir(), 'repolly-alive-'))
  process.env.REPOLLY_CACHE = join(root, 'cache')
  const { build } = await import('../lib/index.mjs')
  try {
    writeFileSync(join(root, 'package.json'), '{ "name": "alive", "type": "module" }')
    writeFileSync(join(root, 'heavy.ts'), CODE)
    const ix = await build(root)
    const at = new Map(ix.fns.map((f) => [f.name, f.i]))
    const flock = (name) =>
      (ix.flocks.find((g) => g.fns.includes(at.get(name)))?.fns ?? []).map((i) => ix.fns[i].name).sort()
    assert.deepEqual(flock('lastPart'), ['behindTheMark', 'lastPart'])
    assert.deepEqual(flock('unpack'), ['open', 'unpack'])
    assert.deepEqual(flock('rows'), ['listOf', 'rows'])
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
