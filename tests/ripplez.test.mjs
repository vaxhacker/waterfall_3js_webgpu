import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { Simulation, waveSpeed } from './src/sim/dynamics'
      export { defaults } from './src/sim/settings'
      export { poolDisplacement, ripplezKeys } from './src/sim/ripples'
      export { instrumentFor } from './src/ui/instrument-catalog'
      export { pathFor } from './src/ui/paths'
      export { puddleArea, wettestSpot } from './src/gpu/pool-monitor'
      export { shore } from './src/ui/puddle'
      export { practiceFrame, practiceSettings } from './src/gpu/practice-pool'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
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

test('the practice pool takes wave settings only and has no falls', () => {
  const s = m.practiceSettings({ ...m.defaults, flow: 12, travel: 1.5, rippleBands: 2, region: 'Power station', routes: { ripple: 1 } })
  assert.deepEqual([s.flow, s.travel, s.rippleBands, s.routes], [0, 1.5, 2, {}])
  assert.equal(s.region, m.defaults.region)
})

test('the practice frame fills the fields its shader declares, in order', async () => {
  const code = await readFile('src/gpu/practice-frame.wgsl', 'utf8')
  const at = {}
  let size = 0
  for (const [, name, count] of code.matchAll(/(\w+):(?:array<vec4f,(\d+)>|vec4f)/g)) {
    at[name] = size
    size += 4 * Number(count ?? 1)
  }
  const s = m.practiceSettings({ ...m.defaults, travel: 1.7, damping: .4, waveK: 5, swell: 1.3, rippleBands: 2.1, rippleTwist: .4 })
  const frame = m.practiceFrame(s, { time: 9, rings: Float32Array.from({ length: 32 }, (_, i) => i + 1) })
  assert.equal(frame.length, size)
  const read = { eye: [3, 9], waves: [1, 1.7], physics: [0, s.gravity], cascade: [0, s.fluidity], math: [0, 5], cycle: [0, s.pi / Math.PI],
    surface: [2, 1.3], detail: [0, 192], pool: [0, s.basin], wakeSize: [3, 2.1], wakeFx: [0, .4], rings: [0, 1], pondLife: [2, 0] }
  for (const [name, [offset, value]] of Object.entries(read)) near(frame[at[name] + offset], Math.fround(value))
})

test('every wave setting has RiPPLEZ as its home', () => {
  assert.equal(m.ripplezKeys.length, 20)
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
