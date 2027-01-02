import { MidiQueue } from './midi/score-queue.mjs'
// The loop range, the count of a bar and the cursor, up to the samples and the
// notes played by the internal score.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle, desk as open, Device, rate, Sound } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { MusicTransport, renderParts, renderSong, renderStrips } from '@waterfallmusic/sdk/transport'
  export { deviceBank, patchFor } from '@waterfallmusic/sdk/devices/bank'
  export { StepSequence } from '@waterfallmusic/sdk/sequence'
  export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
  export { devices, fresh } from '@waterfallmusic/sdk/constellation/bank'
  export { startRack } from '@waterfallmusic/sdk/constellation/scheduler'
  export { MidiGates } from '@waterfallmusic/sdk/gates'
  export * from '@waterfallmusic/sdk/loop-clock'
  export * from '@waterfallmusic/sdk/loop-audio'
  export * from '@waterfallmusic/sdk/time-signature'
`)
// The pure cuts need no desk, only somewhere to put their samples.
globalThis.AudioBuffer = Sound
const desk = t => open(t, api)
const near = (a, b, tolerance, label) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${label ?? ''} ${a} differs from ${b}`)
/** Two lists of [seconds, level] agree within one sample or so. */
function agree(heard, due, label) {
  assert.deepEqual(
    heard.map(([, level]) => Math.round(level)),
    due.map(([, level]) => level),
    label,
  )
  for (const [i, [at]] of heard.entries()) near(at, due[i][0], 2.5 / rate, label)
}

test('Pause remembers the audible side of a booked range across a jump', async t => {
  const { s, transport, run } = desk(t)
  s.clock(120, 16)
  for (const time of [.995, 1.003, 1.012]) {
    transport.setLoopRange({ start: 4, length: 4 })
    await transport.play()
    run(transport.start + .99)
    transport.setLoopRange({ start: 4, length: 6 })
    run(transport.start + time)
    const expected = time < 1 ? time : time - .5
    near(transport.position, expected, 1e-9)
    transport.pause()
    near(transport.position, expected, 1e-9)
    transport.stop()
  }
})

test('a place counts bars, beats and sixteenths', () => {
  const { placeAt, impliedSignature } = api
  const common = { length: 16, unit: 4 }
  assert.deepEqual(placeAt(0, common), [1, 1, 1])
  assert.deepEqual(placeAt(37, common), [3, 2, 2])
  assert.deepEqual(placeAt(13, { length: 14, unit: 8 }), [1, 7, 2])
  const names = Object.fromEntries(
    [1, 6, 12, 13, 14, 16, 20, 24].map(n => {
      const { beats, unit } = impliedSignature(n)
      return [n, beats + '/' + unit]
    }),
  )
  assert.deepEqual(names, {
    1: '1/16',
    6: '3/8',
    12: '3/4',
    13: '13/16',
    14: '7/8',
    16: '4/4',
    20: '5/4',
    24: '6/4',
  })
})

test('the length of a bar says how it is counted', () => {
  const s = new api.StepSequence()
  s.clock(140, 12)
  assert.deepEqual(s.signature, { beats: 3, unit: 4 })
  const copy = new api.StepSequence()
  copy.replaceFrom(s)
  assert.deepEqual([copy.length, copy.signature], [12, { beats: 3, unit: 4 }])
  s.clock(90)
  assert.deepEqual([s.length, s.signature], [12, { beats: 3, unit: 4 }], 'a tempo keeps it')
  s.clock(90, 14)
  assert.deepEqual(s.signature, { beats: 7, unit: 8 })
})

test('the cursor goes to a sixteenth, with swing and in every bar', async t => {
  const { s, song, transport, run } = desk(t)
  s.setStep(1, 1, { velocity: 90, bar: 4 })
  assert.equal(s.bars, 4)
  for (const [tempo, length, swing] of [
    [120, 16, 0],
    [97, 13, 33],
    [300, 7, 50],
    [131, 24, 17],
  ]) {
    s.clock(tempo, length)
    song.tune({ audioSwing: swing })
    for (let step = 0; step < length * 4; step++) {
      transport.cue(step)
      assert.equal(transport.place, step, `${tempo}/${length}/${swing}`)
    }
    transport.cue(length * 4 + 9)
    assert.equal(transport.place, length * 4 - 1)
    transport.cue(-3)
    assert.equal(transport.place, 0)
  }
  song.tune({ audioSwing: 0 })
  s.clock(120, 16)
  await transport.play()
  run(0.3)
  transport.cue(20)
  await null
  await null
  assert.equal(transport.playing, true, transport.error)
  assert.equal(transport.place, 20)
})

test('Shift+Space goes on from where playback last stopped', async t => {
  const { transport, run } = desk(t)
  await transport.play()
  run(transport.start + 0.7)
  transport.stop()
  assert.equal(transport.position, 0)
  transport.playOn()
  near(transport.position, 0.7, 1e-9)
  await null
  await null
  run(transport.start + 0.2)
  transport.playOn()
  assert.equal(transport.playing, false)
  near(transport.position, 0.9, 1e-9)
  transport.cue(0)
  transport.playOn()
  near(transport.position, 0.9, 1e-9, 'the cursor moved, the stop point did not')
})

test('the loop clock runs up to the range, jumps, and follows a change without losing its place', () => {
  const { LoopClock, fittedRange } = api
  const clock = new LoopClock({ start: 16, length: 8 }, 64, 4)
  const at = (list, c = clock) => list.map(n => c.at(n))
  assert.deepEqual(at([4, 20, 23.5, 24, 31.5, 32, 40]), [4, 20, 23.5, 16, 23.5, 16, 16])
  assert.deepEqual(
    at([50, 63, 64, 71.5, 72], new LoopClock({ start: 16, length: 8 }, 64, 50)),
    [50, 63, 16, 23.5, 16],
    'a start behind the range plays the song out first',
  )
  // 4 to 24, then 16 to 24. At 26 the song is at 18.
  clock.change({ start: 16, length: 16 }, 26)
  assert.deepEqual(at([26, 39, 40, 55, 56]), [18, 31, 16, 31, 16])
  clock.change(undefined, 41)
  assert.equal(clock.jumps, false)
  assert.deepEqual(at([41, 87, 88, 152]), [17, 63, 0, 0])
  const whole = new LoopClock(undefined, 16, 0)
  whole.change(undefined, 40, 64)
  assert.equal(whole.straight, true)
  whole.change({ start: 32, length: 16 }, 170)
  assert.deepEqual(at([170, 175.5, 176, 192], whole), [42, 47.5, 32, 32])
  // The song loses its last bars while bar 3 plays: go on at the same beat.
  whole.change(undefined, 180, 16)
  assert.deepEqual(at([180, 191, 192], whole), [4, 15, 0])
  assert.deepEqual(fittedRange({ start: 32, length: 32 }, 48), {
    start: 32,
    length: 16,
  })
  assert.equal(fittedRange({ start: 32, length: 32 }, 16), undefined)
  assert.equal(fittedRange({ start: 0, length: 32 }, 16), undefined)
})

/** Four bars that can be told apart: every bar starts with 40 and ends with 100,
 * bar 2 has a 60 on beat 2 and bar 3 an 80 on beat 3. */
function fourBars(s) {
  s.setStep(1, 1, { note: 60, velocity: 40, gate: 20 })
  s.setStep(1, 5, { note: 62, velocity: 60, gate: 20, bar: 4, shift: 1 })
  s.setStep(1, 9, { note: 64, velocity: 80, gate: 20, bar: 4, shift: 2 })
  s.setStep(1, 16, { note: 65, velocity: 100, gate: 20 })
  assert.equal(s.bars, 4)
}
const row = [
  [0, 40],
  [15, 100],
  [16, 40],
  [20, 60],
  [31, 100],
  [32, 40],
  [40, 80],
  [47, 100],
  [48, 40],
  [63, 100],
]
/** The attacks of a list of [from, to] in steps, played one after the other. */
function expected(runs, tick, until) {
  const out = []
  let elapsed = 0
  for (const [from, to] of runs) {
    for (const [step, level] of row)
      if (step >= from && step < to && (elapsed + step - from) * tick < until - 1e-6)
        out.push([(elapsed + step - from) * tick, level])
    elapsed += to - from
  }
  return out
}

test('sound and MIDI jump together, wherever Play starts', async t => {
  const { s, transport, run, struck, clicks, place, ctx } = desk(t)
  for (const [tempo, start, length, from] of [
    [120, 16, 24, 0],
    [137, 20, 21, 25],
    [97, 16, 16, 50],
    [300, 40, 1, 40],
    [220, 0, 48, 12],
  ]) {
    s.clock(tempo, 16)
    fourBars(s)
    const tick = 15 / tempo
    transport.setLoopRange({ start, length })
    assert.deepEqual(transport.loopRange, { start, length })
    transport.cue(from)
    await transport.play()
    assert.equal(transport.error, '')
    const until = 90 * tick
    run(transport.start + until + 0.001)
    const end = start + length
    const runs = [[from, from < end ? end : 64], ...Array(95).fill([start, end])]
    const due = expected(runs, tick, until)
    const label = JSON.stringify([tempo, start, length, from])
    agree(
      struck().filter(([at]) => at < until - 1e-6),
      due,
      'MIDI ' + label,
    )
    agree(clicks(until), due, 'sound ' + label)
    // The right side of the test tone says where in the song it is.
    let elapsed = 0
    for (const [a, b] of runs.slice(0, 4)) {
      const middle = (elapsed + (b - a) / 2) * tick
      if (middle < until) near(place(middle), (a + (b - a) / 2) * tick, 2 / rate, 'place ' + label)
      elapsed += b - a
    }
    // One player repeats by itself, so a tab that sleeps keeps the loop.
    const looping = ctx.players.filter(p => p.loop && p.end > ctx.currentTime)
    assert.equal(looping.length, 1, label)
    near(looping[0].loopEnd - looping[0].loopStart, length * tick, 1e-12, label)
    transport.stop()
    ctx.players.length = 0
    ctx.currentTime += 1
  }
})

test('a new range takes over while the song plays, with no attack lost or doubled', async t => {
  const { s, transport, run, struck, clicks, ctx } = desk(t)
  s.clock(120, 16)
  fourBars(s)
  const tick = 15 / 120
  await transport.play()
  const at = step => transport.start + step * tick
  run(at(18))
  const before = ctx.players.length
  // At step 18 the song is in bar 2. Loop bars 2 and 3.
  transport.setLoopRange({ start: 16, length: 32 })
  assert.equal(ctx.players.length, before + 1, 'one player takes over')
  run(at(60))
  near(transport.position, 28 * tick, 1e-6, '48 to 60 is 16 to 28')
  // Shorten it to bar 2, whose end is 4 steps ahead, then drop it at 72.
  transport.setLoopRange({ start: 16, length: 16 })
  run(at(72.5))
  transport.setLoopRange()
  assert.deepEqual(transport.loopRange, { start: 0, length: 64 })
  run(at(150))
  near(transport.position, 38 * tick, 1e-6, '72.5 was 24.5, and the whole song has 64')
  const until = 149.5 * tick
  const due = expected(
    [
      [0, 48],
      [16, 32],
      [16, 64],
      [0, 64],
    ],
    tick,
    until,
  )
  agree(clicks(until), due, 'sound')
  agree(
    struck().filter(([time]) => time < until),
    due,
    'MIDI',
  )
  assert.equal(transport.playing, true)
})

