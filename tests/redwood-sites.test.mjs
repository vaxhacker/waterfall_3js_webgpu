import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `export { dice, landHeight, redwoodSites, surveyed, taper, trunkAt } from './src/gpu/redwoods/sites'; export { fallenGiant } from './src/gpu/redwoods/floor'; export { rootsOf } from './src/gpu/redwoods/foot'`,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { dice, fallenGiant, landHeight, redwoodSites, rootsOf, surveyed, taper, trunkAt } =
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
        const { axis, ground, wood, broken, column, ...rest } = tree
        assert.ok([...axis, ...ground, ...Object.values(rest)].every(Number.isFinite), JSON.stringify(tree))
        assert.ok(tree.radius > 0 && tree.length > 0 && tree.height > 0)
        assert.ok(Object.values(trunkAt(tree, tree.length)).every(Number.isFinite))
      }
    }
    renderer.destroy()
  }
})

test('beside a city over the clouds trees rise from far below, and none hangs in the air', () => {
  const { s, renderer } = setup(m.preset(m.presets.findIndex(({ name }) => name === 'Cloud Customs')))
  for (const redwoodPlace of ['Framing the falls', 'Along the banks', 'Far in the fog']) {
    const wood = redwoodSites({ ...s, redwoods: 14, redwoodPlace }, renderer.terrain).filter((one) => one.wood !== 'leader')
    assert.ok(wood.length > 4, `${wood.length} ${redwoodPlace}`)
    assert.ok(wood.every(({ y, z }) => y < -20 && z < 2))
  }
  assert.equal(fallenGiant({ ...s, redwoods: 9, redwoodLog: 'In the pool' }, () => 0), undefined)
  renderer.destroy()
})

test('a sequoia stays a column where a coast redwood thins, in the shader as in the code', async () => {
  // The National Park Service gives 17.5 feet at 60 feet and 14 at 180 for the General Sherman, 83.8 m tall.
  const sherman = { height: 83.8, column: true }, coast = { height: 83.8 }
  const kept = (tree) => taper(tree, 54.9) / taper(tree, 18.3)
  assert.ok(Math.abs(kept(sherman) - 14 / 17.5) < .015, `${kept(sherman)}`)
  assert.ok(kept(coast) < .6)
  const wgsl = await readFile('src/gpu/redwoods/trunk.wgsl', 'utf8')
  const body = wgsl.match(/fn redTaper\([^{]*\{([\s\S]*?)\n\}/)[1].replaceAll('let ', 'const ')
  const shader = new Function('t', 'h', 'redSequoia', 'clamp', 'pow', 'max', body)
  const clamp = (v, low, high) => Math.max(low, Math.min(high, v))
  for (const [tree, kind] of [[sherman, 1], [coast, 0]]) for (let h = -2; h < 84; h += 1.7)
    assert.ok(Math.abs(shader({ rise: { w: tree.height }, wood: { x: 0 } }, h, () => kind, clamp, Math.pow, Math.max) - taper(tree, h)) < 1e-9)
})

test('younger trunks stand in a ring around an old stump, clear of it and of each other', () => {
  const { s, renderer } = setup(m.preset(0))
  for (const redwoodGirth of [1.5, 5, 9]) {
    const wood = redwoodSites({ ...s, redwoods: 12, redwoodGirth }, renderer.terrain), stumps = wood.filter((one) => one.wood === 'stump')
    const apart = (one, other) => Math.hypot(one.x - other.x, one.z - other.z), trees = wood.filter((one) => one.wood === 'tree')
    assert.ok(stumps.length >= 2)
    for (const stump of stumps) {
      assert.ok(stump.broken && stump.length < 4)
      const ring = trees.filter((tree) => apart(tree, stump) < 4.1)
      assert.ok(ring.length >= 3, `${ring.length} trunks around a stump`)
      for (const [i, tree] of ring.entries()) for (const other of [stump, ...ring.slice(0, i)])
        assert.ok(apart(tree, other) > tree.radius + other.radius, 'no trunk grows into another')
    }
  }
  renderer.destroy()
})

test('sequoias stand where the coast redwoods stood, with slimmer trees between them', () => {
  const { s, renderer } = setup(m.preset(0)), grown = (redwoodKind) =>
    redwoodSites({ ...s, redwoods: 24, redwoodKind }, renderer.terrain).filter(({ wood }) => wood === 'tree')
  const coast = grown('Coast redwood'), sierra = grown('Giant sequoia'), slim = (wood) => wood.filter(({ radius }) => radius < .8).length
  assert.deepEqual(sierra.map(({ x, z }) => [x, z]), coast.map(({ x, z }) => [x, z]))
  assert.ok(sierra.every(({ column }) => column) && !coast.some(({ column }) => column))
  assert.ok(slim(sierra) > slim(coast))
  renderer.destroy()
})

test('no root of a redwood bridges the air or falls down a cliff', () => {
  const { s, renderer } = setup(m.preset(m.presets.findIndex(({ name }) => name === 'Hidden Sanctuary')))
  const land = surveyed(landHeight(s, renderer.terrain))
  for (let redwoodSeed = 1; redwoodSeed < 5; redwoodSeed++) {
    const wood = redwoodSites({ ...s, redwoods: 16, redwoodFlare: 1, redwoodSeed }, renderer.terrain).filter(({ radius }) => radius > .35)
    const roots = wood.flatMap((tree, i) => rootsOf(tree, i, 1, land, () => false).map(({ rows }) =>
      Array.from({ length: 8 }, (_, k) => [0, 1, 2].map((axis) => rows[0][4 + 4 * k + axis] + [tree.x, tree.y, tree.z][axis]))))
    assert.ok(roots.length > 500)
    for (const points of roots) for (const [k, [x, y, z]] of points.entries()) {
      assert.ok(y - land(x, z) < .6, `${redwoodSeed}: ${y - land(x, z)} m above the ground`)
      const down = k ? points[k - 1][1] - y : 0
      assert.ok(down < 2.3, `${redwoodSeed}: ${down} m down in one stride`)
    }
  }
})
