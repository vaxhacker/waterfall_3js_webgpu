import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceForAudit, m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { poppies, poppyChoices, poppyKinds, poppyLife, stemStage } from './packages/waterfall-core/src/sim/poppies'
      export { PoppyBed, poppyRoots, poppyStems } from './packages/waterfall-core/src/gpu/poppy-bed'
      export { buildPoppies } from './packages/waterfall-core/src/gpu/poppy-mesh'
      export { assignable } from './packages/waterfall-core/src/sim/destinations'
      export { lockGroups, shuffleDefaults } from './packages/waterfall-core/src/sim/random'
      export { randomScene } from './packages/waterfall-core/src/sim/config'
      export { poppyBank } from './packages/waterfall-core/src/ui/poppies'
      export { searchSettings } from './packages/waterfall-core/src/ui/catalog'
      export { slideFront } from './packages/waterfall-core/src/sim/rock-slide'
      export { rockOut } from './packages/waterfall-core/src/sim/rock-profile'
      export { settingLocations } from './packages/waterfall-core/src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { poppies, poppyChoices, poppyKinds, poppyLife, stemStage, PoppyBed, poppyRoots, poppyStems, buildPoppies,
  assignable, lockGroups, shuffleDefaults, randomScene, poppyBank, searchSettings, settingLocations, slideFront, rockOut } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const off = { ...poppies.defaults, ...poppyChoices }
const keys = Object.keys(off)

// Scenes planted on purpose. Any other scene must not get poppies by accident.
const planted = new Set([
  'Flowers for the Blue One', 'Nobody Planted the Poppies',
  'Nobody Told the Poppies', 'The Ceiling Needs Watering', 'Someone Is Keeping Count',
  'The Red Comes Back',
])

test('every scene starts without poppies, except those planted on purpose', () => {
  for (const name of planted) assert.ok(m.presets.some((scene) => scene.name === name), name)
  for (let i = 0; i < m.presets.length; i++) {
    const s = m.preset(i)
    if (planted.has(m.presets[i].name)) {
      assert.ok(s.poppies > 0, m.presets[i].name)
      continue
    }
    for (const key of keys) assert.equal(s[key], off[key], m.presets[i].name + ' ' + key)
  }
})

test('saved scenes keep their bytes, and older ones open without poppies', () => {
  for (const index of [0, 45, 130]) {
    const s = m.preset(index), rig = new m.CameraRig()
    rig.frame(s)
    const save = (settings) => m.sceneJSON(settings, rig, new m.Simulation(), index)
    const text = save(s)
    for (const key of keys) assert.ok(!text.includes(`"${key}"`), key)
    assert.deepEqual(m.validateSettings(JSON.parse(text).settings), s)
    const grown = { ...s, poppies: 64, poppyKind: 'Corn poppy', poppyStage: 88, poppyCuts: 3 }
    assert.deepEqual(m.validateSettings(JSON.parse(save(grown)).settings), grown)
    assert.deepEqual(m.presetPatch(index, grown),
      { ...m.presetPatch(index, s), poppies: 64, poppyKind: 'Corn poppy', poppyStage: 88, poppyCuts: 3 })
  }
  assert.throws(() => m.validateSettings({ ...m.preset(0), poppyKind: 'Rose' }))
})