test('a note held over the loop start sounds from there, and none hangs', async t => {
  const { s, transport, run, midi } = desk(t)
  s.clock(120, 16)
  // From step 13 for eight steps, so over the loop start at 16.
  s.setStep(1, 13, { note: 50, velocity: 90, gate: 100, time: 2 })
  s.setStep(1, 9, { note: 70, velocity: 80, gate: 100, time: 6 })
  transport.setLoopRange({ start: 12, length: 3 })
  await transport.play()
  const tick = 15 / 120
  run(transport.start + 21 * tick + 0.001)
  transport.stop()
  const held = new Map()
  const notes = []
  for (const {
    bytes: [status, note, velocity],
    at,
  } of midi()) {
    const step = Math.round(((at - transport.start) / tick) * 100) / 100
    if (status === 0x90 && velocity) {
      assert.ok(!held.has(note), 'a second attack without a release')
      held.set(note, step)
    } else if (status === 0x80 || !velocity) {
      if (held.has(note)) notes.push([note, held.get(note), step])
      held.delete(note)
    }
  }
  assert.equal(held.size, 0, 'nothing hangs after Stop')
  // Up to 15, then 12 to 15 again and again. Note 70 is held from 8 to 14.
  assert.deepEqual(notes.filter(([note]) => note === 70).slice(0, 3), [
    [70, 8, 14],
    [70, 15, 17],
    [70, 18, 20],
  ])
  assert.deepEqual(notes.filter(([note]) => note === 50).slice(0, 3), [
    [50, 12, 14],
    [50, 15, 17],
    [50, 18, 20],
  ])
})

test('the seam has no click, and an attack on the loop start keeps its edge', () => {
  const tick = 0.125
  const sound = new Sound({ length: 8 * rate })
  const [left, right] = sound.sides
  const tone = 2 * Math.PI * 101.3
  for (let i = 0; i < left.length; i++) left[i] = Math.sin((tone * i) / rate)
  right[2 * rate] = 1
  for (const [start, length, from] of [
    [16, 13, 0],
    [16, 1, 16],
    [3, 7, 40],
    [0, 5, 2],
  ]) {
    const loop = new api.LoopClock({ start, length }, 64, from)
    const takes = api.loopTakes({ buffer: sound }, { origin: 0, loop }, tick, from * tick)
    const out = [[], []]
    for (const { buffer, at, offset, loop: again, until = (from + 60) * tick } of takes)
      for (let time = at; time < until - 1e-9; time += 1 / rate) {
        let place = offset + time - at
        if (again && place >= again.to - 1e-9)
          place = again.from + ((place - again.from + 1e-9) % (again.to - again.from))
        for (const [i, side] of out.entries()) side.push(buffer.getChannelData(i)[Math.round(place * rate)])
      }
    let step = 0
    for (let i = 1; i < out[0].length; i++) step = Math.max(step, Math.abs(out[0][i] - out[0][i - 1]))
    // The tone itself moves by up to 0.0133 from frame to frame, and the 5 ms
    // crossfade between two phases of it adds at most 2 / 240.
    assert.ok(step < 0.0133 + 2 / 240 + 1e-3, `${start}+${length}: a step of ${step}`)
    if (start === 16) assert.ok(out[1].filter(level => level === 1).length >= 3, 'full edge every time')
  }
})

test('a loop reads the first pass, not the wrapped tail, and goes on in the repeating one', () => {
  // Three patterns long: a clean opening pass, then one that repeats.
  const span = 1000.5 / rate
  const sound = new Sound({ length: 2002, numberOfChannels: 1 })
  sound.sides[0].forEach((_, i, side) => {
    side[i] = i
  })
  const repeat = { from: 1000 / rate, to: 1000 / rate + span }
  const { buffer, base } = api.cutLoop({ buffer: sound, repeat }, 0, 3800 / rate, 0)
  assert.equal(base, 0)
  const heard = [0, 999, 1000, 1999, 2000, 2001, 3000].map(i => buffer.sides[0][i])
  assert.deepEqual(heard, [0, 999, 1000, 1999, 2000, 1000, 1999])
})

test('the rack reads the same place, with swing and a loop of two steps', async t => {
  const { s, song, transport, run } = desk(t)
  s.clock(120, 16)
  fourBars(s)
  const tick = 15 / 120
  const pulses = [],
    notes = []
  const create = (_, output) => ({
    update() {},
    close() {},
    pulse(_patch, { step, time }) {
      pulses.push([step, time])
    },
    trigger(_patch, { step, time }, _note, velocity) {
      notes.push([step, time, velocity])
    },
  })
  t.mock.method(api.devices.foreverfalls, 'create', create)
  t.mock.method(api.devices.trailglass, 'create', create)
  const slot = id => ({ ...api.fresh(id), on: true, level: 100 })
  song.setConstellation({
    foreverfalls: slot('foreverfalls'),
    trailglass: { ...slot('trailglass'), channel: 1 },
  })
  // Swung, so that odd steps are late, and the range starts on one.
  song.tune({ audioSwing: 30 })
  transport.setLoopRange({ start: 31, length: 2 })
  await transport.play()
  assert.equal(transport.error, '')
  run(transport.start + 45 * tick)
  const place = elapsed => (elapsed < 33 ? elapsed : 31 + ((elapsed - 33) % 2))
  const due = Array.from({ length: 45 }, (_, i) => [place(i), (i + (place(i) % 2 ? 0.3 : 0)) * tick])
  assert.deepEqual(
    pulses.slice(0, 45).map(([step]) => step),
    due.map(([step]) => step),
  )
  for (const [i, [, time]] of pulses.slice(0, 45).entries()) near(time - transport.start, due[i][1], 1e-9)
  const looped = notes.filter(([, time]) => time > transport.start + 32.5 * tick)
  assert.deepEqual(
    looped.slice(0, 4).map(([step, , velocity]) => [step, velocity]),
    [
      [31, 100],
      [32, 40],
      [31, 100],
      [32, 40],
    ],
  )
})

test('a sustaining rack releases at a jump and picks up the keys held at the loop start', async t => {
  const { s, song, transport, run } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 1, { note: 60, velocity: 90, gate: 100, time: 2 })
  s.setStep(1, 3, { note: 64, velocity: 90, gate: 100, time: 4 })
  const heard = []
  t.mock.method(api.devices.facets, 'create', () => ({
    update() {}, close() {}, pulse() {},
    trigger(_patch, { time }, note, _velocity, duration) {
      heard.push([note, Math.round((time - transport.start) * 8), Math.round(duration * 8)])
    },
  }))
  song.setConstellation({ facets: { ...api.fresh('facets'), on: true, channel: 1 } })
  transport.setLoopRange({ start: 1, length: 2 })
  await transport.play()
  run(transport.start + .8)
  assert.deepEqual(heard.slice(0, 6), [
    [60, 0, 2], [64, 2, 1], [60, 3, 1], [64, 4, 1], [60, 5, 1], [64, 6, 1],
  ])
})

for (const [start, delayMs] of [[0, 60], [0, 150], [1, 150]]) {
  test(`rack and MIDI keep the same ${delayMs} ms delay around step ${start} of a swung loop`, async t => {
    const { s, song, transport, run, struck } = desk(t)
    s.clock(120, 16)
    s.setStep(1, 1, { velocity: 90, delayMs, gate: 10 })
    song.tune({ audioSwing: 50 })
    const heard = []
    t.mock.method(api.devices.trailglass, 'create', () => ({
      update() {},
      close() {},
      pulse() {},
      trigger(_patch, { time }) {
        heard.push(Math.round((time - transport.start) * 1000))
      },
    }))
    song.setConstellation({ trailglass: { ...api.fresh('trailglass'), on: true, channel: 1 } })
    transport.setLoopRange({ start, length: 1 })
    await transport.play()
    run(transport.start + 0.51)
    const due = struck().map(([time]) => Math.round(time * 1000)).filter(ms => ms < 500)
    assert.deepEqual(heard.filter(ms => ms < 500), due)
  })
}

// Listen at the last handoff to a rack instrument, with the real host and clock.
function listen(t, id, notes) {
  t.mock.method(api.devices[id], 'create', () => ({
    update() {},
    close() {},
    trigger(_patch, { time }, _note, velocity, duration) {
      notes.push([time, velocity, duration])
    },
  }))
  return { ...api.fresh(id), on: true, channel: 1 }
}
const since = (notes, start) => notes.map(([time, velocity]) => [time - start, velocity])

test('Play and export restore held keys once and leave one-shots alone', async t => {
  const { s, song, transport, run, struck } = desk(t)
  const held = [], shots = []
  song.receive('Wf33', 0)
  song.setConstellation({ facets: listen(t, 'facets', held), trailglass: listen(t, 'trailglass', shots) })
  s.clock(120, 16)
  s.setStep(1, 9, { note: 70, velocity: 80, gate: 100, time: 6 })
  s.setStep(1, 13, { note: 64, velocity: 90, gate: 100, delayMs: 50 })
  // Start a quarter of a sixteenth past tick 12, before the delayed key.
  const tick = 15 / s.tempo
  const start = 12.25 * tick
  const due = [[0, 80], [.05 - .25 * tick, 90]]
  const check = origin => {
    agree(since(held, origin), due, 'sustaining keys')
    agree(since(shots, origin), due.slice(1), 'one-shots')
    near(held[0][2], 1.75 * tick, 1e-9)
    near(held[1][2], tick, 1e-9)
    assert.equal(shots[0][2], undefined)
  }
  transport.seek(start)
  await transport.play()
  assert.equal(transport.error, '')
  run(transport.start + .01)
  song.tune({ audioMixSynthPan: 12 })
  run(transport.start + .25)
  agree(struck(), due, 'MIDI')
  check(transport.start)
  transport.stop()
  held.length = shots.length = 0
  globalThis.OfflineAudioContext = class extends Device {
    constructor(channels, length) {
      super()
      this.length = length
    }
    schedule() {}
    async suspend(at) { this.currentTime = at }
    async startRendering() { return new Sound({ length: this.length }) }
  }
  await api.renderSong(song, .25, undefined, { start })
  check(0)
})

test('a key held at the same pitch and time in both bars stays down across the jump', async t => {
  const { s, song, transport, run, struck } = desk(t)
  const held = []
  song.setConstellation({ facets: listen(t, 'facets', held) })
  s.clock(120, 16)
  s.setStep(2, 1, { velocity: 1, bar: 2 })
  s.setStep(1, 3, { note: 70, velocity: 80, gate: 100, time: 4 })
  // At tick 20 the key struck at 18 is the one at 2 when we return to 4.
  transport.setLoopRange({ start: 4, length: 16 })
  await transport.play()
  run(transport.start + 4.9)
  assert.equal(transport.error, '')
  const tick = 15 / s.tempo
  agree(struck(), [2, 18, 34].map(step => [step * tick, 80]), 'MIDI')
  agree(since(held, transport.start), struck(), 'rack')
  for (const [, , duration] of held) near(duration, 4 * tick, 1e-9)
})

