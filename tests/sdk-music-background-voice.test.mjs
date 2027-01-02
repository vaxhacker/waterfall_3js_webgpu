// Abyssal Engine takes a good part of a second to render a loop. While the song
// plays, that must happen in a worker, whatever changes, and the page has to go on
// with the sound it has. Each test counts who renders, and listens at the strip.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { moveFader, pressFader } from './fixtures/abyssal-fader.mjs'
import { bundle, rate } from './transport/sound-desk.mjs'
import { channel, microtasks, workerDesk } from './transport/worker-desk.mjs'

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { deviceBank } from '@waterfallmusic/sdk/devices/bank'
  export { channelRenderer } from '@waterfallmusic/sdk/devices/audio'
  export { notebookOf, slotKey } from '@waterfallmusic/sdk/devices/types'
  export { MusicTransport, renderParts } from '@waterfallmusic/sdk/transport'
  export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
  export { devices as rackDevices, fresh } from '@waterfallmusic/sdk/constellation/bank'
`)
const abyssal = api.deviceBank.get('abyssal')
const stage = (t, synth) => workerDesk(t, api, synth)
/** The largest step between two samples. */
function steepest(sound) {
  let step = 0
  for (let i = 1; i < sound.length; i++) step = Math.max(step, Math.abs(sound[i] - sound[i - 1]))
  return step
}
// A fade of 6 ms has 288 samples. Allow for a start between two of them.
const fading = change => (2 * Math.abs(change)) / 288 + 1e-4

const hat = ({ s }) => {
  s.editChain(2, { add: 'legowelt' })
  s.setStep(2, 1, { note: 36, velocity: 100 })
}
const turnInLaps = desk => {
  assert.ok(desk.transport.rendered.last > 0, 'the song has more than one lap')
  desk.turn({ v31: 60 })
}
/** Everything that can ask for the sound while the song plays. */
const changes = {
  'the first render': { before: hat, change: desk => desk.add() },
  'the first render in a song that grows for it': {
    before(desk) { desk.s.setBars(1); hat(desk) },
    change: desk => desk.add(),
  },
  'a fader': { change: desk => desk.turn({ v31: 60 }) },
  'a program': { change: desk => desk.turn({ ...abyssal.presets[4].patch, v31: 70 }) },
  'Play on Keys': { change: desk => desk.turn({ mode: 1 }) },
  'a note': { change: ({ s }) => s.setStep(channel, 3, { note: 48, velocity: 90 }) },
  'its level': { change: ({ s }) => s.setChannel(channel, { volume: 70 }) },
  'an effect behind it': { change: ({ s }) => s.editChain(channel, { add: 'glassfin' }) },
  'another tempo': { change: ({ s }) => s.clock(97, 16) },
  'more bars': { change: ({ s }) => s.setBars(8) },
  'another loop range': { change: ({ transport }) => transport.setLoopRange({ start: 16, length: 16 }) },
  'Ping-Pong': { change: ({ transport }) => { transport.pingPong = true } },
  'concert pitch': { change: ({ song }) => song.receiver.tuneA(442) },
  'several laps, from a delay on another track': {
    before(desk) { hat(desk); desk.s.setStep(2, 16, { note: 36, velocity: 100 }); desk.s.setTrackDelay(2, 127) },
    change: turnInLaps,
  },
  'several laps of its own, without a run': {
    before(desk) {
      desk.turn({ repeats: 0, mode: 1 })
      desk.s.setStep(channel, 16, { note: 48, velocity: 90 })
      desk.s.setTrackDelay(channel, 127)
    },
    change: turnInLaps,
  },
  'a receiver with an effect on the same channel': {
    before({ song, s }) { song.receive('Wf33', channel); s.editChain(channel, { add: 'glassfin' }) },
    change: desk => desk.turn({ v31: 60 }),
  },
  'a gate that listens to it': {
    before({ song, ctx }) {
      // The gate only needs somewhere to send its envelope.
      song.instruments.connect = () => ctx.createGain().gain
      song.receive('Field', channel)
    },
    change: desk => desk.turn({ v31: 60 }),
  },
  'a loop beyond the edit budget': {
    before: ({ s }) => { s.clock(40, 24); s.setBars(16) },
    change: desk => desk.turn({ v31: 60 }),
  },
}
for (const [name, { before, change }] of Object.entries(changes))
  test('a worker renders Abyssal Engine after ' + name, async t => {
    const desk = stage(t)
    const fresh = name.startsWith('the first render')
    if (!fresh) desk.add()
    before?.(desk)
    await desk.play()
    await desk.serve()
    const worker = desk.count.worker
    assert.equal(worker > 0, !fresh)
    change(desk)
    await desk.serve()
    assert.equal(desk.count.page, 0, 'the page never renders it')
    assert.ok(desk.transport.playing, desk.transport.error)
    assert.equal(desk.transport.missing, undefined, 'nothing is left to fetch')
    // The worker's sound is the same as a render in one go.
    const played = desk.transport.rendered.voices.find(p => p.channel === channel && p.source === 'Synth')
    const whole = api.renderParts(desk.song, true).voices.find(p => p.channel === channel && p.source === 'Synth')
    assert.equal(played.buffer.length, whole.buffer.length)
    assert.equal(played.opening, whole.opening)
    assert.equal(played.prefix, whole.prefix)
    assert.deepEqual(played.buffer.getChannelData(0), whole.buffer.getChannelData(0))
  })

test('the panel follows the pass that plays, without a render on the page', async t => {
  const desk = stage(t)
  const clock = t.mock.method(abyssal, 'panelClock')
  const pass = () => {
    const { bars, bar } = api.notebookOf('abyssal', desk.song.clips.events).get(api.slotKey({ channel, copy: 0 }))
    return { bars, bar }
  }
  desk.add()
  await desk.play()
  assert.deepEqual(pass(), { bars: 4, bar: 16 })
  // Another track makes the song longer. This channel keeps its own four bars.
  desk.s.setBars(8)
  await desk.serve()
  assert.deepEqual(pass(), { bars: 4, bar: 16 })
  assert.ok(clock.mock.callCount() > 1)
  assert.equal(desk.count.page, 0)
})

test('an edit elsewhere during a fetch is heard, and asks for nothing twice', async t => {
  const desk = stage(t)
  hat(desk)
  await desk.play()
  desk.add()
  desk.run(desk.ctx.currentTime + 0.1)
  await microtasks()
  assert.equal(desk.due.length, 1)
  desk.s.setStep(2, 5, { note: 38, velocity: 90 })
  desk.run(desk.ctx.currentTime + 0.1)
  await desk.serve()
  desk.settle()
  assert.deepEqual(desk.count, { page: 0, worker: 1 })
  assert.equal(desk.transport.rendered.revision, desk.s.performanceVersion)
  assert.equal(desk.level(), 0.5)
})

test('Stop and Play use the sound that is there', async t => {
  const desk = stage(t)
  desk.add()
  await desk.play()
  const { worker } = desk.count
  desk.transport.stop()
  await desk.play()
  assert.deepEqual(desk.count, { page: 0, worker })
  assert.equal(desk.due.length, 0)
  assert.equal(desk.level(), 0.5)
})

test('a page that is recalled gets its sound from a worker too', async t => {
  const desk = stage(t)
  const { s, ctx, transport, run } = desk
  const patch = api.generatorDefaults(api.generators.onedrop)
  const use = extra => s.setGenerator(channel, { active: 'onedrop', patches: { onedrop: { ...patch, ...extra } } })
  use({})
  desk.add()
  desk.turn({ mode: 1 })
  await desk.play()
  const { worker } = desk.count
  run(transport.start + 3)
  use({ cue: 2, armed: 8, boundary: 16 })
  // The page is booked on the next bar. The worker answers in time for it.
  while (ctx.currentTime < transport.start + 9) {
    run(ctx.currentTime + 0.1)
    await microtasks()
    for (const reply of desk.due.splice(0)) reply()
  }
  assert.equal(desk.count.page, 0)
  assert.ok(desk.count.worker > worker)
  assert.equal(transport.missing, undefined)
  const sound = desk.hear(transport.start + 1)
  assert.ok(sound.every(x => x === 0.5), 'no gap while the page turns')
})

for (const [name, change, after] of [
  ['a fader turns', desk => desk.turn({ v31: 80 }), 0.8],
  ['the tempo changes', desk => { desk.turn({ v31: 80 }); desk.s.clock(97, 16) }, 0.8],
  ['the loop moves', desk => { desk.turn({ v31: 80 }); desk.transport.setLoopRange({ start: 16, length: 16 }) }, 0.8],
  ['the song gets longer', desk => { desk.turn({ v31: 80 }); desk.s.setBars(8) }, 0.8],
])
  test('the old sound plays on while the worker is busy, and then fades over, when ' + name, async t => {
    const desk = stage(t)
    desk.add()
    await desk.play()
    const { ctx, transport, run } = desk
    const from = ctx.currentTime
    change(desk)
    // A slow worker. The page must stay alive, and the sound too.
    for (let i = 0; i < 40; i++) { run(ctx.currentTime + 0.05); await microtasks() }
    assert.ok(desk.due.length, 'the worker has it')
    assert.ok(desk.hear(from).every(x => x === 0.5), 'the old sound has no gap')
    await desk.serve()
    run(ctx.currentTime + 0.05)
    const sound = desk.hear(from)
    assert.ok(Math.abs(sound.at(-1) - after) < 1e-6)
    assert.ok(sound.every(x => x > 0.499 && x < 0.801), 'it goes straight from one level to the other')
    assert.ok(steepest(sound) <= fading(after - 0.5), 'largest step ' + steepest(sound))
    assert.equal(transport.error, '')
  })

test('a new instrument is silent until its sound is there, and fades in', async t => {
  const desk = stage(t)
  hat(desk)
  await desk.play()
  const from = desk.ctx.currentTime
  desk.add()
  desk.run(from + 1)
  assert.ok(desk.hear(from).every(x => x === 0))
  await desk.serve()
  desk.settle()
  const sound = desk.hear(from)
  assert.equal(sound.at(-1), 0.5)
  assert.ok(steepest(sound) <= fading(0.5), 'largest step ' + steepest(sound))
})

/** A hand moves something 24 times, every 50 ms, and a worker takes 150 ms for each sound. So
 * the hand is always ahead, also of the first one. Returns the levels that were heard on the
 * way, in hundredths. */
async function drag(desk, move) {
  const heard = new Set()
  let moves = 0
  for (let i = 0; i < 24; i++) {
    move(i)
    desk.run(desk.ctx.currentTime + 0.05)
    await microtasks()
    heard.add(Math.round(desk.level() * 100))
    if (!desk.due.length || ++moves < 3) continue
    moves = 0
    for (const reply of desk.due.splice(0)) reply()
  }
  return heard
}

// What else is in the song, and what came just before. Each of these once kept a whole drag
// silent, with one change at its end.
const places = {
  'a new instrument, from its first sound on': { before: hat, now: desk => desk.add() },
  'a song with a gate on another strip': {
    before(desk) {
      hat(desk)
      desk.add()
      desk.song.instruments.connect = () => desk.ctx.createGain().gain
      desk.song.receive('Field', 2)
    },
  },
  'a song of several laps, from a delay on another track': {
    before(desk) {
      hat(desk)
      desk.add()
      desk.s.setStep(2, 16, { note: 36, velocity: 100 })
      desk.s.setTrackDelay(2, 127)
    },
    now: ({ transport }) => assert.ok(transport.rendered.last > 0, 'the song has more than one lap'),
  },
  'a program that Undo brought back': {
    before: desk => desk.add(),
    async now(desk) {
      const chain = desk.s.chain(channel)
      desk.program({ ...abyssal.presets[4].patch, v31: 30 })
      await desk.serve()
      desk.s.setChain(channel, chain)
    },
  },
}
for (const [name, { before, now }] of Object.entries(places))
  test('a long drag is heard before it ends in ' + name, async t => {
    const desk = stage(t)
    before(desk)
    await desk.play()
    await now?.(desk)
    const heard = await drag(desk, i => desk.turn({ v31: 51 + i }))
    // Two laps are two sounds, one after the other, so that song changes only half as often.
    assert.ok(heard.size > 2, 'levels ' + [...heard])
    await desk.serve()
    desk.settle()
    assert.equal(Math.round(desk.level() * 100), 74)
    assert.equal(desk.transport.missing, undefined)
    assert.equal(desk.count.page, 0)
  })

test('Play starts during a long drag, with the first sound that comes', async t => {
  const desk = stage(t)
  hat(desk)
  desk.add()
  const started = desk.transport.play()
  const heard = await drag(desk, i => desk.turn({ v31: 51 + i }))
  assert.ok(desk.transport.playing, 'the hand still moved when it began')
  await started
  assert.ok(heard.size > 4, 'levels ' + [...heard])
  await desk.serve()
  desk.settle()
  assert.equal(Math.round(desk.level() * 100), 74)
  assert.equal(desk.count.page, 0)
})

// No hand sweeps these two. A reply from before such a choice once started the song, and the
// drone was heard until the next reply.
for (const [name, patch] of [['Keys', { mode: 1 }], ['another Root', { key: 40 }]])
  test('Play that waits for the worker starts with ' + name + ', not with what was there before', async t => {
    const desk = stage(t, ({ mode, key }, { left }) => left.fill(mode || key === 40 ? 0.2 : 0.5))
    const { s, transport } = desk
    s.setStep(channel, 1, { note: 48, velocity: 100 })
    desk.add()
    desk.turn({ mode: 0, key: 36 })
    const started = transport.play()
    await microtasks()
    assert.ok(desk.due.length, 'the worker has the drone')
    desk.turn(patch)
    for (const reply of desk.due.splice(0)) reply()
    await microtasks()
    assert.equal(transport.playing, false, 'the drone does not start the song')
    await desk.play()
    await started
    assert.ok(desk.hear(transport.start).every(x => Math.abs(x - 0.2) < 1e-6))
    assert.equal(desk.count.page, 0)
  })

// The first move of a fader stops its own loop, and so writes four fields where the next ones
// write one. Level, Scan, Cutoff and Blend have a loop in the program that a new Abyssal Engine
// starts with. They once were silent about the whole drag and changed at its end.
const keys = { mode: 1 }
const long = { len20: 64, more20: 64 }
for (const [name, lane, settings = {}, bars = 4] of [
  ['Level', 0],
  ['Level on Keys', 0, keys],
  ['Level of bank A, which has no loop', 32],
  ['Scan', 10],
  ['Scan on Keys', 10, keys],
  ['Cutoff', 20],
  ['Cutoff on Keys', 20, keys],
  ['Blend', 34],
  ['Cutoff with a loop over eight bars, in a song of four', 20, long],
  ['Cutoff with a loop over eight bars, which made the song that long', 20, long, null],
])
  test('a long drag of ' + name + ' is heard before it ends', async t => {
    const desk = stage(t, (patch, { left, right }) => {
      left.fill(patch['v' + lane] / 100)
      right.fill(patch['v' + lane] / 100)
    })
    const { s } = desk
    const patch = () => s.chainPatch(channel, 'abyssal')
    desk.add()
    desk.turn(settings)
    // Without a choice the song is as long as its devices ask for.
    s.setBars(bars ?? undefined)
    if (settings.mode)
      for (const step of [1, 5, 9, 13]) s.setStep(channel, step, { note: 40 + step, velocity: 100, gate: 100 })
    await desk.play()
    for (const edit of pressFader(patch(), lane)) desk.turn(edit)
    const heard = await drag(desk, i => desk.turn(moveFader(patch(), lane, 51 + i)))
    assert.ok(heard.size > 4, 'levels ' + [...heard])
    await desk.serve()
    desk.settle()
    assert.equal(Math.round(desk.level() * 100), 74)
    assert.equal(desk.count.page, 0)
  })

// The way back needs a cut of its own for each sound that comes.
test('a long drag is heard before it ends with Ping-Pong, over the turn of the range', async t => {
  const desk = stage(t)
  const { transport, run } = desk
  desk.add()
  transport.pingPong = true
  transport.setLoopRange({ start: 0, length: 16 })
  await desk.play()
  // The range turns at 2 s, and the hand moves for 1.2 s.
  run(transport.start + 1.5)
  const from = desk.ctx.currentTime
  const heard = await drag(desk, i => desk.turn({ v31: 51 + i }))
  assert.ok(heard.size > 4, 'levels ' + [...heard])
  await desk.serve()
  desk.settle()
  assert.equal(Math.round(desk.level() * 100), 74)
  assert.ok(desk.hear(from).every(x => x > 0.4), 'without a gap')
  assert.equal(desk.count.page, 0)
})

test('a drag right after a program is heard before it ends, and the program before it is not', async t => {
  const desk = stage(t)
  desk.add()
  await desk.play()
  desk.turn({ v31: 90 })
  desk.run(desk.ctx.currentTime + 0.05)
  await microtasks()
  assert.equal(desk.due.length, 1, 'the worker has a sound of the program before')
  desk.program({ ...abyssal.presets[4].patch, v31: 10 })
  const heard = await drag(desk, i => desk.turn({ v31: 11 + i }))
  assert.ok(!heard.has(90))
  assert.ok(heard.size > 4, 'levels ' + [...heard])
  await desk.serve()
  desk.settle()
  assert.equal(Math.round(desk.level() * 100), 34)
})

/** To hand over samples copies them, which takes so many seconds here, every time. `start` is
 * how many go by from the last look at the clock to each start. */
function slowCopies(t, ctx, seconds, start = 0) {
  const { createBufferSource } = ctx
  t.mock.method(ctx, 'createBufferSource', () => {
    let samples
    const source = createBufferSource.call(ctx)
    const { start: begin } = source
    source.start = (...when) => {
      ctx.currentTime += start
      begin(...when)
    }
    return Object.defineProperty(source, 'buffer', {
      get: () => samples,
      set(buffer) {
        ctx.currentTime += seconds
        samples = buffer
      },
    })
  })
}

// That can outlast the 16 ms by which an edit is booked ahead. Its fade then lay in the
// past, which is a cut for both sounds.
for (const [name, change] of [
  ['an edit', desk => desk.turn({ v31: 80 })],
  ['a tempo change', desk => { desk.turn({ v31: 80 }); desk.s.clock(97, 16) }],
])
  test('a hand-over that is late because of a copy of the samples still fades, after ' + name, async t => {
    const desk = stage(t)
    // On the page, so that the tempo change itself brings the new sound.
    Object.defineProperty(globalThis, 'document', { configurable: true, value: undefined })
    desk.add()
    await desk.play()
    const { ctx, run } = desk
    const from = ctx.currentTime
    slowCopies(t, ctx, 0.03)
    change(desk)
    run(ctx.currentTime + 0.3)
    const sound = desk.hear(from)
    assert.ok(Math.abs(sound.at(-1) - 0.8) < 1e-6)
    assert.ok(steepest(sound) <= fading(0.3), 'largest step ' + steepest(sound))
  })

// In Chrome on GitHub, 6 to 17 ms went by from the last look at the clock to the start. The
// second lead was only 5.3 ms, so the sound began in the middle of its own fade, or after it.
test('a hand-over that was late once has the whole lead of an edit again', async t => {
  const desk = stage(t)
  desk.add()
  await desk.play()
  const from = desk.ctx.currentTime
  slowCopies(t, desk.ctx, 0.03, 0.01)
  desk.turn({ v31: 80 })
  await desk.serve()
  desk.settle()
  const sound = desk.hear(from)
  assert.ok(Math.abs(sound.at(-1) - 0.8) < 1e-6)
  assert.ok(steepest(sound) <= fading(0.3), 'largest step ' + steepest(sound))
})

// To compare the two sounds again takes time too, and nobody looked at the clock after that. In
// Chrome, at a quarter of the speed, a sound began 1 to 16 ms after its fade had.
test('a hand-over looks at the clock again after it has compared the sounds once more', async t => {
  const desk = stage(t)
  desk.add()
  await desk.play()
  const { ctx } = desk
  const from = ctx.currentTime
  // 5 ms for each side of each of the two sounds are 20 ms for one comparison.
  const { getChannelData } = AudioBuffer.prototype
  const slow = t.mock.method(AudioBuffer.prototype, 'getChannelData', function (side) {
    ctx.currentTime += 0.005
    return getChannelData.call(this, side)
  })
  desk.turn({ v31: 80 })
  await desk.serve()
  slow.mock.restore()
  desk.settle()
  const sound = desk.hear(from)
  assert.ok(Math.abs(sound.at(-1) - 0.8) < 1e-6)
  assert.ok(steepest(sound) <= fading(0.3), 'largest step ' + steepest(sound))
})

test('a hand-over that is late compares both sounds where they meet then', async t => {
  const desk = stage(t)
  const { ctx, transport } = desk
  // The next sound is on the left, as the one before, up to `split` seconds into the song.
  // From there on it is on the right, and the two have nothing in common.
  let split = Infinity
  t.mock.method(abyssal, 'render', ({ key }, { left, right }) => {
    for (let i = 0; i < left.length; i++) {
      const apart = key === 43 && (i / rate) % 8 >= split
      left[i] = apart ? 0 : 0.5
      right[i] = apart ? 0.5 : 0
    }
  })
  desk.add()
  desk.turn({ key: 36 })
  await desk.play()
  desk.run(transport.start + 1)
  desk.turn({ key: 43 })
  await desk.wait(0.05)
  assert.equal(desk.due.length, 1, 'the worker has it')
  // The fade is booked 16 ms ahead and the first look takes in 60 ms. Both are over by
  // 150 ms, and the copy lasts until 200 ms.
  const from = ctx.currentTime
  split = from - transport.start + 0.15
  slowCopies(t, ctx, 0.2)
  desk.due.shift()()
  await desk.wait(0.3)
  const [left, right] = ctx.listen(desk.song.destination(channel), from, ctx.currentTime)
  assert.equal(left.at(-1), 0)
  assert.ok(Math.abs(right.at(-1) - 0.5) < 1e-6)
  const both = left.filter((x, i) => x > 0.01 && right[i] > 0.01).length / rate
  assert.ok(both > 0.05 && both < 0.061, 'they cross over for ' + both + ' s')
})

// What was asked for can be gone by the time the worker answers. The held sound
// belongs to the old score, so it has to leave with its channel.
for (const [name, silence, back] of [
  [
    'a mute',
    ({ s }) => s.setChannel(channel, { mute: true }),
    ({ s }) => s.setChannel(channel, { mute: false }),
  ],
  ['a solo elsewhere', ({ s }) => s.setChannel(2, { solo: true }), ({ s }) => s.setChannel(2, { solo: false })],
  [
    'its removal',
    ({ s }) => s.editChain(channel, { remove: 'abyssal' }),
    desk => {
      desk.add()
      desk.turn({ v31: 80 })
    },
  ],
])
  test(name + ' silences the held sound at once, and the new one is there afterwards', async t => {
    const desk = stage(t)
    desk.add()
    hat(desk)
    await desk.play()
    const { ctx, run } = desk
    desk.turn({ v31: 80 })
    run(ctx.currentTime + 0.1)
    await microtasks()
    assert.ok(desk.due.length, 'the worker has it')
    const from = ctx.currentTime
    silence(desk)
    run(from + 0.2)
    assert.equal(desk.level(), 0, 'silent before the worker answers')
    await desk.serve()
    assert.equal(desk.level(), 0, 'a late answer does not bring it back')
    back(desk)
    run(ctx.currentTime + 0.1)
    await desk.serve()
    desk.settle()
    assert.ok(Math.abs(desk.level() - 0.8) < 1e-6)
    assert.equal(desk.count.page, 0)
    assert.equal(desk.transport.error, '')
  })

// The gates are booked 0.8 s ahead after a hand-over. Nobody booked more while a worker had the
// next sound and the hand moved on, so a short note behind that was not heard.
test('a gate on another strip keeps its notes while a worker takes long', async t => {
  const desk = stage(t)
  const { s, song, ctx, transport, run } = desk
  hat(desk)
  // Step 11 is 1.25 s after Play, and the note is half a step long, 62 ms.
  s.setStep(2, 11, { note: 36, velocity: 100, gate: 50 })
  const { gain } = ctx.createGain()
  song.instruments.connect = () => gain
  song.receive('Field', 2)
  desk.add()
  await desk.play()
  desk.turn({ v31: 60 })
  run(transport.start + 0.2)
  desk.turn({ v31: 70 })
  await desk.wait(1.3)
  assert.ok(desk.due.length, 'the worker has not answered')
  const open = seconds => gain.at(transport.start + seconds) > 0
  assert.deepEqual([1.2, 1.28, 1.35].map(open), [false, true, false])
})

// Once the strips of the page took a new tempo at once, while Abyssal Engine played the old one
// until its worker answered. Here all parts of a song hit each beat: the WF-33 of the page, the
// drone of the worker, a gate, and an instrument of the rack, which is booked at most 2 s ahead.
for (const held of [0.3, 2.3])
  test('a new tempo waits ' + held + ' s for the worker, and then every part takes it at once', async t => {
    const desk = stage(t, (_, { left, tempo }) => {
      const beat = (60 / tempo) * rate
      // Three frames wide, because a loop can wrap between two of them.
      for (let at = 0; at < left.length; at += beat) left.fill(1, Math.round(at), Math.round(at) + 3)
    })
    const { s, song, ctx, transport, run } = desk
    hat(desk)
    for (const track of [1, 2])
      for (const step of [1, 5, 9, 13]) s.setStep(track, step, { note: 36, velocity: 100, gate: 50 })
    song.receive('Wf33', 1)
    const { gain } = ctx.createGain()
    song.instruments.connect = () => gain
    song.receive('Field', 2)
    let struck = []
    const recall = now => { struck = struck.filter(at => at < now - 1e-9) }
    t.mock.method(api.rackDevices.trailglass, 'create', () => ({
      update() {},
      recall,
      trigger: (_, { time }) => struck.push(time),
      close: () => recall(ctx.currentTime),
    }))
    song.setConstellation({ trailglass: { ...api.fresh('trailglass'), on: true, channel: 1 } })
    desk.add()
    await desk.play()
    const { start } = transport
    run(start + 0.55)
    s.clock(97, 16)
    await desk.wait(held)
    assert.ok(desk.due.length, 'the worker has the new tempo')
    for (const reply of desk.due.splice(0)) reply()
    await microtasks()
    // With both waits this is 0.3 beats before a hit, so none falls into a fade of up to 60 ms.
    const change = ctx.currentTime - start
    const end = change + 2.5
    run(start + end)
    const beats = []
    for (let beat = 1; ; beat++) {
      // A beat takes 0.5 s at 120 BPM.
      const left = beat - change / 0.5
      const at = left < 0 ? beat * 0.5 : change + (left * 60) / 97
      if (at > end) break
      beats.push(at)
    }
    const rising = (level, step) => {
      const found = []
      for (let at = 0.1; at < end; at += step) if (level(at) > 0.5 && !(level(at - step) > 0.5)) found.push(at)
      return found
    }
    const strip = bus => {
      const [sound] = ctx.listen(bus, start, start + end, 1)
      return rising(at => sound[Math.round(at * rate)], 1 / rate)
    }
    const parts = {
      'the WF-33': strip(song.destination(1, 'Wf33')),
      'Abyssal Engine': strip(song.destination(channel)),
      'the gate': rising(at => Number(gain.at(start + at) > 0), 0.001),
      'the rack': struck.map(at => at - start).filter(at => at > 0.1 && at < end),
    }
    for (const [name, hits] of Object.entries(parts)) {
      const text = name + ' hits at ' + hits.map(at => at.toFixed(3)) + ', not ' + beats.map(at => at.toFixed(3))
      assert.equal(hits.length, beats.length, text)
      assert.ok(hits.every((at, i) => Math.abs(at - beats[i]) < 0.003), text)
    }
    assert.equal(desk.count.page, 0)
  })

/** The tempo of the drone in a song where that is its level in thousandths, after a look at the
 * one of the WF-33 on channel 1. */
function sounding(desk) {
  const { s, song, ctx, transport } = desk
  // The WF-33 tells its place in seconds, and the same beat has another place in each tempo.
  const now = ctx.currentTime
  const place = ctx.listen(song.destination(1, 'Wf33'), now - 1 / rate, now)[1][0]
  const page = (transport.position * s.tempo) / place
  const worker = desk.level() * 1000
  assert.ok(Math.abs(page - worker) < 0.5, 'the page plays at ' + page + ', the worker at ' + worker)
  return Math.round(worker)
}

// The worker always answers 150 ms late, so it never has the newest tempo.
test('a long drag of the tempo is heard before it ends, with both strips in the same one', async t => {
  const desk = stage(t, (_, { left, tempo }) => left.fill(tempo / 1000))
  const { s, song, ctx } = desk
  s.setStep(1, 1, { note: 36, velocity: 100 })
  song.receive('Wf33', 1)
  desk.add()
  await desk.play()
  // The mixer once had the newest tempo for one update, whenever the strips went to another one.
  // So this is the real update again. Each tempo that it gets is in here once.
  song.update.mock.restore()
  const mixed = []
  ctx.updateScene = (_, { audioTempo }) => { if (audioTempo !== mixed.at(-1)) mixed.push(audioTempo) }
  const heard = []
  for (let i = 0; i < 24; i++) {
    s.clock(100 + 5 * i, 16)
    await desk.wait(0.05)
    if (i % 3 < 2) continue
    heard.push(sounding(desk))
    assert.deepEqual(mixed, heard, 'the mixer is in the tempo of the strips')
    assert.ok(desk.due.length, 'the worker is asked for the next one')
    for (const reply of desk.due.splice(0)) reply()
  }
  // The first answer is the first tempo of the drag. Each later one is where the hand was then.
  assert.deepEqual(heard, [120, 100, 110, 125, 140, 155, 170, 185])
  await desk.serve()
  desk.settle()
  assert.equal(sounding(desk), 215)
  assert.equal(desk.count.page, 0)
})

// The bars from before a recall keep their page for one more round of the song. All that time a
// new tempo did not wait for the worker.
test('a new tempo waits for the worker in the round after a recall too', async t => {
  const desk = stage(t, (_, { left, tempo }) => left.fill(tempo / 1000))
  const { s, song, ctx, transport, run } = desk
  s.setStep(1, 1, { note: 36, velocity: 100 })
  song.receive('Wf33', 1)
  const patch = api.generatorDefaults(api.generators.onedrop)
  const use = extra => s.setGenerator(4, { active: 'onedrop', patches: { onedrop: { ...patch, ...extra } } })
  use({})
  desk.add()
  await desk.play()
  run(transport.start + 3)
  use({ cue: 2, armed: 8, boundary: 16 })
  // The page turns on the third bar, 4 s after Play.
  while (ctx.currentTime < transport.start + 4.3) {
    run(ctx.currentTime + 0.1)
    await microtasks()
    for (const reply of desk.due.splice(0)) reply()
  }
  assert.ok(s.hasPlayedBars() && !s.recallQueued, 'the page has turned')
  s.clock(80, 16)
  await desk.wait(0.3)
  assert.equal(sounding(desk), 120)
  await desk.serve()
  desk.settle()
  assert.equal(sounding(desk), 80)
  assert.equal(desk.count.page, 0)
})

// Without WF-33 the settings of the mixer were first read in the old tempo, and kept it until the
// next edit. With WF-33 they had the new one at once.
for (const wf33 of [false, true])
  test('the mixer changes its tempo with the song ' + (wf33 ? 'beside WF-33' : 'without WF-33'), async t => {
    const desk = stage(t)
    const { s, song, ctx } = desk
    if (wf33) song.receive('Wf33', 1)
    desk.add()
    await desk.play()
    // This is the real one again, as far as the desk.
    song.update.mock.restore()
    let mixed = []
    ctx.updateScene = (_, { audioTempo }) => mixed.push(audioTempo)
    s.clock(97, 16)
    await desk.wait(0.2)
    assert.ok(desk.due.length, 'the worker has the new tempo')
    assert.deepEqual([...new Set(mixed)], [120])
    assert.equal(song.settings.audioTempo, 97, 'the song has it already')
    mixed = []
    await desk.serve()
    desk.settle()
    assert.deepEqual([...new Set(mixed)], [120, 97])
    assert.equal(song.settings.audioTempo, 97)
  })

// While a new tempo waits, the same beat has another second in the score than in what is heard. An
// LFO that counts seconds once ran by those of the score, half as fast again on the way to 80.
for (const tempo of [80, 180])
  test('the LFOs of the mixer keep their speed while ' + tempo + ' BPM waits', async t => {
    const desk = stage(t)
    const { s, song, ctx } = desk
    desk.add()
    // LFO A is at 1 Hz in any tempo. B takes four beats, which is 0.5 Hz at 120 BPM.
    song.tune({ syncA: false, rateA: 1, syncB: true, divisionB: 4 })
    const pan = 'audioMix' + song.destination(channel) + 'Pan'
    for (const bit of [1, 2]) song.connect(pan, bit, true)
    await desk.play()
    // This is the real one again, as far as the desk.
    song.update.mock.restore()
    let seen = []
    ctx.updateScene = (_, { lfoClock }) => seen.push({ at: ctx.currentTime, cycles: lfoClock.cycles })
    const keeps = (a, b) => {
      const first = seen[0]
      const last = seen.at(-1)
      const speed = [0, 1].map(i => (last.cycles[i] - first.cycles[i]) / (last.at - first.at))
      const text = 'the LFOs run at ' + speed + ' Hz, not ' + [a, b]
      assert.ok(Math.abs(speed[0] - a) < 1e-6 && Math.abs(speed[1] - b) < 1e-6, text)
    }
    // From before the edit, so that a jump of the phase shows as well.
    await desk.wait(0.1)
    s.clock(tempo, 16)
    await desk.wait(0.2)
    assert.ok(desk.due.length, 'the worker has the new tempo')
    keeps(1, 0.5)
    await desk.serve()
    desk.settle()
    seen = []
    await desk.wait(0.1)
    keeps(1, tempo / 240)
  })

// The edit was asked for with the new tempo. Undo took only that back, and when the answer came
// nobody put it into the song, or asked again, until the next edit.
test('an edit is heard although Undo takes back the tempo that came after it', async t => {
  const desk = stage(t)
  desk.add()
  await desk.play()
  const { s, ctx, transport } = desk
  const from = ctx.currentTime
  desk.turn({ v31: 80 })
  s.clock(97, 16)
  await desk.wait(0.1)
  assert.ok(desk.due.length, 'the worker has both')
  transport.revise(transport.loop, undefined, false, () => {
    s.clock(120, 16)
    return true
  })
  await desk.wait(0.1)
  await desk.serve()
  desk.settle()
  assert.ok(Math.abs(desk.level() - 0.8) < 1e-6)
  assert.ok(desk.hear(from).every(x => x > 0.499 && x < 0.801), 'it goes straight to its level')
  assert.equal(transport.tempo, 120)
  assert.equal(transport.missing, undefined)
  assert.equal(desk.count.page, 0)
})

// Two instruments on one channel. WF-33, which the page plays, once took the edit at once, and
// then there was the new note of one against the old note of the other.
test('WF-33 keeps its old notes until the worker has the new ones of the same channel', async t => {
  const desk = stage(t, (_, { left, notes }) => left.fill(notes[0].note / 100))
  const { s, song, ctx, transport } = desk
  const write = (note, velocity) => {
    for (const step of [1, 5, 9, 13]) s.setStep(channel, step, { note, velocity })
  }
  write(36, 100)
  song.receive('Wf33', channel)
  desk.add()
  desk.turn({ mode: 1 })
  await desk.play()
  /** One more second of the strip. The level of Abyssal Engine is its note in hundredths. A hit
   * of WF-33 adds its velocity to that, and is listed with its beat since Play. */
  const listen = async () => {
    const from = ctx.currentTime
    await desk.wait(1)
    const notes = new Set()
    const hits = []
    let last = 0
    for (const [i, level] of desk.hear(from).entries()) {
      const velocity = Math.floor(level)
      notes.add(Math.round((level - velocity) * 100))
      // A beat is half a second.
      if (velocity && !last) hits.push([Math.round((from - transport.start + i / rate) * 200) / 100, velocity])
      last = velocity
    }
    return { notes: [...notes], hits }
  }
  // Before the edit, or silence would pass for the old notes.
  assert.deepEqual(await listen(), { notes: [36], hits: [[1, 100], [2, 100]] })
  write(48, 60)
  // No hit is missing while the worker is busy.
  assert.deepEqual(await listen(), { notes: [36], hits: [[3, 100], [4, 100]] })
  assert.ok(desk.due.length, 'the worker has the new notes')
  await desk.serve()
  desk.settle()
  assert.deepEqual(await listen(), { notes: [48], hits: [[5, 60], [6, 60]] })
  assert.equal(desk.count.page, 0)
})

// With Loop off, whatever goes on without a new sound needs a new player. WF-33 had just left that
// channel, and its old notes came back there, beside those on the new one.
test('WF-33 leaves its channel although Loop goes off before the worker has answered', async t => {
  const desk = stage(t)
  const { s, song, ctx, transport } = desk
  const next = 5
  for (const step of [1, 5, 9, 13]) {
    s.setStep(channel, step, { note: 36, velocity: 100 })
    s.setStep(next, step, { note: 36, velocity: 100 })
  }
  song.receive('Wf33', channel)
  desk.add()
  await desk.play()
  const begin = ctx.currentTime
  desk.turn({ v31: 80 })
  // One hit of WF-33, or silence would pass for its leaving.
  await desk.wait(0.5)
  assert.ok(desk.due.length, 'the worker has the fader')
  assert.ok(desk.hear(begin).some(x => x > 1), 'WF-33 plays there first')
  song.receive('Wf33', next)
  transport.loop = false
  // Past the change-over.
  await desk.wait(0.05)
  const from = ctx.currentTime
  // Two hits of WF-33, each as loud as its velocity. The drone is at 0.5.
  await desk.wait(1)
  assert.ok(desk.due.length, 'the worker still has it')
  const loudest = desk.hear(from).reduce((a, b) => Math.max(a, b))
  assert.ok(Math.abs(loudest - 0.5) < 1e-6, 'only the drone is left there, at ' + loudest)
  const there = ctx.listen(song.destination(next), from, ctx.currentTime, 1)[0]
  assert.ok(there.some(x => x > 1), 'WF-33 plays on its new channel')
  await desk.serve()
  desk.settle()
  assert.ok(Math.abs(desk.level() - 0.8) < 1e-6)
  assert.ok(transport.playing, transport.error)
  assert.equal(desk.count.page, 0)
})

for (const [name, change, tempo, level] of [
  ['a fader', desk => desk.turn({ v31: 80 }), 97, 0.8],
  ['a program', desk => desk.program({ ...abyssal.presets[4].patch, v31: 60 }), 97, 0.6],
  ['a note', ({ s }) => s.setStep(channel, 3, { note: 48, velocity: 90 }), 97, 0.5],
  ['a note of another track', ({ s }) => s.setStep(2, 5, { note: 38, velocity: 90 }), 97, 0.5],
  ['the number of bars', ({ s }) => s.setBars(8), 97, 0.5],
  ['the loop', ({ transport }) => transport.setLoopRange({ start: 16, length: 16 }), 97, 0.5],
  ['the tempo, to another one,', ({ s }) => s.clock(150, 16), 150, 0.5],
  ['the tempo, back to the old one,', ({ s }) => s.clock(120, 16), 120, 0.5],
])
  test('an edit of ' + name + ' while a new tempo waits is heard, without a gap', async t => {
    const desk = stage(t)
    hat(desk)
    desk.add()
    await desk.play()
    const { s, ctx, transport } = desk
    const from = ctx.currentTime
    s.clock(97, 16)
    await desk.wait(0.1)
    assert.ok(desk.due.length, 'the worker has the new tempo')
    change(desk)
    await desk.wait(0.1)
    assert.equal(desk.level(), 0.5, 'the old sound goes on')
    await desk.serve()
    desk.settle()
    assert.ok(Math.abs(desk.level() - level) < 1e-6)
    assert.ok(desk.hear(from).every(x => x > 0.499 && x < level + 0.001), 'it goes straight to its level')
    assert.equal(transport.tempo, tempo)
    assert.equal(transport.missing, undefined)
    assert.equal(transport.error, '')
    assert.equal(desk.count.page, 0)
  })

test('a mute is heard at once while a new tempo waits', async t => {
  const desk = stage(t)
  hat(desk)
  desk.add()
  await desk.play()
  const { s, transport } = desk
  s.clock(97, 16)
  await desk.wait(0.1)
  s.setChannel(channel, { mute: true })
  await desk.wait(0.1)
  assert.equal(desk.level(), 0, 'silent before the worker answers')
  await desk.serve()
  assert.equal(desk.level(), 0, 'a late answer does not bring it back')
  assert.equal(transport.tempo, 97)
  s.setChannel(channel, { mute: false })
  await desk.wait(0.1)
  await desk.serve()
  desk.settle()
  assert.equal(desk.level(), 0.5)
  assert.equal(desk.count.page, 0)
})

for (const [name, leave, place] of [
  ['Stop', transport => transport.stop(), () => 0],
  ['Pause', transport => transport.pause(), beat => beat],
  // One second is 97 / 60 beats in the new tempo.
  ['another position', transport => transport.seek(1), () => 97 / 60],
])
  test(name + ' while a new tempo waits goes on in that tempo', async t => {
    const desk = stage(t)
    hat(desk)
    desk.add()
    await desk.play()
    const { s, transport } = desk
    const beat = () => (transport.position * s.tempo) / 60
    s.clock(97, 16)
    await desk.wait(0.1)
    const late = desk.due.splice(0)
    assert.ok(late.length, 'the worker has the new tempo')
    const before = beat()
    // It has played 0.2 s at 120 BPM.
    assert.ok(Math.abs(before - 0.4) < 1e-3, 'the cursor is on beat ' + before)
    leave(transport)
    assert.equal(transport.playing, false)
    assert.ok(Math.abs(beat() - place(before)) < 1e-6, 'the cursor is on beat ' + beat())
    for (const reply of late) reply()
    await desk.play()
    await desk.serve()
    desk.settle()
    assert.equal(transport.tempo, 97)
    assert.equal(desk.level(), 0.5)
    assert.equal(transport.missing, undefined)
    assert.equal(desk.count.page, 0)
  })

test('a worker that fails while a new tempo waits says so and pauses', async t => {
  const desk = stage(t)
  desk.add()
  await desk.play()
  desk.s.clock(97, 16)
  await desk.wait(0.1)
  assert.ok(desk.due.length, 'the worker has the new tempo')
  desk.fail()
  await microtasks()
  assert.notEqual(desk.transport.error, '')
  assert.equal(desk.transport.playing, false)
  assert.equal(desk.count.page, 0)
})

test('a fader that goes back during a fetch ends where it was', async t => {
  const desk = stage(t)
  desk.add()
  await desk.play()
  const from = desk.ctx.currentTime
  desk.turn({ v31: 80 })
  desk.run(from + 0.1)
  await microtasks()
  assert.ok(desk.due.length, 'the worker has the other sound')
  desk.turn({ v31: 50 })
  await desk.serve()
  desk.run(desk.ctx.currentTime + 0.1)
  assert.equal(desk.level(), 0.5)
  assert.ok(steepest(desk.hear(from)) <= fading(0.3))
  assert.equal(desk.count.page, 0)
  assert.equal(desk.transport.missing, undefined)
})

test('a worker that fails says so, and the page does not take its place', async t => {
  const desk = stage(t)
  desk.add()
  await desk.play()
  desk.turn({ v31: 80 })
  desk.run(desk.ctx.currentTime + 0.1)
  await microtasks()
  assert.ok(desk.due.length, 'the worker has it')
  desk.fail()
  await microtasks()
  assert.notEqual(desk.transport.error, '')
  assert.equal(desk.count.page, 0)
})

for (const [name, change] of Object.entries({
  'a fader': desk => desk.turn({ v31: 80 }),
  'the tempo': ({ s }) => s.clock(97, 16),
  'the bars': ({ s }) => s.setBars(8),
  'the loop': ({ transport }) => transport.setLoopRange({ start: 16, length: 16 }),
  'the note of another track': ({ s }) => s.setStep(2, 5, { note: 38, velocity: 90 }),
}))
  test('Play starts although ' + name + ' changes while the first sound is on its way', async t => {
    const desk = stage(t)
    hat(desk)
    desk.add()
    const started = desk.transport.play()
    await microtasks()
    assert.ok(desk.due.length, 'the worker has the first sound')
    change(desk)
    for (let i = 0; i < 12 && desk.transport.starting; i++) {
      await microtasks()
      for (const reply of desk.due.splice(0)) reply()
    }
    await started
    assert.ok(desk.transport.playing, desk.transport.error)
    desk.run(desk.transport.start + 0.1)
    await desk.serve()
    assert.equal(desk.count.page, 0)
    assert.equal(desk.transport.missing, undefined)
    assert.ok(desk.level() > 0.49)
  })

test('Play starts although a gate is connected while laps of their own are on their way', async t => {
  const desk = stage(t)
  desk.add()
  desk.turn({ repeats: 0, mode: 1 })
  // The last note is late and comes in the next lap, so the first lap lacks it. Play asks for
  // both, in one message or in two. That depends on the cores of the computer.
  desk.s.setStep(channel, 16, { note: 48, velocity: 90 })
  desk.s.setTrackDelay(channel, 127)
  const started = desk.transport.play()
  await microtasks()
  assert.ok(desk.transport.starting && desk.due.length, 'Play waits for a worker')
  // This closes the workers, with a lap in them.
  desk.due.length = 0
  desk.song.instruments.connect = () => desk.ctx.createGain().gain
  desk.song.receive('Field', channel)
  for (let i = 0; i < 12 && desk.transport.starting; i++) {
    await microtasks()
    for (const reply of desk.due.splice(0)) reply()
  }
  await started
  assert.ok(desk.transport.playing, desk.transport.error)
  await desk.serve()
  assert.equal(desk.transport.missing, undefined)
  assert.equal(desk.count.page, 0)
})

/** Give the instrument a tone of its own for each root, and its level from Output. */
function tones(t) {
  t.mock.method(abyssal, 'render', (patch, { left, right }) => {
    const step = (2 * Math.PI * (200 + 37 * (patch.key % 12))) / rate
    for (let i = 0; i < left.length; i++) left[i] = right[i] = (patch.v31 / 100) * Math.sin(step * i)
  })
}
/** The level of each 5 ms, as the peak of a steady tone would be. */
const levels = (sound, size = 240) =>
  Array.from({ length: Math.floor(sound.length / size) }, (_, k) =>
    Math.sqrt((2 * sound.subarray(k * size, (k + 1) * size).reduce((sum, x) => sum + x * x, 0)) / size),
  )

test('a drone hands over slowly to one that is unlike it, and keeps its level', async t => {
  const desk = stage(t)
  tones(t)
  desk.add()
  desk.turn({ key: 36 })
  await desk.play()
  const from = desk.ctx.currentTime
  desk.turn({ key: 43 })
  await desk.serve()
  desk.run(desk.ctx.currentTime + 0.2)
  const [whole] = desk.ctx.listen(desk.song.destination(channel), from, desk.ctx.currentTime, 1)
  // Away from both pure tones, the sound is in the fade. It lasts 60 ms, less its faint ends.
  const pure = (key, i) => 0.5 * Math.sin(((2 * Math.PI * (200 + 37 * key)) / rate) * (Math.round((from - desk.transport.start) * rate) + i))
  let [first, last] = [whole.length, 0]
  whole.forEach((x, i) => {
    if (Math.abs(x - pure(0, i)) > 0.01 && Math.abs(x - pure(7, i)) > 0.01) {
      first = Math.min(first, i)
      last = i
    }
  })
  const lasts = (last - first) / rate
  assert.ok(lasts > 0.05 && lasts < 0.061, 'the fade lasts ' + lasts + ' s')
  // Two tones beat within a window of 5 ms, so take the fade as a whole.
  const [level] = levels(whole.subarray(first, last), last - first)
  assert.ok(Math.abs(20 * Math.log10(level / 0.5)) < 0.7, 'level in the fade ' + level)
})

test('a small move of a fader takes over within 6 ms, in a straight line', async t => {
  const desk = stage(t)
  tones(t)
  desk.add()
  desk.turn({ key: 36 })
  await desk.play()
  const from = desk.ctx.currentTime
  desk.turn({ v31: 60 })
  await desk.serve()
  desk.run(desk.ctx.currentTime + 0.2)
  const steps = levels(desk.hear(from))
  const between = steps.filter(x => x > 0.51 && x < 0.59)
  assert.ok(between.length <= 3, 'the fade takes ' + between.length + ' windows of 5 ms')
  assert.ok(Math.abs(steps.at(-1) - 0.6) < 0.01)
  assert.ok(Math.max(...steps) < 0.615, 'two sounds that are alike do not add up to more')
})

test('a fast drag asks for one sound at a time and ends on the last value', async t => {
  const desk = stage(t)
  desk.add()
  await desk.play()
  const before = desk.count.worker
  // The panel's fader moved 320 times, every 16 ms. A render took 330 ms.
  let ready = 0
  for (let i = 1; i <= 320; i++) {
    desk.turn({ v31: 50 + (i % 40) })
    desk.run(desk.ctx.currentTime + 0.016)
    await microtasks()
    assert.ok(desk.due.length <= 1, 'nothing queues up behind the worker')
    if (desk.due.length && !ready) ready = i + 21
    if (ready && i >= ready) {
      desk.due.shift()()
      ready = 0
      await microtasks()
      if (desk.due.length) ready = i + 21
    }
  }
  desk.turn({ v31: 77 })
  await desk.serve()
  desk.run(desk.ctx.currentTime + 0.1)
  assert.ok(Math.abs(desk.level() - 0.77) < 1e-6)
  const renders = desk.count.worker - before
  // 5.1 s hold fifteen of them, then one for the last value and one that was on its way.
  assert.ok(renders > 10 && renders <= 18, renders + ' renders')
  assert.equal(desk.count.page, 0)
})

/** Like `tones`, but the first four seconds rise out of silence, as a drone does. */
function rising(t) {
  tones(t)
  const { render } = abyssal
  t.mock.method(abyssal, 'render', (patch, frame) => {
    render(patch, frame)
    for (const side of [frame.left, frame.right])
      for (let i = 0; i < Math.min(side.length, 4 * rate); i++) side[i] *= i / (4 * rate)
  })
}
// The fastest tone here moves by 0.03 from one sample to the next. A cut moves by far more.
const smooth = 0.05

test('a range that is chosen while a drone is up does not take it back to its rise', async t => {
  const desk = stage(t)
  rising(t)
  desk.add()
  desk.turn({ key: 36 })
  await desk.play()
  const { transport, run } = desk
  // The four bars take 8 s, so this is 0.2 s into their second pass.
  run(transport.start + 8.2)
  const from = transport.start + 8
  transport.setLoopRange({ start: 0, length: 16 })
  // Three rounds of one bar.
  run(from + 7)
  const sound = desk.hear(from)
  const heard = levels(sound, 960)
  assert.ok(Math.min(...heard) > 0.4, 'the level falls to ' + Math.min(...heard))
  assert.ok(steepest(sound) < smooth, 'largest step ' + steepest(sound))
  // A fader that moves in there finds the drone up as well.
  const turned = desk.ctx.currentTime
  desk.turn({ key: 43 })
  await desk.serve()
  run(desk.ctx.currentTime + 2.5)
  const next = desk.hear(turned)
  assert.ok(Math.min(...levels(next, 960)) > 0.35, 'the level after an edit')
  assert.ok(steepest(next) < smooth, 'largest step after an edit ' + steepest(next))
  // And so does the song when the range is gone again.
  const back = desk.ctx.currentTime
  transport.setLoopRange(undefined)
  run(back + 3)
  const whole = desk.hear(back)
  assert.ok(Math.min(...levels(whole, 960)) > 0.35, 'the level without the range')
  assert.ok(steepest(whole) < smooth, 'largest step without the range ' + steepest(whole))
  assert.equal(desk.count.page, 0)
})

test('a drone that still rises in a range is up from the next round on', async t => {
  const desk = stage(t)
  rising(t)
  desk.add()
  desk.turn({ key: 36 })
  desk.transport.setLoopRange({ start: 0, length: 16 })
  await desk.play()
  const { transport, run } = desk
  run(transport.start + 6)
  const rise = levels(desk.hear(transport.start, transport.start + 1.9), 960)
  assert.ok(rise[0] < 0.01 && rise.at(-1) > 0.2, 'the first round begins with the rise')
  const after = desk.hear(transport.start + 2.05)
  assert.ok(Math.min(...levels(after, 960)) > 0.4)
  assert.ok(steepest(desk.hear(transport.start)) < smooth)
})

// A mixer move has a shorter way than other edits. It takes the parts that play and only
// changes their levels, so it has to put away the new sound for the next Play itself.
test('Stop and Play after a mixer move use the sound that is there', async t => {
  const desk = stage(t)
  const remixed = t.mock.method(desk.transport, 'remixed')
  desk.add()
  await desk.play()
  desk.s.setChannel(channel, { volume: 110 })
  await desk.serve()
  assert.equal(remixed.mock.callCount(), 1, 'the shorter way')
  const asked = desk.sent.length
  desk.transport.stop()
  await desk.play()
  assert.equal(desk.sent.length, asked, 'nothing is rendered again')
  assert.equal(desk.count.page, 0)
})

// The lamps of a neighbour count how often its pass came round. They start again only
// with another pass, and not with a fader of the mixer.
test('a mixer move leaves the lamps beside a drone in their round', async t => {
  const desk = stage(t)
  const { song, s } = desk
  desk.add()
  s.editChain(channel, { add: 'driftbank' })
  s.setStep(channel, 1, { note: 48, velocity: 100 })
  await desk.play()
  const run = () => api.notebookOf('driftbank', song.clips.events).get(api.slotKey({ channel, copy: 0 }))
  const first = run()
  assert.ok(first)
  s.setChannel(channel, { pan: 90 })
  await desk.serve()
  assert.equal(run(), first, 'the same pass')
  s.setStep(channel, 5, { note: 50, velocity: 100 })
  await desk.serve()
  assert.notEqual(run(), first, 'another pass')
  assert.equal(desk.count.page, 0)
})

test('Ping-Pong keeps a drone up as well', async t => {
  const desk = stage(t)
  rising(t)
  desk.add()
  desk.turn({ key: 36 })
  await desk.play()
  const { transport, run } = desk
  run(transport.start + 8.2)
  transport.pingPong = true
  transport.setLoopRange({ start: 0, length: 16 })
  const from = desk.ctx.currentTime
  run(from + 4)
  assert.ok(Math.min(...levels(desk.hear(from), 960)) > 0.3)
})

// A drone plays whatever notes its channel has. Ping-Pong once read its way back from those
// notes, so without a note it was silent there, and its rise came round with every trip.
for (const [name, note] of [['no note', false], ['a short note', true]])
  test('Ping-Pong raises a drone once from Play on, with ' + name + ' in the range', async t => {
    const desk = stage(t)
    const { s, transport, run } = desk
    rising(t)
    desk.add()
    desk.turn({ key: 36 })
    if (note) s.setStep(channel, 1, { note: 48, velocity: 90, gate: 20 })
    transport.pingPong = true
    // One bar of 2 s. There and back again takes 3.75 s, as the steps at the turns play once.
    transport.setLoopRange({ start: 0, length: 16 })
    await desk.play()
    const { start } = transport
    run(start + 12)
    const rise = levels(desk.hear(start, start + 1.9), 960)
    assert.ok(rise[0] < 0.01 && rise.at(-1) > 0.2, 'it rises on its way to the first turn')
    const after = levels(desk.hear(start + 2.05), 960)
    assert.ok(Math.min(...after) > 0.3, 'the level falls to ' + Math.min(...after))
    assert.equal(desk.count.page, 0)
  })

// On Keys the notes do open the way back, and the first turn has to lead to what they let
// through. It once led to the bare sound, which was cut off at the turn.
test('the first turn of Ping-Pong goes quietly into a step without an attack', async t => {
  const desk = stage(t)
  const { s, transport, run } = desk
  // Each bar has a burst over steps 14 and 15. Its key is at step 14.
  t.mock.method(abyssal, 'render', (_, { left, right }) => {
    for (let i = 0; i < left.length; i++) {
      const at = (i / rate) % 2
      left[i] = right[i] = at >= 1.625 && at < 1.875 ? 0.5 : 0
    }
  })
  desk.add()
  desk.turn({ mode: 1 })
  s.setStep(channel, 14, { note: 48, velocity: 90, gate: 20 })
  transport.pingPong = true
  transport.setLoopRange({ start: 0, length: 16 })
  await desk.play()
  const { start } = transport
  run(start + 2.3)
  assert.ok(Math.abs(desk.hear(start + 1.7, start + 1.71)[0] - 0.5) < 1e-6, 'it is heard on the way there')
  // The range turns at 2 s, and step 15 comes back first.
  const turn = desk.hear(start + 1.9, start + 2.1)
  assert.ok(steepest(turn) < 0.01, 'largest step ' + steepest(turn))
})

test('a page that is booked with another drone fades it over on the bar', async t => {
  const desk = stage(t)
  const { s, ctx, transport, run } = desk
  // The tone follows the notes, as they are all that a new page changes. Each has a phase of
  // its own, or all of them would meet at the bar line, where a cut makes no step.
  const heard = new Set()
  t.mock.method(abyssal, 'render', (_, { left, right, notes }) => {
    const pitch = notes.reduce((sum, { at, note }) => sum + Math.round(at) * 7 + note, 0) % 97
    heard.add(pitch)
    for (let i = 0; i < left.length; i++)
      left[i] = right[i] = 0.5 * Math.sin((2 * Math.PI * (200 + 5 * pitch) * i) / rate + pitch)
  })
  const patch = api.generatorDefaults(api.generators.onedrop)
  const use = extra => s.setGenerator(channel, { active: 'onedrop', patches: { onedrop: { ...patch, ...extra } } })
  use({})
  desk.add()
  await desk.play()
  run(transport.start + 3.5)
  const before = new Set(heard)
  use({ cue: 2, armed: 8, boundary: 16 })
  let booked = false
  while (ctx.currentTime < transport.start + 6) {
    run(ctx.currentTime + 0.004)
    await microtasks()
    for (const reply of desk.due.splice(0)) reply()
    booked ||= !!transport.upcoming && !transport.upcoming.parts.missing.size
  }
  assert.ok(booked, 'the page was booked ahead, with its sound')
  assert.ok([...heard].some(pitch => !before.has(pitch)), 'the page has another sound')
  const sound = desk.hear(transport.start + 3.5)
  assert.ok(steepest(sound) < 0.06, 'largest step ' + steepest(sound))
  assert.ok(Math.min(...levels(sound, 960)) > 0.35, 'lowest level ' + Math.min(...levels(sound, 960)))
})

test('a range that moves again before it begins lets the old sound go on', async t => {
  const desk = stage(t)
  rising(t)
  desk.add()
  desk.turn({ key: 36 })
  await desk.play()
  const { transport, run, ctx } = desk
  run(transport.start + 8.2)
  const from = ctx.currentTime
  // Three moves within the 16 ms by which each is booked ahead.
  for (const length of [16, 24, 32]) {
    transport.setLoopRange({ start: 0, length })
    run(ctx.currentTime + 0.004)
  }
  run(from + 1)
  const sound = desk.hear(from)
  assert.ok(Math.min(...levels(sound, 960)) > 0.45 && Math.max(...levels(sound, 960)) < 0.55)
  assert.ok(steepest(sound) < smooth, 'largest step ' + steepest(sound))
})

test('Stop in the middle of a fade ends both sounds', async t => {
  const desk = stage(t)
  tones(t)
  desk.add()
  desk.turn({ key: 36 })
  await desk.play()
  desk.turn({ key: 43 })
  await desk.serve()
  desk.transport.stop()
  const from = desk.ctx.currentTime
  assert.ok(desk.hear(from + 0.02, from + 0.2).every(x => x === 0))
})

test('a reply for an edit that is no longer current is never heard, and never reaches the panel', async t => {
  const desk = stage(t)
  const { ctx, transport, run, s } = desk
  // Each sound has a level of its own, so that any of them would show.
  const shown = []
  t.mock.method(abyssal, 'panelClock', patch => shown.push(patch.v31))
  desk.add()
  await desk.play()
  const from = ctx.currentTime
  shown.length = 0
  // Ways to overtake an edit whose sound is on its way: a program, a tempo and a note. Only
  // a drag of one fader plays what it passes, see the test of a long drag.
  const overtaken = []
  const overtake = async (level, next) => {
    desk.turn({ v31: level, key: 40 })
    run(ctx.currentTime + 0.05)
    await microtasks()
    assert.equal(desk.due.length, 1, 'the worker has the sound of ' + level)
    const late = desk.due.shift()
    next()
    late()
    overtaken.push(level)
    await desk.serve()
    desk.settle()
  }
  await overtake(90, () => desk.program({ ...abyssal.presets[4].patch, v31: 60, key: 36 }))
  assert.ok(Math.abs(desk.level() - 0.6) < 1e-6)
  await overtake(95, () => { desk.turn({ v31: 55, key: 36 }); s.clock(97, 16) })
  assert.ok(Math.abs(desk.level() - 0.55) < 1e-6)
  await overtake(99, () => {
    desk.turn({ v31: 55, key: 36 })
    s.setStep(channel, 3, { note: 48, velocity: 90 })
  })
  assert.ok(Math.abs(desk.level() - 0.55) < 1e-6)
  const loudest = desk.hear(from).reduce((most, x) => Math.max(most, x), 0)
  assert.ok(loudest < 0.61, 'the loudest sound was ' + loudest)
  assert.deepEqual(shown.filter(level => overtaken.includes(level)), [], 'the panel follows the song')
  assert.ok(shown.includes(60) && shown.includes(55))
  // Stop is the last word as well.
  desk.turn({ v31: 90 })
  run(ctx.currentTime + 0.05)
  await microtasks()
  const late = desk.due.shift()
  const before = shown.length
  transport.stop()
  late()
  await microtasks()
  assert.equal(transport.playing, false)
  assert.equal(shown.length, before)
  assert.equal(desk.count.page, 0)
})
