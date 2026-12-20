import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Ray, Vector3 } from 'three'
import { m } from './gpu-commands.mjs'

const base = {
  ...m.defaults,
  orbCount: 1,
  orbX: 0,
  orbY: 3,
  orbZ: 2,
  orbRadius: 1,
  orbLead: 1,
  orbDrift: 0,
  orbPulse: 0,
  orbElastic: 0,
  orbOrbit: 0,
  orbCapture: 1,
  orbDrain: 1,
  orbPush: 1,
  orbSplash: 0,
  wind: 0,
}
const close = (a, b, t = 1e-6) => assert.ok(Math.abs(a - b) < t, `${a} differs from ${b}`)
const center = new Vector3(0, 3, 2)
const camera = new Vector3(0, 3, 10)
const approach = new Ray(camera, new Vector3(0, 0, -1))
const step = (sim, s, n) => {
  for (let i = 0; i < n; i++) sim.tick(s)
}
const drop = (p, v = new Vector3(0, -3, 0), r = 0.06) => ({
  kind: 'drop',
  p,
  v,
  radius: r,
  age: 0,
  skips: 0,
  angle: 0,
})

test('three placement buttons leave the optical finish intact and the river follows bends, banks and the shaped brink', () => {
  const group = m.sphereBank.groups.find((g) => g.title === 'Lip & river')
  assert.deepEqual(
    group.recipes.map((r) => r.name),
    ['Pool', 'Lip', 'River'],
  )
  for (const [index, { patch }] of group.recipes.entries()) {
    const s = m.applyPatch({ ...base, orbHue: 17, orbMirror: 0.8 }, patch)
    assert.equal(s.orbAnchor, index)
    assert.equal(s.orbHue, 17)
    assert.equal(s.orbMirror, 0.8)
    assert.equal(s.riverEnabled, index === 2)
  }
  for (const waterfallShape of ['Horseshoe', 'Fan', m.defaults.waterfallShape]) {
    for (const orbAcross of [-100, -50, 0, 32, 100]) {
      for (const orbAnchor of [1, 1.3, 2]) {
        const s = {
          ...base,
          waterfallShape,
          orbAnchor,
          orbAcross,
          orbAlong: 7,
          meander: 2.2,
          riverEnabled: true,
        }
        const a = m.sphereAnchor(s)
        const expected = m.riverPoint(s, (orbAnchor - 1) * 7, orbAcross * 0.005)
        close(a.x, expected.x)
        close(a.z, expected.z)
        close(a.y, expected.y + s.orbClear)
        const field = new m.SuspendedField()
        field.update(s, 0, true)
        close(field.data[m.headerLength], a.x)
        close(field.data[m.headerLength + 1], a.y)
        close(field.data[m.headerLength + 2], a.z)
      }
    }
  }
  const off = m.sphereAnchor({ ...base, orbAnchor: 2, riverEnabled: false })
  close(off.distance, 0)
  close(off.z, m.riverPoint(base, 0).z)
})

test('riding the river uses the same travel clock in the solver, pointer and render table, reversing continuously at either end', () => {
  const s = {
    ...base,
    orbAnchor: 2,
    riverEnabled: true,
    orbRide: 1,
    orbAlong: 4,
    riverLength: 12,
    orbClear: 2.6,
  }
  const sim = new m.Simulation()
  for (const [travel, d] of [
    [0, 4],
    [3.99, 0.01],
    [4, 0],
    [4.01, 0.01],
    [16, 12],
    [16.01, 11.99],
    [28, 0],
    [31, 3],
  ]) {
    const source = m.riverPoint(s, d)
    const a = m.sphereAnchor(s, travel)
    close(a.distance, d)
    close(a.x, source.x)
    close(a.z, source.z)
    const ray = new Ray(new Vector3(a.x, 20, a.z), new Vector3(0, -1, 0))
    const p = sim.spheres.pick(ray, s, 0, travel)
    close(p.y, source.y + 3.6, 2e-6)
    close(sim.spheres.top(s, 0, travel, a.x, a.z), p.y)
  }
  const reverse = m.sphereAnchor({ ...s, orbRide: -1 }, 2)
  close(reverse.distance, 6)
})

