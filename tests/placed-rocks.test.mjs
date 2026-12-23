import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { RockSpray } from './src/gpu/rock-spray'
      export { contactLanes, RockContact, rockStride } from './src/sim/rock-contact'
      export { placeRocks, shapeOutline } from './src/gpu/placed-rocks'
      export * from './src/sim/placed-rocks'
      export { lastStrike, rockNote, rockStrikes } from './src/sim/rock-sound'
      export { rockPlayer } from './src/sim/rock-player'
      export { rockForms, rockMesh, rockShapes } from './src/sim/rock-shapes'
      export { seatKey, seatRocks } from './src/sim/rock-seat'
      export { fallsEdges, openSpot, rockProblem, RockViewer } from './src/sim/rock-view'
      export { bedKey, fieldKey } from './src/gpu/field'
      export { presetPatch, restorePatch, validateSettings } from './src/sim/config'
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
const rock = (x, y, size, shape = 'Cobble', tilt = 0, material = 'Slate') => ({ shape, material, x, y, size, tilt, note: 0, sound: 'Off' })
const low = rock(-.7, .9, 1.15)
const withRocks = (...rocks) => ({ ...scene, rocks: r.writeRocks(rocks) })
const placed = (s) => r.placeRocks(r.seatRocks(s), land)
const contacts = (s) => {
  const contact = new r.RockContact()
  contact.update(s, s.rocks ? placed(s).terrain : land, falling)
  return contact
}
const taken = (c) => c.strikes.reduce((sum, n, i) => sum + (i % 4 === 2 ? n : 0), 0) / (c.strikes.length / 4)
const share = (c, i) => c.placed[i * r.rockStride + 12]

test('rocks survive as short text, and nothing else is accepted', () => {
  const all = r.rockShapes.map((shape, i) => ({ ...rock(-3.6 + .8 * i, .65 * i, .2 + .15 * i, shape, -80 + 20 * i, r.rockMaterialNames[i + 4]), note: i, sound: r.rockSounds[i % 4] }))
  const text = r.writeRocks(all)
  assert.equal(text.length, 57)
  assert.match(text, /^1[\w-]+$/, 'it goes into a link as it is')
  assert.deepEqual(r.readRocks(text), all.map(r.fitRock))
  assert.deepEqual(r.readRocks(''), [])
  assert.notEqual(r.seatKey(r.seatRocks(withRocks(low))), r.seatKey(r.seatRocks(withRocks({ ...low, sound: 'Bell' }))), 'a new sound reaches the picture')
  assert.throws(() => r.writeRocks([...all, low]), /Too many/)
  const one = r.writeRocks([low])
  for (const bad of ['1', '2' + one.slice(1), one + 'A', one.slice(0, -1), text + one.slice(1), one.replace(/.$/, 'E'), '1______A', ' ' + one, null, 1, [], undefined])
    assert.throws(() => r.readRocks(bad), JSON.stringify(bad))
})

test('every value on a dial can be saved', () => {
  for (const key of ['x', 'y', 'size', 'tilt']) {
    const [from, to, step] = r.rockRanges[key]
    for (let i = 0; from + i * step <= to + 1e-9; i++) {
      const one = r.fitRock({ ...low, [key]: from + i * step })
      assert.deepEqual(r.readRocks(r.writeRocks([one])), [one])
    }
  }
})

test('scenes start without rocks, and links carry them only when they are there', () => {
  assert.ok(r.presets.every((_, i) => r.preset(i).rocks === ''))
  assert.ok(!('rocks' in r.presetPatch(at, r.preset(at))))
  const settings = { ...r.preset(at), rocks: r.writeRocks([low, rock(.5, 3, .5)]) }
  const patch = r.presetPatch(at, settings)
  assert.equal(patch.rocks, settings.rocks)
  assert.equal(r.restorePatch(at, JSON.parse(JSON.stringify(patch)), () => Error('invalid')).rocks, settings.rocks)
  assert.equal(r.validateSettings(settings).rocks, settings.rocks)
  for (const rocks of ['rubbish', 3, null]) assert.throws(() => r.validateSettings({ ...settings, rocks }))
})

test('a rock turns the falls aside, and taking it away restores them exactly', () => {
  const before = contacts(scene), after = contacts(withRocks(low)), untouched = Float32Array.from(land.heights)
  assert.equal(taken(before), 0, 'the banks alone leave the pool as it was')
  assert.ok(before.placed.every((n) => n === 0))
  assert.ok(taken(after) > .1)
  assert.ok(share(after, 0) > .5, 'water lands across the crown')
  assert.ok(after.data.every(Number.isFinite))
  assert.deepEqual(contacts({ ...withRocks(low), rocks: '' }).data, before.data)
  assert.deepEqual(land.heights, untouched, 'the shared land is never written')
  assert.equal(taken(contacts(withRocks(rock(-3.6, 0, .2)))), 0, 'beside the falls it stays dry')
})

