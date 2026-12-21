import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Ray, Vector3 } from 'three'
import { m, setup, readGlobal, globalsLength } from './gpu-commands.mjs'

function close(value, expected, delta = 1e-7) {
  assert.ok(Math.abs(value - expected) < delta, `${value} should be within ${delta} of ${expected}`)
}
const ring = {
  ...m.defaults,
  orbCount: 1,
  orbRibbons: 1,
  orbSatellites: 0,
  orbHalfTurns: 1,
  orbBandWidth: 0.3,
  orbBandDepth: 0.2,
  orbBandTilt: 0,
  orbBandYaw: 0,
  orbBandPhase: 0,
  orbBandTurn: 0,
  orbBandRoll: 0,
  orbX: 0,
  orbY: 3,
  orbZ: 2,
  orbRadius: 1,
  orbStretch: 1,
  orbLead: 1,
  orbDrift: 0,
  orbPulse: 0,
  orbElastic: 0,
  orbOrbit: 0,
  orbCapture: 1,
  orbDrain: 1,
  orbPush: 1,
  orbSplash: 0,
  orbContact: 1,
  wind: 0,
}

test('Liquid ribbons close with the correct half turns and have continuous unit normals', () => {
  const a = new Vector3(),
    b = new Vector3(),
    n = new Vector3(),
    side = new Vector3(),
    arc = new Vector3()
  const tau = 2 * Math.PI,
    step = 1e-5
  for (let k = -6; k <= 6; k++) {
    const s = {
      ...ring,
      orbHalfTurns: k,
      orbBandTilt: -71,
      orbBandTurn: 0.18,
      orbBandRoll: -0.11,
      orbBandWidth: 0.38,
    }
    const p = new m.RibbonProfile().update(s, 2.49)
    close(p.volumeFraction, 1.5 * Math.PI * 0.62 * 0.38 ** 2 * 0.2)
    let lowest = 1
    for (let i = 0; i <= 64; i++) {
      const u = (i * tau) / 64
      for (let j = 0; j < 24; j++) {
        const v = (j * tau) / 24
        p.position(u, v, a)
        p.position(u + tau, v + Math.PI * k, b)
        close(a.distanceTo(b), 0)
        close(p.distance(a.x, a.y, a.z, n), 0)
        close(n.length(), 1)
        p.position(u, v + step, side)
          .sub(p.position(u, v - step, b))
          .normalize()
        p.position(u + step, v, arc)
          .sub(p.position(u - step, v, b))
          .normalize()
        close(n.dot(side), 0)
        close(n.dot(arc), 0)
        lowest = Math.min(lowest, a.y)
      }
    }
    p.underside(0, a)
    close(p.distance(a.x, a.y, a.z), 0)
    assert.ok(a.y <= lowest + 1e-5, `A hanging bead on ${k} turns began above the lowest arc`)
  }
})

test('The pointer, pour height and splash agree on the hole and the surface of a Möbius band', () => {
  const field = new m.Simulation().spheres
  const ray = (x) => new Ray(new Vector3(x, 12, 2), new Vector3(0, -1, 0))
  assert.equal(field.pick(ray(0), ring, 0, 0), null)
  assert.equal(field.top(ring, 0, 0, 0, 2), -Infinity)
  assert.equal(field.splash(new Vector3(0, 3, 2), ring, 0, 0, 1), false)
  const hit = field.pick(ray(0.7), ring, 0, 0)
  close(hit.y, 3.06, 0.00005)
  close(field.top(ring, 0, 0, 0.7, 2), hit.y, 0.00005)
  assert.equal(field.splash(hit, ring, 0, 0, 1), true)
  assert.equal(m.identify(110, ring).label, 'Möbius band')
  assert.equal(m.identify(110, { ...ring, orbHalfTurns: 0 }).label, 'Liquid hoop')
  assert.equal(m.identify(110, { ...ring, orbHalfTurns: -2 }).label, 'Twisted ribbon')
  assert.equal(field.pick(ray(0.7), { ...ring, orbContact: 0 }, 0, 0), null)
})

test('At each release the last attached bead and the first flying bead meet, with independent contacts', () => {
  for (const orbRibbons of [0, 1])
    for (const orbContact of [0, 1]) {
      const s = {
        ...ring,
        orbRibbons,
        orbContact,
        orbDrip: 16,
        orbDripSites: 8,
        orbBandTurn: 0.14,
        orbDripRadius: 0.11,
      }
      const field = new m.Simulation().spheres
      const shape = new m.SuspendedField()
      let released = 0
      for (let i = 1; i <= 240; i++) {
        const time = i / 120
        shape.update(s, time)
        field.advance(s, time, 0, 0, 1 / 120, true, (point, velocity, radius, tint) => {
          const target = new Vector3()
          const r = shape.hanging(s, ++released, 1, target)
          close(point.distanceTo(target), 0)
          close(radius, r)
          assert.ok(velocity.y <= -s.orbDripKick)
          assert.ok(Number.isFinite(tint))
        })
        assert.equal(released, Math.floor((i * 16) / 120))
      }
      assert.equal(field.dripPhase, 32)
    }
})

