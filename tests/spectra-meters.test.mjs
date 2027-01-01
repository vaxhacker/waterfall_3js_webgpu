import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const bundle = await build({
  stdin: { contents: `
    export * from './packages/waterfall-core/src/audio/meter-kernel'
    export * from './packages/waterfall-core/src/audio/meter-session'
    export * from './packages/waterfall-core/src/sim/meter-tap'
  `, resolveDir: process.cwd() },
  format: 'esm', target: 'es2022', bundle: true, minify: true, write: false,
})
const { meterKernel, meterPlan, meterSource, MeterSession, previewWeight, observeMeter, measureSpectra, maxTrail, voiced } =
  await import('data:text/javascript;base64,' + Buffer.from(bundle.outputFiles[0].contents).toString('base64'))

const options = { peak:'truePeak', average:'rms', aes17:false, gate:10, psr:'TP 3s',
  hold:1.5, fallout:20, latch:false, dialogue:'Off', matrix:'L/R', weight:'Flat', integration:300 }
const close = (x, y, tol = .02) => assert.ok(Math.abs(x - y) < tol, `${x} vs ${y}`)
function source(rate = 48000, edits = {}) {
  const config = { ...options, ...edits }, session = new MeterSession()
  let active = true, speech = false, frames = 0
  const read = meterKernel(rate, meterPlan(rate, config), block => {
    frames += block.frames
    session.push(block, config, active, speech)
  })
  function tone(seconds, db, ratio = 1, hz = 1000, phase = 0) {
    const n = Math.round(rate * seconds)
    const a = Float32Array.from({ length:n }, (_, i) => 10 ** (db / 20) * Math.sin(i * 2 * Math.PI * hz / rate + phase))
    const b = a.map(x => ratio * x)
    for (let i = 0; i < n; i += 127) read(a.subarray(i, i + 127), b.subarray(i, i + 127))
  }
  return { session, tone, read, config, get frames() { return frames },
    pause(value) { active = !value }, mark(value) { speech = value } }
}

