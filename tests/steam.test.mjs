import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { sceneJSON, restoreScene, validateSettings } from './packages/waterfall-core/src/sim/config'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { PIT } from './packages/waterfall-core/src/sim/hearth'
      export { defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { pickHearth, steamDefaults, steamKeys } from './packages/waterfall-core/src/sim/steam'
      export { quenchEnergy } from './packages/waterfall-core/src/sim/thermal'
      export { Terrain } from './packages/waterfall-core/src/sim/terrain'
      export { landscape } from './packages/waterfall-core/src/gpu/landscape'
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
  sceneJSON,
  restoreScene,
  validateSettings,
  Simulation,
  PIT,
  defaults,
  preset,
  presets,
  pickHearth,
  steamDefaults,
  steamKeys,
  quenchEnergy,
  Terrain,
  landscape,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const lit = { ...defaults, fire: true }
function run(sim, ticks, s = lit) {
  for (let i = 0; i < ticks; i++) sim.tick(s)
}

test('a tap on the flame in each cave hits raised logs, emits steam and leaves the fire out', () => {
  for (const name of ['Keeper of the Coals', 'Ember Grotto']) {
    const index = presets.findIndex((p) => p.name === name)
    assert.ok(index >= 0, name)
    const s = preset(index)
    const rig = new CameraRig()
    rig.frame(s)
    rig.update(1.5, s.fov, 0, s)
    const pixel = PIT.clone()
      .add(new Vector3(0, 0.7, 0))
      .project(rig.camera)
    const sim = new Simulation()
    const { vertices, solidCount } = landscape(s, true)
    sim.terrain = new Terrain(vertices, solidCount, s.basin, s.depth)
    const hit = rig.pick((pixel.x + 1) / 2, (1 - pixel.y) / 2, (ray) => pickHearth(ray, s, sim))
    assert.deepEqual(hit.toArray(), PIT.toArray())
    sim.beginPour(hit, s)
    sim.pourAt = null
    run(sim, 125, s)
    assert.equal(sim.quench.burn, 0, name)
    assert.ok(sim.quench.steam > 0.25)
    run(sim, 1800, s)
    assert.equal(sim.quench.burn, 0)
    assert.equal(sim.quench.steam, 0)
    sim.quench.relight()
    assert.equal(sim.quench.burn, 1)
  }
})

test('a missed pour does nothing, a partial soak dries, a direct or aimed splash quenches', () => {
  const sim = new Simulation()
  sim.beginPour(new Vector3(3, 0, 2), lit)
  sim.pourAt = null
  run(sim, 140)
  assert.equal(sim.quench.burn, 1)
  const { fuel, enthalpy, rise } = quenchEnergy(lit)
  sim.quench.water(lit, (0.5 * fuel) / enthalpy)
  assert.equal(sim.quench.burn, 0.5)
  run(sim, lit.fireDrying * 120)
  assert.ok(Math.abs(sim.quench.burn - 0.75) < 1e-8)
  assert.ok(quenchEnergy({ ...lit, gravity: 1 }).rise < rise)
  sim.splash(PIT, { ...lit, spray: 0 })
  assert.equal(sim.quench.burn, 0)
  sim.clear()
  sim.splash(new Vector3(0, 0, 1), lit, 1, new Vector3(), PIT)
  assert.equal(sim.quench.burn, 1)
  run(sim, 180)
  assert.equal(sim.quench.burn, 0)
})

test('a soaked stick cools the fire on returning, relighting restores heat, and water quenches the tip', () => {
  const sim = new Simulation()
  const h = sim.hearth
  h.toss(lit, 'Pool')
  run(sim, 100)
  assert.equal(h.wet, 1)
  h.toss(lit, 'Fire')
  run(sim, 300)
  assert.equal(sim.quench.burn, 0)
  assert.equal(h.heat, 0)
  sim.quench.relight()
  run(sim, 300)
  assert.ok(h.heat > 0.9)
  h.drag(new Vector3(1, 0, 4))
  sim.beginPour(h.tip.clone(), lit)
  run(sim, 110)
  assert.equal(h.heat, 0)
  assert.ok(h.steam > 0 && h.wet > 0)
  assert.equal(sim.quench.burn, 1)
})

test('a mid-flight gravity change delays the stick landing, then current carries the quenched wood', () => {
  const sim = new Simulation()
  const h = sim.hearth
  h.heat = 1
  h.toss(lit, 'Pool')
  const low = { ...lit, gravity: 1.62, current: 1.3, wind: 0, ripple: 0 }
  run(sim, 84, low)
  assert.equal(h.state, 'Airborne')
  assert.ok(h.tip.y > 0 && h.heat > 0 && !h.wet && !sim.impacts.length)
  for (let i = 0; i < 300 && h.state === 'Airborne'; i++) sim.tick(low)
  assert.equal(h.state, 'Floating')
  assert.equal(h.heat, 0)
  assert.equal(sim.impacts.length, 1)
  const z = h.tip.z
  const copy = new Simulation()
  restoreScene(sceneJSON(low, new CameraRig(), sim, 0), new CameraRig(), copy)
  for (const state of [sim, copy]) run(state, 420, low)
  assert.ok(h.tip.z > z + 1)
  assert.deepEqual(copy.hearth.tip, h.tip)
  assert.deepEqual(copy.hearth.velocity, h.velocity)
  assert.equal(sim.impacts.length, 1)
})

test('a thrown stick can land on a dry shelf without being quenched on a timer', () => {
  const sim = new Simulation()
  sim.terrain = { at: () => 0.52, normal: () => new Vector3(0, 1, 0) }
  sim.hearth.heat = 1
  sim.hearth.toss(lit, 'Pool')
  run(sim, 220)
  assert.equal(sim.hearth.state, 'Resting')
  assert.ok(sim.hearth.tip.y >= 0.52 && sim.hearth.heat > 0.2)
  assert.equal(sim.hearth.wet, 0)
  assert.equal(sim.hearth.steam, 0)
  assert.equal(sim.impacts.length, 0)
})

test('pause, scene files, malformed data and legacy snapshots preserve quench semantics', () => {
  const sim = new Simulation()
  const rig = new CameraRig()
  sim.quench.douse(lit)
  run(sim, 40)
  sim.paused = true
  const saved = sceneJSON(lit, rig, sim, 0)
  sim.advance(0.1, lit)
  assert.equal(saved, sceneJSON(lit, rig, sim, 0))
  sim.clear()
  assert.equal(sim.quench.burn, 1)
  restoreScene(saved, rig, sim)
  assert.equal(sceneJSON(lit, rig, sim, 0), saved)
  const data = JSON.parse(saved)
  data.physics.quench.wet = 12
  assert.throws(() => restoreScene(JSON.stringify(data), rig, sim))
  assert.equal(sceneJSON(lit, rig, sim, 0), saved)
  delete data.physics.quench
  delete data.physics.hearth.wet
  delete data.physics.hearth.steamAge
  for (const key of steamKeys) delete data.settings[key]
  const old = restoreScene(JSON.stringify(data), rig, sim).settings
  assert.equal(sim.quench.burn, 1)
  for (const key of steamKeys) assert.equal(old[key], steamDefaults[key])
  assert.throws(() => validateSettings({ ...lit, steamLift: Infinity }))
  assert.ok(sim.quench.uniforms(lit).every(Number.isFinite))
})
