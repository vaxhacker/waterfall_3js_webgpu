import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { estimatedOutputMs, followSteadyPlayback, onsetSource } from './playback-soak.mjs'

test('a playback probe distinguishes a late ear, a missing attack and unavailable output time', () => {
  let Processor
  const readings = []
  const env = {
    currentFrame: 512, sampleRate: 48000,
    AudioWorkletProcessor: class { port = { postMessage: data => readings.push(Array.from(data)) } },
    registerProcessor(name, factory) { Processor = factory },
  }
  runInNewContext(onsetSource, env)
  const node = new Processor(), left = new Float32Array(128), right = new Float32Array(128)
  left[23] = .01
  assert.equal(node.process([[left, right]], [[left]]), true)
  env.currentFrame += 128
  right[18] = -.1
  assert.equal(node.process([[left, right]], [[left]]), false)
  const silent = new Processor()
  for (let i = 0; i < 94; i++) silent.process([[]], [[left]])
  const oneEar = new Processor()
  for (let i = 0; i < 95; i++) oneEar.process([[left]], [[left]])
  assert.deepEqual(readings, [[535, 658], [-1, -1], [663, -1]])
  assert.equal(estimatedOutputMs(48000, 48000, { contextTime: .75, performanceTime: 1000 }), 1250)
  assert.equal(estimatedOutputMs(120, 48000, {}), null)
  assert.equal(estimatedOutputMs(120, 48000, { contextTime: Infinity, performanceTime: 10 }), null)
  assert.equal(estimatedOutputMs(-1, 48000, { contextTime: .75, performanceTime: 1000 }), null)
})

