import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { defaults, modules, rate, rms } from './music-dsp.mjs'

const {
  bank, clock, shoal, spillway, opal, fft, mist, rice, buoys, facets, compass,
  spray, bell, scheduler, ferry, otters, host, cavern,
} = await modules({
  cavern: 'constellation/cavern', host: 'constellation/host', bank: 'constellation/bank', clock: 'constellation/pulse-queue',
  shoal: 'constellation/shoal', spillway: 'constellation/spillway',
  opal: 'constellation/opalfall', fft: '@waterfallsim/sdk/audio/fourier',
  mist: 'constellation/highmist', rice: 'constellation/wildrice',
  buoys: 'constellation/wavebuoys', facets: 'constellation/facets',
  compass: 'constellation/compassrose', spray: 'constellation/sprayglass',
  bell: 'constellation/floodbell',
  scheduler: 'constellation/scheduler', ferry: 'constellation/ferry', otters: 'constellation/fourotters',
})

const near = (actual, wanted) => assert.ok(Math.abs(actual - wanted) < 1e-8, actual + ' ≠ ' + wanted)
const frame = (step, swing, barSteps = 16) => {
  const offset = n => (n + n % barSteps % 2 * swing) / 8
  return { step, time: offset(step), seconds: offset(step + 1) - offset(step), swing, barSteps, root: 110 }
}
const restored = rack => bank.readRack(JSON.parse(JSON.stringify(rack)))
function enabled(id, patch = {}, target = '') {
  const slot = bank.fresh(id)
  if (target) slot.destinations[0] = target
  return { ...slot, on: true, level: 100, patch: { ...slot.patch, ...patch } }
}

test('fractional gates include both sides of swing and restart it at odd downbeats', () => {
  for (const swing of [0, .1, .12, .25, .34, .5]) {
    for (const bar of [5, 15, 16, 21]) {
      for (let step = 0; step < bar; step++) for (const span of [.25, 1, 1.5, 3, 4, 32, 44.25]) {
        let remaining = span, expected = 0
        for (let i = step; remaining > 0; i++, remaining--)
          expected += Math.min(remaining, 1) * frame(i, swing, bar).seconds
        near(clock.pulseSpan(frame(step, swing, bar), span), expected)
      }
    }
  }
  near(clock.pulseSpan(frame(8, .25), 3), .40625)
  near(clock.pulseSpan(frame(0, .25), 32), 4)
})

test('one open Spillway cell gives one quarter-note echo at every swing setting', () => {
  const p = { ...defaults(spillway.device), SendCount: 1, EchoCount: 1, Send0: 100, Echo0: 100,
    SendIn0: 0, SendOut0: 0, EchoIn0: 0, EchoOut0: 0, division: 9, spanMode: 1, windowMs: 125,
    feedback: 0, repeat: 0, duck: 0, direction: 0 }
  for (const swing of [0, .12, .25, .5]) {
    const k = spillway.spillwayKernel(rate)
    for (let i = 0; i < 8; i++) k.cue(spillway.spillwayCue(p, frame(i, swing)))
    const src = new Float32Array(rate), out = src.slice()
    src[rate / 20] = .5
    k.process(src, src, out, out.slice(), 0)
    const peaks = []
    for (let i = 0; i < out.length; i++) if (Math.abs(out[i]) > .05 && Math.abs(out[i - 1] ?? 0) <= .05) peaks.push(i - rate / 20)
    assert.deepEqual(peaks, [rate / 2])
    const cue = spillway.spillwayCue({ ...p, direction: 1, delayMode: 1, delayMs: 211 }, frame(1, swing))
    near(cue.delay, .211)
    near(cue.width, .125)
  }
})

