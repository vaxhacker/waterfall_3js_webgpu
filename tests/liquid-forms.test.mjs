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

test('A closed lens dimples, opens into a torus and takes the selected half twist without folding through the axis', () => {
  const profile = new m.RibbonProfile(), p = new Vector3(), n = new Vector3()
  const field = new m.Simulation().spheres
  for (const orbMorph of [0, 20, 40, 55, 60, 75, 80, 93, 100]) {
    const s = { ...ring, orbMorph }
    profile.update(s, 0)
    const top = field.top(s, 0, 0, 0, 2)
    if (orbMorph <= 55) close(top, 3 + Math.sqrt(1 - 2 * profile.major), .0001)
    else assert.equal(top, -Infinity)
    assert.equal(profile.twist, orbMorph > 80 ? .5 : 0)
    if (orbMorph <= 80) close(profile.width, profile.thickness)
    for (let j = -32; j <= 32; j++) {
      profile.position(0, j * Math.PI / 32, p)
      assert.ok(p.x >= 0 && p.length() <= 1.00001)
      close(profile.distance(p.x, p.y, p.z, n), 0)
      close(n.length(), 1)
    }
    profile.underside(0, p)
    close(profile.distance(p.x, p.y, p.z), 0)
  }
})

test('Spikes have real tips and valleys, close across the twist and share their surface with pours', () => {
  const field = new m.Simulation().spheres, profile = new m.RibbonProfile()
  const p = new Vector3(), q = new Vector3(), n = new Vector3()
  for (const orbSpikeCount of [5, 12, 20]) {
    const s = { ...ring, orbSpikes: 100, orbSpikeCount, orbRibbons: 0 }
    const ray = u => new Ray(new Vector3(4 * Math.cos(u), 3, 2 + 4 * Math.sin(u)), new Vector3(-Math.cos(u), 0, -Math.sin(u)))
    const tip = field.pick(ray(0), s, 0, 0)
    close(tip.x, 2, .0001)
    assert.ok(field.splash(tip, s, 0, 0, 1))
    const valley = field.pick(ray(Math.PI / orbSpikeCount), s, 0, 0)
    assert.ok(valley)
    close(Math.hypot(valley.x, valley.z - 2), 1, .001)
    close(field.top(s, 0, 0, 0, 2), 4, .001)
    for (const orbMorph of [0, 50, 80, 97, 100]) {
      profile.update({ ...s, orbRibbons: 1, orbMorph, orbBandTilt: 31, orbBandYaw: 48 }, 0)
      for (let j = 0; j < 150; j++) {
        const u = j * .043, v = j * .1
        profile.position(u, v, p)
        profile.position(u + 2 * Math.PI, v + profile.twist * 2 * Math.PI, q)
        close(p.distanceTo(q), 0)
        assert.ok(p.length() <= 1.000001)
        close(profile.distance(p.x, p.y, p.z, n), 0)
        close(n.length(), 1)
        profile.position(u + 1e-6, v, p).sub(profile.position(u - 1e-6, v, q))
        if (p.length() > 1e-8 && j) close(n.dot(p.normalize()), 0, .0001)
      }
      profile.underside(.14, p)
      close(profile.distance(p.x, p.y, p.z), 0)
    }
  }
})

test('The shape loop uses scene time, keeps satellites round and can be scrubbed to either endpoint', () => {
  const s = { ...ring, orbCount: 3, orbRibbons: 2, orbSpikes: 90, orbMorphHz: .25, orbRate: 0, orbSatellites: 4, orbMerge: 0 }
  const field = new m.SuspendedField()
  field.update(s, 0)
  const first = field.data.slice()
  assert.equal(field.ribbons, 2)
  close(field.profile.spikes, .9)
  close(field.profile.reach, 1.27)
  for (const t of [1, 2, 3, 4]) {
    field.update(s, t)
    assert.ok(field.data.every(Number.isFinite))
    for (let i = 2; i < 7; i++) {
      const k = m.headerLength + i * m.sphereStride
      close(field.data[k + 3], first[k + 3], .00001)
    }
    if (t === 2) {
      close(field.profile.major, 0)
      close(field.profile.spikes, 0)
      close(field.profile.volumeFraction, 1)
    } else if (t === 4) assert.deepEqual(field.data, first)
    else close(field.profile.spikes, .45)
  }
  field.update(s, 0)
  assert.deepEqual(field.data, first)
})