const bundle = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { onSoundBreak, watchPlayback } from './src/sim/audio-lifecycle'
      export { noticeFailure } from './src/sim/audio-output'
      export { atAudioTime } from './src/sim/audio-nodes'
      export { createAcidBass } from './src/sim/synth-tone'
      export { acidPatterns } from './src/sim/acid-patterns'
      export { scheduleAhead, watchBlends, refillClock } from './src/sim/audio-playback'
      export { PulseClock } from './src/sim/pulse-clock'
    `,
  },
  bundle: true, write: false, format: 'iife', globalName: 'playback', target: 'es2022',
})
// The event log needs these two, which a bare context does not have.
const load = scope => runInNewContext(`${bundle.outputFiles[0].text}\nplayback`, Object.assign(scope, { Event, EventTarget }))
const settle = () => new Promise(resolve => setImmediate(resolve))

// Independently advance device time, display events and the coarse wall timer.
// Headless Chrome cannot produce an iOS interruption or a frozen output driver.
function fixture(scope = {}, stats) {
  const events = new EventTarget(), doc = new EventTarget(), ctx = new EventTarget()
  const counts = { analysers: 0, refill: 0, suspend: 0, resume: 0, retired: 0, settled: 0 }
  const timers = new Set(), markers = new Set(), soon = new Set()
  // The end of the graph. Analysers that hang from it read its last value,
  // after silence or, where it is stuck, after the same value all along.
  const output = {
    value: 0, stuck: false, probes: new Set(),
    connect(node) { this.probes.add(node) },
    disconnect(node) { assert.ok(this.probes.delete(node), 'Chrome refuses a second disconnect') },
  }
  const signal = (target, type) => target.dispatchEvent(new Event(type))
  const state = next => {
    ctx.state = next
    signal(ctx, 'statechange')
  }
  const hide = hidden => {
    doc.hidden = hidden
    signal(doc, 'visibilitychange')
  }
  events.setInterval = (callback, ms) => {
    assert.ok(ms >= 1000)
    timers.add(callback)
    return callback
  }
  events.setTimeout = (callback, ms) => {
    assert.equal(ms, 100)
    soon.add(callback)
    return callback
  }
  const poll = () => { for (const callback of timers) callback() }
  const wait = () => {
    for (const callback of soon) {
      soon.delete(callback)
      callback()
    }
  }
  Object.assign(ctx, {
    state: 'running', currentTime: 17, destination: {}, sinkId: '', playbackStats: stats,
    async suspend() { counts.suspend++; state('suspended') },
    async resume() { counts.resume++; state('running') },
    createAnalyser() {
      counts.analysers++
      return { fftSize: 0, getFloatTimeDomainData: (data) => data.fill(output.stuck ? output.value : 0).fill(output.value, -1) }
    },
    createConstantSource() {
      return {
        offset: { value: 1 },
        connect(output) { this.connected = output === ctx.destination },
        disconnect() { this.connected = false },
        start() { markers.add(this) },
        stop(at) {
          this.at = at
          if (at === undefined) markers.delete(this)
        },
      }
    },
  })
  const { onSoundBreak, watchPlayback, noticeFailure } = load({
    ...scope, window: events, document: doc, AbortController, clearInterval: id => timers.delete(id),
    clearTimeout: id => soon.delete(id),
  })
  noticeFailure(ctx)
  const start = () => watchPlayback({
    ctx, output, schedule: time => { assert.equal(time, ctx.currentTime); counts.refill++ }, retire: () => counts.retired++,
    settleBlend: () => counts.settled++,
  })
  const stop = start()
  return { start, ctx, counts, timers, markers, output, soon, state, signal, hide, poll, wait, stop, events, doc, onSoundBreak }
}

test('a loss before the first two-second poll counts from the audible start', () => {
  for (const duration of [0, 1]) {
    const hints = []
    let now = 1000000
    const stats = { totalDuration: duration, underrunEvents: 0, underrunDuration: 0 }
    const f = fixture({
      Date: class extends Date { static now() { return now } },
      localStorage: { setItem: (key, value) => hints.push([key, value]) },
    }, stats)
    now += 2000
    f.ctx.currentTime += 2
    Object.assign(stats, { totalDuration: duration + 2, underrunEvents: 1, underrunDuration: .15 })
    f.poll()
    assert.deepEqual(hints, [['cascade.sound-dropouts.v1', '1002000']])
    f.stop()
  }
})

function lossFixture() {
  const hints = []
  let now = 1_000_000
  const f = fixture({
    Date: class extends Date { static now() { return now } },
    localStorage: { setItem: (key, value) => hints.push([key, value]) },
  })
  const stats = { totalDuration: 1, underrunEvents: 0, underrunDuration: 0 }
  f.ctx.playbackStats = stats
  const poll = (loss = 0) => {
    now += 2000
    f.ctx.currentTime += 2
    stats.totalDuration += 2
    if (loss) stats.underrunEvents++
    stats.underrunDuration += loss
    f.poll()
  }
  poll()
  return { ...f, poll, stats, hints }
}

test('switching speakers starts a new dropout window, while focus and duplicate events keep it', () => {
  const { ctx, signal, events, poll, hints, stop } = lossFixture()
  poll(0.08)
  ctx.sinkId = 'phones'
  signal(ctx, 'sinkchange')
  poll(0.04)
  assert.equal(hints.length, 0, 'losses on the old speaker do not penalize the new one')
  poll(0.08)
  signal(events, 'focus')
  signal(ctx, 'sinkchange')
  poll(0.04)
  assert.equal(hints.length, 1, 'the same speaker still reports a sustained problem')
  stop()
})

test('a new speaker on a frozen clock gets one recovery after two fresh polls', async () => {
  const { ctx, counts, signal, poll, stop } = fixture()
  for (const [id, expected] of [['', 1], ['', 1], ['phones', 2], ['phones', 2], ['', 3]]) {
    ctx.sinkId = id
    const prior = counts.suspend
    signal(ctx, 'sinkchange')
    poll()
    await settle()
    assert.equal(counts.suspend, prior, 'a single reading never interrupts the output')
    poll()
    await settle()
    assert.equal(counts.suspend, expected)
    assert.equal(counts.resume, expected)
  }
  stop()
})

test('losses on opposite sides of a minute still count together', () => {
  const { poll, hints, stop } = lossFixture()
  for (let i = 0; i < 26; i++) poll()
  poll(0.096)
  for (let i = 0; i < 6; i++) poll()
  assert.equal(hints.length, 0)
  poll(0.048)
  assert.deepEqual(hints, [['cascade.sound-dropouts.v1', '1070000']])
  poll(0.048)
  assert.equal(hints.length, 1)
  stop()
})

test('expired losses and a reset device counter start clean', () => {
  const { poll, hints, stats, stop } = lossFixture()
  poll(0.096)
  for (let i = 0; i < 30; i++) poll()
  poll(0.048)
  assert.equal(hints.length, 0)
  stats.underrunDuration = 0
  poll()
  poll(0.096)
  assert.equal(hints.length, 0)
  poll(0.004)
  assert.equal(hints.length, 1)
  stop()
})

test('a fresh device reading starts a new minute even when its loss counter is higher', () => {
  const { poll, hints, stats, stop } = lossFixture()
  poll(0.04)
  // A new output has already missed some buffers when it first reports.
  stats.totalDuration = 0
  stats.underrunDuration = 0.2
  poll()
  assert.equal(hints.length, 0)
  poll(0.11)
  assert.equal(hints.length, 1)
  stop()
})

test('a short trip to another tab cannot change the next playback buffer', () => {
  const { poll, hide, stats, hints, stop } = lossFixture()
  hide(true)
  stats.underrunDuration += 0.25
  hide(false)
  poll()
  assert.equal(hints.length, 0)
  poll(0.1)
  assert.equal(hints.length, 1)
  stop()
})

test('a pull-only graph retires silent markers on the audio clock, including cancelled stops', () => {
  const { ctx, markers, stop } = fixture()
  const { atAudioTime } = load({})
  const fired = []
  // Reproduce WebKit before bug 320884. Unconnected sources never reach
  // their stop time, even on an explicit stop() after cancellation.
  const pull = now => {
    ctx.currentTime = now
    for (const marker of markers) {
      if (!marker.connected) continue
      assert.equal(marker.offset.value, 0)
      if (marker.at > now) continue
      markers.delete(marker)
      marker.onended()
      assert.equal(marker.connected, false)
      assert.equal(marker.onended, null)
    }
  }
  const done = atAudioTime(ctx, 18, () => fired.push('finished'))
  const cancel = atAudioTime(ctx, 19, () => fired.push('cancelled'))
  const [first, second] = markers
  assert.equal(first.connected, true)
  assert.equal(second.connected, true)
  // Simulate the delay between calling stop() and processing that quantum.
  second.stop = at => { second.at = at ?? ctx.currentTime }
  cancel()
  cancel()
  pull(17.5)
  assert.equal(markers.size, 1)
  assert.deepEqual(fired, [])
  pull(18)
  done()
  pull(20)
  assert.deepEqual(fired, ['finished'])
  assert.equal(markers.size, 0)
  stop()
})

test('a broken sound is announced once, after its decks are gone', () => {
  const { ctx, counts, output, poll, wait, stop, onSoundBreak } = fixture()
  const first = [], second = []
  // One listener that leaves during the announcement must not cost the next one its turn.
  const release = onSoundBreak(ctx, () => { first.push(counts.retired); release() })
  onSoundBreak(ctx, () => second.push(counts.retired))
  for (const value of [0, NaN, 0, NaN]) {
    ctx.currentTime += 2
    output.value = value
    poll()
    wait()
  }
  assert.deepEqual([first, second], [[1], [1, 2]])
  stop()
})

test('new decks replace a sound that is no longer a number, once it has been seen twice', () => {
  const { start, ctx, counts, output, soon, hide, poll: check, wait, stop, state } = fixture()
  const poll = () => {
    ctx.currentTime += 2
    check()
  }
  poll()
  assert.equal(soon.size, 0)
  // The last two are what Firefox's wave shapers make of it.
  for (const [i, value] of [NaN, Infinity, 0.2345, -0.2345].entries()) {
    output.value = value
    output.stuck = i > 1
    poll()
    assert.equal(counts.retired, i, 'one reading proves nothing')
    wait()
    assert.equal(counts.retired, i + 1)
    output.value = 0
    poll()
    wait()
    assert.equal(counts.retired, i + 1)
  }
  // A sound that rests near zero, and one that only ends on such a value.
  for (const [value, stuck] of [[0.005, true], [0.2345, false]]) {
    Object.assign(output, { value, stuck })
    poll()
    assert.equal(soon.size, 0)
  }
  // It comes and goes, or the page is hidden and could not open new decks.
  output.value = NaN
  poll()
  output.value = 0.5
  wait()
  output.value = NaN
  hide(true)
  poll()
  assert.equal(soon.size, 0)
  hide(false)
  poll()
  assert.deepEqual([counts.retired, soon.size, output.probes.size], [4, 1, 1])
  stop()
  stop()
  assert.deepEqual([counts.retired, soon.size, output.probes.size], [4, 0, 0], 'a muted sound reads nothing')
  start()()
  assert.equal(counts.analysers, 1, 'Chrome would keep each new one for good')
  state('closed')
  assert.equal(counts.retired, 4)
})

test('a blocked resume waits for a real lifecycle change and leaves frozen or closed pages alone', async () => {
  const { ctx, counts, timers, markers, state, signal, hide, poll, stop, events, doc } = fixture()
  const allowed = ctx.resume
  ctx.resume = async () => { counts.resume++; throw Error('gesture required') }
  state('interrupted')
  await settle()
  for (let i = 0; i < 1000; i++) {
    state('interrupted')
    poll()
  }
  assert.equal(counts.resume, 1)
  ctx.resume = allowed
  signal(doc, 'freeze')
  signal(ctx, 'sinkchange')
  signal(events, 'focus')
  assert.equal(counts.resume, 1)
  signal(doc, 'resume')
  await settle()
  assert.equal(counts.resume, 2)
  assert.equal(ctx.state, 'running')
  signal(events, 'pagehide')
  state('suspended')
  signal(events, 'focus')
  assert.equal(counts.resume, 2)
  signal(events, 'pageshow')
  await settle()
  assert.equal(counts.resume, 3)
  hide(true)
  assert.equal(markers.size, 1)
  state('closed')
  signal(events, 'pageshow')
  stop()
  assert.equal(counts.retired, 1)
  assert.equal(counts.resume, 3)
  assert.equal(timers.size + markers.size, 0)
})

test('a replacement output can play on wake before the next two-second poll', async () => {
  const { ctx, counts, state, signal, hide, stop, events, doc } = fixture()
  for (const wake of [
    () => signal(ctx, 'sinkchange'), () => signal(events, 'focus'),
    () => { hide(true); hide(false) },
    () => { signal(doc, 'freeze'); signal(events, 'focus'); signal(doc, 'resume') },
  ]) {
    signal(ctx, 'error')
    state('suspended')
    const before = counts.resume
    wake()
    await settle()
    assert.equal(ctx.state, 'running')
    assert.equal(counts.resume, before + 1)
  }
  stop()
  signal(ctx, 'error')
  state('suspended')
  signal(ctx, 'sinkchange')
  await settle()
  assert.equal(ctx.state, 'suspended')
})

test('wake events cannot age out a slow device or reopen it after a freeze', async () => {
  const { ctx, counts, state, signal, poll, stop, events, doc } = fixture()
  let finish
  ctx.suspend = () => {
    counts.suspend++
    return new Promise(resolve => { finish = resolve })
  }
  signal(ctx, 'error')
  state('suspended')
  for (let i = 0; i < 100; i++) signal(events, 'focus')
  assert.equal(counts.suspend, 1)
  for (let i = 0; i < 4; i++) poll()
  assert.equal(counts.suspend, 1)
  signal(doc, 'freeze')
  signal(ctx, 'sinkchange')
  finish()
  await settle()
  assert.equal(counts.suspend, 1)
  assert.equal(counts.resume, 0)
  stop()
})

test('sound comes back on focus after a call whose end iOS does not announce', async () => {
  const { ctx, counts, state, signal, stop, events } = fixture()
  const allowed = ctx.resume
  // WebKit keeps this promise open until the sound runs again.
  ctx.resume = () => { counts.resume++; return new Promise(() => {}) }
  state('interrupted')
  signal(events, 'focus')
  await settle()
  assert.equal(counts.resume, 1, 'one request while the call lasts')
  ctx.resume = allowed
  state('suspended')
  await settle()
  assert.equal(counts.resume, 1, 'another app may still be playing')
  signal(events, 'focus')
  await settle()
  assert.equal(counts.resume, 2)
  assert.equal(ctx.state, 'running')
  stop()
})

test('a late resume rejection cannot clear a newer request for the same clock', async () => {
  const { ctx, counts, state, signal, events, stop } = fixture()
  const requests = []
  ctx.resume = () => {
    counts.resume++
    return new Promise((_, reject) => requests.push(reject))
  }
  state('interrupted')
  state('suspended')
  signal(events, 'focus')
  assert.equal(counts.resume, 2)
  requests[0](Error('old request refused'))
  await settle()
  signal(events, 'focus')
  assert.equal(counts.resume, 2)
  requests[1](Error('new request refused'))
  await settle()
  signal(events, 'focus')
  assert.equal(counts.resume, 3)
  stop()
})

test('a healthy clock never restarts over 24 hours, a frozen one gets one recovery per stall', async () => {
  const { ctx, counts, poll, stop } = fixture()
  for (let i = 0; i < 43200; i++) {
    ctx.currentTime += 2
    poll()
  }
  assert.equal(counts.suspend + counts.resume, 0)
  for (let i = 1; i <= 2; i++) {
    poll()
    assert.equal(counts.suspend, i - 1)
    poll()
    await settle()
    for (let n = 0; n < 10000; n++) poll()
    assert.equal(counts.suspend, i)
    assert.equal(counts.resume, i)
    ctx.currentTime += 1
    poll()
  }
  stop()
})

test('a resumed device that reports running but never advances still gets one clock reset', async () => {
  const { ctx, counts, state, poll, stop } = fixture()
  state('interrupted')
  await settle()
  assert.equal(ctx.state, 'running')
  assert.equal(counts.resume, 1)
  poll()
  assert.equal(counts.suspend, 0)
  poll()
  await settle()
  assert.equal(counts.suspend, 1)
  assert.equal(counts.resume, 2)
  for (let i = 0; i < 100; i++) poll()
  await settle()
  assert.equal(counts.suspend, 1, 'the same stall cannot keep cycling the device')
  stop()
})

test('a late suspension cannot revive a paused, muted or discarded output', async () => {
  const { ctx, counts, timers, poll, stop, state, signal, events } = fixture()
  let finish
  ctx.suspend = () => new Promise(resolve => { finish = resolve })
  poll()
  poll()
  stop()
  state('suspended')
  finish()
  await settle()
  signal(events, 'focus')
  assert.equal(counts.resume, 0)
  assert.equal(timers.size, 0)
})

test('hidden refill keeps one pending marker and tears down on interruption or disposal', async () => {
  const { ctx, counts, markers, state, hide, stop } = fixture()
  hide(true)
  for (let i = 0; i < 36000; i++) {
    assert.equal(markers.size, 1)
    const [marker] = markers
    markers.delete(marker)
    assert.equal(marker.connected, true)
    assert.equal(marker.offset.value, 0)
    assert.ok(marker.at > ctx.currentTime && marker.at < ctx.currentTime + 0.22)
    ctx.currentTime = marker.at
    marker.onended()
    assert.equal(marker.connected, false)
  }
  assert.equal(counts.refill, 36002)
  // A stopped blend is looked at each time, and never while someone watches.
  assert.equal(counts.settled, 36001)
  state('interrupted')
  assert.equal(markers.size + counts.resume, 0)
  hide(false)
  await settle()
  assert.equal(counts.resume, 1)
  hide(true)
  stop()
  assert.equal(markers.size, 0)
})

test('a frozen clock does no repeated work and a failed deck cannot starve its partner', () => {
  const timers = new Set(), ctx = Object.assign(new EventTarget(), { state: 'running', currentTime: 1 })
  const { refillClock } = load({
    window: { setInterval(fn, ms) { assert.equal(ms, 40); timers.add(fn); return fn } },
    clearInterval: id => timers.delete(id),
  })
  const add = refillClock(ctx), times = []
  const one = add(() => { throw Error('bad cue') })
  const two = add(time => times.push(time))
  const poll = () => { for (const timer of timers) timer() }
  for (let i = 0; i < 1000; i++) poll()
  one()
  ctx.currentTime += .04
  poll()
  assert.deepEqual(times, [1, 1.04])
  two()
  assert.equal(timers.size, 0)
})

test('single-scene frames skip browser statistics except when finishing a blend', () => {
  const { watchBlends } = load({})
  let reads = 0
  const ctx = { currentTime: 1, get playbackStats() { reads++; throw Error('statistics unavailable') } }
  const check = watchBlends(ctx)
  for (let i = 0; i < 1000; i++) check(false, i)
  assert.equal(reads, 0)
  assert.equal(check(true, 1000), false)
  for (let i = 1001; i < 2000; i++) check(false, i)
  assert.equal(reads, 2)
})

test('a batched audio clock catching up on slow frames never shortens a healthy blend', () => {
  const { watchBlends } = load({})
  // An 80 ms output clock, alternating between a 40 ms frame and a busy 280 ms one.
  // Both clocks have advanced by exactly 320 ms after each pair.
  const ctx = { currentTime: 0 }
  const check = watchBlends(ctx)
  for (let now = 0; now < 3200; now += 320) {
    ctx.currentTime = now / 1000
    assert.equal(check(true, now), false)
    assert.equal(check(true, now + 40), false)
  }
  ctx.currentTime = 3.2
  assert.equal(check(true, 3200), false)
  assert.equal(check(true, 3400), false)
  assert.equal(check(true, 3480), true, 'a genuine clock stall still counts')
})

test('a blend counts fresh losses after the device resets its playback statistics', () => {
  const { watchBlends } = load({})
  const stats = { totalDuration: 3600, underrunEvents: 10, underrunDuration: 2 }
  const ctx = { currentTime: 3600, playbackStats: stats }
  const check = watchBlends(ctx)
  assert.equal(check(true, 0), false)
  ctx.currentTime += 0.4
  Object.assign(stats, { totalDuration: 0.4, underrunEvents: 1, underrunDuration: 0.02 })
  assert.equal(check(true, 400), false)
  ctx.currentTime += 0.4
  Object.assign(stats, { totalDuration: 0.8, underrunEvents: 4, underrunDuration: 0.26 })
  assert.equal(check(true, 800), true)
})

test('128 BPM stays on the sixteenth grid overnight and skips elapsed pairs on a long wake', () => {
  const { PulseClock, scheduleAhead } = load({})
  const clock = new PulseClock()
  const tick = 15 / 128
  let index = 0
  clock.resume(0, 0.008)
  const play = ({ step, time }) => {
    assert.equal(step, index++)
    assert.ok(Math.abs(time - (0.008 + step * tick)) < 1e-7)
  }
  for (let i = 0; i < 8 * 3600 * 10; i++) {
    const t = i / 10
    clock.schedule(t, t + 0.008 + scheduleAhead, tick, 0, play)
  }
  assert.equal(index, 245762)
  const wake = 24 * 3600
  const resumed = []
  clock.schedule(wake, wake + scheduleAhead, tick, 0, point => resumed.push(point.step))
  assert.deepEqual(resumed, [737280, 737281])
})

test('Acid bass releases expired notes without animation frames', () => {
  let peak = 0
  class MeasuredSet extends Set {
    add(item) {
      super.add(item)
      if (item.gate && item.shape) {
        assert.ok(Number.isFinite(item.end), 'the gate closes at a finite audio time')
        peak = Math.max(peak, this.size)
      }
      return this
    }
  }
  const { createAcidBass, acidPatterns } = load({ Set: MeasuredSet })
  const param = {
    setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
    setValueCurveAtTime() {}, cancelScheduledValues() {},
  }
  const node = () => ({
    gain: param, detune: param, frequency: param, Q: {}, start() {}, stop() {}, connect: dest => dest,
  })
  const ctx = { currentTime: 0, sampleRate: 48000, createOscillator: node, createWaveShaper: node }
  const acid = createAcidBass({ ctx, gain: node, filter: node }, node())
  const patch = {
    audioRoot: 110, audioSynthLength: 1, audioSynthTone: 900, audioSynthPeak: 1, audioSynthSweep: 42,
    audioSynthTune: 0, audioSynthWow: 0, audioSynthFM: 0, audioSynthWave: 0,
  }
  for (let i = 0; i < 4096; i++) {
    ctx.currentTime = i * 0.125
    acid.strike(patch, acidPatterns[0], [0, 0, 0.6, 1], ctx.currentTime + 0.2, 0.125)
  }
  assert.ok(peak >= 2 && peak <= 3, `retained ${peak} gates`)
})

function progressFixture() {
  const lines = []
  const page = { exposeFunction(name, callback) { this[name] = callback } }
  const run = (read, timeoutMs) => followSteadyPlayback(page, 600, read, { timeoutMs, log: line => lines.push(line) })
  return { lines, run, page }
}

test('steady playback reports advancing audio samples and keeps the original result', async () => {
  const { lines, page, run } = progressFixture()
  const first = { seconds: 29.752, scheduled: 256, skipped: 0, underruns: 0, lossMs: 0 }
  const second = { seconds: 59.5, scheduled: 470, skipped: 1, underruns: 2, lossMs: 12.25 }
  const result = [first, second, { ...second, seconds: 89.5, underruns: null, lossMs: null }]
  assert.equal(await run(async () => {
    for (const reading of result) page.reportPlayback(reading)
    return result
  }), result)
  page.reportPlayback({ ...first, seconds: 120 })
  assert.deepEqual(lines, [
    'Playback progress 29.8 / 600 s · 256 scheduled, 0 skipped · 0 underruns, 0.0 ms lost',
    'Playback progress 59.5 / 600 s · 470 scheduled, 1 skipped · 2 underruns, 12.3 ms lost',
    'Playback progress 89.5 / 600 s · 470 scheduled, 1 skipped · device counters unavailable',
  ])
})

test('a stuck page or frozen audio clock fails with its last position', async () => {
  for (const seconds of [0, 30]) {
    const { lines, page, run } = progressFixture()
    await assert.rejects(run(() => {
      for (const position of [seconds, seconds, seconds - 1, NaN, Infinity]) {
        page.reportPlayback({ seconds: position, scheduled: 40, skipped: 0, underruns: null, lossMs: null })
      }
      return new Promise(() => {})
    }, 10), error => error.message.endsWith(`Last audio position ${seconds}.0 / 600 s`))
    assert.equal(lines.length, seconds ? 1 : 0)
  }
})

test('a browser error fails steady playback immediately and leaves no live timer', async () => {
  const { lines, page, run } = progressFixture()
  const failure = new Error('Lost the playback context')
  await assert.rejects(run(async () => { throw failure }), error => error === failure)
  page.reportPlayback({ seconds: 10, underruns: null, lossMs: null })
  assert.deepEqual(lines, [])
})

test('a late browser binding cannot launch playback after its deadline', async () => {
  const { page, run } = progressFixture()
  let finish
  let started = false
  page.exposeFunction = () => new Promise(resolve => { finish = resolve })
  await assert.rejects(run(() => { started = true }, 10), /No new playback samples/)
  finish()
  await settle()
  assert.equal(started, false)
})
