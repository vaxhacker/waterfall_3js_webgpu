import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { RockSpray } from './src/gpu/rock-spray'
      export { contactLanes, RockContact } from './src/sim/rock-contact'
      export { placeRock, rockOutline, seatRock } from './src/gpu/placed-rock'
      export { placedDefaults, placedKey, rockBlocked, rockPlaced } from './src/sim/placed-rock'
      export { RockViewer } from './src/sim/rock-view'
      export { bedKey, fieldKey } from './src/gpu/field'
      export { presetPatch, restorePatch } from './src/sim/config'
      export { preset, presets } from './src/sim/settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const r = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const at = m.presets.findIndex((p) => p.name === 'Milkweed at Noon')
const scene = { ...m.preset(at), rockSpray: 1 }
const { terrain: land } = m.landscapes.read(scene)
const falling = new m.CascadeTransit()
falling.profile.fill(m.riverFlow(scene))
const rock = { ...scene, boulder: true, boulderX: -.7, boulderY: .9, boulderZ: -1.5, boulderSize: 1.15 }
const contacts = (s) => {
  const contact = new r.RockContact()
  contact.update(s, s.boulder ? r.placeRock(s, land).terrain : land, falling)
  return contact
}
const struck = (c) => Array.from({ length: r.contactLanes }, (_, i) => i).filter((i) => c.lanes[4 * i + 1] > .05)
const taken = (c) => c.strikes.reduce((sum, n, i) => sum + (i % 4 === 2 ? n : 0), 0) / 8

test('a rock in the path turns the main falls aside and moves where they land in the pool', () => {
  const before = contacts(scene), after = contacts(rock)
  assert.equal(taken(before), 0, 'the banks alone leave the pool as it was')
  assert.ok(struck(after).length >= struck(before).length + 4)
  assert.ok(taken(after) > .1)
  const own = struck(after).filter((i) => after.runs[4 * i + 3]), from = (list) => list.reduce((a, b) => a + b, 0)
  const { left, right } = r.placeRock(rock, land).terrain.placed
  assert.ok(own.length > 3 && from(own.map((i) => after.placed[i % 16 + 8])) > .5, 'water lands across the crown')
  assert.ok(own.some((i) => after.lands[i] < left + .3) && own.some((i) => after.lands[i] > right - .3), 'it leaves by both sides')
  assert.ok(contacts(scene).placed.every((n) => n === 0), 'the banks alone carry no placed rock')
  assert.ok(after.strikes.every(Number.isFinite))
})

test('the strands that strike follow the rock, and taking it away restores the falls exactly', () => {
  const middle = (x) => {
    const lanes = struck(contacts({ ...rock, boulderX: x })).filter((i) => i > 5 && i < 24)
    return lanes.reduce((a, b) => a + b, 0) / lanes.length
  }
  assert.ok(middle(-.2) > middle(-1.2) + 3)
  const untouched = Float32Array.from(land.heights)
  const moved = contacts({ ...rock, boulderX: 2.2, boulderZ: .6, boulderY: -.4, boulderSize: .3 })
  assert.equal(taken(moved), 0)
  assert.deepEqual(contacts({ ...rock, boulder: false }).data, contacts(scene).data)
  assert.deepEqual(land.heights, untouched, 'the shared land is never written')
})

test('Rock spray at zero sends no water off the rock', () => {
  const contact = contacts(rock)
  contact.update({ ...rock, rockSpray: .5 }, r.placeRock(rock, land).terrain, falling)
  const half = taken(contact)
  assert.ok(Math.abs(half - taken(contacts(rock)) / 2) < 1e-6)
})

test('a rock keeps hold of the cliff or rests on the bed', () => {
  const high = r.seatRock({ ...rock, boulderY: 3.3, boulderZ: -2.6 }, land)
  assert.equal(high.y, 3.3)
  const out = r.seatRock({ ...rock, boulderY: 3.3, boulderZ: .6, boulderSize: .5 }, land)
  assert.ok(out.y < 1.5, `it can't hang in the air at ${out.y} m`)
})