test('Spillway and Opal Falls stay on the beat in the slowest song with the longest bar', () => {
  // 24 sixteenths at 30 BPM.
  const slow = step => ({ step, time: step / 2, seconds: .5, swing: 0, barSteps: 24, root: 110 })
  // One click at 50 ms. When it is heard again, in ms.
  const echoes = (engine, seconds) => {
    const src = new Float32Array(seconds * rate), out = src.slice(), heard = []
    src[rate / 20] = .8
    engine.process(src, src, out, out.slice(), 0)
    for (let i = 0; i < out.length; i++) {
      const at = Math.round(1000 * i / rate)
      if (Math.abs(out[i]) > .05 && heard.at(-1) !== at) heard.push(at)
    }
    return heard
  }
  const gates = { SendCount: 1, EchoCount: 1, Send0: 100, Echo0: 100, SendIn0: 0, SendOut0: 0, EchoIn0: 0, EchoOut0: 0 }
  const last = spillway.divisions.length - 1
  assert.equal(spillway.divisions[last][0], '1 bar')
  for (const direction of [0, 1]) {
    const p = { ...defaults(spillway.device), ...gates, division: last, spanMode: 1, windowMs: 2000,
      feedback: 0, repeat: 0, duck: 0, direction }
    const reel = spillway.spillwayKernel(rate)
    for (let i = 0; i < 30; i++) reel.cue(spillway.spillwayCue(p, slow(i)))
    // A bar of 12 s. Backwards, the first window of 2 s begins with its end.
    assert.deepEqual(echoes(reel, 15), [direction ? 13950 : 12050])
  }
  const spacing = opal.device.dials.find(d => d.key === 'division').choices.indexOf('1/4')
  const p = { ...defaults(opal.device), notes: 8, division: spacing, walk: 0, glide: 0, feedback: 0 }
  for (let i = 0; i < 8; i++) Object.assign(p, { ['pitch0_' + i]: 0, ['chance' + i]: 100 })
  const falls = opal.opalKernel(rate, fft.fourier, opal.opalBoard())
  falls.configure(p, 110, 30)
  assert.deepEqual(echoes(falls, 17), [2050, 4050, 6050, 8050, 10050, 12050, 14050, 16050])
})

test('Opal applies the first swung pulse on time and a cancelled future pulse has no effect', () => {
  const p = { ...defaults(opal.device), notes: 1, pitch0_0: 0, walk: 0, division: 2, glide: 0, feedback: 0 }
  for (const swing of [0, .12, .25, .5]) {
    const k = opal.opalKernel(rate, fft.fourier, opal.opalBoard())
    k.configure(p, 110, 120)
    k.pulse(0, 4, .125, 0, swing) // straight last step of a five-step bar
    k.pulse(.125, 5, .125, 0, .5 - swing)
    k.cancel(.125)
    const src = new Float32Array(rate / 2), out = src.slice()
    src[10240] = .8
    k.process(src, src, out, out.slice(), 0)
    const first = out.findIndex(v => Math.abs(v) > 1e-5)
    assert.ok(Math.abs(first - 10240 - rate * .125 * (1 + swing)) <= 1)
  }
})

test('free-Hz phase survives a swung reversal, freeze and thaw', () => {
  const p = { ...defaults(shoal.device), mode0: 1, hz0: 4, phase0: 0, reverse0: 0, freeze: 0 }
  const seconds = t => shoal.elapsedRate(t, .125, 16, .25)
  near(shoal.phase(p, 0, 1, seconds(1)), .625)
  const q = { ...p, ...shoal.retime(p, { reverse0: 1 }, 1, seconds(1)) }
  near(shoal.phase(q, 0, 1, seconds(1)), .625)
  const held = { ...q, ...shoal.retime(q, { freeze: 1 }, 1.5, seconds(1.5)) }
  const thawed = { ...held, ...shoal.retime(held, { freeze: 0 }, 5, seconds(5)) }
  near(shoal.phase(q, 0, 1.5, seconds(1.5)), shoal.phase(thawed, 0, 5, seconds(5)))
  near(spray.sprayTools().wait(10, 180, rate / 1000), .09 * rate + 2)
})

