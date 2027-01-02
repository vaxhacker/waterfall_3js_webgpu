// The loop range is optional when it is the whole song.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle, desk as open } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { musicOutput } from '@waterfallmusic/sdk/output'
  export { MusicHistory } from '@waterfallmusic/sdk/history'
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

test('display frames fill a coarse audio block without advancing playback or running past a stall', async t => {
  const { s, ctx, transport, run } = desk(t)
  s.clock(120, 16)
  await transport.play()
  assert.ok(transport.playing, transport.error)
  run(transport.start + .25)
  let frame = 1000
  performance.now.mock.mockImplementation(() => frame)
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, actual + ' vs ' + expected)
  near(transport.displayPosition, .25)
  ctx.currentTime += .048
  for (let i = 1; i <= 4; i++) {
    frame += 16
    near(transport.displayPosition, Math.min(.298, .25 + i * .016))
    near(transport.position, .298)
  }
  ctx.currentTime += .2
  frame += 16
  near(transport.displayPosition, .448)
  frame += 300
  near(transport.displayPosition, transport.position)
  transport.stop()
  near(transport.displayPosition, transport.position)
})

test('Play waits for a replacement Four input and respects Stop while it loads', async t => {
  const { s, transport, ctx } = desk(t)
  s.clock(120, 16)
  for (const stop of [true, false]) {
    const opening = Promise.withResolvers()
    const cancelled = Promise.withResolvers()
    transport.prepareRecording = async () => {
      opening.resolve()
      await cancelled.promise
    }
    const play = transport.play()
    await opening.promise
    // Cancel and press Record again while the first input is opening.
    let prepared = 0
    transport.prepareRecording = async device => {
      assert.equal(device, ctx)
      assert.ok(transport.starting)
      prepared++
      if (stop) transport.stop()
    }
    cancelled.resolve()
    await play
    assert.equal(prepared, 1)
    assert.equal(transport.starting, false)
    assert.equal(transport.playing, !stop, transport.error)
    delete transport.prepareRecording
    transport.stop()
  }
})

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

for (const pingPong of [false, true])
  test('Shift+Space never goes to the place where another song stopped' + (pingPong ? ' on its way back' : ''), async t => {
    const { s, docs, transport, run } = desk(t)
    transport.pingPong = pingPong
    s.setStep(1, 1, { velocity: 100 })
    const history = new api.MusicHistory(docs)
    t.after(() => history.close())
    docs.load(JSON.stringify({ ...JSON.parse(docs.save()), tempo: 90 }))
    for (const step of ['undo', 'redo']) {
      await transport.play()
      assert.ok(transport.playing, transport.error)
      // In sixteenths. With Ping-Pong the song turns back after 16 of them.
      run(transport.start + ((pingPong ? 20.5 : 6.5) * 15) / s.tempo)
      transport.stop()
      assert.ok(transport.stopPoint > 6)
      if (step === 'undo') {
        // An edit of the same song keeps its place.
        s.setStep(1, 5, { velocity: 80 })
        history.look()
        assert.ok(history.undo())
        assert.ok(transport.stopPoint > 6)
      }
      assert.ok(history[step]())
      transport.playOn()
      assert.deepEqual([step, transport.position], [step, 0])
      transport.stop()
    }
  })

