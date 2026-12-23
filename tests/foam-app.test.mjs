import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/ui/foam-settings'
      export * from './src/ui/foam-clock'
      export {foamRecipes} from './src/sim/whitewater'
      export {instruments} from './src/ui/instrument-catalog'
      export {controls,defaults} from './src/sim/settings'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022', loader: { '.bin': 'binary' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('every pool foam setting has one place on the page', () => {
  const shown = m.foamGroups.flatMap((group) => group.keys)
  assert.equal(new Set(shown).size, shown.length)
  assert.deepEqual([...shown].sort(), [...m.instruments.foam.keys].sort())
  for (const key of m.instruments.whitewater.keys) assert.ok(!shown.includes(key), key)
  for (const patch of Object.values(m.foamRecipes)) for (const key of Object.keys(patch)) assert.ok(shown.includes(key), key)
})

test('a grip pulled to a place gives back the value that stands there', () => {
  const [, short, long] = m.controls.foamLife, [, fine, coarse] = m.controls.foamCell
  for (const life of [short, 1, long]) assert.ok(Math.abs(m.lifeAt(m.raftLength(life)) - life) < 1e-9)
  for (const cell of [fine, 17, coarse]) assert.ok(Math.abs(m.cellAt(m.bubbleRadius(cell)) - cell) < 1e-9)
  assert.ok(m.slice.from + m.raftLength(long) < 548, 'the longest raft stops at the bank')
  assert.ok(m.raftHeight(m.controls.foam[2]) < m.slice.water, 'the highest raft stays in the picture')
})

test('the picture says why no foam forms', () => {
  const note = (patch) => m.foamNote({ ...m.defaults, hardFloor: false, freeze: 0, ...patch })
  assert.equal(note({}), '')
  assert.match(note({ foam: 0 }), /0%/)
  assert.match(note({ flow: 0 }), /stopped/)
  assert.match(note({ freeze: 100 }), /frozen/)
  assert.match(note({ foamFilm: 0 }), /Surface foam/)
  assert.match(note({ hardFloor: true }), /no pool/)
  assert.equal(m.foamIdle({ ...m.defaults, hardFloor: false, foam: 0 }, 'foam'), undefined)
})

/** Where a bubble stands in the picture. */
function place(clock, s, [column, row]) {
  const { anchor, base, phase } = clock.layout(), [across, up, lean] = m.cellSize(s), above = (row - base[1] - phase[1]) * up
  return [anchor[0] + (column - base[0] - phase[0]) * across + lean * above, anchor[1] + above]
}
/** The bubble nearest to a place. */
function nearest(clock, s, [x, y]) {
  const { anchor, base, phase } = clock.layout(), [across, up, lean] = m.cellSize(s), above = y - anchor[1]
  return [Math.round((x - anchor[0] - lean * above) / across + phase[0]) + base[0], Math.round(above / up + phase[1]) + base[1]]
}

test('bubbles grow where they are, however long the raft has drifted', () => {
  const s = { ...m.defaults, flow: 6, foamDrift: 3, foamCell: 17 }, clock = new m.FoamClock()
  for (let i = 0; i < 8 * 3600 * 20; i++) clock.advance(.05, s)
  for (const patch of [{ foamCell: 17.5 }, { foamStretch: 1.25 }]) for (const at of [[60, 20], [250, -10], [480, 5]]) {
    const cell = nearest(clock, s, at), was = place(clock, s, cell), now = place(clock, { ...s, ...patch }, cell)
    assert.ok(Math.hypot(now[0] - was[0], now[1] - was[1]) < m.bubbleRadius(17), `${JSON.stringify(patch)} at ${at}`)
  }
  for (const value of Object.values(clock.layout().phases)) assert.ok(value >= 0 && value < 2600, `${value}`)
})

test('the bubble under the hand stays there from the smallest to the largest', () => {
  const s = { ...m.defaults, flow: 6, foamCell: 17 }, clock = new m.FoamClock(), hand = [330, 12]
  for (let i = 0; i < 4000; i++) clock.advance(.05, s)
  const cell = nearest(clock, s, hand), before = place(clock, s, cell)
  clock.hold(...hand, s)
  const held = place(clock, s, cell)
  assert.ok(Math.hypot(held[0] - before[0], held[1] - before[1]) < 1e-6, 'taking hold moves nothing')
  for (const foamCell of [1.5, 40, 95]) {
    const [x, y] = place(clock, { ...s, foamCell }, cell)
    assert.ok(Math.hypot(x - hand[0], y - hand[1]) <= 2 * m.bubbleRadius(foamCell), `${foamCell} mm`)
  }
  const big = { ...s, foamCell: 95 }, grown = place(clock, big, cell)
  clock.advance(.5, big)
  assert.ok(Math.abs(place(clock, big, cell)[0] - grown[0] - .5 * 26 * s.foamDrift) < 1e-6, 'it drifts on while held')
  const last = place(clock, big, cell)
  clock.letGo(big)
  assert.ok(Math.hypot(place(clock, big, cell)[0] - last[0], place(clock, big, cell)[1] - last[1]) < 1e-6, 'letting go moves nothing')
})

test('settings rest with the film off only when the pool ignores them', () => {
  const idle = (key) => !!m.foamIdle({ ...m.defaults, hardFloor: false, foam: 50, foamFilm: 0 }, key)
  for (const key of ['foamBreak', 'foamRenew', 'foamChop', 'foamScatter']) assert.ok(idle(key), key)
  for (const key of ['foamFilm', 'foamFeed', 'foamBurst', 'foamLife', 'foamDrift', 'shoreFoam']) assert.ok(!idle(key), key)
})
