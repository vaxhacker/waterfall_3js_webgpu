import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `export { dice, redwoodSites, trunkAt } from './src/gpu/redwoods/sites'`,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { dice, redwoodSites, trunkAt } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('the dice of the redwoods roll from 0 to 1, evenly and the same each time', () => {
  for (const seed of [0, 1, 5381, 9176]) {
    const roll = dice(seed), again = dice(seed), rolls = Array.from({ length: 10_000 }, roll)
    assert.ok(rolls.every((value) => value >= 0 && value < 1), `seed ${seed}`)
    const mean = rolls.reduce((sum, value) => sum + value, 0) / rolls.length
    assert.ok(Math.abs(mean - .5) < .02, `seed ${seed} has a mean of ${mean}`)
    assert.ok(rolls.every((value) => value === again()))
  }
})

test('every number of every redwood is finite, whatever the grove', () => {
  const places = ['Framing the falls', 'Along the banks', 'Far in the fog'], logs = ['None', 'In the pool', 'Bridge']
  for (const base of [0, 45]) {
    const { s, renderer } = setup(m.preset(base))
    for (let seed = 0; seed < 16; seed++) for (const redwoods of [1, 9, 24]) {
      const grove = { ...s, redwoods, redwoodSeed: seed, redwoodPlace: places[seed % 3], redwoodLog: logs[(seed >> 1) % 3],
        redwoodKind: seed % 2 ? 'Giant sequoia' : 'Coast redwood', redwoodGirth: 1.5 + seed / 2, redwoodLean: (seed % 5) / 4 }
      for (const tree of redwoodSites(grove, renderer.terrain)) {
        const { axis, ground, wood, broken, ...rest } = tree
        assert.ok([...axis, ...ground, ...Object.values(rest)].every(Number.isFinite), JSON.stringify(tree))
        assert.ok(tree.radius > 0 && tree.length > 0 && tree.height > 0)
        assert.ok(Object.values(trunkAt(tree, tree.length)).every(Number.isFinite))
      }
    }
    renderer.destroy()
  }
})