test('a delayed note can fall between the start of the range and its first swung pulse', async t => {
  const { s, song, transport, run, struck, clicks } = desk(t)
  const heard = []
  song.setConstellation({ trailglass: listen(t, 'trailglass', heard) })
  s.clock(120, 16)
  song.tune({ audioSwing: 30 })
  // Step 3 strikes at 400 ms. Play from 375 ms, before the pulse at 412.5 ms.
  s.setStep(1, 3, { velocity: 90, delayMs: 150, gate: 10 })
  transport.setLoopRange({ start: 3, length: 2 })
  transport.seek(.375)
  await transport.play()
  assert.equal(transport.error, '')
  run(transport.start + .4)
  const due = [[.025, 90], [.275, 90]]
  agree(clicks(.4), due, 'audio')
  agree(struck(), due, 'MIDI')
  agree(since(heard, transport.start), due, 'rack')
})

test('rack, MIDI and strip gates agree on both passes of a swung range', t => {
  const { s, song, ctx } = desk(t)
  const notes = []
  song.setConstellation({ facets: listen(t, 'facets', notes) })
  song.receive('Drums', 1)
  const gain = ctx.createGain().gain
  t.mock.method(song.instruments, 'connect', () => gain)
  s.clock(120, 16)
  // Two bars let any of the 16 starts cross a bar line.
  s.setStep(2, 1, { velocity: 1, bar: 2 })
  const tick = 15 / s.tempo
  const edges = [0, 1, 50, 124, 125, 126, 100, 150, 200, 250, 375, 400]
  const extended = { ...song.settings }
  for (let swing = 0; swing <= 60; swing++) {
    // The dial stops at 50%. Feed the same song clock up to 60% here.
    if (swing <= 50) song.tune({ audioSwing: swing })
    else {
      if (swing === 51) t.mock.getter(song, 'settings', () => extended)
      extended.audioSwing = swing
    }
    // Sweep every millisecond, 16 delays per bar. Then repeat around the
    // edges of a 125 ms sixteenth, including the exact cut.
    const delay = step => swing * 16 <= 400
      ? Math.min(400, swing * 16 + step - 1)
      : edges[swing % edges.length]
    // Short gates and distinct velocities let us hear each attack separately.
    song.batch(() => {
      for (let step = 1; step <= 16; step++)
        s.setStep(1, step, { note: 60 + step, velocity: 70 + step, gate: 1, delayMs: delay(step) })
    })
    for (let length = 1; length <= 16; length++) {
      const start = (swing + Math.floor(length / 2)) % 16
      const loop = new api.LoopClock({ start, length }, 32, start)
      const origin = -start * tick
      const end = 2 * length * tick
      const wire = []
      const port = {
        clear() {},
        send([status, , velocity], ms) {
          if (status === 0x90 && ms / 1000 < end - 1e-9) wire.push([ms / 1000, velocity])
        },
      }
      ctx.currentTime = 0
      gain.steps.length = 0
      const midi = new MidiQueue(port, s, { origin, start: 0, end, loop }, new Set([1]))
      const gates = new api.MidiGates(song, ctx, ctx, origin, 0, end, loop)
      const rack = api.startRack(song, ctx, ctx, 0, origin, end, end, loop)
      for (; ctx.currentTime < end; ctx.currentTime += 0.05) {
        midi.schedule(ctx.currentTime, ctx.currentTime * 1000)
        gates.schedule()
        rack.pump(ctx.currentTime)
      }
      const label = JSON.stringify({ start, length, swing, firstDelayMs: delay(1) })
      const opened = gain.steps
        .filter(({ value }, i, steps) => value && value !== steps[i - 1]?.value)
        .map(({ time, value }) => [time, 127 * value])
      agree(opened, wire, 'gate ' + label)
      agree(notes.splice(0), wire, 'rack ' + label)
      rack.close()
      gates.close()
    }
  }
})

test('a MIDI modulator leaves the intro behind when the range repeats', async t => {
  const { s, song, transport, run } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 3, { velocity: 90, note: 56 })
  s.setStep(1, 11, { velocity: 102, note: 72 })
  const curve = api.fresh('cascade8')
  // A pattern instrument hears every pulse, so it can tell which value it got.
  const falls = api.fresh('foreverfalls')
  const { max } = api.devices.foreverfalls.dials.find(({ key }) => key === 'interval')
  // A flat high curve turns the dial all the way up after a matching note.
  Object.assign(curve.patch, { noteSource: 1, points: 2, point0_0: 100, point0_1: 100 })
  curve.destinations[0] = 'foreverfalls/interval'
  const pulses = []
  let current
  t.mock.method(api.devices.foreverfalls, 'create', () => ({
    update({ interval }) { current = interval },
    pulse({ interval }, { step }) { pulses.push([step, interval]) },
    close() {},
  }))
  const follow = noteFilter => song.setConstellation({
    foreverfalls: { ...falls, on: true },
    cascade8: { ...curve, on: true, level: 100, channel: 1, patch: { ...curve.patch, noteFilter } },
  })
  follow(-1)
  transport.setLoopRange({ start: 8, length: 5 })
  await transport.play()
  run(transport.start + 6 * 0.125)
  transport.setLoopRange({ start: 8, length: 4 })
  assert.equal(current, max, 'moving the end has not jumped yet')
  run(transport.start + 12.5 * 0.125)
  assert.equal(current, falls.patch.interval, 'the jump starts a new run')
  run(transport.start + 14.5 * 0.125)
  assert.equal(current, max, 'note 72 inside the range still triggers')
  follow(56)
  run(transport.start + 18.5 * 0.125)
  assert.equal(transport.error, '')
  assert.deepEqual(pulses.filter(([step]) => step === 8).map(([, interval]) => interval), [
    max, falls.patch.interval, falls.patch.interval,
  ])
  assert.equal(current, falls.patch.interval, 'the live dial follows the same attacks')
})

test('a rack attack booked before a late range change stays with MIDI and the player', async t => {
  const { s, song, transport, run, struck, clicks } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 1, { velocity: 90, gate: 10 })
  s.setStep(1, 9, { velocity: 55, gate: 10 })
  const heard = []
  t.mock.method(api.devices.trailglass, 'create', () => ({
    update() {},
    close() {},
    pulse() {},
    trigger(_patch, { time }, _key, velocity) {
      heard.push([time - transport.start, velocity])
    },
  }))
  song.setConstellation({ trailglass: { ...api.fresh('trailglass'), on: true, channel: 1 } })
  transport.setLoopRange({ start: 0, length: 8 })
  await transport.play()
  run(transport.start + .99)
  transport.setLoopRange()
  run(transport.start + 3.1)
  agree(heard, struck(), 'rack')
  agree(clicks(3.1), struck(), 'sound')
})

test('strip gates open and close with the loop', async t => {
  const { s, song, ctx } = desk(t)
  s.clock(120, 16)
  fourBars(s)
  const tick = 15 / 120
  const { MidiGates, LoopClock } = api
  const steps = []
  const gain = {
    cancelScheduledValues() {},
    setValueAtTime(level, time) {
      steps.push([time / tick, level])
    },
  }
  t.mock.method(song.instruments, 'connect', () => gain)
  song.receive('Drums', 1)
  const loop = new LoopClock({ start: 12, length: 8 }, 64, 0)
  const gates = new MidiGates(song, ctx, ctx, 0, 0, Infinity, loop)
  while (ctx.currentTime < 40 * tick) {
    ctx.currentTime += 0.1
    gates.schedule()
  }
  const opened = steps
    .filter(([time, level]) => level > 0 && time < 40)
    .map(([time, level]) => [Math.round(time * 100) / 100, Math.round(level * 127)])
  // Bar 1 begins with 40, step 15 has 100, bar 2 begins with 40 and the range ends at 20.
  assert.deepEqual(opened, [
    [0, 40],
    [15, 100],
    [16, 40],
    [23, 100],
    [24, 40],
    [31, 100],
    [32, 40],
    [39, 100],
  ])
  gates.close()
})

test('exporting one track through a group leaves out the instrument on the group itself', async t => {
  const { song } = desk(t)
  const a = song.addAudioTrack(), group = song.addAudioTrack()
  song.routeStrip(a, group)
  // WF-33 plays into the track and Glassfin directly into the group.
  song.receive('Wf33', 1)
  song.routeAudio(1, a)
  const take = new Sound({ length: rate })
  for (const side of take.sides) side.fill(.1)
  t.mock.method(Object.getPrototypeOf(song.receiver), 'render', () => take)
  song.sequence.editChain(2, { add: 'glassfin' })
  song.sequence.setChannel(2, { volume: 127 })
  song.sequence.setStep(2, 1, { note: 60, velocity: 100 })
  song.routeAudio(2, group)
  t.mock.method(api.deviceBank.get('glassfin'), 'render', (_, { left, right }) => {
    left.fill(.4)
    right.fill(.4)
  })
  const direct = []
  globalThis.OfflineAudioContext = class extends Device {
    constructor(numberOfChannels, length, sampleRate) {
      super()
      Object.assign(this, { numberOfChannels, length, sampleRate })
    }
    schedule() {}
    suspend() {}
    async startRendering() {
      // Both inputs feed Main through the group. Measure them before summing.
      const read = bus => Math.round(100 * this.listen(bus, .005, .005 + 1 / rate)[0][0])
      direct.push([read(a), read(group)])
      return new Sound(this)
    }
  }
  await api.renderStrips(song, [a, group], .01, { mixed: true }, () => {})
  assert.deepEqual(direct, [[10, 0], [10, 40]])
})

function offlineDesk(t, meter = () => 0, readMixer = false) {
  // The mixer is plain wires here and reads no faders. Working them out for every
  // block of the export would take most of the time.
  if (!readMixer) t.mock.method(api.MusicProject.prototype, 'frame', () => ({}))
  /** What an offline device was told to play: its length in frames, and for each
   * player its times, its cut and the first frames of its clicks. */
  const files = []
  class Offline extends Device {
    constructor(channels, length) {
      super()
      this.length = length
      // The mixer is plain wires here, so Main is the loudspeaker.
      this.output = this.destination
      files.push(this)
    }
    createChannelSplitter() {
      return this.node()
    }
    createAnalyser() {
      return this.node({ fftSize: 2048, getFloatTimeDomainData: samples => samples.fill(meter(this.currentTime)) })
    }
    schedule() {}
    async suspend(at) {
      this.currentTime = at
    }
    async startRendering() {
      return new Sound({ length: this.length })
    }
  }
  globalThis.OfflineAudioContext = Offline
  return files
}

const peak = samples => samples.reduce((high, x) => Math.max(high, Math.abs(x)), 0)

