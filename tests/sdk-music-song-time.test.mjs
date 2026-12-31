// What a song file says about its bars and its loop. Both fields are optional: a
// song that never chose them is written without them.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle, desk as open } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { MusicTransport } from '@waterfallmusic/sdk/transport'
  export { MusicDocuments } from '@waterfallmusic/sdk/documents'
`)
function desk(t) {
  const d = open(t, api)
  return { ...d, docs: new api.MusicDocuments(d.song, d.transport) }
}
const fields = text => {
  const { beatUnit, loopRange } = JSON.parse(text)
  return { beatUnit, loopRange }
}

test('an untouched song has neither field and shows what its length implies', t => {
  const { s, docs, transport } = desk(t)
  for (const [length, beats, unit] of [
    [16, 4, 4],
    [14, 7, 8],
    [13, 13, 16],
    [24, 6, 4],
  ]) {
    s.clock(120, length)
    const text = docs.save()
    assert.deepEqual(fields(text), { beatUnit: undefined, loopRange: undefined })
    s.clock(90, 5)
    docs.load(text)
    assert.deepEqual(s.signature, { beats, unit })
    assert.deepEqual(transport.loopRange, { start: 0, length })
    assert.equal(docs.save(), text)
  }
  // Choosing the signature that is there already, or the whole song, says nothing new.
  s.setSignature(6, 4)
  transport.setLoopRange({ start: 0, length: 24 })
  assert.deepEqual(fields(docs.save()), { beatUnit: undefined, loopRange: undefined })
})

test('a chosen beat and a loop range come back, and go with the song that had them', t => {
  const { s, docs, transport } = desk(t)
  const plain = docs.save()
  s.clock(140, 12)
  s.setSignature(6, 8)
  s.setStep(1, 3, { velocity: 80, bar: 4 })
  transport.setLoopRange({ start: 12, length: 24 })
  const text = docs.save()
  assert.deepEqual(fields(text), { beatUnit: 8, loopRange: { start: 12, length: 24 } })
  transport.stopPoint = 7
  docs.load(plain)
  assert.deepEqual([s.signature, transport.chosenRange], [{ beats: 4, unit: 4 }, undefined])
  assert.equal(transport.stopPoint, undefined, 'another song has not stopped anywhere yet')
  docs.load(text)
  assert.deepEqual(
    [s.signature, transport.loopRange],
    [
      { beats: 6, unit: 8 },
      { start: 12, length: 24 },
    ],
  )
  assert.equal(docs.save(), text)
})

test('a range from the first bar survives reopening while the song is shorter', t => {
  const { s, docs, transport } = desk(t)
  s.setStep(1, 1, { velocity: 80, bar: 4 })
  const range = { start: 0, length: 32 }
  transport.setLoopRange(range)
  s.setStep(1, 1, { velocity: 0 })
  const text = docs.save()
  transport.setLoopRange()
  docs.load(text)
  assert.deepEqual(transport.chosenRange, range)
  s.setStep(1, 1, { velocity: 80 })
  assert.deepEqual(transport.loopRange, range)
})

test('a new song starts a fresh set of tempo taps', t => {
  const { s, docs, transport } = desk(t)
  s.clock(90)
  const text = docs.save()
  s.clock(110)
  for (const at of [0, 500, 1000]) transport.tap(at)
  docs.load(text)
  transport.tap(1500)
  assert.equal(s.tempo, 90)
})

test('a range that the song has outgrown is kept, not cut', t => {
  const { s, docs, transport } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 1, { velocity: 80, bar: 4 })
  transport.setLoopRange({ start: 32, length: 32 })
  s.setStep(1, 1, { velocity: 0, bar: 4 })
  assert.equal(s.bars, 1)
  assert.deepEqual(transport.loopRange, { start: 0, length: 16 })
  const text = docs.save()
  docs.load(text)
  s.setStep(1, 1, { velocity: 80, bar: 4 })
  assert.deepEqual(transport.loopRange, { start: 32, length: 32 })
})

test('a wrong field is refused before the song on the desk is touched', t => {
  const { s, docs, transport } = desk(t)
  s.clock(133, 12)
  const before = docs.save()
  for (const wrong of [
    { beatUnit: 3 },
    { beatUnit: 1 },
    { beatUnit: '8' },
    // The bar implies quarters already, so nobody can have chosen them.
    { beatUnit: 4 },
    // Twelve sixteenths are no whole number of halves.
    { beatUnit: 2 },
    { loopRange: { start: -1, length: 4 } },
    { loopRange: { start: 0, length: 0 } },
    { loopRange: { start: 0.5, length: 4 } },
    { loopRange: { start: 1e308, length: 4 } },
    { loopRange: { start: 1, length: 1e308 } },
    { loopRange: { start: 0, length: 4, end: 4 } },
    { loopRange: null },
    { loopStart: 0 },
  ]) {
    const file = JSON.stringify({ ...JSON.parse(before), ...wrong })
    assert.throws(() => docs.load(file), JSON.stringify(wrong))
    assert.equal(docs.save(), before)
    assert.equal(transport.chosenRange, undefined)
  }
})
