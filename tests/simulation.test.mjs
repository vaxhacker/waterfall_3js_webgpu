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
    export * from './src/sim/config'
    export * from './src/sim/png'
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
  envelope,
  balls,
  collide,
  solidDensity,
  sceneJSON,
  restoreScene,
  validateSettings,
  randomScene,
  tagPNG,
  sceneFromPNG,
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
  assert.equal(sim.bodies[0].kind, 'Cork')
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

test('attack, hold and decay shape the waterfall and repeat continuously', () => {
  const profile = { ...s, pulse: 100, attack: 1, hold: 0.5, decay: 3 }
  for (const [t, expected] of [
    [0, 0],
    [0.5, 0.5],
    [1, 1],
    [1.5, 1],
    [3, 0.5],
    [4.5, 0],
    [5, 0.5],
  ])
    close(envelope(t, profile), expected)
  close(envelope(0, { ...profile, pulse: 0 }), 1)
  close(fallTime({ ...s, fluidity: 2 }), fallTime(s) / 2)
})

test('all five ball materials obey the gravity slider before immersion', () => {
  for (const ball of balls)
    for (const gravity of [0.5, 9.81, 25]) {
      const profile = { ...s, ball, gravity, dropHeight: 4 }
      const sim = new Simulation()
      sim.float(new Vector3(), profile)
      for (let i = 0; i < 20; i++) sim.tick(profile)
      assert.equal(sim.bodies[0].kind, ball)
      close(sim.bodies[0].v.y, -gravity * STEP * 20)
    }
})

test('a skipping stone transfers momentum across a contact cell boundary', () => {
  const sim = new Simulation()
  sim.skip(new Vector3(1.1, 0, 1), new Vector3(1, 0, 0), s)
  sim.float(new Vector3(1.37, 0, 1), { ...s, ball: 'Rubber' })
  const [rock, ball] = sim.bodies
  ball.p.y = rock.p.y
  const momentum = () =>
    sim.bodies.reduce((sum, b) => sum + solidDensity[b.kind] * b.radius ** 3 * b.v.x, 0)
  const before = momentum()
  collide(sim.bodies, s.bounce)
  close(momentum(), before)
  close(rock.p.distanceTo(ball.p), rock.radius + ball.radius)
  close(ball.v.x - rock.v.x, s.force * s.bounce)
  assert.ok(ball.v.x > 0)
})

test('stick follows gravity, heats, lifts, quenches once and steam fades', () => {
  const sim = new Simulation()
  const hot = { ...s, fire: true }
  const h = sim.hearth
  const ticks = (n) => {
    for (let i = 0; i < n; i++) sim.tick(hot)
  }
  h.toss(hot, 'Fire')
  const vy = h.velocity.y
  ticks(1)
  close(h.velocity.y, vy - STEP * hot.gravity)
  ticks(340)
  assert.equal(h.state, 'Heating')
  assert.ok(h.heat > 0.95)
  h.lift()
  ticks(10)
  assert.equal(h.state, 'Held')
  h.toss(hot, 'Pool')
  ticks(80)
  assert.equal(h.state, 'Floating')
  assert.ok(h.steam > 0.65)
  assert.equal(h.heat, 0)
  assert.equal(sim.impacts.length, 1)
  ticks(600)
  assert.ok(h.steam < 0.01)
  assert.equal(sim.impacts.length, 1)
})

test('precipitation disturbs the surface and snow leaves it alone', () => {
  for (const weather of ['Clear', 'Rain', 'Sideways rain', 'Snow', 'Hail', 'Drizzle']) {
    const sim = new Simulation()
    sim.advance(0.1, { ...s, weather, rain: 100 })
    assert.equal(sim.impacts.length > 0, !['Clear', 'Snow'].includes(weather))
  }
})

test('Möbius wraps a mirrored end but leaves the sides open', () => {
  const sim = new Simulation()
  sim.float(new Vector3(2, 1, 11.999), s, new Vector3(0, 0, 1))
  sim.tick({ ...s, space: 'Möbius strip', wind: 0 })
  close(sim.bodies[0].p.x, -2)
  assert.ok(sim.bodies[0].p.z < 0)
  sim.float(new Vector3(11.999, 1, 2), s, new Vector3(1, 0, 0))
  sim.tick({ ...s, space: 'Möbius strip' })
  assert.equal(sim.bodies.length, 1)
})

