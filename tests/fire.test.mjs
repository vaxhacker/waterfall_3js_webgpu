import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { Ray, Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from './packages/waterfall-core/src/sim/fire'
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { validateSettings } from './packages/waterfall-core/src/sim/config'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { fireDynamics } from './packages/waterfall-core/src/sim/environment'
      export { equations } from './packages/waterfall-core/src/sim/equations'
      export { PIT } from './packages/waterfall-core/src/sim/hearth'
      export { assignable } from './packages/waterfall-core/src/sim/modulation'
      export { lockGroups } from './packages/waterfall-core/src/sim/random'
      export { pickHearth } from './packages/waterfall-core/src/sim/steam'
      export { quenchEnergy } from './packages/waterfall-core/src/sim/thermal'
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
  fireDefaults,
  fireControls,
  fireAdvice,
  fireRecipes,
  fireUniforms,
  assignable,
  lockGroups,
  validateSettings,
  Simulation,
  PIT,
  pickHearth,
  fireBend,
  coalKelvin,
  quenchEnergy,
  fireChroma,
  sparkAt,
  fireDynamics,
  equations,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`)
const lit = { ...defaults, fire: true }

test('fire controls each drive a distinct GPU value and old scenes inherit the new defaults', () => {
  const legacy = { ...defaults }
  const fields = new Set()
  const normal = fireUniforms(defaults)
  assert.equal(normal.length, 20)
  for (const [key, [label, lo, hi, step]] of Object.entries(fireControls)) {
    delete legacy[key]
    assert.equal(fireDefaults[key], defaults[key])
    assert.ok(label && fireAdvice[key] && step > 0 && assignable(key), key)
    assert.ok(lockGroups['Light & fire'].includes(key), key)
    assert.throws(() => validateSettings({ ...lit, [key]: hi + step }))
    const lower = fireUniforms(validateSettings({ ...lit, [key]: lo }))
    const upper = fireUniforms(validateSettings({ ...lit, [key]: hi }))
    const changed = lower.flatMap((value, i) => (value === upper[i] ? [] : [i]))
    assert.equal(changed.length, 1, key)
    fields.add(changed[0])
    assert.ok([...lower, ...upper].every(Number.isFinite), key)
  }
  assert.equal(fields.size, normal.length)
  assert.deepEqual(validateSettings(legacy), defaults)
})

test('the tilted volume can be quenched by aiming at its tip, including with the scene wind still', () => {
  const sim = new Simulation()
  const s = { ...lit, flame: 3, wind: 0, fireDraft: 6, flameSpeed: 0.3 }
  const bend = fireBend(s)
  assert.ok(bend > 2 && bend <= 0.72 * s.flame)
  close(fireBend({ ...s, fireDraft: -6 }), -bend)
  close(fireBend({ ...s, wind: -3, fireDraft: 3 }), 0)
  const ray = new Ray(PIT.clone().add(new Vector3(bend, s.flame, 4)), new Vector3(0, 0, -1))
  assert.equal(pickHearth(ray, { ...s, fireDraft: 0 }, sim), null)
  const hit = pickHearth(ray, s, sim)
  assert.deepEqual(hit.toArray(), PIT.toArray())
  sim.splash(hit, s, 1)
  assert.equal(sim.quench.out, true)
  assert.equal(pickHearth(ray, s, sim), null)
})

test('the fire switch, recipes, stick and water preserve independent ignition and quench behavior', () => {
  const sim = new Simulation()
  assert.equal(defaults.fire, false)
  sim.hearth.lift()
  sim.hearth.toss(defaults, 'Fire')
  for (let i = 0; i < 100; i++) sim.tick(defaults)
  assert.equal(sim.hearth.state, 'Held')
  assert.equal(sim.hearth.heat, 0)
  assert.equal(defaults.fire, false)
  for (const { name, patch } of fireRecipes) {
    sim.clear()
    const s = validateSettings({ ...defaults, ...patch })
    assert.equal(s.fire, true, name)
    sim.hearth.toss(s, 'Fire')
    for (let i = 0; i < 300; i++) sim.tick(s)
    assert.ok(sim.hearth.heat > 0, name)
    const { fuel, enthalpy } = quenchEnergy(s)
    sim.quench.water(s, (1.01 * fuel) / enthalpy)
    assert.equal(sim.quench.burn, 0, name)
    assert.equal(sim.hearth.heat, 0, name)
    assert.ok(sim.quench.steam > 0, name)
    sim.tick({ ...s, fuelLoad: 2, coreBoost: 80 })
    assert.equal(sim.quench.burn, 0, name)
    sim.quench.relight()
    sim.tick(s)
    assert.ok(sim.hearth.heat > 0, name)
  }
})

test('twice the wood stores twice the heat and the readouts follow the same burn model', () => {
  const { fuel, enthalpy } = quenchEnergy(lit)
  close(fuel, 1220)
  const s = { ...lit, fuelLoad: 2, fireDraft: -1.6, sparkCooling: 0.45 }
  close(quenchEnergy(s).fuel, fuel * 2)
  close(quenchEnergy({ ...s, coalHeat: 80 }).fuel, fuel * 2.5)
  const sim = new Simulation()
  sim.quench.water(s, fuel / enthalpy)
  close(sim.quench.burn, 0.5)
  const readings = equations(s, 0.01).Combustion
  assert.ok(readings.every(({ value }) => Number.isFinite(value)))
  const read = (label) => readings.find((r) => r.label === label).value
  close(read('Mean coal temperature'), coalKelvin(s))
  close(read('Tip bend'), fireBend(s))
  close(read('Water to quench'), (2 * fuel) / enthalpy)
  close(read('Spark temperature'), sparkAt(s, fireDynamics(s).launch, 0.01).kelvin)
})

test('cooling halves the excess spark heat and the reference flight peaks at the drag apex', () => {
  const s = { ...lit, wind: 0, fireDraft: -2 }
  const { apex, launch, peak } = fireDynamics(s)
  close(sparkAt(s, launch, apex).height, peak)
  assert.ok(sparkAt(s, launch, apex).drift < 0)
  const first = sparkAt(s, launch, 0)
  const later = sparkAt(s, launch, s.sparkCooling)
  close(later.kelvin - 293, (first.kelvin - 293) / 2)
  assert.ok(fireChroma(first.kelvin)[2] > fireChroma(later.kelvin)[2])
})
