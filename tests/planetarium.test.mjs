import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { planetarium, planetariumUniforms } from './src/sim/planetarium'
      export { planetariumBank } from './src/ui/planetarium'
      export { orbitTour } from './src/sim/orbit-tour'
      export { defaults, controls, presets, preset, planetTypes } from './src/sim/settings'
      export { validateSettings } from './src/sim/config'
      export { assignable, modulate } from './src/sim/modulation'
      export { exactValue, sceneRecipe, applyPatch } from './src/sim/recipe'
      export { CameraRig } from './src/sim/camera'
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
  Vector3,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('planetarium dials are live, restore old scenes and occupy distinct GPU components', () => {
  const fields = [...planetariumBank.fields, ...planetariumBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual(fields.sort(), Object.keys(planetarium.controls).sort())
  const legacy = { ...defaults }
  const layout = Object.entries(planetarium.controls)
  assert.equal(layout.length, 6 * 4)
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

test('camera drift keeps each planet in view throughout its shot', () => {
  for (const { name, options, exit } of orbitTour) {
    const rig = new CameraRig()
    for (const phase of [0, 0.25, 0.5, 0.75, 1]) {
      const seconds = phase * exit.hold
      const s = modulate({ ...defaults, ...options }, seconds)
      assert.ok(planetariumUniforms(s).every(Number.isFinite), name)
      rig.frame(s)
      rig.arrival = seconds
      rig.clock = seconds * s.drift
      rig.update(16 / 9, s.fov, 0, s)
      const az = ((s.longitude + seconds * s.orbitSpeed) * Math.PI) / 180
      const el = (s.latitude * Math.PI) / 180
      const direction = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
      const center = direction.multiplyScalar(100).add(rig.camera.position).project(rig.camera)
      assert.ok(
        s.planet > 0 && center.z > 0 && center.z < 1 && Math.abs(center.x) < 1 && Math.abs(center.y) < 1,
        name,
      )
    }
  }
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
    const { ringPitch, earthTilt } = modulate(s, i / 60)
    assert.ok(Math.abs(ringPitch - earthTilt) < 0.001, 'equator and rings follow the same axis')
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
