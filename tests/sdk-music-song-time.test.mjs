// The loop range is optional when it is the whole song.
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
  const { loopRange } = JSON.parse(text)
  return { loopRange }
}

test('an untouched song has no loop range and counts as its bar length implies', t => {
  const { s, docs, transport } = desk(t)
  for (const [length, beats, unit] of [
    [16, 4, 4],
    [14, 7, 8],
    [13, 13, 16],
    [24, 6, 4],
  ]) {
    s.clock(120, length)
    const text = docs.save()
    assert.deepEqual(fields(text), { loopRange: undefined })
    s.clock(90, 5)
    docs.load(text)
    assert.deepEqual(s.signature, { beats, unit })
    assert.deepEqual(transport.loopRange, { start: 0, length })
    assert.equal(docs.save(), text)
  }
  // Choosing the whole song says nothing new.
  transport.setLoopRange({ start: 0, length: 24 })
  assert.deepEqual(fields(docs.save()), { loopRange: undefined })
})

test('a loop range comes back, and goes with the song that had it', t => {
  const { s, docs, transport } = desk(t)
  const plain = docs.save()
  s.clock(140, 12)
  s.setStep(1, 3, { velocity: 80, bar: 4 })
  transport.setLoopRange({ start: 12, length: 24 })
  const text = docs.save()
  assert.deepEqual(fields(text), { loopRange: { start: 12, length: 24 } })
  transport.stopPoint = 7
  docs.load(plain)
  assert.deepEqual([s.signature, transport.chosenRange], [{ beats: 4, unit: 4 }, undefined])
  assert.equal(transport.stopPoint, undefined, 'another song has not stopped anywhere yet')
  docs.load(text)
  assert.deepEqual(
    [s.signature, transport.loopRange],
    [
      { beats: 3, unit: 4 },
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
    { beatUnit: 4 }, // redundant for twelve sixteenths
    { beatUnit: '8' },
    { bars: 0 },
    { bars: -1 },
    { bars: 1.5 },
    { bars: 17 },
    { bars: '2' },
    { bars: null },
    { pingPong: false },
    { pingPong: 1 },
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

test('a fixed bar count repeats a short part and hides longer material without erasing any of it', t => {
  const { s, docs, transport } = desk(t)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  s.setStep(1, 2, { note: 65, velocity: 92, bar: 3, shift: 2 })
  const before = docs.save()
  assert.equal(s.bars, 3)
  const pitches = () => s.score(1).notes.map(n => n.note)
  s.setBars(2)
  assert.deepEqual([s.bars, transport.duration, pitches()], [2, 4, [60,60]])
  s.setBars(7)
  assert.deepEqual([s.bars, transport.duration, pitches()], [7, 14, [60,60,60,65,60,60,60,65,60]])
  const extended = docs.save()
  docs.load(before)
  assert.equal(s.chosenBars, undefined)
  docs.load(extended)
  assert.equal(s.chosenBars, 7)
  assert.equal(docs.save(), extended)
  s.setBars()
  assert.equal(docs.save(), before)
  assert.deepEqual(pitches(), [60,60,60,65])
})

test('the time signature counts six eighths or three quarters over the same music', t => {
  const { s, docs, transport } = desk(t)
  s.setBars(4)
  s.clock(120, 12)
  const plain = docs.save()
  const duration = transport.duration
  s.clock(120, 12, 8)
  assert.deepEqual(s.signature, { beats: 6, unit: 8 })
  assert.equal(transport.duration, duration)
  const six = docs.save()
  s.clock(100)
  assert.deepEqual(s.signature, { beats: 6, unit: 8 })
  s.clock(120, 13)
  assert.deepEqual(s.signature, { beats: 13, unit: 16 })
  const odd = docs.save()
  assert.throws(() => s.clock(120, 13, 8))
  assert.throws(() => docs.load(JSON.stringify({...JSON.parse(odd), beatUnit: 8})))
  assert.equal(docs.save(), odd)
  docs.load(six)
  assert.deepEqual(s.signature, { beats: 6, unit: 8 })
  assert.equal(docs.save(), six)
  docs.load(plain)
  assert.deepEqual(s.signature, { beats: 3, unit: 4 })
  assert.equal(docs.save(), plain)
})

test('a loop keeps its direction and bars when a different song is opened', t => {
  const { s, docs, transport } = desk(t)
  const original = docs.save()
  s.setBars(8)
  transport.setLoopRange({start:16, length:32})
  s.clock(120, 12, 8)
  transport.pingPong = true
  transport.loop = false
  const changed = docs.save()
  assert.equal(JSON.parse(changed).pingPong, true)
  docs.load(original)
  assert.equal(transport.pingPong, false)
  assert.equal(docs.save(), original)
  docs.load(changed)
  assert.deepEqual(transport.loopRange, {start:12, length:24})
  assert.equal(transport.pingPong, true)
  assert.equal(transport.loop, false)
  assert.equal(docs.save(), changed)
})
