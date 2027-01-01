import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { planetarium, planetariumUniforms } from './packages/waterfall-core/src/sim/planetarium'
      export { planetariumBank } from './packages/waterfall-core/src/ui/planetarium'
      export { orbitTour } from './packages/waterfall-core/src/sim/orbit-tour'
      export { defaults, controls, presets, preset, planetTypes } from './packages/waterfall-core/src/sim/settings'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export { assignable, modulate } from './packages/waterfall-core/src/sim/modulation'
      export { exactValue, sceneRecipe, applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { orbitalIrradiance } from './packages/waterfall-core/src/sim/lighting'
      export { Vector3 } from 'three'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary' },
  target: 'es2022',
  format: 'esm',
  platform: 'node',
  bundle: true,
  write: false,
})
const {
  planetarium,
  planetariumUniforms,
  planetariumBank,
  orbitTour,
  defaults,
  controls,
  presets,
  preset,
  planetTypes,
  validateSettings,
  assignable,
  modulate,
  exactValue,
  sceneRecipe,
  applyPatch,
  CameraRig,
  orbitalIrradiance,
  Vector3,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('planetarium dials are live, restore old scenes and occupy distinct GPU components', () => {
  const fields = [...planetariumBank.fields, ...planetariumBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(fields.sort(), Object.keys(planetarium.controls).sort())
  const legacy = { ...defaults }
  const layout = Object.entries(planetarium.controls)
  assert.equal(layout.length, 7 * 4)
  for (const [i, [key, [label, lo, hi, step, unit]]] of layout.entries()) {
    delete legacy[key]
    assert.ok(label && planetarium.advice[key], key)
    assert.ok(assignable(key), key)
    assert.throws(() => validateSettings({ ...defaults, [key]: hi + step }))
    const a = planetariumUniforms({ ...defaults, [key]: lo })
    const b = planetariumUniforms({ ...defaults, [key]: hi })
    assert.equal(a.length, layout.length)
    const scale = unit.startsWith('°') ? Math.PI / 180 : 1
    assert.ok(Math.abs(b[i] - a[i] - (hi - lo) * scale) < 1e-7, key)
    assert.deepEqual(a.with(i, b[i]), b, key)
  }
  assert.deepEqual(validateSettings(legacy), defaults)
  for (const recipe of Object.values(planetariumBank.recipes))
    validateSettings({ ...defaults, ...planetariumBank.base, ...recipe })
})

test('eight worlds in solar order can be rebuilt from the exposed controls', () => {
  const worlds = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']
  assert.deepEqual(
    orbitTour.map((shot) => shot.options.planetType),
    worlds,
  )
  // Mapped worlds retain their original atlas indices. The procedural
  // additions follow them in the same order as the shader branches.
  assert.deepEqual(planetTypes.slice(5, 13), [
    'Earth',
    'Jupiter',
    'Mars',
    'Mercury',
    'Venus',
    'Saturn',
    'Uranus',
    'Neptune',
  ])
  for (const { name, options, tags } of orbitTour) {
    assert.ok(tags.includes('planetarium') && tags.includes(options.planetType), name)
    const index = presets.findIndex((scene) => scene.name === name)
    assert.ok(index >= 0, name)
    const s = preset(index)
    assert.deepEqual(validateSettings(JSON.parse(JSON.stringify(s))), s, name)
    const recipe = planetariumBank.recipes[s.planetType]
    for (const [key, value] of Object.entries({ ...planetariumBank.base, ...recipe }))
      assert.equal(s[key], value, `${name} recipe ${key}`)
    let built = { ...defaults, routes: s.routes }
    for (const key of sceneRecipe(s)) {
      const value = s[key]
      if (typeof value === 'number') {
        assert.equal(exactValue(key, String(value)), value, `${name} ${key}`)
        const [, lo, , step] = controls[key]
        const ticks = (value - lo) / step
        assert.ok(Math.abs(ticks - Math.round(ticks)) < 1e-5, `${name} ${key}`)
      }
      built = applyPatch(built, { [key]: value })
    }
    assert.deepEqual(built, s, name)
  }
})

test('the Grand Tour keeps the whole disc and outer rings in 4:3 and widescreen throughout the drift', () => {
  const deg = Math.PI / 180
  for (const { name, options, exit } of orbitTour) {
    const rig = new CameraRig()
    for (let step = 0; step <= 24; step++) {
      const seconds = (step * exit.hold) / 24
      const s = modulate({ ...defaults, ...options }, seconds)
      assert.ok(planetariumUniforms(s).every(Number.isFinite), name)
      rig.frame(s)
      rig.arrival = seconds
      rig.clock = seconds * s.drift
      const az = (s.longitude + seconds * s.orbitSpeed) * deg
      const el = s.latitude * deg
      const axis = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
      const right = new Vector3(Math.cos(az), 0, Math.sin(az))
      const up = right.clone().cross(axis)
      const radius = Math.sin(s.planet * deg)
      const roll = s.ringTilt * deg
      assert.ok(radius > 0, name)
      for (const aspect of [4 / 3, 16 / 9]) {
        rig.update(aspect, s.fov, 0, s)
        const check = (x, y) => {
          const point = axis
            .clone()
            .multiplyScalar(Math.sqrt(1 - x * x - y * y))
            .addScaledVector(right, x * Math.cos(roll) - y * Math.sin(roll))
            .addScaledVector(up, x * Math.sin(roll) + y * Math.cos(roll))
            .multiplyScalar(100)
            .add(rig.camera.position)
            .project(rig.camera)
          assert.ok(
            point.z > 0 && point.z < 1 && Math.abs(point.x) < 0.99 && Math.abs(point.y) < 0.99,
            `${name} at ${seconds}s, aspect ${aspect}`,
          )
        }
        check(0, 0)
        // A circle bounds even the flattened globes. Also project the
        // outermost material of each inclined ring beyond the disc.
        for (let i = 0; i < 64; i++) {
          const x = radius * Math.cos((i * Math.PI) / 32)
          const y = radius * Math.sin((i * Math.PI) / 32)
          check(x, y)
          if (s.rings) {
            const outer = 1.14 + 1.05 * s.ringSpan
            check(outer * x, outer * y * Math.sin(s.ringPitch * deg))
          }
        }
      }
    }
  }
})

test('Sun latitude changes bounce with the illuminated fraction of the disc', () => {
  const light = (phase, latitude) => orbitalIrradiance(30, phase, 4, latitude)
  for (const [phase, latitude, expected] of [
    [0, 0, 1],
    [180, 0, 0],
    [0, 90, 0.5],
    [60, -60, 0.625],
  ]) {
    assert.ok(Math.abs(light(phase, latitude) - expected) < 1e-10)
    assert.equal(light(phase, latitude), light(-phase, -latitude))
  }
})

test('Jupiter and the transiting moon share one sun and the moon crosses the visible face', () => {
  const { options, exit } = orbitTour.find(({ options }) => options.planetType === 'Jupiter')
  const s = { ...defaults, ...options }
  const deg = Math.PI / 180
  assert.equal(s.moonPhase, s.planetPhase)
  assert.ok(s.moonClearance > 0 && s.moon > 0)
  const offset = (time) => (s.moonX - s.longitude + time * (s.moonSpeed - s.orbitSpeed)) * deg
  const x = (time) => Math.cos(s.moonY * deg) * Math.sin(offset(time)) / Math.sin(s.planet * deg)
  assert.ok(x(0) < -0.75 && x(exit.hold) > 0.75)
  assert.ok(Math.abs(s.moonY - s.latitude) + s.moon < s.planet * (1 - s.worldFlattening))
})

test('Saturn and its rings precess together continuously for an entire 25-second cycle', () => {
  const s = preset(presets.findIndex(({ name }) => name === 'Saturn · Between the Rings'))
  const initial = modulate(s, 0).earthTilt
  let previous = initial
  let extent = 0
  let changes = 0
  const frames = 60 / s.rateA
  assert.equal(frames, 1500)
  for (let i = 1; i <= frames; i++) {
    const { ringPitch, earthTilt, worldSunHeight, planetPhase } = modulate(s, i / 60)
    assert.ok(Math.abs(ringPitch - earthTilt) < 0.001, 'equator and rings follow the same axis')
    const [pitch, height, phase] = [ringPitch, worldSunHeight, planetPhase].map((v) => (v * Math.PI) / 180)
    const incidence = Math.cos(pitch) * Math.sin(height) + Math.sin(pitch) * Math.cos(height) * Math.cos(phase)
    assert.ok(incidence > 0.1, 'sunlight clears the ring plane throughout the shot')
    assert.ok(Math.abs(earthTilt - previous) < 0.03, 'no one-degree stalls or jumps')
    if (earthTilt !== previous) changes++
    extent = Math.max(extent, Math.abs(earthTilt - initial))
    previous = earthTilt
  }
  assert.ok(extent > 5)
  assert.ok(changes > 1490)
  assert.ok(Math.abs(previous - initial) < 0.00001)
})

test('Double Exposure separates the stars vertically while preserving the view', () => {
  const s = preset(presets.findIndex(({ name }) => name === 'Double Exposure'))
  assert.ok(s.sunBPower > 0)
  assert.ok(s.sunBAlt - s.elevation > s.sunBSize + s.sunRadius)
  assert.equal(s.frameRadius, 16.4)
})
