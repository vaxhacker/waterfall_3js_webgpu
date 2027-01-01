// Diagnostic probes for the shared Studio processors and One Wave. Their owners
// can rerun the same measurements after a change without pinning a defect.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { db, modules, rate, rms, tone } from './music-dsp.mjs'
import { prepare } from './the-squirts/rack.mjs'

const audio = '@waterfallsim/studio/audio/'
const scene = '@waterfallsim/studio/scene/'
const { gate, filter, oxide, tape, line, delay, spring, diffusion, tow, presets, wave, fft } = await modules({
  gate: audio + 'gate-kernel', filter: audio + 'filter-circuit', oxide: audio + 'oxide',
  tape: audio + 'tape-deck', delay: audio + 'delay-circuit', line: audio + 'delay-line',
  spring: audio + 'room-springs', diffusion: audio + 'room-diffusion',
  tow: scene + 'undertow-processor', presets: scene + 'undertow-design',
  wave: 'devices/one-engine', fft: '@waterfallsim/sdk/audio/fourier',
})
function magnitude(x, hz, sr = rate) {
  let a = 0, b = 0
  for (let i = 0; i < x.length; i++) {
    const phase = 2 * Math.PI * hz * i / sr
    a += x[i] * Math.cos(phase)
    b += x[i] * Math.sin(phase)
  }
  return 2 * Math.hypot(a, b) / x.length
}
function reading(t, name, ...values) {
  assert.ok(values.every(Number.isFinite), name)
  t.diagnostic(name + ' ' + values.map(x => Number(x.toFixed(6))).join(' '))
}

test('Gate first hit at frame 95 with different callback sizes', t => {
  // WaterfallMusic lets the first sample alone decide how the gate starts.
  // WaterfallSim leaves the option out and hears the whole first block.
  function first(n, fromFirstSample = false) {
    const g = gate.gateKernel(rate, { fromFirstSample, audioGateThreshold: -24, audioGateFloor: -80, audioGateAttack: 1,
      audioGateHold: 10, audioGateRelease: 12, audioGateLowCut: 0, loudness: 1 })
    const x = new Float32Array(128).fill(10 ** (-50 / 20)), y = x.slice()
    x[95] = 10 ** (-12 / 20)
    for (let i = 0; i < 128; i += n) g.process(0, x.subarray(i, i + n), undefined, y.subarray(i, i + n), x.slice(i, i + n))
    return y
  }
  reading(t, 'Gate 64 and 128 frames', first(64)[95], first(128)[95], first(64, true)[95], first(128, true)[95])
  assert.notEqual(first(64)[95], first(128)[95])
  assert.deepEqual(first(64, true), first(128, true))
  assert.deepEqual(first(1, true), first(128, true))
  assert.ok(first(128, true)[95] > 0)
})

test('Ladder resonance decay and third harmonic', t => {
  const c = filter.filterCircuit(rate)
  c.prepare(3, 2, 1, 0)
  const g = Math.tan(Math.PI * 1000 / rate)
  const ring = Float64Array.from({ length: rate }, (_, i) => c.tick(i === 100 ? 0.25 : 0, 0, g, 1, 0))
  reading(t, 'Ladder 25–50 and 500–1000 ms dB', db(rms(ring, 1200, 2400)), db(rms(ring, 24000)))
  for (const amp of [0.1, 0.5]) {
    const unit = filter.filterCircuit(rate)
    unit.prepare(3, 2, 0, 0)
    const y = Float64Array.from(tone(110, rate, amp), x => unit.tick(x, x, Math.tan(Math.PI / 24), 0, 0)).slice(24000)
    reading(t, 'Ladder H3 dBc at ' + amp, db(magnitude(y, 330) / magnitude(y, 110)))
  }
})

test('Ferric oxide at -48 dBFS', t => {
  const sr = 384000
  const o = oxide.oxide(sr)
  o.set(1, 0.5, 0.5)
  const y = Float64Array.from({ length: sr * 0.4 }, (_, i) => {
    const x = 10 ** (-48 / 20) * Math.sin(2 * Math.PI * i / 384)
    return o.tick(x, x)
  }).slice(-3072)
  reading(t, 'Oxide H3 dBc', db(magnitude(y, 3000, sr) / magnitude(y, 1000, sr)))
})