test('picking uses the nearest real ellipsoid, misses air and obeys the off switch', () => {
  const sim = new m.Simulation()
  const s = { ...base, orbStretch: 2 }
  const p = sim.spheres.pick(approach, s, 0, 0)
  close(p.z, 2 + 1 / Math.sqrt(2))
  close(sim.spheres.top(s, 0, 0, 0.5, 2), 3 + Math.sqrt(2))
  assert.equal(sim.spheres.pick(new Ray(new Vector3(0.72, 3, 8), approach.direction), s, 0, 0), null)
  assert.equal(sim.spheres.pick(approach, { ...s, orbContact: 0 }, 0, 0), null)
  const pair = {
    ...base,
    orbCount: 2,
    orbLead: 1,
    orbRing: 1,
    orbSpread: 0,
    orbWidth: 2.7,
    orbHeight: 0,
    orbDepth: 0,
    orbYaw: 90,
  }
  close(sim.spheres.pick(approach, pair, 0, 0).z, 5.7)
})

test('a pour above the pool, the lip or a dry bank upstream feeds a moving liquid volume and settles back', () => {
  for (const anchor of [0, 1, 2]) {
    const s = {
      ...base,
      orbAnchor: anchor,
      riverEnabled: anchor === 2,
      orbAlong: 10.1,
      orbClear: 2.4,
      orbSplash: 1,
    }
    const a = m.sphereAnchor(s)
    const sim = new m.Simulation()
    sim.beginPour(new Vector3(a.x, a.y, a.z), s)
    assert.ok(sim.bodies.every((b) => b.p.y > a.y + 1.5))
    sim.pourAt = null
    step(sim, s, 79)
    const impact = sim.spheres.responses[0]
    assert.ok(impact?.volume > 0, `no liquid captured over anchor ${anchor}`)
    assert.ok(impact.wave > 0)
    const field = new m.SuspendedField()
    field.update(s, sim.time, false, sim.spheres.responses, sim.riverTravel)
    const k = m.headerLength
    close(field.data[k + 3] ** 2 * field.data[k + 4], 1 + impact.volume)
    close(field.data[k + 15], impact.wave)
    assert.ok(impact.normal.y > 0.2)
    const peak = impact.volume
    step(sim, s, 120)
    close(impact.volume, peak * 0.5)
    step(sim, s, 2600)
    assert.equal(sim.spheres.snapshot(), undefined)
  }
})

test('a ray-aimed stone hits from the side, rebounds below threshold and pierces once above it', () => {
  for (const pierce of [false, true]) {
    const s = { ...base, orbPierce: pierce ? 0.5 : 80, orbSplash: 1, skipRadius: 0.14 }
    const sim = new m.Simulation()
    const events = []
    sim.waterInput = { impact: (_s, name, strength) => events.push([name, strength]), sampleWater: () => {} }
    const hit = sim.spheres.pick(approach, s, 0, 0)
    sim.skipToLens(camera, hit, s)
    const body = sim.bodies[0]
    step(sim, s, 31)
    assert.ok(pierce ? body.v.z < 0 : body.v.z > 0)
    assert.equal(events.filter(([type]) => type === 'senseStone').length, 1)
    assert.ok(sim.spheres.responses[0].offset.z < 0)
    assert.ok(sim.spheres.responses[0].normal.z > 0.96)
    assert.ok(sim.bodies.some((b) => b.kind === 'drop'))
    assert.equal(sim.impacts.length, 0)
    step(sim, s, 11)
    assert.equal(events.filter(([type]) => type === 'senseStone').length, 1)
  }
})

test('a sub-step bead catches a fast drop and conserves its captured volume independent of stretch', () => {
  const sim = new m.Simulation()
  const s = { ...base, orbRadius: 0.04, orbStretch: 0.4 }
  sim.bodies.push(drop(new Vector3(0, 3.14, 2), new Vector3(0, -33, 0), 0.01))
  sim.tick(s)
  close(sim.spheres.responses[0].volume, 0.01 ** 3, 1e-12)
  assert.equal(sim.bodies.length, 0)
  step(sim, s, 120)
  close(sim.spheres.responses[0].volume, 0.5 * 0.01 ** 3, 1e-12)
})