test('an armed frozen room and grain recorder wait through the opening rest after save and reload', () => {
  const src = new Float32Array(rate)
  src[rate / 8] = .5
  const room = mist.mistKernel(rate), out = new Float32Array(rate)
  const saved = restored({ highmist: enabled('highmist', { freeze: 1 }) })
  room.update(mist.roomPlan(saved.highmist.patch, rate))
  room.process(src, src, out, out.slice())
  assert.equal(rms(out, 0, rate / 8), 0)
  assert.ok(rms(out, rate / 2) > 1e-5)
  src.fill(.25, rate / 8, rate / 4)
  for (const engine of [0, 1]) for (const freeze of [1, 2]) {
    const { wildrice } = restored({ wildrice: enabled('wildrice', { engine, freeze }) })
    const wet = new Float32Array(rate)
    rice.riceKernel(rate).process(rice.ricePlan(wildrice.patch), src, wet, wet.slice())
    if (freeze === 1) assert.equal(rms(wet), 0) // intentional frozen opening rest
    else assert.ok(rms(wet) > 1e-5)
  }
})

test('held buoys preserve a latched value until the next sample after edits or thaw', () => {
  for (const slew of [0, 65]) {
    const p = { ...defaults(buoys.device), holds: 1, gates: 0, slew, wave: 9, interval: 9,
      position: 0, spread: 0, ripple: 0, swell: 0, amount: 0 }
    const first = buoys.buoyAt(p, .5, 0)
    for (const edit of [{ reverse: 1 }, { wave: 4 }, { interval: 7 }]) {
      const changed = { ...p, ...buoys.retime(p, .5, edit) }
      near(first, buoys.buoyAt(changed, .5, 0))
      const edge = buoys.sampleEdge(changed, .5, true)
      near(first, buoys.buoyAt(changed, edge - .001, 0))
      if (slew) near(first, buoys.buoyAt(changed, edge, 0))
      else near(buoys.waveAt(changed, edge, 0), buoys.buoyAt(changed, edge, 0))
    }
    const frozen = { ...p, ...buoys.retime(p, .5, { freeze: .5 }) }
    const thawed = { ...frozen, ...buoys.retime(frozen, 5, { freeze: -1 }) }
    near(first, buoys.buoyAt(thawed, 5.1, 0))
  }
})

test('hidden reel controls accept cables and chained modulators resolve before their targets', () => {
  const threeweirs = enabled('threeweirs')
  const links = bank.devices.threeweirs.routable
  assert.equal(links.length, 11)
  for (const link of links) {
    const wavebuoys = enabled('wavebuoys', {}, 'threeweirs/' + link)
    const rack = restored({ wavebuoys, threeweirs })
    const values = [0, .25, .5, 1, 2, 4, 8, 12].map(t => bank.routed(rack, t).threeweirs[link])
    assert.ok(values.some(v => v !== threeweirs.patch[link]), link)
  }
  const wavebuoys = enabled('wavebuoys', {}, 'compassrose/readPhase')
  const compassrose = enabled('compassrose', {}, 'threeweirs/speed1')
  const rack = restored({ compassrose, threeweirs, wavebuoys })
  const routed = bank.routed(rack, .5)
  assert.deepEqual(bank.routed({ wavebuoys, threeweirs, compassrose }, .5), routed)
  const ratio = compass.modulate(routed.compassrose, .5, 0)
  const { min, max } = bank.destinations.get('threeweirs/speed1').dial
  assert.equal(routed.threeweirs.speed1, Math.round(min + ratio * (max - min)))
  assert.ok(bank.feedbackTargets(rack, 'compassrose').has('compassrose'))
  compassrose.destinations[0] = 'compassrose/spinPhase'
  assert.throws(() => restored({ compassrose }), /Circular/)
})

test('Facets envelope targets follow key priority, then resume the key underneath', () => {
  const source = enabled('facets', { held: 1, out0: 0 }, 'threeweirs/speed1')
  source.channel = 4
  const rack = { facets: source, threeweirs: enabled('threeweirs') }
  const grid = { length: 128, stepTime: t => t / 8, channels: new Map([[4, [
    { at: 64, note: 40, duration: 1 }, { at: 65, note: 60, duration: .125 },
  ]]]) }
  for (const [tick, elapsed, length] of [[64.5, .5, 8], [65.25, .25, 1], [66.5, 2.5, 8]]) {
    const amp = facets.envelope({ ...source.patch, held: 0 }, 0, elapsed / length * source.patch.gate / 100)
    const { min, max } = bank.destinations.get('threeweirs/speed1').dial
    assert.equal(bank.routed(rack, tick, undefined, grid).threeweirs.speed1, Math.round(min + (max - min) * amp))
  }
})

