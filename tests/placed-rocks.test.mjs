import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { RockSpray } from './packages/waterfall-core/src/gpu/rock-spray'
      export { contactLanes, RockContact, rockStride } from './packages/waterfall-core/src/sim/rock-contact'
      export { placeRocks } from './packages/waterfall-core/src/gpu/placed-rocks'
      export * from './packages/waterfall-core/src/sim/placed-rocks'
      export { rockMesh, rockShapes } from './packages/waterfall-core/src/sim/rock-shapes'
      export { boulderShapes } from './packages/waterfall-core/src/sim/boulder-shapes'
      export { layPile, places } from './packages/waterfall-core/src/sim/rock-places'
      export { openFalls, seatKey, seatRocks } from './packages/waterfall-core/src/sim/rock-seat'
      export { rockProblem, RockViewer } from './packages/waterfall-core/src/sim/rock-view'
      export { bedKey, fieldKey } from './packages/waterfall-core/src/gpu/field'
      export { presetPatch, restorePatch, validateSettings } from './packages/waterfall-core/src/sim/config'
      export { draftFrame, keepBlend, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { morph, pairedMorph } from './packages/waterfall-core/src/sim/slides'
      export { DeviceBudget, unrestricted } from './packages/waterfall-core/src/sim/device-budget'
      export { liveSettings } from './packages/waterfall-core/src/sim/modulation'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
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
const rock = (shape = 'Round', turn = 0, material = 'Slate') => ({ shape, material, turn })
/** A pile from the places that are filled: { 0: rock(), 6: rock('Tooth') } */
const pile = (filled) => Array.from({ length: 8 }, (_, i) => filled[i] ?? null)
const withRocks = (filled) => ({ ...scene, rocks: r.writeRocks(pile(filled)) })
const low = { 0: rock() }
const placed = (s) => r.placeRocks(r.seatRocks(s), land)
const contacts = (s) => {
  const contact = new r.RockContact()
  contact.update(s, s.rocks ? placed(s).terrain : land, falling)
  return contact
}
const taken = (c) => c.strikes.reduce((sum, n, i) => sum + (i % 4 === 2 ? n : 0), 0) / (c.strikes.length / 4)
const share = (c, i) => c.placed[i * r.rockStride + 12]

test('a pile survives as short text, and nothing else is accepted', () => {
  const some = pile({ 0: rock(), 1: rock('Dome'), 4: rock('Tooth'), 6: rock('Block') })
  assert.equal(r.writeRocks(some), '2BACAAAAAFAAADA')
  const text = r.writeRocks(pile(Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i, rock('Tooth', 3, 'Rubber')]))))
  assert.equal(text.length, 17)
  assert.match(text, /^2[\w-]+$/, 'it goes into a link as it is')
  let seed = 5
  const dice = (n) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return Math.floor(seed / 4294967296 * n)
  }
  for (let n = 0; n < 5000; n++) {
    const at = Array.from({ length: 8 }, () => dice(2) ? rock(r.boulderShapes[dice(5)], dice(4), r.rockMaterialNames[dice(12)]) : null)
    assert.deepEqual(r.readRocks(r.writeRocks(at)), at)
  }
  assert.deepEqual(r.readRocks(''), pile({}))
  assert.equal(r.writeRocks(pile({})), '')
  assert.throws(() => r.writeRocks([...pile(low), rock()]), /Too many/)
  const one = r.writeRocks(pile(low))
  for (const bad of ['2', '2B', '2AA', '2zz', '2GA', '2IA', '2Bw', '1' + one.slice(1), one + 'A', one + 'AA', text + 'BA', ' ' + one, 'junk', null, 2, [], undefined])
    assert.throws(() => r.readRocks(bad), JSON.stringify(bad))
})

test('scenes start without rocks, and links carry them only when they are there', () => {
  // Only scenes that were made around a boulder start with one.
  const made = new Set(['Miners Falls', 'Straight Down the Green Wall',
    'Step Back, Please', 'The Stone Says No', 'A Penny for the River', 'Still Polishing', ...['bank13', 'bank14'].flatMap((bank) => Object.keys(m.collections[bank] ?? {}))])
  assert.ok(r.presets.every(({ name }, i) => r.preset(i).rocks === '' || made.has(name)))
  assert.ok(!('rocks' in r.presetPatch(at, r.preset(at))))
  const settings = { ...r.preset(at), rocks: r.writeRocks(pile({ 0: rock(), 6: rock('Tooth') })) }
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
})

