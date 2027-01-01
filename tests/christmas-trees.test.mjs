import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { setTimeout as sleep } from 'node:timers/promises'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'
import { readShader } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/placed-trees'
      export * from './packages/waterfall-core/src/sim/christmas'
      export { presetPatch, restorePatch, validateSettings } from './packages/waterfall-core/src/sim/config'
      export { controls, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { morph } from './packages/waterfall-core/src/sim/slides'
      export { treeSpot, treesOf } from './packages/waterfall-core/src/gpu/christmas/sites'
      export { landOf } from './packages/waterfall-core/src/gpu/deer-sites'
      export { ChristmasTrees } from './packages/waterfall-core/src/gpu/christmas/trees'
      export { carriesTrain } from './packages/waterfall-core/src/gpu/christmas/gifts'
      export { landscapes } from './packages/waterfall-core/src/gpu/cache'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { macros } from './packages/waterfall-core/src/sim/macros'
      export { laterDefaults } from './packages/waterfall-core/src/sim/later-settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const at = r.presets.findIndex(({ name }) => name === 'Hidden Sanctuary')
const tree = { x: 3.4, z: 3.2, height: r.treeHeight(4), turn: 45 }

/** The scenes that were written with trees, and how many stand in each. */
const withTrees = {
  'The Lights Stay On Tonight': 1, 'The Train Is on Time': 1, 'Candles for the Ice': 2, 'Nobody Lives Out Here': 5,
}

test('only the Christmas scenes start with a tree, and a link carries one only when it is there', () => {
  r.presets.forEach(({ name }, i) => { assert.equal(r.readTrees(r.preset(i).xmasTrees).filter(Boolean).length, withTrees[name] ?? 0, name) })
  for (const name of Object.keys(withTrees)) assert.ok(r.presets.some((one) => one.name === name), name)
  const bare = r.preset(at), dressed = { ...bare, xmasTrees: r.writeTrees([tree]) }
  assert.ok(!Object.keys(r.presetPatch(at, bare)).some((key) => key.startsWith('xmas')))
  assert.equal(r.restorePatch(at, r.presetPatch(at, dressed), () => Error('refused')).xmasTrees, dressed.xmasTrees)
})

test('the train of its scene runs, and the whole foot of its tree is in the picture', () => {
  const s = r.preset(r.presets.findIndex(({ name }) => name === 'The Train Is on Time')), { terrain } = r.landscapes.read(s)
  const [one] = r.treesOf(s, terrain), land = r.landOf(s, terrain)
  assert.ok(s.xmasTrain > 0 && r.carriesTrain(one, s.xmasGifts))
  const rig = new r.CameraRig()
  rig.frame(s); rig.advance(1 / 30, s, new Set()); rig.update(16 / 9, s.fov, 0, s, terrain)
  const eye = rig.camera.position.clone(), toward = Math.atan2(eye.z - one.z, eye.x - one.x)
  // The half of the ground around it that faces the camera, as far out as its boughs
  for (let a = toward - 1.5; a < toward + 1.55; a += .25) {
    const x = one.x + one.radius * Math.cos(a), z = one.z + one.radius * Math.sin(a), y = land.ground(x, z), on = eye.clone().set(x, y, z).project(rig.camera)
    assert.ok(Math.abs(on.x) < 1 && Math.abs(on.y) < 1, `out of the picture at ${a.toFixed(2)}`)
    for (let t = .05; t < .97; t += .02) assert.ok(land.ground(eye.x + (x - eye.x) * t, eye.z + (z - eye.z) * t) < eye.y + (y + .15 - eye.y) * t, `hidden at ${a.toFixed(2)}`)
  }
})

test('an edited copy of the train scene from before it was done over opens as it was sent', () => {
  const index = r.presets.findIndex(({ name }) => name === 'The Train Is on Time'), now = r.preset(index), refuse = () => Error('refused')
  const sent = {
    // Old copies used the birds' seed and distance for both voices.
    ...now, audioCricketSeed: now.audioNatureSeed, audioCricketDistance: now.audioNatureDistance,
    hallCut: 1, resortReplace: 0, bloom: 41, region: 'Mud flats', terrainSeed: 150, sky: 'Sunlight', elevation: 20, exposure: -.9,
    xmasTrees: '1qUpsYA', xmasKind: 'Norway spruce', xmasTheme: 'Jewels', xmasBulb: 1.9, xmasGlow: 1.7,
    frameRadius: 4.8, frameYaw: 27, framePitch: 12, frameX: 6.35, frameY: 2.4, frameZ: 6,
  }
  // Every copy says how its trees are dressed, and else only what was edited.
  const patch = { bloom: 41, ...Object.fromEntries(Object.entries(sent).filter(([key, value]) => key.startsWith('xmas') && value !== r.laterDefaults[key])) }
  const old = r.restorePatch(index, patch, refuse)
  assert.deepEqual(old, sent)
  const faders = (s) => r.macros(s).map(({ label }) => label)
  assert.equal(faders(old)[0], 'Change the timetable')
  assert.deepEqual(faders(old), faders(now))
  // The same goes for the garden that was moved closer before.
  const garden = r.presets.findIndex(({ name }) => name === 'Hemp Garden')
  assert.deepEqual(faders(r.restorePatch(garden, { bloom: 41 }, refuse)), faders(r.preset(garden)))
  const today = { ...now, bloom: 41 }
  assert.deepEqual(r.restorePatch(index, r.presetPatch(index, today), refuse), today)
})

test('trees come back from their text as they were put', () => {
  const full = Array.from({ length: r.treeLimit }, (_, i) => ({ x: -20 + 5 * i, z: 18 - 4 * i, height: r.treeHeight(1.2 + 1.2 * i), turn: 45 * i }))
  for (const trees of [[], [tree], [null, tree], [tree, null, tree], full]) {
    const text = r.writeTrees(trees), back = r.readTrees(text)
    assert.equal(back.length, r.treeLimit)
    back.forEach((one, i) => {
      const put = trees[i]
      if (!put) { assert.equal(one, null); return }
      for (const key of ['x', 'z', 'height', 'turn']) assert.ok(Math.abs(one[key] - put[key]) < 1e-9, `${key} of tree ${i}`)
    })
    assert.equal(r.writeTrees(back), text)
  }
  for (const height of r.treeHeights) assert.equal(r.treeHeight(height), height)
})

test('a text this app would not write is refused', () => {
  const good = r.writeTrees([tree])
  for (const bad of [null, 7, '1', '1A', good + 'A', good.slice(0, -1), '2' + good.slice(1), good + 'A'.repeat(6), '<b>'])
    assert.throws(() => r.readTrees(bad), undefined, String(bad))
  assert.throws(() => r.writeTrees(Array(r.treeLimit + 1).fill(tree)))
  assert.throws(() => r.validateSettings({ ...r.preset(at), xmasTrees: 'x' }))
})

test('every setting of the trees has a name, help and a safe default', () => {
  const keys = Object.keys(r.xmas.defaults)
  assert.ok(keys.length > 15)
  for (const key of keys) {
    const [label, least, most] = r.controls[key], own = r.xmas.defaults[key]
    assert.ok(label && own >= least && own <= most, key)
  }
})

test('trees stand on dry, firm ground, apart from each other, and stay where they were put when they can', () => {
  const s = { ...m.preset(at), xmasTrees: r.writeTrees([tree, tree, { ...tree, x: 0, z: 1 }]) }
  const { terrain } = m.landscapes.read(s), land = r.landOf(s, terrain), trees = r.treesOf(s, terrain)
  assert.ok(trees.length >= 2)
  for (const one of trees) {
    assert.ok(land.ground(one.x, one.z) >= .03, 'dry')
    assert.ok(Math.abs(one.ground(0, 0)) < 1e-9)
    for (const other of trees) if (other !== one) assert.ok(Math.hypot(one.x - other.x, one.z - other.z) > .25)
  }
  const [first] = trees, again = r.treeSpot(land, { ...tree, x: first.x, z: first.z }, [])
  assert.ok(Math.hypot(again.x - first.x, again.z - first.z) < .02)
})

test('no two parts of the tree use the same name in their shaders', () => {
  const dir = 'packages/waterfall-core/src/gpu/christmas', owner = new Map()
  for (const file of readdirSync(dir).filter((name) => name.endsWith('.wgsl')))
    for (const [, name] of readFileSync(`${dir}/${file}`, 'utf8').matchAll(/^(?:@\w+(?:\([^)]*\))?\s*)*(?:fn|struct|const|override|alias)\s+(\w+)/gm)) {
      assert.equal(owner.get(name), undefined, `${name} in ${file} and ${owner.get(name)}`)
      owner.set(name, file)
    }
  assert.ok(owner.size > 100)
})

