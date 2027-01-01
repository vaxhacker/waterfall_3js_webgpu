import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fieldHorses } from '../build/horse/field.mjs'
import { test } from 'node:test'
import { build } from 'esbuild'
import { poses, stride, walk } from '../build/horse/poses.mjs'
import { build as horse } from '../build/horse/model.mjs'
import { render } from '../build/horse/finish.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './packages/waterfall-core/src/ui/ranch/herd'
      export * from './packages/waterfall-core/src/ui/ranch/paddock'
      export * from './packages/waterfall-core/src/sim/placed-horses'
      export * from './packages/waterfall-core/src/gpu/horse-sites'
      export * from './packages/waterfall-core/src/gpu/horse-herd'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export * from './packages/waterfall-core/src/ui/study/measure'
      export { default as studies } from './packages/waterfall-core/src/ui/ranch/guides.json'
      export { findApps, familyOf } from './packages/waterfall-core/src/ui/app-directory'
    `,
  },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.webp': 'empty' },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('the Scene menu finds the ranch by subject or by name', () => {
  assert.equal(m.familyOf('heydude'), 'Scene')
  for (const query of ['horses', 'hey dude', 'muzzle', 'ranch']) assert.ok(m.findApps(query).ids.includes('heydude'))
})

test('every printed pose has measurable arcs in the same uncropped frame', () => {
  assert.equal(poses.length, 15)
  assert.equal(m.herd.length, poses.length)
  assert.equal(m.studies.length, poses.length)
  assert.equal(m.studies.flat().length, 95)
  for (const studies of m.studies) {
    assert.ok(studies.length)
    for (const { points, labels } of studies) {
      assert.equal(labels.length, 3)
      const measurement = m.measure(points)
      const { arc, degrees, p } = measurement
      assert.ok(degrees > 0 && degrees < 180)
      assert.ok(Math.abs(Math.abs(arc.span) + 2 * degrees * Math.PI / 180 - 2 * Math.PI) < 1e-6)
      const crop = m.detailFrame(measurement)
      for (const { x, y } of p) {
        const distance = Math.hypot(x - arc.center.x, y - arc.center.y)
        assert.ok(Math.abs(distance - arc.r) < .001)
        const u = x * crop.scale - crop.x, v = y * crop.scale - crop.y
        assert.ok(u >= 0 && u <= 1000 && v >= 0 && v <= 1000 / 1.5, JSON.stringify(points))
      }
    }
  }
  assert.equal(m.measure([[0, 0], [1, 1], [2, 2]]).arc, null)
})

test('the three transports cover their own sheet cells and never cross into another track', () => {
  const cells = (i) => [...new Set(m.motion[i].frames)]
  assert.equal(stride.length, 45)
  assert.deepEqual([...cells(1), ...cells(0), ...cells(10)], Array.from({ length: 66 }, (_, i) => i))
  assert.deepEqual(stride[15].pts, poses[1].pts)
})

test('the walk alternates sides with no sliding or flight during support', () => {
  for (const { pts, support } of stride) {
    assert.ok(support.filter(Boolean).length >= 2)
    for (let i = 0; i < 4; i++) assert.equal(pts[i * 3 + 2][1] === 631, support[i])
  }
  const a = walk(.01), b = walk(.51)
  assert.deepEqual(a.support, [b.support[1], b.support[0], b.support[3], b.support[2]])
  const delta = walk(.02)
  for (const leg of [0, 1, 2]) {
    const toe = leg * 3 + 2
    assert.ok(Math.abs(a.pts[toe][0] - delta.pts[toe][0] - 4) < .0001)
  }
})

test('the rig produces a shaded frame, a blinking eye and a separate muzzle without external data', () => {
  for (const i of [1, 10, 11]) {
    const rig = horse(poses[i])
    assert.equal(rig.feet.length, 4)
    assert.ok(rig.surfaces.some(surface => surface.name === 'head'))
    const { rgba } = render(rig, 144, 96)
    assert.ok(rgba.some((n, j) => j % 4 === 3 && n === 255))
    if (i === 10) {
      const closed = horse({ ...poses[i], t: 1.35 })
      assert.ok(closed.blink < rig.blink)
      assert.notDeepEqual(render(closed, 144, 96).rgba, rgba)
    }
  }
})

const bay = { coat: 'Bay', stance: 'Standing', x: 3, z: 2, heading: 90 }

test('the scene saves centimetres, turn, coat, pose and stable slot, and rejects malformed herds', () => {
  const horse = { ...bay, x: -3.217, heading: -90, stance: 'Grazing', coat: 'Palomino' }
  const text = m.writeHorses([null, horse, null])
  assert.deepEqual(m.readHorses(text)[1], { ...horse, x: -3.22, heading: 270 })
  assert.equal(m.writeHorses(m.readHorses(text)), text)
  assert.equal(m.writeHorses(m.readHorses('')), '')
  for (const value of [null, '1', '1AAAAAA', text + 'A', '1!!!!!!!!!!!!', text.slice(0, -1) + '_']) {
    assert.throws(() => m.readHorses(value))
  }
  assert.throws(() => m.writeHorses(Array(7).fill(bay)))
})

test('standing and grazing meshes match the authored rig, have valid indices and face the saved direction', async () => {
  assert.deepEqual(fieldHorses(), readFileSync('packages/waterfall-core/src/materials/horses.bin'))
  await m.loadHorses()
  const land = { ground: () => 0 }
  for (const stance of m.stances) {
    const horse = { ...bay, stance, slot: 0, x: 0, y: 0, z: 0 }
    const { vertices, indices } = m.horseMesh([horse], land)
    assert.ok(vertices.length > 8000 && vertices.every(Number.isFinite))
    assert.ok(indices.length > 3000 && indices.length % 3 === 0 && indices.every(i => i < vertices.length / 8))
    const turned = m.horseMesh([{ ...horse, heading: 0 }], land).vertices
    for (let at = 0; at < vertices.length; at += 8) {
      assert.ok(Math.abs(vertices[at] - turned[at + 2]) < 1e-5)
      assert.ok(Math.abs(vertices[at + 2] + turned[at]) < 1e-5)
    }
  }
})

test('a dry bank supports six horses with stable spacing and rejects hazards and steep slopes', () => {
  const land = { ground: () => .1, water: 0, splash: { left: -1, right: 1, front: -1 }, clear: () => true }
  const stand = (where, others = [], changes = {}) => m.standHorse({ ...land, ...changes }, where, 0, others, 0)
  assert.ok(stand(bay))
  assert.equal(stand(bay, [bay]), undefined)
  assert.equal(stand({ ...bay, x: 0, z: -2 }), undefined)
  assert.equal(stand(bay, [], { ground: () => -.1 }), undefined)
  assert.equal(stand(bay, [], { clear: () => false }), undefined)
  assert.equal(stand(bay, [], { ground: x => x / 2 }), undefined)
  const six = m.writeHorses(Array.from({length: 6}, (_,i) => ({ ...bay, x: -5 + i * 2 })))
  assert.equal(m.horsesOn(land, six).length, 6)
})

test('in-app marks, drag, turn, remove and the renderer agree on a saved scene', async () => {
  const { m: sim, setup } = await import('./gpu-commands.mjs')
  const s = sim.preset(sim.presets.findIndex(p => p.name === 'Golden Hour'))
  const terrain = sim.landscapes.read(s).terrain
  const pen = horses => m.paddockOf({ ...s, horses }, terrain)
  const empty = pen('')
  assert.ok(empty.offer.sites.length >= 2)
  const added = empty.add(bay, empty.offer)
  const first = pen(added.text)
  assert.equal(first.offer, empty.offer)
  assert.equal(first.count, 1)
  const next = first.free(added.slot, first.offer)[0]
  const held = first.hold(added.slot, first.offer)
  const moved = pen(held.to(next).text)
  assert.ok(Math.hypot(moved.all[0].x - next.x, moved.all[0].z - next.z) < .65)
  assert.equal(moved.remove(added.slot), '')
  const turned = held.face(held.heading + 5.625) ?? held.face(held.heading - 5.625)
  assert.notEqual(pen(turned).heading(added.slot), held.heading)
  const two = first.add({ ...bay, coat: 'Grey' }, first.offer)
  assert.equal(pen(two.text).count, 2)
  assert.equal(pen(two.text).remove(two.slot), added.text)
  const scene = m.validateSettings({ ...s, horses: two.text, shadows: true })
  assert.deepEqual(m.horsesOn(m.pasture(scene, terrain), scene.horses), pen(two.text).all)
  const { renderer, device, output, rig, sim: world } = setup(scene)
  const frame = horses => {
    device.log.draws.length = 0
    renderer.render(output, rig, world, { ...scene, horses }, 0)
    return device.log.draws.filter(([vs]) => vs === 'horseVS' || vs === 'horseSun')
  }
  const draws = frame(two.text)
  assert.ok(draws.some(([vs]) => vs === 'horseSun'))
  assert.ok(draws.some(([,fs]) => fs === 'horseFS'))
  assert.ok(draws.every(([, , count]) => count > 0 && count === draws[0][2]))
  assert.deepEqual(frame(''), [])
  renderer.destroy()
})
