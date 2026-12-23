import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/ui/foam-settings'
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