test('Rock spray sets how much water a rock sends off', () => {
  const s = withRocks(low), { terrain } = placed(s), contact = new r.RockContact()
  contact.update({ ...s, rockSpray: .5 }, terrain, falling)
  assert.ok(Math.abs(taken(contact) - taken(contacts(s)) / 2) < 1e-6)
})

test('outlets distinguish all five cuts and turning a Wedge steers the water', () => {
  const flows = new Set()
  for (const shape of r.boulderShapes) {
    const fractions = []
    for (let turn = 0; turn < 4; turn++) {
      const s = withRocks({ 4: rock(shape, turn) }), contact = contacts(s)
      const { outlets, left } = contact.waterAt(0, 1)
      assert.ok(outlets.every(n => Number.isFinite(n) && n >= 0))
      assert.ok(left >= 0 && left <= 1)
      fractions.push(left)
      // One strand in, one strand out, including both halves of the split.
      const { left: lo, right: hi } = placed(s).terrain.rocks[0]
      const input = contact.lanes.reduce((sum, w, i) => sum + (i % 4 === 1 && contact.runs[i + 2] ? w : 0), 0)
      const output = outlets.reduce((sum, n) => sum + n, 0) * (hi - lo + .32) / 15
      assert.ok(Math.abs(input * s.lip * .11 - output) < 1e-5, shape + ' conserves runoff')
      if (!turn) {
        flows.add(Array.from(outlets, n => n.toFixed(2)).join())
        if (shape === 'Tooth') assert.ok(outlets.slice(6, 10).every(n => !n) && left > .1 && left < .9)
        if (shape === 'Block') assert.ok(outlets.slice(6, 10).every(n => n > 0))
      }
    }
    if (shape === 'Wedge') assert.ok(Math.min(...fractions) < .4 && Math.max(...fractions) > .6)
  }
  assert.equal(flows.size, 5)
})

test('even a Wedge at the edge of the falls can send most water to either side', () => {
  for (let slot = 0; slot < 8; slot++) {
    const left = [0, 1, 2, 3].map(turn => contacts(withRocks({ [slot]: rock('Wedge', turn) })).waterAt(0, 1).left)
    assert.ok(Math.min(...left) < .45 && Math.max(...left) > .55, `place ${slot}: ${left}`)
  }
})

test('the drawing uses the rendered pool level, outlets and wet columns for the current pile', () => {
  const s = withRocks({ 0: rock('Dome') }), { terrain } = placed(s), viewer = new r.RockViewer()
  globalThis.GPUBufferUsage ??= { STORAGE: 128, COPY_DST: 8 }
  const gpu = new r.RockSpray({ createBuffer: () => ({ destroy() {} }), queue: { writeBuffer() {} } })
  try {
    gpu.update(s, terrain, falling, 0)
    const view = viewer.read(s, terrain, falling)
    assert.ok(view.water[0].left !== undefined)
    assert.deepEqual(view.water[0].crown, gpu.contact.placed.slice(16, 32))
    assert.deepEqual([...view.water[0].outlets], Array.from({ length: 16 }, (_, i) => gpu.contact.placed[50 + 4 * i]))
    assert.equal(viewer.read(s, terrain, falling), view)
    assert.equal(viewer.read(withRocks({ 0: rock('Tooth') }), terrain, falling).water.length, 0, 'same count, different pile')
    // The level supplied by the renderer can differ from the authored setting.
    gpu.update(s, terrain, falling, 1.4)
    const flooded = viewer.read(s, terrain, falling)
    assert.ok(flooded.water[0].level > 1)
    assert.equal(flooded.water[0].left, undefined)
    assert.ok(flooded.water[0].crown.every(n => n === 0))
    assert.ok(view.water[0].crown.some(n => n > 0), 'previous snapshot was left alone')
    gpu.update(s, terrain, falling, 0)
    const off = { ...s, rockSpray: 0 }
    gpu.update(off, terrain, falling, 0)
    assert.ok(viewer.read(off, terrain, falling).water[0].outlets.every(n => !n))
    const on = { ...s, rockSpray: .5 }
    gpu.update(on, terrain, falling, 0)
    assert.deepEqual(viewer.read(on, terrain, falling).water[0].outlets, view.water[0].outlets.map(n => .5 * n))
  } finally {
    gpu.destroy()
  }
})

