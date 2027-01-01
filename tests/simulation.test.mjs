import { regressionScene } from './fixtures/scene.mjs'
import './parallel.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isDeepStrictEqual } from 'node:util'
import { build } from 'esbuild'
import { Vector3 } from 'three'

const { outputFiles } = await build({
  stdin: {
    contents: `
    export {reels} from './packages/waterfall-core/src/sim/reels'
    export * from './packages/waterfall-core/src/sim/saver'
    export * from './packages/waterfall-core/src/sim/recipe'
    export {legacyControlKey} from './packages/waterfall-core/src/sim/legacy-controls'
    export { macroKeys } from './packages/waterfall-core/src/sim/macro-dials'
    export { automated, macros, makeTarget, readMacros } from './packages/waterfall-core/src/sim/macros'
    export * from './packages/waterfall-core/src/sim/liquid-mix'
    export * from './packages/waterfall-core/src/sim/cascade'
    export { ImpactSchedule } from './packages/waterfall-core/src/gpu/impact-schedule'
    export { jetImpacts } from './packages/waterfall-core/src/sim/drains'
    export { seeded } from './packages/waterfall-core/src/sim/random'
    export { debrisLimit } from './packages/waterfall-core/src/sim/debris-design'
    export {liquids} from './packages/waterfall-core/src/sim/liquids'
    export {angleOfView,lensExposure,primeKit,irisKit} from './packages/waterfall-core/src/sim/lens'
    export {choices as menuChoices,switches,searchSettings} from './packages/waterfall-core/src/ui/catalog'
    export * from './packages/waterfall-core/src/sim/benchmark'
    export * from './packages/waterfall-core/src/sim/oil'
    export * from './packages/waterfall-core/src/gpu/cache'
    export * from './packages/waterfall-core/src/sim/sky'
    export * from './packages/waterfall-core/src/sim/splash'
    export { adjustFlight, axes, sameFlight, spraySample, skipProfile, descent } from './packages/waterfall-core/src/ui/tool-flight'
    export * from './packages/waterfall-core/src/sim/life'
    export * from './packages/waterfall-core/src/sim/ripples'
    export { laneSettings } from './packages/waterfall-core/src/sim/rhythm'
    export * from './packages/waterfall-core/src/sim/sidechain'
    export * from './packages/waterfall-core/src/sim/color'
    export * from './packages/waterfall-core/src/sim/environment'
    export * from './packages/waterfall-core/src/sim/optics'
    export * from './packages/waterfall-core/src/gpu/probe'
    export * from './packages/waterfall-core/src/sim/share'
    export * from './packages/waterfall-core/src/sim/textures'
    export * from './packages/waterfall-core/src/sim/designer'
    export * from './packages/waterfall-core/src/sim/pour'
    export * from './packages/waterfall-core/src/sim/performance'
    export * from './packages/waterfall-core/src/sim/tours'
    export * from './packages/waterfall-core/src/sim/lighting'
    export * from './packages/waterfall-core/src/ui/advice'
    export * from './packages/waterfall-core/src/sim/dynamics'
    export * from './packages/waterfall-core/src/sim/modulation'
    export { editRack, rackOrder } from './packages/waterfall-core/src/sim/rack-edit'
    export * from './packages/waterfall-core/src/sim/gallery'
    export * from './packages/waterfall-core/src/sim/thermal'
    export * from './packages/waterfall-core/src/sim/equations'
    export * from './packages/waterfall-core/src/sim/slides'
    export * from './packages/waterfall-core/src/gpu/landscape'
    export * from './packages/waterfall-core/src/gpu/field'
    export * from './packages/waterfall-core/src/gpu/props'
    export * from './packages/waterfall-core/src/gpu/macaw'
    export * from './packages/waterfall-core/src/sim/settings'
    export { copyValues } from './packages/waterfall-core/src/sim/frames'
    export * from './packages/waterfall-core/src/sim/camera'
    export * from './packages/waterfall-core/src/sim/terrain'
    export * from './packages/waterfall-core/src/sim/config'
    export { readDeer } from './packages/waterfall-core/src/sim/placed-deer'
    export { readRocks } from './packages/waterfall-core/src/sim/placed-rocks'
    export { readTrees } from './packages/waterfall-core/src/sim/placed-trees'
    export * from './packages/waterfall-core/src/sim/png'
  `,
    resolveDir: process.cwd(),
  },
  target: 'es2022',
  loader: { '.bin': 'binary' },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
})
const {
  Simulation,
  automated,
  ImpactSchedule,
  jetImpacts,
  MAX_WAVE_STEPS,
  debrisLimit,
  seeded,
  advanceLive,
  renderSettings,
  reels,
  saverUniforms,
  liquids,
  liquidState,
  mixtureRecipes,
  fraction,
  mixtureUniforms,
  shareOf,
  CascadeTransit,
  exactValue,
  sceneRecipe,
  readDeer,
  readRocks,
  readTrees,
  legacyControlKey,
  macroKeys,
  macros,
  makeTarget,
  readMacros,
  applyPatch,
  patchView,
  editMapping,
  editRack,
  rackOrder,
  menuChoices,
  switches,
  searchSettings,
  saverRecipes,
  saverScenes,
  oilRecipes,
  oilUniforms,
  identify,
  LandscapeCache,
  simScore,
  frameStats,
  constellations,
  splashRecipes,
  adjustFlight, axes, sameFlight, spraySample, skipProfile, descent,
  skyUniforms,
  lifeUniforms,
  habitats,
  mushrooms,
  rippleUniforms,
  follow,
  colorTargets,
  colorPatch,
  colorHex,
  colorUniforms,
  colorPalette,
  advice,
  ResolutionGovernor,
  incomingDimensions,
  dropletRadius,
  iceThickness,
  airState,
  fireDynamics,
  readColor,
  OpticalClock,
  opticsRecipes,
  surfaceResponse,
  shareURL,
  readShare,
  prints,
  printRecipe,
  textureUniforms,
  designerUniforms,
  waterfallShapes,
  themes,
  palette,
  fieldKey,
  textureIds,
  nozzles,
  pourRate,
  pourRecipes,
  PropPass,
  sceneProps,
  riverProfiles,
  riverSurface,
  riverVelocity,
  riverFlow,
  laneSettings,
  focalLength,
  angleOfView,
  lensExposure,
  primeKit,
  irisKit,
  focusDistance,
  orbitalIrradiance,
  lampUniforms,
  tours,
  parseTour,
  TourPlayer,
  cueSettings,
  sceneIndex,
  assignable,
  morph,
  transitions,
  SlideTrack,
  defaultSlides,
  modulate,
  retune,
  lfoEnvelope,
  channels,
  oscillator,
  frequency,
  category,
  note,
  boiling,
  vents,
  flash,
  equations,
  swellAt,
  topics,
  groundPlants,
  populate,
  landscape,
  macaw,
  motionDefaults,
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
  poolDisplacement,
  poolSurface,
  defaults,
  copyValues,
  preset,
  presets, presetIndex, formerScene,
  controls,
  resolution,
  withLiquid,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const s = defaults
const close = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, `${a} != ${b}`)

test('factory scenes keep an audible master when the river is still', () => {
  for (const [i, scene] of presets.entries()) {
    const s = preset(i)
    const flow = riverFlow(s) * (1 - s.freeze / 100)
    assert.ok(s.audioLevel > 0 && (flow > 0 || s.audioResponse < 100), scene.name)
    if (s.birds) assert.ok(s.audioMacaw && s.audioMacawChance, scene.name + ' flock')
    if (s.fire) assert.ok(s.audioFlame || s.audioTimber || s.audioEmbers, scene.name + ' fire')
  }
  const mud = preset(presets.findIndex(p => p.name === 'Boiling Mud Flats'))
  assert.equal(mud.flow, 0)
  assert.ok(mud.audioDrops > 0 && mud.audioGrains > 0)
})

test('Nothing but Rings places a single water tap on the first skip of each group', () => {
  const scene = preset(sceneIndex('Nothing but Rings'))
  const lane = laneSettings(scene, 1)
  const step = 15 / scene.audioTempo
  assert.ok(scene.autoSkip && scene.audioEuclid)
  assert.equal(scene.skipJitter, 0)
  assert.equal(lane.instrument, 'Water tap')
  assert.equal(lane.pulses, 1)
  close(lane.steps * step, scene.skipInterval / scene.timeScale)
  close(lane.rotation * step, 0.20833, 0.001)
})

test('Fire, wildlife and bell controls accept LFO and detector edits and survive scene validation', () => {
  for (const key of [
    'audioFlame', 'audioTimber', 'audioEmbers', 'audioFireRate', 'audioFireWidth',
    'audioMixFireDry', 'audioMixFireTapeB', 'audioMixFirePan', 'audioBirdsong', 'audioCrickets', 'audioBellWidth',
  ]) {
    assert.ok(assignable(key), key)
    const [, lo, hi] = controls[key]
    const base = { ...s, [key]: (lo + hi) / 2 }
    for (const bit of [1, 16]) {
      const edited = validateSettings({ ...base, ...editMapping(base, { key, bit, amount: -0.5 }) })
      const level = modulate(edited, 0.5, 0.8)[key]
      assert.ok(level >= lo && level <= hi && level !== base[key], key + ' ' + bit)
    }
  }
})

test('all preset values fit the slider domains and reset does not mutate defaults', () => {
  const ranges = Object.entries(controls)
  for (const i of presets.keys()) {
    const profile = preset(i)
    for (const [key, [, min, max]] of ranges) {
      assert.ok(profile[key] >= min && profile[key] <= max, `${key} outside range`)
    }
    profile.flow = 0
  }
  assert.ok(s.flow > 0)
  assert.equal(preset(1, { ...s, quality: 'Ultra' }).quality, 'Ultra')
})

test('the largest grid stays within the stability bound at max gravity and travel', () => {
  for (const n of [128, 256, 512]) {
    const max = { ...s, gravity: 25, travel: 2, basin: 24 }
    const sub = solverSteps(max, n)
    assert.ok((((waveSpeed(max) * STEP) / sub) * n) / POOL <= 0.6)
    assert.ok(sub * 24 <= MAX_WAVE_STEPS)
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
    sim.float(new Vector3(), s)
    for (let i = 0; i < rate; i++) sim.advance(1 / rate, s)
    return [sim.time, ...sim.bodies[0].p.toArray()]
  }
  assert.deepEqual(run(30), run(144))
})