function deck(p, hz, level) {
  const unit = tape.createTapeDeck(rate)
  const frame = { ...tape.neutralTape, ...p }
  const x = tone(hz, rate / 2, 10 ** (level / 20))
  const l = new Float32Array(x.length), r = l.slice()
  const silence = new Float32Array(128)
  for (let i = 0; i < l.length; i += 128) {
    const a = x.subarray(i, i + 128)
    unit.process(frame, a, p.Leak ? silence.subarray(0, a.length) : a, l.subarray(i, i + 128), r.subarray(i, i + 128))
  }
  return [l.slice(-12000), r.slice(-12000)]
}

test('Tape saturation at low level, treble compression, leakage and hiss spectra', t => {
  const third = level => {
    const [l] = deck({ Saturation: 38 }, 1000, level)
    return db(magnitude(l, 3000) / magnitude(l, 1000))
  }
  reading(t, 'Original H3 at -36 and -24 dBFS', third(-36), third(-24))
  for (const p of [{ Saturation: 38 }, { Stock: 1, Saturation: 46 }, { Stock: 2, Saturation: 33 },
    { Quality: 1, Profile: 2, RecEQ: 4, Saturation: 50 }]) {
    const gain = level => db(magnitude(deck(p, 10000, level)[0], 10000)) - level
    reading(t, 'Tape 10 kHz gain change ' + p.Saturation, gain(0) - gain(-36))
  }
  const leak = hz => {
    const [l, r] = deck({ Leak: 100 }, hz, -20)
    return db(magnitude(r, hz) / magnitude(l, hz))
  }
  reading(t, 'Leak at 100 and 8000 Hz dB', leak(100), leak(8000))
  const [hiss] = deck({ Hiss: 100, Noise: 2 }, 0, 0)
  const band = hz => db(rms(Array.from({ length: 20 }, (_, i) => magnitude(hiss, hz + i * 4))))
  reading(t, 'Hiss 40–116 and 4000–4076 Hz dB', band(40), band(4000))
})

test('Delay circuit folding through both heads', t => {
  for (const [id, name] of ['RE-201', 'SDE', 'SDD'].entries()) {
    const ring = line.delayLine(rate, 480)
    const c = delay.delayCircuit(rate, 1, (s, q) => ring.read(s + q), oxide.oxide)
    c.tune(id + 1, 0, 0, true)
    const y = tone(9001, 2 * rate, 10 ** (-6 / 20)).map(x => {
      const sample = c.play(4800)
      ring.push(c.record(x))
      return sample
    }).slice(rate)
    reading(t, name + ' fifth harmonic folded to 2995 Hz dBc', db(magnitude(y, 2995) / magnitude(y, 9001)))
  }
})

test('Springs dispersion on opposite sides of a coil transition', t => {
  const coils = []
  spring.springTank(rate, line.delayLine, (...args) => {
    const stage = diffusion.dispersion(...args)
    coils.push(stage)
    return stage
  })
  const impulse = Float64Array.from({ length: 4800 }, (_, i) => coils[0](Number(i === 0)))
  function groupDelay(hz) {
    let a = 0, b = 0, c = 0, d = 0
    for (let i = 0; i < impulse.length; i++) {
      const x = impulse[i] * Math.cos(2 * Math.PI * i * hz / rate)
      const y = impulse[i] * Math.sin(2 * Math.PI * i * hz / rate)
      a += x; b += y; c += i * x; d += i * y
    }
    return (a * c + b * d) / (a * a + b * b)
  }
  reading(t, 'First coil delay samples at 3, 4, 5 kHz', ...[3000, 4000, 5000].map(groupDelay))
  reading(t, 'First coil mirror 5 vs 3 kHz dB', db(magnitude(impulse, 5000) / magnitude(impulse, 3000)))
})