test('ordinary MIDI pulses prepare and play their own attacks without a channel scan', t => {
  const events = Array.from({ length: 256 }, (_, i) => ({
    seconds: (i + .25) / 8, bytes: [144, 48 + i % 12, 100], voice: i,
  }))
  const score = {
    midiSchedule: () => ({ events }), bars: 16, length: 16, tempo: 120,
    barNumber: n => 1 + Math.floor(n / 2), generatorPosition: n => n * 8 % 16,
    stepTime: t => t / 8, currentLap: (_, read) => read(), nextLap: () => undefined, laps: fn => [fn()],
  }
  const grid = scheduler.readScore(score, 0, 0).lap(0)
  assert.deepEqual(grid.atStep(1, 120), [grid.channels.get(1)[120]])
  const read = t.mock.method(grid.channels, 'get')
  const state = { confluence: { ...enabled('confluence'), channel: 1 } }
  const played = [], prepared = []
  t.mock.method(bank.devices.confluence, 'prepare', (_, __, frame, note) => {
    prepared.push([frame.step, note])
    return false
  })
  t.mock.method(bank.devices.confluence, 'create', () => ({
    update() {}, close() {}, trigger(_, frame, note) { played.push([frame.time, note]) },
  }))
  const node = () => ({ gain: { setTargetAtTime() {} }, connect(n) { return n }, disconnect() {} })
  const ctx = { currentTime: 0, createGain: node }
  const rack = host.createRack(ctx, { Synth: node() })
  rack.update(state, 0, 110, 120, grid)
  for (let i = 0; i < 256; i++) {
    ctx.currentTime = i / 8
    host.prepareNotes(ctx, state, new Map(), { ...frame(i, 0), notes: grid }, { take: () => true })
    rack.pulse(i, ctx.currentTime, .125, 110)
  }
  assert.equal(read.mock.callCount(), 0)
  assert.deepEqual(prepared, events.map((e, i) => [i, e.bytes[1]]))
  assert.deepEqual(played, events.map(e => [e.seconds, e.bytes[1]]))
  // A jump can pick an attack from the preceding step of the score.
  rack.pulse(12, 32, .125, 110, { attack: at => at === 11.25 ? 32 : undefined })
  assert.deepEqual(played.at(-1), [32, 59])
  const empty = { ...grid, channels: new Map() }
  rack.update(state, 0, 110, 120, empty)
  host.prepareNotes(ctx, state, new Map(), { ...frame(0, 0), notes: empty }, { take: () => true })
  rack.pulse(0, 33, .125, 110)
  assert.equal(prepared.length, events.length)
  assert.equal(played.length, events.length + 1)
  rack.stop()
})