const dripping = {
  ...ring,
  orbDrip: 4,
  orbDripSites: 5,
  orbDripRadius: 0.1,
  orbDripLength: 2.6,
  orbDripVar: 0.25,
  orbDripSpread: 0.6,
  orbDripKick: 0.3,
}

test('drip sites stay separate and follow the surface as a pointed shape opens and closes', () => {
  for (const patch of [
    { orbRibbons: 0, orbSpikes: 100 },
    { orbRibbons: 0, orbSpikes: 100, orbBandTilt: 0 },
    { orbSpikes: 100 },
    { orbHalfTurns: 1, orbBandDepth: .24 },
    { orbSpikes: 90, orbHalfTurns: 3, orbBandDepth: .34 },
    { orbSpikes: 95, orbHalfTurns: 3, orbBandDepth: .14, orbBandTilt: 0 },
  ]) {
    const s = { ...dripping, orbBandTilt: 53, orbBandDepth: 1, orbHalfTurns: 0, orbBandTurn: .08,
      orbBandRoll: .06, orbMorphHz: .25, orbSpikeCount: 11, orbDripSpread: .75, ...patch }
    const field = new m.SuspendedField(), sites = Array.from({ length: 5 }, () => new Vector3())
    const point = new Vector3()
    for (let tick = 0; tick <= 480; tick++) {
      field.update(s, tick / 120)
      const [x, y, z, r, h] = field.data.subarray(m.headerLength)
      for (const [i, previous] of sites.entries()) {
        field.seat(s, 1 + i, point)
        if (tick) assert.ok(previous.distanceTo(point) < .025, 'wet point jumped to another tip')
        for (let j = 0; j < i; j++) assert.ok(sites[j].distanceTo(point) > .05, 'two sites coincided')
        const clearance = dy => field.profile.distance((point.x - x) / r, (point.y - y - dy) / h, (point.z - z) / r)
        close(clearance(0), 0, 1e-5)
        assert.ok(clearance(.01) > 0, 'neck points inside the form')
        previous.copy(point)
      }
    }
  }
})

test('dense rain clears the tips and rolled edges even with more outlets than points per row', () => {
  const field = new m.SuspendedField(), p = new Vector3()
  for (const orbBandTilt of [-90, 0, 32, 53, 90, 180])
    for (const orbSpikeCount of [5, 11, 20])
      for (const orbBandDepth of [.1, 1]) {
        const s = { ...dripping, orbBandTilt, orbSpikeCount, orbBandDepth, orbSpikes: 100,
          orbHalfTurns: 3, orbDripSites: 8, orbDripSpread: .95, orbBandRoll: .06 }
        for (let i = 0; i < 32; i++) {
          field.update(s, i / 8)
          const [x, y, z, r, h] = field.data.subarray(m.headerLength)
          for (let event = 1; event <= 8; event++) {
            field.seat(s, event, p)
            const clearance = dy => field.profile.distance((p.x - x) / r, (p.y - y) / h - dy, (p.z - z) / r)
            close(clearance(0), 0, 1e-5)
            assert.ok(clearance(.01) >= 0)
          }
        }
      }
})

test('a spinning ring throws the drop along the tangent even with a stationary centre', () => {
  for (const turn of [-.21, .21]) {
    const s = { ...dripping, orbDripVar: 0, orbDripSpread: 0, orbBandTurn: turn, orbBandTilt: 55, orbContact: 0 }
    const contact = new m.Simulation().spheres
    const field = new m.SuspendedField(), now = new Vector3(), previous = new Vector3()
    const dt = 1 / 120, time = 1 / s.orbDrip
    field.update(s, time - dt)
    field.seat(s, 1, previous)
    field.update(s, time)
    field.seat(s, 1, now)
    const drops = []
    contact.dripPhase = 1 - s.orbDrip * dt
    contact.advance(s, time, 0, 0, dt, false, (_, velocity) => drops.push(velocity))
    assert.ok(drops.length && Math.abs(drops[0].x) > .4)
    for (const velocity of drops) {
      close(velocity.x, (now.x - previous.x) / dt)
      close(velocity.z, (now.z - previous.z) / dt)
    }
  }
})