test('One Wave keeps the last release across the downbeat just as in a longer render', async t => {
  const { s, song, ctx, transport } = desk(t)
  const files = offlineDesk(t)
  s.clock(120, 16)
  s.editChain(2, { add: 'onewave' })
  const bus = song.destination(2, 'Synth')
  const note = { at: 30, length: 1, note: 48, velocity: 100 }
  for (const [release, length] of [[200, 1], [8000, 2]]) {
    s.setNotes(2, { length: 32, notes: [{ ...note, length }] })
    s.editChain(2, { configure: 'onewave', patch: { release } })
    await transport.play()
    const live = ctx.listen(bus, transport.start, transport.start + 10)
    transport.stop()
    await api.renderSong(song, 10)
    const file = files.at(-1).listen(bus, 0, 10)
    // Also play five bars as a single, uninterrupted score. Playback and
    // the ordinary file can share a renderer, so compare both to this.
    const copy = new api.MusicProject()
    copy.sequence.replaceFrom(s)
    copy.sequence.loopBars(0, 10)
    const straight = api.renderParts(copy, false).voices.find(v => v.channel === 2 && v.source === 'Synth')
    for (const side of [0, 1]) {
      const reference = straight.buffer.getChannelData(side)
      assert.equal(peak(live[side].subarray(0, rate)), 0, 'no tail before the first note')
      for (const at of [4, 8]) {
        const from = at * rate - 480
        const until = at * rate + rate / 4
        assert.ok(peak(reference.subarray(at * rate, until)) > 0.01)
        for (const sound of [live, file]) {
          const error = peak(reference.slice(from, until).map((x, i) => x - sound[side][from + i]))
          assert.ok(error < 1e-6, `${release} ms release at ${at} s differs by ${error}`)
        }
      }
    }
  }
})

// Stand in for a long release with its only hit in the very last sample.
function lateRelease(t, song) {
  t.mock.method(Object.getPrototypeOf(song.receiver), 'render', () => {
    const buffer = new Sound({ length: (song.sequence.seconds + 64) * rate })
    buffer.sides[0][buffer.length - 1] = 0.5
    return buffer
  })
}

for (const delay of [0, 6])
  test('a loop export hears the last release through a ' + delay + ' s delay', async t => {
    const { s, song } = desk(t)
    s.clock(300, 16)
    lateRelease(t, song)
    const length = 2 * s.seconds // exactly 75 offline blocks
    const hit = length + 64 + delay
    let heard = false
    const files = offlineDesk(t, now => {
      if (now < hit - 1 / rate || now >= hit + 1023 / rate) return 0
      heard = true
      return 0.5
    })
    await api.renderSong(song, length, undefined, { wrap: true })
    assert.ok(heard, 'the meter reached the last hit')
    assert.ok(files[0].currentTime >= hit + 6, 'waited for another echo')
  })

test('a shorter release on the next track leaves room for the longest one', async t => {
  const { s, song } = desk(t)
  lateRelease(t, song)
  s.editChain(2, { add: 'onewave' })
  s.setStep(2, 1, { note: 60, velocity: 100 })
  s.editChain(2, { configure: 'onewave', patch: { release: 1500 } })
  const files = offlineDesk(t)
  await api.renderSong(song, s.seconds, undefined, { wrap: true })
  assert.equal(files[0].length / rate, s.seconds + 64 + 15)
})

test('individual tracks fit the offline memory budget with a long release', async t => {
  const { song } = desk(t)
  lateRelease(t, song)
  // Inspect the first allocation request without reserving half a gigabyte.
  const request = {}
  globalThis.OfflineAudioContext = class {
    constructor(channels, length) {
      Object.assign(request, { channels, length })
      throw Error('allocation measured')
    }
  }
  while (song.tracks.audio.length < 16) song.addAudioTrack()
  await assert.rejects(api.renderStrips(song, song.tracks.audio, 16, { wrap: true }, () => {}), /allocation measured/)
  assert.equal(request.length / rate, 16 + 64 + 15)
  assert.ok(request.channels * request.length * 4 <= 2 ** 29)
})

function sameSound(a, b) {
  assert.equal(a.length, b.length)
  assert.ok(peak(a) > 0.01, 'a sound to compare')
  assert.equal(a.findIndex((x, i) => x !== b[i]), -1, 'first differing sample')
}

// The last open hat rings into the next lap. A dry insert must preserve
// those samples, including the natural slope across the downbeat.
function dryDrums(t, id, patch) {
  const { s, song } = desk(t)
  s.clock(96, 16)
  s.editChain(2, { add: 'legowelt' })
  s.setNotes(2, { length: 64, notes: [{ at: 63.75, length: 0.25, note: 41, velocity: 127 }] })
  const render = () => {
    const { voices } = api.renderParts(song, true)
    const { buffer } = voices.find(p => p.channel === 2 && p.source === 'Synth')
    return [0, 1].map(side => buffer.getChannelData(side).slice())
  }
  s.editChain(2, { add: id })
  const configure = values => s.editChain(2, { configure: id, patch: values })
  configure(patch)
  s.editChain(2, { bypass: id, off: true })
  const reference = render()
  s.editChain(2, { bypass: id, off: false })
  const dry = render()
  for (const [side, expected] of reference.entries()) {
    const repeat = expected.length - 10 * rate
    assert.ok(peak(expected.subarray(repeat, repeat + 0.008 * rate)) > 0.01, 'the hat crosses the downbeat')
    sameSound(expected, dry[side])
  }
  return { reference, change: values => { configure(values); return render() } }
}

test('a completely dry Slipgate leaves a repeating DRUMWELT tail untouched', t => {
  const { reference, change } = dryDrums(t, 'slipgate', { mix: 0 })
  const wet = change({ mix: 1 })
  for (const [side, expected] of reference.entries())
    assert.ok(wet[side].some((x, i) => x !== expected[i]), 'the wet insert still processes audio')
})

test('dry Slice Print keeps the DRUMWELT loop intact while its output gain still works', t => {
  const { reference, change } = dryDrums(t, 'riffle', { wet: 0, gain: 0 })
  const lower = change({ gain: -6 })
  for (const [side, expected] of reference.entries()) {
    // Compare the attack just before the join. The decay crosses into the next pass.
    const end = expected.length - 10 * rate
    const attack = samples => peak(samples.subarray(end - 1200, end))
    assert.ok(attack(expected) > 0.01)
    near(attack(lower[side]), attack(expected) * 10 ** (-6 / 20), 1e-6)
  }
})

test('dry Turnstile preserves DRUMWELT tails unless the gate or a motion lane changes the mix', t => {
  const { reference, change } = dryDrums(t, 'turnstile', {
    mix: 0, gate: 0, trigger: 0, cellA: 1, cellB: 1, cellC: 1, cellD: 1,
  })
  for (const side of change({ gate: 1 })) assert.equal(peak(side), 0)
  const wet = change({ gate: 0, mix: 100 })
  for (const [side, expected] of reference.entries())
    assert.ok(wet[side].some((x, i) => x !== expected[i]))
  for (const [lane, depth] of [['laneA', 100], ['laneB', -100]]) {
    const moved = change({
      mix: 0, laneAAmount: 0, laneBAmount: 0,
      [lane + 'Target']: 2, [lane + 'Amount']: depth,
      [lane + '1']: depth, [lane + '2']: depth, [lane + '3']: depth, [lane + '4']: depth,
    })
    for (const [side, samples] of wet.entries()) sameSound(samples, moved[side])
  }
})

// The SDK can repeat just the second bar. Listen to the looping Synth buffer
// that goes to the offline mixer, after the opening that plays only once.
function secondBar(t, notes, patch) {
  const { s, song } = desk(t)
  s.clock(240, 16)
  s.editChain(2, { add: 'legowelt' })
  s.editChain(2, { configure: 'legowelt', patch })
  s.setNotes(2, { length: 32, notes })
  const render = () => {
    const { voices } = api.renderParts(song, true)
    const { buffer } = voices.find(p => p.channel === 2 && p.source === 'Synth')
    return buffer.getChannelData(0).slice(-rate)
  }
  const live = render()
  assert.equal(s.loopBars(1, 1), 0)
  return [live, render()]
}

for (const group of [0, 1])
  test(`a cut repeats the DRUMWELT hat with choke group ${group} at the selected downbeat`, t => {
    const [live, file] = secondBar(t, [
      { at: 15.75, length: 0.25, note: 41, velocity: 127 },
      { at: 16, length: 1, note: 40, velocity: 127 },
      { at: 31.75, length: 0.25, note: 41, velocity: 127 },
    ], { 'p4.level': 0, 'p4.group': group })
    assert.ok(peak(file.slice(-600)) > 0.01, 'the open hat plays')
    sameSound(live.slice(0, rate / 5), file.slice(0, rate / 5))
    assert.equal(peak(file.slice(rate / 500, rate / 5)) === 0, !!group)
  })

test('a DRUMWELT cut counts earlier strikes once and keeps the age of a held pad', t => {
  const [live, file] = secondBar(t, [
    { at: 0, length: 1, note: 36, velocity: 127 },
    { at: 4, length: 1, note: 36, velocity: 20 },
    { at: 15.75, length: 1.25, note: 36, velocity: 127 },
    { at: 24, length: 1, note: 36, velocity: 127 },
  ], {
    'p0.chop': 3, 'p0.pick': 1, 'p0.sensitivity': 80, 'p0.play': 2, 'p0.release': 1,
    // A free LFO pans over the two bars and must keep the original song clock.
    'p0.lfo1Sync': 1, 'p0.lfo1Division': 6, 'p0.lfo1Retrig': 0,
    'p0.route1Source': 1, 'p0.route1Target': 5, 'p0.route1Depth': 40,
  })
  sameSound(live.slice(0, rate / 10), file.slice(0, rate / 10))
  sameSound(live.slice(rate / 2), file.slice(rate / 2))
})

test('Render as loop keeps the attack delayed beyond the last bar', async t => {
  const { s, song, ctx, transport } = desk(t)
  const files = offlineDesk(t)
  s.setStep(2, 16, { velocity: 110, note: 60, delayMs: 200 })
  s.editChain(2, { add: 'glassfin' })
  const bus = song.destination(2, 'Synth')
  for (const tempo of [120, 300]) {
    s.clock(tempo, 16)
    const bar = s.seconds
    await transport.play()
    const repeat = ctx.listen(bus, transport.start + 2 * bar, transport.start + 3 * bar)[0]
    transport.stop()
    for (const wrap of [false, true]) {
      await api.renderSong(song, bar, undefined, { wrap })
      const file = files.at(-1).listen(bus, 0, bar)[0]
      if (wrap) sameSound(repeat, file)
      else assert.equal(peak(file), 0, 'the attack is outside a finite file')
    }
  }
})

function phaseWell(s) {
  s.clock(300, 16)
  s.editChain(2, { add: 'phasewell' })
  s.editChain(2, { configure: 'phasewell', patch: { repeats: 1 } })
  s.setStep(2, 1, { note: 60, velocity: 108, gate: 80 })
}

test('Render as loop plays the running voice at the seam, once', async t => {
  const { s, song, ctx, transport } = desk(t)
  const files = offlineDesk(t)
  phaseWell(s)
  s.setStep(2, 16, { note: 68, velocity: 96, delayMs: 200 })
  const bus = song.destination(2, 'Synth')
  const length = 2 * s.seconds
  await transport.play()
  const repeat = ctx.listen(bus, transport.start + length, transport.start + 2 * length)[0]
  transport.stop()
  await api.renderSong(song, length, undefined, { wrap: true })
  const file = files.at(-1)
  sameSound(repeat, file.listen(bus, 0, length)[0])
  assert.equal(peak(file.listen(bus, length, length * 2)[0]), 0, 'no extra difference to fold in')
})

