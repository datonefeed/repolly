// How questions and answers are shown to people.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byWord, call, drifted, mirrored, leftOut, onlyRounding, plainest, told } from '../lib/print.mjs'

const v = (x) => ({ v: JSON.stringify(x) })

test('writes a call the way a person would type it', () => {
  assert.equal(call('f', [{ $nan: 1 }, { $date: 0 }, 'a']), 'f(NaN, new Date("1970-01-01"), "a")')
  assert.equal(call('f', [{ $err: { message: 'no', name: 'TypeError' } }]), 'f(new TypeError("no"))')
  assert.equal(call('f', [{ $date: 9e15 }]), 'f(new Date(NaN))')
  assert.equal(call('f', [{ a: 1, 'b-c': [true, null] }]), 'f({ a: 1, "b-c": [true, null] })')
})
test('two answers that differ never look alike, however long they are', () => {
  assert.deepEqual(told([v(1), v(2)]), ['1', '2'])
  const long = (end) => v({ first: 'x'.repeat(60), second: 'y'.repeat(60), last: end })
  const [a, b] = told([long('red'), long('blue')])
  assert.match(a, /red/)
  assert.match(b, /blue/)
  assert.ok(a.length < 80)
  const [c, d] = told([v({ slug: 'one', a: 'a'.repeat(70) }), v({ slug: 'one', a: 'a'.repeat(70), more: 1 })])
  assert.notEqual(c, d)
  assert.match(d, /more/)
})
test('versions that say the same are shown once', () => {
  assert.deepEqual(byWord([[1, 2], [3], [4]], [v(true), v(false), v(true)]), [
    ['true', [1, 2, 4]],
    ['false', [3]],
  ])
})
test('the plainest example wins', () => {
  const odd = [['\u001b[31m'], [v(1), v(2)]]
  const plain = [['hello'], [v(1), v(2)]]
  assert.equal(plainest([odd, plain]), plain)
})
test('puts likely mistakes first, and what is rarely one last', () => {
  const show = [[['hello'], [v(1), v(2)]]]
  const about = (name, more) => ({
    versions: [[name + 1], [name + 2]],
    names: [name, name],
    over: { other: 3 },
    luck: 90,
    said: 90,
    like: 90,
    size: 40,
    show,
    ...more,
  })
  const all = [
    about('copyOfDay', { size: 100, over: { hollow: 2 } }), // copied, and somebody thought of the empty text once
    about('parseDay'),
    about('testDay', { test: true }),
    about('day'), // a name that says little
    about('oddDay', { show: [[['\u001b[31m'], [v(1), v(2)]]] }),
    about('emptyDay', { over: { hollow: 2 } }),
    about('nullDay', { size: 100, over: { nothing: 9, blank: 1 } }),
    about('otherDay', { names: ['otherDay', 'nextDay'] }),
    about('ownDay', { said: 3 }),
  ]
  const now = drifted(all.toReversed())
  const names = now.map((q) => q.names[0])
  assert.deepEqual(names.slice(0, 2), ['copyOfDay', 'parseDay'])
  assert.deepEqual(names.slice(2, 5).sort(), ['day', 'oddDay', 'testDay'])
  assert.deepEqual(Object.fromEntries(now.slice(5).map((q) => [q.names[0], q.aside])), {
    emptyDay: 'edge',
    nullDay: 'edge',
    otherDay: 'name',
    ownDay: 'own',
  })
})

test('knows files that do the same job for two different things', () => {
  for (const [a, b] of [
    ['packages/json/src/parser/lexer.ts', 'packages/css/src/parser/lexer.ts'],
    ['packages/groq/src/groq-prepare-tools.ts', 'packages/xai/src/xai-prepare-tools.ts'],
    ['packages/harness-codex/src/codex-auth.ts', 'packages/harness-fx/src/fx-auth.ts'],
    ['packages/google/src/google-video-model.ts', 'packages/google-vertex/src/google-vertex-video-model.ts'],
  ])
    assert.ok(mirrored(a, b), `${a} and ${b}`)
  for (const [a, b] of [
    ['src/topics/list.ts', 'src/topics/toolbar.ts'],
    ['src/client/orders.ts', 'src/server/totals.ts'],
    ['src/a.ts', 'src/a.ts'],
    ['src/a.ts', 'src/lib/a.ts'],
  ])
    assert.ok(!mirrored(a, b), `${a} and ${b}`)
})

test('an example about a letter says more than one about a blank', () => {
  const blank = [[' '], [v(' '), v('')]]
  const letter = [['Müller Straße'], [v('müller straße'), v('muller straße')]]
  assert.equal(plainest([blank, letter]), letter)
})
test('says why the others were not asked, the biggest group first', () => {
  const left = { async: 391, outside: 1287, nothing: 0, react: 90, other: 27 }
  assert.equal(
    leftOut({ named: 2000, ran: 205, left }),
    '1,795 more were not asked: 1,287 reach outside, 391 async, 90 React, 27 other.',
  )
  assert.equal(leftOut({ named: 5, ran: 5, left: { async: 0 } }), '')
  assert.equal(leftOut({ named: 5, ran: 3 }), '', 'from an older version')
})

test('knows two numbers that were only rounded on two sides of an edge', () => {
  const both = (a, b) => onlyRounding([[1], [{ v: a }, { v: b }]])
  assert.ok(both('9999.00005', '9999.00005001'))
  assert.ok(both('{"x":-251189,"y":9}', '{"x":-251189,"y":9.00000000003}'))
  assert.ok(both('23201340163524428', '23201340163524424'))
  assert.ok(both('"-2251799813685247.2"', '"-2251799813685247.3"'), 'no number is in between')
  for (const [a, b] of [
    ['1798288387606', '1798288387607'],
    ['0.25', '0.2500001'],
    ['"9999.00005"', '"9999.00005001"'],
    ['"1.234567890123456"', '"1.234567890123556"'],
    ['[1.5]', '[1.5,2]'],
    ['{"x":1.5}', '{"y":1.5}'],
    ['null', '0.5'],
    ['1.5', '1.5'],
  ])
    assert.ok(!both(a, b), `${a} and ${b}`)
  const apart = [
    {
      versions: [[0], [1]],
      names: ['a', 'a'],
      over: {},
      show: [[[1], [{ v: '9999.00005' }, { v: '9999.00005001' }]]],
    },
  ]
  assert.deepEqual(drifted(apart), [])
})