test('draining a partly caught drop never creates water, even at the highest spray setting', () => {
  const sim = new m.Simulation()
  const s = { ...base, orbSplash: 3, orbCapture: 0.35, orbDrain: 0.25, orbPush: 0 }
  sim.bodies.push(drop(new Vector3(0, 4.15, 2), new Vector3(0, -10, 0), 0.12))
  let emitted = 0
  for (let i = 0; i < 90; i++) {
    sim.tick(s)
    while (sim.bodies.length) emitted += sim.bodies.pop().radius ** 3
    const r = sim.spheres.responses[0]
    close(emitted + r.volume + r.drained, 0.12 ** 3, 1e-10)
  }
  assert.ok(emitted > 0)
})

test('the direct splash responds on the lens only, pauses in place, and an off switch restores pass-through', () => {
  const sim = new m.Simulation()
  const s = { ...base, spray: 0 }
  sim.splash(new Vector3(0, 3, 3), s)
  assert.ok(sim.spheres.responses[0].wave > 0.5)
  assert.ok(!sim.rings.some(Boolean))
  assert.equal(sim.impacts.length, 0)
  const snapshot = sim.spheres.snapshot()
  sim.paused = true
  sim.advance(0.1, s)
  assert.deepEqual(sim.spheres.snapshot(), snapshot)
  sim.paused = false
  sim.bodies.push(drop(new Vector3(0, 4.1, 2)))
  step(sim, { ...s, orbContact: 0 }, 8)
  assert.equal(sim.spheres.snapshot(), undefined)
  assert.ok(sim.bodies[0].p.y < 4)
})

test('solid drops, hot wood and drums respond at the sphere and transfer wetness to the shared fire system', () => {
  for (const ball of [
    'Oil drum',
    'Cork',
    'Rubber',
    'Steel',
    'Beach ball',
    'Door',
    'Basketball',
    'Tennis ball',
    'Wood',
    'Crate',
    'Ball',
  ]) {
    const sim = new m.Simulation()
    const s = { ...base, ball, orbPierce: 80, dropHeight: 0.8 }
    sim.float(center, s)
    const b = sim.bodies[0]
    for (let i = 0; i < 90 && !sim.spheres.responses[0]; i++) sim.tick(s)
    assert.ok(sim.spheres.responses[0]?.wave > 0, ball)
    assert.ok(b.v.y > 0, ball)
    if (ball === 'Oil drum') assert.equal(b.heat, 0)
  }
  const sim = new m.Simulation()
  const h = sim.hearth
  h.tip.set(0, 4.08, 2)
  h.velocity.y = -5
  h.heat = 1
  h.state = 'Airborne'
  sim.tick(base)
  assert.ok(h.wet > 0 && h.steam > 0 && h.heat < 0.05)
  assert.ok(h.steamAt.y > 3.95)
})

test('contact offset, velocity, pulse and remaining rain survive JSON and compact links, with atomic load rejection', async () => {
  const rig = new m.CameraRig(),
    sim = new m.Simulation()
  rig.frame(base)
  sim.bodies.push(drop(new Vector3(0, 4.08, 2)))
  step(sim, base, 6)
  const raw = m.sceneJSON(base, rig, sim, 0)
  const url = await m.shareURL(raw, 'https://example.org/')
  const encoded = await m.readShare(new URL(url).hash)
  const before = sim.spheres.snapshot()
  for (const data of [raw, encoded]) {
    const loaded = new m.Simulation()
    m.restoreScene(data, rig, loaded)
    assert.deepEqual(loaded.spheres.snapshot(), before)
    loaded.clear()
    assert.equal(loaded.spheres.snapshot(), undefined)
  }
  for (const mutation of [
    [0, -1],
    [1, -1],
    [2, 1.02],
    [3, 4],
    [4, -0.1],
    [5, 4],
    [9, 100],
    [12, null],
    [13, 4],
  ]) {
    const data = JSON.parse(raw)
    data.physics.sphereImpacts[0][mutation[0]] = mutation[1]
    assert.throws(() => m.restoreScene(JSON.stringify(data), rig, sim), /sphere impact/)
    assert.deepEqual(sim.spheres.snapshot(), before)
  }
  assert.throws(() => m.readOrbImpacts([...before, ...before]), /sphere impact/)
  const old = JSON.parse(raw)
  delete old.physics.sphereImpacts
  m.restoreScene(JSON.stringify(old), rig, sim)
  assert.equal(sim.spheres.snapshot(), undefined)
})