test('the core of a fast pour narrows with the flow per site', () => {
  const water = { ...dripping, viscosity: 1, orbDripVar: 0, orbDrip: 18, orbDripSites: 1 }
  const release = patch => m.hangingDrop({ ...water, ...patch }, 1, 1, 1)
  const pour = release({})
  close(pour.end, 0)
  assert.ok(pour.top >= .5 * water.orbDripRadius)
  assert.equal(pour.beads[1] + pour.beads[3], 0)
  // Splitting the feed eight ways gives each site the same recovery time
  // as a single outlet at one eighth of the flow.
  const split = release({ orbDripSites: 8 })
  close(split.top, release({ orbDrip: water.orbDrip / 8 }).top)
  assert.ok(split.top > 0 && split.top < pour.top)
  close(release({ orbDrip: 1 }).top, 0)
})

test('satellites take their volume from the pendant bead and fade away on short or viscous threads', () => {
  const drop = (viscosity, orbDripLength) => m.hangingDrop(
    { ...dripping, orbDripVar: 0, viscosity, orbDripLength }, 1, 1, 1,
  )
  const satellite = d => d.beads[1] ** 3 + d.beads[3] ** 3
  const water = drop(1, 4)
  assert.ok(water.beads[1] && water.beads[3])
  assert.equal(satellite(drop(8500, 4)), 0)
  assert.equal(satellite(drop(1, .8)), 0)
  assert.ok(satellite(drop(1, 1.1)) < satellite(drop(1, 1.5)))
  for (const viscosity of [1, 75, 200, 8500])
    for (const length of [.5, 1.2, 2.7, 4]) {
      const d = drop(viscosity, length)
      close(d.radius ** 3 + satellite(d), dripping.orbDripRadius ** 3, 1e-12)
    }
})

test('A drop falls on from where it hung, and the small drops of its neck follow it', () => {
  for (const orbRibbons of [0, 1])
    for (const patch of [{}, { orbContact: 0 }, { orbDrip: 16, orbDripSites: 8 }, { orbDripVar: 0 }]) {
      const s = { ...dripping, orbBandTurn: 0.14, orbRibbons, ...patch }
      const field = new m.Simulation().spheres
      const shape = new m.SuspendedField()
      const place = new Vector3()
      let released = 0
      let small = 0
      let last = 0
      for (let i = 1; i <= 480; i++) {
        const drops = []
        const expected = []
        shape.update(s, i / 120)
        field.advance(s, i / 120, 0, 0, 1 / 120, true, (point, velocity, radius) => drops.push({ point, velocity, radius }))
        for (let event = 1; event <= field.dripPhase + 1; event++) {
          const moment = m.dripMoment(s, event)
          if (moment <= last || moment > field.dripPhase) continue
          const { reach, radius, gone, beads } = shape.hanging(s, event, moment, place)
          close(gone, 1)
          released++
          for (const [share, r] of [[1, radius], beads.slice(0, 2), beads.slice(2)])
            if (r) expected.push({ y: place.y - share * reach, share, r, x: place.x })
        }
        assert.equal(drops.length, expected.length)
        for (const [n, { x, y, r, share }] of expected.entries()) {
          close(drops[n].point.x, x)
          close(drops[n].point.y, y)
          close(drops[n].radius, r)
          assert.ok(drops[n].velocity.y <= -share * s.orbDripKick)
          if (share < 1) small++
        }
        last = field.dripPhase
      }
      assert.ok(Math.abs(released - 4 * s.orbDrip) <= 1, `${released} drops in four seconds`)
      assert.ok(small > 0, 'No neck left a small drop')
    }
})

test('A drop sags from its place without a jump, and its neck closes as it lets go', () => {
  for (const patch of [{}, { orbDrip: 16 }, { viscosity: 8500 }, { orbDripVar: 0, orbDripSpread: 0 }]) {
    const s = { ...dripping, ...patch }
    const places = m.dripPlaces(s)
    assert.equal(places, s.orbDripSpread ? 5 : 1)
    for (let event = 20; event < 30; event++) {
      const from = m.dripMoment(s, event - places)
      const to = m.dripMoment(s, event)
      assert.ok(to > m.dripMoment(s, event - 1) - 0.5 && to > from)
      const steps = 2000
      let last = m.hangingDrop(s, event, from, 1)
      assert.ok(last.radius < 0.02 * s.orbDripRadius)
      for (let i = 1; i <= steps; i++) {
        const drop = m.hangingDrop(s, event, from + ((to - from) * i) / steps, 1)
        for (const key of ['radius', 'reach', 'foot', 'flare']) {
          assert.ok(Number.isFinite(drop[key]) && drop[key] >= 0, key)
          assert.ok(Math.abs(drop[key] - last[key]) < 0.2 * s.orbDripRadius, `${key} jumped`)
        }
        assert.ok(drop.radius >= last.radius - 1e-12)
        last = drop
      }
      close(last.gone, 1)
      close(last.end, 0)
      // Honey keeps its thread whole. Water leaves drops in it.
      if (s.viscosity > 1000) assert.deepEqual([last.beads[1], last.beads[3]], [0, 0])
    }
  }
})

