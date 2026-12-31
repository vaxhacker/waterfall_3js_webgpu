import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults, hit, modules } from './music-dsp.mjs'

const { bank, generators, sounding, headwater, sequence } = await modules({
  bank: 'devices/bank', generators: 'generators/bank', sequence: 'sequence',
  sounding: 'constellation/sounding', headwater: 'constellation/headwater',
})
const score = { length: 32, bars: 2, notes: [], channel: 1, tempo: 120, controls: [] }
for (const id of ['ribbonbend', 'rockecho']) {
  test(id + ' carries the entire 12-cycle expression curve', t => {
    const d = bank.deviceBank.get(id)
    const curves = { bend: Array.from({ length: 1536 }, (_, i) => Math.sin(2 * Math.PI * i / 128)) }
    function cycles(patch) {
      const notes = bank.processDevice(d, patch, { ...score, notes: [{ ...hit(), curves }] }).notes
      const bend = notes.at(-1).curves.bend
      return bend.filter((x, i) => x > 0 && bend[i - 1] <= 0).length
    }
    const p = { ...defaults(d), repeats: 1 }
    const before = cycles({ ...p, soundVersion: 0 })
    // Ribbon Bend has a setting for it. A new one reads the whole curve.
    const after = cycles({ ...p, gesture: 1 })
    t.diagnostic([id, before, after].join(' '))
    assert.equal(before, 1)
    assert.equal(after, 12)
  })
}

test('Sky Ladder sustains across the bar and releases on time', t => {
  const d = bank.deviceBank.get('skyladder')
  const p = { ...defaults(d), division: 3 }
  const notes = [hit(60, 20), hit(64, 20)]
  const second = patch => bank.processDevice(d, patch, { ...score, notes }).notes.filter(n => n.at >= 16)
  const before = second({ ...p, soundVersion: 0 })
  const after = second(p)
  t.diagnostic(`Sky Ladder second bar ${before.length} ${after.length}`)
  assert.equal(before.length, 0)
  assert.deepEqual(after.map(n => n.at), [16, 17, 18, 19])
})

test('Jungle Gym addresses each of its four bars on the PX clock', t => {
  const d = generators.generators.junglegym
  const p = { ...defaults(d), hit0_0: 41, hit0_16: 42, hit0_32: 43, hit0_48: 44 }
  function first(patch, condition = true) {
    const s = new sequence.StepSequence()
    if (condition) s.setStep(2, 1, { velocity: 1, bar: 4 })
    s.setGenerator(1, { active: 'junglegym', patches: { junglegym: patch } })
    return s.score(1).notes.filter(n => n.note === 36 && n.at % 16 === 0).map(n => n.velocity)
  }
  const before = first({ ...p, soundVersion: 0 })
  const after = first(p)
  t.diagnostic(`Jungle Gym ${before} ${after}`)
  assert.deepEqual(before, [41, 41, 41, 41])
  assert.deepEqual(after, [41, 42, 43, 44])
  assert.deepEqual(first(p, false), after)
  assert.deepEqual(first({ ...p, soundVersion: 0 }, false), [41])
})

for (const { device, modulate } of [sounding, headwater]) {
  test(device.id + ' follows level independently of the final sample sign', t => {
    const p = { ...defaults(device), source: 0, mode0: 0, low0: 0, high0: 1, invert0: 0, sum: 1, tape: 1 }
    const read = (patch, x) => modulate(patch, 0, 0, new Float32Array(2048).fill(x))
    const spread = patch => Math.abs(read(patch, 0.5) - read(patch, -0.5))
    const before = spread({ ...p, soundVersion: 0 })
    t.diagnostic(`${device.id} spread ${before} ${spread(p)}`)
    assert.equal(before, 0.5)
    assert.equal(spread(p), 0)
    assert.ok(read(p, 0.5) > read(p, 0))
  })
}