globalThis.GPUBufferUsage ??= { UNIFORM: 64, COPY_DST: 8, VERTEX: 32, INDEX: 16 }
const device = { createBuffer: ({ size }) => ({ size, destroy() {} }), createBindGroup: () => ({}), queue: { writeBuffer() {} } }
const two = { ...m.preset(at), xmasTrees: r.writeTrees([tree, { ...tree, x: 0, z: 1, height: r.treeHeight(2) }]) }
const { terrain: floor } = m.landscapes.read(two)
/** What an LFO or a morph makes of a scene in one frame. */
const moved = (patch) => Object.assign(Object.create(two), patch)
/** Draw what the sun sees, as rows of numbers. */
const drawnBy = (trees) => { trees.all('sun', 2); return trees.drawn.sun.batches.map(({ pass, instances }) => `${pass} ${instances}`).join() }

test('a moving Freeze leaves the trees alone', () => {
  const trees = new r.ChristmasTrees(device, {})
  const frame = (s, time) => { trees.plant(s, floor, 'here'); trees.update(s, time) }
  frame(two, 0)
  const { revision } = trees
  assert.equal(trees.trees.length, 2)
  assert.ok(!trees.growing, 'the first picture is whole')
  for (let i = 1; i <= 100; i++) frame(moved({ freeze: i, fire: i % 2 }), i / 60)
  assert.equal(trees.revision, revision)
  assert.ok(!trees.growing)
})