test('key gestures preserve controller isolation, arrival time and per-note curves', () => {
  const messages = [
    { seconds: 0, automation: true, bytes: [0xb1, 1, 16] },
    { seconds: 0, automation: true, bytes: [0xb0, 1, 100] },
    { seconds: 0, automation: true, bytes: [0xb0, 6, 70] },
    { seconds: 0, voice: 0, bytes: [0x90, 60, 120], gesture: { curves: { bend: [0, 2] } } },
    { seconds: .0625, automation: true, bytes: [0xb0, 1, 80] },
    { seconds: .125, automation: true, bytes: [0xb1, 1, 20] },
    { seconds: .25, voice: 0, bytes: [0x80, 60, 0] },
  ]
  const score = {
    midiSchedule: () => ({ events: messages }), bars: 1, length: 16, tempo: 120, barNumber: () => 1,
    generatorPosition: n => n * 8, stepTime: t => t / 8,
    currentLap: (_, read) => read(), nextLap: () => undefined, laps: fn => [fn()],
  }
  const grid = scheduler.readScore(score, 0, 0).lap(0)
  const { gesture } = grid.channels.get(1)[0]
  assert.deepEqual(gesture.cc, { 1: 100, 6: 70 })
  assert.deepEqual(gesture.controls, [{ at: .0625, cc: 1, value: 80 }])
  const resumed = clock.chaseGesture(gesture, .125)
  assert.equal(resumed.cc[1], 80)
  assert.equal(gesture.cc[1], 100)
  assert.deepEqual(resumed.controls, [])
  near(clock.gestureAt(resumed, 'bend', 0), 1)
  near(clock.gestureAt(resumed, 'bend', .5), 1.5)
  const ramps = []
  clock.bendKey({
    setValueAtTime(value, time) { ramps.push([value, time]) },
    linearRampToValueAtTime(value, time) { ramps.push([value, time]) },
  }, resumed, 3, .125)
  assert.deepEqual(ramps, [[100, 3], [200, 3.125]])
  assert.equal(bank.trackGesture(grid, 1, 1, .125).bend, 1)
  assert.equal(bank.trackGesture(grid, 2, 1, .125).cc[1], 20)
  assert.equal(bank.trackGesture(grid, 1, 0, .125).controls[0].at, .0625)
  const dial = bell.bellControls(defaults(bell.device), { 1: 127, 14: 127, 15: 0, 16: 0, 17: 127 })
  assert.deepEqual([dial.wheel, dial.harmonic, dial.spread, dial.attack, dial.decay], [100, 4, 0, 2, 10100])
})

test('Stereo pairs keep an opposite-phase strip, and a separate ferry shaper only affects its right lane', () => {
  const left = Float32Array.from({ length: rate / 4 }, (_, i) => .5 * Math.sin(i / 17))
  const right = left.map(x => -x)
  for (const stereo of [0, 1]) {
    const p = { ...defaults(otters.device), stereo, repeat: 0, dropout: 0, grain: 768 }
    const engine = otters.otterEngine(rate)
    engine.set(otters.flight(p))
    const a = new Float32Array(left.length), b = a.slice()
    engine.process(left, a, b, right)
    if (stereo) assert.ok(rms(a) > .01 && rms(b) > .01)
    else assert.equal(rms(a) + rms(b), 0)
  }
  const patch = { ...defaults(ferry.device), phase: 0, multi: 0 }
  const at = ferry.tide(patch, .25)
  const linked = ferry.levels(patch, at, .4)
  const separate = ferry.levels({ ...patch, rightWave: 3, rightExponent: 4 }, at, .4)
  near(linked.left, linked.right)
  near(linked.left, separate.left)
  assert.notEqual(linked.right, separate.right)
})

test('A loop jump clears Sounding Line readings without disconnecting the live analyser', () => {
  const param = () => ({ value: 0, setTargetAtTime() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, cancelScheduledValues() {} })
  const node = props => ({ connect(next) { return next }, disconnect() {}, ...props })
  let sample = -.5
  let taps = 0
  const ctx = {
    currentTime: 0, sampleRate: 48000, createGain: () => node({ gain: param() }),
    createStereoPanner: () => node({ pan: param() }), createWaveShaper: () => node({}),
    createAnalyser() {
      taps++
      const since = ctx.currentTime
      return node({ getFloatTimeDomainData: d => d.fill(ctx.currentTime > since ? sample : 0) })
    },
  }
  const state = {
    sounding: enabled('sounding', { source: 0, interval: 100, trim: 0, low0: 0, high0: 1, mode0: 0 }, 'threeweirs/speed1'),
    threeweirs: enabled('threeweirs'),
  }
  let value
  const rack = host.createRack(ctx, Object.fromEntries(bank.sources.map(id => [id, node({ gain: param() })])),
    undefined, undefined, undefined, { update(p) { value = p.threeweirs.speed1 }, pulse() {}, stop() {}, begin() {}, clock() {} })
  const step = (t, tick) => {
    ctx.currentTime = t
    rack.update(state, tick, 110, 120, undefined)
    return value
  }
  const empty = step(0, 0)
  const low = step(.5, 4)
  assert.ok(low < empty)
  sample = .5
  assert.equal(step(.6, 4.8), low)
  const high = step(1, 8)
  assert.ok(high > empty)
  assert.equal(step(2, 0), high)
  assert.equal(taps, 1)
  rack.stop()
})

