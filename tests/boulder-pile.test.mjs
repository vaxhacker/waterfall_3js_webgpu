import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { contents: `export { BoulderPile } from './src/sim/boulder-pile'`, resolveDir: process.cwd() },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { BoulderPile } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const X = [-.62, 1.08, -1.88, 1.9, .4, -1.46, -.46, 1.6]
const boulders = Object.fromEntries([...'ABCDEFGHN'].map((name) => [name, { name }]))
const make = (names) => {
  const pile = new BoulderPile(8, (a, b) => Math.abs(X[a] - X[b]))
  pile.at = [...names].map((n) => boulders[n] ?? null)
  return pile
}
const show = (pile) => pile.at.map((b) => b?.name ?? '.').join('')

test('two boulders trade, and only while the hand is there', () => {
  let p = make('AB......')
  p.lift(boulders.A)
  p.over(1)
  assert.equal(show(p), 'BA......')
  p.over(0)
  assert.equal(show(p), 'AB......', 'going back undoes it')
  p = make('ABC.....')
  p.lift(boulders.A)
  p.over(1)
  p.over(2)
  assert.equal(show(p), 'CBA.....', 'one that was only passed is back in its place')
  p.cancel()
  assert.equal(show(p), 'ABC.....')
  p.lift(boulders.A)
  p.over(4)
  p.drop()
  assert.equal(show(p), '.BC.A...', 'to a free place nothing else moves')
})

test('a boulder from the shelf makes room', () => {
  let p = make('AB......')
  p.lift(boulders.N)
  p.over(1)
  assert.equal(show(p), 'AN.....B', 'the nearest free place takes the other')
  p.over(3)
  assert.equal(show(p), 'AB.N....')
  p.away()
  assert.equal(show(p), 'AB......')
  p = make('ABCDEFGH')
  p.lift(boulders.N)
  p.over(3)
  assert.equal(show(p), 'ABCNEFGH', 'a full pile gives one up')
  p.over(4)
  assert.equal(show(p), 'ABCDNFGH')
  p.away()
  assert.equal(show(p), 'ABCDEFGH')
})

test('back from the ledge a boulder still has its own place to trade', () => {
  const p = make('ABCDEFGH')
  p.lift(boulders.C)
  p.away()
  assert.equal(show(p), 'AB.DEFGH')
  p.over(5)
  assert.equal(show(p), 'ABFDECGH')
})

test('taps fill the big places first, and stop when all are taken', () => {
  const p = make('........'), order = []
  for (let place = p.next(); place !== null; place = p.next()) {
    order.push(place)
    p.at[place] = boulders.A
  }
  assert.deepEqual(order, [0, 6, 1, 4, 5, 2, 7, 3])
})

test('whatever the hand does on the way, only the last place counts', () => {
  let seed = 11
  const dice = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let n = 0; n < 20000; n++) {
    const q = make([...'ABCDEFGH'].map((c) => dice() < .6 ? c : '.').join('')), was = [...q.at], had = q.list
    const fresh = dice() < .4 || !had.length, who = fresh ? boulders.N : had[dice() * had.length | 0]
    q.lift(who)
    for (let k = dice() * 9 | 0; k--;) dice() < .2 ? q.away() : q.over(dice() * 8 | 0)
    const end = dice() * 8 | 0
    q.over(end)
    const now = [...q.at]
    q.cancel()
    assert.deepEqual(q.at, was)
    q.lift(who)
    q.over(end)
    assert.deepEqual(q.at, now)
    q.drop()
    assert.equal(now[end], who)
    assert.equal(new Set(q.list).size, q.list.length)
    assert.ok(now.filter((v, i) => v !== was[i]).length <= 2, 'never more than two have moved')
    assert.equal(q.list.length, had.length + (fresh && had.length < 8 ? 1 : 0))
  }
})