test('water off the back boulder lands on the one that touches it', () => {
  const alone = contacts(withRocks({ 6: rock('Tooth') })), both = contacts(withRocks({ 0: rock(), 6: rock('Tooth') }))
  // Each column of a boulder ends on the pool or on another boulder.
  const landings = (c, i) => Array.from({ length: 16 }, (_, k) => c.placed.slice(i * r.rockStride + 112 + 4 * k, i * r.rockStride + 116 + 4 * k))
  assert.ok(landings(alone, 0).every(([, , on]) => !on))
  const onto = landings(both, 1).filter(([, , on]) => on)
  assert.ok(onto.length > 5, `${onto.length} columns land on the front boulder`)
  assert.ok(onto.every(([y]) => y > .3), 'above the pool')
  assert.ok(share(both, 0) > .4, 'the front boulder is wet though the back one shades it')
})

test('the falls end on the crown of a boulder however high the pool stands', () => {
  const s = withRocks({ 0: rock(), 6: rock('Tooth') }), { terrain } = placed(s), contact = new r.RockContact()
  /** Where falls.wgsl draws the end of the sheet, for each lane that a boulder takes. */
  const ends = (level) => {
    contact.update(s, terrain, falling, level)
    return Array.from({ length: r.contactLanes }, (_, lane) => {
      const h = contact.lanes[4 * lane] ** 2
      return contact.runs[4 * lane + 3] ? 6.48 * (1 - h) + level * h : undefined
    })
  }
  const dry = ends(0)
  for (const level of [-.4, .3, .7, 1.4]) {
    const off = ends(level).flatMap((y, lane) => y === undefined || dry[lane] === undefined ? [] : [Math.abs(y - dry[lane])])
    assert.ok(off.length > 5, `${off.length} lanes land at ${level} m`)
    const mean = off.reduce((sum, d) => sum + d, 0) / off.length
    assert.ok(mean < .12, `the falls end ${mean.toFixed(2)} m from the stone at ${level} m`)
  }
  ends(Math.max(...terrain.rocks.map((stone) => stone.top)) + .1)
  assert.equal(taken(contact), 0, 'boulders under water leave the falls to the pool')
})

