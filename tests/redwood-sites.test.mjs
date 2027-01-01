import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `export { dice, landHeight, redwoodSites, redwoodStand, surveyed, taper, trunkAt } from './packages/waterfall-core/src/gpu/redwoods/sites'; export { herdOf } from './packages/waterfall-core/src/gpu/deer-sites'; export { standPalms } from './packages/waterfall-core/src/gpu/palm-sites'; export { deerGroups, writeDeer } from './packages/waterfall-core/src/sim/placed-deer'; export { rootedPatches } from './packages/waterfall-core/src/gpu/planting'; export { redwoodGround } from './packages/waterfall-core/src/sim/redwoods'; export { fallenGiant, floor } from './packages/waterfall-core/src/gpu/redwoods/floor'; export { groundAt, rootsOf, woodAt } from './packages/waterfall-core/src/gpu/redwoods/foot'`,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { deerGroups, dice, fallenGiant, floor, groundAt, herdOf, landHeight, redwoodGround, redwoodSites, redwoodStand, rootedPatches, rootsOf, standPalms, surveyed, taper, trunkAt, woodAt, writeDeer } =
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
  const wgsl = await readFile('packages/waterfall-core/src/gpu/redwoods/trunk.wgsl', 'utf8')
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

test('litter and sorrel lie on the ground, also on the top of a high cliff', () => {
  for (const name of ['Please Do Not Pull the Thread', 'Hidden Sanctuary']) {
    const { s, renderer } = setup({ ...m.preset(m.presets.findIndex((p) => p.name === name)), redwoods: 14 })
    const land = surveyed(landHeight(s, renderer.terrain)), part = floor.create(), plots = []
    part.grow({ s, wood: redwoodSites(s, renderer.terrain), giant: undefined, sequoia: false, land, soil: 0 })
    part.aim({ view: 'camera', eye: { x: 0, y: 9, z: 0 }, pixels: 1e6, level: 2, sees: () => true, patience: 1, unfinished() {} }, (pass, _mesh, row) => { if (pass === 'duff') plots.push([...row]) })
    // The middle of a plot in the shader, redEarthAt and redUnpack in floor.wgsl, against the mean of nine places.
    const off = plots.filter((row) => (row[28] >> 7) % 16 > 2).map(([x, z, cell, seed, ...corners]) => {
      const nine = [2, 3, 4].flatMap((i) => [2, 3, 4].map((j) => land(x + i * cell, z + j * cell))), ground = nine.reduce((sum, y) => sum + y) / 9
      return { ground, off: Math.abs(Math.floor(seed) + Math.floor(corners[24] / 2048) / 500 - 1 - ground) }
    })
    assert.ok(off.filter(({ ground }) => ground > 7.3).length > 60, `${name} has high ground`)
    assert.ok(off.every(({ off }) => off < .01), `${name}: ${Math.max(...off.map(({ off }) => off))} m off`)
  }
})

test('no trunk hangs over the streets of a city with a sluice', () => {
  const { s, renderer } = setup({ ...m.preset(m.presets.findIndex((p) => p.name === 'Rain Debt')), redwoods: 9 })
  const wood = redwoodSites(s, renderer.terrain).filter(({ wood }) => wood === 'tree')
  assert.ok(wood.length > 20)
  for (const { x, y, z, deep } of wood) if (Math.hypot(x, z) > 20) assert.ok(y < .2 && y - deep < 0 && z < s.basin - 8, `a tree at ${x}, ${z} stands at ${y}`)
})

test('every root of a redwood begins inside its trunk, also on a rock that leans against the foot', () => {
  let roots = 0
  for (const name of ['Golden Hour', 'Ice Cathedral']) for (const redwoodKind of ['Coast redwood', 'Giant sequoia']) {
    const { s, renderer } = setup({ ...m.preset(m.presets.findIndex((p) => p.name === name)), redwoods: 8, redwoodKind, redwoodGirth: 8.4, redwoodHollow: 0 })
    const land = surveyed(landHeight(s, renderer.terrain))
    for (const [i, tree] of redwoodSites(s, renderer.terrain).filter(({ radius, wood }) => radius > .35 && wood !== 'leader').entries())
      for (const { rows: [[, , , first, x, y, z]] } of rootsOf(tree, i, 1, land, () => false)) if (first) {
        const a = Math.atan2(z, x), up = y - groundAt(tree, a), open = Math.hypot(x, z) - woodAt(tree, a, 1, up)
        assert.ok(open < -.14 * tree.radius, `${name}, ${redwoodKind} ${i}: a root begins ${open} m outside the wood, ${up} m up`)
        assert.ok(y < .55 * tree.radius + .21, `${name}, ${redwoodKind} ${i}: a root begins ${y} m above the foot`)
        roots++
      }
  }
  assert.ok(roots > 400, `${roots}`)
})