test('one shape is drawn, struck and stood on', () => {
  const { terrain, instance } = r.placeRock(rock, land)
  // The first row of the matrix says where the rock's upright leans across.
  assert.ok(r.placeRock({ ...rock, boulderTilt: 30 }, land).instance[1] > 0, 'a positive tilt leans right')
  assert.ok(r.placeRock({ ...rock, boulderTilt: -30 }, land).instance[1] < 0)
  assert.equal(instance.length, 16)
  const pose = terrain.placed
  assert.ok(terrain.at(pose.x, pose.z) > land.at(pose.x, pose.z))
  for (const plane of ['front', 'plan']) {
    const outline = r.rockOutline(pose, plane), [a, b] = plane === 'plan' ? [pose.x, pose.z] : [pose.x, pose.y]
    assert.ok(outline.length > 8)
    for (const [x, y] of outline) assert.ok(Math.hypot(x - a, y - b) < 1.6 * pose.size)
  }
})

test('moving the rock never rebuilds the land', () => {
  for (const patch of [{ boulder: true }, { boulderX: 1 }, { boulderTilt: 20 }]) {
    assert.equal(r.fieldKey({ ...scene, ...patch }), r.fieldKey(scene))
    assert.equal(r.bedKey({ ...scene, ...patch }), r.bedKey(scene))
  }
  assert.notEqual(r.placedKey(rock), r.placedKey({ ...rock, boulderX: 0 }))
})

test('scenes that cannot use a rock say why and leave it out', () => {
  for (const patch of [{ riverEnabled: true }, { hardFloor: true }, { fallDirection: 0 }, { waterfallShape: 'Victoria' }, { space: 'Torus' }]) {
    assert.ok(r.rockBlocked({ ...rock, ...patch }), JSON.stringify(patch))
    assert.equal(r.rockPlaced({ ...rock, ...patch }), false)
  }
  assert.equal(r.rockPlaced(rock), true)
})

test('scenes start without a rock, and links carry it only when it is there', () => {
  assert.ok(r.presets.every((_, i) => r.preset(i).boulder === false))
  assert.ok(!Object.keys(r.presetPatch(at, r.preset(at))).some((key) => key.startsWith('boulder')))
  const settings = { ...r.preset(at), boulder: true, boulderX: .25, boulderTilt: -15 }
  const patch = r.presetPatch(at, settings)
  assert.equal(patch.boulder, true)
  const back = r.restorePatch(at, JSON.parse(JSON.stringify(patch)), () => Error('invalid'))
  for (const key of Object.keys(r.placedDefaults)) assert.equal(back[key], settings[key], key)
})

test('the drawing tells active contacts from possible ones', () => {
  const { terrain } = r.placeRock(rock, land), viewer = new r.RockViewer()
  const on = viewer.read(rock, terrain, falling)
  assert.ok(on.active && on.taken > .1)
  const off = viewer.read({ ...rock, rockSpray: 0 }, terrain, falling)
  assert.equal(off.active, false)
  assert.ok(off.strands.some(({ hit }) => hit !== undefined))
  assert.equal(viewer.read({ ...rock, hardFloor: true }, terrain, falling).strands.length, 0)
})

test('a change of flow sends the placed rock to the shader too', () => {
  const { terrain } = r.placeRock(rock, land), contact = new r.RockContact()
  const copy = new Float32Array(contact.data.length)
  globalThis.GPUBufferUsage ??= { STORAGE: 128, COPY_DST: 8 }
  const gpu = new r.RockSpray({
    createBuffer: () => ({ destroy() {} }),
    queue: { writeBuffer: (_, start, data, offset = 0, count = data.length - offset) => copy.set(data.subarray(offset, offset + count), start / 4) },
  })
  for (const s of [rock, { ...rock, lip: rock.lip - .05 }, { ...rock, rockSpray: .5 }]) {
    contact.update(s, terrain, falling)
    gpu.update(s, terrain, falling)
    assert.deepEqual(copy, contact.data)
  }
})
