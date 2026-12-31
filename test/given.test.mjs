// What a class has decided by itself, and what it only begins with.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import ts from 'typescript'
import { given } from '../lib/given.mjs'

const look = (text) => {
  const src = ts.createSourceFile('x.ts', text, ts.ScriptTarget.Latest, true)
  return given(src.statements.find(ts.isClassDeclaration), src, (n) => n.text)
}
const constants = (text) => [...look(text).constants.keys()].join(' ')

test('plain values that nobody writes to are constants', () => {
  assert.equal(
    constants(`class Cart {
      private readonly limit = 5
      private sizes = { small: 1, large: 20 }
      private count = 0
      size(k) { return this.sizes[k] * this.limit }
      add() { this.count++ }
    }`),
    'limit sizes',
  )
})
test('something is put into them behind another name', () => {
  assert.equal(
    constants(`class Packages {
      private byKind = new Map([['dev', new Map()], ['prod', new Map()]])
      private lists = [[1], [2]]
      private rows = { a: [1] }
      private words = ['a', 'b']
      private tags = new Set(['a'])
      add(kind, name) { const kinds = this.byKind; const names = kinds.get(kind); names.set(name, 'latest') }
      fill(x) { for (const list of this.lists) list.push(x) }
      each(x) { Object.values(this.rows).forEach((row) => row.push(x)) }
      has(x) { const words = this.words; return words.includes(x) }
      more(x) { const all = new Set(this.tags); all.add(x); return all.size }
    }`),
    'words tags',
  )
  assert.equal(
    constants(
      'class A { private base = { a: 1 }; set(more) { const own = this.base; Object.assign(own, more) } }',
    ),
    '',
  )
})
