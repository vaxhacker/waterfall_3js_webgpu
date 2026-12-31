import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, hit, modules } from './music-dsp.mjs'

const { bank, generators, sounding, headwater, sequence } = await modules({
  bank: 'devices/bank', generators: 'generators/bank', sequence: 'sequence',
  sounding: 'constellation/sounding', headwater: 'constellation/headwater',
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

test('Rush Cut has no false tones between those of its saw', t => {
  // A saw at 4978 Hz, one long steady hit. Reading the wave once per sample left a
  // false tone at -16.5 dB, where the seventh harmonic turns back at half the rate.
  const rate = 48000, n = 8192, note = 111, hz = 440 * 2 ** ((note - 69) / 12)
  const d = bank.deviceBank.get('rushcut')
  const p = { ...defaults(d), hatSource: 2, hatWave: 67, hatPitch: 0, hatPitchEnv: 0, hatDepth: 0, hatMix: 0,
    hatBody: 1600, hatBodyShape: 0, hatPan: 0, hatOut: 100 }
  const left = new Float32Array(n + 2400), right = left.slice()
  d.render(p, { left, right, rate, tempo: 120, root: 440, scheduled: true, length: 16, sources: [], controls: [],
    notes: [{ at: 0, length: 16, lane: 2, note, velocity: 60 }], channel: 0 })
  assert.ok(left.every(Number.isFinite))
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
  const main = level(hz)
  let worst = -Infinity
  for (let k = 5; k < 60; k++) {
    const turned = k * hz % rate, at = Math.min(turned, rate - turned)
    if (at > 100 && at < 16000) worst = Math.max(worst, 20 * Math.log10(level(at) / main))
  }
  t.diagnostic(`Rush Cut false tone ${worst.toFixed(1)} dB`)
  assert.ok(worst < -50, `${worst} dB`)
})