test('both randomization profiles respect slider limits and the display budget', () => {
  let seed = 4
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32
  for (const wild of [false, true])
    for (let i = 0; i < 200; i++) {
      const current = { ...s, size: '4K', quality: 'Ultra' }
      const { settings, index } = randomScene(
        current,
        {
          wild,
          tilt: random() * 2 - 1,
          shape: 0.1 + random() * 3.9,
          strength: random() * 1.5,
          includeDisplay: false,
        },
        random,
      )
      assert.ok(presets[index])
      assert.deepEqual(validateSettings(settings), settings)
      assert.equal(settings.size, current.size)
      assert.equal(settings.quality, current.quality)
    }
})

test('scene JSON restores bodies, camera, hot stick, clock and pause atomically', () => {
  const sim = new Simulation(),
    camera = new CameraRig()
  const profile = preset(2)
  sim.float(new Vector3(0, 0, 1), profile)
  sim.hearth.toss(profile, 'Fire')
  sim.advance(0.1, profile)
  sim.paused = true
  camera.frame(profile)
  const text = sceneJSON(profile, camera, sim, 2)
  const loaded = new Simulation(),
    rig = new CameraRig()
  const recalled = restoreScene(text, rig, loaded)
  assert.deepEqual(recalled, { settings: profile, index: 2 })
  assert.deepEqual(JSON.parse(sceneJSON(profile, rig, loaded, 2)), JSON.parse(text))
  for (const transform of [
    (data) => (data.settings.gravity = -1),
    (data) => (data.settings.liquid = 'Unknown'),
    (data) => (data.physics.hearth.tip = null),
    (data) => (data.physics.bodies[0].kind = 'invalid'),
  ]) {
    const invalid = JSON.parse(text)
    invalid.camera.yaw = 5
    transform(invalid)
    assert.throws(() => restoreScene(JSON.stringify(invalid), rig, loaded))
    assert.deepEqual(JSON.parse(sceneJSON(profile, rig, loaded, 2)), JSON.parse(text))
  }
})

test('a PNG stores valid TIFF ImageDescription JSON and rejects a damaged chunk', async () => {
  const image = new Blob([
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64',
    ),
  ])
  const text = sceneJSON(
    { ...s, ...withLiquid('Elmer’s Glue'), space: 'Möbius strip' },
    new CameraRig(),
    new Simulation(),
    13,
  )
  const tagged = await tagPNG(image, text)
  const bytes = Buffer.from(await tagged.arrayBuffer())
  assert.equal(bytes.subarray(37, 43).toString(), 'eXIfMM')
  assert.equal(bytes.readUInt16BE(51), 270)
  assert.deepEqual(JSON.parse(await sceneFromPNG(tagged)), JSON.parse(text))
  bytes[70] ^= 1
  await assert.rejects(() => sceneFromPNG(new Blob([bytes])), /Damaged/)
  await assert.rejects(() => sceneFromPNG(image), /No Cascade/)
})

test('inverted rolled camera still picks its target and motion eases to rest', () => {
  const camera = new CameraRig()
  const profile = { ...s, roll: 30, inverted: true }
  camera.update(1.6, 43, 0.17, profile)
  const target = new Vector3(1, 0, 3)
  const ndc = target.clone().applyMatrix4(camera.vp)
  close(camera.pick((ndc.x + 1) / 2, (1 - ndc.y) / 2).distanceTo(target), 0)
  const yaw = camera.yaw
  camera.orbitBy(100, 0)
  const keys = new Set()
  camera.advance(0.01, profile, keys)
  assert.ok(camera.yaw > yaw && camera.yaw < yaw + 0.5)
  for (let i = 0; i < 300; i++) camera.advance(0.01, profile, keys)
  close(camera.yaw, yaw + 0.5, 0.001)
  assert.equal(camera.advance(0.01, profile, keys), false)
})