test('Maximum attachments, satellites and flying beads fit the fixed uniform range', () => {
  const s = { ...ring, orbCount: 32, orbRibbons: 13, orbSatellites: 64, orbDrip: 24, orbDripSites: 8 }
  const shape = new m.SuspendedField()
  shape.update(s, 0)
  const body = {
    kind: 'drop',
    age: 0,
    p: new Vector3(3, 2, 1),
    v: new Vector3(0, -3, 0),
    suspended: 0.8,
    radius: 0.12,
  }
  const visible = shape.appendBeads(s, 0.5, Array(340).fill(body), 0.01)
  assert.equal(visible, m.maxFlyingBeads)
  assert.equal(shape.count, 96 + 2 * 8 + m.maxFlyingBeads)
  assert.equal(shape.data.length, m.headerLength + shape.count * m.sphereStride)
  assert.ok(shape.data.byteLength <= 16384 && shape.data.every(Number.isFinite))
  const last = shape.data.slice(-m.sphereStride)
  close(last[1], 1.97)
  close(last[3] ** 2 * last[4], body.radius ** 3)
  close(last[5], body.suspended)
})

test('Metal drips hit the pool, survive full saves and resume their emission clock from scene links', async () => {
  const s = m.validateSettings({ ...ring, orbDrip: 16, orbMirror: 1 })
  const sim = new m.Simulation(),
    rig = new m.CameraRig()
  rig.frame(s)
  for (let i = 0; i < 145; i++) sim.tick(s)
  assert.ok(sim.impacts.length > 0)
  const beads = (sim) =>
    sim.bodies.filter((b) => b.suspended !== undefined).map((b) => [b.suspended, b.radius, ...b.p.toArray()])
  assert.ok(beads(sim).length > 0)
  const scene = m.sceneJSON(s, rig, sim, 0)
  const copy = new m.Simulation()
  m.restoreScene(scene, rig, copy)
  assert.deepEqual(beads(copy), beads(sim))
  close(copy.spheres.dripPhase, sim.spheres.dripPhase)
  const url = await m.shareURL(scene, 'https://example.org/')
  const short = new m.Simulation()
  const restored = m.restoreScene(await m.readShare(new URL(url).hash), rig, short)
  assert.equal(restored.settings.orbHalfTurns, 1)
  assert.equal(restored.settings.orbDrip, 16)
  close(short.spheres.dripPhase, sim.spheres.dripPhase)
  assert.equal(beads(short).length, 0, 'Compact links omit transient bodies')
})

test('Nickel Orchard eases both sides of every partner change through zero', () => {
  const field = new m.SuspendedField()
  const scene = m.preset(m.sceneIndex('Nickel Orchard'))
  let last = 0,
    previous = 0,
    swaps = 0,
    peak = 0
  for (let i = 0; i <= 180; i++) {
    field.update(scene, i / 60)
    const index = m.headerLength + 8
    const partner = field.data[index],
      strength = field.data[index + 1]
    if (partner && last && last !== partner) {
      assert.ok(Math.max(previous, strength) < 0.01, 'A change of partner left a visible neck')
      swaps++
    }
    last = partner
    previous = strength
    peak = Math.max(peak, strength)
  }
  assert.ok(swaps > 0 && peak > 0.5)
})

test('Capture faces follow the WebGPU cube convention even at an offset world origin', () => {
  const center = new Vector3(3, 2.5, -8)
  const axes = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ]
  for (const [i, axis] of axes.entries()) {
    const matrix = m.faceProjection(i, center)
    const world = new Vector3(...axis).multiplyScalar(8).add(center)
    const clip = (p) =>
      p
        .clone()
        .multiply(new Vector3(1, -1, 1))
        .applyMatrix4(matrix)
    const middle = clip(world)
    close(middle.x, 0)
    close(middle.y, 0)
    assert.ok(middle.z > 0 && middle.z < 1)
    const edge = clip(world.clone().add(new Vector3(...axes[(i + 2) % 6]).multiplyScalar(8)))
    close(Math.max(Math.abs(edge.x), Math.abs(edge.y)), 1)
  }
})

