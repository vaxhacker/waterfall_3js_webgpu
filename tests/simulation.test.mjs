import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
    export * from './src/sim/dynamics'
    export * from './src/sim/settings'
    export * from './src/sim/camera'
    export * from './src/sim/terrain'
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  Simulation,
  CameraRig,
  Terrain,
  STEP,
  MAX_BODIES,
  MAX_IMPACTS,
  POOL,
  fallTime,
  fresnel,
  solverSteps,
  waveSpeed,
  wrapKlein,
  defaults,
  preset,
  presets,
  controls,
  resolution,
  withLiquid,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const s = defaults
const close = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, `${a} != ${b}`)

test('all preset values fit the slider domains and reset does not mutate defaults', () => {
  for (const i of presets.keys()) {
    const profile = preset(i)
    for (const [key, [, min, max]] of Object.entries(controls)) {
      assert.ok(profile[key] >= min && profile[key] <= max, `${key} outside range`)
    }
    profile.flow = 0
  }
  assert.ok(s.flow > 0)
  assert.equal(preset(1, { ...s, quality: 'Ultra' }).quality, 'Ultra')
})

test('the largest grid stays within the stability bound at max gravity and travel', () => {
  for (const n of [128, 256, 512]) {
    const max = { ...s, gravity: 25, travel: 2 }
    const sub = solverSteps(max, n)
    assert.ok((((waveSpeed(max) * STEP) / sub) * n) / POOL <= 0.6)
    assert.ok(sub * 24 <= 128)
  }
})

test('water reflectance and viscosity correction', () => {
  close(fresnel(1), 0)
  close(fresnel(1.333), 0.02037, 0.0001)
  assert.ok(fallTime({ ...s, ...withLiquid('Honey') }) > fallTime(s))
  close(fallTime({ ...s, gravity: s.gravity / 4 }), 2 * fallTime(s))
})

test('pause freezes kinematics, a single tick moves them, reset clears everything', () => {
  const sim = new Simulation()
  sim.splash(new Vector3(), s)
  const pos = sim.bodies[0].p.clone()
  sim.paused = true
  assert.equal(sim.advance(0.1, s), 0)
  assert.deepEqual(sim.bodies[0].p, pos)
  sim.tick(s)
  close(sim.time, STEP)
  assert.ok(sim.bodies[0].p.y > pos.y)
  sim.clear()
  assert.equal(sim.time + sim.impacts.length + sim.bodies.length, 0)
})

test('integration is independent of display frame rate', () => {
  function run(rate) {
    const sim = new Simulation()
    sim.float(new Vector3())
    for (let i = 0; i < rate; i++) sim.advance(1 / rate, s)
    return [sim.time, ...sim.bodies[0].p.toArray()]
  }
  assert.deepEqual(run(30), run(144))
})

test('stones skip repeatedly and then sink, buoyant cork stays near the surface', () => {
  const sim = new Simulation()
  sim.skip(new Vector3(0, 0, 9), new Vector3(0, 0, -1), s)
  sim.float(new Vector3())
  for (let i = 0; i < 1200; i++) sim.tick(s)
  assert.ok(sim.skips >= 2)
  assert.equal(sim.bodies.length, 1)
  assert.equal(sim.bodies[0].kind, 'cork')
  assert.ok(Math.abs(sim.bodies[0].p.y) < 0.15)
})

test('the mirrored Klein seam flips position and tangential velocity', () => {
  const p = new Vector3(2, 1, 12.25),
    v = new Vector3(4, 1, 2)
  wrapKlein(p, v)
  assert.deepEqual(p.toArray(), [-2, 1, -11.75])
  assert.deepEqual(v.toArray(), [-4, 1, 2])
})

test('spray and disturbance buffers remain bounded under load', () => {
  const sim = new Simulation()
  for (let i = 0; i < 60; i++) sim.splash(new Vector3(), s)
  assert.equal(sim.bodies.length, MAX_BODIES)
  assert.equal(sim.impacts.length, MAX_IMPACTS)
  for (let i = 0; i < 480; i++) sim.tick(s)
  assert.equal(sim.bodies.length, 0)
})

test('pouring spawns a stream and leaves impacts after release', () => {
  const sim = new Simulation()
  sim.pourAt = new Vector3()
  sim.advance(0.1, s)
  assert.ok(sim.bodies.length >= 55)
  sim.pourAt = null
  for (let i = 0; i < 240; i++) sim.tick(s)
  assert.equal(sim.bodies.length, 0)
  assert.ok(sim.impacts.length > 0)
})

test('resolution preserves aspect ratio and respects adapter dimensions', () => {
  assert.deepEqual(resolution('4K', 1600, 900, 8192), { width: 3840, height: 2160 })
  assert.deepEqual(resolution('8K', 1600, 900, 8192), { width: 7680, height: 4320 })
  assert.deepEqual(resolution('16K', 900, 1600, 8192), { width: 4608, height: 8192 })
  assert.deepEqual(resolution('16K', 1600, 900, 16384), { width: 15360, height: 8640 })
})

test('camera picking compensates for the control-panel offset', () => {
  const rig = new CameraRig()
  rig.update(16 / 9, 48, 0.17)
  const target = new Vector3(-0.5, 0, 3)
  const clip = target.clone().applyMatrix4(rig.vp)
  const hit = rig.pick((clip.x + 1) / 2, (1 - clip.y) / 2)
  close(hit.distanceTo(target), 0)
  rig.zoom(-100000)
  rig.rotate(0, 100000)
  rig.update(1, 48, 0)
  assert.ok(rig.camera.position.y > 0)
})

test('rasterized ledge catches a pour above the pool and leaves an impact', () => {
  const triangle = [
    [-1, 1, -1],
    [1, 1, -1],
    [0, 1, 1],
  ]
  const terrain = new Terrain(new Float32Array(triangle.flatMap((p) => [...p, 0, 1, 0, 0, 1])), 3)
  close(terrain.at(0, 0), 1)
  assert.ok(terrain.at(2, 2) < 0)
  const sim = new Simulation()
  sim.terrain = terrain
  sim.beginPour(new Vector3(), s)
  sim.pourAt = null
  for (let i = 0; i < 76; i++) sim.tick({ ...s, wind: 0 })
  assert.ok(sim.impacts.length > 0)
  assert.ok(sim.impacts.some((hit) => hit.strength === 0.22))
})