test('while a setting of the trees moves they grow in small steps, and end as if grown at once', async () => {
  const trees = new r.ChristmasTrees(device, {}), whole = new r.ChristmasTrees(device, {})
  trees.plant(two, floor, 'here')
  trees.update(two, 0)
  const { revision } = trees, times = [], counts = []
  let s = two
  for (let i = 1; i <= 90; i++) {
    s = moved({ xmasSnow: i / 100, xmasBaubles: 40 + i, xmasFull: .5 + i / 400 })
    const start = performance.now()
    trees.plant(s, floor, 'here')
    trees.update(s, i / 60)
    times.push(performance.now() - start)
    counts.push(trees.trees.length)
    await sleep(12)
  }
  assert.ok(trees.revision > revision, 'they follow while it moves')
  assert.ok(trees.revision < revision + 90, 'but not in every frame')
  assert.ok(counts.every((count) => count === 2), 'no tree is ever missing')
  for (let i = 0; trees.growing; i++) {
    assert.ok(i < 1e5, 'they never finish')
    trees.update(s, 2)
    await sleep(1)
  }
  whole.plant(s, floor, 'here')
  whole.update(s, 2, true)
  assert.equal(drawnBy(trees), drawnBy(whole))
  times.sort((a, b) => a - b)
  console.log(`a frame while it moves: middle ${times[45].toFixed(2)} ms, 9 of 10 under ${times[81].toFixed(1)} ms, ${trees.revision - revision} new looks, longest ${times[89].toFixed(1)} ms`)
})

test('a tree that is dragged moves in the same frame', () => {
  const trees = new r.ChristmasTrees(device, {})
  trees.plant(two, floor, 'here')
  trees.update(two, 0)
  const from = trees.trees[0], s = { ...two, xmasTrees: r.writeTrees([{ ...tree, x: tree.x + .4 }, { ...tree, x: 0, z: 1, height: r.treeHeight(2) }]) }
  trees.plant(s, floor, 'here')
  trees.update(s, .02)
  const [spot] = r.treesOf(s, floor), to = trees.trees[0]
  assert.ok(Math.hypot(to.x - from.x, to.z - from.z) > .1)
  assert.deepEqual([to.x, to.y, to.z], [spot.x, spot.y, spot.z])
  const one = { ...two, xmasTrees: r.writeTrees([tree]) }
  trees.plant(one, floor, 'here')
  trees.update(one, .04)
  assert.equal(trees.trees.length, 1)
})

test('a tree that goes and comes back while others grow does no harm', async () => {
  const trees = new r.ChristmasTrees(device, {}), other = { ...tree, x: 0, z: 1, height: r.treeHeight(2) }
  const both = r.writeTrees([tree, other]), one = r.writeTrees([null, other])
  let time = 0
  const frame = async (patch) => { const s = moved(patch); time += .01; trees.plant(s, floor, 'here'); trees.update(s, time); await sleep(3) }
  await frame({})
  for (let i = 0; i < 12; i++) {
    const xmasFull = .3 + i / 20
    // Leave after a different number of steps each time.
    for (let k = 0; k < 4 + 5 * i; k++) await frame({ xmasFull })
    await frame({ xmasFull, xmasTrees: one })
    assert.equal(trees.trees.length, 1)
    await frame({ xmasFull, xmasTrees: both })
  }
  for (let i = 0; trees.growing || trees.trees.length < 2; i++) {
    assert.ok(i < 3000, 'the tree never comes back')
    await frame({})
  }
  const whole = new r.ChristmasTrees(device, {})
  whole.plant(two, floor, 'here')
  whole.update(two, 1, true)
  assert.equal(drawnBy(trees), drawnBy(whole))
})

