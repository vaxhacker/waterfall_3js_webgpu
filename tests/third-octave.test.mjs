import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['packages/waterfall-core/src/audio/third-octave.ts'], bundle: true, write: false, format: 'esm', target: 'es2022', minify: true,
})
const { octaveBank, octaveCentres, octaveSource, octaveName, octaveWeight } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const rate = 48000
const prefs = { selective: true, peak: false, seconds: .05, split: false, hold: -1 }
const tone = (hz, length = 24000) => Float32Array.from({ length }, (_, i) => Math.sin(2 * Math.PI * hz * i / rate))
const db = x => 20 * Math.log10(x)
const near = (x, y, delta) => assert.ok(Math.abs(x - y) < delta, `${x} differs from ${y} by more than ${delta}`)

test('Both Butterworth orders have unity centre gain and half power at each edge', () => {
  for (const selective of [true, false]) {
    function powerAt(hz) {
      const bank = octaveBank(rate, [1000], { ...prefs, selective })
      const right = tone(hz)
      bank.process(new Float32Array(right.length), right)
      return db(bank.levels[0])
    }
    near(powerAt(1000), -3.01, .03)
    near(powerAt(1000 * 10 ** .05), -6.02, .04)
    near(powerAt(1000 / 10 ** .05), -6.02, .04)
    const adjacent = powerAt(1000 * 10 ** .1)
    assert.ok(selective ? adjacent < -20 : adjacent > -11, adjacent)
  }
})

test('Peak hold, reset and decay run on the audio clock, including after input disconnects', () => {
  for (const hold of [-1, .1, 0]) {
    const bank = octaveBank(rate, [1000], { ...prefs, peak: true, hold })
    bank.process(tone(1000))
    near(db(bank.levels[0]), 0, .08)
    // Infinite hold also catches the startup overshoot of a sixth-order
    // bandpass. Clear it before measuring a second half of the steady tone.
    if (hold < 0) assert.ok(bank.levels[1] > 1)
    bank.clear()
    bank.process(tone(1000))
    const held = bank.levels[1]
    if (hold) near(db(held), 0, .08)
    else assert.equal(held, 0)
    bank.process(undefined, undefined, rate)
    assert.ok(bank.levels[0] < .0001)
    if (hold < 0) assert.ok(bank.levels[1] >= held)
    else assert.ok(bank.levels[1] < .001)
    bank.clear()
    assert.equal(bank.levels[1], 0)
  }
})

test('Split slows bass response while leaving 1 kHz alone, and weights stay calibrated', () => {
  function sample(hz, split) {
    const bank = octaveBank(rate, [hz], { ...prefs, split })
    bank.process(tone(hz, 4800))
    return bank.levels[0]
  }
  assert.ok(sample(100, true) < sample(100, false) * .7)
  assert.equal(sample(1000, true), sample(1000, false))
  for (const choice of ['Flat', 'A', 'C']) assert.equal(octaveWeight(1000, choice), 0)
  near(octaveWeight(100, 'A'), -19.14, .05)
  near(octaveWeight(100, 'C'), -.30, .05)
})

test('Minified analyzer runs on its own without outputs and responds only when polled', () => {
  let Analyzer, snapshot
  runInNewContext(octaveSource(), {
    sampleRate: 32000, currentFrame: 0,
    AudioWorkletProcessor: class { port = { postMessage(values) { snapshot = values.slice() } } },
    registerProcessor(name, ctor) { assert.equal(name, octaveName); Analyzer = ctor },
  })
  const processor = new Analyzer({ processorOptions: prefs })
  const input = Float32Array.from({ length: 192 }, (_, i) => Math.sin(2 * Math.PI * i / 32))
  for (let i = 0; i < 50; i++) assert.ok(processor.process([[input]], []))
  assert.equal(snapshot, undefined)
  processor.port.onmessage({ data: 'read' })
  assert.equal(snapshot.length, 2 * octaveCentres.length + 2)
  assert.ok(snapshot.every(Number.isFinite))
  near(db(snapshot[17]), -3.01, .04)
  assert.equal(snapshot[30], 0)
  assert.deepEqual(Array.from(snapshot.slice(-2)), [1, 1])
  // Polling starts a new full-band measurement interval without resetting
  // the individual filter histories or the per-band hold.
  processor.port.onmessage({ data: 'read' })
  assert.deepEqual(Array.from(snapshot.slice(-2)), [0, 0])
  assert.ok(snapshot[17 + octaveCentres.length] > 0)
  processor.port.onmessage({ data: 'clear' })
  processor.port.onmessage({ data: 'read' })
  assert.equal(snapshot[17 + octaveCentres.length], 0)
  processor.port.onmessage({ data: 'close' })
  assert.equal(processor.process([[]], []), false)
})

