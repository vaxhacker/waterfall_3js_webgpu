import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
    export * from './packages/waterfall-core/src/sim/syrup'
    export {syrupBank} from './packages/waterfall-core/src/ui/syrup'
    export {sugarHouse} from './packages/waterfall-core/src/sim/sugar-tour'
    export {defaults,preset,presets,withLiquid} from './packages/waterfall-core/src/sim/settings'
    export {assignable} from './packages/waterfall-core/src/sim/modulation'
    export {validateSettings} from './packages/waterfall-core/src/sim/config'
    export {applyPatch} from './packages/waterfall-core/src/sim/recipe'
    export {airState,riverFlow} from './packages/waterfall-core/src/sim/environment'
    export {fallTime,Simulation,STEP} from './packages/waterfall-core/src/sim/dynamics'
    export {traceCurtain,landingShape} from './packages/waterfall-core/src/sim/whitewater'
    export {pourDrop} from './packages/waterfall-core/src/sim/pour'
    export {equations} from './packages/waterfall-core/src/sim/equations'
  `,
    resolveDir: process.cwd(),
  },
  bundle: true,
  platform: 'node',
  target: 'es2022',
  format: 'esm',
  write: false,
})
const {
  syrup,
  syrupRecipes,
  syrupBank,
  syrupDrag,
  syrupShare,
  syrupDraw,
  syrupUniforms,
  sugarHouse,
  defaults,
  preset,
  presets,
  withLiquid,
  assignable,
  validateSettings,
  applyPatch,
  airState,
  riverFlow,
  fallTime,
  Simulation,
  STEP,
  traceCurtain,
  landingShape,
  pourDrop,
  equations,
} = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

const pure = (liquid) => ({ ...defaults, ...withLiquid(liquid), temperature: 20 })
const close = (a, b, tolerance = 1e-9) => assert.ok(Math.abs(a - b) <= tolerance, `${a} ≠ ${b}`)
const syrups = ['Maple syrup', 'Honey', 'Molasses']

test('syrup dials and recipes are editable and can replace a full B pour', () => {
  const fields = [...syrupBank.fields, ...syrupBank.groups.flatMap((group) => group.fields)]
  assert.equal(fields.length, new Set(fields).size)
  for (const key of Object.keys(syrup.controls)) {
    assert.ok(fields.includes(key), key)
    assert.ok(assignable(key), key)
    assert.ok(syrup.advice[key].length, key)
  }
  for (const recipe of Object.values(syrupRecipes)) {
    const active = applyPatch(
      { ...defaults, liquidMix: 100, liquidB: 'Water' },
      { ...syrupBank.base, ...recipe },
    )
    validateSettings(active)
    assert.equal(active.liquidMix, 0)
    assert.equal(syrupShare(active), 1)
    assert.equal(active.viscosity, withLiquid(recipe.liquid).viscosity)
    assert.ok(traceCurtain({ ...active, quality: 'High', trace: true }))
    assert.ok(!traceCurtain({ ...active, quality: 'Low', trace: true }))
  }
})

test('maple colour classes adjust the optical reference independently of the pour', () => {
  let prior = 100
  for (const [name, min, max] of [
    ['Golden', 75, 100],
    ['Amber', 50, 75],
    ['Dark', 25, 50],
    ['Very dark', 0, 25],
  ]) {
    const recipe = syrupRecipes[`${name} maple`]
    const s = applyPatch(defaults, recipe)
    assert.ok(s.syrupTransmission >= min && s.syrupTransmission < max && s.syrupTransmission < prior)
    prior = s.syrupTransmission
    close(fallTime(s), fallTime(pure('Maple syrup')))
    const motion = new Simulation().transit.uniforms(s, 0, s.flow, fallTime(s))
    close(motion[6], s.syrupTransmission / 100)
    close(motion[7], s.syrupRise)
    assert.equal(motion.length, 24)
  }
})

test('the drag term predicts thermal thinning and scales linked discharge and nozzle speed', () => {
  assert.equal(syrupDrag(defaults), 1)
  assert.equal(syrupDrag({ ...defaults, liquid: 'Oil', viscosity: 20000, temperature: -150 }), 1)
  const times = ['Water', ...syrups].map((name) => fallTime(pure(name)))
  assert.deepEqual(
    times,
    times.toSorted((a, b) => a - b),
  )
  for (const liquid of syrups) {
    const s = { ...pure(liquid), riverEnabled: true, riverLinked: true, flow: 6, pourSpeed: 3 }
    const chilled = { ...s, temperature: 7 }
    const warmed = { ...s, temperature: 43 }
    assert.ok(syrupDrag(chilled) > syrupDrag(s) && syrupDrag(s) > syrupDrag(warmed))
    close(syrupDrag({ ...warmed, syrupHeat: 0 }), syrupDrag(s))
    assert.equal(syrupDrag({ ...chilled, syrupResistance: 0 }), 1)
    assert.ok(riverFlow(chilled) < riverFlow(warmed))
    assert.equal(riverFlow({ ...chilled, riverLinked: false }), s.flow)
    const launch = pourDrop(chilled, 1, 0, new Vector3(), () => 0.5)
    close(launch.velocity.length(), s.pourSpeed / Math.sqrt(syrupDrag(chilled)))
    for (const temperature of [-200, 0, 20, 220]) {
      const extreme = { ...s, temperature, viscosity: 20000, syrupResistance: 3, syrupHeat: 2 }
      const values = syrupUniforms(extreme)
      assert.equal(values.length, 12)
      assert.ok(values.every(Number.isFinite))
      assert.ok(syrupDrag(extreme) >= 1 && syrupDrag(extreme) < 60)
    }
  }
  // At 66 °Brix the tabulated 40 °C / 20 °C viscosity ratio is
  // 52.6 / 182.0. Drag above the baseline varies as its square root.
  const maple = pure('Maple syrup')
  close(((syrupDrag({ ...maple, temperature: 40 }) - 1) / (syrupDrag(maple) - 1)) ** 2, 52.6 / 182, 0.012)
})

test('pure B endpoints have the same phase, draw, optics and timing as pure A', () => {
  for (const liquidB of [...syrups, 'Water']) {
    const a = pure(liquidB)
    const b = airState({ ...pure('Oil'), liquidB, liquidMix: 100, mixBias: -4, mixDrag: 3, mixPattern: 1 }, 0)
    assert.deepEqual(syrupUniforms(a), syrupUniforms(b))
    assert.deepEqual(landingShape(a), landingShape(b))
    assert.equal(traceCurtain(a), traceCurtain(b))
    assert.equal(syrupDrag(a), syrupDrag(b))
    assert.equal(fallTime(a), fallTime(b))
  }
  const blend = airState({ ...defaults, liquidB: 'Molasses', liquidMix: 50, mixBias: 1 }, 0)
  close(syrupShare(blend), 2 / 3)
  assert.ok(syrupDrag(blend) > 1 && syrupDrag(blend) < syrupDrag(pure('Molasses')))
})

test('a fully drawn round strand preserves area times speed at steady discharge', () => {
  const s = { ...pure('Honey'), syrupPull: 1 }
  for (const reach of [0.6, 1, 2.9]) {
    for (const t of [0, 0.01, 0.45, 0.79, 1]) {
      const radius = syrupDraw(s, reach, t)
      const speedRatio = Math.hypot(1, (2 * 6.48 * t) / reach)
      close(radius * radius * speedRatio, 1)
    }
  }
  for (const riverEnabled of [false, true]) {
    const stream = { ...s, riverEnabled }
    const reach = stream.reach * (1.48 + 0.75 * Math.sqrt(riverFlow(stream) / 10.5))
    const straight = landingShape({ ...stream, syrupPull: 0 })
    close(landingShape(stream)[0], straight[0] * syrupDraw(stream, reach))
  }
  close(syrupDraw(defaults, 1.9), 1)
})

test('signed transit carries heat changes, holds and reverses the same contact orbit', () => {
  const sim = new Simulation()
  const cold = { ...pure('Honey'), temperature: 12 }
  const warm = { ...cold, temperature: 40 }
  for (let i = 0; i < 20; i++) sim.tick(cold)
  const start = sim.transit.cycles
  close(start, (20 * STEP) / fallTime(cold))
  sim.tick(warm)
  const warmed = sim.transit.cycles
  close(warmed - start, STEP / fallTime(warm))
  sim.tick({ ...warm, fallDirection: 0 })
  close(sim.transit.cycles, warmed)
  sim.tick({ ...warm, fallDirection: -1 })
  close(sim.transit.cycles, start)
  const turn = equations(warm, sim.time).Waterfall.find((row) => row.label === 'Landing turns')
  close(turn.value, warm.syrupCoils / fallTime(warm))
})

test('Sugar House progresses from two maple colours to honey and molasses in real time', () => {
  assert.equal(sugarHouse.length, 4)
  const shots = sugarHouse.map(({ name }) => {
    const index = presets.findIndex((p) => p.name === name)
    assert.ok(index > 0, name)
    return validateSettings(preset(index))
  })
  assert.deepEqual(
    shots.map((s) => s.liquid),
    ['Maple syrup', 'Maple syrup', 'Honey', 'Molasses'],
  )
  assert.ok(shots[0].syrupTransmission >= 75 && shots[1].syrupTransmission < 50)
  assert.equal(shots[0].viscosity, shots[1].viscosity)
  for (const [i, s] of shots.entries()) {
    assert.equal(s.look, 'Ultra photorealistic')
    assert.equal(s.timeScale, 1)
    assert.equal(s.mist + s.spray + s.foam, 0)
    assert.ok(s.syrupGloss > 0 && s.trace)
    if (i) assert.ok(fallTime(s) > fallTime(shots[i - 1]))
  }
})
