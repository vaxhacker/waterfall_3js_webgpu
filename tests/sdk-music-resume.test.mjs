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
  export { StepSequence } from '@waterfallmusic/sdk/sequence'
  export { MidiLevels, TrackLevels } from '@waterfallmusic/sdk/midi-meter'
  export { ChainLevels } from '@waterfallmusic/sdk/chain-signal'
`)
const desk = t => open(t, api)

for (const hz of [32000, 44100, 48000, 88200, 96000]) test('cold setup and a whole buffer of dispatch at ' + hz, async t => {
  const { song, s, ctx, transport, struck, clicks, run } = desk(t)
  ctx.sampleRate = hz
  ctx.baseLatency = 4096 / hz
  s.clock(120, 16)
  s.setStep(1, 1, { note: 60, velocity: 100 })
  s.setStep(1, 2, { note: 61, velocity: 80 })
  let pulse
  song.update.mock.mockImplementationOnce((_seconds, _dt, origin) => {
    ctx.currentTime += .064
    pulse = typeof origin === 'function' ? origin() : origin
  })
  const create = ctx.createBufferSource.bind(ctx)
  t.mock.method(ctx, 'createBufferSource', () => {
    ctx.currentTime += ctx.baseLatency
    return create()
  }, { times: 1 })
  await transport.play()
  assert.ok(transport.playing, transport.error)
  const source = ctx.players.find(p => p.loop && p.buffer)
  assert.equal(source.offset, 0, 'the first attack still starts at frame zero')
  assert.equal(source.begin, ctx.window.start)
  assert.equal(ctx.window.start, pulse)
  assert.equal(pulse, transport.clock.origin)
  assert.ok(pulse > ctx.currentTime, 'all players are ready ahead of the opening')
  run(transport.start + .15)
  // Converting the gate clock back from milliseconds can produce a signed zero.
  const frames = events => events.map(([at, velocity]) => [Math.round(at * rate) + 0, velocity])
  assert.deepEqual(frames(clicks(.15)), [[0, 100], [6000, 80]])
  assert.deepEqual(frames(struck()), frames(clicks(.15)))
})

for (const mode of ['whole', 'range', 'bounce']) {
  test('a device batch after the cue keeps later audio aligned with MIDI, ' + mode, async t => {
    const { song, s, ctx, transport, struck, clicks, run } = desk(t)
    ctx.sampleRate = rate
    ctx.baseLatency = .024
    s.clock(120, 16)
    s.setStep(1, 1, { note: 60, velocity: 100 })
    s.setStep(1, 2, { note: 61, velocity: 80 })
    if (mode !== 'whole') transport.setLoopRange({ start: 0, length: 8 })
    transport.pingPong = mode === 'bounce'
    song.update.mock.mockImplementationOnce((_seconds, _dt, origin) => {
      ctx.currentTime = origin()
    })
    const create = ctx.createBufferSource.bind(ctx)
    t.mock.method(ctx, 'createBufferSource', () => {
      ctx.currentTime += ctx.baseLatency
      return create()
    }, { times: 1 })
    await transport.play()
    assert.ok(transport.playing, transport.error)
    const source = ctx.players.find(p => p.loop && p.buffer)
    const frame = seconds => Math.round(seconds * rate) + 0
    assert.equal(frame(source.begin - transport.start), 1152)
    assert.equal(frame(source.begin - source.offset - transport.clock.origin), 0)
    run(transport.start + .17)
    for (const events of [clicks(.17), struck()]) {
      const next = events.find(([, velocity]) => velocity === 80)
      assert.equal(frame(next[0]), 6000)
    }
  })
}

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

test('a pause keeps the running sound after two laps', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(120, 16)
  s.editChain(2, { add: 'phasewell' })
  s.editChain(2, { configure: 'phasewell', patch: { repeats: 1 } })
  s.setStep(2, 1, { note: 60, velocity: 108 })
  s.setStep(2, 16, { note: 68, velocity: 96, delayMs: 200 })
  const hear = at => ctx.listen(song.destination(2, 'Synth'), at, at + 0.125)[0]
  await transport.play()
  run(transport.start + 4.25)
  const before = hear(ctx.currentTime)
  assert.ok(before.some(x => Math.abs(x) > 0.01))
  transport.pause()
  await transport.play()
  const after = hear(transport.start)
  assert.equal(before.findIndex((x, i) => x !== after[i]), -1)
  // An unrelated note edit has to rebuild from the same place too.
  const later = hear(transport.start + 0.2)
  s.setStep(1, 4, { velocity: 80 })
  run(transport.start + 0.2)
  const edited = hear(ctx.currentTime)
  assert.equal(later.findIndex((x, i) => x !== edited[i]), -1)
})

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

for (const change of ['Loop off', 'Loop on', 'bar length', 'tempo']) {
  test(change + ' keeps the device open and the song sounding without another lead-in', async t => {
    const { s, song, ctx, transport, run } = desk(t)
    s.clock(120, 16)
    s.setStep(1, 1, { velocity: 100 })
    if (change === 'Loop on') transport.loop = false
    if (change === 'Loop off') transport.setLoopRange({ start: 0, length: 8 })
    const close = t.mock.method(ctx, 'close')
    await transport.play()
    run(transport.start + (change === 'Loop off' ? 1.08 : change === 'bar length' ? 5.85 : 0.7))
    const at = ctx.currentTime
    const position = transport.position
    if (change === 'bar length') s.clock(120, 12)
    else if (change === 'tempo') s.clock(180)
    else transport.loop = change === 'Loop on'
    await settle()
    assert.ok(transport.playing, transport.error)
    assert.equal(close.mock.callCount(), 0)
    assert.ok(ctx.window.start <= at)
    const next = (position * 120 / s.tempo) % transport.duration
    assert.ok(Math.abs(transport.position - next) < 1e-8)
    run(at + 0.08)
    // The desk's right channel plays the position in seconds.
    const sound = ctx.listen(song.destination(1), at, at + 0.08)[1]
    assert.ok(sound.every(x => x > 0.01), 'no silent samples at the change')
    assert.ok(Math.abs(sound.at(-1) - (next + 0.08)) <= 2 / rate)
  })
}

test('a tempo edit counts beats spent rendering on the running clock', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 1, { velocity: 100 })
  await transport.play()
  const { start } = transport
  run(start + 0.45)
  const render = song.receiver.render
  t.mock.method(song.receiver, 'render', () => {
    ctx.currentTime += 0.06
    return render()
  })
  s.clock(240)
  assert.ok(Math.abs(transport.position - 0.255) < 1e-6)
  run(start + 0.61)
  const sound = ctx.listen(song.destination(1), start + 0.45, start + 0.61)[1]
  assert.ok(sound.every(x => x > 0.2), 'old audio plays during the edit')
  assert.ok(Math.abs(sound.at(-1) - 0.355) <= 2 / rate)
})

test('switching Loop and changing tempo leave a held MIDI note sounding', async t => {
  const { s, song, ctx, transport, run } = desk(t)
  const gain = ctx.createGain().gain
  t.mock.method(song.instruments, 'connect', () => gain)
  song.receive('Drums', 1)
  s.clock(120, 16)
  s.setStep(1, 1, { note: 60, velocity: 100, time: 8, gate: 100 })
  await transport.play()
  const { start } = transport
  run(start + 0.25)
  transport.loop = false
  run(start + 0.5)
  s.clock(240)
  run(start + 1.1)
  // Check the internal strip gate for all four steps at the old speed
  // and four at the new one, including both changes of clock.
  for (let ms = 0; ms < 750; ms++) assert.ok(gain.at(start + ms / 1000) > 0)
  assert.equal(gain.at(start + 0.75 + 1e-9), 0)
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

for (const [delayMs, steps, dry, echo] of [[400, 4, 15, 19], [0, 16, 7, 23]])
  test('Rock Echo waits for the source and all ' + steps + ' steps, even over two laps', async t => {
    const { s, transport, run, clicks, midi } = desk(t)
    s.clock(300, 8)
    s.setStep(1, 8, { velocity: 100, note: 60, delayMs, gate: 50 })
    s.editChain(1, { add: 'rockecho' })
    s.editChain(1, { configure: 'rockecho', patch: { steps, repeats: 1, pitch: 12, wrap: 1 } })
    const tick = 15 / s.tempo
    await transport.play()
    run(transport.start + 4 * s.seconds)
    const due = []
    for (let i = 0; i < 32; i += 8) {
      if (i + dry < 32) due.push([i + dry, 60, 100])
      if (i + echo < 32) due.push([i + echo, 72, 70])
    }
    // The original precedes an echo due at the same instant.
    due.sort((a, b) => a[0] - b[0] || a[1] - b[1])
    const played = midi().filter(e => e.bytes[0] === 0x90)
      .map(e => [Math.round((e.at - transport.start) / tick), ...e.bytes.slice(1)])
      .filter(([at]) => at < 32)
    assert.deepEqual(played, due)
    // Simultaneous attacks share one click on the desk.
    const levels = new Map(due.map(([at, , velocity]) => [at, velocity]))
    assert.deepEqual(clicks(s.seconds * 4).map(([at, v]) => [Math.round(at / tick), v]), [...levels])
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

test('MIDI meters share a playing score but keep independent controller and hold state', () => {
  const s = new api.StepSequence()
  s.clock(120, 16)
  const schedule = s.midiSchedule.bind(s)
  let reads = 0
  s.midiSchedule = stage => {
    reads++
    return schedule(stage)
  }
  s.messages = () => assert.fail('a meter never needs a writable copy of the score')
  const mixer = new api.MidiLevels(s)
  const strip = new api.MidiLevels(s)
  const tracks = new api.TrackLevels(s)
  const hit = (at, length, velocity) => ({ at, length, note: 60, velocity })
  const take = notes => ({ take: { active: true, length: 16, notes } })
  // One voice lasts through two shorter strikes of the same key.
  s.setRouting(1, take([hit(0, 8, 78), hit(1, 1, 96), hit(2, 1, 30)]))
  s.setRouting(16, take([hit(15.5, 0.25, 120)]))
  mixer.observe({ source: 'midi:2:16:note60', level: 1 }, 2, 0)
  assert.equal(mixer.read(undefined, 0)[15].input, 127)
  assert.equal(strip.read(undefined, 0)[15].input, 0)
  assert.equal(reads, 0, 'paused meters need no score')
  mixer.observe(undefined, 2, 1)
  assert.equal(mixer.read(0.125, 10)[0].output, 96)
  assert.equal(mixer.read(0.5, 100)[0].output, 96, 'the louder strike is held')
  assert.equal(strip.read(0.5, 100)[0].output, 78, 'an earlier voice is still down')
  assert.equal(mixer.read(0.5, 200)[0].output, 78)
  assert.equal(tracks.read(1, 'pre', 0.5), 78)
  assert.equal(tracks.read(1, 'pre', 1 + 0.155), 0, 'tap hold ends exactly at release plus 155 ms')
  assert.equal(strip.read(0.25, 300)[0].input, 78, 'a backward seek excludes the note released here')
  assert.equal(mixer.read(1.9, 400)[15].output, 0)
  assert.equal(mixer.read(2.01, 510)[15].output, 120, 'a brief note in the lookback across the wrap')
  assert.equal(strip.read(2.11, 510)[15].output, 0, 'a gap longer than 120 ms has limited lookback')
  assert.equal(reads, 2, 'one input and one output across both views')
  s.setRouting(16, take([]))
  assert.equal(mixer.read(2.02, 520)[15].output, 0, 'an edit clears the old hold')
  assert.equal(strip.read(2.12, 520)[15].output, 0)
  assert.equal(reads, 4)
})

test('a fader sweep reuses velocity indexes until the notes change', t => {
  const s = new api.StepSequence()
  s.setStep(1, 1, { note: 60, velocity: 97 })
  const mixer = new api.MidiLevels(s)
  const tracks = new api.TrackLevels(s)
  const chain = new api.ChainLevels(s)
  const calls = ['midiSchedule', 'tap', 'chainVelocities'].map(key => t.mock.method(s, key))
  const counts = () => calls.map(fn => fn.mock.callCount())
  const read = () => [
    mixer.read(0.01)[0].output,
    tracks.read(1, 'pre', 0.01),
    chain.read(1, { before: undefined }, 0.01),
  ]
  assert.deepEqual(read(), [97, 97, 97])
  const first = counts()
  assert.ok(first.every(n => n > 0))
  for (let i = 0; i < 32; i++) {
    s.setChannel(1, { pan: 127 - i, volume: i })
    assert.deepEqual(read(), [97, 97, 97])
  }
  assert.deepEqual(counts(), first)
  s.setStep(1, 1, { velocity: 68 })
  assert.deepEqual(read(), [68, 68, 68])
  assert.ok(counts().every((n, i) => n > first[i]))
})

test('MIDI meter lookback at a wrap belongs to the lap that just finished', () => {
  const s = new api.StepSequence()
  s.clock(120, 16)
  s.setNotes(1, { length: 16, notes: [{ at: 15.5, length: 0.25, note: 60, velocity: 120, late: 1 }] })
  const view = new api.MidiLevels(s)
  const pair = (position, now) => {
    const { input, output } = view.read(position, now)[0]
    return [input, output]
  }
  assert.deepEqual(pair(1.90, 0), [0, 0])
  assert.deepEqual(pair(2.01, 110), [0, 0], 'the delayed attack is still almost one lap away')
  assert.deepEqual(pair(4.01, 2110), [120, 120], 'the lookback sees the attack on the second pass')
  const skipped = new api.MidiLevels(s)
  skipped.read(1.9, 0)
  assert.equal(skipped.read(4.01, 2110)[0].output, 120, 'a skipped lap still uses the right tail')
})
