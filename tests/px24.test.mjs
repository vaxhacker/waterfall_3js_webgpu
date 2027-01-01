import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './packages/waterfall-core/src/sim/px24'
    export * from './packages/waterfall-core/src/sim/px24-presets'
    export { defaults, controls, preset } from './packages/waterfall-core/src/sim/settings'
    export { advanceLive, modulate, renderSettings, retune, sameControls } from './packages/waterfall-core/src/sim/modulation'
    export { ControlFrame } from './packages/waterfall-core/src/controls/control-frame'
    export { Drivers } from './packages/waterfall-core/src/sim/drivers'
    export { addArm } from './packages/waterfall-core/src/sim/octopus'
    export { pairedMorph } from './packages/waterfall-core/src/sim/slides'
    export { PulseClock } from './packages/waterfall-core/src/sim/pulse-clock'
    export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
    export { presetPatch, restorePatch, validateSettings } from './packages/waterfall-core/src/sim/config'
    export { structureChanges, resetScene } from './packages/waterfall-core/src/sim/scene-changes'
    export { findApps } from './packages/waterfall-core/src/ui/app-directory'
  ` },
  platform: 'node', bundle: true, format: 'esm', write: false, target: 'es2022',
  loader: { '.bin': 'binary', '.svg': 'empty', '.css': 'empty', '.webp': 'empty', '.wgsl': 'empty' },
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
function scene() {
  const px24 = m.initialPattern()
  px24.on = true
  for (const lane of px24.lanes) Object.assign(lane, { low: 0, high: 100, glide: 0 })
  return { ...m.defaults, audioTempo: 120, audioSwing: 0, px24 }
}

test('PX-24 is in Rhythm and does nothing before Run', () => {
  assert.ok(m.findApps('px24').ids.includes('px24'))
  const s = { ...m.defaults, px24: m.initialPattern() }
  assert.equal(m.modulate(s, 2), s)
  assert.equal(m.validateSettings(s).px24.on, false)
})

test('all eight programs round-trip, keep transport and mutes, and start their visual lanes smooth', () => {
  const p = { ...m.initialPattern(), on: true, sync: true, start: 1.25, offset: 4 }
  p.lanes[1].muted = true
  assert.equal(m.px24Presets.length, 8)
  assert.equal(new Set(m.px24Presets.map(item => item.name)).size, 8)
  for (const program of m.px24Presets) {
    const loaded = m.loadProgram(p, program)
    assert.equal(loaded.lanes.length, 2)
    assert.ok(loaded.lanes.every(lane => lane.values.length === 24))
    const saved = m.readPattern(loaded)
    assert.deepEqual(saved, loaded)
    assert.deepEqual([saved.on, saved.sync, saved.start, saved.offset], [true, true, 1.25, 4])
    assert.equal(saved.lanes[1].muted, true)
    assert.deepEqual(m.px24Presets.filter(item => m.matchesProgram(saved, item)), [program])
    for (const lane of saved.lanes) {
      if (!lane.key.startsWith('audio')) assert.equal(lane.glide, 100)
    }
    loaded.lanes[0].values[0] = (loaded.lanes[0].values[0] + 1) % 101
    assert.equal(m.matchesProgram(loaded, program), false)
    assert.deepEqual(m.loadProgram(loaded, p), p)
  }
})

test('audio and picture share a downbeat, wrap independently and release to the scene', () => {
  const s = scene(), before = s.audioRoar
  s.px24.lanes[0].length = 3
  const live = m.modulate(s, 3 / 8)
  assert.equal(live.audioRoar, 96)
  assert.equal(live.mist, 60)
  assert.equal(s.audioRoar, before)
  assert.equal(m.renderSettings(s, { time: 9, signalTime: 3 / 8 }).mist, 60)
  assert.equal(m.modulate(s, 24 / 8).mist, 14)
  const hand = { value: 0, held: () => new Map([['mist', { valueIn: () => 77 }]]) }
  assert.equal(m.modulate(s, 0, hand).mist, 77)
  s.px24.lanes[0].muted = true
  assert.equal(m.modulate(s, 0).audioRoar, before)
  s.px24.on = false
  assert.equal(m.modulate(s, 0), s)
})

test('swing preserves pairs, glide crosses the seam and tempo edits keep phase', () => {
  const s = scene(), p = s.px24
  s.audioSwing = 50
  assert.equal(m.position(p, 120, 1.5 / 8, undefined, s.audioSwing), 1)
  assert.equal(m.position(p, 120, 2 / 8, undefined, s.audioSwing), 2)
  assert.equal(m.modulate(s, 1 / 8).mist, 14)
  assert.equal(m.modulate(s, 1.5 / 8).mist, 26)
  assert.equal(m.position({ ...p, division: 8 }, 120, 1.5 / 8, undefined, 50), 2)
  assert.equal(m.position({ ...p, division: 3 }, 120, 1 / 6, undefined, 50), 1)
  const old = m.readPattern({ ...p, swing: 23 })
  assert.deepEqual(old, p, 'legacy pattern swing cannot override the shared clock')
  assert.throws(() => m.readPattern({ ...p, swing: 200 }), /PX-24/)
  for (const preset of m.px24Presets) assert.ok(!('swing' in m.loadProgram(p, preset)))
  const lane = { ...p.lanes[0], length: 2, glide: 100, low: 100, high: 0 }
  assert.equal(m.valueAt(lane, 2.5), 31)
  const t = 901.25
  const faster = m.retune(s, { ...s, audioTempo: 160 }, t)
  assert.equal(m.position(faster.px24, 160, t), m.position(p, 120, t))
  assert.equal(m.position(faster.px24, 160, t + 3 / 16), m.position(p, 120, t) + 2)
})

test('visual glide bridges large jumps and loop returns without changing saved cuts', () => {
  const p = m.initialPattern()
  assert.deepEqual(p.lanes.map(lane => lane.glide), [12, 100])
  const lane = p.lanes[1]
  Object.assign(lane, { key: 'vtChroma', low: 0, high: 200, length: 2 })
  lane.values[0] = 0
  lane.values[1] = 100
  const sample = t => m.valueAt(lane, m.position(p, 120, t))
  assert.deepEqual([0, 1, 2, 3, 4].map(i => sample(i / 16)), [200, 100, 0, 100, 200])
  assert.equal(sample(.25 - 1e-6), sample(.25))
  lane.glide = 0
  assert.equal(m.readPattern(p).lanes[1].glide, 0)
  assert.equal(sample(.25), 0)
})

test('physics samples a pattern without LFO routes and stops while paused', () => {
  const values = []
  const sim = { time: 0, signalTime: .1, paused: false,
    advance(dt, frame) { this.signalTime += dt; values.push(frame.mist); return 1 } }
  m.advanceLive(sim, .07, scene())
  assert.deepEqual([...new Set(values)], [14, 26])
  sim.paused = true
  assert.equal(m.advanceLive(sim, .07, scene()), 0)
})

test('old files stay off, scene patches round-trip and malformed patterns are rejected', () => {
  const { px24, ...old } = scene()
  assert.equal(m.validateSettings(old).px24, null)
  px24.lanes[1].layered = true
  const original = m.preset(0), edited = { ...original, px24, audioWf33: 0,
    stoppedVoices: ['audioWf33'], routes: { ...original.routes, audioWf33: 1 } }
  const patch = JSON.parse(JSON.stringify(m.presetPatch(0, edited)))
  const loaded = m.validateSettings(m.restorePatch(0, patch, () => Error('invalid')))
  assert.deepEqual(loaded.px24, px24)
  assert.deepEqual(loaded.stoppedVoices, ['audioWf33'])
  assert.equal(loaded.routes.audioWf33, 1)
  assert.equal(m.modulate(loaded, 0).audioWf33, 0)
  assert.ok(m.structureChanges(original, loaded).some(x => x.includes('PX-24')))
  assert.equal(m.resetScene(original, edited).px24, null)
  for (const bad of [{ length: 0 }, { values: [] }, { key: 'mist' }, { key: 'terrainSeed' },
    { key: 'rateA' }, { key: 'audioLevel' }, { key: '__proto__' }, { glide: NaN }, { low: -1 }]) {
    const copy = structuredClone(px24)
    Object.assign(copy.lanes[0], bad)
    assert.throws(() => m.readPattern(copy), /PX-24/)
  }
})

test('four-track preview saves import A and B only and leave the original untouched', () => {
  const p = m.initialPattern()
  const extra = m.px24Presets.find(item => item.name === 'Glass Rain').lanes
  const legacy = { ...p, on: true, lanes: [...p.lanes, ...extra] }
  const loaded = m.readPattern(legacy)
  assert.deepEqual(loaded, { ...p, on: true })
  assert.equal(legacy.lanes.length, 4)
  const live = m.modulate({ ...m.defaults, px24: loaded }, .125)
  for (const lane of extra) assert.equal(live[lane.key], m.defaults[lane.key])
  for (const length of [0, 1, 3, 5]) {
    assert.throws(() => m.readPattern({ ...legacy, lanes: Array.from({ length }, (_, i) => legacy.lanes[i]) }), /PX-24/)
  }
  const bad = structuredClone(legacy)
  bad.lanes[3].key = 'audioPitch'
  assert.throws(() => m.readPattern(bad), /PX-24/)
})

test('Sync follows the audio playhead and works with a silent scene', () => {
  const s = scene()
  s.px24.sync = true
  const detector = { value: 0, readTick: () => 4 }
  assert.equal(m.modulate(s, 0, detector).mist, 75)
  assert.equal(m.modulate(s, .5).mist, 75)
  s.px24.division = 2
  assert.equal(m.modulate(s, 0, detector).mist, 44)
})

function syncedSpeed() {
  const s = scene()
  s.px24.sync = true
  Object.assign(s.px24.lanes[0], { key: 'timeScale', low: .5, high: 1.5, values: Array(24).fill(0) })
  s.px24.lanes[0].values[1] = 100
  s.px24.lanes[1].muted = true
  return s
}

test('Sync across the first pulse keeps the simulation running', () => {
  const s = m.validateSettings({ ...syncedSpeed(), routes: { mist: 16 }, chainLanes: { mist: 22 } })
  for (const fps of [30, 60, 90, 120, 144, 240]) {
    const sim = new m.Simulation(), clock = new m.PulseClock()
    sim.advance(.1, m.defaults)
    clock.resume(.1, .108)
    clock.schedule(.1, .328, .125, 0, () => {})
    for (let i = 1; i <= 4; i++) {
      const now = .1 + i / fps
      const detector = { value: 0, readTick: () => clock.at(now), readPulse: () => age => clock.at(now - age) }
      m.advanceLive(sim, 1 / fps, s, m.renderSettings(s, sim, detector), detector)
    }
    assert.equal(sim.advance(.1, m.defaults), 12, `${fps} fps`)
  }
  assert.equal(m.position(s.px24, 120, .1, -.064), 0)
})

test('Sync walks the audio history even without score routes', () => {
  const clock = new m.PulseClock()
  clock.schedule(0, .37, .125, 0, () => {})
  const s = { ...syncedSpeed(), routes: {} }
  const values = []
  const sim = { time: 0, signalTime: .1, advance(dt, frame) {
    this.signalTime += dt
    values.push(frame.timeScale)
    return 1
  } }
  let captures = 0
  const detector = {
    value: 0, readTick: () => assert.fail('pulse history is already available'),
    readPulse() { captures++; return age => clock.at(.15 - age) },
  }
  const first = m.renderSettings(s, sim, detector)
  assert.equal(captures, 1)
  m.advanceLive(sim, .05, s, first, detector)
  assert.equal(captures, 2)
  assert.deepEqual(values, [.5, .5, .5, 1.5, 1.5, 1.5])
})

test('a PX-24 lane respects the held dial on its own deck during a blend', () => {
  const a = scene(), b = scene()
  const [left, right] = m.pairedMorph(a, b).at(.4, false, .36)
  const held = new Map([['mist', { valueIn: () => 77 }]])
  const input = { value: 0, held: frame => m.sameControls(frame, a) ? held : undefined }
  assert.equal(m.modulate(left, 0, input).mist, 77)
  assert.equal(m.modulate(right, 0, input).mist, 14)
})

function linkedScene() {
  const s = { ...scene(), routes: {}, mist: 60, octopusInput: 50, audioBreakKick: 50 }
  Object.assign(s, m.addArm(s, 'mist'))
  Object.assign(s, m.addArm(s, 'audioBreakKick'))
  return s
}

test('a Hold binding drives the Octopus before direct child offsets and releases cleanly', () => {
  const s = { ...linkedScene(), px24: null }
  const hold = new m.ControlFrame()
  hold.update(new Map([['octopusInput', .25]]))
  const live = m.renderSettings(hold.sample(s), { signalTime: 1, time: 1 })
  assert.deepEqual([live.octopusInput, live.mist], [75, 92])
  assert.notEqual(live.audioBreakKick, s.audioBreakKick)
  hold.update(new Map([['mist', .05], ['octopusInput', .25]]))
  assert.equal(hold.sample(s).mist, 92 + .05 * m.controls.mist[2])
  hold.update(new Map())
  assert.equal(hold.sample(s), s)
  assert.deepEqual([s.octopusInput, s.mist], [50, 60])
})

test('a PX-24 lane drives permitted Octopus arms while direct lanes and hands win', () => {
  const s = linkedScene()
  Object.assign(s.px24.lanes[0], { key: 'octopusInput', values: Array(24).fill(75) })
  s.px24.lanes[1].muted = true
  s.px24 = m.readPattern(s.px24)
  const live = m.modulate(s, 0)
  assert.deepEqual([live.octopusInput, live.mist, live.audioBreakKick], [75, 92, 50])
  const drivers = new m.Drivers()
  drivers.take('hand', { key: 'octopusInput', hold: { value: 75, moved: false } }, s, live)
  const frozen = m.modulate(s, 0, { value: 0, held: () => drivers.above('move') })
  assert.deepEqual([frozen.mist, frozen.audioBreakKick], [92, 50])
  const held = { value: 0, held: () => new Map([['octopusInput', { valueIn: () => 50 }]]) }
  assert.equal(m.modulate(s, 0, held).mist, 60)
  // The child still hears its own signal. The picture and PX-24 on the
  // input cannot move a score arm, even with the input clipped at 100.
  s.routes = { octopusInput: 16, mist: 16 }
  s.chainLanes = { octopusInput: 33 }
  s.routeAmounts = { mist: { 16: .1 } }
  const layered = m.modulate(s, 0, 1)
  assert.deepEqual([layered.mist, layered.audioBreakKick], [112, 50])
  s.px24.lanes[0].layered = true
  const combined = m.modulate(s, 0, 1)
  assert.ok(combined.octopusInput > layered.octopusInput)
  assert.ok(combined.mist > layered.mist)
  assert.equal(combined.audioBreakKick, 50)
  delete s.px24.lanes[0].layered
  s.px24.lanes[0].muted = true
  assert.ok(m.modulate(s, 0, 1).mist > layered.mist)
  s.px24.lanes[0].muted = false
  s.px24.lanes[1].muted = false
  assert.equal(m.modulate(s, 0, 1).mist, 14)
})

test('a lane takes over a video effect until muted, leaving other mappings intact', () => {
  const s = scene()
  const lane = s.px24.lanes[1]
  Object.assign(lane, { key: 'vtMosaic', values: Array(24).fill(37) })
  const mapped = { ...s, routes: { vtMosaic: 1 }, shapeA: 'Square', depthA: 20 }
  assert.equal(m.modulate(mapped, 0).vtMosaic, 37)
  lane.muted = true
  assert.equal(m.modulate(mapped, 0).vtMosaic, 20)
})

test('mapping and scene import accept processing parameters and refuse notes and triggers', () => {
  for (const key of ['audioToneFallsHigh', 'audioMixFallsPan', 'audioSynthTone', 'audioMixFallsTapeA', 'audioRoom',
    'audioSpray', 'vtFeedback', 'vtChroma', 'mist', 'exposure']) assert.ok(m.target(key), key)
  for (const key of ['audioRoot', 'audioPitch', 'audioDetune', 'audioSynthTune', 'audioSynthPattern',
    'audioSynthLength', 'audioSteelNote', 'audioSankyokuString', 'audioSteelStrike', 'audioDidgeridooStrike',
    'audioSankyokuStrike', 'audioPanFordStrike', 'audioTempo', 'audioLevel', 'macro1', 'tempo', 'depthA']) {
    const [, low, high] = m.controls[key]
    const p = m.initialPattern()
    Object.assign(p.lanes[0], { key, low, high })
    assert.equal(m.target(key), false, key)
    assert.throws(() => m.readPattern(p), /PX-24/, key)
  }
})

test('PX-24 saves keep retired patterns muted until remapped, including four-lane files', () => {
  const p = m.initialPattern()
  const [a, b] = p.lanes
  const gone = { ...a, key: 'audioCutoff', low: 300, high: 8800 }
  const old = { ...p, on: true, lanes: [gone, a, b, { ...a, key: 'audioDrive' }] }
  const loaded = m.readPattern(old)
  const [silent, playing] = loaded.lanes
  assert.equal(silent.muted, true)
  assert.equal(silent.unassigned, true)
  assert.notEqual(silent.key, playing.key)
  assert.deepEqual(silent.values, gone.values)
  assert.deepEqual(playing, a)
  assert.deepEqual(m.readPattern(loaded), loaded)
  assert.equal(m.loadProgram(p, loaded).lanes[0].muted, true)
  const both = m.readPattern({ ...old, lanes: [gone, { ...b, key: 'audioEcho', high: 95 }] })
  assert.ok(both.lanes.every(lane => lane.muted))
  assert.notEqual(both.lanes[0].key, both.lanes[1].key)
  assert.throws(() => m.readPattern({ ...old, lanes: [gone, gone] }))
  assert.throws(() => m.readPattern({ ...old, lanes: [{ ...gone, key: 'audioCutof' }, b] }))
})

test('Layer uses existing SC and LFO amounts around the step and leaves saved routes alone', () => {
  const s = scene()
  const lane = s.px24.lanes[1]
  Object.assign(lane, { key: 'vtMosaic', values: Array(24).fill(37) })
  Object.assign(s, { routes: { vtMosaic: 17 }, routeAmounts: { vtMosaic: { 1: .5, 16: .2 } }, shapeA: 'Square', depthA: 20 })
  assert.equal(m.modulate(s, 0, .5).vtMosaic, 37)
  lane.layered = true
  const before = JSON.stringify(s)
  const manual = { ...s, px24: null, vtMosaic: 37 }
  const live = m.modulate(s, 0, .5)
  assert.equal(live.vtMosaic, m.modulate(manual, 0, .5).vtMosaic)
  assert.ok(live.vtMosaic > 37)
  assert.equal(JSON.stringify(s), before)
  assert.equal(m.readPattern(JSON.parse(before).px24).lanes[1].layered, true)
  lane.muted = true
  assert.equal(m.modulate(s, 0, .5).vtMosaic, m.modulate({ ...s, px24: null }, 0, .5).vtMosaic)
  lane.layered = 'yes'
  assert.throws(() => m.readPattern(s.px24), /Invalid PX-24/)
})