test('the renderer finds the contact at the level of a flood', () => {
  const s = { ...withRocks({ 6: rock('Tooth') }), floodEnabled: true, floodBase: 1.4, floodPulse: 0 }
  const { maps, output, renderer, rig, sim } = setup(s)
  try {
    renderer.render(output, rig, sim, s, 0)
    const { contact } = renderer.rockSpray, expected = new r.RockContact()
    expected.update(s, renderer.terrain, sim.transit, 1.4)
    assert.deepEqual(contact.lanes, expected.lanes)
    expected.update(s, renderer.terrain, sim.transit)
    assert.notDeepEqual(contact.lanes, expected.lanes, 'not where a dry pool would have it')
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('every shape stands in every place, drawn, struck and stood on', () => {
  for (const shape of r.boulderShapes) {
    const full = withRocks(Object.fromEntries(r.places.map((_, i) => [i, rock(shape, i % 4)]))), { terrain, instances } = placed(full)
    assert.equal(instances.length, 8 * 16)
    assert.ok(contacts(full).data.every(Number.isFinite))
    terrain.rocks.forEach((stone, i) => {
      const x = (stone.left + stone.right) / 2
      assert.ok(terrain.at(x, stone.z) > land.at(x, stone.z), `${shape} ${i} stands in the pool`)
      for (let k = 0; k < 16; k++) assert.ok(stone.crown[k] >= stone.under[k], `${shape} ${i} column ${k}`)
    })
  }
  for (const shape of r.rockShapes) {
    const { vertices, indices } = r.rockMesh(shape)
    assert.ok(vertices.every(Number.isFinite) && indices.every((i) => i < vertices.length / 8))
  }
})

test('no boulder floats in any scene, and the falls cover the middle of each', () => {
  const span = new Map()
  /** Left, right and lowest point of a mesh turned to a pose. */
  const box = ({ shape, yaw }) => {
    const key = shape + yaw
    if (!span.has(key)) {
      const { vertices: v } = r.rockMesh(shape), c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180), b = [9, -9, 9]
      for (let i = 0; i < v.length; i += 8) {
        const x = c * v[i] + s * v[i + 2]
        b[0] = Math.min(b[0], x)
        b[1] = Math.max(b[1], x)
        b[2] = Math.min(b[2], v[i + 1])
      }
      span.set(key, b)
    }
    return span.get(key)
  }
  let scenes = 0
  for (let n = 0; n < r.presets.length; n++) {
    const s = r.preset(n)
    if (r.rockProblem(s)) continue
    scenes++
    const falls = r.openFalls(s), across = falls(1.2).map((p) => p.x)
    for (const shape of r.boulderShapes) for (let turn = 0; turn < 4; turn++) r.places.forEach((_, i) => {
      const p = r.layPile(falls, pile({ [i]: rock(shape, turn) }))[i], [left, right, foot] = box(p), name = `${r.presets[n].name}, ${shape} ${i}`
      assert.ok(p.y + p.form[1] * p.size * foot < -.1, `${name} floats`)
      const middle = p.x + p.size * (left + right) / 2
      assert.ok(middle > Math.min(...across) && middle < Math.max(...across), `${name} is beside the falls`)
    })
  }
  assert.ok(scenes > 300, `${scenes} scenes take boulders`)
})

test('a boulder never rebuilds the land, and stays put under an LFO, a morph, in photos and on limited devices', () => {
  const s = withRocks(low), blown = Object.assign(Object.create(s), { lip: s.lip + .3, pour: s.pour + 1 })
  const key = (scene) => r.seatKey(r.seatRocks(scene)), home = key(s)
  assert.equal(key(blown), home)
  assert.equal(r.seatRocks(blown), r.seatRocks(s), 'the next frame of a scene lays nothing again')
  // They lie under the average flow, whatever shuts it off for a moment.
  for (const valve of [{ pulse: 100 }, { sputter: 100 }, { sputter: 100, sputterHz: 4, sputterDuty: 90 }]) {
    assert.equal(key({ ...s, ...valve }), home, JSON.stringify(valve))
    assert.deepEqual(contacts({ ...s, ...valve }).strikes, contacts(s).strikes, JSON.stringify(valve))
  }
  assert.notEqual(key(Object.assign(Object.create(s), { rocks: r.writeRocks(pile({ 1: rock('Dome') })) })), home, 'another pile in the same scene')
  // A morph moves the water of both sides, and each keeps its own boulders where they are.
  const to = { ...withRocks({ 1: rock('Dome') }), lip: s.lip + .3, wind: s.wind + 1 }
  assert.notEqual(key({ ...s, lip: to.lip, wind: to.wind }), home, 'this water would move a boulder')
  const between = r.morph(s, to, .5, false), [a, b] = r.pairedMorph(s, to).at(.5, true, .36)
  assert.notEqual(between.lip, s.lip)
  assert.equal(key(between), home)
  assert.equal(key(r.draftFrame(between)), home)
  assert.equal(key(a), home)
  assert.equal(key(b), key(to))
  // Photos and film read a flat copy of the live scene.
  const routed = { ...s, routes: { wind: 1, lip: 1 }, depthA: 100 }, sim = new r.Simulation()
  sim.signalTime = 1.3
  const live = r.liveSettings(routed, sim)
  assert.notEqual(live.wind, routed.wind)
  assert.equal(key(live), home)
  // A device limit copies the scene that is already moving.
  const budget = new r.DeviceBudget()
  budget.limits = { ...r.unrestricted, quality: 'Low' }
  const limited = budget.render(r.draftFrame(live))
  assert.equal(limited.quality, 'Low')
  assert.equal(key(limited), home)
  // A blend that is kept becomes a scene of its own, like the same values loaded from a file.
  const kept = r.keepBlend(r.morph(s, to, .5, false))
  assert.equal(key(kept), key({ ...kept }))
  assert.equal(r.fieldKey(s), r.fieldKey(scene))
  assert.equal(r.bedKey(s), r.bedKey(scene))
  assert.equal(r.seatKey(r.seatRocks(scene)), '')
})

test('scenes that cannot use boulders say why and leave them out', () => {
  const s = withRocks(low), said = new Set()
  assert.equal(r.rockProblem(s), '')
  for (const patch of [{ riverEnabled: true }, { hardFloor: true }, { fallDirection: 0 }, { waterfallShape: 'Victoria' }, { space: 'Torus' }]) {
    assert.ok(r.rockBlocked({ ...s, ...patch }), JSON.stringify(patch))
    said.add(r.rockBlocked({ ...s, ...patch }))
    assert.deepEqual(r.seatRocks({ ...s, ...patch }), [])
  }
  said.add(r.rockProblem({ ...s, freeze: 100 }))
  const half = r.presets.findIndex((_, i) => r.rockProblem(r.preset(i)).includes('half water'))
  assert.ok(half >= 0)
  said.add(r.rockProblem(r.preset(half)))
  assert.equal(said.size, 7)
  for (const text of said) assert.match(text, /^[A-Z].*\.$/)
})

test('the app hears which boulders are wet', () => {
  const s = { ...withRocks({ 0: rock(), 6: rock('Tooth') }), rockSpray: 0 }, { terrain } = placed(s), viewer = new r.RockViewer()
  const view = viewer.read(s, terrain, falling)
  assert.ok(view.wet.length === 2 && view.wet.every((n) => n > .5) && view.taken > .1)
  assert.equal(viewer.read(s, terrain, falling), view)
  assert.equal(viewer.read({ ...s, hardFloor: true }, terrain, falling).wet.length, 0)
})

test('a change of flow sends the placed rocks to the shader too', () => {
  const s = withRocks({ 0: rock(), 6: rock('Tooth') }), { terrain } = placed(s)
  globalThis.GPUBufferUsage ??= { STORAGE: 128, COPY_DST: 8 }
  // Some worlds have no ledges of their own, and so no face.
  for (const world of [terrain, { rocks: terrain.rocks }]) {
    const contact = new r.RockContact(), copy = new Float32Array(contact.data.length)
    const gpu = new r.RockSpray({
      createBuffer: () => ({ destroy() {} }),
      queue: { writeBuffer: (_, start, data, offset = 0, count = data.length - offset) => copy.set(data.subarray(offset, offset + count), start / 4) },
    })
    for (const next of [s, { ...s, lip: s.lip - .05 }, { ...s, rockSpray: .5 }]) {
      contact.update(next, world, falling)
      assert.ok(gpu.update(next, world, falling))
      assert.deepEqual(copy, contact.data)
    }
  }
})

test('a flood wets the boulders with the banks, and compiles both ahead of the frame', async () => {
  const s = withRocks(low), flooded = { ...s, floodEnabled: true, floodBase: .4 }
  const { device, maps, output, renderer, rig, sim } = setup(s)
  const draw = (settings) => renderer.render(output, rig, sim, settings, 0)
  draw(s)
  const early = [], late = [], { createRenderPipeline, createRenderPipelineAsync } = device
  const stones = (list) => list.filter((spec) => spec.fragment?.entryPoint === 'placedStoneFS').map((spec) => spec.fragment.constants)
  device.createRenderPipelineAsync = (spec) => (early.push(spec), createRenderPipelineAsync(spec))
  device.createRenderPipeline = (spec) => (late.push(spec), createRenderPipeline(spec))
  try {
    draw(flooded)
    assert.equal(renderer.growing, true, 'a paused scene draws again once the rock is wet')
    await renderer.looks.pending
    assert.equal(renderer.growing, false)
    draw(flooded)
    assert.deepEqual(stones(early), [{ flooding: 1 }])
    assert.deepEqual(late.map((spec) => spec.fragment?.entryPoint), [])
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})