test('Render as loop carries only the chosen bar of a longer score', async t => {
  const { s, song } = desk(t)
  const files = offlineDesk(t)
  s.clock(300, 16)
  s.editChain(2, { add: 'glassfin' })
  const bus = song.destination(2, 'Synth')
  const bar = s.seconds
  for (const shift of [0, 1]) {
    s.setStep(2, 16, { velocity: 110, note: 60, delayMs: 200, bar: 2, shift })
    for (const selected of [0, 1]) {
      await api.renderSong(song, bar, undefined, { start: selected * bar, wrap: true })
      const file = files.at(-1)
      // The delay takes the step into the next bar, or from the last one into the first.
      assert.equal(peak(file.listen(bus, 0, bar)[0]) > 0.01, selected !== shift)
      assert.equal(peak(file.listen(bus, bar, 3 * bar)[0]), 0)
    }
  }
})

test('a generator fed by PX gets a delayed step in the bar where it lands', async t => {
  const { s, song } = desk(t)
  const files = offlineDesk(t)
  s.clock(300, 16)
  const bar = s.seconds
  s.editChain(2, { add: 'glassfin' })
  s.setStep(2, 16, { velocity: 110, note: 60, delayMs: 200, bar: 2, shift: 0 })
  const patch = { ...api.generatorDefaults(api.generators.notemotel), stepSource: 1, muteLength: 1, mute0: 0 }
  s.setGenerator(2, { active: 'notemotel', patches: { notemotel: patch } })
  for (const start of [0, bar]) {
    await api.renderSong(song, bar, undefined, { start, wrap: true })
    const samples = files.at(-1).listen(song.destination(2, 'Synth'), 0, bar)[0]
    assert.equal(peak(samples) > 0.01, start === bar)
  }
})

test('a delayed step on another track leaves a one-bar voice alone, live and in a file', async t => {
  const { s, song, ctx, transport } = desk(t)
  const files = offlineDesk(t)
  phaseWell(s)
  s.editChain(3, { add: 'phasewell' })
  s.editChain(3, { configure: 'phasewell', patch: { repeats: 3 } })
  assert.equal(s.bars, 4)
  const bus = song.destination(2, 'Synth')
  // A finite file fades out over its last few milliseconds.
  const end = s.seconds - 0.04
  const live = async () => {
    await transport.play()
    const samples = ctx.listen(bus, transport.start, transport.start + end)[0]
    transport.stop()
    return samples
  }
  const before = await live()
  s.setStep(1, 16, { note: 66, velocity: 110, delayMs: 200 })
  const after = await live()
  sameSound(before, after)
  await api.renderSong(song, s.seconds)
  sameSound(after, files.at(-1).listen(bus, 0, end)[0])
})

test('Dry, Pan and Send A hear the same oscillator after a whole song in Play and export', async t => {
  const { s, ctx, transport, song, run } = desk(t)
  s.clock(120, 16)
  song.routeAudio(1, 'Falls')
  const keys = ['audioMixFallsDry', 'audioMixFallsPan', 'audioMixFallsTapeA']
  for (const key of keys) song.connect(key, 1, true)
  song.tune({ audioMixFallsDry: -10, audioMixFallsPan: 0, audioMixFallsTapeA: -12 })
  s.setStep(1, 1, { note: 66, velocity: 90, gate: 100, time: 4 })
  const values = frame => keys.map(key => frame[key])
  song.update.mock.restore()
  let live
  t.mock.method(ctx, 'updateScene', (_, frame) => { live = values(frame) })
  await transport.play()
  // 96 blocks of 1024 frames at 48 kHz, just into the second lap.
  run(transport.start + 2.048)
  const heard = live
  assert.ok(heard[1] > 0)
  transport.stop()
  offlineDesk(t, undefined, true)
  for (const start of [0, 1.6]) {
    let file
    globalThis.OfflineAudioContext.prototype.updateScene = function (frame) {
      if (Math.abs(start + this.currentTime - 2.048) < 1e-9) file = values(frame)
    }
    await api.renderSong(song, 2.1 - start, undefined, { start })
    for (const [i, key] of keys.entries()) near(file[i], heard[i], 1e-6, key)
  }
})

test('a file has the length that was asked for, with and without options', async t => {
  const { s, song } = desk(t)
  offlineDesk(t)
  // 0.1 + 0.2 is a hair over 0.3 s, which is 14,400 frames. The same happens to the bars of many tempos.
  for (const options of [undefined, {}])
    assert.equal((await api.renderSong(song, 0.1 + 0.2, undefined, options)).length, 14400)
  for (const tempo of [123, 207, 299]) {
    s.clock(tempo, 7)
    const { length } = await api.renderSong(song)
    assert.equal(length, Math.ceil((7 * 15 * rate) / tempo - 1e-6))
    assert.equal(length, (await api.renderSong(song, s.seconds, undefined, {})).length)
  }
})

test('an export is the same whatever loops, ticks and plays on the desk', async t => {
  const { s, song, transport, run } = desk(t)
  const files = offlineDesk(t)
  const attacks = ({ sides: [clicks] }) => clicks.reduce((all, level, i) => (level && !clicks[i - 1] ? [...all, [i, level]] : all), [])
  const read = async () => {
    files.length = 0
    const length = song.sequence.seconds
    // The whole song as a loop, and two bars from its middle.
    await api.renderSong(song, length, undefined, { wrap: true })
    await api.renderSong(song, 1.6, undefined, { start: 0.8 })
    return files.map(ctx => [
      ctx.length,
      ctx.players.map(({ begin, end, offset, loop, loopStart, loopEnd, buffer }) => [
        begin, end, offset, loop, loopStart, loopEnd, buffer.length, attacks(buffer),
      ]),
    ])
  }
  // The fastest tempo keeps the renders short: a bar lasts 0.8 s.
  s.clock(300, 16)
  s.setStep(1, 5, { velocity: 90 })
  transport.setLoopRange({ start: 4, length: 6 })
  await transport.play()
  run(transport.start + 1.2)
  // The song grows to four bars while a part of its first one repeats.
  s.setStep(1, 9, { velocity: 70, bar: 4 })
  run(transport.start + 2)
  assert.ok(transport.playing && transport.position < 0.51)
  const busy = await read()
  assert.ok(transport.playing, 'The song plays on')
  transport.stop()
  transport.setLoopRange()
  transport.loop = false
  const idle = await read()
  assert.deepEqual(busy, idle)
  // A loop is rendered with 60 s of room for what still rings after its end.
  assert.deepEqual(busy.map(([length]) => length / rate), [4 * 0.8 + 60, 1.6], 'All four bars')
  for (const [, players] of busy) assert.ok(players.some(player => player.at(-1).length), 'It has notes')
})

/** What sounds on a channel from sixteenth `from` up to `to`, as [sixteenth, length, note, velocity],
 * counted from `from` and cut at both. */
function notesIn(s, channel, from = 0, to = Infinity) {
  // To a thousandth of a sixteenth, an eighth of a millisecond at 120 BPM.
  const tidy = x => Math.round(x * 1e3) / 1e3
  const step = 15 / s.tempo
  return s.tap(channel, 'channel')
    .map(({ start, end, note, velocity }) => [tidy(start / step), tidy(end / step), note, velocity])
    .filter(([start, end]) => start < to && end > from)
    .map(([start, end, ...rest]) => [tidy(Math.max(0, start - from)), tidy(Math.min(end, to) - Math.max(start, from)), ...rest])
    .sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[3] - b[3])
}

test('a chosen bar has the notes that a device of several bars plays there', () => {
  // Orbit Rain and Orbit Loom count 'Every bar', 2, 4. Cellarium has '1 bar' and Restart before them.
  for (const [id, patch, length] of [
    ['orbitrain', { repeats: 2 }, 4], ['orbitloom', { repeats: 2 }, 4], ['cellarium', { repeats: 3 }, 4],
    // The song has six bars here, so the second run of four bars ends after two.
    ['orbitrain', { repeats: 2 }, 6], ['orbitloom', { repeats: 2 }, 6],
  ]) {
    const song = () => {
      const s = new api.StepSequence()
      s.clock(120, 16)
      // A roll on another track sets the length of the song.
      if (length === 6) s.setNotes(2, { length: 96, notes: [{ at: 0, length: 1, note: 60, velocity: 90 }] })
      s.editChain(1, { add: id })
      s.editChain(1, { configure: id, patch })
      return s
    }
    const whole = song()
    const bars = whole.bars
    const alone = Array.from({ length: bars }, (_, bar) => notesIn(whole, 1, 16 * bar, 16 * bar + 16))
    assert.notDeepEqual(alone[1], alone[0], id + ' plays its second bar unlike its first')
    for (const [first, count] of [[0, 1], [1, 1], [2, 1], [bars - 1, 1], [1, 2], [bars - 1, 2]]) {
      const cut = song()
      // A bar lasts two seconds.
      assert.equal(cut.loopBars(first * 2, count * 2), 0)
      for (let bar = 0; bar < count; bar++)
        assert.deepEqual(notesIn(cut, 1, 16 * bar, 16 * bar + 16), alone[(first + bar) % bars],
          `${id}: bar ${first + bar + 1} of ${bars}, in a file of ${count}`)
    }
  }
})

/** How strong each semitone from C1 to B6 is, in slices of a sixteenth of the sound. */
function spectrum(samples) {
  const size = samples.length >> 4
  return Array.from({ length: 16 * 72 }, (_, n) => {
    const turn = (2 * Math.PI * 440 * 2 ** (((n % 72) - 45) / 12)) / rate
    const from = Math.floor(n / 72) * size
    let re = 0, im = 0
    for (let i = 0; i < size; i++) {
      re += samples[from + i] * Math.cos(turn * i)
      im += samples[from + i] * Math.sin(turn * i)
    }
    return Math.hypot(re, im)
  })
}
test('a chosen bar of Cellarium has the drum sounds of that bar', async t => {
  const { s, song, ctx, transport } = desk(t)
  const files = offlineDesk(t)
  s.clock(240, 16)
  s.editChain(2, { add: 'cellarium' })
  // A roll on another track makes a song of four bars, however long the pattern of the device is.
  s.setNotes(3, { length: 64, notes: [{ at: 0, length: 1, note: 60, velocity: 90 }] })
  const bus = song.destination(2, 'Synth')
  const alike = (a, b) => {
    const sum = (x, y) => x.reduce((total, v, i) => total + v * y[i], 0)
    return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b))
  }
  // One LFO turns once in four bars, so every bar has a bend of its own.
  const tone = { toneSpeed: 3, toneDepth: 100, pitchMod: 1 }
  const echo = { mix: 100, echoSpeed: 3, echoDepth: 100, shiftMod: 1, toneDepth: 0 }
  for (const patch of [
    { repeats: 3, drums: 0, ...tone },
    { repeats: 3, drums: 1, ...tone },
    { repeats: 3, drums: 0, ...echo },
    { repeats: 3, drums: 1, ...echo },
    // This pattern lasts one bar, and its LFO starts over with it.
    { repeats: 0, drums: 0, ...tone, mix: 0 },
  ]) {
    s.editChain(2, { configure: 'cellarium', patch })
    assert.equal(s.bars, 4)
    const bar = s.seconds / 4
    await transport.play()
    const settled = transport.start + s.seconds
    const live = [0, 1, 2, 3].map(i =>
      spectrum(ctx.listen(bus, settled + i * bar, settled + (i + 1) * bar)[0]))
    transport.stop()
    for (const i of [0, 3]) {
      await api.renderSong(song, bar, undefined, { start: i * bar, wrap: true })
      const heard = spectrum(files.at(-1).listen(bus, 0, bar)[0])
      const scores = live.map(due => alike(due, heard))
      const label = JSON.stringify(patch) + ' bar ' + (i + 1) + ' against each bar of Play: ' + scores
      if (!patch.repeats) assert.ok(Math.min(...scores) > 0.99, label)
      // The tail of the bar before is another one in a file, so they are never quite the same.
      // Its own bar is still by far the closest.
      else assert.ok(scores.every((score, n) => n === i || scores[i] > score + 0.1), label)
    }
  }
})

