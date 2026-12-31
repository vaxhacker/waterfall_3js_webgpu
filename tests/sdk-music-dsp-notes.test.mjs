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