test('A bad input sample cannot poison a filter or the indefinite hold', () => {
  const bank = octaveBank(rate, [1000], prefs)
  bank.process(Float32Array.of(0, NaN, Infinity, -Infinity))
  bank.process(tone(1000))
  near(db(bank.levels[0]), -3.01, .03)
  assert.ok(bank.levels.every(Number.isFinite))
})

test('Broadband sample peaks retain isolated stereo overloads and ignore invalid samples', () => {
  for (const hold of [0, -1, 5]) {
    const bank = octaveBank(rate, octaveCentres, { ...prefs, hold })
    const peaks = () => Array.from(bank.levels.slice(-2))
    bank.process(Float32Array.of(-1.25, Infinity, 0), Float32Array.of(NaN, -.5, .25))
    bank.process(Float32Array.of(0, .125))
    assert.deepEqual(peaks(), [1.25, .5])
    bank.process(undefined, undefined, 128)
    assert.deepEqual(peaks(), [1.25, .5])
    bank.clear()
    assert.deepEqual(peaks(), [0, 0])
    bank.process(Float32Array.of(.125), Float32Array.of(-1.5))
    assert.deepEqual(peaks(), [.125, 1.5])
  }
})

test('low-rate analysis silences only bands whose upper edge is out of range', () => {
  // Check the last usable band as well as every empty slot, including
  // the 20 kHz slot that is available at 48 kHz but not 44.1 kHz.
  for (const [hz, usable] of [[16000, 26], [32000, 29], [44100, 30], [48000, 31]]) {
    for (const selective of [false, true]) {
      const bank = octaveBank(hz, octaveCentres, { ...prefs, selective })
      const click = new Float32Array(256)
      click[7] = .5
      bank.process(click)
      for (let i = 0; i < 31; i++) {
        for (const level of [bank.levels[i], bank.levels[31 + i]]) {
          assert.ok(Number.isFinite(level))
          if (i < usable) assert.ok(level > 0, hz + ' Hz lost band ' + i)
          else assert.equal(level, 0, hz + ' Hz aliased band ' + i)
        }
      }
      assert.deepEqual(Array.from(bank.levels.slice(-2)), [.5, .5])
    }
  }
})

test('analyzer history, hold and stereo peaks are invariant to uneven block boundaries', () => {
  const signal = tone(1000, 4096)
  const opposite = signal.map(v => -v)
  for (const peak of [false, true]) {
    const create = () => octaveBank(rate, [125, 1000, 8000], { ...prefs, peak, split: true, hold: .02 })
    const whole = create(), blocked = create()
    whole.process(signal, opposite)
    let start = 0
    for (const frames of [1, 63, 128, 7, 512, 17, 2048, 1320]) {
      blocked.process(signal.subarray(start, start + frames), opposite.subarray(start, start + frames))
      start += frames
    }
    assert.equal(start, signal.length)
    assert.ok(whole.levels[1] > .5, 'opposite-polarity ears must not cancel in the analyzer')
    assert.deepEqual(blocked.levels, whole.levels)
    whole.process(undefined, undefined, 4096)
    for (let i = 0; i < 32; i++) blocked.process(undefined, undefined, 128)
    assert.deepEqual(blocked.levels, whole.levels)
  }
})
