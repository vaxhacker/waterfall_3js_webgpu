// Pause and Play, and the changes that start the clock again, must sound as if
// nothing had happened. The first round of a song lacks what the round before
// would have left: an echo over the loop point, or a note that was delayed past
// it. Every later round has it, also after a pause.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle, desk as open, rate } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { MusicTransport } from '@waterfallmusic/sdk/transport'
  export { deviceBank } from '@waterfallmusic/sdk/devices/bank'
  export { MidiLevels, TrackLevels } from '@waterfallmusic/sdk/midi-meter'
  export { ChainLevels } from '@waterfallmusic/sdk/chain-signal'
`)
const desk = t => open(t, api)
// Two microtasks: begin() waits for the audio device once.
const settle = async () => {
  await null
  await null
}

const device = {
  title: 'Test',
  help: '',
  accent: '',
  surface: '',
  presets: [],
  dials: [],
  face: () => null,
}
// Repeats each note four sixteenths later, also over the loop point.
api.deviceBank.set('test-canon', {
  ...device,
  id: 'test-canon',
  kind: 'transform',
  wraps: () => true,
  process(_, score) {
    const notes = [...score.notes]
    for (const hit of score.notes) {
      const at = hit.at + 4
      if (at < score.length) notes.push({ ...hit, at })
      else if (!score.first) notes.push({ ...hit, at: at - score.length })
    }
    return { notes }
  },
})
// One click for each note.
api.deviceBank.set('test-ping', {
  ...device,
  id: 'test-ping',
  kind: 'instrument',
  render(_, { notes, left, right, rate, tempo }) {
    for (const { at } of notes) {
      const i = Math.round((at * 15 * rate) / tempo)
      left.fill(0.9, i, i + 3)
      right.fill(0.9, i, i + 3)
    }
  },
})
/** Step 15 of a one bar song, and its echo on step 3 of the next bar. */
function canon(t) {
  const all = desk(t)
  const { s, song, ctx, transport } = all
  s.clock(120, 16)
  s.setStep(2, 15, { velocity: 100, gate: 20 })
  s.setChain(2, {
    ...s.chain(2),
    order: ['test-canon', 'test-ping'],
    patches: {},
  })
  /** Clicks of track 2 after Play, in milliseconds. */
  const pings = until => {
    const found = new Set()
    for (const bus of ctx.inputs.keys()) {
      const [left] = ctx.listen(bus, transport.start, transport.start + until, 1)
      left.forEach((level, i) => {
        if (level > 0.2 && !(left[i - 1] > 0.2)) found.add(Math.round((i * 1000) / rate))
      })
    }
    return [...found].sort((a, b) => a - b)
  }
  return { ...all, song, pings }
}

test('an echo over the loop point is still there after a pause', async t => {
  const { transport, run, pings } = canon(t)
  await transport.play()
  assert.deepEqual(pings(4.1), [1750, 2250, 3750], 'the first round has no echo from before')
  run(transport.start + 4.1)
  transport.pause()
  assert.ok(Math.abs(transport.position - 0.1) < 1e-6)
  await transport.play()
  assert.deepEqual(pings(2.5), [150, 1650, 2150])
})

test('a pause in the first round stays in the first round', async t => {
  const { transport, run, pings } = canon(t)
  await transport.play()
  run(transport.start + 0.1)
  transport.pause()
  await transport.play()
  assert.deepEqual(pings(2.5), [1650, 2150])
})

test('two pauses, Stop and a chosen place each count from the right round', async t => {
  const { transport, run, pings } = canon(t)
  await transport.play()
  run(transport.start + 2.1)
  transport.pause()
  await transport.play()
  run(transport.start + 0.05)
  transport.pause()
  await transport.play()
  assert.deepEqual(pings(0.5), [100])
  transport.stop()
  await transport.play()
  assert.deepEqual(pings(0.5), [], 'from the top')
  run(transport.start + 4.1)
  transport.seek(0.1)
  await settle()
  assert.deepEqual(pings(0.5), [], 'a place somebody chose')
})

test('Shift+Space goes on in the round where playback stopped', async t => {
  const { transport, run, pings } = canon(t)
  await transport.play()
  run(transport.start + 2.1)
  transport.stop()
  transport.playOn()
  await settle()
  assert.deepEqual(pings(0.5), [150])
})

test('Loop off lets the running round play to its end, echo and all', async t => {
  const { transport, run, pings } = canon(t)
  await transport.play()
  run(transport.start + 4.1)
  transport.loop = false
  await settle()
  assert.equal(transport.playing, true, transport.error)
  assert.ok(Math.abs(transport.position - 0.1) < 1e-6)
  assert.deepEqual(pings(3), [150, 1650], 'the round, and nothing after it')
  run(transport.start + 1)
  assert.ok(Math.abs(transport.position - 1.1) < 1e-6)
  run(transport.start + 2)
  assert.equal(transport.playing, false)
})

test('a tempo change keeps the round', async t => {
  const { s, transport, run, pings } = canon(t)
  await transport.play()
  run(transport.start + 4.1)
  s.clock(60, 16)
  await settle()
  assert.ok(Math.abs(transport.position - 0.2) < 1e-6)
  assert.deepEqual(pings(1), [300])
})

test('a faster tempo after a loop range keeps the round', async t => {
  const { s, transport, run, pings } = canon(t)
  transport.setLoopRange({ start: 0, length: 12 })
  await transport.play()
  // Just past the first jump back, so the song is in its second round.
  run(transport.start + 1.55)
  transport.setLoopRange(undefined)
  await settle()
  run(transport.start + 1.6)
  s.clock(240, 16)
  await settle()
  // Step 3 has the echo of the round before. The song stands 50 ms in, at twice the speed.
  assert.deepEqual(pings(0.6), [75])
})

test('an edit after a pause plays on in the same round', async t => {
  const { s, transport, run, pings } = canon(t)
  await transport.play()
  run(transport.start + 2.1)
  transport.pause()
  await transport.play()
  run(transport.start + 0.02)
  s.setStep(2, 5, { velocity: 100, gate: 20 })
  run(transport.start + 0.1)
  assert.deepEqual(pings(1), [150, 400, 900])
})

test('sound and MIDI keep a note that was delayed over the loop point', async t => {
  const { s, transport, run, clicks, struck } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 16, { velocity: 100, gate: 20, delayMs: 200 })
  await transport.play()
  const times = list => list.map(([at]) => Math.round(at * 1000))
  assert.deepEqual(times(clicks(2.5)), [2075])
  run(transport.start + 4.05)
  transport.pause()
  await transport.play()
  run(transport.start + 2.5)
  assert.deepEqual(times(clicks(2.4)), [25, 2025])
  assert.deepEqual(
    times(struck()).filter(at => at < 2400),
    [25, 2025],
  )
})

test('a loop range starts over after a pause, as at every jump', async t => {
  const { transport, run, pings } = canon(t)
  transport.setLoopRange({ start: 0, length: 8 })
  await transport.play()
  run(transport.start + 2.1)
  transport.pause()
  assert.ok(Math.abs(transport.position - 0.1) < 1e-6)
  await transport.play()
  assert.deepEqual(pings(0.8), [])
})

test('the note meters show what this round plays, also after a pause', async t => {
  const { s, transport, run } = canon(t)
  // Due at 2.075 s, so the first round lacks it.
  s.setStep(1, 16, { velocity: 110, gate: 20, delayMs: 200 })
  const midi = new api.MidiLevels(s)
  const tracks = new api.TrackLevels(s)
  const chain = new api.ChainLevels(s)
  const read = () => {
    const [px, ping] = midi.read(transport.elapsed, performance.now())
    return [
      px.output,
      tracks.read(1, 'pre', transport.elapsed),
      ping.output,
      chain.read(2, { before: undefined }, transport.elapsed),
    ]
  }
  assert.deepEqual(read(), [0, 0, 0, 0], 'stopped')
  await transport.play()
  run(transport.start + 0.09)
  assert.deepEqual(read().slice(0, 2), [0, 0])
  run(transport.start + 0.26)
  assert.deepEqual(read(), [0, 0, 0, 0], 'the first round')
  run(transport.start + 2.09)
  assert.deepEqual(read().slice(0, 2), [110, 110])
  run(transport.start + 2.26)
  assert.deepEqual(read().slice(2), [100, 100], 'the second round')
  run(transport.start + 4.2)
  transport.pause()
  assert.deepEqual(read(), [0, 0, 0, 0], 'paused')
  await transport.play()
  run(transport.start + 0.06)
  assert.deepEqual(read().slice(2), [100, 100], 'after a pause')
})
