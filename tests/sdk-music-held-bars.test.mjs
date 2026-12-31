// A file of chosen bars, when a key from the bar before is still down at its start, or goes
// on past its end. It must have the sound that Play has in those bars.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle, desk as soundDesk, rate, Sound, Device } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { MusicTransport, renderSong } from '@waterfallmusic/sdk/transport'
  export { readScore } from '@waterfallmusic/sdk/constellation/scheduler'
  export { StepSequence } from '@waterfallmusic/sdk/sequence'
  export { deviceBank } from '@waterfallmusic/sdk/devices/bank'
`)
/** Two bars of 4/4 at 120 BPM: a sixteenth lasts 0.125 s and a bar 2 s. */
const sixteenth = 0.125
const bar = 2
const key = (at, length, note = 60, velocity = 100) => ({ at, length, note, velocity })
/** A song of `bars` bars with these keys on track 1 and a chain of devices, each with its patch. */
function songOf(keys, chain = [], { bars = 2, set } = {}) {
  const s = new api.StepSequence()
  s.clock(120, 16)
  s.setNotes(1, { length: 16 * bars, notes: keys })
  for (const [id, patch] of chain) {
    s.editChain(1, { add: id })
    if (patch) s.editChain(1, { configure: id, patch })
  }
  if (set) s.editChain(1, { set })
  assert.equal(s.bars, bars)
  return s
}
// To the microsecond. The little that is added keeps a value that ends in a half, such as
// 0.0759375, on one side, whatever dust the clock of the file leaves on it.
const tidy = x => Math.round(x * 1e6 + 1e-3) / 1e6
/** What track 1 plays between two times, cut at both, in seconds from the first. */
const between = (s, from, to) => s.tap(1, 'channel')
  .filter(({ start, end }) => start < to - 1e-7 && end > from + 1e-7)
  .map(({ start, end, note, velocity }) => [tidy(Math.max(start, from) - from), tidy(Math.min(end, to) - from), note, velocity])
  .sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1])
/** Bars of Play against a file of the same bars, for a song that make() builds anew. */
function sameBars(make, first, count = 1, label = '') {
  const due = between(make(), first * bar, (first + count) * bar)
  const cut = make()
  assert.equal(cut.loopBars(first * bar, count * bar), 0)
  assert.deepEqual(between(cut, 0, count * bar), due, `${label} bar ${first + 1}, ${count} long`)
  return due
}

/** A song on a desk that plays into memory, and one bar of it in Play and in a file. */
function desk(t) {
  const all = soundDesk(t, api)
  const { s, song, ctx, transport } = all
  // The mixer is plain wires here and reads no faders.
  t.mock.method(api.MusicProject.prototype, 'frame', () => ({}))
  const files = []
  globalThis.OfflineAudioContext = class extends Device {
    constructor(_channels, length) {
      super()
      this.length = length
      this.output = this.destination
      files.push(this)
    }
    createChannelSplitter() { return this.node() }
    createAnalyser() { return this.node({ fftSize: 2048, getFloatTimeDomainData: samples => samples.fill(0) }) }
    schedule() {}
    async suspend(at) { this.currentTime = at }
    async startRendering() { return new Sound({ length: this.length }) }
  }
  s.clock(120, 16)
  return {
    ...all,
    async both(bus, first) {
      await transport.play()
      const live = ctx.listen(bus, transport.start + first * bar, transport.start + (first + 1) * bar)[0]
      transport.stop()
      await api.renderSong(song, bar, undefined, { start: first * bar, wrap: true })
      return [live, files.at(-1).listen(bus, 0, bar)[0]]
    },
  }
}
/** The level between two times in seconds. */
const level = (samples, from, to) =>
  Math.sqrt(samples.slice(from * rate, to * rate).reduce((sum, x) => sum + x * x, 0) / ((to - from) * rate))
const near = (value, due, share, label) =>
  assert.ok(Math.abs(value - due) <= share * Math.abs(due), `${label}: ${value} instead of ${due}`)

test('Sky Ladder goes on climbing for a key that is held into the chosen bars', async t => {
  // One attack on each sixteenth of the second bar.
  const plain = sameBars(() => songOf([key(14, 18)], [['skyladder']]), 1)
  assert.equal(plain.length, 16)
  // The second key comes while the first is down and stays after it, so neither the order
  // nor the pulse begins with the keys that are down at the bar line.
  const keys = [key(3, 9, 60), key(7, 20, 64), key(9, 21, 67), key(24, 4, 71)]
  for (const patch of [
    { division: 4, climbs: 2 }, { style: 2, division: 2 }, { style: 15 }, { style: 16 }, { style: 17, offset: 3 },
    { restart: 1 }, { restart: 2, beats: 4 }, { hold: 1 }, { hold: 1, division: 4 }, { ramp: 1 }, { ramp: 2, restart: 2 },
    { repeats: 3 }, { clock: 1, time: 333 }, { key: 12, mode: 1, climbs: 3, distance: 3 }, { gate: 200, division: 6 },
  ])
    for (const [first, count] of [[1, 1], [0, 1], [2, 2]])
      sameBars(() => songOf(keys.flatMap(k => [k, { ...k, at: k.at + 30 }]), [['skyladder', patch]], { bars: 4 }),
        first, count, JSON.stringify(patch))

  const { s, song, both } = desk(t)
  s.setNotes(2, { length: 32, notes: [key(14, 18)] })
  s.editChain(2, { add: 'skyladder' })
  s.editChain(2, { add: 'chalkline' })
  const [live, file] = await both(song.destination(2, 'Synth'), 1)
  // Leave the first quarter of a second out: in Play the attack of the bar before still rings there.
  assert.ok(level(live, 0.25, 1.875) > 0.01)
  near(level(file, 0.25, 1.875), level(live, 0.25, 1.875), 0.01, 'the attacks of the second bar')
})

test('a held key has the pitch that the devices before gave it', () => {
  const loom = { follow: 1, repeats: 2 }
  for (const [chain, set] of [
    [[['pitch'], ['orbitloom', loom]], { semitones: 3 }],
    [[['orbitloom', loom]], undefined],
  ]) {
    const make = () => songOf([key(14, 18, 62)], chain, { bars: 4, set })
    const cut = make()
    assert.equal(cut.loopBars(bar, bar), 0)
    assert.deepEqual(cut.score(1, 'orbitloom').held.map(({ note }) => note), [set ? 65 : 62])
  }
  // The attacks inside the bar. A path that comes round at the bar line belongs to the next pass.
  const attacks = (s, from) => s.tap(1, 'channel')
    .filter(({ start }) => start > from + 0.05 && start < from + bar - 0.05)
    .map(({ start, note }) => [tidy(start - from), note])
  const make = () => songOf([key(14, 18, 62), key(63, 1, 62)], [['pitch'], ['orbitloom', loom]], { bars: 4, set: { semitones: 3 } })
  const due = attacks(make(), bar)
  assert.ok(due.length > 8)
  const cut = make()
  cut.loopBars(bar, bar)
  assert.deepEqual(attacks(cut, 0), due)
})

test('a device shortens a whole key, not the part of it that the file has room for', () => {
  // The key is down for twelve sixteenths from the fourteenth. Half of that ends at 2.5 s, in
  // the second bar, so in a file of the first bar it sounds to the very end.
  const half = () => songOf([key(14, 12)], [['length']], { set: { gateScale: 50 } })
  assert.deepEqual(sameBars(half, 0), [[14 * sixteenth, bar, 60, 100]])
  assert.deepEqual(sameBars(half, 1), [[0, 0.5, 60, 100]])
  // The same dial in the effects of the track, which come before the channel.
  const track = () => {
    const s = songOf([key(14, 12)])
    s.setEffects(1, { gateScale: 50 })
    return s
  }
  assert.deepEqual(sameBars(track, 0), [[14 * sixteenth, bar, 60, 100]])
  // Through a channel that sends its notes on to another one.
  const sent = () => {
    const s = new api.StepSequence()
    s.clock(120, 16)
    s.setNotes(2, { length: 32, notes: [key(14, 12)] })
    s.setRouting(2, { ...s.routing(2), to: 1 })
    s.editChain(1, { add: 'length' })
    s.editChain(1, { set: { gateScale: 50 } })
    return s
  }
  assert.deepEqual(sameBars(sent, 0), [[14 * sixteenth, bar, 60, 100]])
  // The steps of a pattern can be longer than a bar as well.
  const steps = () => {
    const s = new api.StepSequence()
    s.clock(120, 16)
    s.setStep(1, 15, { velocity: 100, gate: 100, time: 12, bar: 2 })
    s.setStep(1, 1, { velocity: 90, bar: 2, shift: 1 })
    s.editChain(1, { add: 'length' })
    s.editChain(1, { set: { gateScale: 50 } })
    assert.equal(s.bars, 2)
    return s
  }
  assert.deepEqual(sameBars(steps, 0).at(-1), [14 * sixteenth, bar, 60, 100])
})

test('every device that changes notes does in a file what it does in Play', () => {
  // Held over each bar line, one by one and together, with an attack right after two of them.
  const keys = [key(1, 7, 52, 70), key(9, 14, 60), key(14, 20, 64, 90), key(17, 3, 67, 60), key(30, 19, 55),
    key(33, 6, 71, 80), key(46, 11, 62), key(50, 3, 69, 110), key(58, 5, 48)]
  let compared = 0
  for (const d of api.deviceBank.values()) {
    if (d.kind !== 'transform') continue
    for (const { patch } of [{ patch: {} }, ...d.presets.slice(0, 4)]) {
      const full = { ...Object.fromEntries(d.dials.map(dial => [dial.key, dial.value])), ...patch }
      // An echo that goes round does so in the file and not in the song. Leave that out here.
      if ('wrap' in full) full.wrap = 0
      if (d.wraps?.(full)) continue
      // Transposed before and shortened after it, so that it needs the right pitch and the whole length.
      const make = () => songOf(keys, [['pitch'], [d.id, full], ['length']], { bars: 4, set: { semitones: 3, gateScale: 50 } })
      for (const [first, count] of [[1, 1], [0, 1], [1, 2]]) sameBars(make, first, count, d.id)
      compared++
    }
  }
  assert.ok(compared > 60, compared + ' patches')
})

test('chains of devices keep to the song in any bars, also in those that run on into its start', () => {
  // The same notes and dials on every run.
  let seed = 20261231
  const random = n => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return Math.floor((seed / 2 ** 32) * n)
  }
  for (const chain of [['length', 'pitch', 'skyladder'], ['pitch', 'orbitloom', 'length'], ['length', 'pitch', 'orbitloom', 'skyladder']])
    for (let n = 0; n < 6; n++) {
      const bars = 4, first = 1 + random(bars - 1)
      const keys = Array.from({ length: 8 }, () => {
        const at = random(bars * 64) / 4
        return key(at, Math.min(bars * 16 - at, (1 + random(92)) / 4), 47 + random(23), 40 + random(86))
      })
      // One key is down over the first chosen bar line, whatever the others do.
      keys.push(key(first * 16 - 2.5, 13, 62, 110))
      const patches = { skyladder: { gate: 50 + random(151), division: 1 + random(6), hold: random(2) }, orbitloom: { follow: 1 + random(2) } }
      const set = { semitones: random(15) - 7, gateScale: 25 + random(176) }
      const make = () => songOf(keys, chain.map(id => [id, patches[id]]), { bars, set })
      sameBars(make, first, 1 + random(bars - first), chain.join())
      // Up to the end of the song and on through its first bar.
      const song = make(), file = make(), rest = (bars - first) * bar
      file.loopBars(first * bar, rest + bar)
      assert.deepEqual(between(file, 0, rest), between(song, first * bar, bars * bar))
      assert.deepEqual(between(file, rest, rest + bar), between(song, 0, bar))
    }
})

test('the first beat of the song stays in a file that runs on into it, at any tempo', () => {
  // At these tempos the bar line between the two comes out a hair too early in seconds.
  for (const [tempo, offsetMs] of [[38, 0], [61, 0], [33, -50], [137, -50]]) {
    const make = () => {
      const s = songOf([key(0, 4)], [['timing'], ['skyladder']], { bars: 4, set: { offsetMs } })
      s.clock(tempo, 16)
      return s
    }
    const cut = make(), whole = 240 / tempo
    cut.loopBars(whole, 4 * whole)
    assert.equal(cut.tap(1, 'channel').length, make().tap(1, 'channel').length, tempo + ' BPM')
  }
})

test('an early note is not struck again beside the one that is down already', () => {
  // The note on the second bar line plays 50 ms early, so a file of that bar begins inside it.
  const early = () => songOf([key(16, 4), key(24, 4)], [['timing']], { set: { offsetMs: -50 } })
  assert.deepEqual(sameBars(early, 1), [[0, 0.45, 60, 100], [0.95, 1.45, 60, 100]])
  const track = () => {
    const s = songOf([key(16, 4), key(24, 4)])
    s.setEffects(1, { offsetMs: -50 })
    return s
  }
  assert.deepEqual(sameBars(track, 1), [[0, 0.45, 60, 100], [0.95, 1.45, 60, 100]])
  // Nothing is earlier than the song, so there it waits for the first bar line.
  assert.deepEqual(sameBars(() => songOf([key(0, 4)], [['timing']], { set: { offsetMs: -50 } }), 0), [[0, 0.5, 60, 100]])
})

test('a note that one stage moves over the edge of the file comes back with the next', async t => {
  // 80 ms early on the track and 80 ms late in Timing is on the beat again.
  const back = (keys, ms, chain = []) => () => {
    const s = songOf(keys, [['timing'], ...chain], { bars: 4, set: { offsetMs: -ms } })
    s.setEffects(1, { offsetMs: ms })
    return s
  }
  assert.equal(sameBars(back([key(16, 6)], -80, [['skyladder']]), 1).length, 6)
  assert.deepEqual(sameBars(back([key(16, 6)], -80), 1), [[0, 6 * sixteenth, 60, 100]])
  // The same at the end of the bar: late on the track, it would be in the next one.
  assert.deepEqual(sameBars(back([key(31.5, 0.5)], 80), 1), [[31.5 * sixteenth - bar, bar, 60, 100]])
  assert.deepEqual(sameBars(back([key(31.5, 0.5)], 80, [['skyladder']]), 1).map(([start]) => start), [31.5 * sixteenth - bar])

  const { s, song, both } = desk(t)
  song.receiver.render.mock.restore()
  const bus = song.destination(1, 'Wf33')
  song.tune({ audioWf33Sound: 1, audioWf33: 100 })
  s.setNotes(1, { length: 32, notes: [key(16, 6)] })
  s.setEffects(1, { offsetMs: -80 })
  for (const add of ['timing', 'skyladder']) s.editChain(1, { add })
  s.editChain(1, { set: { offsetMs: 80 } })
  const [live, file] = await both(bus, 1)
  assert.ok(level(live, 0.01, 0.7) > 0.001)
  near(level(file, 0.01, 0.7), level(live, 0.01, 0.7), 0.01, 'the six attacks')
})

test('track and channel Timing carry Lift and expression from outside an exported bar', () => {
  const gesture = { bend: 1, pressure: 87, timbre: 94, releaseVelocity: 61 }
  const keys = [{ ...key(16, 2), ...gesture }]
  const track = songOf(keys)
  track.setEffects(1, { offsetMs: -50 })
  const channel = songOf(keys, [['timing']], { set: { offsetMs: -50 } })
  for (const s of [track, channel]) {
    s.loopBars(0, bar)
    const events = s.messages().filter(e => (e.bytes[0] & 15) === 0)
    const on = events.find(e => e.bytes[0] === 0x90)
    assert.equal(tidy(on.seconds), 1.95)
    assert.deepEqual(on.gesture, gesture)
    assert.deepEqual(events.find(e => e.bytes[0] === 0x80).bytes, [0x80, 60, 61])
    assert.ok(events.some(e => e.automation && e.bytes[0] === 0xd0 && e.bytes[1] === 87))
    const [note] = api.readScore(s, 0, 0).lap(0).channels.get(1)
    for (const [axis, value] of Object.entries(gesture)) assert.equal(note.gesture[axis], value)
  }
})

test('a note that Timing moves over a bar line is in the file of the bar that plays it', () => {
  // The last one of a bar comes 50 ms late, at the start of the next. The first one of a bar
  // comes 50 ms early, at the end of the one before.
  assert.deepEqual(sameBars(() => songOf([key(15.8, 2)], [['timing']], { set: { offsetMs: 50 } }), 1), [[0.025, 0.275, 60, 100]])
  assert.deepEqual(sameBars(() => songOf([key(16, 2)], [['timing']], { set: { offsetMs: -50 } }), 0), [[1.95, bar, 60, 100]])
  // Around every bar line of the song, with the track, the channel and the one it sends to.
  const keys = [0, 16, 32, 48].flatMap((at, i) => [key(at, 3, 60 + i), key(at + 7, 2, 50 + i), key(at + 15.75, 0.25, 70 + i)])
  const offsets = [-80, -30, 0, 30, 80]
  for (const track of offsets)
    for (const channel of offsets)
      for (const chain of [[], [['skyladder']], [['pitch'], ['length']]]) {
        const made = () => {
          const s = songOf(keys, [...chain, ['timing']], { bars: 4, set: { offsetMs: channel, gateScale: 150, semitones: 2 } })
          s.setEffects(1, { offsetMs: track })
          return s
        }
        for (const [first, count] of [[0, 1], [1, 1], [2, 2], [3, 1]]) sameBars(made, first, count, [track, channel, chain].join())
        // Up to the end of the song and on through its first bar.
        const song = made(), file = made()
        file.loopBars(3 * bar, 2 * bar)
        assert.deepEqual(between(file, 0, bar), between(song, 3 * bar, 4 * bar))
        assert.deepEqual(between(file, bar, 2 * bar), between(song, 0, bar))
      }
  const sent = () => {
    const s = new api.StepSequence()
    s.clock(120, 16)
    s.setNotes(2, { length: 64, notes: keys })
    s.setEffects(2, { offsetMs: -80 })
    s.setRouting(2, { ...s.routing(2), to: 1 })
    for (const [n, offsetMs] of [[2, 30], [1, 60]]) {
      s.editChain(n, { add: 'timing' })
      s.editChain(n, { set: { offsetMs } })
    }
    return s
  }
  for (const first of [0, 1, 2, 3]) sameBars(sent, first)
})

test('WF-33 goes on with a held key and does not strike it again', async t => {
  const { s, song, both } = desk(t)
  song.receiver.render.mock.restore()
  const bus = song.destination(1, 'Wf33')
  /** The greatest difference of two sounds between two times, against the peak of the first. */
  const apart = (a, b, from, to) => {
    let peak = 0, most = 0
    for (let i = from * rate; i < to * rate; i++) {
      peak = Math.max(peak, Math.abs(a[i]))
      most = Math.max(most, Math.abs(a[i] - b[i]))
    }
    assert.ok(peak > 0.001)
    return most / peak
  }
  for (const audioWf33Sound of [0, 1, 2, 3]) {
    song.tune({ audioWf33Sound, audioWf33: 100 })
    s.setNotes(1, { length: 32, notes: [key(16, 12)] })
    const [strike] = await both(bus, 1)
    // At the bar line the first is one second old, and it has 1.5 s to go. Then the same with
    // another one that ends before the bar and still rings in it, and one that starts inside it.
    for (const keys of [[key(8, 20)], [key(8, 20), key(8, 6, 67), key(20, 4, 72)]]) {
      s.setNotes(1, { length: 32, notes: keys })
      const [live, file] = await both(bus, 1)
      // The first milliseconds are the join of the loop.
      const off = apart(live, file, 0.01, 1.5)
      assert.ok(off < 1e-4, `sound ${audioWf33Sound}, ${keys.length} keys: ${off} apart`)
      assert.ok(apart(live, strike, 0.01, 0.1) > 0.5, 'a new strike sounds different')
    }
  }
})

test('a delay takes a step into the bar where the song has it', () => {
  // The last step of the first bar, at 170 BPM. A tenth of a second is longer than a step there.
  const late = set => () => {
    const s = new api.StepSequence()
    s.clock(170, 16)
    s.setStep(1, 16, { note: 60, velocity: 100, gate: 50, bar: 2, shift: 0 })
    s.setStep(1, 5, { note: 64, velocity: 80, gate: 50, bar: 2, shift: 1 })
    set(s)
    assert.equal(s.bars, 2)
    return s
  }
  const whole = 240 / 170
  const notes = s => s.tap(1, 'channel').map(({ start, end, note }) => [start, end, note])
    .sort((a, b) => a[0] - b[0])
  // The notes with the start of a bar as their zero.
  const from = (list, zero) => list.map(([start, end, note]) => [tidy(start - zero), tidy(end - zero), note])
  for (const set of [s => s.setTrackDelay(1, 100), s => s.setStep(1, 16, { ...s.steps(1)[15], delayMs: 100 })]) {
    const song = notes(late(set)())
    assert.equal(song.length, 2)
    for (const bar of [0, 1]) {
      const file = late(set)()
      assert.equal(file.loopBars(bar * whole, whole), 0)
      const due = song.filter(([start]) => Math.floor(start / whole) === bar)
      assert.equal(due.length, bar ? 2 : 0)
      assert.deepEqual(from(notes(file), 0), from(due, bar * whole), 'bar ' + (bar + 1))
    }
    // From the second bar on through the start of the song. Another channel that listens
    // keeps the notes of both rounds apart by their voices.
    const file = late(set)()
    file.setRouting(2, { ...file.routing(2), feed: { source: 1, stage: 'channel' } })
    assert.equal(file.loopBars(whole, 3 * whole), 0)
    assert.deepEqual(notes(file).map(([start]) => Math.floor(start / whole)), [0, 0, 2, 2])
    assert.equal(file.tap(2, 'channel').length, 4)
  }
})

test('steps with any delay keep to the song in any bars', () => {
  // The same patterns on every run.
  let seed = 31122026
  const random = n => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return Math.floor((seed / 2 ** 32) * n)
  }
  let moved = 0
  for (let n = 0; n < 60; n++) {
    const steps = Array.from({ length: 5 }, () => [1 + random(16), {
      note: 48 + random(24), velocity: 40 + random(80), gate: 25 + random(75), delayMs: random(400),
      bar: 4, shift: random(4),
    }])
    const delay = random(3) * 60
    const make = () => {
      const s = new api.StepSequence()
      s.clock(120, 16)
      // One step of its own keeps the song at four bars.
      s.setStep(2, 1, { velocity: 90, bar: 4 })
      for (const [at, step] of steps) s.setStep(1, at, step)
      s.setTrackDelay(1, delay)
      assert.equal(s.bars, 4)
      return s
    }
    moved += make().tap(1, 'channel').length
    const first = random(4), count = 1 + random(4 - first)
    if (count < 4) sameBars(make, first, count, 'song ' + n)
  }
  assert.ok(moved > 200, moved + ' notes')
})

test('a device that leaves an input key in place keeps its actual note-off across internal bar lines', () => {
  const patches = {
    ionbath: { trigger: 1 }, strataforge: { input: 1 }, stitchpool: { density: 0 },
    driftwood: { reach: 0 }, baylight: { amount: 0 }, irisdrop: { grace: 0, flam: 0 },
    plumbline: { end: 1, amount: 100 }, tidegate: { shape: 1 }, fingerpier: {},
    sandclock: { ends: 0, speedA: 100, speedB: 100, speedC: 100 },
    springbox: { density: 0 }, contourbay: { density: 0 }, conduit: { enabled: 0 },
    cliffshift: { shift: 0 }, dicefall: { chance: 0 }, basinmap: {}, hammerfelt: { edge: 1 },
  }
  for (const [id, patch] of Object.entries(patches)) {
    const make = () => songOf([key(15, 4)], [[id, patch]])
    const wire = s => s.messages().filter(e => [0x80, 0x90].includes(e.bytes[0]))
      .map(e => [e.seconds, e.bytes[0], e.bytes[1]])
    assert.deepEqual(wire(make()), [[1.875, 0x90, 60], [2.375, 0x80, 60]], id)
    assert.deepEqual(sameBars(make, 1, 1, id), [[0, 0.375, 60, 100]])
    // The end of a real cycle still releases the held key.
    const end = new api.StepSequence()
    end.clock(120, 16)
    end.setStep(1, 16, { velocity: 90, gate: 100, time: 3 })
    const due = wire(end)
    assert.deepEqual(due.map(e => e[0]), [1.875, 2])
    end.editChain(1, { add: id })
    end.editChain(1, { configure: id, patch })
    assert.deepEqual(wire(end), due, id + ' at the song end')
    // A file of bar one must retain the whole duration before Length
    // scales it, or the final step would last only half as long.
    const half = () => songOf([key(15, 4)], [[id, patch], ['length']], { set: { gateScale: 50 } })
    assert.deepEqual(sameBars(half, 0, 1, id), [[1.875, 2, 60, 100]])
    // The input key is still down through a complete middle bar. Changing the
    // clock does not give a device another attack in the middle of the key.
    for (const steps of [7, 12, 24]) {
      const s = new api.StepSequence()
      s.clock(120, steps)
      s.setNotes(1, { length: steps * 3, notes: [key(steps - 1, steps + 3)] })
      s.editChain(1, { add: id })
      s.editChain(1, { configure: id, patch })
      assert.deepEqual(wire(s), [
        [(steps - 1) * sixteenth, 0x90, 60], [(steps * 2 + 2) * sixteenth, 0x80, 60],
      ], id + ' at ' + steps + ' steps')
    }
  }
})

test('Driftwood can reach an onset across a bar in both Bend and Keys modes', () => {
  const make = delivery => songOf([key(15, 4), key(19, 2, 62)], [['driftwood', { start: 0, curve: 0, delivery }]])
  const bend = make(0).score(1).notes
  assert.deepEqual(bend.map(h => [h.at, h.length, h.note]), [[15, 4, 60], [19, 2, 62]])
  assert.equal(bend[0].curves.bend.at(-1), 2)
  const steps = make(1).score(1).notes
  assert.deepEqual(steps.map(h => [h.at, h.length, h.note]), [[15, 1, 60], [16, 2, 61], [18, 1, 62], [19, 2, 62]])
  sameBars(() => make(1), 1)
})

test('Iris Drop and Finger Pier can shift the attack without clipping a tail or stealing a held key', () => {
  const chord = [key(15, 4), key(15, 4, 64)]
  for (const anchorEnd of [0, 1]) {
    const make = () => songOf(chord, [['fingerpier', { high: 50, anchorEnd }]])
    assert.deepEqual(make().score(1).notes.map(h => [h.at, h.length]), [[15, 4], [15.5, anchorEnd ? 3.5 : 4]])
    sameBars(make, 1)
  }
  // This upper neighbor would strike a 61 still held from bar one.
  const grace = () => songOf([key(15, 5, 61), key(17, 4)], [
    ['irisdrop', { grace: 1, place: 50, count: 1, path: 0, scale: 0, grid: 2 }],
  ])
  const notes = grace().score(1).notes
  assert.deepEqual(notes.map(h => [h.at, h.at + h.length, h.note]), [[15, 15.5, 62], [15.5, 20, 61], [17, 21, 60]])
  sameBars(grace, 1)
})

test('Stitch Pool respects a held lower key and Rucksack can trade the velocity of a long note', () => {
  const keys = [key(15, 10, 48), key(16, 1), key(21, 1, 64)]
  const stitches = () => songOf(keys, [['stitchpool', { density: 100, tie: 0 }]])
  assert.deepEqual(stitches().score(1).notes.map(n => [n.at, n.length]), [[15, 10], [16, 1], [21, 1]])
  sameBars(stitches, 1)
  const gap = songOf([...keys, key(26, 1, 72)], [['stitchpool', { density: 100, tie: 0, rate: 5 }]])
  assert.deepEqual(gap.score(1).notes.map(h => h.at), [15, 16, 21, 25, 26])
  const trade = songOf([key(0, 1, 60, 40), key(15, 3, 62, 90)], [['rucksack', { field: 3, turn: 1 }]])
  assert.deepEqual(trade.score(1).notes.map(n => [n.velocity, n.length]), [[90, 1], [40, 3]])
})

test('Reed Gate hears a single release in the following bar, also through a pedal span', () => {
  const release = () => songOf([key(15, 3)], [['reedgate', { trigger: 1, gate: 100 }]])
  assert.deepEqual(release().score(1).notes.map(n => [n.at, n.length]), [[18, 1]])
  assert.deepEqual(sameBars(release, 1), [[0.25, 0.375, 60, 100]])
  // Conduit's first pedal press is outside the selected bar, yet it
  // suppresses this key-up. Only bar two's own CC belongs in the export.
  const pedal = () => songOf([key(14, 4)], [
    ['conduit', { addressA: 64, toggle: 1, start: 12 }],
    ['reedgate', { trigger: 1, pedal: 1 }],
  ])
  assert.deepEqual(sameBars(pedal, 1), [])
  const file = pedal()
  file.loopBars(bar, bar)
  assert.deepEqual(file.score(1).controls.filter(c => c.cc === 64).map(c => c.at), [12])
  const d = api.deviceBank.get('reedgate')
  const patch = Object.fromEntries(d.dials.map(field => [field.key, field.value]))
  const score = {
    notes: [key(14, 1), key(16, 1, 65)], bars: 2, length: 32, tempo: 120, channel: 1,
    controls: [{ at: 14, cc: 64, value: 127 }, { at: 19, cc: 64, value: 0 }],
  }
  assert.deepEqual(d.process({ ...patch, trigger: 1 }, score).notes.map(n => n.at), [19, 19])
  const ups = { ...score, notes: score.notes.map((n, i) => ({ ...n, releaseVelocity: i * 41 })) }
  assert.deepEqual(d.process({ ...patch, trigger: 1, balance: 100, fallback: 88 }, ups)
    .notes.map(n => [n.at, n.velocity]), [[19, 41]])
  assert.deepEqual(d.process({ ...patch, latch: 1 }, score).notes.map(n => [n.at, n.length]), [[14, 2], [16, 16]])
})

test('a generative layer cannot erase a key at the boundary or strike over the same sustained pitch', () => {
  for (const id of ['springbox', 'contourbay']) {
    const p = { low: 60, high: 60, density: 100, span: 1 }
    for (const first of [1, 16]) {
      const make = () => songOf([key(15, 4)], [[id, { ...p, first }]])
      const notes = make().score(1).notes
      assert.deepEqual(notes.filter(h => h.at >= 15 && h.at < 19).map(h => [h.at, h.length]), [[15, 4]])
      assert.equal(notes.length, 2)
      sameBars(make, 1, 1, id)
    }
  }
})

test('An exported bar cuts the gate without speeding up the bend, pressure or slide', () => {
  const curves = { bend: Array.from({ length: 9 }, (_, i) => i / 4), pressure: [0, 100], timbre: [96, 32] }
  const s = songOf([{ ...key(14, 8), curves }])
  s.loopBars(0, bar)
  const [note] = api.readScore(s, 0, 0).lap(0).channels.get(1)
  assert.equal(note.duration, .25)
  for (const [axis, expected] of [['bend', .4], ['pressure', 20], ['timbre', 83.2]]) {
    const line = note.gesture.curves[axis]
    const x = .2 / note.gesture.seconds * (line.length - 1)
    const i = Math.floor(x)
    const value = line[i] + (x - i) * (line[Math.ceil(x)] - line[i])
    assert.ok(Math.abs(value - expected) < 1e-6, axis + ' at 200 ms was ' + value)
  }
})
