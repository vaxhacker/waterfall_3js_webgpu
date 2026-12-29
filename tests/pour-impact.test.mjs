import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const index = m.sceneIndex('Lunar Dub')
const lunar = m.preset(index)
const still = { ...lunar, pourLocked: false, swell: 0, ripple: 0, wind: 0 }
const advance = (sim, n, s = still) => {
  for (let i = 0; i < n; i++) sim.tick(s)
}

test('Lunar Dub raises crowns at all four landing sites and draws the returning spray', () => {
  const { sim, rig, device, renderer, s, maps, output } = setup(lunar)
  try {
    const draw = () => {
      device.log.draws.length = device.log.uniforms.length = 0
      renderer.render(output, rig, sim, m.renderSettings(s, sim), 0)
      return device.log.draws.some(([entry]) => entry === 'crownVS')
    }
    const frames = n => {
      for (let i = 0; i < n; ++i) {
        m.advanceLive(sim, 1 / 60, s)
        sim.impacts.length = 0
      }
    }
    frames(144)
    assert.ok(sim.bodies.length > 1000)
    assert.equal(draw(), false)
    frames(32)
    assert.equal(draw(), true)
    const calls = device.log.draws.map(([entry]) => entry)
    assert.ok(calls.indexOf('poolVS') >= 0)
    assert.ok(calls.lastIndexOf('crownVS') > calls.indexOf('poolVS'), 'the mirror pool covered the crown')
    assert.ok(calls.lastIndexOf('crownVS') < calls.indexOf('bodiesVS'))
    const main = device.log.uniforms.find(u => u.length === globalsLength && !readGlobal(u, 'detail')[2])
    const sites = []
    for (let j = 0; j < 32; j += 4) {
      const [x, z, time, size] = sim.rings.subarray(j, j + 4)
      if (!size) continue
      assert.ok(sim.time - time > .1 && size < .5)
      assert.ok(Math.hypot(x - s.pourX, z - s.pourZ) > 1)
      assert.ok(sites.every(([a, b]) => Math.hypot(x - a, z - b) > 1))
      sites.push([x, z])
    }
    assert.equal(sites.length, 4)
    assert.deepEqual(readGlobal(main, 'rings'), [...sim.rings])
    assert.ok(sim.bodies.some(b => !b.poured && b.v.y > 0 && b.p.y > .05))
    assert.ok(device.log.draws.some(([entry, , , count]) => entry === 'bodiesVS' && count === sim.bodies.length))
    assert.ok(sim.touchPool(0, 4, s))
    const tap = sim.time
    frames(96)
    assert.ok(sim.rings.some((size, i) => i % 4 === 3 && size === 1 && Math.abs(sim.rings[i - 1] - tap) < 1e-5))
    assert.ok(sim.rings.some((size, i) => i % 4 === 3 && size && sim.rings[i - 1] > tap + 1))
    assert.ok(sim.bodies.length < 2200)
    advance(sim, 540, { ...s, pourLocked: false })
    assert.equal(sim.bodies.length, 0)
    assert.equal(draw(), false)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('all five manual nozzles raise crowns in ordinary water after release', () => {
  const water = m.preset(m.sceneIndex('Palm Spring'))
  const { vertices, solidCount } = m.landscape(water)
  const terrain = new m.Terrain(vertices, solidCount, water.basin, water.depth)
  const widths = { Stream: .06, Fan: .65, Shower: .52, Helix: .34, Fountain: .22 }
  for (const [nozzle, pourWidth] of Object.entries(widths)) {
    const sim = new m.Simulation()
    sim.terrain = terrain
    const s = {
      ...water, nozzle, pourWidth, pourHeight: 2.4, pourSpeed: 3.6, pourJets: 4,
      pourSpin: .25, pourWobble: .03, pourSpread: nozzle === 'Fan' ? 22 : 3, pourLocked: false,
    }
    sim.beginPour(new Vector3(0, 0, 4), s)
    advance(sim, 12, s)
    sim.pourAt = null
    assert.equal(sim.wakeSnapshot(), undefined, nozzle)
    advance(sim, nozzle === 'Fountain' ? 150 : 52, s)
    assert.ok(sim.wakeSnapshot()?.poured, nozzle)
    assert.ok(sim.bodies.some(b => !b.poured && b.v.y > 0), nozzle)
  }
})

// Release Pour before contact. Place one real nozzle parcel one tick above
// the pool so no other jet, terrain or display step can cause the splash.
function parcel(sim, x = 1, z = 4) {
  const start = sim.bodies.length
  sim.beginPour(new Vector3(x, 0, z), still)
  sim.pourAt = null
  const b = sim.bodies[start]
  sim.bodies.length = start + 1
  b.radius = .08
  b.p.set(x, .006, z)
  b.v.set(0, -3.4, 0)
  return b
}

test('one pour contact gives one pressure pulse and one sensor event, with no chain of new crowns', () => {
  const sim = new m.Simulation()
  const sensors = []
  sim.waterInput = { sampleWater() {}, impact(_, key) { sensors.push(key) } }
  const parent = parcel(sim)
  assert.ok(parent.poured)
  sim.tick(still)
  assert.deepEqual(sensors, ['senseDrops'])
  assert.equal(sim.impacts.length, 1)
  assert.equal(sim.impacts[0].strength, -parent.v.y * parent.radius * 1.4)
  const ring = sim.rings.slice()
  assert.ok(ring[3] > 0)
  const n = sim.bodies.length
  assert.ok(n > 0 && n <= 8)
  assert.ok(sim.bodies.every(b => !b.poured && b.radius < parent.radius && b.v.y > 0))
  assert.ok(sim.bodies.reduce((v, b) => v + b.radius ** 3, 0) < parent.radius ** 3)
  advance(sim, 180)
  assert.equal(sim.bodies.length, 0)
  assert.equal(sensors.length, n + 1)
  assert.deepEqual(sim.rings, ring)
})

test('weak, untagged, frozen, sandy, viscous and dry impacts do not launch liquid crowns', () => {
  for (const scenario of ['fine', 'slow', 'other', 'frozen', 'sand', 'syrup', 'ledge', 'hard floor', 'outside']) {
    const sim = new m.Simulation()
    const b = parcel(sim)
    const s = { ...still }
    if (scenario === 'fine') b.radius = .002
    if (scenario === 'slow') b.v.y = -.8
    if (scenario === 'other') delete b.poured
    if (scenario === 'frozen') s.freeze = 100
    if (scenario === 'sand') Object.assign(s, { liquid: 'Sand', sandRelease: 0 })
    if (scenario === 'syrup') Object.assign(s, { density: 1420, viscosity: 8500 })
    if (scenario === 'ledge') sim.terrain = { at: () => .1 }
    if (scenario === 'hard floor') s.hardFloor = true
    if (scenario === 'outside') b.p.x = s.basin
    sim.tick(s)
    assert.ok(!sim.wakeSnapshot(), scenario)
    if (scenario !== 'hard floor') assert.equal(sim.bodies.length, 0, scenario)
    if (['fine', 'slow', 'other'].includes(scenario)) assert.equal(sim.impacts.length, 1, scenario)
  }
})

test('clustered pours respect the eight shared wakes even with a full wave upload', () => {
  const sim = new m.Simulation()
  const quiet = { ...still, spray: 0 }
  for (let i = 0; i < 40; i++) parcel(sim)
  sim.tick(quiet)
  assert.equal(sim.impacts.length, m.MAX_IMPACTS)
  assert.equal(sim.bodies.length, 0)
  assert.equal(sim.rings.filter((v, i) => i % 4 === 3 && v > 0).length, 1)
  const first = sim.rings.slice(0, 4)
  for (let i = 0; i < 20; i++) parcel(sim, -8 + 1.6 * (i % 10), 1 + Math.floor(i / 10))
  sim.tick(quiet)
  assert.deepEqual(sim.rings.slice(0, 4), first)
  assert.equal(sim.rings.filter((v, i) => i % 4 === 3 && v > 0).length, 8)
  assert.ok(sim.touchPool(0, 4, quiet))
  const tap = sim.rings.slice(0, 4)
  advance(sim, 100, quiet)
  parcel(sim, 3, 6)
  sim.tick(quiet)
  assert.deepEqual(sim.rings.slice(0, 4), tap)
  assert.equal(sim.rings[4], 3)
  assert.equal(sim.rings[5], 6)
  assert.equal(sim.bodies.length, 0)
})

test('a full body pool still receives the wake without displacing any other drops', () => {
  const sim = new m.Simulation()
  const b = parcel(sim)
  while (sim.bodies.length < m.MAX_BODIES) {
    sim.bodies.push({ ...b, p: new Vector3(0, 3, 4), v: new Vector3() })
  }
  sim.tick(still)
  assert.ok(sim.rings[3] > 0)
  assert.equal(sim.bodies.length, m.MAX_BODIES - 1)
  assert.ok(sim.bodies.every(d => d.poured && d.p.y > 2))
})

test('in-flight pours and crown ownership survive photo forks, pause and scene files', () => {
  const sim = new m.Simulation()
  parcel(sim)
  sim.tick(still)
  parcel(sim, -2, 4)
  const camera = new m.CameraRig()
  camera.frame(still)
  const json = m.sceneJSON(still, camera, sim, index)
  const next = new m.Simulation()
  m.restoreScene(json, camera, next)
  const photo = sim.forkForPhoto()
  for (const copy of [next, photo]) {
    assert.deepEqual(copy.wakeSnapshot(), sim.wakeSnapshot())
    assert.ok(copy.bodies.at(-1).poured)
    copy.paused = true
    assert.equal(copy.advance(.1, still), 0)
    assert.deepEqual(copy.rings, sim.rings)
    copy.paused = false
    copy.tick(still)
  }
  sim.tick(still)
  assert.ok(sim.rings[7] > 0)
  assert.deepEqual(sim.wakeSnapshot(), next.wakeSnapshot())
  assert.deepEqual(sim.wakeSnapshot(), photo.wakeSnapshot())
  assert.deepEqual(sim.bodies, next.bodies)
  assert.deepEqual(sim.bodies, photo.bodies)
  for (const bad of [-1, 256, .25]) {
    const broken = JSON.parse(json)
    broken.physics.wakes.poured = bad
    assert.throws(() => m.restoreScene(JSON.stringify(broken), camera, next))
    assert.deepEqual(sim.wakeSnapshot(), next.wakeSnapshot())
  }
  const old = JSON.parse(json)
  delete old.physics.wakes.poured
  delete old.physics.bodies.at(-1).poured
  m.restoreScene(JSON.stringify(old), camera, next)
  next.tick(still)
  assert.equal(next.rings[7], 0)
  sim.clear()
  sim.touchPool(0, 4, still)
  assert.equal(sim.wakeSnapshot().poured, undefined)
})

test('a crown without airborne droplets is drawn once in the main view, behind the surface when submerged', () => {
  const { sim, rig, device, renderer, s, maps, output } = setup({
    ...still, reflection: 0, flow: 0, spray: 0, diveEnabled: true,
  })
  try {
    const draw = (crown, submerged) => {
      rig.dive.active = submerged
      rig.dive.immersion = Number(submerged)
      device.log.draws.length = 0
      renderer.render(output, rig, sim, { ...s, crown }, 0)
      return device.log.draws.map(([name]) => name).filter(name => name === 'poolVS' || name === 'crownVS')
    }
    parcel(sim)
    sim.tick(s)
    assert.equal(sim.bodies.length, 0)
    assert.deepEqual(draw(0, false), ['poolVS'])
    assert.deepEqual(draw(1, false), ['poolVS', 'crownVS'])
    assert.deepEqual(draw(1, true), ['crownVS', 'poolVS'])
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('pour timing and spray are independent of pressure uploads and leave the nozzle sequence intact', () => {
  const sim = new m.Simulation()
  const s = { ...still, pourLocked: true }
  advance(sim, 300, s)
  const slow = sim.forkForPhoto()
  const noSpray = sim.forkForPhoto()
  const quiet = { ...s, spray: 0 }
  for (let i = 1; i <= 160; ++i) {
    sim.tick(s)
    slow.tick(s)
    noSpray.tick(quiet)
    if (i % 2 === 0) sim.impacts.length = 0
    if (i % 10 === 0) slow.impacts.length = 0
  }
  assert.ok(sim.rings.some(Boolean))
  assert.deepEqual(sim.wakeSnapshot(), slow.wakeSnapshot())
  assert.deepEqual(sim.bodies, slow.bodies)
  const launch = state => state.bodies.filter(b => b.poured && b.age === m.STEP).map(b => b.radius).sort()
  assert.ok(launch(sim).length > 0)
  assert.deepEqual(launch(sim), launch(noSpray))
})