test('Spectrascope measures sine RMS, channels, K loudness and PSR at multiple rates across uneven quanta', () => {
  for (const rate of [22050, 44100, 48000, 96000]) {
    const { session:s, tone } = source(rate)
    tone(.35, -20)
    assert.equal(s.latest.integrated, -Infinity)
    tone(.05, -20)
    close(s.latest.integrated, -20, .12)
    assert.ok(Number.isNaN(s.current.overallShort))
    tone(2.6, -20)
    close(s.latest.short, -20, .12)
    close(s.latest.plr, 0, .12)
    close(s.latest.psr, 0, .12)
    close(s.current.correlation, 1)
    close(s.current.overallShort, -23.0103)
    close(s.current.overall, -23.0103)
    close(s.current.ears[0].crest, 3.01)
    close(s.current.ears[0].tp, -20)
    assert.equal(s.current.time, 3)
    assert.equal(s.latest.open, true)
  }
})
test('true peak reconstructs quarter-rate intersample peaks and rejects silent channels', () => {
  const { session:s, tone } = source()
  tone(1, 0, 0, 12000, Math.PI / 4)
  close(s.current.ears[0].sp, -3.01)
  close(s.current.ears[0].tp, 0)
  assert.equal(s.current.ears[1].peak, -Infinity)
  assert.equal(s.current.balance, -1)
  assert.ok(Number.isNaN(s.current.correlation))
  close(s.current.overall, -6.02)
})
test('a silent meter drains the intersample tail and restarts cleanly on each channel', () => {
  const size = 2400, left = new Float32Array(6 * size), right = new Float32Array(left.length)
  left[size - 1] = 1
  right[2 * size - 1] = -.5
  left[4 * size - 1] = .125
  const blocks = []
  const read = meterKernel(48000, meterPlan(48000, options), block => blocks.push(structuredClone(block)))
  for (let i = 0; i < left.length; i += 128) read(left.subarray(i, i + 128), right.subarray(i, i + 128))
  const tail = blocks[1].ears[0].truePeak
  assert.ok(tail > .8 && tail < 1)
  assert.deepEqual(blocks.map(b => b.rawPeak), [1, .5, 0, .125, 0, 0])
  assert.deepEqual(blocks.map(b => b.ears[0].truePeak), [1, tail, 0, .125, tail / 8, 0])
  assert.deepEqual(blocks.map(b => b.ears[1].truePeak), [0, .5, tail / 2, 0, 0, 0])
  assert.deepEqual(blocks.map(b => b.rawTrue), [1, tail, tail / 2, .125, tail / 8, 0])
})
test('Mono measures a single folded signal and reports two independent ears', () => {
  const rate = 22050, left = new Float32Array(4410), right = new Float32Array(left.length)
  left[0] = 1
  right[0] = -1
  left[1102] = .75
  right[2204] = -.25
  const fold = left.map((x, i) => (x + right[i]) * .5)
  for (const weight of ['Flat', 'A', 'C', 'K']) {
    const plan = meterPlan(rate, { ...options, matrix:'Mono', weight })
    const b = plan.k[0].b, gain = b[0]
    let reads = 0
    Object.defineProperty(b, 0, { get() { reads++; return gain } })
    const actual = [], expected = []
    const mono = meterKernel(rate, plan, block => actual.push(structuredClone(block)))
    const stereo = meterKernel(rate, meterPlan(rate, { ...options, weight }), block => {
      const copy = structuredClone(block)
      copy.powerK *= .5
      expected.push(copy)
    })
    for (let i = 0; i < left.length; i += 127) {
      mono(left.subarray(i, i + 127), right.subarray(i, i + 127))
      const part = fold.subarray(i, i + 127)
      stereo(part, part)
    }
    assert.equal(actual.length, 4)
    assert.notEqual(actual[0].ears[0], actual[0].ears[1])
    assert.deepEqual(actual, expected)
    assert.equal(reads, 1, 'one K-weighting filter initialized for the folded channel')
  }
})
test('channel transform, AES17, mono power and weighting do not contaminate programme loudness', () => {
  for (const [matrix, gain] of [['M/S',0],['M−3/S',-3.01],['M−6/S',-6.02],['Mono',0]]) {
    const { session:s, tone } = source(48000, { matrix, aes17:true })
    tone(1, -12)
    close(s.current.ears[0].rms, -12 + gain)
    close(s.latest.integrated, matrix === 'Mono' ? -15 : -12, .06)
    if (matrix !== 'Mono') assert.equal(s.current.ears[1].peak, -Infinity)
  }
  const { session:s, tone } = source(48000, { matrix:'M/S' })
  tone(1, -12, -1)
  assert.equal(s.current.ears[0].peak, -Infinity)
  close(s.current.ears[1].sp, -12)
  close(s.current.correlation, -1)
  const lu = []
  for (const weight of ['Flat','A','C','K']) {
    const { session:s, tone } = source(48000, { weight })
    tone(1, -18, 1, 100)
    lu.push(s.latest.integrated)
    if (weight === 'A') close(s.current.ears[0].rms, -40.15, .15)
    if (weight === 'C') close(s.current.ears[0].rms, -21.31, .15)
  }
  assert.equal(new Set(lu).size, 1)
})
test('the two gates reject silence and quiet beds while unweighted RMS includes them', () => {
  const { session:s, tone } = source()
  tone(1, -Infinity)
  assert.equal(s.latest.open, false)
  assert.equal(s.latest.integrated, -Infinity)
  tone(4, -20)
  tone(3, -52)
  close(s.latest.integrated, -20, .5)
  assert.ok(s.current.overall < -26)
  assert.equal(s.latest.open, false)
  assert.ok(s.latest.gate > -35)
})
test('Tech 3342 stepped levels give the expected range and distribution over the complete session', () => {
  const { session:s, tone } = source(32000)
  tone(20, -20)
  tone(20, -30)
  close(s.latest.range, 10, 1)
  assert.equal(s.distribution().reduce((a, b) => a + b), 371)
  assert.equal(s.loud.length, 800)
})
test('range follows the surviving short-term blocks when a louder passage raises the gate', () => {
  const { session:s, tone } = source()
  const count = () => s.distribution().reduce((sum, n) => sum + n)
  tone(3, -60)
  assert.equal(count(), 1)
  assert.ok(Number.isNaN(s.latest.range))
  tone(.1, -45)
  assert.equal(count(), 2)
  assert.ok(s.latest.range > 2)
  tone(.1, 0)
  assert.equal(count(), 1)
  assert.ok(Number.isNaN(s.latest.range))
  tone(.1, 0)
  assert.equal(count(), 2)
  close(s.latest.range, 3.01, .05)
})

test('clearing peak holds while paused refreshes both ears without changing the measured signal or frozen frames', () => {
  const { session:s, tone } = source(48000, { latch:true })
  s.clearPeaks()
  assert.equal(s.current, undefined)
  tone(.5, 0, .5)
  tone(.2, -40, .5)
  const frame = s.current, loud = s.latest, length = s.history.length
  const before = structuredClone(frame)
  s.clearPeaks()
  assert.deepEqual(frame, before)
  assert.equal(s.current.time, frame.time)
  assert.equal(s.history.length, length)
  assert.equal(s.latest, loud)
  for (const [i, ear] of s.current.ears.entries()) {
    assert.ok(frame.ears[i].held > ear.peak + 30)
    assert.deepEqual(ear, { ...frame.ears[i], held:-Infinity, bar:ear.peak, maxPeak:-Infinity, maxMean:-Infinity })
  }
  tone(.05, -40, .5)
  for (const ear of s.current.ears) {
    close(ear.held, ear.peak)
    close(ear.maxPeak, ear.peak)
    close(ear.maxMean, ear.mean)
  }
})

