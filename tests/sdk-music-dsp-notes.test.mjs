import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, hit, modules } from './music-dsp.mjs'

const { bank, generators, sounding, headwater, sequence, rushcut, receiver, gates } = await modules({
  bank: 'devices/bank', rushcut: 'devices/rushcut', generators: 'generators/bank', sequence: 'sequence',
  sounding: 'constellation/sounding', headwater: 'constellation/headwater',
  receiver: 'receiver', gates: 'gates',
})
const score = { length: 32, bars: 2, notes: [], channel: 1, tempo: 120, controls: [] }
for (const id of ['ribbonbend', 'rockecho']) {
  test(id + ' carries the entire 12-cycle expression curve', () => {
    const d = bank.deviceBank.get(id)
    const curves = { bend: Array.from({ length: 1536 }, (_, i) => Math.sin(2 * Math.PI * i / 128)) }
    // One echo as long as its note, so that it has the time for all 12.
    const p = { ...defaults(d), repeats: 1, width: 100 }
    const { notes } = bank.processDevice(d, p, { ...score, notes: [{ ...hit(), curves }] })
    const bend = notes.at(-1).curves.bend
    assert.equal(bend.filter((x, i) => x > 0 && bend[i - 1] <= 0).length, 12)
  })
}

test('Sky Ladder sustains across the bar and releases on time', () => {
  const d = bank.deviceBank.get('skyladder')
  const p = { ...defaults(d), division: 3 }
  const notes = [hit(60, 20), hit(64, 20)]
  const second = bank.processDevice(d, p, { ...score, notes }).notes.filter(n => n.at >= 16)
  assert.deepEqual(second.map(n => n.at), [16, 17, 18, 19])
})

test('Sky Ladder restarts on every bar of the song, and on note values', () => {
  const d = bank.deviceBank.get('skyladder')
  const choices = d.dials.find(f => f.key === 'beats').choices
  const held = length => [60, 64, 67].map(note => ({ ...hit(note, 3 * length), at: 0 }))
  const starts = (name, length) => {
    const p = { ...defaults(d), division: 3, restart: 2, beats: choices.indexOf(name) }
    const { notes } = bank.processDevice(d, p, { ...score, bars: 3, length: 3 * length, notes: held(length) })
    // The order goes up, so a note that is not above the last one starts it again.
    return notes.map(n => [60, 64, 67].indexOf(n.note)).flatMap((rung, i, all) => (i && rung === (all[i - 1] + 1) % 3 ? [] : [i]))
  }
  for (const length of [4, 16, 20]) assert.deepEqual(starts('Bar', length), [0, length, 2 * length])
  for (const length of [16, 20]) assert.equal(starts('1/4', length).length, (3 * length) / 4)
})

test('Jungle Gym addresses each of its four bars on the PX clock', t => {
  const d = generators.generators.junglegym
  const p = { ...defaults(d), hit0_0: 41, hit0_16: 42, hit0_32: 43, hit0_48: 44 }
  function first(condition = true) {
    const s = new sequence.StepSequence()
    if (condition) s.setStep(2, 1, { velocity: 1, bar: 4 })
    s.setGenerator(1, { active: 'junglegym', patches: { junglegym: p } })
    return s.score(1).notes.filter(n => n.note === 36 && n.at % 16 === 0).map(n => n.velocity)
  }
  const bars = first(p)
  t.diagnostic(`Jungle Gym ${bars}`)
  assert.deepEqual(bars, [41, 42, 43, 44])
  assert.deepEqual(first(p, false), bars)
})

for (const { device, modulate } of [sounding, headwater]) {
  test(device.id + ' follows level independently of the final sample sign', t => {
    const p = { ...defaults(device), source: device.id === 'sounding' ? 2 : 0, mode0: 0, low0: 0, high0: 1, invert0: 0, sum: 1, tape: 1 }
    const read = x => modulate(p, 0, 0, new Float32Array(2048).fill(x))
    t.diagnostic(`${device.id} reads ${[-0.5, 0, 0.5].map(read)}`)
    assert.equal(read(0.5), read(-0.5))
    assert.ok(read(0.5) > read(0))
  })
}