/** All that a panel draws, as text. What a template gets from Lit counts by its values. */
function drawing(value) {
  if (Array.isArray(value)) return value.map(drawing).join('')
  if (value && typeof value === 'object') return drawing(Object.values(value))
  return ['string', 'number', 'boolean'].includes(typeof value) ? String(value) : ''
}
const drawn = (strings, ...values) => strings.map((text, i) => text + drawing(values[i])).join('')

// Three scenes of five steps in a pass of four bars, or 64 steps. They do not fit, so
// every pass begins at another place, and the lamps know which pass is heard.
const scenes = (key, names) => ({ repeats: 3, count: 3, ...Object.fromEntries([...names].map(name => [key + name, 5])) })
const lit = {
  driftbank: { ...scenes('span', '123'), mix: 0 },
  cirrusbay: { ...scenes('stay', 'ABC'), echo: 0 },
  frostmill: { ...scenes('dwell', 'ABC'), echo: 0 },
  stillroom: { ...scenes('dwell', '123'), division: 3, echo: 0 },
  // This one draws its last sound.
  phasewell: { repeats: 3 },
  // And this one the place in its own pass.
  abyssal: { repeats: 3 },
}
for (const [id, patch] of Object.entries(lit))
  test('an export leaves the panel of ' + id + ' in the playing song alone', async t => {
    const { s, song, transport } = desk(t)
    offlineDesk(t)
    s.clock(240, 16)
    const d = api.deviceBank.get(id)
    const order = d.kind === 'effect' ? ['driftbank', id] : [id]
    s.setChain(1, { ...s.chain(1), order, patches: { driftbank: { repeats: 3 }, [id]: patch } })
    assert.equal(s.bars, 4)
    // Two passes, one after the other, as an open panel sees them.
    const panel = () => {
      const change = () => {}
      const player = song.clips.events
      return Array.from({ length: 16 }, (_, i) => {
        const tick = (i * 9) % 64
        return d.face({ ...s.score(1, id), html: drawn, svg: drawn, patch: api.patchFor(d, patch), change, tick, now: () => tick, player, audition: { root: 440, events: player } })
      })
    }
    transport.loop = true
    await transport.play()
    const playing = panel()
    assert.notEqual(playing[15], playing[14], id + ' moves')
    // The whole song once and as a loop, and its third bar.
    await api.renderSong(song, 4)
    assert.deepEqual(panel(), playing, id + ' after an export of the song')
    await api.renderSong(song, 4, undefined, { wrap: true })
    assert.deepEqual(panel(), playing, id + ' after an export of a loop')
    await api.renderSong(song, 1, undefined, { start: 2, wrap: true })
    assert.deepEqual(panel(), playing, id + ' after an export of one bar')
  })

/** A roll of two bars at 120 BPM on track 2, with one note from sixteenth 14 to 26. In the
 * second bar it is held for 10 sixteenths, or 1.25 of the 2 seconds. */
function heldRoll(s, more = []) {
  s.clock(120, 16)
  s.setNotes(2, { length: 32, notes: [{ at: 14, length: 12, note: 60, velocity: 100 }, ...more] })
}

test('a chosen bar has the sound of a drawn note that is held into it', async t => {
  const { s, song, ctx, transport } = desk(t)
  const files = offlineDesk(t)
  heldRoll(s)
  const bus = song.destination(2, 'Synth')
  /** The second bar of the roll: in Play, once every tail has come round, and in a file of its own. */
  const second = async () => {
    await transport.play()
    const live = ctx.listen(bus, transport.start + 6, transport.start + 8)[0]
    transport.stop()
    await api.renderSong(song, 2, undefined, { start: 2, wrap: true })
    return [live, files.at(-1).listen(bus, 0, 2)[0]]
  }
  // Two bells that ring on past the file, strings, and three that stop with it.
  for (const id of ['glassfin', 'spectraveil', 'onewave', 'talus', 'soundings', 'chalkline']) {
    s.editChain(2, { add: id })
    const [live, file] = await second()
    assert.ok(peak(live) > 0.01, id)
    // Up to the release, without the 2 ms that hide the step from the end of the file to its start.
    // An echo of this bar comes round a bar sooner in the file.
    const heard = [0.002 * rate, 1.25 * rate]
    const other = file.slice(...heard)
    const apart = peak(live.slice(...heard).map((x, i) => x - other[i]))
    assert.ok(apart < 0.1 * peak(live), id + ' differs by ' + apart)
    s.editChain(2, { remove: id })
  }
  // This one never stops at the loop point, so the key goes down again with the first bar.
  s.editChain(2, { add: 'brackish' })
  s.editChain(2, { configure: 'brackish', patch: { sustain: 0, repeats: 1 } })
  const level = samples => Math.sqrt(samples.slice(0, rate).reduce((sum, x) => sum + x * x, 0) / rate)
  const [live, file] = await second()
  assert.ok(level(live) > 0.001)
  near(level(file) / level(live), 1, 0.5, 'the key sounds as loud')
})

test('a chosen bar of a generator without a cycle of its own is that bar of the song', async t => {
  const { s, song, ctx, transport } = desk(t)
  const files = offlineDesk(t)
  // A roll on another track makes a song of two bars.
  const twoBars = score => {
    score.clock(120, 16)
    score.setNotes(3, { length: 32, notes: [{ at: 0, length: 1, note: 60, velocity: 90 }] })
    return score
  }
  twoBars(s)
  const bus = song.destination(2, 'Synth')
  // Both go on growing for as long as the song does.
  for (const id of ['mossgrid', 'rainweir']) {
    s.editChain(2, { add: id })
    const cut = twoBars(new api.StepSequence())
    cut.editChain(2, { add: id })
    const alone = [0, 1].map(bar => notesIn(s, 2, 16 * bar, 16 * bar + 16))
    assert.notDeepEqual(alone[0], alone[1], id)
    assert.equal(cut.loopBars(2, 2), 0)
    assert.deepEqual(notesIn(cut, 2, 0, 16), alone[1], id)
    await transport.play()
    const live = ctx.listen(bus, transport.start + 6, transport.start + 8)[0]
    transport.stop()
    await api.renderSong(song, 2, undefined, { start: 2, wrap: true })
    const file = files.at(-1).listen(bus, 0, 2)[0]
    // A drum of the first bar can ring into the second one in Play, so leave its first quarter out.
    const apart = peak(live.slice(rate / 2).map((x, i) => x - file[i + rate / 2]))
    assert.ok(peak(live) > 0.1 && apart < 0.02 * peak(live), id + ' differs by ' + apart)
    s.editChain(2, { remove: id })
  }
})

test('a file of chosen bars holds the keys of a rack instrument and strikes no one-shot again', async t => {
  const { s, song } = desk(t)
  const held = [], shots = []
  offlineDesk(t)
  heldRoll(s, [{ at: 28, length: 2, note: 67, velocity: 80 }])
  s.setTrack(2, { channel: 1 })
  song.setConstellation({ facets: listen(t, 'facets', held), trailglass: listen(t, 'trailglass', shots) })
  for (const audioSwing of [0, 50]) {
    song.tune({ audioSwing })
    held.length = shots.length = 0
    // The second bar begins after two seconds, swung or not.
    const [first, second] = s.tap(1, 'channel').map(({ start, end }) => [start - 2, end - 2])
    await api.renderSong(song, 2, undefined, { start: 2, wrap: true })
    agree(since(held, 0), [[0, 100], [second[0], 80]], 'sustaining keys')
    agree(since(shots, 0), [[second[0], 80]], 'one-shots')
    near(held[0][2], first[1], 1e-9, 'the rest of the key')
  }
})

test('Ping-Pong reuses only an identical render, range, repeat and tempo', () => {
  const trips = new api.RoundTrips()
  const sound = () => new Sound({ numberOfChannels: 1, length: rate })
  const buffer = sound()
  const range = { start: 0, length: 6 }
  const repeat = { from: 0, to: 1 }
  const take = (source = buffer, span = range, tick = 0.125, cycle = repeat) =>
    trips.get({ buffer: source, repeat: cycle }, span, tick).buffer
  const first = take()
  assert.equal(take(buffer, { ...range }, 0.125, { ...repeat }), first)
  assert.notEqual(take(sound()), first)
  for (const other of [
    () => take(buffer, { start: 1, length: 6 }),
    () => take(buffer, { start: 0, length: 4 }),
    () => take(buffer, range, 0.12),
    () => take(buffer, range, 0.125, { from: 0.1, to: 1 }),
    () => take(buffer, range, 0.125, { from: 0, to: 0.9 }),
  ]) {
    const before = take()
    assert.notEqual(other(), before)
    assert.notEqual(take(), before, 'only one cycle retained per sound')
  }
})

test('Ping-Pong cuts the return before a swung attack and refreshes the cut for a held note', () => {
  const buffer = new Sound({ numberOfChannels: 1, length: rate })
  buffer.getChannelData(0).fill(.5)
  const trips = new api.RoundTrips()
  const range = { start: 1, length: 4 }
  const tick = 1 / 8
  const take = returning => trips.get({ buffer, returning }, range, tick).buffer
  const start = [0, 0, 2.25 * tick, Infinity, Infinity]
  const silent = take(start)
  assert.equal(take([...start]), silent)
  const data = silent.getChannelData(0)
  assert.equal(peak(data.subarray(4 * rate * tick, 5.25 * rate * tick)), 0)
  assert.equal(data[5.25 * rate * tick], .5)
  const held = take([0, 0, 2.25 * tick, 0, 0])
  assert.notEqual(silent, held)
  assert.equal(held.getChannelData(0)[4.5 * rate * tick], .5)
})