test('the first picture after a cut shows the trees of the new scene, whatever was growing', (t) => {
  const trees = new r.ChristmasTrees(device, {}), next = { ...two, xmasKind: 'Blue spruce', xmasSnow: .9 }
  trees.plant(two, floor, 'here')
  trees.update(two, 0)
  const s = moved({ xmasFull: .3 })
  trees.plant(s, floor, 'here')
  // Both firs can finish in one fast frame. Spend the two-millisecond
  // budget after the first fir so the cut interrupts real work.
  let tick = 0
  const clock = t.mock.method(performance, 'now', () => tick++)
  try {
    trees.update(s, .02)
  } finally {
    clock.mock.restore()
  }
  assert.ok(trees.growing)
  assert.ok(trees.job.done.size && trees.job.steps.length)
  trees.plant(next, floor, 'there')
  trees.update(next, 0, true)
  assert.ok(!trees.growing)
  const whole = new r.ChristmasTrees(device, {})
  whole.plant(next, floor, 'there')
  whole.update(next, 0, true)
  assert.equal(drawnBy(trees), drawnBy(whole))
})

test('a new look costs little when only one part of the tree is new', () => {
  const trees = new r.ChristmasTrees(device, {}), asked = []
  trees.plant(two, floor, 'here')
  trees.update(two, 0, true)
  drawnBy(trees)
  for (const { units } of trees.shown.values()) for (const [i, { part }] of units.entries()) {
    const { aim } = part
    part.aim = (...all) => { asked.push(i); aim.apply(part, all) }
  }
  const s = moved({ xmasTopperSize: two.xmasTopperSize * 1.1 })
  trees.plant(s, floor, 'here')
  trees.update(s, .1, true)
  drawnBy(trees)
  assert.deepEqual(asked, [])
})

test('when what has grown is shown, its rows are there already', async () => {
  const trees = new r.ChristmasTrees(device, {}), s = moved({ xmasFull: .4, xmasSnow: .7, xmasBaubles: 60 })
  trees.plant(two, floor, 'here')
  trees.update(two, 0)
  for (const view of ['sun', 'around']) trees.all(view, 2)
  const { news } = trees
  trees.plant(s, floor, 'here')
  for (let i = 1; trees.news === news; i++) {
    assert.ok(i < 3000, 'they never finish')
    trees.update(s, i / 60)
    await sleep(3)
  }
  for (const { units } of trees.shown.values()) for (const { part } of units) part.aim = () => assert.fail('chosen again')
  for (const view of ['sun', 'around']) trees.all(view, 2)
})

test('the trees of a scene that waits for its turn are there before its first picture', async () => {
  const trees = new r.ChristmasTrees(device, {}), longest = []
  for (let i = 0; !trees.trees.length || trees.growing; i++) {
    assert.ok(i < 3000, 'they never finish')
    const start = performance.now()
    trees.ahead(two, floor, 'here')
    longest.push(performance.now() - start)
    await sleep(3)
  }
  assert.ok(longest.length > 3, 'in small steps')
  const { news } = trees
  trees.plant(two, floor, 'here')
  trees.update(two, 0, true)
  assert.equal(trees.news, news)
})

test('every wave comes back to where it began when its clock starts again', () => {
  const read = (file) => readShader('christmas/' + file)
  const waves = ['shape', 'baubles', 'lights'].flatMap((file) => [...read(file).matchAll(/(?<![\w.])(\d*\.?\d+)\*(?:t|beat)\b/g)].map(([, speed]) => speed))
  assert.ok(waves.length >= 12, `${waves.length} waves`)
  for (const speed of waves) assert.ok(Math.abs(1000 * speed - Math.round(1000 * speed)) < 1e-9, speed)
  assert.match(read('lights'), /beat\*round\([^;]*\)\/1000\./)
})

test('trees that stand while the scene is edited stand where they would after it is opened again', () => {
  const near = { ...two, xmasTrees: r.writeTrees([{ ...tree, x: 1.5, z: .8 }, { ...tree, x: -2, z: 1, height: r.treeHeight(2) }, tree]) }
  const trees = new r.ChristmasTrees(device, {}), spots = (all) => all.map(({ x, z }) => [x, z])
  trees.plant(near, floor, 'here')
  trees.update(near, 0)
  let moves = 0, before = spots(trees.trees).join()
  for (const edit of [{ flow: 3 }, { wind: 2 }, { fallFlare: 1 }, { fallSpread: 1 }, { fallStrength: 1 }, { lip: 6 }, { palms: 16 }, { mangroves: 6 }, { freeze: 60 }]) {
    const [key] = Object.keys(edit), [, least, most] = r.controls[key], s = { ...near, [key]: Math.min(most, Math.max(least, edit[key])) }
    trees.plant(s, floor, 'here')
    trees.update(s, 1, true)
    assert.deepEqual(spots(trees.trees), spots(r.treesOf(s, floor)), key)
    moves += +(spots(trees.trees).join() !== before)
    before = spots(trees.trees).join()
  }
  assert.ok(moves > 1, 'the edits move some tree')
})
