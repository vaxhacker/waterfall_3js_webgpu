import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { restoreScene, sceneJSON, validateSettings } from './packages/waterfall-core/src/sim/config'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { warmSkipPreview } from './packages/waterfall-core/src/gpu/scene-stills'
      export { Simulation, STEP, collide } from './packages/waterfall-core/src/sim/dynamics'
      export { defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { SkipSchedule, skipRecipes } from './packages/waterfall-core/src/sim/skipping'
      export { stoneProfiles, stoneTints, stoneDefaults } from './packages/waterfall-core/src/sim/stone'
      export { searchSettings } from './packages/waterfall-core/src/ui/catalog'
      export { Terrain } from './packages/waterfall-core/src/sim/terrain'
      export { landscape } from './packages/waterfall-core/src/gpu/landscape'
    `,
    resolveDir: process.cwd(),
  },
  target: 'es2022',
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  CameraRig,
  restoreScene,
  sceneJSON,
  validateSettings,
  Simulation,
  prepare,
  warmSkipPreview,
  collide,
  preset,
  presets,
  STEP,
  defaults,
  SkipSchedule,
  skipRecipes,
  stoneProfiles,
  stoneTints,
  stoneDefaults,
  searchSettings,
  Terrain,
  landscape,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const profile = { ...defaults, autoSkip: true, skipBurst: 3, skipGap: 0.1, skipInterval: 1, skipJitter: 0 }

function launches(settings, ticks) {
  const schedule = new SkipSchedule()
  const shots = []
  for (let i = 0; i < ticks; i++) {
    const launch = schedule.tick(STEP, settings)
    if (launch) shots.push(i)
  }
  return shots
}

test('automatic throws are opt-in, evenly timed and fit even the shortest group', () => {
  assert.equal(defaults.skipGlow, 0)
  assert.deepEqual(launches(defaults, 1200), [])
  assert.deepEqual(launches(profile, 240), [0, 12, 24, 120, 132, 144])
  assert.deepEqual(
    launches({ ...profile, skipBurst: 6, skipGap: 1, skipInterval: 0.25 }, 31),
    [0, 5, 10, 15, 20, 25, 30],
  )
})

test('pause, time scale, stop and clear control the same simulation-time schedule', () => {
  const sim = new Simulation()
  const slow = { ...profile, timeScale: 0.5 }
  sim.advance(0.1, slow)
  assert.equal(sim.bodies.length, 1)
  const before = sim.skipSchedule.snapshot()
  sim.paused = true
  sim.advance(0.1, slow)
  assert.deepEqual(sim.skipSchedule.snapshot(), before)
  sim.paused = false
  sim.advance(0.1, slow)
  assert.equal(sim.bodies.length, 1)
  sim.tick(slow)
  assert.equal(sim.bodies.length, 2)
  sim.tick(defaults)
  assert.equal(sim.skipSchedule.snapshot().pattern, null)
  assert.equal(sim.bodies.length, 2)
  sim.tick(slow)
  assert.equal(sim.bodies.length, 3)
  sim.clear()
  sim.advance(0.1, slow)
  assert.deepEqual(sim.skipSchedule.snapshot(), before)
  assert.equal(sim.bodies.length, 1)
})

test('changing pattern starts a fresh group and narrow banks constrain launch points', () => {
  const schedule = new SkipSchedule()
  const channel = { at: (x) => (Math.abs(x) > 1 ? 0.7 : -1) }
  const cross = { ...profile, skipPattern: 'Crossfire', skipWidth: 4, skipSpread: 20 }
  const first = schedule.tick(STEP, cross, channel)
  assert.ok(first.x >= -1 && first.x < 0 && first.heading > 0)
  assert.equal(schedule.tick(STEP, cross, channel), undefined)
  const fan = schedule.tick(STEP, { ...cross, skipPattern: 'Fan' }, channel)
  assert.equal(fan.x, 0)
  assert.ok(fan.heading < 0)
  assert.equal(schedule.tick(STEP, cross, { at: () => 1 }), undefined)
})

test('all five recipes launch real, skipping stones in the default landscape', () => {
  const { vertices, solidCount } = landscape(defaults, true)
  const terrain = new Terrain(vertices, solidCount, defaults.basin, defaults.depth)
  for (const { name, options } of skipRecipes) {
    const s = validateSettings({ ...defaults, ...options })
    const sim = new Simulation()
    sim.terrain = terrain
    sim.tick(s)
    const stone = sim.bodies.find((b) => b.kind === 'stone')
    assert.ok(stone, name)
    assert.equal(stone.radius, s.skipRadius)
    assert.ok(Math.abs(stone.v.y + s.gravity * STEP) < 1e-8, name)
    for (let i = 1; i < 100 && !stone.skips; i++) sim.tick(s)
    assert.ok(stone.skips > 0, name)
    assert.ok(sim.rings[3] > 0 && sim.impacts.length > 0, name)
    assert.ok(
      sim.bodies.some((b) => b.kind === 'drop'),
      name,
    )
  }
})

test('the preview lands the first automatic skip without moving the shot clock or replaying impacts', () => {
  const s = { ...preset(presets.findIndex((p) => p.name === 'Nothing but Rings')), quality: 'Low' }
  const sim = new Simulation()
  sim.terrain = prepare(s, true).terrain
  sim.time = sim.signalTime = 3.17
  warmSkipPreview(sim, { ...s, autoSkip: false })
  assert.equal(sim.bodies.length, 0)
  assert.equal(sim.rings[3], 0)
  warmSkipPreview(sim, s)
  assert.equal(sim.time, 3.17)
  assert.equal(sim.signalTime, 3.17)
  assert.equal(sim.impacts.length, 0)
  assert.ok(sim.rings[3] > 0 && sim.rings[2] < sim.time && sim.rings[2] > sim.time - 1 / 3)
})

test('the ferryman’s toll marks the first stone of each group with a water tap', () => {
  const s = preset(presets.findIndex((p) => p.name === 'The Ferryman’s Toll'))
  assert.ok(s.autoSkip && s.audioEuclid && s.audioRing1Level)
  assert.equal(s.audioRing1Pulses, 1)
  assert.equal(s.audioSwing + s.audioHumanize + s.skipJitter, 0)
  const step = 15 / s.audioTempo
  const cycle = s.audioRing1Steps * step
  assert.equal(cycle, s.skipInterval / s.timeScale)
  const sim = new Simulation()
  sim.terrain = prepare(s).terrain
  const first = []
  sim.waterInput = {
    sampleWater() {},
    impact(_, sensor, energy) {
      if (sensor !== 'senseStone' || !energy) return
      const time = sim.time / s.timeScale
      first[Math.floor(time / cycle)] ??= time
    },
  }
  for (let i = 0; i < 3; i++) {
    while (sim.time < (i + 1) * s.skipInterval - STEP / 2) sim.tick(s)
    assert.ok(Math.abs(first[i] - i * cycle - s.audioRing1Rotation * step) <= 0.02)
  }
})

test('Nothing but Rings lands each first skip in view on the water tap', () => {
  const s = preset(presets.findIndex((p) => p.name === 'Nothing but Rings'))
  const sim = new Simulation()
  sim.terrain = prepare(s).terrain
  const camera = new CameraRig()
  camera.frame(s)
  const bar = 240 / s.audioTempo
  const offset = (bar * s.audioRing1Rotation) / s.audioRing1Steps
  const contacts = []
  sim.waterInput = {
    sampleWater() {},
    impact(_, sensor, energy, x, z) {
      if (sensor !== 'senseStone' || !energy) return
      const time = sim.time / s.timeScale
      const index = Math.floor(time / bar)
      contacts[index] ??= { time, x, z }
    },
  }
  while (sim.time < 12 * bar * s.timeScale - STEP / 2) sim.tick(s)
  const keys = new Set()
  for (let i = 0; i < 12; i++) {
    assert.ok(contacts[i], `missing impact in bar ${i + 1}`)
    const { time, x, z } = contacts[i]
    assert.ok(Math.abs(time - i * bar - offset) <= STEP / s.timeScale + 1e-6)
    camera.advance(time - (contacts[i - 1]?.time ?? 0), s, keys)
    camera.update(16 / 9, s.fov, 0, s)
    const p = new Vector3(x, 0, z).applyMatrix4(camera.vp)
    assert.ok(Math.abs(p.x) < 0.8 && Math.abs(p.y) < 0.8 && p.z > 0 && p.z < 1)
  }
})

function firstImpact(patch) {
  const sim = new Simulation()
  const settings = { ...defaults, force: 10, wind: 0, skipMist: 0, ...patch }
  sim.skip(new Vector3(0, 0, 7), new Vector3(0, 0, -1), settings)
  const stone = sim.bodies[0]
  // Editing the panel between release and contact changes only later shots.
  const next = { ...settings, ...stoneDefaults, spin: 0 }
  for (let i = 0; i < 100 && !sim.impacts.length; i++) sim.tick(next)
  assert.ok(sim.impacts.length)
  return stone
}

test('English bends skips relative to the throw, with no speed gain or turn at zero spin', () => {
  const straight = firstImpact({ skipEnglish: 0 })
  const left = firstImpact({ skipEnglish: -100 })
  const right = firstImpact({ skipEnglish: 100 })
  const stopped = firstImpact({ skipEnglish: 100, spin: 0 })
  for (const rock of [straight, left, right, stopped]) assert.equal(rock.skips, 1)
  assert.ok(left.v.x < -1 && right.v.x > 1)
  assert.equal(left.v.x, -right.v.x)
  assert.equal(left.angle, -right.angle)
  assert.equal(straight.v.x, 0)
  assert.equal(stopped.v.x, 0)
  assert.ok(Math.abs(straight.v.length() - right.v.length()) < 1e-9)
})

test('profiles change lift, and every mineral and shape round-trips through settings', () => {
  assert.equal(firstImpact({ skipShape: 'Disc', force: 6 }).skips, 1)
  assert.equal(firstImpact({ skipShape: 'Cobble', force: 6 }).skips, 0)
  for (const [skipShape, profile] of Object.entries(stoneProfiles)) {
    assert.ok(Number.isInteger(profile.mesh))
    for (const [skipColor, tint] of Object.entries(stoneTints)) {
      const s = { ...defaults, skipShape, skipColor }
      const verified = validateSettings(s)
      assert.equal(verified.skipShape, skipShape)
      assert.equal(verified.skipColor, skipColor)
      assert.equal(Math.fround(tint), tint)
    }
  }
  assert.throws(() => validateSettings({ ...defaults, skipColor: 'Unknown' }), /skipColor/)
  assert.throws(() => validateSettings({ ...defaults, skipShape: 'Unknown' }), /skipShape/)
  assert.throws(() => validateSettings({ ...defaults, skipEnglish: -101 }), /invalid number/)
  assert.ok(searchSettings('rock shape').includes('skipShape'))
  assert.ok(searchSettings('rock size').includes('skipRadius'))
  assert.ok(searchSettings('jade stone').includes('skipColor'))
  assert.ok(searchSettings('English spin').includes('skipEnglish'))
})

test('automatic and manual stones keep individual releases across saves and older scenes still load', () => {
  const sim = new Simulation()
  const camera = new CameraRig()
  const first = { spin: 33, skipEnglish: -75, skipColor: 'Jade', skipShape: 'Oval' }
  const next = { spin: 12, skipEnglish: 70, skipColor: 'Jasper', skipShape: 'Tile' }
  sim.tick({ ...profile, ...first })
  sim.skip(new Vector3(1, 0, 3), new Vector3(1, 0, 0), { ...defaults, ...next, skipRadius: 0.26 })
  const saved = sceneJSON(defaults, camera, sim, 0)
  const restored = new Simulation()
  restoreScene(saved, camera, restored)
  assert.deepEqual(
    restored.bodies.map((b) => b.stone),
    [first, next],
  )
  assert.equal(restored.bodies[1].radius, 0.26)
  for (const patch of [{ skipShape: 'Bad' }, { skipColor: 'Bad' }, { skipEnglish: 101 }, { spin: -1 }]) {
    const invalid = JSON.parse(saved)
    Object.assign(invalid.physics.bodies[1].stone, patch)
    assert.throws(() => restoreScene(JSON.stringify(invalid), camera, restored))
    assert.deepEqual(
      restored.bodies.map((b) => b.stone),
      [first, next],
    )
  }
  const old = JSON.parse(saved)
  for (const key of Object.keys(stoneDefaults)) delete old.settings[key]
  for (const body of old.physics.bodies) delete body.stone
  assert.deepEqual(restoreScene(JSON.stringify(old), camera, restored).settings, defaults)
  assert.deepEqual(restored.bodies[0].stone, { ...stoneDefaults, spin: defaults.spin })
})

test('restoring a mid-group scene continues its sequence and rejects invalid timers atomically', () => {
  const camera = new CameraRig()
  const original = new Simulation()
  const restored = new Simulation()
  const s = { ...profile, skipPattern: 'Pinwheel', skipJitter: 28 }
  for (let i = 0; i < 17; i++) original.tick(s)
  const saved = sceneJSON(s, camera, original, 0)
  assert.deepEqual(restoreScene(saved, camera, restored).settings, s)
  const bad = JSON.parse(saved)
  bad.physics.skipSchedule.phase = 2
  assert.throws(() => restoreScene(JSON.stringify(bad), camera, restored), /skip schedule/)
  assert.deepEqual(restored.skipSchedule.snapshot(), original.skipSchedule.snapshot())
  for (let i = 0; i < 500; i++)
    assert.deepEqual(restored.skipSchedule.tick(STEP, s), original.skipSchedule.tick(STEP, s))
  delete bad.physics.skipSchedule
  restoreScene(JSON.stringify(bad), camera, restored)
  assert.deepEqual(restored.skipSchedule.snapshot(), new SkipSchedule().snapshot())
})

test('crossfire stones exchange momentum between ticks without passing through each other', () => {
  const s = validateSettings({
    ...preset(0),
    force: 24,
    skipSpeed: 24,
    skipRadius: 0.05,
    skipHeight: 0.65,
    skipReach: 5,
    skipGap: 0.04,
    skipBurst: 2,
    skipInterval: 2,
    skipJitter: 0,
    skipVariation: 0,
    skipPattern: 'Crossfire',
    autoSkip: true,
    skipSpread: 65,
    skipAim: 6,
    skipWidth: 2,
  })
  const sim = new Simulation()
  sim.terrain = prepare(s).terrain
  for (let i = 0; i < 13; i++) sim.tick(s)
  const [left, right] = sim.bodies
  assert.ok(left.v.x > 20 && right.v.x < -20)
  sim.tick(s)
  assert.ok(left.v.x < 0 && right.v.x > 0)
  assert.ok(left.p.distanceTo(right.p) >= left.radius + right.radius)
})

test('a fast pair resolves the first time of impact and leaves a grazing miss alone', () => {
  const shot = (x, v, y) => ({
    kind: 'stone',
    radius: 0.05,
    p: new Vector3(x, y, 0),
    v: new Vector3(v, 0, 0),
  })
  const a = shot(1.53, 200, 0),
    b = shot(-1.53, -200, 0)
  collide([a, b], 1, STEP)
  assert.equal(a.v.x, -200)
  assert.equal(b.v.x, 200)
  assert.ok(Math.abs(a.p.x + 1.63) < 1e-8 && Math.abs(b.p.x - 1.63) < 1e-8)
  const c = shot(1.53, 200, 0.10001),
    d = shot(-1.53, -200, 0)
  collide([c, d], 0.8, STEP)
  assert.equal(c.v.x, 200)
  assert.equal(d.v.x, -200)
})

test('Möbius end seams mirror the trajectory but keep every diagonal corner open', () => {
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const run = (px, pz, space = 'Möbius strip') => {
        const s = { ...preset(0), space, wind: 0, force: 24, skipRadius: 0.05, basin: 24 }
        const sim = new Simulation()
        sim.skip(new Vector3(x * px, 0, z * pz), new Vector3(x, 0, z), s)
        sim.tick(s)
        return sim.bodies
      }
      assert.equal(run(11.9, 11).length, 0)
      assert.equal(run(11, 11.9).length, 1)
      assert.equal(run(11.9, 11.9).length, 0)
      assert.equal(run(11.9, 11.9, 'Klein bottle').length, 1)
    }
})
