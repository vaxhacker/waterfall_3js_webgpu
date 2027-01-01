import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { Simulation, waveSpeed } from './packages/waterfall-core/src/sim/dynamics'
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { poolDisplacement, ripplezKeys } from './packages/waterfall-core/src/sim/ripples'
      export { instrumentFor } from './packages/waterfall-core/src/ui/instrument-catalog'
      export { pathFor } from './packages/waterfall-core/src/ui/paths'
      export { puddleArea, wettestSpot } from './packages/waterfall-core/src/gpu/pool-monitor'
      export { shore } from './packages/waterfall-core/src/ui/puddle'
      export { RipplezStudio } from './packages/waterfall-core/src/ui/ripplez'
    `,
    resolveDir: process.cwd(),
  },
  banner: { js: 'const customElements = { define() {} }, matchMedia = () => ({ matches: false })' },
  loader: { '.bin': 'binary', '.wgsl': 'text', '.css': 'empty', '.webp': 'empty', '.inline.webp': 'dataurl' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const quiet = { ...m.defaults, swell: 0, whirlSpeed: 0 }
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`)

test('a tap starts a ring and presses the solver, with no drops, and a hard floor ignores it', () => {
  const sim = new m.Simulation()
  assert.equal(sim.touchPool(1, 3, quiet), true)
  assert.deepEqual([...sim.rings.slice(0, 4)], [1, 3, 0, 1])
  assert.equal(sim.impacts.length, 1)
  assert.equal(sim.bodies.length, 0)
  assert.equal(new m.Simulation().touchPool(1, 3, { ...quiet, hardFloor: true }), false)
})

test('two rings add up', () => {
  const at = (rings, s = quiet) => m.poolDisplacement(s, .5, 0, 0, Float32Array.from(rings), 0)
  const a = [-1.1, 0, 0, 1], b = [1.4, 0, 0, 1]
  assert.ok(at(a) && at(b))
  near(at([...a, ...b]), at(a) + at(b))
})

test('wave travel moves the solver and leaves the rings alone, and ring speed does the reverse', () => {
  const at = (s) => m.poolDisplacement(s, .32, .74, 0, Float32Array.of(0, 0, 0, 1), 0)
  const fast = { ...quiet, travel: 2 * quiet.travel }, quick = { ...quiet, rippleRate: 2 * quiet.rippleRate }
  near(m.waveSpeed(fast), 2 * m.waveSpeed(quiet))
  assert.equal(at(fast), at(quiet))
  assert.equal(m.waveSpeed(quick), m.waveSpeed(quiet))
  assert.notEqual(at(quick), at(quiet))
})

test('every wave setting has RiPPLEZ as its home', () => {
  assert.equal(m.ripplezKeys.length, 21)
  for (const key of m.ripplezKeys) {
    assert.ok(Object.hasOwn(m.defaults, key), key)
    assert.equal(m.instrumentFor(key), 'ripplez', key)
    assert.equal(m.pathFor(key), 'Apps › RiPPLEZ', key)
  }
})

test('the puddle stays on its spot until another holds clearly more water', () => {
  const layout = { width: 632, height: 757, top: 69, bottom: 579, narrow: false }
  assert.ok(m.shore(layout, 316, 324) < 0)
  assert.ok(m.shore(layout, 316, 740) > 0)
  const { left, top, width, height } = m.puddleArea(layout, 1, 2)
  near(left + width / 2, 1)
  near(top + height * 324 / 757, 2)
  const spot = m.wettestSpot(layout, () => true)
  assert.deepEqual([Math.round(spot.x * 10), spot.z], [0, .8])
  assert.equal(m.wettestSpot(layout, () => true, { x: .6, z: 1.3 }).x, .6)
  assert.ok(m.wettestSpot(layout, (x) => x > 1, spot).x > 1)
})

test('the first RiPPLEZ preview has water and all dials without taking the live basin', () => {
  const studio = new m.RipplezStudio()
  const feed = () => assert.fail('render must not subscribe')
  Object.assign(studio, { settings: quiet, watchPool: feed })
  // Collect the nested Lit templates before any observer, timer or GPU frame.
  const parts = (value) => Array.isArray(value) ? value.flatMap(parts)
    : value?.strings ? [...value.strings, ...value.values.flatMap(parts)] : [value]
  for (const preview of [true, false, true]) {
    studio.preview = preview
    const result = parts(studio.render())
    const count = (tag) => result.filter(part => typeof part === 'string' && part.includes(`<${tag}`)).length
    assert.equal(count('pool-basin'), preview ? 0 : 1, 'only the open instrument mounts the canvas stack')
    assert.equal(result.includes(feed), !preview)
    assert.equal(result.some(part => typeof part === 'string' && part.startsWith('data:image/webp;base64,')), preview)
    assert.equal(count('flow-slider'), m.ripplezKeys.length)
    for (const key of m.ripplezKeys) assert.ok(result.includes(key), key)
  }
})