test('Drops hang from the lowest wet edge, one after another from the same places', () => {
  // This scene was taken out, but the edited copies that people made still open.
  const title = 'Rain Made of Mirrors'
  const s = { ...m.preset(m.sceneIndex(title)), ...m.formerScene(title) }
  const shape = new m.SuspendedField()
  const place = new Vector3()
  shape.update(s, 4)
  const places = m.dripPlaces(s)
  const first = Array.from({ length: places }, (_, i) => (shape.hanging(s, i + 1, 0, place), [shape.host, ...place.toArray()]))
  assert.deepEqual(first, Array.from({ length: places }, (_, i) => (shape.hanging(s, i + 1 + 7 * places, 0, place), [shape.host, ...place.toArray()])))
  assert.equal(new Set(first.map(([host]) => host)).size, 3, 'A sphere stays dry')
  for (const [host, x, y, z] of first)
    for (let i = 0; i < 3; i++) {
      const k = m.headerLength + i * m.sphereStride
      const [ox, oy, oz, r, h] = shape.data.slice(k, k + 5)
      const inside = Math.hypot((x - ox) / r, (y - oy) / h, (z - oz) / r)
      if (i === host) close(inside, 1, 1e-5)
      if (i === host) assert.ok(y < oy - 0.85 * h, 'A drop hangs from the side of a sphere')
      else assert.ok(inside >= 1, 'A drop hangs inside another sphere')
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
  const visible = shape.appendBeads(s, 40.5, Array(340).fill(body), 0.01)
  assert.equal(visible, m.maxFlyingBeads)
  assert.deepEqual([shape.forms, shape.hung], [96, m.maxDripPlaces])
  assert.equal(shape.count, 96 + m.maxDripPlaces + m.maxFlyingBeads)
  assert.equal(m.neckStart, m.headerLength + shape.count * m.sphereStride)
  assert.equal(shape.data.length, m.neckStart + m.maxDripPlaces * m.neckStride)
  assert.ok(shape.data.byteLength <= 16384 && shape.data.every(Number.isFinite))
  const last = shape.data.slice(m.neckStart - m.sphereStride, m.neckStart)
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
    assert.ok(device.log.draws.filter(([vs]) => vs === 'dripVS').length <= 2)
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

test('The whole spike loop fits the sleeve, even when the peak comes before the ring opens', () => {
  const profile = new m.RibbonProfile()
  for (const orbMorph of [0, 35, 70, 100]) {
    for (const orbRibbons of [0, 1]) {
      for (const orbSpikes of [0, 55, 100]) {
        const s = { ...ring, orbMorph, orbRibbons, orbSpikes, orbHalfTurns: -3, orbMorphHz: .5 }
        const limit = m.spikeReach(s)
        let peak = 0
        for (let i = 0; i <= 100; i++) {
          profile.update(s, i / 100)
          assert.ok(profile.reach <= limit + 1e-8)
          peak = Math.max(peak, profile.reach)
        }
        close(peak, limit, .001)
      }
    }
  }
})

test('A Spheres morph plays in the scene after a file or link round trip without the editor', async () => {
  const camera = new m.CameraRig(), sim = new m.Simulation()
  const s = { ...m.preset(0), orbCount: 1, orbRibbons: 1, orbSpikes: 92, orbSpikeCount: 13, orbMorphHz: .25, orbMorph: 85 }
  const saved = m.sceneJSON(s, camera, sim, 0)
  const link = await m.shareURL(saved, 'https://example.org/')
  const field = new m.SuspendedField()
  for (const copy of [saved, await m.readShare(new URL(link).hash)]) {
    const restored = m.restoreScene(copy, camera, sim).settings
    field.update(restored, 0)
    close(field.profile.spikes, .85 * .92)
    assert.equal(field.profile.points, 13)
    assert.ok(field.profile.major > field.profile.width)
    field.update(restored, 2)
    close(field.profile.spikes, 0)
    close(field.profile.major, 0)
  }
})