test('stones skip repeatedly and then sink, buoyant cork stays near the surface', () => {
  const sim = new Simulation()
  sim.skip(new Vector3(0, 0, 9), new Vector3(0, 0, -1), s)
  sim.float(new Vector3(), s)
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

// Read back the CPU buffer as waves.wgsl does. A hit from before the first
// tick (including a paused tap) belongs to that tick. Pipes get their own
// space even when the entire allowance for hand and weather impacts is used.
function checkImpacts(schedule, sim, settings, ticks) {
  const first = sim.time - (ticks - 1) * STEP
  const buckets = Array.from({ length: ticks }, () => [])
  for (const hit of sim.impacts) {
    const tick = Math.max(0, Math.round(((hit.time ?? sim.time) - first) / STEP))
    buckets[tick].push(hit)
  }
  const written = schedule.pack(sim, settings, ticks)
  assert.equal(sim.impacts.length, 0)
  let offset = 0
  for (const [tick, hits] of buckets.entries()) {
    hits.push(...jetImpacts(settings, STEP, sim.time - (ticks - 1 - tick) * STEP))
    const span = schedule.span(tick)
    assert.equal(span & 63, hits.length, `impact count at tick ${tick}`)
    if (!hits.length) continue
    assert.equal(span >> 6, offset, `impact offset at tick ${tick}`)
    const expected = new Float32Array(hits.flatMap(h => [h.x, h.z, h.strength, h.radius]))
    assert.ok(expected.every(Number.isFinite))
    assert.deepEqual(schedule.data.subarray(4 * offset, 4 * (offset + hits.length)), expected)
    offset += hits.length
  }
  assert.equal(written, 4 * offset)
  return offset
}

// Reopen in a fresh simulation. Restoring over the same objects can hide a
// missing field when the old value happens to be the one we wanted.
function reopenPaused(file, index) {
  const sim = new Simulation(), camera = new CameraRig()
  const restored = restoreScene(file, camera, sim)
  assert.equal(restored.index, index)
  assert.ok(sim.paused)
  assert.equal(advanceLive(sim, 30, restored.settings), 0)
  const before = JSON.parse(file), after = JSON.parse(sceneJSON(restored.settings, camera, sim, index))
  assert.deepEqual(after.physics, before.physics)
  assert.deepEqual(after.camera, before.camera)
  assert.deepEqual(after.settings, before.settings)
  sim.paused = false
  return { sim, camera, base: restored.settings }
}

test('spray and disturbance buffers remain bounded under load', () => {
  const sim = new Simulation()
  for (let i = 0; i < 60; i++) sim.splash(new Vector3(), s)
  assert.equal(sim.bodies.length, MAX_BODIES)
  assert.equal(sim.impacts.length, MAX_IMPACTS)

  // Run a private exposure while the live scene is paused at capacity.
  const camera = new CameraRig()
  sim.paused = true
  const saved = sceneJSON(s, camera, sim, 0)
  const photo = sim.forkForPhoto()
  const fast = { ...s, gravity: 25, basin: 24, travel: 2, timeScale: 2, outfallCount: 8, outfallFlow: 2.5 }
  const schedule = new ImpactSchedule(MAX_WAVE_STEPS)
  const ticks = advanceLive(photo, 30, fast)
  assert.equal(ticks, 24)
  assert.equal(checkImpacts(schedule, photo, fast, ticks), MAX_IMPACTS + ticks * fast.outfallCount)
  assert.equal(advanceLive(sim, 30, s), 0)
  assert.equal(sim.impacts.length, MAX_IMPACTS)
  assert.ok(sceneJSON(s, camera, sim, 0) === saved, 'photo or stall moved the paused scene')
  const resumed = reopenPaused(saved, 0)
  assert.equal(resumed.sim.bodies.length, MAX_BODIES)
  assert.equal(advanceLive(resumed.sim, STEP, resumed.base), 1)

  // Fail on the very last drop. Earlier camera and body edits must not leak.
  const bad = JSON.parse(saved)
  bad.camera.yaw = 2
  bad.physics.bodies[0].p[0] = 7
  bad.physics.bodies.at(-1).radius = 0
  assert.throws(() => restoreScene(JSON.stringify(bad), camera, sim), /invalid number/)
  assert.ok(sceneJSON(s, camera, sim, 0) === saved, 'partial restore')
  assert.equal(sim.impacts.length, MAX_IMPACTS)

  // The first live tick consumes the backlog. The next must not replay it.
  sim.paused = false
  assert.equal(advanceLive(sim, STEP, s), 1)
  assert.equal(checkImpacts(schedule, sim, s, 1), MAX_IMPACTS)
  assert.equal(advanceLive(sim, STEP, s), 1)
  assert.equal(checkImpacts(schedule, sim, s, 1), 0)
  for (let i = 2; i < 480; i++) sim.tick(s)
  assert.equal(sim.bodies.length, 0)
  checkImpacts(schedule, sim, s, 1)
  assert.ok(sim.touchPool(0, 0, s))
  assert.equal(advanceLive(sim, STEP, s), 1)
  assert.equal(checkImpacts(schedule, sim, s, 1), 1)
  sim.beginPour(new Vector3(), s)
  assert.ok(sim.bodies.length > 0, 'no room for a fresh pour after the spray cleared')
})

function checkWater(sim) {
  assert.ok(sim.bodies.length <= MAX_BODIES && sim.impacts.length <= MAX_IMPACTS)
  let debris = 0, checkers = 0
  for (const b of sim.bodies) {
    if (b.debris) debris++
    if (b.drive) checkers++
    assert.ok(b.radius > 0 && Number.isFinite(b.p.lengthSq() + b.v.lengthSq() + b.radius + b.age + b.angle), b.kind)
  }
  assert.ok(debris <= debrisLimit && checkers <= 1)
  assert.ok(sim.transit.profile.every(q => q >= 0 && q <= 24), 'discharge outside 0–24 m³/s')
  if (sim.works.active) close(sim.works.residual, 0)
  // Floor cells store elevation, depth and two components of momentum.
  if (sim.floor) assert.ok(sim.floor.cells.every((x, j) => Number.isFinite(x) && (j % 4 !== 1 || x >= 0)))
}

// Repeat the gestures over the pool and the hard floor. Leave the pour
// running while other tools compete for space in the same buffers.
function useWaterTools(sim, live, phase, random) {
  const p = new Vector3(random() * 6 - 3, 0, random() * 6)
  const aim = new Vector3(random() - 0.5, 0, -1).normalize()
  switch (phase % 6) {
    case 0:
      sim.beginPour(p, live)
      sim.sendSurge(random() * 2 - 1, 2, live)
      break
    case 1:
      sim.float(p, live, aim)
      sim.dropDebris(live)
      break
    case 2:
      sim.skip(p, aim, live)
      break
    case 3:
      sim.pourAt = null
      sim.splash(p, live, 1, aim)
      break
    case 4:
      sim.touchPool(p.x, p.z, live)
      break
    case 5:
      sim.splash(p, live, 0.25)
      break
  }
}

// As in drivers-random.test.mjs, each seed can run on its own. Visit every
// preset once before wrapping to the first with a new set of edits.
test('seeded edits, stalls and save recovery keep the water running under load', t => {
  const start = Number(process.env.SEED ?? 0)
  const sequences = Number(process.env.SEQUENCES ?? 2)
  const steps = Number(process.env.STEPS ?? 24)
  assert.ok(Number.isSafeInteger(start) && start >= 0, 'SEED must be a nonnegative integer')
  assert.ok(Number.isSafeInteger(sequences) && sequences > 0 && Number.isSafeInteger(start + sequences),
    'SEQUENCES must give a positive, safe range of seeds')
  assert.ok(Number.isSafeInteger(steps) && steps > 0, 'STEPS must be a positive integer')
  let ticks = 0, impacts = 0, saves = 0, peak = 0
  for (let seed = start; seed < start + sequences; seed++) {
    const random = seeded(seed)
    const pick = values => values[Math.floor(random() * values.length)]
    const edge = key => controls[key][pick([1, 2])]
    const index = seed % presets.length
    const schedule = new ImpactSchedule(MAX_WAVE_STEPS)
    let sim = new Simulation(), camera = new CameraRig(), base = preset(index)
    let i = 0
    try {
      camera.frame(base)
      for (; i < steps; i++) {
        // Keep the same water and objects through gate reversals, freezing,
        // changes of basin size and switches between the pool and solid bed.
        const phase = i % 12
        if (phase % 3 === 0) {
          const patch = {
            ...editMapping(base, { key: 'flow', bit: 1, amount: pick([-1, 1]) }),
            flow: edge('flow'), gravity: edge('gravity'), wind: edge('wind'), travel: edge('travel'),
            worksEnabled: true, worksArea: edge('worksArea'), worksGate: edge('worksGate'),
            worksOutlet: edge('worksOutlet'), worksSpill: edge('worksSpill'),
            fallDirection: phase === 3 ? -2 : 2, freeze: phase === 3 ? 100 : 0,
            hardFloor: phase >= 6, basin: edge('basin'), floorErosion: edge('floorErosion'),
            weather: pick(['Hail', 'Sideways rain', 'Blizzard']), rain: 100,
            outfallCount: edge('outfallCount'), outfallFlow: 2.5, timeScale: phase === 3 ? 0.05 : 2,
            ball: pick(balls), checkerBall: edge('checkerBall'), force: edge('force'),
            debrisOutlet: 'A + B', debrisKind: 'Mixed', pourJets: edge('pourJets'),
          }
          base = retune(base, applyPatch(base, patch), sim.signalTime)
        }
        const live = renderSettings(base, sim)
        useWaterTools(sim, live, phase, random)
        peak = Math.max(peak, sim.bodies.length)
        // Two slow frames guarantee a tick even at 0.05×. Alternate long
        // stalls with frames too short to spend the remaining tick budget.
        const dt = phase % 6 === 0 ? 30
          : phase === 3 || phase === 4 ? 0.1
          : pick([0, 1 / 240, STEP, 1 / 60, 1 / 30, 0.1])
        const elapsed = Math.min(dt, 0.1)
        const { time, signalTime, remainder } = sim
        const count = advanceLive(sim, dt, base, live)
        close(sim.signalTime, signalTime + elapsed)
        close(sim.time, time + count * STEP)
        assert.ok(sim.remainder >= 0 && sim.remainder < STEP)
        const spent = count * STEP + sim.remainder - remainder
        // An automated speed can change within a frame. Otherwise every
        // fraction of the scaled interval must be accounted for exactly.
        if (automated(base, 'timeScale') || base.px24?.on || base.octopus?.targets.length)
          assert.ok(spent >= elapsed * 0.05 - 1e-9 && spent <= elapsed * 2 + 1e-9, 'time scale outside limits')
        else close(spent, elapsed * base.timeScale, 1e-9)
        checkWater(sim)
        const drawn = renderSettings(base, sim)
        if (count) {
          assert.ok(count * solverSteps(drawn, 512) <= MAX_WAVE_STEPS)
          impacts += checkImpacts(schedule, sim, drawn, count)
        }
        ticks += count
        peak = Math.max(peak, sim.bodies.length)
        camera.orbitBy(random() * 800 - 400, random() * 400 - 200)
        camera.zoomBy(pick([-800, 800]))
        camera.advance(elapsed, drawn, new Set())
        camera.update(pick([16 / 9, 9 / 16]), drawn.fov, 0, drawn, undefined, sim)
        assert.ok(camera.vp.elements.every(Number.isFinite) && camera.inverse.elements.every(Number.isFinite))

        if (phase % 6 === 5 || i === steps - 1) {
          sim.paused = true
          const next = reopenPaused(sceneJSON(base, camera, sim, index), index)
          sim = next.sim
          camera = next.camera
          base = next.base
          saves++
        }
      }
    } catch (error) {
      t.diagnostic(`${presets[index].name}, frame ${i + 1}. Replay with SEED=${seed} SEQUENCES=1 STEPS=${steps} node --test-name-pattern='seeded edits' tests/simulation.test.mjs`)
      throw error
    }
  }
  t.diagnostic(`Starting at seed ${start}, ${sequences} × ${steps} frames, ${ticks} ticks, ${impacts} wave impacts, ${peak} bodies at peak, ${saves} restores`)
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

test('all throwable objects obey the gravity slider before immersion', () => {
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
  const momentum = () => sim.bodies.reduce((sum, b) => sum + solidDensity[b.kind] * b.radius ** 3 * b.v.x, 0)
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

test('precipitation disturbs the surface, with softer impulses from snow', () => {
  for (const weather of ['Clear', 'Rain', 'Sideways rain', 'Snow', 'Blizzard', 'Hail', 'Drizzle']) {
    const sim = new Simulation()
    sim.advance(0.1, { ...s, weather, rain: 100 })
    assert.equal(sim.impacts.length > 0, weather !== 'Clear')
    if (weather === 'Snow' || weather === 'Blizzard') assert.ok(sim.impacts.every(hit => hit.strength > 0 && hit.strength < .27))
  }
})

test('Möbius wraps a mirrored end but leaves the sides open', () => {
  const sim = new Simulation()
  sim.float(new Vector3(2, 1, 11.999), s, new Vector3(0, 0, 1))
  sim.tick({ ...s, space: 'Möbius strip', basin: 24, wind: 0 })
  close(sim.bodies[0].p.x, -2)
  assert.ok(sim.bodies[0].p.z < 0)
  sim.float(new Vector3(11.999, 1, 2), s, new Vector3(1, 0, 0))
  sim.tick({ ...s, space: 'Möbius strip', basin: 24 })
  assert.equal(sim.bodies.length, 1)
})

test('both randomization profiles respect slider limits and the display budget', () => {
  let seed = 4
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2 ** 32
  }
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
  await assert.rejects(() => sceneFromPNG(image), /No WaterfallSim/)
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

test('a touch while a scene opens never makes the picture jump', () => {
  const keys = new Set()
  let glides = 0
  for (const [i, { name }] of presets.entries()) {
    const scene = preset(i)
    if (!scene.intro) continue
    glides++
    for (const seconds of [0.5, 1, 2]) {
      const camera = new CameraRig()
      camera.frame(scene)
      const step = () => {
        camera.advance(1 / 60, scene, keys)
        camera.update(16 / 9, scene.fov, 0, scene)
      }
      for (let t = 0; t < 60 * seconds; t++) step()
      camera.orbitBy(1, 0)
      let worst = 0
      for (let t = 0; t < 60; t++) {
        // Follow what is 120 m away in the middle of a 1280 x 720 picture.
        const eye = camera.camera.position
        const far = new Vector3(0, 0, 0.5).applyMatrix4(camera.inverse).sub(eye).setLength(120).add(eye)
        step()
        far.applyMatrix4(camera.vp)
        worst = Math.max(worst, Math.hypot(far.x * 640, far.y * 360))
      }
      assert.ok(worst < 6, `${name}: ${worst.toFixed(1)} px in one frame, ${seconds} s after opening`)
    }
  }
  assert.ok(glides > 100)
})

test('the stick only targets a lit campfire and never switches it on', () => {
  const sim = new Simulation()
  const { hearth } = sim
  const pit = new Vector3(-2.52, 0, 4.32)
  hearth.toss(s, 'Fire')
  assert.equal(hearth.state, 'Ready')
  hearth.release(s, pit)
  assert.equal(hearth.destination, 'Pool')
  for (let i = 0; i < 120; i++) sim.tick(s)
  assert.equal(hearth.state, 'Floating')
  assert.equal(hearth.heat, 0)
  const lit = { ...s, fire: true }
  hearth.release(lit, pit)
  assert.equal(hearth.destination, 'Fire')
  sim.tick(s)
  assert.equal(hearth.state, 'Held')
  assert.equal(s.fire, false)
})

test('the categorized gallery covers every scene and all equation groups evaluate at live settings', () => {
  const names = new Set(),
    groups = new Set()
  for (const [i, item] of presets.entries()) {
    assert.ok(!names.has(item.name))
    names.add(item.name)
    groups.add(category(item.name))
    assert.ok(note(item.name).length > 12, item.name)
    const scene = preset(i)
    assert.deepEqual(validateSettings(scene), scene)
    for (const t of [0, 0.03, 4.7, 901.25]) {
      const live = modulate(scene, t)
      const model = equations(live, t)
      assert.deepEqual(Object.keys(model), topics)
      const rows = Object.values(model).flat()
      assert.ok(rows.length > 60)
      for (const { label, value } of rows) assert.ok(Number.isFinite(value), item.name + ' ' + label)
    }
  }
  assert.equal(groups.has('Other'), false)
  assert.ok(groups.size >= 11 && names.size >= 64)
})
test('LFO shapes, tempo sync, fan-out, summed routes, detaching and clamp', () => {
  const base = {
    ...s,
    depthA: 12.5,
    depthB: 25,
    shapeB: 'Square',
    phaseB: 0,
    rateA: 1,
    syncB: true,
    tempo: 120,
    divisionB: 8,
    routes: { flow: 3, spin: 1, gravity: 2 },
  }
  close(frequency(base, 'B'), 0.25)
  close(oscillator(base, 'A', 0.25), 1)
  const live = modulate(base, 0.25)
  close(live.flow, s.flow + 9)
  close(live.gravity, s.gravity + 24.5 * 0.25)
  assert.equal(live.spin, Math.round(s.spin + 7.5))
  assert.equal(modulate({ ...base, depthB: 100 }, 0.25).flow, 24)
  assert.equal(modulate({ ...base, routes: {} }, 0.25).flow, s.flow)
  assert.equal(base.flow, s.flow)
  for (const shape of ['Sine', 'Triangle', 'Saw', 'Square', 'Hold']) {
    const osc = { ...s, shapeA: shape, rateA: 1 }
    for (let i = 0; i < 100; i++) assert.ok(Math.abs(oscillator(osc, 'A', i * 0.03)) <= 1)
    if (shape === 'Hold') close(oscillator(osc, 'A', 0.1), oscillator(osc, 'A', 0.99))
  }
  for (const key of ['bogus', 'shapeB', 'basin', 'loopD'])
    assert.throws(() => validateSettings({ ...s, routes: { [key]: 2 } }))
  for (const mask of [0, -1, 32, 1.5, '3', NaN])
    assert.throws(() => validateSettings({ ...s, routes: { flow: mask } }))
})
test('four LFOs share targets and nested rate, phase and depth routes stay bounded and repeatable', () => {
  assert.deepEqual(channels, ['A', 'B', 'C', 'D'])
  const all = validateSettings({
    ...s,
    flow: 12,
    shapeA: 'Square',
    shapeB: 'Square',
    shapeC: 'Square',
    shapeD: 'Square',
    phaseD: 0,
    routes: { flow: 15 },
  })
  close(modulate(all, 0).flow, 12 + 24 * 0.36)
  const base = {
    ...all,
    shapeA: 'Sine',
    shapeC: 'Triangle',
    routes: { rateA: 1, depthB: 4, phaseC: 2, flow: 15, divisionD: 8, tempo: 4 },
    syncD: true,
  }
  const permuted = { ...base, routes: Object.fromEntries(Object.entries(base.routes).reverse()) }
  for (let i = 0; i < 300; i++) modulate(base, i / 100)
  const live = modulate(base, 3)
  assert.deepEqual(live, modulate(permuted, 3))
  assert.deepEqual(live, modulate(base, 3))
  assert.deepEqual(live, validateSettings(live))
  assert.notEqual(live.lfoClock.cycles[0], 3 * base.rateA)
  const edited = retune(base, { ...base, rateA: 11 }, 3)
  close(edited.lfoClock.cycles[0], live.lfoClock.cycles[0])
  const rig = new CameraRig(),
    sim = new Simulation()
  sim.signalTime = 3.25
  const back = restoreScene(sceneJSON(edited, rig, sim, 0), rig, sim).settings
  assert.deepEqual(modulate(back, 3.25), modulate(edited, 3.25))
  for (let t = 4; t <= 96; t += 2) modulate(edited, t)
  sim.signalTime = 96.125
  const resumed = restoreScene(sceneJSON(edited, rig, sim, 0), rig, sim).settings
  assert.ok(sim.signalTime - resumed.lfoClock.time < 1 / 120)
  close(modulate(resumed, 96.375).flow, modulate(edited, 96.375).flow)
  const late = modulate(base, 1e6)
  assert.deepEqual(validateSettings(late), late)
  assert.deepEqual(late, modulate(permuted, 1e6))
})
test('LFO envelopes gate depth through ADSR, hold, release, single shot and retrigger', () => {
  const patch = {
    ...s,
    envelopeD: true,
    attackD: 1,
    decayD: 1,
    sustainD: 50,
    holdD: 1,
    releaseD: 1,
    shapeD: 'Square',
    phaseD: 0,
    rateD: 0.01,
    routes: { flow: 8 },
  }
  const loop = retune(s, patch, 12)
  for (const [elapsed, level] of [
    [0, 0],
    [0.5, 0.5],
    [1, 1],
    [1.5, 0.75],
    [2.5, 0.5],
    [3.5, 0.25],
    [4, 0],
    [5, 1],
  ]) {
    close(lfoEnvelope(loop, 'D', 12 + elapsed), level)
    close(Math.abs(modulate(loop, 12 + elapsed).flow - s.flow), level * 2.4)
  }
  const once = retune(loop, { ...loop, loopD: false }, 20)
  close(lfoEnvelope(once, 'D', 21), 1)
  close(lfoEnvelope(once, 'D', 25), 0)
  close(lfoEnvelope(once, 'A', 25), 1)
  assert.throws(() => validateSettings({ ...once, lfoClock: { ...once.lfoClock, cycles: [1, 2] } }))
})
test('saved UI palette, LFO mappings and effect controls survive round-trip and old v1 scenes get defaults', () => {
  const profile = {
    ...s,
    theme: 'Aero glass',
    glassOpacity: 41,
    routes: { pi: 3, flow: 1 },
    stock: 'Kodak Gold 200',
    iso: 400,
    filter: 'BBS ANSI',
    glitch: 0.1,
  }
  const rig = new CameraRig(),
    sim = new Simulation()
  const text = sceneJSON(profile, rig, sim, 0)
  assert.deepEqual(restoreScene(text, rig, sim).settings, profile)
  const old = JSON.parse(text)
  for (const k of Object.keys(motionDefaults)) delete old.settings[k]
  // Old files fit rooms and pools to their banks. A new edit saves its choice.
  delete old.settings.resortReplace
  assert.deepEqual(restoreScene(JSON.stringify(old), rig, sim).settings, { ...s, hallCut: 1, resortReplace: 0 })
})
test('changing π alters the analytic swell without changing camera projection or real gravity', () => {
  assert.notEqual(swellAt(1, 3, s), swellAt(1, 3, { ...s, pi: 4 }))
  close(swellAt(1, 3, { ...s, pi: 0 }), 0)
  close(waveSpeed(s), waveSpeed({ ...s, pi: 0 }))
})
test('shared gravity, viscosity, tension and thaw drive bubble rate and ballistic ejection', () => {
  const hot = { ...s, temperature: 127, bubble: 0.31 }
  const base = boiling(hot)
  assert.equal(boiling(s).heat, 0)
  assert.equal(boiling({ ...hot, freeze: 100 }).frequency, 0)
  close(boiling({ ...hot, gravity: s.gravity / 4 }).rise, base.rise * 0.5)
  assert.ok(boiling({ ...hot, tension: 400 }).radius > base.radius)
  assert.ok(boiling({ ...hot, viscosity: 10000 }).frequency < base.frequency)
  const sim = new Simulation()
  for (let i = 0; i < 90; i++) sim.tick(hot)
  assert.ok(sim.bodies.length > 0 && sim.impacts.length > 0)
  assert.ok(sim.bodies.every((b) => b.kind === 'drop'))
  assert.ok(sim.impacts.length <= MAX_IMPACTS)
  const data = new Float32Array(192)
  vents(data, hot, 0.93, { at: () => 1 })
  assert.ok(data.every((n, i) => i % 4 !== 2 || n === 0))
})
test('storm envelope uses simulation time with independent brightness and duration', () => {
  const storm = { ...s, lightning: 70, boltRate: 4, flashDuration: 0.6 }
  close(flash(storm, 4).power, 0.7)
  close(flash(storm, 4.6).power, 0.7 * Math.exp(-3))
  assert.equal(flash(s, 0).power, 0)
  assert.notEqual(flash(storm, 0).x, flash(storm, 4).x)
})
test('plant bases are embedded in the raster of the actual scanned rock ledges', () => {
  const { vertices, solidCount, roots } = landscape(s)
  const terrain = new Terrain(vertices, solidCount, s.basin, s.depth)
  const batch = populate(s, terrain)
  assert.ok(batch.values.length <= 512 * 16)
  const planted = groundPlants(vertices, roots, terrain, s)
  assert.ok(planted.length < vertices.length && planted.length > solidCount * 8)
  const active = roots.filter((root) => terrain.at(root.x, root.z) > 0.04)
  assert.equal(active.length, roots.length)
  for (const root of roots) {
    assert.ok(root.end <= planted.length && root.start < root.end)
    close(root.y, terrain.at(root.x, root.z) - 0.074)
    const kind = Math.floor(vertices[root.start + 6])
    assert.ok(root.y <= (kind === 10 ? 2.1 : 3.3))
  }
  assert.ok(active.length > 52)
  const hemp = active.filter((r) => Math.floor(vertices[r.start + 6]) === 10)
  assert.ok(hemp.length >= 4)
  for (const root of hemp) close(vertices[root.start + 4], terrain.at(root.x, root.z) - 0.074)
})
test('every macaw level is a clean indexed mesh with two wings, and a coarse bird keeps its size', () => {
  const meshes = [0, 1, 2].map((level) => macaw(level))
  const sizes = meshes.map(({ vertices, indices }) => {
    assert.ok(vertices.every(Number.isFinite))
    assert.equal(new Set(indices).size, vertices.length / 8)
    assert.ok(indices.every((i) => i < vertices.length / 8))
    const at = (i) => new Vector3().fromArray(vertices, 8 * i)
    for (let i = 0; i < indices.length; i += 3) {
      const a = at(indices[i])
      assert.ok(at(indices[i + 1]).sub(a).cross(at(indices[i + 2]).sub(a)).length() > 1e-11)
    }
    const sides = new Set(), body = []
    for (let i = 0; i < vertices.length; i += 8) {
      close(new Vector3().fromArray(vertices, i + 3).length(), 1)
      sides.add(Math.sign(vertices[i + 7]))
      if (!vertices[i + 7]) body.push(vertices[i])
    }
    assert.equal(sides.size, 3)
    return Math.max(...body) - Math.min(...body)
  })
  for (const size of sizes) assert.ok(Math.abs(size - sizes[2]) < 0.01)
  const counts = meshes.map(({ indices }) => indices.length / 3)
  assert.ok(counts[0] < counts[1] && counts[1] < counts[2], counts.join())
})
test('a step reads the settings once however many drops fly, and a ring added during it reaches the next drop', () => {
  const reads = (drops) => {
    const sim = new Simulation()
    sim.rings.set([0, 3, 0, 1])
    for (let i = 0; i < drops; i++)
      sim.bodies.push({
        kind: 'drop', p: new Vector3((i % 9) / 3 - 1, 0.04, 3), v: new Vector3(0, 1, 0),
        radius: 0.01, angle: 0, age: 0, skips: 0,
      })
    let count = 0
    sim.tick(new Proxy(s, { get(target, key) {
      count++
      return target[key]
    } }))
    assert.equal(sim.bodies.length, drops)
    return count
  }
  assert.equal(reads(1000), reads(10))
  const rings = new Float32Array(32)
  const height = poolSurface(s, 2, rings, 0.1)
  const calm = height(0.3, 3)
  rings.set([0, 3, 1.9, 1.2])
  assert.notEqual(height(0.3, 3), calm)
  assert.equal(height(0.3, 3), poolDisplacement(s, 2, 0.3, 3, rings, 0.1))
})
test('skip produces a narrow wake and fine spray, with serializable sub-millimetre drops', () => {
  const sim = new Simulation(),
    profile = { ...s, splashSize: 0.1 }
  sim.skip(new Vector3(0, 0, 7), new Vector3(0, 0, -1), profile)
  for (let i = 0; i < 70 && sim.skips === 0; i++) sim.tick(profile)
  assert.ok(sim.skips > 0)
  const spray = sim.bodies.filter((b) => b.kind === 'drop')
  assert.ok(spray.length > 30 && spray.every((b) => b.radius < 0.0012))
  assert.ok(sim.impacts.length >= 5)
  assert.ok(sim.rings[3] > 0)
  const camera = new CameraRig()
  restoreScene(sceneJSON(profile, camera, sim, 0), camera, sim)
  assert.equal(sim.bodies.length, spray.length + 1)
})

test('each transition waits for the selected dwell time, crosses once, and ends exactly on the next preset', () => {
  for (const mode of Object.keys(transitions)) {
    for (const [out, fadeIn] of [
      [0, 0],
      [0.5, 1],
      [0, 1],
      [1, 0],
      [2.5, 3.5],
    ]) {
      const track = new SlideTrack()
      const options = { mode, hold: 2, out, in: fadeIn }
      let index = presets.length - 1,
        settings = preset(index, { ...s, size: '4K', quality: 'Ultra', hdr: true })
      assert.equal(track.advance(1.99, index, settings, options), undefined)
      let swaps = 0
      let frame
      for (let i = 0; i < 130; i++) {
        frame = track.advance(0.05, index, settings, options)
        assert.ok(frame.visibility >= 0 && frame.visibility <= 1)
        if (frame.swap) swaps++
        settings = frame.settings
        index = frame.index
        if (frame.complete) break
      }
      assert.equal(swaps, 1, mode)
      assert.ok(frame.complete)
      assert.equal(index, 0)
      assert.equal(track.active, false)
      assert.deepEqual(settings, preset(0, { ...s, size: '4K', quality: 'Ultra', hdr: true }))
    }
  }
})

test('cascade morph staggers the water, light and lens without rebuilding terrain each frame', () => {
  const from = { ...s, flow: 0, viscosity: 1, fov: 41, depth: 4, exposure: 0 }
  const to = { ...s, flow: 20, viscosity: 100, fov: 82, depth: 6, exposure: 1 }
  const early = morph(from, to, 0.15, true)
  assert.ok(early.flow > 0)
  assert.equal(early.exposure, 0)
  assert.equal(early.fov, 41)
  const mid = morph(from, to, 0.5, false)
  close(mid.flow, 10)
  // Continuous camera travel keeps half degrees between integer UI stops.
  close(mid.fov, (from.fov + to.fov) / 2)
  let previous = from.fov
  for (let frame = 1; frame <= 240; frame++) {
    const { fov } = morph(from, to, frame / 240, false)
    assert.ok(fov > previous && fov - previous < .26)
    previous = fov
  }
  close(previous, to.fov)
  close(mid.viscosity, 10)
  assert.equal(mid.depth, 4)
  assert.equal(morph(from, to, 0.499, true).depth, 4)
  for (let i = 0; i < presets.length; i++) {
    const a = preset(i),
      b = preset((i + 1) % presets.length)
    for (const t of [0.01, 0.25, 0.499, 0.5, 0.67, 0.87, 0.995]) {
      validateSettings(morph(a, b, t, true))
      validateSettings(morph(a, b, t, false))
    }
  }
  const track = new SlideTrack()
  assert.equal(track.advance(defaultSlides.hold, 0, s, defaultSlides).complete, false)
  track.reset()
  assert.equal(track.advance(0.5, 0, s, defaultSlides), undefined)
})

test('game looks, text styles and their slider values survive scene export and legacy snapshots', () => {
  // Old saves still use the original eight designs, even after curation.
  const games = {
    PlayStation: ['Bonus Lagoon', 'Kiln Run', 'Memory Card Sea', 'The Drowned Arcade'],
    'Elden Ring': ['Tithe of Gold', 'The Pale Choir', 'The Mercurial Well', 'Harvest of Cinders'],
  }
  for (const [look, originals] of Object.entries(games)) {
    const names = new Set(originals)
    assert.equal(names.size, 4)
    for (const [i, scene] of presets.entries()) if (preset(i).look === look) names.add(scene.name)
    for (const name of names) {
      const camera = new CameraRig(), sim = new Simulation(), index = presetIndex(name)
      const settings = { ...regressionScene({ preset, presetIndex, formerScene }, name), lettering: look }
      assert.equal(settings.look, look, name)
      const json = sceneJSON(settings, camera, sim, index)
      assert.deepEqual(restoreScene(json, camera, sim).settings, settings)
    }
  }
  const camera = new CameraRig(),
    sim = new Simulation()
  const legacy = JSON.parse(sceneJSON(s, camera, sim, 0))
  for (const key of ['lettering', 'rasterLines', 'vertexSnap', 'dither', 'gilding', 'veil'])
    delete legacy.settings[key]
  assert.deepEqual(restoreScene(JSON.stringify(legacy), camera, sim).settings, s)
})

test('both live morphs keep the full image visible until the arriving stage takes over', () => {
  for (const mode of ['Soft morph', 'Cascade morph']) {
    const track = new SlideTrack()
    const from = preset(0),
      target = { ...preset(1), flow: 3.7 }
    const options = { hold: 0, mode, out: 1, in: 1 }
    for (let i = 1; i <= 8; i++) {
      const frame = track.advance(0.25, 0, from, options, 1, target)
      close(frame.progress, i / 8)
      assert.equal(frame.target, target)
      assert.equal(frame.visibility, 1)
      assert.equal(frame.swap, i === 8)
      assert.equal(frame.index, i === 8 ? 1 : 0)
      if (i === 8) assert.deepEqual(frame.settings, target)
    }
    assert.ok(!track.active)
  }
})

test('each shipped tour resolves every scene and respects its loop setting', () => {
  assert.equal(tours.length, 29 + reels.filter(reel => !reel.tourRedirect).length)
  assert.ok(tours.every((tour) => tour.name !== 'Showcase'))
  for (const tour of tours) {
    const player = new TourPlayer(parseTour(JSON.stringify(tour)))
    for (const cue of tour.cues) {
      assert.equal(presets[sceneIndex(cue.scene)].name, cue.scene, tour.name)
      assert.deepEqual(player.current, cue)
      const authored = cue.settings ?? preset(sceneIndex(cue.scene))
      // Playing a routed default bank fixes its destinations at the start of the cue.
      const automatic = !authored.macroMap.length && macroKeys.some((key) => authored.routes[key])
      const expected = automatic ? { ...authored, macroMap: macros(authored) } : authored
      assert.deepEqual(cueSettings(player.current, s), expected, cue.scene)
      assert.deepEqual(player.current, cue, 'playback must leave the saved cue intact')
      player.advance()
    }
    assert.deepEqual(player.current, tour.loop ? tour.cues[0] : tour.cues.at(-1))
  }
})

test('Electronica pulses on the beat without widening the plunge or pumping the flow', () => {
  const { cues } = tours.find((t) => t.name === '300% Electronica')
  assert.equal(new Set(cues.map((c) => cueSettings(c, s).audioSynthPattern)).size, cues.length)
  for (const c of cues) {
    const scene = cueSettings(c, s)
    const beat = 60 / scene.tempo
    assert.equal(scene.audioTempo, scene.tempo, c.scene)
    assert.ok(scene.audioSynth && scene.audioEuclid, c.scene)
    close(c.hold + c.out + c.in, 16 * beat)
    assert.ok(c.mode.endsWith('morph'))
    const [, width] = designerUniforms(scene)
    assert.ok(width <= 1.05, c.scene)
    let gap = designerUniforms(scene)[5]
    let pulse = 0
    for (let frame = 0; frame <= 96; frame++) {
      const live = modulate(scene, (frame * beat) / 24)
      const profile = designerUniforms(live)
      close(live.flow, scene.flow)
      close(live.lip, scene.lip)
      close(profile[1], width)
      assert.ok(Math.abs(profile[5] - gap) <= 0.011, c.scene)
      gap = profile[5]
      pulse = Math.max(pulse, Math.abs(live.lfoClock.signals[0]))
    }
    assert.ok(pulse > 0, c.scene)
  }
})

test('tour playback resolves automatic macro targets without writing them into the cue', () => {
  const settings = { ...preset(0), macroMap: [], routes: { macro1: 1 } }
  const cue = { ...tours[0].cues[0], settings }
  const original = JSON.stringify(cue)
  const replay = cueSettings(cue, s)
  assert.ok(replay.macroMap[0].targets.length)
  assert.deepEqual(replay.macroMap, macros(settings))
  assert.equal(JSON.stringify(cue), original)
  const silent = { ...settings, routes: { flow: 1 } }
  assert.deepEqual(cueSettings({ ...cue, settings: silent }, s).macroMap, [])
})

test('tour playback starts fresh LFOs and envelopes while keeping the saved controls and routes', () => {
  const saved = retune(
    s,
    { ...s, envelopeC: true, loopC: false, rateD: 2, routes: { flow: 4, phaseD: 8 } },
    91,
  )
  const replay = cueSettings({ ...tours[0].cues[0], settings: saved }, s)
  assert.equal(saved.lfoClock.time, 91)
  assert.deepEqual(replay, { ...saved, lfoClock: s.lfoClock })
  close(lfoEnvelope(replay, 'C', replay.attackC), 1)
})

test('custom non-looping tours retain settings and respect device preferences', () => {
  const custom = { ...preset(7), timeScale: 0.24, routes: { timeScale: 2 }, quality: 'Ultra', hdr: true }
  const first = { ...tours[0].cues[0], settings: custom }
  const json = (patch) =>
    JSON.stringify({ name: 'Local', loop: false, cues: [{ ...first, ...patch }, tours[0].cues[1]] })
  const player = new TourPlayer(parseTour(json({})))
  assert.ok(player.next)
  assert.deepEqual(cueSettings(player.current, s), { ...custom, hdr: s.hdr, quality: s.quality })
  player.advance()
  assert.equal(player.next, undefined)
  for (const patch of [
    { scene: 'Missing' },
    { hold: -1 },
    { mode: 'Cut', hold: 0 },
    { swirl: -101 },
    { feather: 101 },
    { in: 11 },
    { out: null },
    { mode: 'constructor' },
    { settings: { ...s, gravity: -1 } },
  ])
    assert.throws(() => parseTour(json(patch)))
})

test('time scale LFO follows its own clock and preserves legacy playback speed', () => {
  const sim = new Simulation(),
    rig = new CameraRig()
  assert.ok(assignable('timeScale'))
  const slow = {
    ...s,
    timeScale: 0.5,
    shapeA: 'Sine',
    syncA: false,
    rateA: 1,
    phaseA: 0,
    depthA: 20,
    routes: { timeScale: 1 },
  }
  assert.equal(sim.advance(0.1, slow), 6)
  close(sim.time, 0.05)
  close(sim.signalTime, 0.1)
  assert.ok(modulate(slow, sim.signalTime).timeScale > 0.5)
  sim.paused = true
  sim.advance(0.1, slow)
  close(sim.signalTime, 0.1)
  const old = JSON.parse(sceneJSON(slow, rig, sim, 0))
  delete old.settings.timeScale
  delete old.physics.signalTime
  const loaded = restoreScene(JSON.stringify(old), rig, sim)
  close(loaded.settings.timeScale, 0.5)
  close(sim.signalTime, sim.time)
})

test('droplet distribution has independent bounds and a quantile exponent', () => {
  const g = { ...s, dropMin: 2, dropMax: 42, dropBias: 2 }
  close(dropletRadius(g, 0), 0.002)
  close(dropletRadius(g, 0.5), 0.012)
  close(dropletRadius(g, 1), 0.042)
  close(dropletRadius({ ...g, dropBias: 1 }, 0.5), 0.022)
})

test('a disabled river leaves the falls alone and an enabled channel scales discharge', () => {
  const river = { ...s, flow: 10, riverWidth: 4.2, riverDepth: 0.75, riverSpeed: 2 }
  close(riverFlow({ ...river, riverEnabled: false }), 10)
  close(riverFlow({ ...river, riverEnabled: true }), 20)
  close(riverFlow({ ...river, riverEnabled: true, flow: 20 }), 24)
})

test('the ice shell grows or thaws with degree-hours and stays fixed on pause', () => {
  const cold = { ...s, airTemp: -20, iceGrowth: 1, iceHours: 0, freeze: 30 }
  const sim = new Simulation()
  close(iceThickness(cold, 0), 0.06)
  assert.ok(airState(cold, 1).freeze > 30)
  close(airState(cold, 1000).freeze, 100)
  close(airState({ ...cold, airTemp: 10 }, 1000).freeze, 0)
  sim.paused = true
  sim.advance(0.1, cold)
  close(airState(cold, sim.time).freeze, 30)
})

test('fire convection scales with gravity and spark drag lowers the apex', () => {
  const values = fireDynamics(s)
  close(fireDynamics({ ...s, gravity: s.gravity / 4 }).launch, values.launch / 2)
  close(fireDynamics({ ...s, gravity: s.gravity / 4 }).speed, values.speed / 2)
  assert.ok(values.peak > 0 && values.peak < values.launch ** 2 / (2 * s.gravity))
  assert.ok(fireDynamics({ ...s, sparkDrag: 4 }).peak < values.peak)
})

test('spotlight axes, phase illumination, focal length and focus pull', () => {
  const lights = lampUniforms({ ...s, keyTilt: 0, keyAzimuth: 90, keyPower: 22 })
  assert.equal(lights.length, 36)
  close(lights[3], 22)
  close(lights[4], 1)
  close(lights[6], 0)
  close(orbitalIrradiance(30, 0, 4), 1)
  close(orbitalIrradiance(30, 180, 4), 0)
  close(focalLength({ ...s, sensor: 36, fov: 90 }), 18)
  close(focusDistance({ ...s, focus: 3, focusPull: 2, pullRate: 1 }, 0.25), 5)
})

test('adaptive resolution reacts to sustained frame times within a bounded range', () => {
  const governor = new ResolutionGovernor()
  assert.equal(governor.sample(12), 1)
  assert.equal(governor.sample(12), 1)
  close(governor.sample(12), 0.9)
  for (let i = 0; i < 30; i++) governor.sample(14)
  close(governor.scale, 0.6)
  for (let i = 0; i < 40; i++) governor.sample(64)
  close(governor.scale, 1)
})

test('Nightfall controls and every scene setting have a tooltip and round-trip', () => {
  const blackMass = preset(sceneIndex('Black Mass'))
  assert.equal(blackMass.liquid, 'Blood')
  assert.ok(blackMass.altar && blackMass.bats > 0 && blackMass.sigil > 0)
  assert.deepEqual(validateSettings(blackMass), blackMass)
  for (const field of Object.keys(s)) if (field !== 'routes') assert.ok(advice[field]?.length > 7, field)
  const reelNames = reels.flatMap((reel) => reel.scenes.map((scene) => scene.name))
  assert.equal(presets.length, 150 + reelNames.length)
  assert.deepEqual(presets.slice(150).map((scene) => scene.name), reelNames)
  assert.equal(new Set(presets.map((p) => p.name)).size, presets.length)
})

test('coherent variations do not start inactive thermal, wildlife or stage effects', () => {
  let first = true
  const { settings } = randomScene(
    s,
    { wild: false, strength: 1, tilt: 0, shape: 1, includeDisplay: false },
    () => {
      if (first) {
        first = false
        return 0
      }
      return 0.99
    },
  )
  for (const key of [
    'iceHours',
    'iceGrowth',
    'bats',
    'palms',
    'fungi',
    'keyPower',
    'fillPower',
    'rimPower',
    'lightning',
    'glitch',
  ])
    if (!preset(0)[key]) assert.equal(settings[key], 0, key)
})

test('the altar has a solid top and respects the shoreline collision field', () => {
  const ritual = preset(sceneIndex('Black Mass'))
  const { vertices, solidCount } = landscape(ritual)
  const terrain = new Terrain(vertices, solidCount, ritual.basin, ritual.depth)
  close(terrain.at(-0.52, 3.14), 1.56)
})

test('a reused preview buffer matches freshly generated terrain after switching worlds', () => {
  const first = landscape(preset(0), true, new Float32Array(1024))
  const scratch = new Float32Array(first.vertices.buffer)
  const scene = preset(sceneIndex('Altar of Ice'))
  const reused = landscape(scene, true, scratch)
  const fresh = landscape(scene, true)
  assert.equal(reused.solidCount, fresh.solidCount)
  assert.deepEqual(reused.vertices, fresh.vertices)
})

test('the continuous fractal tour crosses all six boundaries without blackout', () => {
  const tour = tours.find((t) => t.name === 'Fractal Fever')
  const player = new TourPlayer(parseTour(JSON.stringify(tour)))
  const track = new SlideTrack()
  for (const cue of tour.cues) {
    assert.ok(cue.settings.julia > 0)
    assert.equal(cue.hold, 0)
    assert.ok(cue.mode.endsWith('morph'))
    const next = player.next
    const step = () =>
      track.advance(0.125, sceneIndex(cue.scene), cue.settings, cue, sceneIndex(next.scene), next.settings)
    let frame = step()
    assert.equal(frame.shape.swirl, cue.swirl)
    for (let i = 0; !frame.complete && i < 90; i++) {
      assert.equal(frame.visibility, 1)
      validateSettings(frame.settings)
      frame = step()
    }
    assert.equal(frame.swap, true)
    assert.equal(frame.index, sceneIndex(next.scene))
    player.advance()
  }
  assert.equal(player.current.scene, tour.cues[0].scene)
})
test('river recipes use a shared discharge and can detach surface and transport', () => {
  for (const shape of Object.values(riverProfiles)) {
    const attached = validateSettings({ ...s, ...shape, riverEnabled: true, riverLinked: true })
    close(riverVelocity(attached) * shape.riverWidth * shape.riverDepth, riverFlow(attached))
    const free = {
      ...attached,
      riverLinked: false,
      riverVelocity: 0.78,
      riverChop: 0.4,
      riverTurbulence: 0.2,
      riverFoam: 16,
    }
    close(riverFlow(free), shape.flow)
    assert.deepEqual(riverSurface(free), [0.2, 0.4, 0.16])
    close(riverVelocity({ ...free, freeze: 50 }), 0.39)
    close(riverVelocity({ ...free, riverEnabled: false }), 0)
    const sim = new Simulation()
    sim.tick(free)
    close(sim.riverTravel, 0.78 * STEP)
  }
})

test('prop registry batches by species and reuses the same mesh for reflections', () => {
  assert.equal(new Set(sceneProps.map((item) => item.id)).size, sceneProps.length)
  const indexed = []
  const draws = [],
    bound = []
  let uploads = 0,
    released = 0
  const pass = {
    setPipeline: (id) => bound.push(id),
    setVertexBuffer: () => {},
    setIndexBuffer: (buffer) => { if (bound.at(-1) === 'grove') indexed.push(buffer) },
    draw: (n, count) => draws.push([n, count]),
    drawIndexed: (n, count) => draws.push([n, count]),
  }
  const registry = new PropPass(
    (item) => item.id,
    (vertices) => {
      uploads++
      return { size: vertices.byteLength, destroy: () => released++ }
    },
  )
  const scene = { ...s, birds: 2, bats: 3, fungi: 2, tendrils: 1, palms: 1, spores: 5 }
  registry.draw(pass, scene, 0)
  assert.equal(uploads, 3) // bird vertices and indices, plus the grove's index buffer
  registry.draw(pass, scene, 0, true)
  assert.equal(uploads, 3)
  registry.draw(pass, scene, 1)
  assert.equal(uploads, 5)
  assert.equal(indexed.length, 3)
  assert.equal(indexed[1], indexed[0], 'the reflected grove uses the same index buffer')
  assert.equal(indexed[2], indexed[0], 'bird detail does not change the mushroom grid')
  assert.deepEqual(bound.slice(0, 5), ['macaw', 'bat', 'palms', 'grove', 'spore'])
  assert.deepEqual(
    draws.slice(0, 5).map((d) => d[1]),
    [2, 3, 1, 3, 30],
  )
  assert.ok(draws.every(([vertices]) => vertices % 3 === 0))
  registry.destroy()
  assert.equal(released, uploads)
})
test('texture changes keep all roots, terrain samples and instance batches in the same world', () => {
  const base = preset(sceneIndex('Palm Spring'))
  const key = fieldKey(base)
  const frame = landscape(base, true)
  for (const look of textureIds) {
    const candidate = { ...base, look, blockSize: 1.12 }
    assert.equal(fieldKey(candidate), key)
    const copy = landscape(candidate, true)
    assert.equal(copy.solidCount, frame.solidCount, look)
    assert.equal(copy.vertices.length, frame.vertices.length)
    assert.ok(
      copy.vertices.every((value, i) => value === frame.vertices[i]),
      look,
    )
    assert.deepEqual(copy.roots, frame.roots)
  }
})
test('every palette is complete and scene transitions take the short hue path', () => {
  for (const theme of themes) {
    const settings = { ...s, ...palette(theme) }
    assert.equal(settings.theme, theme)
    validateSettings(settings)
  }
  const mid = morph({ ...s, skipHue: 355 }, { ...s, skipHue: 5 }, 0.5, false)
  close(mid.skipHue, 0)
})
test('all pour recipes follow gravity and pulse timing across pause and release', () => {
  assert.equal(Object.keys(pourRecipes).length, nozzles.length)
  for (const recipe of Object.values(pourRecipes)) {
    const profile = validateSettings({ ...s, ...recipe, pourLocked: true })
    const sim = new Simulation()
    sim.advance(0.1, profile)
    assert.ok(sim.bodies.length > 0)
    const { v } = sim.bodies[0]
    const entry = v.y
    sim.tick({ ...profile, pourLocked: false })
    close(v.y, entry - profile.gravity * STEP)
    sim.paused = true
    const count = sim.bodies.length
    sim.advance(0.2, profile)
    assert.equal(sim.bodies.length, count)
  }
  close(pourRate({ ...s, pourPulse: 1, pourRate: 2 }, 0.25), 0)
})
test('the smallest skip droplets survive JSON round trip', () => {
  const sim = new Simulation(),
    camera = new CameraRig()
  const profile = { ...s, dropMin: 0.1, dropMax: 10, dropBias: 4, splashSize: 0.1 }
  sim.skip(new Vector3(0, 0, 6), new Vector3(0, 0, -1), profile, 10)
  for (let i = 0; i < 120 && !sim.skips; i++) sim.tick(profile)
  assert.ok(sim.bodies.some((body) => body.kind === 'drop' && body.radius < 1e-5))
  const json = sceneJSON(profile, camera, sim, 0)
  restoreScene(json, camera, sim)
})

test('all profiles and texture recipes preserve the GPU layout and validate', () => {
  for (const shape of waterfallShapes) {
    const profile = validateSettings({ ...s, waterfallShape: shape })
    const values = designerUniforms(profile)
    assert.equal(values.length, 16)
    assert.ok(values.every(Number.isFinite))
    assert.equal(designerUniforms({ ...profile, fallStrength: 0 })[0], 0)
  }
  for (const [look, recipes] of Object.entries(prints)) {
    for (const patch of Object.values(recipes)) {
      const values = textureUniforms(validateSettings({ ...s, look, ...printRecipe(look, patch) }))
      assert.equal(values.length, 52)
      assert.ok(values.every(Number.isFinite))
    }
  }
})
test('URL fragments keep exact settings and camera while omitting bodies and unrelated query data', async () => {
  for (const i of [0, 97, 136, 145, 150]) {
    const camera = new CameraRig(),
      sim = new Simulation()
    const settings = {
      ...preset(i),
      fallWave: 1.0123,
      theme: 'Amber',
      inkDots: 0.83,
      routes: { fallWave: 3, inkDots: 1 },
    }
    camera.frame(settings)
    camera.yaw = -0.55
    sim.paused = true
    sim.skip(new Vector3(0, 0, 7), new Vector3(0, 0, -1), settings, 9)
    const url = new URL(
      await shareURL(sceneJSON(settings, camera, sim, i), 'https://example.com/demo/?foo=4#old'),
    )
    assert.match(url.hash, /^#scene=1\.[A-Za-z0-9_-]+$/)
    assert.ok(url.href.length < 1050)
    assert.equal(url.search, '')
    const result = restoreScene(await readShare(url.hash), camera, sim)
    assert.deepEqual(result.settings, settings)
    assert.equal(result.index, i)
    assert.equal(sim.bodies.length, 0)
    assert.equal(sim.paused, true)
    close(camera.yaw, -0.55)
  }
  for (const hash of ['#scene=1.', '!', '#scene=1.zzzzzz', '#scene=1.' + 'A'.repeat(40000)])
    await assert.rejects(readShare(hash))
})

test('local spray reverses independently and shutter decay agrees across frame rates', () => {
  const a = new OpticalClock(),
    b = new OpticalClock()
  for (const recipe of Object.values(opticsRecipes)) validateSettings({ ...s, ...recipe })
  const slow = { ...s, bubbleRadius: 10, bubbleSpeed: -0.5, shutter: 0.4 }
  a.tick(20, slow)
  b.tick(20, slow)
  close(a.tick(20.4, slow)[5], 0.5)
  close(a.tick(20.4, slow)[11], 19.8)
  let survival = 1
  for (let i = 1; i <= 24; i++) survival *= b.tick(20 + i / 60, slow)[5]
  close(survival, 0.5)
  close(b.tick(20.4, slow)[11], 19.8)
  b.reset()
  const restart = b.tick(55, slow)
  assert.equal(restart[5], 0)
  assert.equal(restart[11], 55)
})
test('probe reads BGRA, RGBA and extended half-float samples', () => {
  const bytes = new ArrayBuffer(24)
  new Uint8Array(bytes, 16).set([12, 85, 177, 255])
  assert.equal(readColor(bytes, 'bgra8unorm'), '#b1550c')
  assert.equal(readColor(bytes, 'rgba8unorm'), '#0c55b1')
  new Uint16Array(bytes, 16).set([0x4000, 0x3800, 0, 0x3c00])
  assert.equal(readColor(bytes, 'rgba16float'), '#ff8000')
})
test('all surfaces have bounded ledge friction and restitution', () => {
  for (const [bed, pair] of Object.entries(surfaceResponse)) {
    validateSettings({ ...s, bed })
    assert.ok(pair.every((n) => n >= 0 && n <= 1))
  }
})

test('all color channels survive import and hue takes the short path across red', () => {
  const scene = { ...s }
  for (const target of colorTargets) {
    for (const hex of ['#1122ff', '#bc7b45', '#ff0000', '#345678', '#000000', '#ffffff']) {
      Object.assign(scene, colorPatch(target, hex))
      assert.equal(colorHex(scene, target), hex)
    }
    assert.deepEqual(colorPatch(target, 'red!'), {})
    scene[`tint${target}Amount`] = 72
  }
  assert.deepEqual(validateSettings(scene), scene)
  assert.equal(colorUniforms(scene).length, 32)
  assert.equal(colorUniforms(scene)[3], 0.72)
  assert.equal(colorPalette('#7633ea', 'Triadic')[2], '#7633ea')
  close(morph({ ...s, tintPlantsHue: 359 }, { ...s, tintPlantsHue: 1 }, 0.5, false).tintPlantsHue, 0)
})
test('sidechain is silent at the gate, attack and release follow time, routes add with signed amounts', () => {
  assert.equal(follow(s, 0, 0, 0.1), 0)
  const high = follow(s, 1, 0, 0.03)
  assert.ok(high > 0 && high < 1)
  close(follow(s, 1, high, 0.03), follow(s, 1, 0, 0.06))
  assert.ok(follow(s, 0, high, 0.15) < high)
  const base = {
    ...s,
    audioGrains: 50,
    shapeA: 'Sine',
    phaseA: 90,
    depthA: 10,
    routes: { audioGrains: 17 },
    routeAmounts: { audioGrains: { 1: 0.5, 16: -0.5 } },
  }
  assert.deepEqual(validateSettings(base), base)
  close(modulate(base, 0, 0.1).audioGrains, 50)
  close(modulate(base, 0, 0).audioGrains, 55)
  for (const bits of [{ 1: 2 }, { 1: NaN }, { 32: 0 }, { 16: 'a' }])
    assert.throws(() => validateSettings({ ...base, routeAmounts: { audioGrains: bits } }))
  const osc = { ...s, shapeA: 'Smooth random', rateA: 1, phaseA: 0 }
  assert.ok(Math.abs(oscillator(osc, 'A', 0.9999) - oscillator(osc, 'A', 1.0001)) < 0.00001)
  assert.notEqual(oscillator(osc, 'A', 0.25), oscillator(osc, 'A', 0.42))
})
test('reef, mushroom, halo and ripple controls have complete shader blocks and presets', () => {
  for (const scene of [...habitats, ...constellations]) {
    const settings = validateSettings(preset(sceneIndex(scene.name)))
    assert.equal(skyUniforms(settings).length, 20)
    assert.equal(lifeUniforms(settings).length, 20)
    assert.equal(rippleUniforms(settings).length, 12)
  }
  assert.deepEqual(
    mushrooms.map((mushroom) => lifeUniforms({ ...s, mushroom })[0]),
    [0, 1, 2, 3, 4, 5, 6, 7, 8],
  )
  assert.throws(() => validateSettings({ ...s, mushroom: 'Unlisted' }))
})
test('the probe decodes leaf, palm, mushroom, marine and throwable tags', () => {
  for (const [id, name] of [
    [20, 'Hemp'],
    [28, 'Shrub'],
    [35, 'Palm frond'],
    [36, 'Mushroom'],
    [41, 'Macaw'],
    [45, 'Manta ray'],
    [51, 'Skipping stone'],
    [57, 'Door'],
  ]) {
    assert.equal(identify(id, s)?.label, name)
  }
  assert.equal(identify(20, s).target, 'Plants')
  assert.equal(identify(20, s).audio, undefined)
  assert.equal(identify(41, s).audio, 'Birds')
  assert.equal(identify(43, s).audio, 'Fire')
  assert.equal(identify(103, s).audio, 'Falls')
  assert.equal(identify(42, s).audio, undefined)
  assert.equal(identify(1, s), undefined)
})
test('all shaped splashes stay finite, reach all azimuths and keep shared gravity', () => {
  for (const recipe of Object.values(splashRecipes)) {
    const scene = validateSettings({ ...s, ...recipe })
    const sim = new Simulation()
    sim.splash(new Vector3(0, 0, 2), scene)
    assert.ok(sim.bodies.length > 10)
    assert.ok(sim.bodies.every((b) => Number.isFinite(b.v.length()) && b.v.y >= 0))
    assert.ok(sim.bodies.some((b) => b.v.x > 0) && sim.bodies.some((b) => b.v.x < 0))
    const vy = sim.bodies[0].v.y
    sim.tick(scene)
    assert.ok(sim.bodies[0].v.y < vy)
  }
})
test('Waterfall Sim v1 reference, 1% low and uneven run lengths are reproducible', () => {
  const sixty = Array(120).fill(1000 / 60)
  assert.equal(simScore([sixty, sixty, sixty]), 1000)
  assert.equal(simScore([[1000 / 30], sixty, sixty]), 833)
  assert.equal(simScore([[], sixty, sixty]), null)
  const spike = Array(100).fill(10)
  spike[99] = 125
  assert.equal(frameStats(spike).low, 8)
  assert.equal(spike[99], 125)
  assert.equal(frameStats([]).fps, 0)
})
test('a warm landscape skips generation without sharing mutable preview buffers', () => {
  const cache = new LandscapeCache()
  const start = performance.now()
  const data = cache.read(s)
  const cold = performance.now() - start
  const warmStart = performance.now()
  const same = cache.read({ ...s, flow: 2 })
  const warm = performance.now() - warmStart
  assert.equal(data, same)
  assert.equal(cache.has({ ...s, caveHeight: 1.4 }), false)
  assert.notEqual(data.vertices.buffer, cache.read(s, true).vertices.buffer)
  cache.dispose()
  assert.equal(cache.has(s), false)
  console.log('Landscape preparation ms', cold.toFixed(2), warm.toFixed(3))
})

test('oil finishes restore all eight film uniforms and validate through scene settings', () => {
  const seen = new Set()
  for (const patch of Object.values(oilRecipes)) {
    const scene = validateSettings({ ...s, ...withLiquid('Oil'), ...patch })
    const film = oilUniforms(scene)
    assert.equal(film.length, 8)
    assert.ok(film.every(Number.isFinite))
    seen.add(film.join('/'))
    assert.equal(scene.filmNm, patch.filmNm)
    assert.equal(scene.oilShine, patch.oilShine)
  }
  assert.equal(seen.size, 4)
})

test('screensavers share geometry batches and ship silent in ordinary worlds', () => {
  const savers = sceneProps.filter((item) => item.module === 'saver')
  const meshes = savers.filter((item) => 'generate' in item.geometry)
  const checker = savers.find((item) => item.id === 'checkerball')
  assert.equal(checker.instances(preset(0)), 0)
  assert.equal(checker.instances({ ...s, checkerBall: 0.5 }), 1)
  assert.equal(checker.geometry.vertices, 64 * 32 * 6)
  assert.equal(identify(63, s).label, 'Checkerball')
  assert.deepEqual(meshes.map((item) => item.id), ['monitor', 'toaster', 'toast'])
  assert.equal(identify(104, s).label, 'CRT monitor')
  for (const item of meshes) {
    assert.equal(item.instances(preset(0)), 0)
    const geometry = item.geometry.generate(0)
    assert.ok(geometry.length > 240 && geometry.length % 24 === 0)
    assert.ok(geometry.every(Number.isFinite))
  }
  for (const recipe of Object.values(saverRecipes)) {
    const data = saverUniforms(validateSettings({ ...s, ...recipe }))
    assert.equal(data.length, 20)
    assert.ok(data.every(Number.isFinite))
  }
  for (const scene of saverScenes) assert.equal(category(scene.name), 'Screensavers')
  assert.equal(identify(61, s).label, 'Flying toaster')
  assert.equal(identify(62, s).label, 'Buttered toast')
  assert.equal(identify(102, s).label, 'Office tower')
  assert.equal(identify(47, s).label, 'Aquarium fish')
})

test('documentary and imagined waterfalls stay separate in the library and on tour', () => {
  for (const [label, name, count] of [
    ['World falls', 'Twenty falls', 20],
    ['What if?', 'Impossible atlas', 8],
  ]) {
    const scenes = presets.filter((p) => category(p.name) === label).map((p) => p.name)
    assert.equal(scenes.length, count)
    assert.deepEqual(
      tours.find((t) => t.name === name).cues.map((c) => c.scene),
      scenes,
    )
    for (const title of scenes) {
      const scene = validateSettings(preset(sceneIndex(title)))
      assert.equal(scene.look, 'Ultra photorealistic')
      assert.ok(scene.flow > 0)
    }
  }
})

test('scene morphing only uses its specified endpoint and ignores retired shuffle options', () => {
  const track = new SlideTrack()
  const first = track.advance(2, 0, preset(0), { ...defaultSlides, shuffle:true, hold:0 }, 7)
  assert.equal(first.index,7)
  assert.equal('shuffle' in defaultSlides, false)
})

test('quality lock reserves morph capacity, protects fixed output and recovers with hysteresis', () => {
  const governor = new ResolutionGovernor()
  assert.deepEqual(incomingDimensions(3840, 2160), [1920, 1080])
  governor.target = 60
  assert.ok(governor.incomingScale < 1)
  for (let i = 0; i < 20; i++) governor.sample(20, true, false)
  close(governor.incomingScale, 0.4)
  assert.deepEqual(incomingDimensions(2160, 3840, governor.incomingScale), [432, 768])
  assert.equal(governor.scale, 1)
  for (let i = 0; i < 3; i++) governor.sample(60, true)
  close(governor.incomingScale, 0.4)
  governor.sample(60, true)
  close(governor.incomingScale, 0.45)
  governor.sample(42)
  close(governor.sample(42), 0.9)
  governor.target = 0
  assert.equal(governor.incomingScale, 1)
})

test('all scene recipes reproduce every preset and tour stop using only available controls', () => {
  // Do not retain a full settings object for all stops at once, especially
  // when the same scene occurs in several tours.
  function* catalogue() {
    for (const [index, scene] of presets.entries()) yield [scene.name, preset(index)]
    for (const tour of tours) {
      for (const cue of tour.cues) yield [tour.name + ' / ' + cue.scene, cueSettings(cue, defaults)]
    }
  }
  for (const screen of saverScenes)
    assert.ok(
      presets.some((p) => p.name === screen.name),
      screen.name,
    )
  const fields = Object.entries(defaults)
  for (const [k, v] of fields)
    if (typeof v !== 'object' && v !== undefined) assert.equal(searchSettings(k).includes(k), !legacyControlKey(k), 'Search visibility ' + k)
  for (const [name, target] of catalogue()) {
    // A stop takes about a hundred edits, and applyPatch copies the whole scene
    // for each. Make the same edits on one private copy.
    const state = copyValues(defaults)
    const edit = patch => Object.assign(state, patchView(state, patch))
    // Set fader positions with the slots empty before assigning children.
    // Otherwise an automatic macro could move a newly entered control.
    if (target.macroMap.length) {
      const slots = target.macroMap.map(({ label }) => ({ label, targets: [] }))
      edit({ macroMap: readMacros(slots) })
    }
    // Build each customized rack with the mixer's own add and remove edits, then
    // return any control that adding a device switched on to the scene's value.
    for (const [id, order] of Object.entries(target.effectChains)) {
      const edits = [...rackOrder(state, id).map((remove) => ({ remove })), ...order.map((add) => ({ add }))]
      for (const step of edits) {
        const { effectChains, ...switched } = editRack(state, id, step)
        state.effectChains = effectChains
        for (const key of Object.keys(switched)) edit({ [key]: target[key] })
      }
    }
    for (const key of sceneRecipe(target)) {
      assert.ok(!legacyControlKey(key), name + ' needs a hidden color setting ' + key)
      const value = target[key],
        message = `${name} • ${key} ${value}`
      if (typeof value === 'number') assert.equal(exactValue(key, String(value)), value, message)
      // Rocks, deer and Christmas trees are placed by hand and have no menu. Their text must read back.
      else if (key === 'rocks') assert.doesNotThrow(() => readRocks(value), message)
      else if (key === 'deer') assert.doesNotThrow(() => readDeer(value), message)
      else if (key === 'xmasTrees') assert.doesNotThrow(() => readTrees(value), message)
      else if (typeof value === 'string') assert.ok(menuChoices[key][1].includes(value), message)
      else assert.ok(typeof value === 'boolean' && switches[key], message)
      edit({ [key]: value })
    }
    if (target.macroMap.length) {
      const slots = target.macroMap.map(({ label, section, targets }, i) => ({
        label,
        ...(section ? { section } : {}),
        targets: targets.map(({ key, low, high, curve }) => {
          // The editor captures home and position when the child is added.
          // Only endpoints and curve may be entered manually.
          assert.equal(exactValue(key, String(low)), low, key)
          assert.equal(exactValue(key, String(high)), high, key)
          return { ...makeTarget(state, macroKeys[i], key), low, high, curve }
        }),
      }))
      edit({ macroMap: readMacros(slots) })
    }
    const routes = {}
    for (const [key, mask] of Object.entries(target.routes)) {
      assert.ok(!legacyControlKey(key) && assignable(key), name + ' ' + key)
      for (const bit of [1, 2, 4, 8, 16]) {
        if (!(mask & bit)) continue
        routes[key] = (routes[key] ?? 0) | bit
        const amount = target.routeAmounts[key]?.[bit]
        const range = target.routeRanges[key]?.[bit]
        if (amount === undefined && !range) continue
        const pct = Math.round((amount ?? 1) * 100)
        assert.ok(Math.abs(pct) <= 100)
        const lane = bit === 16 ? target.chainLanes[key] : undefined
        Object.assign(state, editMapping(state, { key, bit, amount: pct / 100, range, lane }))
      }
    }
    state.routes = routes
    const keys = Object.keys(target)
    const differs = keys.filter(key => !isDeepStrictEqual(state[key], target[key]))
    assert.deepEqual(differs, [], name + ' • ' + differs.slice(0, 10).join(', '))
    assert.equal(keys.length, fields.length, name)
  }
})

test('typed values take a decimal comma but not a thousands separator', () => {
  for (const [key, input, value] of [
    ['flow', '1.5', 1.5], ['flow', '1,5', 1.5], ['flow', ' 0,125 ', 0.125], ['flow', ',5', 0.5], ['wind', '-1,5', -1.5],
  ]) assert.equal(exactValue(key, input), value, input)
  const wide = Object.keys(controls).find((key) => controls[key][1] <= 1 && controls[key][2] >= 1500 && controls[key][3] !== 1)
  assert.equal(exactValue(wide, '1500'), 1500)
  for (const input of ['1,500', '1,2,3', '1.2,3', ',', 'abc', ' ']) assert.equal(exactValue(wide, input), undefined, input)
})

test('mapping ranges scale, shape, reverse and mix with legacy relative LFO and sidechain connections', () => {
  const range = { min: 4, max: 12, curve: 2, scale: 4 }
  const mapped = (state, bit, amount, r = range, key = 'flow') => ({
    ...state,
    ...editMapping(state, { key, bit, amount, range: r }),
  })
  const base = { ...defaults, flow: 10, depthA: 25, rateA: 1, shapeA: 'Sine', phaseA: 0, chainDepth: 25 }
  const a = mapped(base, 1, 1)
  close(modulate(a, 0.75).flow, 4)
  close(modulate(a, 0.25).flow, 12)
  close(modulate(a, 0).flow, 6)
  close(modulate(mapped(base, 1, -1), 0.25).flow, 4)
  close(modulate(mapped(base, 1, 0.5), 0.25).flow, 11)
  const mic = mapped(base, 16, 1)
  close(modulate(mic, 0, 0).flow, 4)
  close(modulate(mic, 0, 0.125).flow, 6)
  close(modulate(mic, 0, 0.3).flow, 12)
  close(modulate({ ...mic, chainDepth: -25 }, 0, 0).flow, 12)
  close(modulate({ ...mic, chainDepth: -25 }, 0, -0.25).flow, 4)
  close(modulate(mapped(a, 16, 1), 0.25, 0).flow, 8)
  close(modulate(mapped(a, 16, 1, null), 0.25, 0.1).flow, 14.4)
  const vis = mapped(base, 1, 1, { min: 1, max: 100, curve: 1, scale: 4 }, 'viscosity')
  close(modulate(vis, 0).viscosity, 10)
  assert.deepEqual(base.routeRanges, {})
  const disabled = mapped(a, 1, 1, null)
  assert.deepEqual(disabled.routeRanges, {})
  close(modulate(disabled, 0.25).flow, 16)
})

test('mapping ranges survive saves, URLs, self-modulation and reject malformed bounds', async () => {
  const range = { min: 0.02, max: 2, curve: 1.5, scale: 3 }
  const mapped = { ...defaults, ...editMapping(defaults, { key: 'rateA', bit: 1, amount: 0.85, range }) }
  const url = await shareURL(sceneJSON(mapped, new CameraRig(), new Simulation(), 0), 'https://example.test/')
  const restored = restoreScene(
    await readShare(new URL(url).hash),
    new CameraRig(),
    new Simulation(),
  ).settings
  assert.deepEqual(restored, mapped)
  for (const t of [0, 0.5, 1, 2.1, 2.25, 3])
    close(modulate(restored, t).rateA, modulate(structuredClone(mapped), t).rateA)
  for (const partial of [
    { min: 3 },
    { max: 99 },
    { scale: -1 },
    { scale: NaN },
    { curve: 0 },
    { curve: 6 },
    { hidden: 10 },
  ]) {
    assert.throws(() =>
      validateSettings({ ...mapped, routeRanges: { rateA: { 1: { ...range, ...partial } } } }),
    )
  }
})

test('lens kit drives real projection, bokeh, stops and continuous auto to telephoto morphs', () => {
  const rig = new CameraRig()
  for (const { patch } of primeKit) {
    const s = validateSettings({ ...defaults, ...patch })
    rig.update(16 / 9, s.fov, 0, s)
    close(focalLength(s), patch.lensMm)
    close(rig.camera.fov, angleOfView(s))
    close(rig.camera.projectionMatrix.elements[5], (2 * patch.lensMm) / s.sensor)
  }
  for (const { patch } of irisKit) validateSettings({ ...defaults, ...patch })
  const auto = { ...defaults, sensor: 24, fov: 48, lensMm: 0, exposure: 0, fStop: 2.8, exposureLink: 100 }
  const tele = { ...auto, lensMm: 150 }
  close(angleOfView(tele), 9.1478425)
  close(focalLength(morph(auto, tele, 0.5, false)), Math.sqrt(focalLength(auto) * 150))
  close(angleOfView(morph(auto, tele, 0.00001, false)), 48)
  close(lensExposure(auto), 0)
  close(lensExposure({ ...auto, exposureTime: 250 }), -1)
  close(lensExposure({ ...auto, fStop: 1.4 }), 2)
  close(lensExposure({ ...auto, exposureLink: 0, neutralDensity: 4, fStop: 1.4 }), -4)
})

test('liquid mixer preserves pure endpoints, volume fractions, optical mixing and numerical bounds', () => {
  const state = { ...s, liquidB: 'Honey' }
  assert.equal(liquidState(state), state)
  const equal = { ...state, liquidMix: 50 }
  const v = liquidState(equal)
  close(v.viscosity, Math.sqrt(8500))
  close(v.density, (997 + 1420) / 2)
  close(v.tension, 66.5)
  close(v.absorption, (0.62 + 1.8) / 2)
  const p = (n) => (n * n - 1) / (n * n + 2)
  close(p(v.ior), (p(1.333) + p(1.49)) / 2)
  close(fraction({ ...equal, mixBias: 1 }), 2 / 3)
  close(shareOf({ ...equal, mixBias: -1 }, 'Water'), 2 / 3)
  assert.equal(equal.viscosity, 1)
  for (const a of Object.keys(liquids))
    for (const b of Object.keys(liquids)) {
      for (const w of [0, 0.25, 0.5, 0.999, 1]) {
        const patch = { ...s, ...withLiquid(a), liquidB: b, liquidMix: 100 * w, mixSurface: 0.8, mixDrag: 3 }
        const x = liquidState(patch)
        for (const k of Object.keys(withLiquid(a)))
          if (k !== 'liquid') {
            assert.ok(controls[k][1] <= x[k] && x[k] <= controls[k][2], a + ' / ' + b + ' / ' + k)
            if (w === 0 || w === 1) assert.equal(x[k], liquids[w === 1 ? b : a][k])
          }
        close(shareOf(x, a) + (a !== b ? shareOf(x, b) : 0), 1)
      }
    }
  for (const recipe of Object.values(mixtureRecipes)) {
    const d = validateSettings(applyPatch(s, recipe))
    assert.notEqual(d.liquid, d.liquidB)
    const values = mixtureUniforms(d)
    assert.equal(values.length, 12)
    assert.ok(values.every(Number.isFinite))
    assert.deepEqual(airState(d, 1), liquidState(d))
  }
})

test('signed waterfall transport integrates cycles, reverses linked currents and saves its moving profile', async () => {
  const sim = new Simulation()
  const rig = new CameraRig()
  const up = { ...s, riverEnabled: true, riverLinked: true, fallDirection: -1, fallSmoothing: 0 }
  const down = { ...up, fallDirection: 1 }
  close(riverVelocity(up), -riverVelocity(down))
  const plain = { ...up, riverLinked: false, riverVelocity: 1 }
  close(riverVelocity(plain), 1)
  for (let i = 0; i < 30; i++) sim.tick(up)
  assert.ok(sim.transit.seconds < 0 && sim.transit.cycles < 0 && sim.riverTravel < 0)
  const prior = sim.transit.seconds
  sim.tick({ ...up, fallDirection: 0 })
  close(sim.transit.seconds, prior)
  sim.tick({ ...up, flow: 16 })
  assert.ok(sim.transit.profile[15] > sim.transit.profile[0])
  const original = sceneJSON(up, rig, sim, 0)
  const loaded = new Simulation()
  restoreScene(original, rig, loaded)
  assert.deepEqual(loaded.transit.snapshot(), sim.transit.snapshot())
  loaded.tick(up)
  sim.tick(up)
  assert.deepEqual(loaded.transit.snapshot(), sim.transit.snapshot())
  const bad = JSON.parse(original)
  bad.physics.transit.profile[3] = -1
  assert.throws(() => restoreScene(JSON.stringify(bad), rig, loaded))
  assert.deepEqual(loaded.transit.snapshot(), sim.transit.snapshot())
  const feed = new CascadeTransit()
  feed.advance(down, STEP, 5, 1)
  feed.advance(down, STEP, 20, 1)
  assert.equal(feed.profile[0], 20)
  assert.equal(feed.profile[15], 5)
  for (let i = 0; i < 500; i++) feed.advance(down, STEP, 20, 1)
  close(feed.profile[15], 20, 0.001)
})

test('stationary plots ignore unrelated LFOs but follow every sampled physics input', () => {
  for (const [kind, fields] of Object.entries(axes)) {
    assert.ok(sameFlight(kind, s, { ...s, wind: s.wind + 1 }))
    for (const key of ['gravity', ...fields]) assert.ok(!sameFlight(kind, s, { ...s, [key]: s[key] + 1 }))
  }
  assert.ok(!sameFlight('objects', s, { ...s, ball: 'Rubber duck' }))
  for (const kind of ['pour', 'splash', 'skip']) {
    const sample = (settings) => kind === 'skip' ? skipProfile(settings) : spraySample(settings, kind === 'pour')
    const base = { ...s, nozzle: 'Fountain', liquid: 'Honey', viscosity: 8500, spray: 100, syrupHeat: 1 }
    const keys = new Set()
    sample(new Proxy(base, { get(obj, key) {
      keys.add(key)
      return obj[key]
    } }))
    for (const key of keys) {
      if (typeof base[key] !== 'number' || !controls[key]) continue
      const [, min, max] = controls[key]
      const changed = { ...base, [key]: base[key] === min ? max : min }
      if (sameFlight(kind, base, changed)) assert.deepEqual(sample(changed), sample(base), kind + ' ignores ' + key)
    }
  }
})

test('flight displays follow the first live emission without advancing the simulation', () => {
  const source = new Vector3(0, 0, 3)
  for (const pour of [true,false]) {
    const examples = pour ? nozzles.map(nozzle => ({nozzle})) : Object.values(splashRecipes)
    for (const recipe of examples) {
      const scene = Object.freeze({...s, ...recipe, spray:100, pourSpin:1.1, pourTilt:35})
      const sim = new Simulation()
      const rays = spraySample(scene, pour)
      assert.deepEqual(spraySample(scene,pour), rays)
      assert.equal(sim.bodies.length, 0)
      if (pour) sim.beginPour(source, scene)
      else sim.splash(source, scene)
      assert.ok(sim.bodies.length > 0 && rays.length > 0)
      for (const [i, body] of sim.bodies.slice(0,rays.length).entries()) {
        assert.deepEqual(body.v.toArray(), rays[i].v.toArray())
        assert.equal(body.radius, rays[i].radius)
      }
      for (const ray of rays) {
        assert.ok(Number.isFinite(ray.time) && ray.time >= 0 && ray.apex >= 0)
        const end = ray.position.y + ray.time * (ray.v.y - scene.gravity * ray.time / 2)
        if (ray.position.y >= 0) assert.ok(Math.abs(end) < 1e-8)
      }
    }
  }
  assert.equal(spraySample({...s,spray:0},false).length,0)
  assert.equal(descent(4,0,8),1)
})

test('flight pads clamp to the actual sliders, including reverse steering and fine keyboard edits', () => {
  for (const [kind,[horizontal,vertical]] of Object.entries(axes)) {
    for (const key of [horizontal,vertical]) {
      const [,min,max,step] = controls[key]
      const lo = adjustFlight(s,kind,-5,-5)
      const hi = adjustFlight(s,kind,5,5)
      assert.equal(lo[key], min)
      assert.equal(hi[key], max)
      const test = {...s,[key]:min}
      const result = adjustFlight(test,kind,key===horizontal ? .1 : 0,key===vertical ? .1 : 0,true)
      assert.deepEqual(Object.keys(result),[key])
      assert.ok(Math.abs(result[key] - min - step) < 1e-8)
    }
    assert.deepEqual(adjustFlight(s,kind,0,0),{[horizontal]:s[horizontal],[vertical]:s[vertical]})
  }
})

test('skip display respects gravity, lift, spin and mirrored English', () => {
  const launch = { ...s, skipShape:'Disc', force:15, spin:32, skipHeight:.18, skipEnglish:72 }
  const right = skipProfile(launch)
  const left = skipProfile({...launch,skipEnglish:-launch.skipEnglish})
  assert.ok(right.length > 1 && right.length <= 8 && right[1].dz > 0)
  for (const [index, arc] of right.entries()) {
    assert.equal(arc.dx,left[index].dx)
    assert.ok(Math.abs(arc.dz+left[index].dz) < 1e-9)
  }
  assert.ok(skipProfile({...launch,spin:0}).every(({dz})=>dz===0))
  assert.ok(skipProfile({...launch,gravity:1})[0].time > right[0].time)
  assert.equal(skipProfile({...launch,force:2}).length,1)
})

test('Night Glass FM loops seven ten-bar scenes with three field mixes and scene reflections', () => {
  const tour = tours.find(t => t.name === 'Night Glass FM')
  assert.ok(tour.loop)
  assert.deepEqual(tour.cues.map(c => cueSettings(c, s).audioFieldTake), [7, 8, 7, 8, 8, 9, 9])
  for (const cue of tour.cues) {
    const scene = cueSettings(cue, s)
    assert.equal(scene.tempo, 100)
    assert.equal(scene.audioTempo, scene.tempo)
    close(cue.hold + cue.out + cue.in, 40 * 60 / scene.tempo)
    assert.ok(!Object.hasOwn(scene, 'audioNightGlass'))
    assert.ok(scene.audioFieldRigEnable && scene.audioFieldRigWet > 0)
    assert.equal(scene.audioFieldRigSpace, 4)
  }
})