test('One Wave table length, top partial and interpolation image', t => {
  const saw = Float32Array.from({ length: 1024 }, (_, i) => (i - 512) / 512)
  const s = wave.settingsFor({ root: 33, mode: 2, filter: 0, motion: 0, position: 0,
    attack: 1, sustain: 100, handoff: 0, snap: 0 })
  const audio = [saw]
  const bank = wave.buildTable(audio, 55 * 1024, s)
  const n = wave.wavePeriod
  assert.equal(bank.table.length, n * 32 * 12)
  const cycle = bank.table.slice(0, n)
  let last = 0
  for (let k = 1; k < n / 2; k++) if (magnitude(cycle, k, n) > 1e-6) last = k
  assert.equal(last, 64)
  // Measure the production reader after its sampled attack and handoff.
  const reader = new wave.Reader(rate, 440, 55 * 1024)
  reader.receive({ type: 'load', s, audio, bank })
  reader.receive({ type: 'down', key: 'a', midi: 33, velocity: 110, length: 2 * rate })
  const x = new Float32Array(rate), right = x.slice()
  reader.render(x, right)
  reader.render(x, right)
  assert.ok(magnitude(x, 55) > 0.01)
  const image = Array.from({ length: last }, (_, i) => magnitude(x, (n - i - 1) * 55))
  assert.ok(db(Math.hypot(...image) / magnitude(x, 55)) < -60)
  reading(t, 'One Wave length, last partial, Hz, first image band dBc', n, last, last * 55,
    db(Math.hypot(...image) / magnitude(x, 55)))
})

test('Strongest folded tones and the 5 kHz spur in the rack models', async t => {
  const { stage } = await prepare()
  const n = 16384
  const transform = fft.fourier(n)
  function fold(play, hz) {
    const bin = Math.round(hz * n / rate)
    const x = tone(bin * rate / n, rate + n, 10 ** (-3 / 20))
    const l = new Float32Array(x.length), r = l.slice()
    for (let i = 0; i < x.length; i += 128) {
      const a = x.subarray(i, i + 128)
      play(a, a, l.subarray(i, i + 128), r.subarray(i, i + 128), i)
    }
    const re = Float64Array.from(l.subarray(rate), (a, i) => a * (1 - Math.cos(2 * Math.PI * i / n)))
    const im = new Float64Array(n)
    transform(re, im)
    const power = k => Math.hypot(re[k], im[k])
    const nearby = k => Math.max(...Array.from({ length: 33 }, (_, j) => power(k - 16 + j)))
    // The room and delay survey also reports a non-harmonic spur near 5 kHz.
    let peak = hz === 9000 ? nearby(Math.round(5000 * n / rate)) : 0
    for (let h = 2; h <= 15; h++) {
      if (h * bin <= n / 2) continue
      const k = Math.abs(h * bin - Math.round(h * bin / n) * n)
      if (k < 20 || k > 22000 * n / rate || Math.abs(k - bin) < 100) continue
      peak = Math.max(peak, nearby(k))
    }
    return db(peak / nearby(bin))
  }
  for (const [name, patch] of Object.entries(presets.undertowPresets)) {
    const worst = Math.max(...[5000, 13000].map(hz => {
      const processor = tow.makeUndertow(rate, { ...presets.undertow.defaults, ...patch })
      return fold((l, r, a, b, at) => processor.process(at / rate, l, r, a, b), hz)
    }))
    reading(t, name + ' dBc', worst)
  }
  for (const [family, id, hz] of [['echo', 2, 9000], ['echo', 3, 9000], ['tape', 4, 13000], ['room', 4, 9000]]) {
    reading(t, family + '/' + id + ' dBc', fold(stage(family, id, rate, 1973).process, hz))
  }
})

test('One Wave rejects a folded attack partial but retains it at a higher session rate', () => {
  // MIDI 57 to 124 takes a recorded fourth partial from 880 Hz to 42.19 kHz.
  const f = 440 * 2 ** ((124 - 69) / 12)
  const audio = [tone(220).map((v, i) => v + .15 * Math.sin(2 * Math.PI * 880 * i / rate))]
  const s = wave.settingsFor({ root: 57, mode: 2, attack: 1, sustain: 100, filter: 0, handoff: 170 })
  const bank = wave.buildTable(audio, rate, s)
  for (const sr of [44100, 48000, 96000]) {
    const reader = new wave.Reader(sr)
    reader.receive({ type: 'load', s, audio, bank })
    reader.receive({ type: 'down', midi: 124, key: 'test', velocity: 127 })
    const x = new Float32Array(Math.round(sr * .012))
    reader.render(x, x.slice())
    const window = x.slice(Math.round(.002 * sr)).map((v, i, a) => v * (1 - Math.cos(2 * Math.PI * i / a.length)))
    const base = magnitude(window, f, sr)
    assert.ok(base > .25)
    const harmonic = magnitude(window, sr === 96000 ? 4 * f : sr - 4 * f, sr)
    if (sr === 96000) assert.ok(Math.abs(db(harmonic / base) + 6) < .6)
    else assert.ok(db(harmonic / base) < -65)
  }
})

