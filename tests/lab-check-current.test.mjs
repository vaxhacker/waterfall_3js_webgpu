// Optionally compare the five CPU modules against an earlier local revision.
// The standard suite also runs in shallow checkouts without Git history.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { relative } from 'node:path'
import { build } from 'esbuild'

const reference = process.env.STOKES_REFERENCE
if (reference) assert.match(reference, /^[0-9a-f]{7,40}$/)
async function simulator(pinned) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        export { defaults } from './src/sim/settings'
        export { Simulation, STEP } from './src/sim/dynamics'
        export { dyeCurrent } from './src/sim/dye-current'
        export { dyeRecipes } from './src/sim/dye'
        export { evenTransit, poolFlow } from './src/sim/pool-flow'
        export { Terrain } from './src/sim/terrain'
        export { placeRocks } from './src/gpu/placed-rocks'
        export { seatRocks } from './src/sim/rock-seat'
      `,
    },
    bundle: true, target: 'es2022', platform: 'node', format: 'esm', write: false,
    loader: { '.bin': 'binary', '.webp': 'empty', '.wgsl': 'text' },
    plugins: pinned ? [{
      name: 'original-pool',
      setup(ctx) {
        ctx.onLoad({ filter: /\/src\/sim\/(dye-current|dye-flow|pool-flow|dynamics|hard-floor)\.ts$/ },
          ({ path }) => ({
            contents: execFileSync('git', ['show', reference + ':' + relative(process.cwd(), path)]),
            loader: 'ts',
          }))
      },
    }] : [],
  })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}
const lab = await simulator(false)
const original = reference ? await simulator(true) : lab
const off = { labEddy: 0, labFloor: 0, labWake: 0, labMist: 0, labSheet: 0, stokesLight: 0 }
for (const key of Object.keys(off)) assert.equal(lab.defaults[key], 0, key)
const curtain = {
  ...lab.defaults, flow: 10.5, waterfallShape: 'Curtain', fallStrength: 0, riverEnabled: false,
  fallDelay: 0, foamDrift: 1, foamFilm: 1, foamCurl: 1.6, current: 0, whirlSpeed: 0, freeze: 0,
  impactWidth: 1, lip: 1.05, pulse: 0, fallDirection: 1,
  wind: 0, spray: 0, ripple: 0, swell: 0, hardFloor: false, debrisRate: 0,
}
const clock = [-100, -.0001, 0, .001, .375, .75, 1, 1.25, 3.25, 9, 10.85, 1e6]
const pigment = {
  ...curtain, ...lab.dyeRecipes.Kingfisher, riverEnabled: true, riverLinked: false,
  riverVelocity: 2, riverLength: 10, riverTurbulence: 0, meander: 0, riverShear: 0,
  dyeAcross: 32, dyeFeed: 'Manual', dyeLead: 0, dyeStation: 0, dyeSweep: 0, dyeMix: 0, dyeDecay: 30,
}
const gap = (a, b) => Math.hypot(a.vx - b.vx, a.vz - b.vz)

test('absent and disabled lab controls preserve original jet and current samples', t => {
  let count = 0
  for (const patch of [{}, { lip: .7, freeze: 33, current: -.25 }, { lip: 1.4, whirlSpeed: 1.7 },
    { waterfallShape: 'Horseshoe', fallStrength: 92 }, { waterfallShape: 'Victoria', fallStrength: 65 },
    { flow: 0, current: .6 }, { fallDirection: -1 }, { foamDrift: .12, foamFilm: .3, whirlSpeed: 1.4 }]) {
    const s = { ...curtain, ...patch }
    const base = original.evenTransit(s)
    const absent = { ...s }
    for (const key of Object.keys(off)) delete absent[key]
    for (const variant of [absent, { ...s, ...off }]) {
      const transit = lab.evenTransit(variant)
      for (const time of clock) for (const fn of ['dyeCurrent', 'poolFlow']) {
        const expected = original[fn](s, base, time), actual = lab[fn](variant, transit, time)
        for (const lane of [-.5, -.2, 0, .2, .5]) assert.deepEqual(actual.land(lane), expected.land(lane))
        for (const x of [-4, -2, 0, 2, 4]) for (const z of [-2, 0, 1, 3, 6]) {
          const v = actual.velocity(x, z)
          assert(Number.isFinite(v.vx + v.vz))
          assert.deepEqual(v, expected.velocity(x, z))
          count++
        }
      }
    }
  }
  t.diagnostic(count + ' equal velocity vectors')
})

function runDye(m, settings, step = 1) {
  const sim = new m.Simulation()
  assert(sim.dye.dispense(settings))
  let ticks = 0
  for (let i = 0; i < 360; i += step) ticks += sim.advance(step * m.STEP, settings, 1)
  assert.equal(ticks, 360)
  assert.equal(sim.dye.rows[0].points[1].stage, 1)
  return sim
}
test('unrelated controls leave dye trajectories and jets unchanged for three simulated seconds', () => {
  const base = runDye(original, pigment).dye.snapshot()
  for (const patch of [{}, off, { labFloor: 1 }, { labWake: 1 }, { labSheet: 1, labMist: 1 }]) {
    assert.deepEqual(runDye(lab, { ...pigment, ...patch }).dye.snapshot(), base)
  }
})

for (const labEddy of [1, 2]) {
  const label = labEddy === 1 ? 'Cubic' : 'Five modes'
  test(label + ' · moving eddies preserve the jet, return both sides and share velocities with the debris current', t => {
    let delta = 0, outer = -Infinity, inner = Infinity, count = 0
    for (const lip of [.7, 1.05, 1.4]) {
      const s = { ...curtain, lip, labEddy }
      const transit = lab.evenTransit(s)
      const baseline = { ...s, ...off }
      for (let i = -480; i < 120 * 30; i += 3) {
        const time = i / 120
        const color = lab.dyeCurrent(s, transit, time)
        const body = lab.poolFlow(s, transit, time)
        const base = original.dyeCurrent(baseline, transit, time)
        const p = color.land(0), span = color.land(.5).x - p.x + .11
        assert.deepEqual(color.landing(), base.landing())
        for (const side of [-1, 1]) for (const lane of [.55, 1.18]) {
          const x = p.x + lane * side * span, z = p.z + 1
          const v = color.velocity(x, z)
          assert.deepEqual(v, body.velocity(x, z))
          delta = Math.max(delta, gap(v, base.velocity(x, z)))
          if (lane > 1) outer = Math.max(outer, v.vz)
          else inner = Math.min(inner, v.vz)
          count++
        }
      }
    }
    t.diagnostic(JSON.stringify({ count, outerMax: outer, innerMin: inner, largestSpeedChange: delta }))
    assert(outer < 0 && inner > 0)
    assert(delta > .1)
  })

  test(label + ' · time seeks are repeatable and every eddy gate retains ambient motion', () => {
    const s = { ...curtain, labEddy }, transit = lab.evenTransit(s)
    const sample = time => lab.dyeCurrent(s, transit, time).velocity(1.2, 1)
    const forward = clock.map(sample)
    assert.deepEqual([...clock].reverse().map(sample).reverse(), forward)
    for (const patch of [{ flow: 0 }, { foamDrift: 0 }, { freeze: 100 }, { fallDirection: 0 }, { foamCurl: 0 }]) {
      const gated = { ...s, current: .43, whirlSpeed: .65, ...patch }, input = lab.evenTransit(gated)
      const baseline = { ...gated, ...off }
      for (const time of clock) for (const x of [-2, 0, 2]) {
        // A stopped flow can retain the sign bit of its former velocity.
        assert.equal(gap(lab.dyeCurrent(gated, input, time).velocity(x, 1),
          original.dyeCurrent(baseline, input, time).velocity(x, 1)), 0)
      }
    }
  })

  test(label + ' · a closed tap leaves a final parcel in flight, then the pool settles', () => {
    const open = { ...curtain, labEddy, fallDelay: 1, fallSmoothing: 0 }, closed = { ...open, flow: 0 }
    const sim = new lab.Simulation()
    sim.tick(open)
    sim.tick(closed)
    assert(sim.transit.discharge(0) > 0)
    const speed = () => {
      const v = lab.poolFlow(closed, sim.transit, sim.time).velocity(1.2, 1)
      return Math.hypot(v.vx, v.vz)
    }
    assert(speed() > .1)
    for (let i = 0; i < 6 * 120; i++) sim.tick(closed)
    assert(!sim.transit.flowing(closed, 0))
    assert(speed() < 1e-6)
  })

  test(label + ' · landed dye changes with eddies and survives batching, pause, hold and isolated exposures', t => {
    const s = { ...pigment, labEddy }, sim = runDye(lab, s), base = runDye(original, pigment)
    const a = sim.dye.rows[0].points[1], b = base.dye.rows[0].points[1]
    const distance = Math.hypot(a.x - b.x, a.z - b.z)
    t.diagnostic('Central pigment endpoint displacement in metres ' + distance)
    assert(distance > .001)
    const before = sim.dye.snapshot()
    for (const ticks of [2, 4, 12]) assert.deepEqual(runDye(lab, s, ticks).dye.snapshot(), before)
    sim.paused = true
    assert.equal(sim.advance(.1, s), 0)
    assert.deepEqual(sim.dye.snapshot(), before)
    sim.paused = false
    const held = sim.forkForPhoto()
    for (let i = 0; i < 24; i++) held.tick({ ...s, dyeHold: true })
    assert.deepEqual(held.dye.snapshot(), before)
    const exposure = sim.forkForPhoto()
    for (let i = 0; i < 24; i++) exposure.tick(s)
    assert.deepEqual(sim.dye.snapshot(), before)
    for (let i = 0; i < 24; i++) sim.tick(s)
    assert.deepEqual(sim.dye.snapshot(), exposure.dye.snapshot())
  })
}

const rockSettings = {
  ...curtain, space: 'Gorge', pattern: 'None', rockSpray: 1, rocks: '2BA', current: 1.2,
  foamCurl: .4, lip: 1.4, debrisKind: 'Leaves', debrisOutlet: 'A', debrisSpread: 0,
}
const { terrain } = lab.placeRocks(lab.seatRocks(rockSettings), new lab.Terrain(new Float32Array(), 0))
const stone = terrain.rocks[0]
const marker = [(stone.left + stone.right) / 2, stone.z + (stone.right - stone.left)]
const piece = (s, m = lab) => {
  const sim = new m.Simulation()
  sim.terrain = terrain
  assert(sim.dropDebris(s))
  const leaf = sim.bodies.find(b => b.debris)
  leaf.p.set(marker[0], -.01, marker[1])
  leaf.v.set(0, 0, 0)
  for (let i = 0; i < 60; i++) sim.tick(s)
  assert(sim.bodies.includes(leaf))
  return [...leaf.p.toArray(), ...leaf.v.toArray()]
}
test('actual placed boulder changes the path of a floating leaf only with wake enabled', t => {
  assert(terrain.at(...marker) < 0)
  const base = piece(rockSettings, original)
  const disabled = piece({ ...rockSettings, ...off })
  assert.deepEqual(disabled, base)
  for (const labEddy of [0, 1, 2]) {
    const s = { ...rockSettings, labEddy }, active = { ...s, labWake: 1 }
    const plain = piece(s), moved = piece(active)
    assert.deepEqual(piece(active), moved)
    assert(moved[2] < plain[2])
    const transit = lab.evenTransit(s)
    const off = lab.poolFlow(s, transit, 0, terrain).velocity(...marker)
    const on = lab.poolFlow(active, transit, 0, terrain).velocity(...marker)
    assert(on.vz < off.vz)
    assert.deepEqual(lab.poolFlow(active, transit, 0).velocity(...marker), off)
    assert.deepEqual(lab.dyeCurrent(active, transit, 0, active, terrain).velocity(...marker), on)
    t.diagnostic(JSON.stringify({ labEddy, vzOff: off.vz, vzOn: on.vz, lagMetres: plain[2] - moved[2] }))
  }
})

test('cubic and five-mode eddies are distinct and do not depend on sampling order', () => {
  const transit = lab.evenTransit(curtain)
  const sampling = labEddy => lab.poolFlow({ ...curtain, labEddy }, transit, .67).velocity(1.2, 1)
  const cubic = sampling(1), modes = sampling(2)
  assert(gap(cubic, modes) > 1e-5)
  assert.deepEqual(modes, sampling(2))
  assert.deepEqual(cubic, sampling(1))
})
