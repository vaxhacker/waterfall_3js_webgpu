import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { Devices } from './packages/waterfall-core/src/controls/devices'
      export { ControlFrame } from './packages/waterfall-core/src/controls/control-frame'
      export { defaults, presetView, presets } from './packages/waterfall-core/src/sim/settings'
      export { cue, cueSettings, cueView, parseTour, sceneIndex, tourEntry, tours, TourPlayer } from './packages/waterfall-core/src/sim/tours'
      export { macros } from './packages/waterfall-core/src/sim/macros'
      export { macroKeys } from './packages/waterfall-core/src/sim/macro-dials'
      export { macroPresetPatch } from './packages/waterfall-core/src/sim/macro-library'
      export { macroPresets } from './packages/waterfall-core/src/sim/macro-presets'
      export { patchView } from './packages/waterfall-core/src/sim/recipe'
      export { renderSettings } from './packages/waterfall-core/src/sim/modulation'
      export { Sidechain } from './packages/waterfall-core/src/sim/sidechain'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'`,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'binary' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

function* performances() {
  for (const [i, scene] of m.presets.entries()) yield [scene.name, m.presetView(i)]
  for (const tour of m.tours) {
    for (const [i, cue] of tour.cues.entries()) {
      yield [`${tour.name} / ${i + 1} / ${cue.scene}`, m.cueView(cue) ?? m.presetView(m.sceneIndex(cue.scene))]
    }
  }
}

test('macro recall restores live picture and sound controls on every preset and tour stop', () => {
  // Sample the same instant with both external and scene signals present.
  // Returning the dials alone would miss an arm or child left at a new pivot.
  const clock = { time: .375, signalTime: .375 }
  const input = { value: .25, lane: id => id < 4 ? .25 : .6 }
  for (const [name, base] of performances()) {
    const bank = m.macros(base)
    const faders = m.macroKeys.slice(0, bank.length)
    const children = bank.flatMap(slot => slot.targets.map(t => t.key))
    const keys = new Set([...faders, ...children, ...Object.keys(base.routes)])
    const { takes } = base.macroLibrary
    // An extra Glide can precede Draw. Find the performance takes by name.
    function take(title) {
      const match = takes.find(t => t.name.startsWith(`${title} · `))
      assert.ok(match, `${name} missing ${title}`)
      return match
    }
    const gestures = takes.length ? ['Draw', 'Peak', 'Echo'].map(take) : [m.macroPresets(base)[0]]
    const rest = takes.length ? take('Home').positions : faders.map(key => base[key])
    const before = m.renderSettings(base, clock, input)
    for (const key of keys) assert.ok(Number.isFinite(before[key]), `${name} live ${key}`)
    for (const gesture of gestures) {
      const label = `${name} / ${gesture.name}`
      const moved = m.patchView(base, m.macroPresetPatch(gesture.positions, bank.length))
      assert.ok(children.some(key => moved[key] !== base[key]), `${label} inert gesture`)
      assert.equal(moved.audioLevel, base.audioLevel, label)
      const back = m.patchView(moved, m.macroPresetPatch(rest, bank.length))
      const after = m.renderSettings(back, clock, input)
      for (const key of keys) {
        assert.ok(Number.isFinite(moved[key]), `${label} ${key}`)
        assert.equal(back[key], base[key], `${label} saved ${key}`)
        assert.equal(after[key], before[key], `${label} live ${key}`)
      }
    }
  }
})

function pad(index, orbit, r3) {
  return {
    index, id: `Pad ${index}`, connected: true, mapping: 'standard', axes: [0, 0, orbit, 0],
    buttons: Array.from({ length: 12 }, (_, i) => ({ value: Number(i === 11 && r3), pressed: i === 11 && r3 })),
  }
}

test('an orbit and R3 on separate pads follow a cue change without latching its input or impact pulse', () => {
  // Two edits of the same scene use different starting values and LFO directions.
  const stop = (spray, amount) => ({
    ...m.cue(m.presets[0].name), keepVolume: true,
    settings: {
      ...m.defaults, spray, mist: 30, bloom: 40,
      rateA: 1, syncA: false, phaseA: 0, shapeA: 'Sine', depthA: 50, envelopeA: false,
      routes: { spray: 1, mist: 16, bloom: 16 },
      routeAmounts: { spray: { 1: amount }, mist: { 16: .2 }, bloom: { 16: .1 } },
      chainLanes: { mist: 1, bloom: 12 }, // Bass level and Impact trigger.
      sceneDepth: 50, senseContacts: 100, senseSplash: 1, senseReflections: 0,
    },
  })
  const saved = m.tourEntry({ name: 'Two passes', loop: false, cues: [stop(20, .1), stop(60, -.1)] })
  const player = new m.TourPlayer(m.parseTour(JSON.stringify(saved)))
  const pads = new m.Devices(assert.fail), motion = new Map(), frame = new m.ControlFrame()
  const chain = new m.Sidechain(assert.fail)
  const enter = sim => {
    const scene = m.cueSettings(player.current, { ...m.defaults, audioLevel: 0 })
    chain.syncWater(sim, scene)
    return scene
  }
  const sim = new m.Simulation()
  let base = enter(sim)
  function play(second, bass = 0) {
    pads.poll([pad(0, 1, false), second])
    assert.equal(pads.advance(.4, base, motion), undefined)
    assert.equal(motion.get('east'), 1)
    frame.update(pads.offsets)
    const live = m.renderSettings(frame.sample(base), { time: .25, signalTime: .25 },
      { value: 0, lane: id => id === 1 ? bass : chain.lane(id) })
    return [live.spray, live.mist, live.bloom, live.audioLevel]
  }

  const released = pad(1, 0, false), held = pad(1, 0, true)
  pads.poll([pad(0, 0, false), released])
  chain.impact(base, 'senseSplash', 1, 0, 0)
  sim.tick(base)
  // R3 adds 70/40/24. The quarter-cycle LFO, bass and impact each add 10.
  assert.deepEqual(play(held, .25), [100, 80, 74, 0])
  player.advance()
  base = enter(new m.Simulation())
  assert.deepEqual(play(held), [120, 70, 64, 0])
  assert.deepEqual(play(null), [50, 30, 40, 0])
  assert.deepEqual(play(held), [50, 30, 40, 0])
  assert.deepEqual(play(released), [50, 30, 40, 0])
  assert.deepEqual(play(held), [120, 70, 64, 0])
})