test('Only local mirror scenes capture reflections, update one face per frame and release memory', () => {
  const { device, renderer, output, rig, sim, s, maps } = setup({
    ...m.preset(m.sceneIndex('Nickel Orchard')),
    sheetLocal: 0,
  })
  const draw = (patch, faces) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    const count = (fn) => device.log.draws.filter((row) => row[1] === fn).length
    assert.equal(count('recordFace'), faces)
    assert.equal(count('filterFace'), faces * 5)
    assert.ok(device.log.draws.filter(([vs]) => vs === 'sphereVS').length <= 2)
    return device.log.live
  }
  try {
    const baseline = draw({ orbCount: 0 }, 0)
    const active = draw({}, 6)
    assert.ok(active > baseline)
    assert.equal(draw({}, 1), active)
    // Crossing all the way to clear glass must keep the reflected exit
    // rays supplied, with no second cube, rebuild or recursive sphere draw.
    assert.equal(draw({ orbMirror: 0 }, 1), active)
    assert.equal(draw({ orbMirror: 1 }, 1), active)
    assert.equal(draw({ terrainSeed: s.terrainSeed + 1 }, 6), active)
    assert.ok(draw({ orbLocal: 0 }, 0) < active)
    assert.equal(draw({}, 6), active)
    assert.equal(draw({ orbCount: 0 }, 0), baseline)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('One capture supplies both the curtain and the mirrors, without recursive capture passes', () => {
  const { device, renderer, output, rig, sim, s, maps } = setup({
    ...m.preset(m.sceneIndex('Clear Over the Lip')),
    quality: 'High',
    sheetLocal: 0.7,
    sheetHaze: 0.39,
    sheetBlur: 0.2,
    sheetRipple: 1.8,
    sheetLuster: 1.41,
    reflection: 80,
  })
  try {
    const draw = (patch, faces, active = true) => {
      device.log.draws.length = 0
      device.log.uniforms.length = 0
      const settings = { ...s, ...patch }
      renderer.render(output, rig, sim, settings, 0)
      const list = device.log.draws
      assert.equal(list.filter((row) => row[1] === 'recordFace').length, faces)
      assert.equal(list.filter((row) => row[1] === 'filterFace').length, faces * 5)
      const frame = device.log.uniforms.find((u) => u.length === globalsLength)
      assert.deepEqual(readGlobal(frame, 'sheetFinish'), [0.2, 1.8, 0.39, 1.41].map(Math.fround))
      const position = readGlobal(frame, 'sheetMirror')
      close(position[3], active ? 0.7 : 0)
      if (active) {
        const origin = patch.orbCount ? m.sphereAnchor(settings, 0) : m.curtainEye(settings)
        for (const [index, value] of [origin.x, origin.y, origin.z].entries()) {
          close(position[index], value, 1e-5)
        }
      }
      return list.filter((row) => row[0] === 'fallsVS').length
    }
    const base = draw({ sheetLocal: 0 }, 0, false)
    const bytes = device.log.live
    assert.ok(base > 0)
    assert.equal(draw({}, 6), base, 'A dedicated capture must not include the sampled fall')
    const local = device.log.live
    assert.ok(local > bytes)
    assert.equal(draw({}, 1), base)
    assert.equal(device.log.live, local)
    const shared = { orbCount: 1, orbMirror: 1, orbLocal: 1, orbY: 2.6 }
    assert.equal(draw(shared, 6), base + 6, 'A mirror group still sees the waterfall')
    assert.equal(draw(shared, 1), base + 1)
    draw({ sheetLocal: 0 }, 0, false)
    assert.equal(device.log.live, bytes, 'Disabled reflections retain GPU allocations')
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('Sheet reflection activation follows the liquid mix and excludes still, frozen and preview sheets', () => {
  const scene = { ...m.defaults, sheetLocal: 1 }
  for (const kind of [
    'Water',
    'Methane',
    'Honey',
    'Maple syrup',
    'Liquid metal',
    'Molasses',
    'Oil',
    'Elmer’s Glue',
  ]) {
    const s = { ...scene, ...m.withLiquid(kind) }
    assert.equal(m.localSheet(s, false, true), true, kind)
    for (const [mini, flow, settings] of [
      [true, true, s],
      [false, false, s],
      [false, true, { ...s, freeze: 100 }],
      [false, true, { ...s, sheetLocal: 0 }],
    ]) {
      assert.equal(m.localSheet(settings, mini, flow), false, kind)
    }
  }
  const other = { ...scene, ...m.withLiquid('Sand'), liquidB: 'Water' }
  assert.equal(m.localSheet(other, false, true), false)
  assert.equal(m.localSheet({ ...other, liquidMix: 70 }, false, true), true)
  assert.equal(
    m.localSheet({ ...other, liquid: 'Water', liquidB: 'Sand', liquidMix: 100 }, false, true),
    false,
  )
})