test('RMS, VU, PPM ballistics, peak latch, independent timers and manual dialogue', () => {
  const { session:s, tone, pause, mark, config, read } = source(48000, { average:'vu', dialogue:'Mark', latch:true })
  mark(true)
  tone(1, -18)
  close(s.current.ears[0].mean, -18, .03)
  close(s.latest.dialogue, -18, .05)
  mark(false)
  pause(true)
  tone(2, -50)
  close(s.current.ears[0].held, -18, .03)
  assert.equal(s.latest.time, 1)
  assert.equal(s.current.time, 3)
  assert.ok(s.current.ears[0].span > 30)
  s.clearPeaks()
  pause(false)
  tone(.1, -50)
  assert.ok(s.current.ears[0].held < -49)
  s.clearLevels()
  assert.equal(s.current, undefined)
  assert.equal(s.latest.time, 1.1)
  s.clearLoudness()
  assert.equal(s.latest, undefined)
  const pulse = new Float32Array(2400)
  pulse[1] = 1
  config.peak = 'ppm1'
  read(pulse, pulse)
  const fast = s.current.ears[0].peak
  const slow = source(48000, { peak:'ppm2' })
  slow.read(pulse, pulse)
  assert.ok(fast < -20 && fast > slow.session.current.ears[0].peak)
  assert.equal(voiced(new Float32Array(400)), false)
  assert.equal(voiced(Float32Array.from({ length:400 }, (_, i) => .1 * Math.sin(i * Math.PI / 20))), true)
})
test('history caps at 120 seconds while the counters and integrated readings continue', () => {
  const s = new MeterSession()
  const ear = { min:0, max:0, power:0, sample:0, truePeak:0, ppm1:0, ppm2:0, rms:0, vu:0 }
  const frame = { frames:2400, powerK:0, rawPeak:0, rawTrue:0, ll:0, rr:0, lr:0,
    ears:[ear, ear], scope:new Float32Array(2), voice:new Float32Array(400) }
  for (let i = 0; i < 2410; i++) s.push(frame, options)
  for (const h of [s.history, s.loud]) {
    assert.equal(h.length, 2400)
    assert.equal(h[0].time, .55)
    assert.equal(h.at(-1).time, 120.5)
  }
})
test('the live scope keeps one level frame while its loudness and three-second windows keep running', () => {
  const session = new MeterSession('current')
  const config = { ...options }
  const ear = { min:0, max:1, power:24, sample:1, truePeak:1, ppm1:0, ppm2:0, rms:.1, vu:.01 }
  const block = { frames:2400, powerK:48, rawPeak:1, rawTrue:1, ll:24, rr:24, lr:24,
    ears:[ear, ear], scope:new Float32Array(2), voice:new Float32Array(400) }
  session.push(block, config)
  const held = session.current
  // The worklet can reuse the block. Switching to VU needs the original VU
  // readings for the whole window, even if RMS was on screen at that time.
  ear.rms = .5
  ear.vu = .1
  for (let i = 1; i < 59; i++) session.push(block, config)
  config.average = 'vu'
  session.push(block, config)
  assert.equal(session.history.length, 1)
  assert.equal(session.loud.length, 60)
  assert.equal(session.current.time, 3)
  close(held.ears[0].rms, -20)
  close(session.current.ears[0].span, 20)
  close(session.current.overallShort, -20)
  assert.equal(session.latest.dialogue, -Infinity)
  config.dialogue = 'Mark'
  for (let i = 0; i < 4; i++) session.push(block, config, true, true)
  close(session.current.ears[0].span, 0)
  close(session.latest.dialogue, session.latest.integrated)
  session.clearLoudness()
  session.push(block, config)
  assert.equal(session.latest.dialogue, -Infinity)
  assert.equal(session.loud.length, 1)
})
test('minified input-only worklet posts complete blocks and shuts down cleanly', () => {
  let Processor
  const messages = []
  runInNewContext(meterSource(), {
    sampleRate:48000, registerProcessor(name, ctor) { assert.equal(name, 'waterfall-meter'); Processor = ctor },
    AudioWorkletProcessor:class { port = { postMessage(value) { messages.push(structuredClone(value)) } } },
  })
  const unit = new Processor({ processorOptions:meterPlan(48000, options) })
  const a = new Float32Array(128).fill(.4)
  for (let i = 0; i < 38; i++) unit.process([[a]])
  assert.equal(messages.length, 2)
  assert.equal(messages[0].frames, 2400)
  close(messages[0].ears[1].sample, .4)
  unit.port.onmessage()
  assert.equal(unit.process([[a]]), false)
  assert.ok(a.every(x => x === Math.fround(.4)))
})
test('closing while a module loads leaves the graph alone and the speaker preview restores only its own route', async () => {
  const links = new Set(), destination = {}, capture = {}
  function node() {
    const connections = new Set()
    return { gain:{}, connect(target) { connections.add(target); return target }, disconnect() { connections.clear() } }
  }
  const ctx = { audioWorklet:{ addModule:async () => {} }, createGain:node, createIIRFilter:node, destination, sampleRate:48000 }
  const output = { context:ctx, connect(n) { links.add(n) }, disconnect(n) { assert.ok(links.delete(n)) } }
  output.connect(destination)
  output.connect(capture)
  observeMeter(output, options, assert.fail, assert.fail)()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(links.size, 2)
  const stop = previewWeight(output, 'C')
  assert.ok(links.has(capture) && !links.has(destination))
  stop()
  stop()
  assert.deepEqual(links, new Set([capture, destination]))
})