/** Rush Cut's hat alone, one hit from the first sample on. */
function rushHat(patch, hit, sources = [], length = 10592) {
  const d = bank.deviceBank.get('rushcut'), left = new Float32Array(length), right = left.slice()
  const p = { ...defaults(d), hatPitch: 0, hatPitchEnv: 0, hatDepth: 0, hatMix: 0, hatBody: 1600, hatBodyShape: 0,
    hatPan: 0, hatOut: 100, ...patch }
  d.render(p, { left, right, rate: 48000, tempo: 120, root: 440, scheduled: true, length: 16, sources, controls: [],
    notes: [{ at: 0, length: 16, lane: 2, note: 42, velocity: 60, ...hit }], channel: 0 })
  assert.ok(left.every(Number.isFinite))
  return left
}

test('Rush Cut plays the harmonics of its saw and no false tones between them', t => {
  // A saw at 4978 Hz. Reading the wave once per sample left a false tone at -16.5 dB,
  // where the seventh harmonic turns back at half the rate.
  const rate = 48000, n = 8192, note = 111, hz = 440 * 2 ** ((note - 69) / 12)
  // An accent and the ×2 scale press harder on the last stage.
  for (const [velocity, hatBoost, wanted] of [[60, 0, true], [118, 0, false], [118, 1, false]]) {
    const left = rushHat({ hatSource: 2, hatWave: 67, hatBoost }, { note, velocity })
    // This window keeps the strong tones out of the places between them.
    const level = f => {
      let re = 0, im = 0
      for (let i = 0; i < n; i++) {
        const x = left[2400 + i] * Math.sin(Math.PI * i / n) ** 4
        re += x * Math.cos(2 * Math.PI * f * i / rate)
        im += x * Math.sin(2 * Math.PI * f * i / rate)
      }
      return Math.hypot(re, im)
    }
    const main = level(hz), dB = f => 20 * Math.log10(level(f) / main)
    // A saw falls by 6 dB at the second harmonic and 9.5 dB at the third. The means
    // over a sample take .4 dB from the third, at 15 kHz, and the last stage a little more.
    if (wanted) for (const k of [2, 3]) assert.ok(Math.abs(dB(k * hz) + 20 * Math.log10(k)) < 1.5, `harmonic ${k}: ${dB(k * hz)} dB`)
    let worst = -Infinity
    // The oscillator runs at 384 kHz. What lies next to that rate folds, too, and is the
    // loudest that is left.
    for (let k = 5; k * hz < 420000; k++) {
      const turned = k * hz % rate, at = Math.min(turned, rate - turned)
      if (at > 100 && at < 16000) worst = Math.max(worst, dB(at))
    }
    t.diagnostic(`Rush Cut false tone ${worst.toFixed(1)} dB at velocity ${velocity}, scale ${hatBoost + 1}`)
    assert.ok(worst < -60, `${worst} dB`)
  }
})

test('Rush Cut keeps an accent on its highest notes free of false tones', t => {
  // The top 24 notes as hard as they go: an accent, the ×2 scale and all of it on one
  // side. At note 126 the second harmonic lies at 23.7 kHz, right under half the rate. Its
  // mirror image got into the last stage, and the two beat at 641 Hz, at -42 dB.
  const rate = 48000, n = 8192
  const window = Float64Array.from({ length: n }, (_, i) => Math.sin(Math.PI * i / n) ** 4)
  let worst = -Infinity, where = ''
  for (let note = 104; note < 128; note++) {
    const hz = 440 * 2 ** ((note - 69) / 12)
    const left = rushHat({ hatSource: 2, hatWave: 67, hatBoost: 1, hatPan: -100 }, { note, velocity: 118 })
    const level = f => {
      let re = 0, im = 0
      for (let i = 0; i < n; i++) {
        const x = left[2400 + i] * window[i]
        re += x * Math.cos(2 * Math.PI * f * i / rate)
        im += x * Math.sin(2 * Math.PI * f * i / rate)
      }
      return Math.hypot(re, im)
    }
    const main = level(hz)
    for (let k = 2; k * hz < 420000; k++) {
      const turned = k * hz % rate, at = Math.min(turned, rate - turned)
      // Leave out what stays below half the rate, what lands on a real harmonic, and what
      // is too low or too high to count.
      if (k * hz < rate / 2 || at < 100 || at > 16000 || Math.abs(at / hz - Math.round(at / hz)) * hz < 60) continue
      const heard = 20 * Math.log10(level(at) / main)
      if (heard > worst) [worst, where] = [heard, `note ${note}, ${Math.round(at)} Hz`]
    }
  }
  t.diagnostic(`Rush Cut false tone ${worst.toFixed(1)} dB at ${where}`)
  assert.ok(worst < -55, `${worst} dB at ${where}`)
})