test('Rock spray sets how much water a rock sends off', () => {
  const s = withRocks(low), { terrain } = placed(s), contact = new r.RockContact()
  contact.update({ ...s, rockSpray: .5 }, terrain, falling)
  assert.ok(Math.abs(taken(contact) - taken(contacts(s)) / 2) < 1e-6)
})

test('water off an upper rock lands on the one below it', () => {
  const upper = rock(-.7, 3.4, .6, 'Ledge'), lower = rock(-.7, .8, .8, 'Dome')
  const alone = contacts(withRocks(upper)), both = contacts(withRocks(upper, lower))
  // Each column of a rock ends on the pool or on another rock.
  const landings = (c, i) => Array.from({ length: 16 }, (_, k) => c.placed.slice(i * r.rockStride + 112 + 4 * k, i * r.rockStride + 116 + 4 * k))
  assert.ok(landings(alone, 0).every(([, , on]) => !on))
  const onto = landings(both, 0).filter(([, , on]) => on)
  assert.ok(onto.length > 6, `${onto.length} columns land on the lower rock`)
  assert.ok(onto.every(([y]) => y > .5), 'above the pool')
  assert.ok(share(both, 1) > .4, 'the lower rock is wet though the upper one shades it')
})

test('eight rocks at once stay finite, and their order changes nothing', () => {
  const eight = Array.from({ length: 8 }, (_, i) => rock(-2.2 + .5 * i, .5 + .6 * (7 - i), .45, r.rockShapes[i], 10 * i - 35))
  const c = contacts(withRocks(...eight)), back = contacts(withRocks(...[...eight].reverse()))
  assert.ok(c.data.every(Number.isFinite))
  for (let i = 0; i < 8; i++) assert.ok(Math.abs(share(c, i) - share(back, 7 - i)) < 1e-5)
})

test('one shape is drawn, struck and stood on', () => {
  for (const shape of r.rockShapes) {
    const s = withRocks(rock(-.7, .1, .8, shape)), { terrain, instances } = placed(s), [stone] = terrain.rocks
    assert.equal(instances.length, 16)
    assert.ok(Math.abs(stone.right - stone.left - 1.6) < .01, `${shape} is as wide as its size`)
    assert.ok(terrain.at(stone.x, stone.z) > land.at(stone.x, stone.z), `${shape} stands in the pool`)
    const { vertices, indices } = r.rockMesh(shape)
    assert.ok(vertices.every(Number.isFinite) && indices.every((i) => i < vertices.length / 8))
    for (const [x, y] of r.shapeOutline(shape)) assert.ok(Math.abs(x) <= 1.001 && Math.abs(y) < 1.1)
  }
  const { terrain } = placed(withRocks(rock(-.7, 3, .5)))
  assert.deepEqual(terrain.heights, land.heights, 'a rock in the air is no pillar in the pool')
  assert.ok(placed(withRocks({ ...low, tilt: 30 })).instances[1] > 0, 'a positive tilt leans right')
})

test('moving a rock never rebuilds the land', () => {
  const s = withRocks(low), moved = withRocks({ ...low, x: 0 })
  assert.equal(r.fieldKey(s), r.fieldKey(scene))
  assert.equal(r.bedKey(s), r.bedKey(scene))
  assert.notEqual(r.seatKey(r.seatRocks(s)), r.seatKey(r.seatRocks(moved)))
  assert.equal(r.seatKey(r.seatRocks(scene)), '')
})

test('scenes that cannot use rocks say why and leave them out', () => {
  const s = withRocks(low)
  for (const patch of [{ riverEnabled: true }, { hardFloor: true }, { fallDirection: 0 }, { waterfallShape: 'Victoria' }, { space: 'Torus' }]) {
    assert.ok(r.rockBlocked({ ...s, ...patch }), JSON.stringify(patch))
    assert.deepEqual(r.seatRocks({ ...s, ...patch }), [])
  }
  assert.equal(r.rockProblem(s), '')
  assert.ok(r.rockProblem({ ...s, freeze: 100 }))
})

test('the app hears which rocks are wet, and finds room for the next', () => {
  const s = { ...withRocks(low, rock(-3.6, 0, .2)), rockSpray: 0 }, { terrain } = placed(s), viewer = new r.RockViewer()
  const view = viewer.read(s, terrain, falling)
  assert.ok(view.wet[0] > .5 && view.wet[1] < .02 && view.taken > .1)
  assert.equal(viewer.read(s, terrain, falling), view)
  assert.equal(viewer.read({ ...s, hardFloor: true }, terrain, falling).wet.length, 0)
  const rocks = []
  while (rocks.length < 8) {
    const next = r.openSpot(scene, rocks, rock(0, 0, .4))
    const [[left, right]] = r.fallsEdges(scene, 2, 5.8)
    assert.ok(next.x > left && next.x < right)
    for (const other of rocks) assert.ok(Math.hypot(next.x - other.x, next.y - other.y) > .4, 'it does not land on another')
    rocks.push(next)
  }
})

