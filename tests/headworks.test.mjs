import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Ray, Vector3 } from 'three'
import { deviceForAudit, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const scene = {
  ...m.defaults, ...m.headworksDefaults, worksEnabled: true, worksSpill: 0, worksDivider: false, worksGate: .61, worksSpeed: .48,
  riverEnabled: false, fallSmoothing: 0, fallDelay: 1, flow: 10.5, fallDirection: 1,
  hardFloor: false, floodEnabled: false, orreryEnabled: false, ripple: 0, freeze: 0,
  whirlSpeed: 0, pulse: 0, iceHours: 0, iceGrowth: 0, liquidMix: 0, sideJets: 0,
}
const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, a + ' vs ' + b)
const ticks = (sim, s, count) => {
  for (let i = 0; i < count; i++) sim.tick(s)
}

test('HEADWORKS programs own only gate and level-pool settings, bypass defaults, and permit routing', () => {
  assert.equal(m.defaults.worksEnabled, false)
  assert.equal(m.hydraulicPrograms.length, 7)
  for (const { patch } of m.hydraulicPrograms) {
    assert.deepEqual(Object.keys(patch).sort(), [...m.headworksKeys].sort())
    const s = m.validateSettings({ ...scene, ...patch, routes: { worksGate: 1, worksOutlet: 16 } })
    for (const [key, value] of Object.entries(patch)) {
      assert.equal(s[key], value)
      if (typeof value === 'number') {
        const [, lo,, step] = m.works.controls[key]
        close((value - lo) / step, Math.round((value - lo) / step))
      }
    }
    assert.equal(s.routes.worksGate, 1)
    assert.equal(s.routes.worksOutlet, 16)
    for (const gravity of [.5, 1.62, 9.81, 25]) {
      s.gravity = gravity
      const sim = new m.Simulation()
      ticks(sim, s, 240)
      const r = m.readWorks(m.renderSettings(s, sim))
      assert.ok(r.active && r.head <= m.reservoirLimit && r.level <= m.basinLimit)
      assert.ok(r.release >= 0 && r.release <= 24)
      close(r.residual, 0)
    }
  }
})

test('All 221 divider targets meter the same supply and account for the rest in the bypass', () => {
  const s = { ...scene, ...m.headworksDefaults, worksEnabled: true, flow: 13.6 }
  assert.equal(s.worksDivider, true)
  assert.equal(s.worksSpill, 0)
  for (let gate = 0; gate <= 220; gate++) {
    s.worksGate = gate / 100
    const w = new m.Headworks()
    for (let i = 0; i < 7200; i++) w.begin(s, 1 / 120, 0)
    close(w.release, gate / 220 * s.flow, .001)
    close(w.bypass + w.release, s.flow, .001)
  }
})

test('A vertical sluice survives full scene files made before the divider was added', () => {
  const old = { ...scene, worksGate: .31, worksSpill: 18 }
  delete old.worksDivider
  const s = m.validateSettings(old)
  assert.equal(s.worksDivider, false)
  assert.equal(s.worksGate, .31)
  assert.equal(s.worksSpill, 18)
  assert.equal(m.validateSettings({ ...old, worksEnabled: false }).worksDivider, true)
})

test('Free crest, sluice and the transition meet continuously across opening ratios', () => {
  for (const g of [.5, 9.81, 25]) {
    close(m.gateFlow(0, 1, 2, .62, g), 0)
    close(m.gateFlow(1, 0, 2, .62, g), 0)
    close(m.gateFlow(.7, 1, 2, .62, g), 2 * Math.sqrt(g) * (2 * .7 / 3) ** 1.5)
    close(m.gateFlow(2, 1, 2, .62, g), 2 * .62 * Math.sqrt(2 * g * 2))
    const k = 1.5 * Math.sqrt(3) * .62
    for (const head of [1, 1.25, k / .92, k / 1.08]) {
      const q = h => m.gateFlow(h, 1, 4, .62, g)
      close(q(head + 1e-9), q(head - 1e-9), 1e-6)
      close((q(head) - q(head - 1e-7)) * 1e7, (q(head + 1e-7) - q(head)) * 1e7, .0001)
    }
  }
  assert.equal(m.weirFlow(5, -2, 9.81), 0)
  close(m.weirFlow(2, 1, 9), 2 * m.weirFlow(1, 1, 9))
  close(m.weirFlow(1, 2, 9), Math.sqrt(8) * m.weirFlow(1, 1, 9))
})