test('Undo past Open and Swap back keeps the place where this song stopped', async t => {
  const { s, docs, transport, run } = desk(t)
  s.setStep(1, 1, { velocity: 100 })
  const history = new api.MusicHistory(docs)
  t.after(() => history.close())
  const before = history.line.at
  docs.load(JSON.stringify({ ...JSON.parse(docs.save()), tempo: 90 }))
  docs.revert()
  await transport.play()
  run(transport.start + (6.5 * 15) / s.tempo)
  transport.stop()
  assert.ok(history.go(before))
  assert.ok(transport.stopPoint > 6)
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

test('Ping-Pong waits for the next forward start to recall a queued page', async t => {
  const { s, transport, run } = desk(t)
  s.setGenerator(1, { active: 'onedrop', patches: {} })
  transport.pingPong = true
  await transport.play()
  assert.ok(transport.playing, transport.error)
  const tick = 15 / s.tempo
  const at = count => transport.start + count * tick
  const patch = () => s.generator(1).patches.onedrop
  const queue = slot => {
    const state = s.generator(1)
    Object.assign(state.patches.onedrop, { cue: slot, armed: transport.position / tick, boundary: 16 })
    s.setGenerator(1, state)
  }
  for (const [count, slot, downbeat] of [[10.5, 2, 30], [50.5, 3, 60]]) {
    run(at(count))
    queue(slot)
    assert.ok(Math.abs(transport.nextDownbeat(at(count)).at - at(downbeat)) < 1e-8)
    run(at(downbeat - .25))
    assert.equal(patch().cue, slot)
    run(at(downbeat + .25))
    assert.equal(patch().loaded, slot)
  }
})

for (const action of ['output change', 'pause', 'stop']) {
  test('Ping-Pong remembers the same instant for position and direction on ' + action, async t => {
    const { s, ctx, transport, run } = desk(t)
    s.clock(120, 8)
    transport.pingPong = true
    await transport.play()
    assert.ok(transport.playing, transport.error)
    const tick = 15 / s.tempo
    // The last returning step is almost done. The next clock read is on the way up.
    run(transport.start + 13.999 * tick)
    const before = ctx.currentTime
    if (action === 'output change') t.after(() => api.musicOutput.set({ buffer: undefined }))
    let now = before
    Object.defineProperty(ctx, 'currentTime', {
      configurable: true,
      get() {
        const value = now
        now = before + .002 * tick
        return value
      },
    })
    if (action === 'output change') api.musicOutput.set({ buffer: 512 })
    else transport[action]()
    Object.defineProperty(ctx, 'currentTime', { configurable: true, value: now, writable: true })
    if (action === 'pause') await transport.play()
    if (action === 'stop') transport.playOn()
    for (let i = 0; i < 20 && transport.starting; i++) await Promise.resolve()
    assert.ok(transport.playing, transport.error)
    run(transport.start + tick)
    assert.ok(Math.abs(transport.position / tick - .999) < 1e-8, transport.position / tick)
    transport.stop()
  })
}

test('Ping-Pong starts forward when Undo crosses an opened song on the return trip', async t => {
  const { s, docs, transport, run } = desk(t)
  s.clock(120, 8)
  transport.pingPong = true
  const original = docs.save()
  s.clock(144, 8)
  const next = docs.save()
  docs.load(original)
  const history = new api.MusicHistory(docs)
  t.after(() => history.close())
  docs.load(next)
  await transport.play()
  run(transport.start + 9.25 * 15 / 144)
  assert.equal(transport.place, 5)
  assert.ok(history.undo())
  for (let i = 0; i < 20 && transport.starting; i++) await Promise.resolve()
  assert.ok(transport.playing, transport.error)
  assert.equal(transport.pingPong, true)
  run(transport.start + 15 / 120)
  assert.equal(transport.place, 6)
})

test('Ping-Pong keeps a queued page while resizing on a return step', async t => {
  const { s, transport, run } = desk(t)
  s.setGenerator(1, { active: 'onedrop', patches: {} })
  transport.pingPong = true
  transport.setLoopRange({ start: 4, length: 8 })
  await transport.play()
  const tick = 15 / s.tempo
  const at = count => transport.start + count * tick
  run(at(14.5))
  const state = s.generator(1)
  Object.assign(state.patches.onedrop, { cue: 2, armed: 8.5, boundary: 16 })
  s.setGenerator(1, state)
  s.setBars(2)
  run(at(17.75))
  assert.equal(s.generator(1).patches.onedrop.cue, 2)
  run(at(18.25))
  assert.equal(s.generator(1).patches.onedrop.loaded, 2)
})