test('Ping-Pong cues outside the range play the original lead and only copy the seam', () => {
  const tick = 0.125
  const buffer = new Sound({ numberOfChannels: 1, length: rate })
  const [samples] = buffer.sides
  for (let i = 0; i < rate; i++) samples[i] = Math.sin(i / 100)
  for (const [from, start] of [[0, 4], [4, 0]]) {
    const loop = new api.LoopClock({ start, length: 4 }, 8, from, true)
    const takes = api.loopTakes({ buffer }, { origin: 0, loop }, tick, from * tick)
    const turn = takes.pop()
    const end = from < start ? start : 8
    assert.equal(turn.at, end * tick)
    assert.equal(takes[0].buffer, buffer)
    const reference = api.cutLoop({ buffer }, from * tick, end * tick, start * tick).buffer.sides[0]
    let count = 0
    for (const take of takes) {
      if (take.buffer !== buffer) assert.ok(take.buffer.length <= rate * 0.011)
      const first = Math.round(take.offset * rate)
      const frames = Math.round((take.until - take.at) * rate)
      assert.deepEqual(take.buffer.sides[0].subarray(first, first + frames), reference.subarray(count, count + frames))
      count += frames
    }
    assert.equal(count, (end - from) * tick * rate)
  }
})

test('an edit just before Ping-Pong entry cannot extend the lead under the first loop', async t => {
  const { s, ctx, transport, run } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 1, { velocity: 90 })
  transport.pingPong = true
  transport.setLoopRange({ start: 4, length: 4 })
  await transport.play()
  assert.equal(transport.error, '')
  const [lead, turn] = ctx.players
  near(lead.end, turn.begin, 1 / rate)
  run(turn.begin - .026)
  s.setStep(1, 1, { velocity: 80 })
  run(turn.begin - .01)
  assert.ok(ctx.players.length > 2)
  near(lead.end, turn.begin, 1 / rate)
})

test('forward loops finish a slow copy before booking Play and a live range change', async t => {
  const { s, ctx, transport } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 1, { velocity: 90 })
  transport.setLoopRange({ start: 0, length: 8 })
  let cuts = 0
  globalThis.AudioBuffer = class extends Sound {
    constructor(options) {
      super(options)
      if ([8, 6].includes((options.length - 2) / (rate / 8))) {
        ctx.currentTime += .1
        cuts++
      }
    }
  }
  await transport.play()
  assert.equal(transport.error, '')
  const player = () => ctx.players.filter(p => p.loop).at(-1)
  assert.equal(cuts, 1)
  near(player().begin, transport.start, 1 / rate)
  assert.ok(transport.start > ctx.currentTime)
  ctx.currentTime = transport.start + .3
  transport.setLoopRange({ start: 0, length: 6 })
  assert.equal(cuts, 2)
  assert.ok(player().begin > ctx.currentTime)
  near(player().loopEnd, 6 / 8, 1 / rate)
})

test('Ping-Pong assembles the sound before booking Play or a live range change', async t => {
  const { s, ctx, transport } = desk(t)
  s.clock(120, 8)
  s.setStep(1, 1, { velocity: 90 })
  transport.pingPong = true
  let cuts = 0
  globalThis.AudioBuffer = class extends Sound {
    constructor(options) {
      super(options)
      // A slow copy takes longer than either booking lead.
      if ([14, 10].includes((options.length - 2) / (rate / 8))) {
        ctx.currentTime += 0.1
        cuts++
      }
    }
  }
  await transport.play()
  assert.equal(transport.error, '')
  assert.equal(cuts, 1)
  const player = () => ctx.players.filter(p => p.loop).at(-1)
  near(player().begin, transport.start, 1 / rate)
  assert.ok(transport.start > ctx.currentTime)
  ctx.currentTime = transport.start + 0.3
  transport.setLoopRange({ start: 1, length: 6 })
  assert.equal(cuts, 2)
  assert.ok(player().begin > ctx.currentTime, 'range change booked after preparing the new cycle')
  near(player().loopEnd, 10 / 8, 1 / rate)
})

test('Ping-Pong turns once at each end of the range, including the whole song', () => {
  for (const [start, length, from, expected] of [
    [0, 8, 0, [0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0, 1]],
    [1, 4, 0, [0, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 3, 2, 1]],
    [2, 3, 6, [6, 7, 2, 3, 4, 3, 2, 3, 4, 3, 2]],
    [3, 2, 3, [3, 4, 3, 4, 3]],
    [3, 1, 2, [2, 3, 3, 3, 3]],
  ]) {
    const loop = new api.LoopClock({ start, length }, 8, from, true)
    for (const [i, step] of expected.entries()) {
      assert.equal(loop.read(from + i, 8).step, step, 'pulse ' + i)
      assert.equal(loop.at(from + i + 0.25), step + 0.25, 'cursor ' + i)
    }
  }
})

test('A Ping-Pong page waits through the return, including after a resize', () => {
  const range = { start: 12, length: 12 }
  const loop = new api.LoopClock(range, 36, 12, true)
  const score = { tempo: 120, length: 12, bars: 3, seconds: 4.5 }
  const page = at => api.recallAfter({ origin: 1, loop }, score, 1 + at / 8, loop.passAt(at))
  for (const at of [12, 23.5, 24, 29.5, 33.5]) {
    assert.equal(loop.forwardPassAt(at), 0)
    assert.equal(page(at), 10)
    assert.equal(loop.nextForwardRun(at).shift + range.start, 34)
  }
  assert.equal(loop.forwardPassAt(34), 11)
  assert.equal(page(34), 21)
  loop.change(range, 29.5, 24)
  score.bars = 2
  assert.equal(loop.forwardPassAt(33.5), loop.passAt(29.5))
  assert.equal(page(33.5), 10)
  assert.equal(loop.nextForwardRun(33.5).shift + range.start, 34)
  assert.equal(loop.forwardPassAt(34), 11)
})

test('A cue within rounding distance of the loop end plays the song out before Ping-Pong', () => {
  const at = 4 - 1e-9
  const loop = new api.LoopClock({ start: 0, length: 4 }, 8, at, true)
  const buffer = new Sound({ numberOfChannels: 1, length: 8 * 8000, sampleRate: 8000 })
  const [lead, seam, trip] = api.loopTakes({ buffer }, { origin: 0, loop }, 1, at)
  assert.equal(lead.at, at)
  assert.equal(lead.until, seam.at)
  assert.equal(seam.until, 8)
  assert.equal(trip.at, 8)
  assert.equal(trip.offset, 0)
  assert.equal(loop.at(trip.at), 0)
})

test('A 6/8 resize on the return edge keeps the rendered player on the same step as the rack', () => {
  const tick = 15 / 130
  const range = { start: 12, length: 12 }
  const loop = new api.LoopClock(range, 36, 12, true)
  const buffer = new Sound({ numberOfChannels: 1, length: Math.ceil(36 * tick * rate) })
  // The first return edge is just below 24 when converted back from seconds.
  const at = 24 * tick
  loop.change(range, at / tick, 24)
  const [take] = api.loopTakes({ buffer }, { origin: 0, loop }, tick, at)
  near(take.offset / tick, 12, 1e-9)
  assert.deepEqual(api.placeAt(loop.at(at / tick), { length: 12, unit: 8 }), [2, 6, 1])
  assert.deepEqual([24, 25, 33, 34, 35, 46].map(n => loop.read(n, 24).step), [22, 21, 13, 12, 13, 22])
  loop.change(range, 25.25, 48)
  const [grown] = api.loopTakes({ buffer }, { origin: 0, loop }, tick, 25.25 * tick)
  near(grown.offset / tick, 13.25, 1e-9)
  near(loop.at(26.25), 20.25, 1e-9)
})

test('Ping-Pong keeps the rack, MIDI, strip gate, cursor and rendered player in step', async t => {
  const { song, s, ctx, transport, run, struck, clicks, place } = desk(t)
  const notes = []
  song.setConstellation({ trailglass: listen(t, 'trailglass', notes) })
  song.receive('Drums', 1)
  const gain = ctx.createGain().gain
  t.mock.method(song.instruments, 'connect', () => gain)
  assert.equal(transport.pingPong, false)
  transport.pingPong = true
  for (const [tempo, swing, from, start, length] of [
    [120, 0, 0, 0, 8],
    [137, 45, 0, 1, 5],
    [300, 30, 7, 0, 6],
    [97, 0, 4, 2, 6],
  ]) {
    s.clock(tempo, 8)
    song.tune({ audioSwing: swing })
    for (let i = 0; i < 8; i++) s.setStep(1, i + 1, { velocity: 60 + i, gate: 15 })
    transport.setLoopRange({ start, length })
    transport.cue(from)
    const tick = 15 / tempo
    const offset = s.stepTime(from) / tick - from
    notes.length = 0
    await transport.play()
    assert.equal(transport.error, '')
    const expected = []
    let step = from, direction = 1
    for (let i = 0; i < 30; i++) {
      expected.push([(i + (step % 2 ? swing / 100 : 0) - offset) * tick, 60 + step])
      const at = (i + 0.6 - offset) * tick
      run(transport.start + at)
      near(transport.position, (step + 0.6) * tick, 1e-8, 'cursor')
      near(place(at), transport.position, 2 / rate, 'sound')
      if (step === start + length - 1) direction = -1
      if (step === start) direction = 1
      step += direction
      if (step === 8) step = start
    }
    const until = (30 - offset) * tick
    const during = events => events.filter(([at]) => at < until - 1e-6)
    agree(during(struck()), expected, 'MIDI')
    agree(during(since(notes, transport.start)), expected, 'rack')
    agree(clicks(until), expected, 'player')
    const edges = gain.steps.filter(
      ({ time, value }, i, steps) => time >= transport.start && value && value !== steps[i - 1]?.value,
    )
    agree(during(edges.map(({ time, value }) => [time - transport.start, 127 * value])), expected, 'gates')
    const players = ctx.players.filter(player => player.loop && player.end > ctx.currentTime)
    assert.equal(players.length, 1)
    near(players[0].loopEnd - players[0].loopStart, 2 * (length - 1) * tick, 1e-9)
    transport.stop()
    ctx.players.length = 0
    ctx.currentTime += 1
  }
})

test('Ping-Pong holds a pad through the turn and waits for the shorter note on the way back', t => {
  const { s, song, ctx } = desk(t)
  const notes = []
  song.setConstellation({ facets: listen(t, 'facets', notes) })
  song.receive('Drums', 1)
  const gain = ctx.createGain().gain
  t.mock.method(song.instruments, 'connect', () => gain)
  s.clock(120, 16)
  s.setStep(1, 1, { note: 60, velocity: 40, gate: 100, time: 16 })
  s.setStep(1, 2, { note: 64, velocity: 90, gate: 100, time: 2 })
  const tick = 15 / s.tempo
  const loop = new api.LoopClock(undefined, 16, 0, true)
  const end = 31 * tick
  const gates = new api.MidiGates(song, ctx, ctx, 0, 0, end, loop)
  const rack = api.startRack(song, ctx, ctx, 0, 0, end, end, loop)
  for (; ctx.currentTime < end; ctx.currentTime += .05) {
    rack.pump(ctx.currentTime)
    gates.schedule()
  }
  assert.deepEqual(
    notes.map(([time, velocity, duration]) => [time / tick, velocity, duration / tick]),
    [[0, 40, 30], [1, 90, 2], [29, 90, 1], [30, 40, 30]],
  )
  const level = step => gain.steps.filter(e => e.time <= (step + .5) * tick).at(-1).value * 127
  assert.deepEqual([1, 2, 16, 28, 29, 30].map(level).map(Math.round), [90, 90, 40, 40, 90, 40])
  rack.close()
  gates.close()
})

