import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deflateSync, inflateSync } from 'node:zlib'
import { build } from 'esbuild'
import { shaderProof } from './shader-proof.mjs'
import { withParts } from './wgsl-parts.mjs'
import { deviceForAudit, m, setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { placeRocks } from './src/gpu/placed-rocks'
      export { RockSpray } from './src/gpu/rock-spray'
      export { contactLanes, RockContact, strikesRock } from './src/sim/rock-contact'
      export { seatRocks } from './src/sim/rock-seat'
      export { readDocument } from './src/sim/shared-document'
      export { settingLocations } from './src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { contactLanes, placeRocks, RockContact, RockSpray, readDocument, seatRocks, settingLocations, strikesRock } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

// Every scene that strikes rock: its highest hit in meters and how many lanes land.
const scenes = [
  ['Miners Falls', 1.3, 15],
  ['Jog Falls', 2.52, 14], ['Jade Monsoon', 1.28, 8], ['The Gilded Shoal', 2.63, 13], ['Milkweed at Noon', 2.9, 13],
  ['Bản Giốc–Detian Falls', 2.08, 7], ['Through the Ferns', 1.4, 8], ['Death Valley · Badwater Break', 2.78, 12],
  ['The Five-Second Rule', 1.2, 26], ['Straight Down the Green Wall', .84, 33],
  ['Step Back, Please', 2.57, 27], ['The Stone Says No', 1.05, 16],
  ['A Penny for the River', 1.9, 28], ['Still Polishing', 1.9, 28],
  ['Water Supply, Oxygen, One Gold Visor', 1.32, 4],
]
const indexOf = (name) => m.presets.findIndex((p) => p.name === name)
const height = (t) => 6.48 * (1 - t * t)

/** A scene's rock and the water falling past it. */
function water(name) {
  const s = { ...m.preset(indexOf(name)) }
  const land = m.landscapes.read(s).terrain
  // The renderer seats placed rocks on the land before the falls strike them.
  const terrain = s.rocks ? placeRocks(seatRocks(s), land).terrain : land
  const transit = (flow) => {
    const falling = new m.CascadeTransit()
    falling.profile.fill(m.riverFlow({ ...s, flow }))
    return falling
  }
  return { s, terrain, transit }
}
/** Lanes that land, with their height and strength. */
const landings = ({ lanes }) => Array.from({ length: contactLanes }, (_, i) => i)
  .filter((i) => lanes[4 * i + 1] > .05)
  .map((lane) => ({ lane, y: height(lanes[4 * lane]), cover: lanes[4 * lane + 1] }))

test('the scenes strike the rocks that stand under their falls', () => {
  assert.deepEqual(m.presets.filter((_, i) => m.preset(i).rockSpray > 0).map((p) => p.name).sort(),
    scenes.map(([name]) => name).sort())
  for (const [name, top, count] of scenes) {
    const { s, terrain, transit } = water(name)
    const contact = new RockContact(), again = new RockContact()
    const falling = transit(s.flow)
    contact.update(s, terrain, falling)
    assert.equal(contact.active, true, name)
    const found = landings(contact)
    assert.ok(Math.abs(found.length - count) <= 1, `${name} lands ${found.length} lanes`)
    assert.ok(Math.abs(Math.max(...found.map((l) => l.y)) - top) < .08, `${name} ${Math.max(...found.map((l) => l.y))}`)
    assert.ok(contact.data.every(Number.isFinite), name)
    for (let k = 0; k < contact.lanes.length; k += 4) {
      if (!contact.lanes[k + 1]) assert.equal(contact.runs[k], 0, name + ' dry lane ' + k / 4)
    }
    again.update({ ...s }, terrain, falling)
    assert.deepEqual(again.data, contact.data, name + ' repeats')
    // Looking again with nothing changed is not a new contact.
    contact.update(s, terrain, falling)
    assert.equal(contact.revision, 1)
  }
})

test('Gold Visor throws spray off the visible shoulder of the left rock', () => {
  const { s, terrain, transit } = water('Water Supply, Oxygen, One Gold Visor')
  const contact = new RockContact()
  contact.update(s, terrain, transit(s.flow))
  // A hit on the back slope throws droplets away from the opening camera.
  const shoulder = landings(contact).filter(({ lane, y, cover }) =>
    lane < contactLanes / 4 && y > 1 && cover > .75 && contact.lanes[4 * lane + 3] > 0 &&
    contact.runs[4 * lane] > .1 && contact.runs[4 * lane + 2] < 1)
  assert.ok(shoulder.length >= 2, 'water should run off the front of the rock into the pool')
  assert.ok(contact.data[0] > 0 && s.spray > 0)
})

test('water that lands on rock never climbs the next rock to reach the pool', () => {
  // At the right bank of this scene the falls land in front of a second, higher rock.
  // They used to run up it and end as a white post in the pool behind.
  const { s, terrain, transit } = water('Milkweed at Noon'), contact = new RockContact()
  contact.update(s, terrain, transit(s.flow))
  const right = landings(contact).filter(({ lane }) => lane > contactLanes / 2)
  assert.ok(right.length > 5)
  for (const { lane } of right) assert.ok(contact.runs[4 * lane] < .6, `lane ${lane} runs ${contact.runs[4 * lane]} m`)
})

test('modulating spray leaves terrain and contacts in place, including across bypass', () => {
  const { s, terrain, transit } = water('Jog Falls')
  const falling = transit(s.flow), contact = new RockContact()
  contact.update(s, terrain, falling)
  const changed = { ...s, rockSpray: .375 }
  contact.update(changed, terrain, falling)
  assert.equal(contact.data[0], changed.rockSpray)
  assert.equal(contact.revision, 1)
  const writes = [], copy = new Float32Array(contact.data.length)
  const gpu = new RockSpray({
    createBuffer: () => ({ destroy() {} }),
    queue: { writeBuffer(_, start, data, offset = 0, count = data.length - offset) {
      copy.set(data.subarray(offset, offset + count), start / data.BYTES_PER_ELEMENT)
      writes.push(count * data.BYTES_PER_ELEMENT)
    } },
  })
  const draw = (settings, ground = terrain) => {
    contact.update(settings, ground, falling)
    assert.equal(gpu.update(settings, ground, falling), contact.active)
    if (contact.active) assert.deepEqual(copy, contact.data)
  }
  draw(s)
  draw(s)
  draw({ ...s, rockSpray: 0 })
  draw(changed)
  const narrower = { ...changed, lip: s.lip - .01 }
  draw(narrower)
  const other = Object.assign(Object.create(terrain), { face: terrain.face.slice() })
  other.face[0] += .04
  draw(narrower, other)
  gpu.destroy()
  assert.deepEqual(writes, [contact.data.byteLength, 4, 4, contact.drape.byteOffset, contact.data.byteLength])
})

test('one percent of flow never moves the spray by more than a small step', () => {
  for (const [name] of scenes) {
    const { s, terrain, transit } = water(name)
    const contact = new RockContact()
    let before
    for (let k = 80; k <= 120; k++) {
      const flow = s.flow * k / 100
      contact.update({ ...s, flow }, terrain, transit(flow))
      const strength = landings(contact).reduce((sum, l) => sum + l.cover, 0) / contactLanes
      if (before !== undefined) assert.ok(Math.abs(strength - before) < .08, `${name} at ${k}%: ${before} to ${strength}`)
      before = strength
    }
  }
})

test('rock beside the water is a wall, not a landing', () => {
  const { s, terrain, transit } = water('Jog Falls')
  const raised = Object.assign(Object.create(terrain), { face: terrain.face.map((y) => y > .5 ? y + 3 : y) })
  const contact = new RockContact()
  contact.update(s, raised, transit(s.flow))
  assert.ok([...contact.lanes].some((v, i) => i % 4 === 0 && v > 0), 'the water still meets the wall')
  assert.deepEqual(landings(contact).filter((l) => l.y > .6), [])
})

test('the banks stop the water without rock spray, also under a river and the power station', () => {
  for (const name of ['Orchid Gate', 'Pocketful of Sun', 'Coral Interval', 'Rhine Falls', 'The Choir below the Dam']) {
    const { s, terrain, transit } = water(name)
    assert.equal(s.rockSpray, 0, name)
    const contact = new RockContact()
    contact.update(s, terrain, transit(s.flow))
    assert.equal(contact.active, true, name)
    assert.equal(strikesRock(s, terrain), true, name)
  }
  // Its falls touch rock only down in the foam.
  const { s, terrain } = water(m.presets[0].name)
  assert.equal(strikesRock(s, terrain), false)
  assert.equal(strikesRock({ ...s, rockSpray: 1 }, terrain), true)
})

test('the lane beside a rock rises with it, and water in a dip does not climb the next rock', () => {
  const { s, terrain, transit } = water('What the Ice Was Keeping'), contact = new RockContact()
  contact.update(s, terrain, transit(s.flow))
  const cover = (lane) => contact.lanes[4 * lane + 1], lift = (lane) => contact.runs[4 * lane + 1]
  const first = Array.from({ length: contactLanes }, (_, i) => i).findIndex((i) => i > 16 && cover(i) > .5)
  assert.equal(lift(first), 1)
  assert.ok(cover(first - 1) < .01)
  assert.equal(lift(first - 1), 1)
  assert.equal(lift(first - 2), 0)
  // Above 1 the water ends that much earlier on its way. A long slide alone gives 1.67 at most.
  assert.ok(Array.from({ length: contactLanes }, (_, i) => contact.runs[4 * i + 2]).some((end) => end > 2))
})

test('a placed rock stays bare without rock spray', () => {
  const { s, terrain, transit } = water('The Five-Second Rule')
  const contact = new RockContact()
  contact.update({ ...s, rockSpray: 0 }, terrain, transit(s.flow))
  assert.ok(contact.placed.every((v) => v === 0))
  contact.update(s, terrain, transit(s.flow))
  assert.ok(contact.placed.some((v) => v !== 0))
})

test('rock spray stays off where the falls cannot strike rock', () => {
  const { s, terrain, transit } = water('Jog Falls')
  const contact = new RockContact(), falling = transit(s.flow)
  for (const change of [{ hardFloor: true }, { fallDirection: -1 },
    { waterfallShape: 'Horseshoe' }, { freeze: 100 }]) {
    contact.update({ ...s, ...change }, terrain, falling)
    assert.equal(contact.active, false, JSON.stringify(change))
  }
  contact.update(s, terrain, falling)
  assert.equal(contact.active, true, 'and comes back')
})

test('only a scene whose falls strike rock compiles that, and has it for its first frame', async () => {
  const opened = async (index) => {
    const device = deviceForAudit(), built = [], buffers = []
    const { createRenderPipelineAsync, createBuffer } = device
    device.createRenderPipelineAsync = (spec) => (built.push(spec), createRenderPipelineAsync(spec))
    device.createBuffer = (spec) => (buffers.push(spec), createBuffer(spec))
    const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
    const output = device.createTexture({ size: [960, 540], format: 'bgra8unorm' })
    const s = m.preset(index), renderer = await m.Renderer.overlap(device, 'bgra8unorm')(maps, s)
    const late = [], { createRenderPipeline } = device
    device.createRenderPipeline = (spec) => (late.push(spec.label), createRenderPipeline(spec))
    const sim = new m.Simulation(), rig = new m.CameraRig()
    rig.frame(s)
    sim.terrain = renderer.terrain
    rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
    renderer.render(output, rig, sim, s, 0)
    renderer.destroy()
    // A rock someone placed has a shader of its own.
    const spray = ['Rock spray', 'Falls on a placed rock']
    return { late, struck: built.filter((p) => spray.includes(p.vertex.module.label)).length,
      field: buffers.filter((b) => b.label === 'Rock under the falls') }
  }
  const plain = await opened(0)
  assert.equal(plain.struck, 0)
  for (const name of [...scenes.map(([name]) => name), 'Orchid Gate', 'Rhine Falls']) {
    const { late, struck, field } = await opened(indexOf(name))
    assert.deepEqual(late, [], name + ' builds nothing inside its first frame')
    assert.ok(struck >= 2, name)
    assert.equal(field.length, 1)
    assert.ok(field[0].size <= 130_000)
  }
})

// What this app wrote before rock spray existed: the same text without the setting.
const before = (text) => {
  const data = JSON.parse(text)
  delete data.settings.rockSpray
  return JSON.stringify(data)
}
const saved = (settings, index) => {
  const rig = new m.CameraRig()
  rig.frame(settings)
  return m.sceneJSON(settings, rig, new m.Simulation(), index)
}
const unpack = (url) => JSON.parse(inflateSync(Buffer.from(new URL(url).hash.replace(/^#\w+=1\./, ''), 'base64url')))
const pack = (kind, data) => `#${kind}=1.` + deflateSync(JSON.stringify(data)).toString('base64url')

test('files, links and tours made earlier keep the old look and the same bytes', async () => {
  const site = 'https://example.org/'
  for (const name of [...scenes.map(([scene]) => scene), m.presets[0].name]) {
    const index = indexOf(name)
    for (const change of [{}, { flow: 7.25 }]) {
      const old = before(saved({ ...m.preset(index), ...change }, index))
      const restored = m.restoreScene(old, new m.CameraRig(), new m.Simulation())
      assert.equal(restored.settings.rockSpray, 0, name)
      assert.equal(saved(restored.settings, index), old, name + ' writes the same file')
      const link = await m.shareURL(old, site)
      const opened = await m.readShare(new URL(link).hash)
      assert.equal(JSON.parse(opened).settings.rockSpray ?? 0, 0, name)
      assert.equal(await m.shareURL(opened, site), link, name + ' writes the same link')
      assert.ok(!JSON.stringify(unpack(link)).includes('rockSpray'), name + ' leaves unused settings out')
      const tour = { name: 'Old', loop: true, cues: [
        { scene: name, hold: 6, mode: 'Cut', out: 0, in: 0, settings: { ...m.preset(index), ...change, rockSpray: 0 } },
        { scene: name, hold: 6, mode: 'Cut', out: 0, in: 0 },
      ] }
      const tourLink = await m.tourURL(tour, site)
      const cues = (await m.readTour(pack('tour', unpack(tourLink)))).cues
      if (cues[0].settings) assert.equal(cues[0].settings.rockSpray ?? 0, 0, name)
      assert.equal(await m.tourURL(await m.readTour(new URL(tourLink).hash), site), tourLink)
    }
  }
})

test('a scene saved with rock spray keeps it', async () => {
  const index = indexOf('Jog Falls')
  for (const [at, rockSpray] of [[index, 1], [index, 0], [index, .4], [0, 1.5]]) {
    const text = saved({ ...m.preset(at), rockSpray }, at)
    assert.equal(m.restoreScene(text, new m.CameraRig(), new m.Simulation()).settings.rockSpray, rockSpray)
    const shared = await m.readShare(new URL(await m.shareURL(text, 'https://example.org/')).hash)
    assert.equal(JSON.parse(shared).settings.rockSpray ?? 0, rockSpray)
    assert.equal(readDocument(text).scene.changed, rockSpray !== m.preset(at).rockSpray)
  }
})

test('Rock spray sits beside Return spray in Explorer', () => {
  const dials = settingLocations['Fluid › Whitewater › Rebound spray'].split(' ')
  assert.equal(dials[dials.indexOf('toeLift') + 1], 'rockSpray')
})

if (process.env.CASCADE_DAWN)
  test('the last dry lane moves only where the rock reaches over it, and keeps its lighting, on the GPU', async () => {
    // A flat ledge at y=0. The penultimate lane hits it, the outer one
    // misses it. Without lift even a nonzero runoff leaves it alone. With the
    // lift that rock-contact.ts gives the lane beside a wet one, it rises out of
    // the ledge where it would be inside, never slides, and stays put above it.
    const code = await withParts(`
      fn sat(x:f32)->f32 {return clamp(x,0.,1.);}
      struct Ribbon { source:vec3f, coords:vec3f, world:vec3f }
      struct View { cliffSurface:vec4f }
      var<private> g:View;
      @group(0) @binding(0) var<storage,read_write> floorField:array<vec4f>;
      @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u) {
        if(id.x!=0u){return;}
        floorField[0]=vec4f(1.);
        floorField[32]=vec4f(.3,1.,0.,0.);
        floorField[33]=vec4f(.3,0.,0.,0.);
        floorField[65]=vec4f(1.,1.,0.,0.);
        floorField[66]=vec4f(1.,0.,0.,0.);
        let p=vec3f(-4.,-.5,-4.5);
        let own=vec3f(1.,0.,0.);
        let alone=rockDrape(p,.5,1.,0.);
        let wet=rockDrape(p,.46875,1.,0.);
        floorField[66]=vec4f(0.,1.,0.,0.);
        let beside=rockDrape(p,.5,1.,0.);
        let above=vec3f(-4.,.5,-3.5);
        let clear=rockDrape(above,.5,1.,0.);
        let lit=rockNormal(Ribbon(vec3f(0.),vec3f(.5,0.,1.),p),own);
        // Reuse the same pipeline on a clear frame with stale contact data.
        g.cliffSurface.w=1.;
        let bypass=rockDrape(p,.46875,1.,0.);
        let normal=rockNormal(Ribbon(vec3f(0.),vec3f(.46875,0.,1.),p),own);
        floorField[2]=vec4f(length(bypass-p),length(normal-own),0.,0.);
        floorField[0]=vec4f(length(alone-p),length(lit-own),wet.y-p.y,wet.z-p.z);
        floorField[1]=vec4f(length(clear-above),beside.x-p.x,beside.y-p.y,beside.z-p.z);
      }`, 'rock-spray')
    const size = 1 + 2 * contactLanes + new RockContact().drape.length / 4
    const [offset, turn, lift, reach, over, aside, up, out, bypass, turnBack] = await shaderProof(process.env.CASCADE_DAWN, code, size, 1)
    assert.deepEqual([bypass, turnBack], [0, 0])
    assert.deepEqual([offset, turn, over, aside], [0, 0, 0, 0])
    assert.ok(lift > .3 && reach > 1, 'the neighboring lane rises and slides over the rock')
    // Straight up the face: height and depth change alike.
    assert.ok(up > .3 && Math.abs(up - out) < 1e-5, `the dry lane beside it rises without sliding: ${up} up, ${out} out`)
  })