test('a change of flow sends the placed rocks to the shader too', () => {
  const s = withRocks(low, rock(.4, 3, .5)), { terrain } = placed(s), contact = new r.RockContact()
  const copy = new Float32Array(contact.data.length)
  globalThis.GPUBufferUsage ??= { STORAGE: 128, COPY_DST: 8 }
  const gpu = new r.RockSpray({
    createBuffer: () => ({ destroy() {} }),
    queue: { writeBuffer: (_, start, data, offset = 0, count = data.length - offset) => copy.set(data.subarray(offset, offset + count), start / 4) },
  })
  for (const next of [s, { ...s, lip: s.lip - .05 }, { ...s, rockSpray: .5 }]) {
    contact.update(next, terrain, falling)
    gpu.update(next, terrain, falling)
    assert.deepEqual(copy, contact.data)
  }
})

test('a flat rock has an outline over its whole width', () => {
  for (const shape of r.rockShapes) for (const tilt of [-35, 0, 15]) {
    const [stone] = placed(withRocks(rock(-.7, 2, 1, shape, tilt))).terrain.rocks
    for (let i = 0; i < 16; i++) assert.ok(stone.crown[i] >= stone.under[i] && stone.crown[i] < 3.2 && stone.under[i] > .8, `${shape} ${i}`)
    for (let i = 3; i < 13; i++) assert.ok(Math.abs(stone.under[i] - (stone.under[i - 1] + stone.under[i + 1]) / 2) < .12, `${shape} column ${i} sticks out`)
  }
})

test('rocks saved before sounds stay silent and keep their letters', () => {
  const old = '1wGmQ48ApH9UpIA42oS1AA', read = r.readRocks(old)
  assert.ok(read.every(({ sound }) => sound === 'Off'))
  assert.equal(r.writeRocks(read), old)
  assert.deepEqual(r.rockStrikes({ ...scene, rocks: old }, 3, [1, 1, 1], 1), [])
})

test('a sounding rock is struck again and again, the same way every time', () => {
  const s = { ...scene, rocks: r.writeRocks([low, { ...low, sound: 'Bell' }, { ...low, size: .3, sound: 'Drum' }]) }
  const listen = (wet, flow) => {
    const heard = new Map()
    for (let t = 0; t < 30; t += 1 / 60) for (const one of r.rockStrikes(s, t, wet, flow)) heard.set(`${one.rock} ${one.at.toFixed(4)}`, one)
    return [...heard.values()]
  }
  const all = listen([1, 1, 1], 1), bells = all.filter((one) => one.rock === 1)
  assert.deepEqual(all, listen([1, 1, 1], 1))
  assert.ok(all.every(({ rock }) => rock))
  assert.ok(bells.length > 18 && bells.length < 28, `${bells.length} in 30 s`)
  for (let i = 1; i < bells.length; i++) assert.ok(bells[i].at - bells[i - 1].at > .3)
  assert.ok(all.every(({ level, pan }) => level > .1 && level <= 1 && Math.abs(pan) <= 1))
  assert.ok(all.find((one) => one.rock === 2).note > bells[0].note, 'a small rock is higher')
  assert.deepEqual(listen([1, 0, 0], 1), [], 'nothing where no water lands')
  assert.deepEqual(listen([1, 1, 1], 0), [], 'nothing without water')
  assert.ok(listen([1, 1, 1], .3)[0].level < all[0].level)
})

test('each strike plays once, on the channel of its sound', () => {
  const notes = [], steel = []
  let levels
  const player = r.rockPlayer((bus) => notes.push(bus), () => ({
    update: (s) => { levels = [s.audioSteel, s.audioSteelHits, s.audioRoot] }, play: (note, level) => steel.push([note, level]), silence() {}, close() {},
  }))
  const live = Object.create({ audioRoot: 98, audioSteel: 0, audioSteelHits: 7 })
  const hit = (rock, sound, at = 1) => ({ rock, at, sound, note: 4, level: .5, pan: 0, ring: 1 })
  player.update(live, 1, [hit(0, 'Bell'), hit(1, 'Drum')])
  assert.equal(levels, undefined, 'no steel pan is made before a rock asks for one')
  for (const t of [1, 1.01]) player.update(live, t, [hit(0, 'Bell'), hit(1, 'Drum'), hit(2, 'Steel pan')])
  assert.deepEqual(notes, ['Bells', 'Bells', 'Bells', 'Drums'])
  assert.deepEqual(steel, [[4, .5]])
  assert.deepEqual(levels, [60, 0, 98])
  player.update(live, 3, [hit(1, 'Drum', 3)])
  assert.equal(notes.length, 5)
  player.update(live, 3, [hit(1, 'Bell', 3)])
  assert.equal(notes.length, 8, 'a new sound is heard at once')
})