test('Lifting the blade, raising the head or reducing losses can never cut the discharge', () => {
  for (let i = 35; i <= 90; i++) {
    const cd = i / 100
    let opening = 0, head = 0
    for (let j = 1; j <= 2200; j++) {
      const x = j / 1000
      const a = m.gateFlow(1, x, 6.2, cd, 9.81)
      const h = m.gateFlow(x, 1, 6.2, cd, 9.81)
      assert.ok(a >= opening && h >= head)
      assert.ok(a <= m.weirFlow(6.2, 1, 9.81))
      if (i > 35) assert.ok(a >= m.gateFlow(1, x, 6.2, (i - 1) / 100, 9.81))
      opening = a
      head = h
    }
  }
})

test('Saturated non-binary-friendly basin areas round trip without rejecting the saved waterline', async () => {
  const sim = new m.Simulation()
  const rig = new m.CameraRig()
  const s = { ...scene, worksArea: 8, worksBasin: 187, flow: 24, worksGate: 0, worksOutlet: 0 }
  ticks(sim, s, 180)
  assert.equal(sim.works.head, m.reservoirLimit)
  s.worksGate = 2.2
  s.worksWidth = 12
  s.worksSpeed = 4
  ticks(sim, s, 2400)
  assert.ok(sim.works.overflow > 0)
  assert.equal(sim.works.level, m.basinLimit)
  const json = m.sceneJSON(s, rig, sim, 0)
  const href = await m.shareURL(json, 'https://waterfall.test/')
  for (const text of [json, await m.readShare(new URL(href).hash)]) {
    const copy = new m.Simulation()
    m.restoreScene(text, new m.CameraRig(), copy)
    assert.deepEqual(copy.works.snapshot(), sim.works.snapshot())
  }
})

test('Closing cuts off the lip, the last parcel lands, and a stored surge arrives later', () => {
  const sim = new m.Simulation()
  const s = { ...scene, worksSpeed: 4, worksArea: 100, worksOutlet: 0 }
  ticks(sim, s, 60)
  const current = m.renderSettings(s, sim)
  const w = sim.works
  s.worksGate = 0
  sim.tick(s)
  close(w.gate, .61 - 4 * m.STEP)
  ticks(sim, s, 20)
  close(m.riverFlow(current), 0)
  close(sim.transit.profile[0], 0)
  assert.ok(w.airborne > 1 && w.arrival > 9)
  const received = w.basin
  const last = w.airborne
  ticks(sim, s, 780)
  close(w.airborne, 0)
  close(w.basin, received + last)
  assert.ok(w.head > 1.5)
  assert.equal(sim.transit.flowing(current, m.riverFlow(current)), false)
  s.worksGate = 2.2
  ticks(sim, s, 28)
  assert.ok(w.release > s.flow && w.arrival < .02)
  ticks(sim, s, 230)
  assert.ok(w.arrival > s.flow && w.level > .25)
  close(w.residual, 0)
  assert.equal(s.flow, 10.5)
})

test('Closing, spilling, dry feeds, high speed and moving sills preserve both inventories', () => {
  const s = { ...scene, worksGate: 0, worksArea: 8, worksBasin: 12, worksOutlet: 0, flow: 24 }
  const sim = new m.Simulation()
  ticks(sim, s, 120)
  const w = sim.works
  close(w.head, m.reservoirLimit)
  close(w.release, 0)
  close(w.bypass, s.flow)
  close(w.level, 0)
  close(w.residual, 0)
  Object.assign(s, { worksSpill: 24, worksCrest: .25, worksSill: 0 })
  ticks(sim, s, 600)
  close(w.release, 24)
  close(w.spill, 24)
  close(w.level, m.basinLimit)
  close(w.overflow, 24, 1e-5)
  close(w.residual, 0)
  Object.assign(s, { worksArea: 350, worksBasin: 450, flow: 0, worksSpill: 0, worksOutlet: 32 })
  const upper = w.storage
  sim.tick(s)
  close(w.storage, upper)
  close(w.head, upper / 350)
  assert.ok(w.level < .05 && w.outlet > 0)
  ticks(sim, s, 720)
  close(w.residual, 0)
  assert.deepEqual(sim.transit.uniforms(s, 0, 0, 1).slice(4,5), [1])
})