test('Rush Cut reads a pad with two equal channels like one with a single channel', () => {
  const left = Float32Array.from({ length: 48000 }, (_, i) => .5 * Math.sin(2 * Math.PI * 6000 * i / 48000))
  const pad = { id: 'pad-3', name: 'tone', rate: 48000, left }
  const [mono, dual] = [left, left.slice()].map(right =>
    rushHat({ hatSource: 1, hatPad: 3, hatWave: 67, hatPitch: 0 }, {}, [{ ...pad, right }]))
  assert.ok(mono.some(v => Math.abs(v) > .05))
  assert.deepEqual(mono, dual)
})

test('Rush Cut takes the mean of its wave over a step, and the wave itself where it stands still', () => {
  // The four waves written out, one turn from 0 to 1.
  const shapes = [
    t => Math.sin(2 * Math.PI * t), t => 1 - Math.abs((4 * t + 1) % 4 - 2),
    t => t < .5 ? 2 * t : 2 * t - 2, t => Math.tanh(6 * Math.sin(2 * Math.PI * t)),
  ]
  const wave = (t, blend) => {
    const i = Math.min(2, Math.floor(blend)), turn = t - Math.floor(t)
    return shapes[i](turn) + (shapes[i + 1](turn) - shapes[i](turn)) * (blend - i)
  }
  // Forwards, backwards through zero and over the jump of the saw.
  for (const blend of [0, .4, 1, 1.7, 2, 2.5, 3]) for (const [from, to] of [[.1, .13], [.2, -.1], [.45, .56], [3.9, 4.2], [.7, .7002]]) {
    let sum = 0
    const n = 20000
    for (let i = 0; i < n; i++) sum += wave(from + (to - from) * (i + .5) / n, blend) / n
    const got = rushcut.waveBetween(from, to, blend)
    assert.ok(Math.abs(got - sum) < 2e-4, `blend ${blend}, ${from} to ${to}: ${got} against ${sum}`)
  }
  // Linear modulation can hold the saw a millionth of a turn before its jump.
  assert.ok(rushcut.waveBetween(.499998569, .499998569, 2) > .999)
  assert.ok(rushcut.waveBetween(.500001, .500001, 2) < -.999)
  // A step as small as that can still go over the jump. 2.167 parts of it lie before, 3.788 after.
  const over = rushcut.waveBetween(5.499997833, 5.500003788, 2)
  assert.ok(Math.abs(over - (2.167 - 3.788) / 5.955) < 1e-3, 'over the jump ' + over)
})

test('MIDI receivers close velocity-zero strikes and pair untagged keys in strike order', () => {
  const on = (seconds, key, velocity, voice) => ({ seconds, bytes: [144, key, velocity], voice })
  const off = (seconds, key, voice) => ({ seconds, bytes: [128, key, 0], voice })
  const lengths = events => receiver.decodePart(1, events).notes.map(n => n.duration)
  for (const key of [0, 60, 127]) {
    const start = on(0, key, 100, 0)
    const events = [start, on(.25, key, 0, 0)]
    assert.deepEqual(lengths(events), [.25])
    const envelope = gates.gateEnvelope(1, events)
    assert.deepEqual(envelope, gates.gateEnvelope(1, [start, off(.25, key, 0)]))
    assert.ok(envelope[0].level > 0)
    assert.deepEqual(envelope.at(-1), { seconds: .25, level: 0 })
  }
  for (const next of [60, 64]) {
    assert.deepEqual(lengths([on(0, 60, 100), on(.05, next, 80),
      on(.15, 60, 0), off(.25, next)]), [.15, .2])
  }
  assert.deepEqual(lengths([on(0, 60, 100, 0), on(.125, 60, 80, 1),
    off(.25, 60, 1), off(.5, 60, 0)]), [.5, .125])
})
