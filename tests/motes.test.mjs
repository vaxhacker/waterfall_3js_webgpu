import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { readShader } from './wgsl-parts.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/motes'
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { validateSettings, sceneJSON, restoreScene } from './packages/waterfall-core/src/sim/config'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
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

test('a moved speed hands the shader what to add to its own layer, and a scene at rest nothing', async () => {
  const shader = readShader('motes')
  const at = Object.fromEntries(Array.from(shader.matchAll(/const MOTE_(\w+)=(\d+)u;/g), ([, name, i]) => [name, Number(i)]))
  const sim = new Simulation(), s = { ...defaults, wind: 1 }
  for (let i = 0; i < 40; i++) sim.advance(0.1, s)
  assert.deepEqual(sim.motes.uniforms(s, sim.time), Array(16).fill(0))
  for (const [key, ...names] of [['fogSpeed', 'FOG'], ['mistLife', 'MIST'], ['ashFall', 'ASH'], ['pollenFall', 'POLLEN'], ['wind', 'WIND'], ['ashFlutter', 'FLUTTER'], ['emberLife', 'EMBERS'],
    ['emberBurst', 'BURSTS'], ['glitterFall', 'FOIL'], ['glitterSpin', 'TUMBLE'], ['flySpeed', 'FLIES'], ['flyBlink', 'BLINKS'], ['fogJetLife', 'JET'], ['fogHz', 'PUFFS'], ['gravity', 'ASH', 'POLLEN', 'FOIL']]) {
    const moved = { ...s, [key]: s[key] + 0.5 }
    const changed = sim.motes.uniforms(moved, sim.time).flatMap((x, i) => x ? [i] : [])
    assert.deepEqual(changed, names.map(name => at[name]), key)
    // The new speed counts from now on. A copy for a photo keeps that, and another scene starts anew.
    const copy = sim.forkForPhoto()
    copy.advance(0.1, moved)
    assert.ok(copy.motes.uniforms(moved, copy.time).some(Boolean) && sim.motes.uniforms(s, sim.time).every(x => !x))
    assert.deepEqual(copy.motes.uniforms(moved, 0), Array(16).fill(0))
  }
})

test('a scene drawn after another one has its particles and the waves of its pool where it has them alone', () => {
  const still = (sim, s) => {
    sim.clear()
    sim.time = sim.signalTime = 3.17
    sim.advance(1 / 60, s)
    return [sim.motes.uniforms(s, sim.time), sim.swell.turns(s, sim.time)]
  }
  const a = { ...defaults, wind: .3, travel: 1 }, b = { ...defaults, wind: 2, ashFall: 1.5, travel: 1.6 }
  const alone = still(new Simulation(), b), sim = new Simulation()
  still(sim, a)
  assert.deepEqual(still(sim, b), alone)
  assert.deepEqual(alone[0], Array(16).fill(0))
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
