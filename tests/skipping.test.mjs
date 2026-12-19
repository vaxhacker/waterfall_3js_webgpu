import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { CameraRig } from './src/sim/camera'
      export { restoreScene, sceneJSON, validateSettings } from './src/sim/config'
      export { Simulation, STEP } from './src/sim/dynamics'
      export { defaults } from './src/sim/settings'
      export { SkipSchedule, skipRecipes } from './src/sim/skipping'
      export { stoneProfiles, stoneTints, stoneDefaults } from './src/sim/stone'
      export { searchSettings } from './src/ui/catalog'
      export { Terrain } from './src/sim/terrain'
      export { landscape } from './src/gpu/landscape'
    `,
    resolveDir: process.cwd(),
  },
  target: 'es2022',
  loader: { '.bin': 'binary' },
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