test('absolute timing at 22.05 kHz, non-finite input, silence after energy and balance', () => {
  const track = source(22050)
  track.tone(1,-12,.5)
  assert.equal(track.frames,22050)
  close(track.session.current.delta,-6.0206)
  close(track.session.current.balance,-.6)
  track.tone(1,-Infinity)
  assert.equal(track.session.current.ears[0].rms,-Infinity)
  assert.equal(track.session.current.ears[0].held > -13,true)
  track.read(new Float32Array(22050).fill(NaN),new Float32Array(22050).fill(Infinity))
  assert.equal(track.session.current.ears[0].peak,-Infinity)
  assert.equal(track.session.current.ears[0].held < -30,true)
  track.tone(1,-12)
  close(track.session.current.ears[0].rms,-15.0103)
})

test('all four PSR methods distinguish a three-second window from slow peak decay', () => {
  const sessions = ['TP 3s','SP 3s','TP decay','SP decay'].map(psr => source(32000,{ psr }))
  for (const s of sessions) {
    // Fade both edges. A hard amplitude step has its own intersample
    // overshoot and would dominate the slow detector for several seconds.
    const signal = Float32Array.from({ length:144000 }, (_, i) => {
      const db = -32 + 26 * Math.min(1,i/500,Math.max(0,(16000-i)/500))
      return Math.sin(Math.PI/4+i*Math.PI/2) * 10 ** (db/20)
    })
    s.read(signal,signal)
  }
  const [tp,sp,td,sd] = sessions.map(s => s.session.latest.psr)
  assert.ok(td > tp+20 && sd > sp+20)
  close(tp-sp,3.01,.12)
  close(td-sd,3.01,.12)
})

test('one tap supplies peaks, loudness and bounded stereo trails while held readings stay fixed', async t => {
  const ctx = { state:'running', sampleRate:48000, audioWorklet:{ addModule:async () => {} } }
  let node
  const tap = { context:ctx, connect(value) { node = value }, disconnect(value) {
    assert.equal(value, node)
    node = undefined
  } }
  const previous = globalThis.AudioWorkletNode
  t.after(() => {
    if (previous) globalThis.AudioWorkletNode = previous
    else delete globalThis.AudioWorkletNode
  })
  globalThis.AudioWorkletNode = class {
    port = { postMessage() {}, close() {} }
    constructor(context, name, options) {
      assert.equal(context, ctx)
      assert.equal(name, 'waterfall-meter')
      assert.equal(options.numberOfOutputs, 0)
      this.plan = options.processorOptions
    }
  }
  const pass = measureSpectra(tap)
  await new Promise(resolve => setImmediate(resolve))
  const read = meterKernel(48000, node.plan, block => node.port.onmessage({ data:structuredClone(block) }))
  const tone = Float32Array.from({ length:48000 }, (_, i) => .1 * Math.sin(2 * Math.PI * i / 48))
  for (let i = 0; i < 4; i++) read(tone,tone)
  const held = pass.reading(true)
  assert.equal(held.trail.length, maxTrail * 20)
  const first = held.trail[0]
  close(held.levels.ears[0].tp, -20)
  close(held.loud.at(-1).integrated, -20, .12)
  pass.options.hold = 0
  const silence = new Float32Array(48000)
  for (let i = 0; i < 3; i++) read(silence,silence)
  const live = pass.reading()
  assert.equal(live.levels.time, 7)
  assert.equal(live.trail.length, maxTrail * 20)
  assert.notEqual(live.trail[0], first)
  assert.ok(live.levels.ears[0].held < -60)
  assert.equal(held.trail[0], first)
  assert.equal(held.levels.time, 4)
  assert.equal(held.loud.at(-1).time, 4)
  pass.close()
  assert.equal(node, undefined)
})