test('the folder holds every poppy setting once, and search finds them', () => {
  const shown = [...poppyBank.fields, ...poppyBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual([...shown].sort(), [...keys].sort())
  const placed = Object.entries(settingLocations).filter(([path]) => path.startsWith('World › Poppies')).flatMap(([, list]) => list.split(' '))
  assert.deepEqual(placed.sort(), [...keys].sort())
  assert.equal(searchSettings('poppy')[0], 'poppies')
  assert.equal(searchSettings('opium')[0], 'poppies')
  assert.ok(searchSettings('seed pod').includes('poppyWax'))
})

test('Plants locks them, and random scenes leave them out', () => {
  assert.ok(keys.every((key) => lockGroups.Plants.includes(key)))
  for (const wild of [true, false]) {
    const { settings } = randomScene(m.preset(3), { ...shuffleDefaults, seed: 'waterfall', wild })
    for (const key of keys) assert.equal(settings[key], off[key], key)
  }
})

test('every dial can be automated', () => {
  assert.ok(Object.keys(poppies.controls).every(assignable))
})

test('nothing is stored or drawn at zero, and lowering Poppies frees it all', async () => {
  const { s, device, output, rig, sim, renderer } = setup()
  const frame = (patch) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return device.log.draws.filter(([vertex]) => vertex?.startsWith('poppy'))
  }
  assert.equal(frame({}).length, 0)
  assert.equal(renderer.poppies, undefined)
  const before = device.log.live
  assert.equal(frame({ poppies: 50 }).length, 0, 'nothing is drawn while its passes compile')
  await renderer.looks.pending
  const drawn = new Set(frame({ poppies: 50 }).map(([vertex]) => vertex))
  assert.deepEqual([...drawn].sort(), ['poppySun', 'poppyVS'])
  assert.ok(device.log.live > before)
  // An LFO that takes them through zero comes back, also by way of a macro.
  const bed = renderer.poppies, macroMap = [{ label: 'Bloom', targets: [{ key: 'poppies', low: 0, high: 50, home: 0, at: 0 }] }]
  for (const moved of [{ routes: { poppies: 1 } }, { routes: { macro1: 1 }, macroMap }]) {
    assert.equal(frame(moved).length, 0)
    assert.equal(renderer.poppies, bed)
  }
  assert.equal(frame({}).length, 0)
  assert.equal(renderer.poppies, undefined)
  assert.equal(device.log.live, before)
  renderer.destroy()
})

test('no poppy setting moves a stem, and raising Poppies only adds to them', () => {
  const { s, renderer } = setup(), { terrain } = renderer
  const roots = poppyRoots(s, terrain), at = ({ x, y, z }) => [x, y, z].join()
  const grown = (patch) => poppyStems({ ...s, poppies: 60, ...patch }, roots)
  assert.deepEqual(poppyRoots({ ...s, poppies: 80, poppyKind: 'Corn poppy', poppyStage: 90 }, terrain), roots)
  const all = new Set(grown({ poppies: 100 }).map(at)), some = grown({}).map(at)
  assert.ok(some.length > 100 && some.length < all.size)
  assert.ok(some.every((place) => all.has(place)))
  for (const kind of poppyKinds) assert.deepEqual(grown({ poppyKind: kind, poppyStage: 90, poppySize: 2 }).map(at), some)
  const left = grown({ poppySide: -1 })
  assert.ok(left.length > 100 && left.every(({ x }) => x < -.5))
  renderer.destroy()
})

test('a stem goes from bud to dry pod, and mixed ages spread both ways', () => {
  const s = { poppyStage: 50, poppyAges: 0 }
  assert.equal(stemStage(s, 1), 50)
  assert.ok(stemStage({ ...s, poppyAges: 20 }, -1) < 50 && stemStage({ ...s, poppyAges: 20 }, 1) > 50)
  assert.equal(stemStage({ poppyStage: 100, poppyAges: 100 }, 1), 100)
  const { opens, falls, bare, dry } = poppyLife
  assert.ok(opens < falls && falls < bare && bare < dry)
})

test('a bed of its own draws the stems it is given and shares the mesh', () => {
  const device = deviceForAudit(), s = m.preset(0), layout = {}
  const first = new PoppyBed(device, layout), alone = device.log.live, second = new PoppyBed(device, layout)
  assert.equal(device.log.live, alone + 1)
  const stem = { x: 0, y: 0, z: 0, height: 1, lean: [0, 0], yaw: 0, seed: .4, kind: 'Lilac', stage: 80, scale: 1, petals: 0, wax: 1, cuts: 0, beads: 0 }
  second.dress(s)
  second.stand([stem, { ...stem, x: 1, stage: 50, petals: 4 }])
  assert.deepEqual(second.heads, [{ at: [0, 1, 0], stage: 80, kind: 'Lilac' }, { at: [1, 1, 0], stage: 50, kind: 'Lilac' }])
  first.destroy()
  second.destroy()
  assert.equal(device.log.live, 0)
})