test('One hour of modulated travel, delay, half-steps, emergency spill and rapid area edits conserves to a millilitre', () => {
  const s = { ...scene }
  const w = new m.Headworks()
  const t = new m.CascadeTransit()
  const frame = m.bindWorks(s, w)
  const dt = m.STEP
  let maxError = 0
  for (let i = 0; i < Math.round(3600 / dt); i++) {
    if (i % 97 === 0) {
      s.worksGate = (i % 221) / 100
      s.worksSpeed = i % 2 ? 4 : .04
      s.worksArea = i % 3 ? 8 : 650
      s.worksBasin = i % 2 ? 950 : 12
      s.worksSill = (i % 131) / 100
      s.worksWidth = i % 2 ? 12 : .3
      s.worksOutlet = i % 2 ? 42 : 0
      s.worksSpill = i % 5 ? 0 : 24
      s.fallDirection = i % 7 ? 2 : .01
      s.fallDelay = (i % 3) * .5
      s.fallSmoothing = i % 2
      s.flow = (i % 4) * 8
      s.gravity = i % 3 ? .5 : 25
      s.hardFloor = i % 11 === 0
    }
    w.begin(frame, dt, 0)
    t.advance(frame, dt, w.release, i % 2 ? 6 : .16, w.time, w.tube)
    w.finish(frame, dt, t.discharge(0))
    if (i % 433 === 0) {
      assert.ok(w.airborne >= 0 && w.storage >= 0 && w.basin >= 0)
      assert.ok(t.profile.every(x => x >= 0 && x <= 24))
      assert.ok(t.runoff.every(x => x >= 0 && x <= 24))
      assert.ok(w.release >= 0 && w.release <= 24)
      maxError = Math.max(maxError, Math.abs(w.residual))
    }
  }
  assert.ok(maxError <= 1e-6, 'max drift ' + maxError + ' m³')
  assert.ok(w.history.length >= 300 && w.history.length <= 301)
  assert.ok(w.history.at(-1).time - w.history[0].time > 59)
  close(w.time, 3600, 1e-7)
})

test('An independently linked river changes supply once, with a fixed bed and matched water picks', () => {
  const s = { ...scene, riverEnabled: true, riverLinked: true, riverWidth: 3, riverDepth: .7,
    riverSpeed: .6, worksArea: 10, worksGate: 0 }
  const sim = new m.Simulation()
  const other = new m.Simulation()
  const live = m.renderSettings(s, sim)
  const original = { ...s }
  const bed = m.lipDraft(live)
  const point = m.riverPoint(live, 4, 0)
  ticks(sim, live, 240)
  close(sim.works.supply, s.flow * 3 * .7 * .6 / 3.15)
  close(m.riverFlow(live), 0)
  close(m.lipDraft(live), bed)
  assert.ok(m.backwater(live) > 0)
  const raised = m.riverPoint(live, 4, 0)
  close(raised.y - point.y, m.backwater(live))
  close(m.riverAt(live, raised.x, raised.z).height, raised.y, 1e-4)
  assert.equal(m.worksFrame(s), undefined)
  assert.equal(m.worksFrame(m.liveSettings(s,other)), other.works)
  assert.equal(m.worksFrame(m.copySettings(live)), sim.works)
  assert.deepEqual(s, original)
  assert.equal(m.readWorks(m.liveSettings(s,other)).active, false)
  close(m.riverFlow({ ...s, worksEnabled: false }), sim.works.supply)
  s.worksGate = .35
  ticks(sim, s, 125)
  close(m.riverFlow(m.liveSettings(s, sim)), sim.works.release)
  assert.notEqual(sim.works.release, sim.works.supply)
})

