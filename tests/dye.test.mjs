import { test } from 'node:test'
import { sites } from './fixtures/water-sites.mjs'
import assert from 'node:assert/strict'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const tick = (sim, s, steps) => {
  for (let n = 0; n < steps; n++) sim.tick(s)
}
const close = (a, b, eps = 1e-5) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`)
const scene = {
  ...m.preset(0),
  fallDirection: 1,
  ...m.dyeRecipes.Kingfisher,
  dyeFeed: 'Manual',
  dyeSweep: 0,
  meander: 0,
  riverShear: 0,
  riverLinked: false,
  riverVelocity: 2,
  riverLength: 10,
  riverTurbulence: 0,
  dyeStation: 20,
  dyeAcross: 6,
  pulse: 0,
  dyeDuration: 0.06,
}

test('picked river coordinates survive bends and the shaped brink', () => {
  for (const waterfallShape of ['Curtain', 'Victoria', 'Horseshoe']) {
    const s = { ...scene, waterfallShape, meander: 2.2, fallStrength: 100 }
    for (const d of [0.01, 1.15, 5.28, s.riverLength])
      for (const u of [-0.44, 0.3]) {
        const p = m.riverPoint(s, d, u)
        const picked = m.dyeSource(s, p.x, p.z)
        close(picked.dyeStation, (100 * d) / s.riverLength)
        close(picked.dyeAcross, 100 * u)
      }
    assert.equal(m.dyeSource(s, 0, 4), undefined)
  }
})

test('one dose crosses the lip and accelerates with the flight clock to the curved impact lane', () => {
  for (const gravity of [3.8, 9.81, 18.5]) {
    const s = { ...scene, gravity, waterfallShape: 'Horseshoe', foamDrift: 0, dyeMix: 0, dyeDecay: 5 }
    const sim = new m.Simulation()
    tick(sim, s, 9)
    assert.equal(sim.dye.rows.length, 0)
    assert.equal(sim.dye.dispense(s), true)
    const row = sim.dye.rows[0],
      p = row.points[1]
    close(p.z, -2)
    tick(sim, s, 60)
    close(p.z, -1)
    close(row.dose, 2 ** (-0.5 / s.dyeDecay))
    tick(sim, s, 60)
    close(p.z, 0)
    // A tall sheet keeps its arc but may take longer to reach the pool.
    const flight = m.airTime(s)
    const before = Math.ceil(flight / m.STEP) - 1
    tick(sim, s, before)
    assert.equal(p.stage, 0)
    close(p.z, (before * m.STEP) / flight)
    assert.equal(sim.dye.hit, 0)
    sim.tick(s)
    assert.equal(p.stage, 1)
    assert.ok(sim.dye.hit > 0.4)
    const expected = m.dyeCurrent(s, sim.transit, sim.time).land(0.06)
    close(p.x, expected.x)
    close(p.z, expected.z)
    sim.tick(s)
    assert.equal(sim.dye.hit, 0)
  }
})

test('reversal returns a dyed parcel to the channel, and a closed or frozen river cannot teleport it', () => {
  const sim = new m.Simulation()
  sim.dye.dispense(scene)
  tick(sim, scene, 157)
  const p = sim.dye.rows[0].points[1]
  assert.ok(p.z > 0.1 && p.z < 0.8)
  const z = p.z
  tick(sim, { ...scene, fallDirection: 0 }, 101)
  close(p.z, z)
  tick(sim, { ...scene, riverLinked: true, fallDirection: -1 }, 61)
  assert.ok(p.z < -0.1)
  const frozen = sim.dye.snapshot()
  tick(sim, { ...scene, freeze: 100 }, 100)
  assert.deepEqual(sim.dye.snapshot(), frozen)
  sim.dye.clear()
  const off = { ...scene, flow: 0 }
  sim.dye.dispense(off)
  tick(sim, off, 311)
  close(sim.dye.rows[0].points[1].z, 0)
})

test('dye diffusion widens and dilutes while the source and motion follow fixed simulation time', () => {
  const s = { ...scene, dyeFeed: 'Pulse', dyeMix: 75, dyeInterval: 1, dyeDuration: 0.2 }
  const a = new m.Simulation(),
    b = new m.Simulation()
  for (let i = 0; i < 36; i++) a.advance(0.1, s)
  for (let i = 0; i < 216; i++) b.advance(1 / 60, s)
  assert.deepEqual(a.dye.snapshot(), b.dye.snapshot())
  assert.equal(a.dye.rows.filter((r) => !r.joined).length, 4)
  const row = a.dye.rows[0]
  const radius = 0.37 * s.dyeWidth
  close(row.radius ** 2, radius ** 2 + 2 * m.dyeDiffusion(s) * 3.6)
  close(row.radius * row.dose, radius * s.dyeDose * 2 ** (-3.6 / s.dyeDecay))
})

test('hold, bypass, pause, isolated shutter and full queue links preserve the print without accumulating state', async () => {
  const sim = new m.Simulation(),
    rig = new m.CameraRig()
  const s = { ...scene, ...m.dyeRecipes.Porcelain, whirlSpeed: 2.2 }
  rig.frame(s)
  tick(sim, s, 2400)
  const before = sim.dye.snapshot()
  assert.equal(sim.dye.rows.length, m.dyeLimit)
  sim.paused = true
  sim.advance(0.1, s)
  assert.deepEqual(sim.dye.snapshot(), before)
  const shadow = sim.forkForPhoto()
  tick(shadow, s, 8)
  assert.notDeepEqual(shadow.dye.snapshot(), before)
  assert.deepEqual(sim.dye.snapshot(), before)
  const held = { ...s, dyeHold: true }
  sim.tick(held)
  const print = sim.dye.snapshot()
  tick(sim, held, 200)
  tick(sim, { ...s, dyeEnabled: false }, 120)
  assert.deepEqual(sim.dye.snapshot(), print)
  const json = m.sceneJSON(held, rig, sim, 0)
  const link = await m.shareURL(json, 'https://example.com')
  const copy = new m.Simulation()
  const back = m.restoreScene(await m.readShare(new URL(link).hash), new m.CameraRig(), copy)
  assert.deepEqual(back.settings, held)
  assert.deepEqual(copy.dye.snapshot(), print)
  tick(copy, s, 32)
  tick(sim, s, 32)
  assert.deepEqual(copy.dye.snapshot(), sim.dye.snapshot())
  const intact = sim.dye.snapshot()
  const invalid = JSON.parse(json)
  invalid.physics.dye.rows = btoa('x'.repeat(37 * (m.dyeLimit + 1)))
  assert.throws(() => m.restoreScene(JSON.stringify(invalid), rig, sim))
  invalid.physics.dye.rows = btoa('x'.repeat(36) + String.fromCharCode(255))
  assert.throws(() => m.restoreScene(JSON.stringify(invalid), rig, sim))
  assert.deepEqual(sim.dye.snapshot(), intact)
  sim.clear()
  assert.equal(sim.dye.snapshot(), undefined)
})

test('pulse arrivals arm the pigment follower and trigger without connecting an audio source', () => {
  const s = {
    ...scene,
    dyeFeed: 'Pulse',
    dyeInterval: 2,
    dyeDuration: 0.2,
    chainLanes: { audioSynthTone: 28, audioEarly: 29 },
    routes: { audioSynthTone: 16, audioEarly: 16 },
  }
  const chain = new m.Sidechain(
    () => assert.fail('no external audio'),
    () => s,
  )
  const sim = new m.Simulation()
  chain.syncWater(sim, s)
  tick(sim, s, 120)
  assert.equal(chain.lane(28), 0)
  assert.equal(chain.lane(29), 0)
  tick(sim, s, Math.ceil(m.airTime(s) * 120) + 4)
  assert.ok(chain.lane(28) > 0.1)
  assert.ok(chain.lane(29) > 0.1)
  assert.equal(chain.scene.trigger(29).count, 1)
  tick(sim, s, 240)
  assert.equal(chain.scene.trigger(29).count, 2)
  assert.equal(chain.mode, undefined)
  assert.equal(chain.pickup, undefined)
  sim.tick({ ...s, dyeHold: true })
  assert.equal(chain.lane(28), 0)
  assert.equal(chain.lane(29), 0)
  sim.tick(s)
  assert.equal(chain.scene.trigger(29).count, 2)
  sim.tick({ ...s, dyeEnabled: false })
  assert.equal(chain.lane(28), 0)
  sim.tick(s)
  assert.equal(chain.scene.trigger(29).count, 2)
})

test('pigment recipes, five-stop transfers, zone sends and numeric modulation are ordinary settings', () => {
  for (const patch of Object.values(m.dyeRecipes)) {
    const s = m.validateSettings({ ...scene, ...patch })
    const ramp = m.dyeRamp(s)
    assert.equal(ramp.length, 5)
    const transfer = m.probePalette(ramp, 'Sheet')
    assert.equal(transfer.zoneSheetPalette, 100)
    assert.equal(transfer.zonePoolPalette, 0)
    const read = m.loadPigments({ ...s, ...transfer })
    assert.deepEqual(m.dyeRamp({ ...s, ...read }), ramp)
    const route = m.editMapping(s, { key: 'dyeDose', bit: 1, amount: 0.8 })
    const mapped = m.validateSettings({ ...s, ...route })
    assert.ok(mapped.routes.dyeDose & 1)
  }
})

test('atlas deposition sleeps on bypass, reuses held fields and releases quality-dependent storage', () => {
  const { s, sim, device, renderer, output, rig, maps } = setup({
    ...m.dyeRecipes.Kingfisher,
    quality: 'Low',
  })
  const draw = (patch) => renderer.render(output, rig, sim, { ...s, ...patch }, 0)
  const count = () => device.log.draws.filter(([, id]) => id === 'dyeFS').length
  draw({ dyeEnabled: false })
  assert.equal(renderer.dyeAtlas, undefined)
  assert.equal(count(), 0)
  draw({ dyeFeed: 'Manual' })
  assert.equal(renderer.dyeAtlas, undefined)
  tick(sim, s, 300)
  draw({})
  assert.equal(count(), 1)
  const first = renderer.dyeAtlas
  assert.equal(first.size, 384)
  const field = device.log.uniforms.filter((u) => u.length === globalsLength).at(-1)
  assert.equal(readGlobal(field, 'dyeC')[3], 1)
  draw({ dyeHold: true, dyeAHue: 12 })
  assert.equal(count(), 1)
  draw({ quality: 'Ultra' })
  assert.equal(first.image.disposed, true)
  assert.equal(count(), 2)
  draw({ dyeEnabled: false })
  assert.equal(renderer.dyeAtlas, undefined)
  renderer.destroy()
  maps.destroy()
  output.destroy()
  assert.equal(device.log.live, 0)
})

test('one click is visible while paused and one undo restores a cleared dose and both clocks', () => {
  const sim = new m.Simulation()
  sim.paused = true
  assert.equal(sim.dye.dispense(scene), true)
  const before = sim.dye.snapshot()
  assert.equal(sim.dye.rows.length, 1)
  sim.advance(0.12, scene)
  assert.deepEqual(sim.dye.snapshot(), before)
  for (const blocked of [
    { dyeEnabled: false },
    { riverEnabled: false },
    { dyeDose: 0 },
    { dyeHold: true },
    { freeze: 100 },
  ])
    assert.equal(sim.dye.dispense({ ...scene, ...blocked }), false)
  sim.dye.wash()
  assert.equal(sim.dye.snapshot(), undefined)
  sim.dye.wash()
  assert.equal(sim.dye.undoWash(), true)
  assert.deepEqual(sim.dye.snapshot(), before)
  assert.equal(sim.dye.undoWash(), false)
  sim.paused = false
  sim.advance(0.1, scene)
  assert.equal(sim.dye.rows.length, 2)
  assert.equal(sim.dye.rows[1].joined, true)
  assert.equal(sim.dye.dispense({ ...scene, dyeAcross: 40 }), true)
  assert.equal(sim.dye.rows.at(-1).joined, false)
  sim.dye.dispense({ ...scene, dyeFeed: 'Continuous' })
  close(sim.dye.rows.at(-1).dose, 2 * scene.dyeDose)
  sim.dye.dispense({ ...scene, dyeFeed: 'Continuous', dyeDose: 2.8 })
  close(sim.dye.rows.at(-1).dose, 3)
})

test('independent opposing currents meet at the crest and stopped releases leave only one cap per pigment', () => {
  const sim = new m.Simulation()
  sim.dye.dispense(scene)
  tick(sim, scene, 158)
  const jet = sim.dye.rows[0].points[1]
  assert.ok(jet.z > 0)
  tick(sim, { ...scene, fallDirection: -1 }, 141)
  close(jet.z, 0)
  // An exact endpoint is representable in a saved float32 section.
  // Holding the jet there must avoid a zero-duration impact division.
  jet.z = 1
  sim.tick({ ...scene, fallDirection: 0 })
  assert.equal(jet.stage, 0)
  close(jet.z, 1)
  sim.tick(scene)
  assert.equal(jet.stage, 1)
  assert.ok(Number.isFinite(jet.x + jet.z))
  sim.dye.clear()
  const still = { ...scene, riverVelocity: 0, fallDirection: 0, dyeFeed: 'Continuous' }
  tick(sim, still, 630)
  assert.ok(sim.dye.rows.length > 3)
  const geometry = new m.DyeGeometry()
  assert.equal(geometry.fill(sim.dye, still, 384), 3)
  close(geometry.data[12], m.stationWidth(still, 2))
  close(geometry.data[12], m.riverPoint(still, 2, 0.5).x - m.riverPoint(still, 2, -0.5).x)
})

test('foam eddies turn back outside both shoulders and follow the width of the landing', () => {
  const sim = new m.Simulation()
  const base = {
    ...scene, waterfallShape: 'Curtain', fallStrength: 0, riverEnabled: false, flow: 10.5,
    fallDelay: 0, foamDrift: 1, foamCurl: 1.4, current: 0, whirlSpeed: 0, freeze: 0, impactWidth: 1,
  }
  for (const lip of [.7, 1.05, 1.4]) {
    const s = { ...base, lip }
    const field = m.dyeCurrent(s, sim.transit, 0)
    const straight = m.dyeCurrent({ ...s, foamCurl: 0 }, sim.transit, 0)
    const center = field.land(0)
    const span = field.land(.5).x - center.x + .11
    for (const side of [-1, 1]) {
      const x = center.x + side * 1.18 * span
      const z = center.z + 1
      assert.ok(field.velocity(x, z).vz < 0, 'outer edge returns toward the falls')
      assert.ok(straight.velocity(x, z).vz > 0, 'without curl the sheet spreads downstream')
      assert.ok(field.velocity(center.x + side * .55 * span, z).vz > 0, 'inner edge carries foam away')
      for (const patch of [{ flow: 0 }, { foamDrift: 0 }, { freeze: 100 }, { fallDirection: 0 }]) {
        const stopped = m.dyeCurrent({ ...s, ...patch }, sim.transit, 0).velocity(x, z)
        close(stopped.vx, 0)
        close(stopped.vz, 0)
      }
    }
  }
})

test('pool pigment follows the shared drift, changes direction in a vortex and respects dry cells', () => {
  const sim = new m.Simulation()
  const s = {
    ...scene,
    dyeStation: 0,
    foamFilm: 1,
    foamDrift: 1,
    whirlX: 0,
    whirlZ: 2,
    whirlRadius: 1,
    whirlDraw: 0,
  }
  const velocity = (whirlSpeed) => m.dyeCurrent({ ...s, whirlSpeed }, sim.transit, 0).velocity(1, 2)
  const l = velocity(-2),
    r = velocity(2),
    n = velocity(0)
  close(l.vx, r.vx)
  close((l.vz + r.vz) / 2, n.vz)
  assert.ok(r.vz > n.vz + 1)
  sim.dye.dispense(s)
  for (let i = 0; i < 185; i++) sim.dye.advance(s, sim.transit, i * m.STEP, m.STEP, { at: () => 1 })
  const p = sim.dye.rows[0].points[1]
  const landing = m.dyeCurrent(s, sim.transit, 0).land(0.06)
  assert.equal(p.stage, 1)
  close(p.x, landing.x)
  close(p.z, landing.z)
  for (let i = 0; i < 59; i++) sim.dye.advance(s, sim.transit, i * m.STEP, m.STEP, { at: () => -1 })
  assert.ok(Math.hypot(p.x - landing.x, p.z - landing.z) > 0.05)
})

test('a dye step reads the river and the foam curl a few times however long the print, for the same current', () => {
  const s = m.preset(m.presets.findIndex((p) => p.name === 'Ribbon Candy, Still Warm'))
  const sim = new m.Simulation()
  tick(sim, s, 1200)
  assert.equal(sim.dye.rows.length, 320)
  // Ten steps, because one that releases a new section reads a few more.
  for (let i = 0; i < 10; i++) {
    const reads = { riverSpeed: 0, foamCurl: 0 }
    sim.tick(new Proxy(s, { get(target, key) {
      if (key in reads) reads[key]++
      return target[key]
    } }))
    assert.ok(reads.riverSpeed < 20 && reads.foamCurl < 20, JSON.stringify(reads))
  }
  for (const waterfallShape of ['Curtain', 'Victoria', 'Horseshoe'])
    for (const change of [{}, { fallDirection: -1 }, { riverLinked: false }, { flow: 0.2 }, { worksEnabled: true }]) {
      const s = { ...m.preset(0), waterfallShape, fallStrength: 80, ...change }
      const reach = m.riverReach(s)
      for (const d of [0, 0.3, 1.2, 2.7, 4, s.riverLength])
        for (const u of [-0.5, -0.17, 0.4])
          assert.deepEqual(m.stationVelocity(s, d, u, reach.velocity, reach), m.stationVelocity(s, d, u))
    }
})

test('a Probe line picks its end and centre colors, and a palette with two stops blends in linear light', () => {
  const ramp = ['#c50d39', '#eb813f', '#ebe8bd', '#828017', '#297962']
  const colors = m.dyeRamp({ ...scene, ...m.pigmentRamp(ramp) })
  for (const i of [0, 2, 4]) assert.equal(colors[i], ramp[i])
  const bw = m.dyeRamp({ ...scene, ...m.pigmentRamp(['#000000', '#ffffff']) })
  assert.equal(bw[2], '#bcbcbc')
  assert.deepEqual(m.dyePatch('A', 'not a hex'), {})
  assert.deepEqual(m.pigmentRamp([]), {})
  for (const key of Object.keys(m.dye.controls)) {
    const mapping = m.editMapping(scene, { key, bit: 1, amount: 0.27 })
    assert.ok(m.validateSettings({ ...scene, ...mapping }).routes[key] & 1)
  }
})

test('Photo PNG metadata round-trips held sections and the solver can load an earlier scene with no dye', async () => {
  const sim = new m.Simulation(),
    rig = new m.CameraRig()
  const s = { ...scene, ...m.dyeRecipes.Porcelain }
  rig.frame(s)
  tick(sim, s, 480)
  const json = m.sceneJSON({ ...s, dyeHold: true }, rig, sim, 0)
  const plan = m.photoPlan(8, 5, { edge: 0, samples: 1, budget: 'Small' })
  const blob = await m.encodePhoto(
    plan,
    [new Blob([new Uint8Array(160)])],
    json,
    new AbortController().signal,
    () => {},
  )
  const restored = new m.Simulation()
  const held = m.restoreScene(await m.sceneFromPNG(blob), new m.CameraRig(), restored)
  assert.equal(held.settings.dyeHold, true)
  assert.deepEqual(restored.dye.snapshot(), sim.dye.snapshot())
  const previous = JSON.parse(json)
  delete previous.physics.dye
  for (const key of Object.keys(m.dyeDefaults)) delete previous.settings[key]
  const legacy = m.restoreScene(JSON.stringify(previous), rig, restored)
  assert.equal(legacy.settings.dyeEnabled, false)
  assert.equal(restored.dye.snapshot(), undefined)
})

test('A/B keeps two independent pigment fields and sends the right held state to interleaved 4K passes', () => {
  const { renderer, rig, sim, device, output, maps, s } = setup({
    ...scene,
    quality: 'Ultra',
    dyeHold: true,
    reflection: 0,
    shadows: false,
  })
  const budget = new m.DeviceBudget()
  budget.limits = m.deviceProfiles.Battery
  const stage = new m.Stage(budget)
  stage.camera = rig
  stage.sim = sim
  stage.attach(renderer)
  sim.dye.dispense({ ...s, dyeHold: false })
  const a = sim.dye.snapshot()
  const mix = new m.Crossfader({ index: 0, settings: s }, 0)
  mix.mode = 'Match'
  mix.seek(1)
  const other = { ...s, ...m.dyeRecipes.Porcelain, dyeHold: true }
  mix.edit(other)
  const next = (amount) => {
    mix.seek(amount)
    const f = mix.frame()
    stage.scrub(f)
    stage.draw(output, f.settings, 0, 0, 0)
    return f.settings
  }
  const plan = m.photoPlan(3840, 2160, { edge: 3840, samples: 1, budget: 'Normal' })
  const target = device.createTexture({ size: [plan.passWidth, plan.passHeight], format: 'rgba16float' })
  try {
    next(0.28)
    assert.equal(stage.renderer.dyeAtlas.size, 384)
    const b = stage.arriving.sim
    tick(b, { ...other, dyeHold: false }, 390)
    const print = b.dye.snapshot()
    assert.notDeepEqual(a, print)
    const settings = next(0.71)
    assert.equal(stage.sim, b)
    assert.notEqual(stage.renderer.dyeAtlas.image, stage.arriving.renderer.dyeAtlas.image)
    device.log.uniforms.length = 0
    for (let i = 0; i < 4; i++) {
      stage.draw(target, settings, 0, 0, 0, 1, undefined, {
        plan,
        offset: m.photoSample(plan, i, 0),
        detail: 'Current',
      })
    }
    const frames = device.log.uniforms.filter((data) => data.length === globalsLength)
    assert.equal(frames.length, 8)
    for (const data of frames) {
      assert.equal(readGlobal(data, 'dyeC')[3], 1)
      assert.deepEqual(readGlobal(data, 'screen').slice(0, 2), [3840, 2160])
    }
    const clocks = frames.map((data) => readGlobal(data, 'dyeTravel')[0])
    assert.equal(clocks.filter((x) => x === Math.fround(print.travel)).length, 4)
    assert.equal(clocks.filter((x) => x === 0).length, 4)
    next(0.3)
    assert.equal(stage.sim, sim)
    assert.deepEqual(sim.dye.snapshot(), a)
    assert.deepEqual(b.dye.snapshot(), print)
  } finally {
    stage.destroy()
    target.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('Dye lead-in prepares a held print at frame zero without moving either simulation clock or replaying lost impacts', () => {
  const { s, renderer, output, sim, device, rig, maps } = setup({
    ...scene,
    dyeFeed: 'Continuous',
    dyeLead: 4.05,
    dyeHold: true,
  })
  try {
    const initial = sim.transit.snapshot()
    renderer.render(output, rig, sim, s, 0)
    const snapshot = sim.dye.snapshot()
    assert.equal(sim.time, 0)
    assert.deepEqual(sim.transit.snapshot(), initial)
    assert.equal(sim.dye.hit, 0)
    assert.equal(sim.dye.rows.length, 98)
    assert.ok(sim.dye.rows.some((row) => row.landed))
    renderer.render(output, rig, sim, s, 0)
    assert.deepEqual(sim.dye.snapshot(), snapshot)
    sim.dye.wash()
    assert.equal(sim.dye.prime(s, 0), false)
    const empty = m.sceneJSON(s, rig, sim, 0)
    const restored = new m.Simulation()
    m.restoreScene(empty, new m.CameraRig(), restored)
    restored.tick(s)
    assert.equal(restored.dye.rows.length, 0)
    assert.equal(sim.dye.undoWash(), true)
    assert.deepEqual(sim.dye.snapshot(), snapshot)
    const copy = new m.Simulation()
    copy.dye.copy(sim.dye)
    assert.equal(copy.dye.prime(s, 0), false)
    assert.deepEqual(copy.dye.snapshot(), snapshot)
    assert.ok(sim.dye.prime({ ...s, dyeLead: 1 }, 0, undefined, true))
    assert.equal(sim.dye.rows.length, 24)
    assert.ok(sim.dye.undoWash())
    assert.deepEqual(sim.dye.snapshot(), snapshot)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('Cold and live lead-in agree. Manual, frozen, dry and disabled feeds stay empty.', () => {
  const s = { ...scene, dyeLead: 6, dyeFeed: 'Pulse', dyeInterval: 1.5, dyeDuration: 0.75 }
  const a = new m.Simulation(),
    b = new m.Simulation()
  assert.ok(a.dye.prime(s, 0))
  a.tick(s)
  b.tick(s)
  assert.deepEqual(a.dye.snapshot(), b.dye.snapshot())
  assert.ok(a.dye.rows.length > 40)
  for (const patch of [
    { dyeFeed: 'Manual' },
    { freeze: 100 },
    { riverEnabled: false },
    { dyeEnabled: false },
    { dyeDose: 0 },
    { dyeLead: 0 },
  ]) {
    const c = new m.Simulation()
    assert.equal(c.dye.prime({ ...s, ...patch }, 0), false)
    assert.equal(c.dye.snapshot(), undefined)
  }
  const d = new m.Simulation()
  d.dye.dispense(s)
  assert.equal(d.dye.prime(s, 0), false)
  assert.equal(d.dye.rows.length, 1)
})

test('Chroma Flow can pick and dose every Waterway channel without changing the architecture', () => {
  for (const destination of m.destinations) for (const entry of m.entrances) {
    for (const source of [...m.rivers, 'Hidden']) {
      const choices = { destination, entry, source }
      const s = m.sceneFrame(m.applyPatch(scene, {
        ...sites[destination], waterwayEntry: entry, riverEnabled: source !== 'Hidden',
        waterwaySource: source === 'Hidden' ? 'Match' : source,
      }))
      const ink = new m.DyeFlow()
      const p = m.riverPoint(s, 2, 0.1)
      const nozzle = m.dyeSource(s, p.x, p.z)
      if (source === 'Hidden') {
        assert.equal(nozzle, undefined)
        assert.equal(ink.dispense(s), false)
        assert.equal(ink.rows.length, 0)
        continue
      }
      assert.ok(nozzle, JSON.stringify(choices))
      close(nozzle.dyeStation, 20)
      close(nozzle.dyeAcross, 10)
      assert.ok(ink.dispense(s), JSON.stringify(choices))
      close(ink.rows[0].points[1].z, -2)
      assert.deepEqual(m.route(s), choices)
    }
  }
})

test('all six Follow the Water scenes carry each dye feed down to the basin', () => {
  for (const name of ['Check In at the Weir', 'Room With an Aqueduct', 'The Canal Goes Indoors',
    'Fluorescent Headwaters', 'Night Gate Seven', 'First Shift at the Baths']) {
    const index = m.presets.findIndex(p => p.name === name)
    assert.ok(index >= 0, name)
    const base = m.preset(index)
    for (const feed of ['Continuous', 'Pulse', 'Manual']) {
      const s = m.sceneFrame(m.applyPatch(base, { ...m.dyeRecipes.Kingfisher, dyeStation: 12, dyeFeed: feed }))
      const ink = new m.DyeFlow()
      const clock = new m.CascadeTransit()
      if (feed === 'Manual') assert.ok(ink.dispense(s))
      let upstream = false, falling = false, landed = false
      for (let i = 0; i < 8 * 60 && !landed; i++) {
        clock.advance(s, 1/60, m.riverFlow(s), m.fallTime(s), i/60)
        ink.advance(s, clock, i/60, 1/60)
        for (const row of ink.rows) {
          const p = row.points[1]
          upstream ||= p.stage === 0 && p.z < 0
          falling ||= p.stage === 0 && p.z > 0
          landed ||= p.stage === 1
        }
      }
      assert.ok(upstream && falling && landed, name + ' ' + feed)
      assert.deepEqual(m.route(base), m.route(s))
      const stored = ink.snapshot()
      ink.wash()
      assert.ok(ink.undoWash())
      assert.deepEqual(ink.snapshot(), stored)
    }
  }
})