test('Ping-Pong continues the return trip after Pause and changes direction live', async t => {
  const { s, transport, run } = desk(t)
  s.clock(120, 8)
  const tick = 15 / s.tempo
  transport.pingPong = true
  await transport.play()
  run(transport.start + 9.25 * tick)
  near(transport.position, 5.25 * tick, 1e-9)
  transport.pause()
  await transport.play()
  run(transport.start + tick)
  near(transport.position, 4.25 * tick, 1e-9)
  transport.pingPong = false
  run(transport.start + 2 * tick)
  near(transport.position, 5.25 * tick, 1e-9)
  transport.pingPong = true
  run(transport.start + 6 * tick)
  near(transport.position, 5.25 * tick, 1e-9)
  transport.loop = false
  run(transport.start + 10 * tick)
  assert.equal(transport.playing, false)
})

for (const track of [1, 2]) {
  test('Ping-Pong resumes only the current attack and the pad held through the turn on track ' + track, async t => {
    const { s, song, transport, run } = desk(t)
    const notes = []
    song.receive('Wf33', 0)
    song.setConstellation({ facets: listen(t, 'facets', notes) })
    s.clock(120, 8)
    s.setStep(track, 1, { note: 48, velocity: 62, gate: 100, time: 8 })
    s.setStep(track, 2, { note: 52, velocity: 90, gate: 100, time: 3 })
    s.setStep(track, 4, { note: 55, velocity: 78, gate: 100, time: 1 })
    if (track !== 1) s.setRouting(1, { feed: { source: track, stage: 'channel' } })
    const tick = 15 / s.tempo
    transport.pingPong = true
    await transport.play()
    run(transport.start + 11.5 * tick)
    transport.pause()
    notes.length = 0
    await transport.play()
    run(transport.start + 1.6 * tick)
    agree(since(notes, transport.start), [[0, 62], [0, 78], [1.5 * tick, 90]], 'resumed attacks')
  })
}

test('Ping-Pong does not play the body of a rendered WF-33 note before its return attack', async t => {
  const { s, song, transport, ctx } = desk(t)
  song.receiver.render.mock.restore()
  s.clock(120, 8)
  s.setStep(1, 2, { note: 52, velocity: 90, gate: 100, time: 3 })
  transport.pingPong = true
  await transport.play()
  const tick = 15 / s.tempo
  const level = step => {
    const at = transport.start + step * tick
    const [samples] = ctx.listen(song.destination(1, 'Wf33'), at, at + .02, 1)
    return peak(samples)
  }
  assert.ok(level(3.5) > .001, 'the forward sustain plays')
  assert.equal(level(11.5), 0, 'the earlier sustain must not play on the way back')
  assert.ok(level(13.25) > .001, 'the return attack plays')
})

test('Ping-Pong keeps a rendered pad through the turn when the loop ends on its release', async t => {
  const { s, song, transport, ctx } = desk(t)
  song.receiver.render.mock.restore()
  s.clock(120, 8)
  s.setStep(1, 2, { note: 52, velocity: 90, gate: 100, time: 4 })
  transport.pingPong = true
  await transport.play()
  const samples = () => ctx.players.filter(player => player.loop).at(-1).buffer.getChannelData(0)
  const tick = rate / 8
  // Step 4 on the way back is a rest until the range ends on the release.
  assert.equal(peak(samples().subarray(11 * tick, 12 * tick)), 0)
  transport.setLoopRange({ start: 1, length: 4 })
  assert.ok(peak(samples().subarray(4 * tick, 5 * tick)) > .001)
  transport.setLoopRange()
  assert.equal(peak(samples().subarray(11 * tick, 12 * tick)), 0)
})

test('a running edit borrows only an unchanged WF-33 and leaves its samples alone', async t => {
  const { song, s, transport, ctx, run } = desk(t)
  song.receiver.render.mock.restore()
  const synth = t.mock.method(song.receiver, 'render')
  s.clock(180, 8)
  song.tune({ audioWf33: 70 })
  for (const n of [1, 2]) s.setStep(n, 1, { note: 60, velocity: 88 })
  await transport.play()
  run(transport.start + .1)
  const read = (parts = transport.rendered) => parts.voices.find(p => p.source === 'Wf33').buffer
  const advance = () => run(ctx.currentTime + .09)
  const first = read()
  const initial = synth.mock.callCount()
  const sides = buffer => [0, 1].map(side => buffer.getChannelData(side).slice())
  const original = sides(first)
  assert.ok(original[0].some(x => x !== 0))
  s.setChannel(2, { volume: 45 })
  advance()
  assert.equal(synth.mock.callCount(), initial)
  const fresh = read(api.renderParts(song, true))
  assert.equal(read(), first)
  assert.notEqual(first, fresh)
  assert.deepEqual(sides(fresh), original)
  fresh.getChannelData(0).fill(0)
  assert.deepEqual(sides(first), original)
  for (const edit of [
    () => s.setStep(1, 2, { note: 67, velocity: 80 }),
    () => song.receiver.tuneA(432),
    () => s.setRouting(2, { to: 1 }),
    () => s.setStep(2, 4, { note: 72, velocity: 77 }),
    () => s.clock(165),
  ]) {
    const before = read()
    edit()
    advance()
    assert.notEqual(read(), before, String(edit))
    assert.deepEqual(sides(read()), sides(read(api.renderParts(song, true))))
  }
})

test('the first roll edit under Bars 1 preserves later PX notes when returning to Auto', t => {
  const { s } = desk(t)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  s.setStep(1, 2, { note: 65, velocity: 92, bar: 3, shift: 2 })
  s.setBars(1)
  const take = structuredClone(s.written(1))
  assert.equal(take.length, 48)
  assert.equal(s.bars, 1)
  assert.equal(s.score(1).notes.length, 1)
  take.notes[0].velocity = 95
  s.setNotes(1, take)
  s.setBars()
  assert.equal(s.bars, 3)
  assert.deepEqual(s.score(1).notes.map(hit => hit.note), [60, 60, 60, 65])
  assert.equal(s.written(1).notes[0].velocity, 95)
})

test('a running Bars edit keeps the beat reached on a later lap', async t => {
  const { s, transport, run } = desk(t)
  s.setNotes(1, { length: 128, notes: [{ note: 55, at: 0, length: 1, velocity: 90 }] })
  s.clock(120, 16)
  s.setBars(4)
  await transport.play()
  run(transport.start + 12.1)
  near(transport.position, 4.1, 0.001)
  s.setBars(8)
  near(transport.position, 4.1, 0.001)
  near(transport.elapsed, 20.1, 0.001)
  s.setBars(2)
  near(transport.position, 0.1, 0.001)
  s.setBars()
  near(transport.position, 0.1, 0.001)
})

// A drone plays whatever the notes are, but not the instrument beside it on the same strip.
// Abyssal Engine makes no sound here, so that only the notes of the other one are heard.
for (const [beside, drone] of [['', false], [', also beside a drone', true]])
  test('whole-song Ping-Pong plays a late last step only from the next forward lap' + beside, async t => {
    const { s, song, ctx, transport } = desk(t)
    s.setStep(2, 16, { velocity: 110, note: 60, delayMs: 200 })
    s.editChain(2, { add: 'glassfin' })
    if (drone) {
      t.mock.method(api.deviceBank.get('abyssal'), 'render', () => {})
      s.editChain(2, { add: 'abyssal' })
      assert.ok(s.runsWithoutKeys(2, 'abyssal'))
      // It asks for four bars, and then the late step of the first one sounds in the second.
      s.setBars(1)
    }
    s.clock(120, 16)
    transport.pingPong = true
    await transport.play()
    assert.ok(transport.playing, transport.error)
    const bus = song.destination(2, 'Synth')
    const heard = (a, b) => peak(ctx.listen(bus, transport.start + a, transport.start + b)[0])
    const trip = 30 / 8
    assert.equal(heard(0, trip), 0)
    assert.ok(heard(trip, trip + 1) > 0.01)
    assert.ok(heard(2 * trip, 2 * trip + 1) > 0.01)
  })

test('Ping-Pong counts a lap for each way there and back', () => {
  const clock = new api.LoopClock(undefined, 16, 0, true)
  for (const count of [0, 16, 29, 30, 46, 60]) {
    const lap = Math.floor(count / 30)
    assert.equal(clock.read(count, 16).lap, lap)
    assert.equal([...clock.pieces(clock.passAt(count), 16)][0].lap, lap)
  }
  const cut = new api.LoopClock({ start: 0, length: 8 }, 16, 0, true)
  assert.equal(cut.read(14, 16).lap, 0)
})

test('a second range edit after a missed tick keeps the already audible player', async t => {
  const { s, ctx, transport, place, run } = desk(t)
  s.clock(120, 16)
  s.setStep(1, 1, { velocity: 90 })
  await transport.play()
  run(transport.start + .980)
  transport.setLoopRange({ start: 0, length: 8 })
  ctx.currentTime = transport.start + 1.020
  near(place(1.020), .020, 1 / rate)
  transport.setLoopRange({ start: 0, length: 6 })
  near(place(1.021), .021, 1 / rate)
  near(place(1.035), .035, 1 / rate)
})

test('a forward cue past the loop only copies the short seam on the booked clock', () => {
  const buffer = new Sound({ numberOfChannels: 1, length: 2 * rate })
  const [samples] = buffer.sides
  for (let i = 0; i < samples.length; i++) samples[i] = Math.sin(i / 100)
  const loop = new api.LoopClock({ start: 0, length: 4 }, 16, 8)
  const trips = new api.RoundTrips()
  const ready = trips.forward({ buffer }, 0, .5)
  const takes = api.loopTakes({ buffer }, { origin: 0, loop }, .125, 1, trips)
  const turn = takes.pop()
  assert.equal(turn.at, 2)
  assert.ok(turn.buffer === ready.buffer, 'use prepared cut')
  assert.ok(takes[0].buffer === buffer, 'lead should not copy the render')
  const reference = api.cutLoop({ buffer }, 1, 2, 0).buffer.sides[0]
  let count = 0
  for (const take of takes) {
    if (take.buffer !== buffer) assert.ok(take.buffer.length <= rate * .011)
    const first = Math.round(take.offset * rate)
    const frames = Math.round((take.until - take.at) * rate)
    assert.deepEqual(take.buffer.sides[0].subarray(first, first + frames), reference.subarray(count, count + frames))
    count += frames
  }
  assert.equal(count, rate)
})

for (const start of [0, 4]) {
  test('reversing a pending range change keeps the outgoing wrap to step ' + start, async t => {
    const { s, ctx, transport, place, run, struck, clicks } = desk(t)
    s.clock(120, 16)
    s.setStep(1, start + 1, { note: 60, velocity: 90 })
    const range = { start, length: 8 - start }
    transport.setLoopRange(range)
    await transport.play()
    run(transport.start + .980)
    transport.setLoopRange({ start: 0, length: 12 })
    ctx.currentTime = transport.start + .990
    transport.setLoopRange(range)
    const offset = start * .125
    near(place(1.005), offset + .005, 1 / rate)
    near(place(1.007), offset + .007, 1 / rate)
    run(transport.start + 1.2)
    const due = [[offset, 90], [1, 90]]
    agree(struck(), due, 'MIDI')
    agree(clicks(1.2), due, 'audio')
  })
}