test('HEADWORKS owns the downstream waterline, with retained stains, superimposed tide, and physical picks', () => {
  const s = { ...scene, worksSill: .45, worksBasin: 30, orreryEnabled: true, orreryTide: .34 }
  const sim = new m.Simulation()
  ticks(sim, s, 330)
  const live = m.liveSettings(s, sim)
  const level = sim.works.level + m.poolTide(live, sim.time)
  assert.ok(sim.works.level > .5 && !s.floodEnabled)
  close(m.poolStage(live, sim.time), level)
  close(sim.poolLevel(s, 0, 3), level)
  const point = sim.pickPool(new Ray(new Vector3(0, 6, 3), new Vector3(0, -1, 0)), s)
  close(point.y, level, 1e-4)
  assert.ok(sim.floodMemory.snapshot().some(x => x > 0))
  assert.equal(m.floodLimit(live), m.basinLimit)
  const rows = m.equations(live, sim.time).Waterfall
  close(rows.find(x => x.label === 'Feed to lip').value, sim.works.release)
  close(rows.find(x => x.label === 'Balance error').value, 0, .0001)
  sim.tick({ ...s, hardFloor: true })
  close(sim.works.level, 0)
  close(sim.works.outlet, sim.works.arrival)
  close(sim.works.residual, 0)
  assert.equal(sim.floodMemory.snapshot(), undefined)
  for (const fallDirection of [0,-1]) {
    const reversed = { ...s, fallDirection }
    sim.tick(reversed)
    assert.equal(sim.works.active, false)
    close(m.riverFlow(reversed), s.flow)
  }
})

test('Pause, photo forks, full saves and shared links keep the exact running gate and water in transit', async () => {
  const sim = new m.Simulation()
  const s = { ...scene, fallSmoothing: .47, fallDelay: .82, worksGate: 0, worksSpeed: .13 }
  ticks(sim, s, 120)
  s.worksGate = 2.2
  ticks(sim, s, 630)
  const rig = new m.CameraRig()
  const snapshot = sim.works.snapshot()
  sim.paused = true
  sim.advance(1, s)
  assert.deepEqual(sim.works.snapshot(), snapshot)
  const copy = sim.forkForPhoto()
  assert.deepEqual(copy.works.snapshot(), snapshot)
  assert.notEqual(copy.works.tube.cells, sim.works.tube.cells)
  assert.equal(copy.works.tube.profile, copy.transit.profile)
  assert.notEqual(copy.works.tube.profile, sim.transit.profile)
  const json = m.sceneJSON(s, rig, sim, 0)
  const href = await m.shareURL(json, 'https://waterfall.test/')
  for (const text of [json, await m.readShare(new URL(href).hash)]) {
    const resumed = new m.Simulation()
    const { settings } = m.restoreScene(text, new m.CameraRig(), resumed)
    assert.deepEqual(resumed.works.snapshot(), snapshot)
    assert.equal(resumed.paused, true)
    assert.equal(resumed.works.tube.profile, resumed.transit.profile)
    assert.deepEqual(resumed.works.tube.profile, sim.transit.profile)
    const reference = sim.forkForPhoto()
    ticks(reference, s, 210)
    ticks(resumed, settings, 210)
    assert.deepEqual(resumed.works.snapshot(), reference.works.snapshot())
    assert.deepEqual(resumed.transit.snapshot(), reference.transit.snapshot())
    assert.deepEqual(resumed.floodMemory.snapshot(), reference.floodMemory.snapshot())
  }
  for (const [key, bad] of [['gate',-1], ['level',2], ['cells',[0]], ['spill', 25], ['initial',null],
    ['storage',-1], ['cells',Array(16).fill('3')], ['outlet',-1]]) {
    const data = JSON.parse(json)
    data.physics.headworks[key] = bad
    assert.throws(() => m.restoreScene(JSON.stringify(data), rig, sim), /hydraulic|inventory/)
    assert.deepEqual(sim.works.snapshot(), snapshot)
  }
  sim.clear()
  assert.equal(sim.works.snapshot(), undefined)
  assert.equal(sim.works.history.length, 0)
})