test('a detuned stack stays below Nyquist on an extreme upward bend', () => {
  const audio = [tone(220)]
  const s = wave.settingsFor({ root: 57, mode: 2, handoff: 0, filter: 0, sustain: 100,
    width: 100, unison: 2, detune: 50, bendRange: 48 })
  const reader = new wave.Reader(rate)
  reader.receive({ type: 'load', s, audio, bank: wave.buildTable(audio, rate, s) })
  reader.receive({ type: 'down', midi: 127, key: 'test', velocity: 127 })
  reader.receive({ type: 'expression', bend: 100, wheel: 0 })
  const right = new Float32Array(rate / 10)
  reader.render(right.slice(), right)
  reader.render(right.slice(), right)
  assert.ok(magnitude(right, .49 * rate) > .1)
  const folded = rate - .49 * rate * 2 ** (50 / 1200)
  assert.ok(magnitude(right, folded) < .01)
})

test('fast saw and square FM retain the carrier when a cycle spans a fractional number of frames', () => {
  const audio = [tone(220)]
  for (const sr of [44100, 48000, 96000]) {
    for (const fmShape of [0, 1, 2, 3]) {
      const s = wave.settingsFor({ root: 57, mode: 2, motion: 0, filter: 0, sustain: 100,
        handoff: 0, fm: 1, fmRatio: 8, fmAmount: 100, fmShape })
      const reader = new wave.Reader(sr)
      reader.receive({ type: 'load', s, audio, bank: wave.buildTable(audio, rate, s) })
      reader.receive({ type: 'down', midi: 93, key: 'test', velocity: 127 })
      const x = new Float32Array(sr / 5)
      reader.render(x, x.slice())
      reader.render(x, x.slice())
      const carrier = magnitude(x, 1760, sr)
      assert.ok(carrier > .1, [sr, fmShape, carrier])
      assert.ok(magnitude(x, 1755, sr) < .001 && magnitude(x, 1765, sr) < .001, [sr, fmShape])
    }
  }
})

test('the FM pass rejects folded sidebands with no event, tail or cursor delay', () => {
  const audio = [tone(220)]
  const patch = { root: 57, mode: 2, handoff: 0, attack: 1, release: 10, sustain: 100,
    motion: 0, filter: 0, level: 100, fm: 1, fmRatio: 2, fmAmount: 100, fmShape: 0 }
  const start = 73, frames = 12000, n = frames + 900, step = rate / 8
  const notes = [{ note: 124, velocity: 127, at: start / step, length: frames / step }]
  function play(values, trace) {
    const left = new Float32Array(n)
    wave.renderWave({ ...patch, ...values }, {
      rate, root: 440, tempo: 120, length: 4, channel: 1, scheduled: true, notes,
      controls: [], sources: [], left, right: left.slice(),
    }, audio, trace)
    assert.ok(left.every(Number.isFinite))
    return left
  }
  const trace = { stride: 83, points: [], frames: [] }
  const withCursor = play({}, trace)
  assert.deepEqual(withCursor, play({}))
  assert.ok(trace.frames.includes(start))
  assert.ok(trace.frames.includes(start + frames + 480))
  assert.ok(withCursor.subarray(0, start).every(x => x === 0))
  assert.ok(Math.abs(withCursor[start]) > 1e-5)
  assert.ok(withCursor.subarray(start + frames + 480).every(x => x === 0))
  const window = withCursor.slice(4000, 11000).map((v, i, a) => v * (1 - Math.cos(2 * Math.PI * i / a.length)))
  const f = 440 * 2 ** ((124 - 69) / 12)
  const base = magnitude(window, f)
  assert.ok(base > .05)
  assert.ok(db(magnitude(window, rate - 3 * f) / base) < -70)
  assert.deepEqual(play({ fmAmount: 0 }), play({ fm: 0 }))
})