test('no palm and no deer stands in a trunk, and both hear of every setting that moves one', () => {
  const inside = (wood, { x, z }) => wood.some((tree) => tree.wood !== 'leader' && Math.hypot(tree.x - x, tree.z - z) < tree.radius)
  const groups = Object.values(deerGroups)
  let palms = 0, deer = 0
  for (const index of [0, 45, 163, 301]) {
    const { s, renderer: { land: terrain } } = setup({ ...m.preset(index), space: 'Gorge', redwoods: 9 }), roots = new Float32Array(128), wood = redwoodSites(s, terrain)
    rootedPatches(s, terrain, roots)
    for (const palmPlace of ['Along the banks', 'In groves']) for (const palm of standPalms({ ...s, palms: 16, palmPlace }, terrain, roots)) if (palm) {
      palms++
      assert.ok(!inside(wood, palm), `scene ${index}, palms ${palmPlace}`)
    }
    for (const group of groups) for (const animal of herdOf({ ...s, deer: writeDeer(group) }, terrain)) {
      deer++
      assert.ok(!inside(wood, animal), `scene ${index}, deer`)
    }
  }
  assert.ok(palms > 60 && deer > 20, `${palms} palms and ${deer} deer`)

  const { s, renderer: { land: terrain } } = setup({ ...m.preset(0), redwoods: 9 })
  const feet = (s) => redwoodSites(s, terrain).filter(({ wood }) => wood !== 'leader').map(({ x, z, radius }) => [x, z, radius]).join()
  for (const patch of [{ redwoods: 5 }, { redwoodSeed: 3 }, { redwoodGirth: 6 }, { redwoodHeight: 60 }, { redwoodLean: 1 }, { redwoodHollow: 0 }, { redwoodLimbs: 0 }, { redwoodCrown: .4 },
    { redwoodFerns: 0 }, { redwoodKind: 'Giant sequoia' }, { redwoodPlace: 'Along the banks' }, { redwoodLog: 'None' }]) {
    const other = { ...s, ...patch }
    if (feet(other) !== feet(s)) assert.notEqual(redwoodGround(other), redwoodGround(s), Object.keys(patch)[0])
  }
  assert.equal(redwoodGround({ ...s, redwoods: 0 }), redwoodGround({ ...s, redwoods: 0, redwoodSeed: 5 }))
})

test('both groves of a mix are found once', () => {
  const { s: a, renderer: { land: terrain } } = setup({ ...m.preset(0), redwoods: 9 }), b = { ...a, redwoodSeed: 3 }, [first, second] = [redwoodStand(a, terrain), redwoodStand(b, terrain)]
  assert.notEqual(first, second)
  for (let frame = 0; frame < 3; frame++) {
    assert.equal(redwoodStand(a, terrain), first)
    assert.equal(redwoodStand(b, terrain), second)
  }
})

test('closing the burnt hollows changes nothing else about a tree', () => {
  for (const redwoodSeed of [0, 5, 11]) {
    const { s, renderer: { land: terrain } } = setup({ ...m.preset(0), redwoods: 12, redwoodSeed }), form = (redwoodHollow) => redwoodSites({ ...s, redwoodHollow }, terrain).map(({ x, z, radius, bend, seed }) => [x, z, radius, bend, seed])
    assert.deepEqual(form(0), form(.05))
  }
})

test('where trees and deer stand is worked out without a shader, so windows can ask', async () => {
  await build({ entryPoints: ['packages/waterfall-core/src/gpu/deer-sites.ts'], bundle: true, write: false, format: 'esm', logLevel: 'silent' })
})