test('Metered profiles, backwater and pool height agree in all rendering passes', () => {
  const {device, maps, output, renderer, sim, rig, s} = setup({ ...scene, riverEnabled: true, worksGate: .22 })
  try {
    ticks(sim, s, 255)
    const frame = m.renderSettings(s, sim)
    renderer.render(output, rig, sim, frame, 0)
    const blocks = device.log.uniforms.filter(u => u.length === globalsLength)
    assert.ok(blocks.length > 1)
    for (const block of blocks) {
      close(readGlobal(block, 'flood')[0], sim.works.level, 1e-6)
      assert.equal(readGlobal(block, 'flood')[3], 1)
      close(readGlobal(block, 'channel')[3], m.backwater(frame), 1e-6)
      close(readGlobal(block, 'fluid')[0], sim.works.release, 1e-6)
      assert.equal(readGlobal(block, 'fallMotion')[0], 1)
      assert.deepEqual(readGlobal(block, 'discharge'), [...sim.transit.profile])
      assert.deepEqual(readGlobal(block, 'highWater'), sim.floodMemory.snapshot())
    }
    // Long exposures run a fork of the simulation. The frozen control
    // frame belongs to the original and must be rebound to the copy.
    const photo = sim.forkForPhoto()
    ticks(photo, frame, 240)
    assert.notEqual(photo.works.level, sim.works.level)
    const start = device.log.uniforms.length
    renderer.render(output, rig, photo, frame, 0)
    const shutter = device.log.uniforms.slice(start).filter(u => u.length === globalsLength)
    assert.ok(shutter.length > 1)
    for (const block of shutter) close(readGlobal(block, 'flood')[0], photo.works.level, 1e-6)
    assert.equal(m.worksFrame(frame), sim.works)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('Every wave substep follows its own arriving discharge and a continuous interpolated level', () => {
  const sim = new m.Simulation()
  const s = { ...scene, worksGate: 0, worksSpeed: 3, basin: 24, gravity: 25, travel: 2, fallDelay: .72 }
  const dev = deviceForAudit()
  const bed = dev.createBuffer({size: 512 * 512 * 4})
  const grid = new m.WaveGrid(dev, 512, bed)
  const sub = m.solverSteps(s, 512)
  assert.equal(sub, 4)
  ticks(sim, s, 400)
  const steps = 24
  const expected = []
  s.worksGate = 1.2
  for (let i = 0; i < steps; i++) {
    const before = sim.works.level
    sim.tick(s)
    const { arrival, level } = sim.works
    for (let k = 1; k <= sub; k++) expected.push([arrival / 10.5, before + (level - before) * k / sub])
  }
  grid.advance(dev.createCommandEncoder(), sim, m.renderSettings(s, sim), steps)
  const data = dev.log.uniforms.findLast(u => u.length >= 64)
  assert.equal(data.length, expected.length * 64)
  for (const [i, [q, level]] of expected.entries()) {
    close(data[i * 64 + 5], q, 1e-6)
    close(data[i * 64 + 7], level, 1e-6)
  }
  grid.destroy()
  bed.destroy()
  assert.equal(dev.log.live, 0)
})

test('A modulated sine zero cannot preload an unbounded sheet or break a save', () => {
  const sim = new m.Simulation()
  const s = m.validateSettings({
    ...scene, fallDirection: 0, routes: { fallDirection: 1 },
    shapeA: 'Sine', depthA: 50, phaseA: 180, syncA: false,
  })
  const live = m.renderSettings(s, sim)
  assert.ok(live.fallDirection > 0 && live.fallDirection < 1e-12)
  sim.tick(live)
  const w = sim.works
  // Only the first physical delivery should remain at a numerical zero.
  close(w.airborne, w.release * m.STEP)
  assert.ok(w.arrival < 1e-8)
  close(w.residual, 0)
  const resumed = new m.Simulation()
  const file = m.sceneJSON(s, new m.CameraRig(), sim, 0)
  m.restoreScene(file, new m.CameraRig(), resumed)
  assert.deepEqual(resumed.works.snapshot(), w.snapshot())
  const forward = { ...s, fallDirection: 1 }
  ticks(resumed, forward, 60)
  close(resumed.works.residual, 0)
})

test('Hard floor receives each metered parcel once at every forward speed', () => {
  const base = { ...scene, hardFloor: true, floorDrain: 0, floorRelief: 0, outfallCount: 0 }
  for (const fallDirection of [.5, 1, 2]) {
    for (const [pulse, freeze] of [[0, 0], [80, 60], [100, 100]]) {
      const sim = new m.Simulation()
      const s = { ...base, fallDirection, pulse, freeze }
      ticks(sim, s, 24)
      assert.ok(sim.works.drained > 0)
      close(sim.floor.volume, sim.works.drained, 1e-5)
      close(sim.works.residual, 0)
    }
  }
  const sim = new m.Simulation()
  const legacy = { ...base, worksEnabled: false, fallDirection: .5 }
  ticks(sim, legacy, 24)
  close(sim.floor.volume, 24 * m.STEP * legacy.flow * legacy.fallDirection, 1e-5)
})

test('Impact mist stays with the last arrival after the sluice shuts', () => {
  const fixture = setup({ ...scene, worksSpeed: 4, impactMist: 32, mistOpacity: .5 })
  const {device, maps, output, renderer, sim, rig, s} = fixture
  const draw = () => {
    device.log.draws.length = device.log.uniforms.length = 0
    renderer.render(output, rig, sim, m.renderSettings(s, sim), 0)
    const frame = device.log.uniforms.find(u => u.length === globalsLength)
    return {
      mist: device.log.draws.some(([vs,,,,,first]) => vs === 'moteVS' && first === 4096),
      metered: readGlobal(frame, 'glitter')[3],
      feed: readGlobal(frame, 'fluid')[0],
      arrival: readGlobal(frame, 'discharge')[15],
    }
  }
  try {
    ticks(sim, s, 120)
    s.worksGate = 0
    ticks(sim, s, 30)
    const tail = draw()
    assert.equal(tail.feed, 0)
    assert.ok(tail.arrival > 1 && tail.mist && tail.metered === 1)
    ticks(sim, s, 780)
    assert.equal(draw().mist, false)
    s.worksEnabled = false
    ticks(sim, s, 1)
    const bypass = draw()
    assert.equal(bypass.metered, 0)
    assert.ok(bypass.mist && bypass.feed > 0)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('A forward LFO over a suspended base preserves its high water marks in files and links', async () => {
  const s = m.validateSettings({
    ...scene, fallDirection: 0, routes: { fallDirection: 1, worksGate: 1, flow: 1 },
    shapeA: 'Square', depthA: 50, phaseA: 0, rateA: .05, syncA: false,
  })
  const sim = new m.Simulation()
  for (let i = 0; i < 60; i++) m.advanceLive(sim, 1 / 30, s)
  assert.ok(sim.works.active && sim.works.level > 0)
  assert.ok(sim.floodMemory.snapshot().some(x => x > 0))
  const json = m.sceneJSON(s, new m.CameraRig(), sim, 0)
  const url = await m.shareURL(json, 'https://waterfall.test/')
  for (const file of [json, await m.readShare(new URL(url).hash)]) {
    const resumed = new m.Simulation()
    const {settings} = m.restoreScene(file, new m.CameraRig(), resumed)
    assert.deepEqual(resumed.floodMemory.snapshot(), sim.floodMemory.snapshot())
    const reference = sim.forkForPhoto()
    for (let i = 0; i < 60; i++) {
      m.advanceLive(reference, 1 / 30, s)
      m.advanceLive(resumed, 1 / 30, settings)
    }
    assert.deepEqual(resumed.works.snapshot(), reference.works.snapshot())
    assert.deepEqual(resumed.floodMemory.snapshot(), reference.floodMemory.snapshot())
  }
})

test('boiled water leaves the balance and never reaches the basin or hard floor', () => {
  for (const hardFloor of [false, true]) for (const boilAway of [0, .25, .5, .99, 1]) {
    const s = { ...scene, hardFloor, boilAway, floorDrain: 0, floorRelief: 0,
      outfallCount: 0, worksOutlet: 0, wind: 0, spray: 0, current: 0 }
    const sim = new m.Simulation()
    let delivery = 0
    for (let i = 0; i < 240; i++) {
      sim.tick(s)
      delivery += sim.transit.discharge(0) / 120
    }
    assert.ok(delivery > 10)
    close(hardFloor ? sim.floor.volume : sim.works.basin, delivery * (1 - boilAway), 1e-5)
    close(sim.works.residual, 0)
  }
})
