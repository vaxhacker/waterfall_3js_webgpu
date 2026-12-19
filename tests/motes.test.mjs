import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './src/sim/motes'
      export { defaults } from './src/sim/settings'
      export { Simulation } from './src/sim/dynamics'
      export { validateSettings, sceneJSON, restoreScene } from './src/sim/config'
      export { CameraRig } from './src/sim/camera'
    `,
    resolveDir: process.cwd(),
  },
  target: 'es2022',
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  defaults,
  Simulation,
  CameraRig,
  validateSettings,
  restoreScene,
  sceneJSON,
  moteDefaults,
  moteControls,
  moteAdvice,
  moteRecipes,
  moteUniforms,
  moteBatches,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('particle controls use valid defaults and pack thirteen finite vectors at both limits', () => {
  const sim = new Simulation()
  assert.deepEqual(moteBatches(defaults, sim), [])
  for (const [key, [label, min, max, step]] of Object.entries(moteControls)) {
    assert.ok(label && step > 0 && moteAdvice[key].length > 10, key)
    assert.equal(defaults[key], moteDefaults[key], key)
    assert.ok(min <= defaults[key] && defaults[key] <= max, key)
  }
  for (const limit of [1, 2]) {
    const s = { ...defaults, fire: true }
    for (const [key, control] of Object.entries(moteControls)) s[key] = control[limit]
    const data = moteUniforms(validateSettings(s), sim)
    assert.equal(data.length, 52)
    assert.ok(data.every(Number.isFinite))
    const groups = moteBatches(s, sim)
    assert.equal(groups.length, limit === 1 ? 0 : 8)
    for (const { count, first } of groups) {
      assert.ok(count < 4096 && Number.isInteger(count))
      assert.equal(first % 4096, 0)
    }
  }
})

test('particle recipes layer without reseeding other populations and round-trip in a scene', () => {
  const sim = new Simulation()
  const camera = new CameraRig()
  let combined = { ...defaults }
  for (const { name, patch } of moteRecipes) {
    const single = validateSettings({ ...defaults, ...patch })
    assert.ok(moteBatches(single, sim).length, name)
    combined = validateSettings({ ...combined, ...patch })
    assert.equal(moteUniforms(single, sim)[20], combined.moteSeed)
  }
  const before = moteBatches(combined, sim)
  assert.equal(before.length, 8)
  const noAsh = moteBatches({ ...combined, ash: 0 }, sim)
  assert.deepEqual(
    noAsh,
    before.filter((group) => group.first !== 8192),
  )
  const file = sceneJSON(combined, camera, sim, 0)
  assert.deepEqual(restoreScene(file, camera, sim).settings, combined)
})

test('cooling stops fresh embers while existing ash clears on the simulation clock', () => {
  const sim = new Simulation()
  const s = { ...defaults, fire: true, pollen: 200, ash: 370, fireflies: 40 }
  const before = moteBatches(s, sim)
  assert.equal(moteUniforms(s, sim)[23], -1)
  sim.quench.douse(s)
  assert.equal(moteUniforms(s, sim)[23], 0)
  sim.paused = true
  sim.advance(0.1, s)
  assert.equal(moteUniforms(s, sim)[23], 0)
  sim.paused = false
  sim.advance(0.1, s)
  assert.ok(moteUniforms(s, sim)[23] > 0)
  assert.deepEqual(moteBatches(s, sim), before)
  for (let i = 0; i < 700; i++) sim.tick(s)
  assert.deepEqual(moteBatches(s, sim), moteBatches({ ...s, fire: false }, sim))
  sim.quench.relight()
  assert.deepEqual(moteBatches(s, sim), before)
})

test('localized fog remains when flow stops or the waterfall freezes', () => {
  const sim = new Simulation()
  const s = { ...defaults, groundFog: 64, impactMist: 120 }
  const fog = [{ first: 0, count: 64 }]
  assert.deepEqual(moteBatches(s, sim), [...fog, { first: 4096, count: 120 }])
  assert.deepEqual(moteBatches({ ...s, flow: 0 }, sim), fog)
  assert.deepEqual(moteBatches({ ...s, freeze: 100 }, sim), fog)
  assert.deepEqual(moteBatches({ ...s, fogOpacity: 0, mistOpacity: 0 }, sim), [])
})