test('the wind, the nod and the edge of the petals move no stem, only its shadow', () => {
  const device = deviceForAudit(), { s, renderer } = setup(), { terrain } = renderer, bed = new PoppyBed(device, {})
  const scene = { ...s, poppies: 60, poppyAges: 80 }
  const write = device.queue.writeBuffer
  let sent = 0
  device.queue.writeBuffer = (buffer, ...args) => {
    if (buffer.label === 'Poppy stems') sent++
    write(buffer, ...args)
  }
  bed.plant(scene, terrain, 'here')
  const { stems, revision } = bed
  assert.equal(sent, 1)
  bed.plant({ ...scene }, terrain, 'here')
  assert.equal(bed.revision, revision)
  for (const [i, key] of ['poppySway', 'poppyNod', 'poppyCrumple', 'poppyFringe'].entries()) {
    scene[key] += .1
    bed.plant(scene, terrain, 'here')
    assert.equal(bed.revision, revision + i + 1, key)
  }
  assert.equal(bed.stems, stems)
  assert.equal(sent, 1)
  bed.plant({ ...scene, poppySize: 1.7 }, terrain, 'here')
  assert.notEqual(bed.stems, stems)
  assert.equal(sent, 2)
  bed.destroy()
  renderer.destroy()
})

test('stems are drawn from fine to coarse, by shape, and the nearest first', () => {
  const device = deviceForAudit(), { s, renderer, rig } = setup(), bed = new PoppyBed(device, {})
  const scene = { ...s, poppies: 100, poppyAges: 100, poppyStage: 55, poppyCuts: 3, poppyCutShare: 50 }
  bed.plant(scene, renderer.terrain, 'here')
  const write = device.queue.writeBuffer
  let rows
  device.queue.writeBuffer = (buffer, at, data, from, count) => {
    if (buffer.label === 'Poppy stems') rows = Array.from({ length: count / 16 }, (_, i) => [...data.subarray(from + 16 * i, from + 16 * i + 16)])
    write(buffer, at, data, from, count)
  }
  rig.update(16 / 9, scene.fov, 0, scene, renderer.terrain)
  const eye = rig.camera.position
  // Close enough for several levels, among them more than six stems of the finest.
  for (const pixels of [600, 4000]) {
    bed.aim('camera', scene, rig.vp, eye, pixels, 3)
    const seen = rows.map((row) => {
      const [x, y, z, height, leanX, leanZ] = row, stage = 100 * row[8], petals = row[15]
      const shape = stage < 30 ? 0 : petals > 4 ? 2 : petals > 0 && stage < poppyLife.bare ? 1 : 3
      return [-row[11], shape, row[14] ? 0 : 1, Math.hypot(x + leanX * height - eye.x, y + height - eye.y, z + leanZ * height - eye.z)]
    })
    assert.ok(seen.length > 40)
    assert.ok(seen.filter(([level]) => level === -3).length <= 6)
    for (let i = 1; i < seen.length; i++) {
      const k = seen[i].findIndex((value, j) => Math.abs(value - seen[i - 1][j]) > 1e-4)
      assert.ok(k < 0 || seen[i][k] > seen[i - 1][k], `stem ${i}`)
    }
  }
  bed.destroy()
  renderer.destroy()
})

test('every level of the mesh fits the short indices that draw it', () => {
  const { vertices, levels } = buildPoppies()
  for (const [i, { base }] of levels.entries())
    assert.ok((levels[i + 1]?.base ?? vertices.length) - base <= 65536, 'level ' + i)
})

test('no poppy stands inside a rock slope, and the others stay where they are', () => {
  const free = m.preset(m.presets.findIndex((p) => p.name === 'Someone Is Keeping Count')), { renderer, device } = setup(free)
  const bed = new PoppyBed(device, {}), at = ({ x, y, z }) => [x, y, z].join()
  const planted = (s) => {
    bed.plant(s, renderer.land, '')
    return bed.stems
  }
  const all = planted(free).map(at)
  for (const slideRun of [3, 6, 8]) {
    const s = { ...free, slideRun }, rock = slideFront(s), left = planted(s), places = left.map(at)
    const inside = left.filter(({ x, y, z }) => y < rock.top && z < rockOut(rock, x, y))
    assert.deepEqual(inside, [], `${slideRun} m`)
    assert.ok(left.length > 300 && left.length <= all.length)
    if (slideRun > 5) assert.ok(left.length < all.length)
    assert.deepEqual(places, all.filter((place) => places.includes(place)))
  }
  assert.deepEqual(planted(free).map(at), all, 'they are back when the slope goes')
  bed.destroy()
  renderer.destroy()
})
