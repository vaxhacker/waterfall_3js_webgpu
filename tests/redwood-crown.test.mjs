import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `export { crown, crownWood, redwoodTop } from './src/gpu/redwoods/crown'
      export { redwoodSites, trunkAt } from './src/gpu/redwoods/sites'`,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { crown, crownWood, redwoodTop, redwoodSites, trunkAt } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const land = () => 0
function grown(patch) {
  const { s, renderer } = setup(m.preset(0))
  const settings = { ...s, redwoods: 24, ...patch }, wood = redwoodSites(settings, renderer.terrain)
  renderer.destroy()
  const part = crown.create()
  part.grow({ s: settings, wood, sequoia: settings.redwoodKind === 'Giant sequoia', land })
  /** All that one look draws, with an eye that sees every side at once. */
  const look = (sight) => {
    const draws = []
    part.aim({ view: 'camera', eye: { x: 0, y: 2, z: 6 }, pixels: 750, level: 2, sees: () => true, ...sight }, (pass, mesh, row) => draws.push({ pass, mesh, row }))
    return draws
  }
  return { settings, wood, look }
}

test('a storey holds as many limbs in the shader as in the code', () => {
  const [, count] = /const RED_LIMBS=(\d+)u;/.exec(readFileSync('src/gpu/redwoods/crown.wgsl', 'utf8'))
  const { look } = grown({})
  for (const { pass, mesh, row } of look({})) if (pass === 'limb') assert.equal(mesh.quads, +count * row[4] * row[5])
})

test('second tops leave room for logs and stumps, and start on the wood they grow from', () => {
  for (let redwoodSeed = 0; redwoodSeed < 16; redwoodSeed++) for (const redwoodKind of ['Coast redwood', 'Giant sequoia']) {
    const { settings, wood } = grown({ redwoodSeed, redwoodKind }), standing = wood.filter((one) => one.wood === 'tree')
    const tops = crownWood(settings, standing, land)
    assert.ok(tops.length <= 34)
    for (const top of tops) {
      const near = Math.min(...standing.map((tree) => {
        const at = trunkAt(tree, Math.min(tree.length, Math.max(0, top.y - tree.y)))
        return Math.hypot(at.x - top.x, at.z - top.z) - at.radius
      }))
      assert.ok(near < 4.5, `a second top stands ${near.toFixed(1)} m from its trunk`)
      assert.ok(top.y > 5 && top.radius > 0 && top.height > 1)
    }
  }
})

test('only some tops are broken, and never far down', () => {
  for (let i = 0; i <= 100; i++) {
    const { share, broken } = redwoodTop(i / 100, false)
    assert.ok(share > .7 && share < 1)
    assert.equal(broken, i < 28)
    assert.equal(redwoodTop(i / 100, true).broken, false)
  }
})

test('every row of a crown is finite, fits its pass and stays under 4000 instances', () => {
  for (const redwoodKind of ['Coast redwood', 'Giant sequoia']) for (const redwoodCrown of [0, 1, 1.5]) {
    const { look } = grown({ redwoodKind, redwoodCrown })
    for (const sight of [{}, { eye: { x: 0, y: 45, z: 9 }, level: 3 }, { view: 'mirror', level: 1 }, { view: 'sun', pixels: 200 }, { view: 'around', pixels: 200, level: 1 }, { level: 0 }]) {
      const draws = look(sight)
      assert.ok(draws.length > 0 && draws.length < 4000, `${draws.length} instances`)
      for (const { pass, mesh, row } of draws) {
        assert.equal(row.length, 4 * crown.passes[pass].rows)
        assert.ok(row.every(Number.isFinite), `${pass} ${row}`)
        // Indices have 16 bits.
        const corners = 'quads' in mesh ? 4 * mesh.quads : (mesh.grid[0] + 1) * (mesh.grid[1] + 1)
        assert.ok(Number.isInteger(corners) && corners > 0 && corners <= 65536, `${pass} has ${corners} corners`)
      }
      if (!redwoodCrown) assert.ok(draws.every(({ pass, row }) => pass !== 'spray' || row[10] === 1), 'no living leaves at a density of 0')
    }
  }
})

test('from far away a limb shows fewer branches, and each of them is larger', () => {
  const { look } = grown({})
  const leaves = (z) => look({ eye: { x: 0, y: 40, z } }).filter(({ pass, row }) => pass === 'spray' && row[10] === 0)
  const mean = (list, i) => list.reduce((sum, { row }) => sum + row[i], 0) / list.length
  const near = leaves(70), far = leaves(220)
  assert.equal(near.length, far.length, 'no storey loses its leaves')
  assert.ok(mean(far, 6) < mean(near, 6))
  assert.ok(mean(far, 11) > mean(near, 11))
  for (const { row, mesh } of far) assert.ok(mesh.quads >= 16 * row[5] * row[6])
})