test('Bell foundry decays at 80% feedback and rings at 94% at every playback rate', () => {
  // The 48 kHz export is the reference. Disconnect the input after one second,
  // then measure the last half second after a further 1.5 seconds of silence.
  const bell = cavern.device.presets.find(p => p.name === 'Bell foundry').patch
  for (const feedback of [80, 94]) {
    let reference
    for (const hz of [48000, 44100, 96000]) {
      const unit = cavern.cavernKernel(hz)
      unit.receive({ plan: cavern.circuit({ ...bell, feedback, knocks: 0 }, hz), clear: false, tap: false })
      const bus = Float32Array.from({ length: hz }, (_, i) => .3 * Math.sin(1440 * i / hz))
      const left = new Float32Array(3 * hz), right = new Float32Array(left.length)
      unit.process(bus, bus, left, right, 0)
      assert.ok(rms(left, 0, hz) > .0001)
      const tail = rms(left, 2.5 * hz)
      if (feedback === 80) assert.ok(tail < .0001, hz + ' Hz sustained ' + tail)
      else {
        reference ??= tail
        assert.ok(reference > .05)
        assert.ok(Math.abs(20 * Math.log10(tail / reference)) < 1, hz + ' Hz tail ' + tail)
      }
    }
  }
})

test('Cavern knocks, cancellation and Clear keep the same time across callback sizes', () => {
  const hz = 44100
  const plan = cavern.circuit({ ...defaults(cavern.device), knocks: 1 }, hz)
  const play = (block, cancel = false) => {
    const unit = cavern.cavernKernel(hz)
    unit.receive({ plan, clear: false, tap: false })
    unit.receive({ time: .05 })
    if (cancel) unit.receive({ cancel: .05 })
    const n = hz / 4, l = new Float32Array(n), r = new Float32Array(n)
    for (let i = 0; i < n; i += block)
      unit.process(undefined, undefined, l.subarray(i, i + block), r.subarray(i, i + block), i / hz)
    unit.receive({ plan, clear: true, tap: false })
    const silent = new Float32Array(512)
    unit.process(undefined, undefined, silent, silent, n / hz)
    assert.equal(rms(silent), 0)
    return l
  }
  const heard = play(128)
  const first = heard.findIndex(v => Math.abs(v) > .0001)
  const expected = hz * (.05 + plan.rays[0].seconds)
  assert.ok(Math.abs(first - expected) < 24, first + ' vs ' + expected)
  assert.deepEqual(play(511), heard)
  assert.equal(rms(play(512, true)), 0)
})

test('the Cavern worklet and offline kernel agree across native and converted clocks', () => {
  for (const hz of [44100, 48000, 96000]) {
    let Processor
    const scope = {
      sampleRate: hz, currentTime: 0,
      AudioWorkletProcessor: class { port = {} },
      registerProcessor: (_, type) => { Processor = type },
    }
    runInNewContext(cavern.cavernSource(), scope)
    const live = new Processor(), offline = cavern.cavernKernel(hz)
    const bell = cavern.device.presets.find(p => p.name === 'Bell foundry').patch
    const plan = cavern.circuit(bell, hz)
    for (const event of [{ plan, clear: false, tap: false }, { time: .003 }]) {
      live.port.onmessage({ data: event })
      offline.receive(event)
    }
    const input = Float32Array.from({ length: 4096 }, (_, i) => .1 * Math.cos(.05 * i))
    const expected = [new Float32Array(input.length), new Float32Array(input.length)]
    const actual = expected.map(side => side.slice())
    offline.process(input, undefined, ...expected, 0)
    for (let i = 0; i < input.length; i += 128) {
      scope.currentTime = i / hz
      live.process([[input.subarray(i, i + 128)]], [actual.map(side => side.subarray(i, i + 128))])
    }
    for (const [i, side] of actual.entries()) {
      assert.ok(rms(side) > .001)
      assert.deepEqual(side, expected[i])
    }
  }
})
