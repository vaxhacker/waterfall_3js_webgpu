import { MidiQueue } from './midi/score-queue.mjs'
import assert from 'node:assert/strict'
import { getEventListeners } from 'node:events'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { withGains } from './transport/plain-wires.mjs'

const studio = createRequire(resolve('src/package.json'))
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
      export { MidiGates } from '@waterfallmusic/sdk/gates'
      export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
      export { createMixer } from '@waterfallsim/studio/scene/mixer'
      export { audioDefaults } from '@waterfallsim/studio/scene/audio-design'
      export { audioNodes } from '@waterfallsim/sdk/audio/nodes'
    `,
  },
  // Numeric kit slots only. This fixture contains no recordings.
  define: { WATERFALL_KIT_NAMES: JSON.stringify(['Kit A', 'Kit B', 'Kit C']) },
  plugins: [{
    name: 'studio-exports',
    setup(builder) {
      builder.onResolve({ filter: /^@waterfallsim\/studio\// }, ({ path }) => ({ path: studio.resolve(path) }))
    },
  }],
  loader: { '.css': 'text', '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const { StepSequence, MidiGates, generators, generatorDefaults, createMixer, audioNodes, audioDefaults } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

// Compare against the score with a separate clock.
function performanceFor(sequence, channel) {
  const sent = [], queued = []
  let now = 0
  const port = {
    clear() { queued.length = 0 },
    send(bytes, at = now) {
      if (bytes[0] >> 4 === 8 || bytes[0] >> 4 === 9)
        (at <= now ? sent : queued).push({ bytes, at })
    },
  }
  const queue = new MidiQueue(port, sequence, { start: 0, origin: 0, end: Infinity }, new Set([channel]))
  return {
    sent, queued,
    refill(ms) {
      now = ms
      while (queued.length && queued[0].at <= now) sent.push(queued.shift())
      sequence.advanceGenerators(ms / 1000)
      queue.schedule(ms / 1000, ms)
    },
  }
}

const listen = source => ({ feed: { source, stage: 'channel', onStrip: true } })

test('one schedule per realized lap keeps channel order but SDK packets stay writable', () => {
  const s = new StepSequence()
  s.clock(120, 16)
  const notes = [0, 1].map(at => ({
    at, length: 1, note: 60, velocity: 97, curves: { bend: [0, 1, 0] },
  }))
  s.setNotes(1, { length: 16, notes })
  s.setLayers(1, [2])
  s.setStep(3, 16, { note: 67, velocity: 97, delayMs: 250 })
  const schedules = () => s.laps(() => s.midiSchedule())
  const [opening, steady] = schedules()
  assert.equal(opening, schedules()[0])
  assert.equal(steady, s.midiSchedule())
  assert.equal(steady, s.laps(() => s.midiSchedule(), 700, 700)[0])
  assert.notEqual(opening, steady)
  assert.deepEqual(opening.attacks, [0, 0, .125, .125])
  assert.deepEqual(steady.attacks, [0, 0, .125, .125, .125])
  assert.notEqual(s.midiSchedule('input'), steady)
  for (const n of [1, 2, 3, 16]) {
    const events = steady.events.filter(e => (e.bytes[0] & 15) === n - 1)
    assert.deepEqual(steady.channel(n), events)
    assert.ok(steady.channel(n).every((event, i) => event === events[i]))
  }
  const at = steady.channel(1).filter(e => e.seconds === .125 && e.voice !== undefined)
  assert.deepEqual(at.map(e => e.bytes[0]), [128, 144])
  const expected = structuredClone(steady.events)
  const copy = s.messages()
  const hit = row => row.find(e => e.bytes[0] === 144)
  hit(copy).bytes[1] = 1
  hit(copy).gesture.curves.bend[0] = -2
  copy.length = 0
  assert.deepEqual(s.messages(), expected)
  assert.throws(() => { hit(steady.events).gesture.curves.bend[0] = 2 }, TypeError)
  assert.throws(() => { hit(steady.events).bytes[1] = 1 }, TypeError)
  assert.throws(() => { steady.channel(1).length = 0 }, TypeError)
  const volume = [{ channel: 1, field: 'volume', value: 23 }]
  s.hold(volume)
  const held = s.midiSchedule()
  assert.notEqual(held, steady)
  assert.equal(held.channel(1).find(e => e.bytes[1] === 7).bytes[2], 23)
  s.hold(volume)
  assert.equal(s.midiSchedule(), held)
  s.hold([])
  assert.deepEqual(s.messages(), expected)
  s.setChannel(1, { mute: true })
  assert.equal(s.midiSchedule().channel(1).length, 0)
  assert.deepEqual(steady.events, expected)
})

test('a held program and expression leave the note plan warm during another fader sweep', () => {
  const s = new StepSequence()
  for (const n of [1, 2]) s.setStep(n, 1, { note: 60, velocity: 88 })
  const held = [{ channel: 2, field: 'expression', value: 81 }, { channel: 1, field: 'program', value: 4 }]
  s.hold(held)
  const before = s.midiSchedule(), notes = s.noteVersion
  for (const pan of [21, 55, 83, undefined]) {
    s.hold(pan === undefined ? held : [...held, { channel: 1, field: 'pan', value: pan }])
    assert.equal(s.noteVersion, notes)
    const current = s.midiSchedule()
    assert.equal(current.attacks, before.attacks)
    assert.equal(current.channel(2), before.channel(2))
    const copy = new StepSequence()
    copy.replaceFrom(s, [], true)
    assert.deepEqual(current.events, copy.midiSchedule().events)
  }
  for (const next of [[held[1]], [{ ...held[1], channel: 2 }], [{ ...held[1], channel: 2, value: 5 }], []]) {
    const version = s.noteVersion
    s.hold(next)
    assert.ok(s.noteVersion > version)
  }
})

test('pan and volume replace only the setup packets of each cached lap', () => {
  const s = new StepSequence()
  s.setNotes(1, { length: 16, notes: [
    { at: 0, length: 2, velocity: 97, note: 60, curves: { bend: [0, 1, 0] } },
    { at: 2, length: 1, velocity: 83, note: 60, late: 1 },
  ] })
  s.setLayers(1, [2])
  const all = song => song.laps(() => ['input', 'output'].map(stage => song.midiSchedule(stage))).flat()
  const original = all(s)
  assert.equal(original.length, 4)
  const packets = original.map(lap => structuredClone(lap.events))
  const notes = s.noteVersion
  const check = () => {
    const copy = new StepSequence()
    copy.replaceFrom(s, [], true)
    const fresh = all(copy)
    for (const [i, lap] of all(s).entries()) {
      assert.deepEqual(lap.events, fresh[i].events)
      assert.equal(lap.attacks, original[i].attacks)
      assert.equal(lap.channel(2), original[i].channel(2))
      assert.deepEqual(original[i].events, packets[i])
      assert.ok(Object.isFrozen(lap.events) && Object.isFrozen(lap.channel(1)))
      for (const event of lap.channel(1)) {
        assert.ok(lap.events.includes(event) && Object.isFrozen(event) && Object.isFrozen(event.bytes))
        if (event.voice !== undefined || event.automation) assert.ok(original[i].channel(1).includes(event))
      }
    }
    assert.equal(s.noteVersion, notes)
  }
  const version = s.scheduleVersion
  s.setChannel(1, { volume: 34, pan: 0 })
  assert.equal(s.scheduleVersion, version + 1)
  check()
  s.hold([{ channel: 1, field: 'pan', value: 127 }])
  check()
  s.setChannel(1, { pan: 71 })
  check()
  s.hold([])
  check()
  for (const patch of [{ expression: 45 }, { program: 9 }, { solo: true }, { mute: true }]) {
    const before = s.noteVersion
    s.setChannel(1, patch)
    assert.ok(s.noteVersion > before)
  }
  assert.equal(s.midiSchedule().channel(1).length, 0)
})

test('matching MIDI To and Post FX monitor changes preserve two held unisons and still follow pitch edits', () => {
  const s = new StepSequence()
  s.clock(60, 4)
  for (const n of [1, 3]) {
    s.setStep(n, 1, { note: 62, velocity: 90, gate: 100 })
    s.setRouting(n, { to: 2 })
  }
  const { sent, refill } = performanceFor(s, 2)
  const notes = () => sent.map(({ bytes }) => bytes.slice(0, 2))
  const initial = [[145, 62], [145, 62]]
  refill(0)
  for (const [i, route] of [listen(1), {}, listen(1)].entries()) {
    s.setRouting(2, route)
    refill(40 * (i + 1))
    assert.deepEqual(notes(), initial)
  }
  s.setTrack(2, { transpose: 3 })
  refill(180)
  assert.deepEqual(notes(), [...initial, [129, 62], [145, 65]])
  refill(251)
  assert.deepEqual(notes().slice(4).sort(), [[129, 62], [129, 65]])
})

test('listener first retains its voice when a send is added, without combining parallel layers', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { velocity: 88, gate: 100 })
  for (const track of [2, 3]) {
    s.setRouting(track, listen(1))
    s.setLayers(track, [4])
  }
  const { sent, refill } = performanceFor(s, 2)
  refill(0)
  s.setRouting(1, { to: 2 })
  refill(20)
  s.setRouting(2, {})
  refill(40)
  s.setRouting(2, listen(1))
  refill(60)
  assert.deepEqual(sent.map(e => e.bytes[0]), [145])
  const layered = s.messages().filter(e => e.bytes[0] === 147)
  assert.equal(layered.length, 2)
  assert.notEqual(layered[0].voice, layered[1].voice)
})

function recallSong() {
  const sequence = new StepSequence()
  sequence.clock(120, 16)
  sequence.setStep(2, 1, { velocity: 80, bar: 4, shift: 2 })
  const original = generatorDefaults(generators.onedrop)
  original.velocity0 = 34
  for (let i = 0; i < 16; i++) original['Bvelocity' + i] = 113
  const choose = cue => sequence.setGenerator(1, {
    active: 'onedrop',
    patches: { onedrop: cue ? { ...original, cue: 2, armed: 15.9, boundary: 16 } : original },
  })
  choose(false)
  return { sequence, choose }
}

test('One Drop recall and cancellation replace only the upcoming bar in a four-bar PX cycle', () => {
  for (const at of [2000, 4000, 6000, 8000, 12000]) {
    const { sequence, choose } = recallSong()
    const { sent, queued, refill } = performanceFor(sequence, 1)
    const attack = events => events.filter(e => e.bytes[0] === 144 && Math.abs(e.at - at) < .001)
      .map(e => e.bytes[1])
    assert.equal(sequence.seconds, 8)
    assert.equal(sequence.nextBar((at - 60) / 1000), at / 1000)
    refill(at - 60)
    assert.deepEqual(attack(queued), [50])
    choose(true)
    refill(at - 12)
    assert.deepEqual(attack(queued), [47])
    const original = sequence.midiSchedule()
    const preview = sequence.currentLap((at - 12) / 1000, () => sequence.messages())
    assert.equal(sequence.midiSchedule(), original, 'a preview leaves the current schedule intact')
    const before = at % 8000 || 8000
    const keys = preview.filter(e => e.bytes[0] === 144 && e.seconds % 2 === 0)
    assert.deepEqual(keys.map(e => e.bytes[1]), [0, 2000, 4000, 6000].map(t => t < before ? 50 : 47))
    assert.deepEqual(preview.filter(e => e.bytes[0] === 145).map(e => e.seconds), [4])
    assert.equal(sequence.generator(1).patches.onedrop.cue, 2)
    choose(false)
    refill(at - 8)
    assert.deepEqual(attack(queued), [50])
    choose(true)
    refill(at - 4)
    refill(at + 2)
    assert.deepEqual(attack(sent), [47])
    assert.equal(sequence.generator(1).patches.onedrop.cue, 0)
  }
})

test('strip gate lookahead observes the same mid-cycle recall and cancellation', () => {
  const { sequence, choose } = recallSong()
  const changes = new Map()
  const gain = {
    cancelScheduledValues(at) { for (const t of changes.keys()) if (t >= at) changes.delete(t) },
    setValueAtTime(value, at) { changes.set(at, value) },
  }
  const project = Object.assign(new EventTarget(), {
    sequence,
    gateRouting: () => new Map([['Field', 1]]),
    destination: () => 'Field',
    tracks: { midi: [1] },
    instruments: { connect: () => gain },
  })
  const strip = {}
  const gates = new MidiGates(project, { input: () => strip }, withGains({ currentTime: 1.988 }), 0)
  for (const cue of [true, false, true]) {
    choose(cue)
    gates.schedule()
    assert.equal(changes.get(2), ((cue ? 113 : 34) * 127 * 127) / 127 ** 3)
  }
  gates.close()
})

// Keep the return inputs distinct from Main so following an open wire
// distinguishes a preserved send from a dry leak. No AudioContext needed.
function musicDesk() {
  const param = () => ({
    value: 1,
    cancelScheduledValues() {},
    setTargetAtTime(x) { this.value = x },
    setValueAtTime(x) { this.value = x },
    linearRampToValueAtTime(x) { this.value = x },
  })
  const node = () => ({
    context: ctx, targets: new Set(),
    connect(to) { this.targets.add(to); return to },
    disconnect(to) {
      if (to) this.targets.delete(to)
      else this.targets.clear()
    },
  })
  const ctx = {
    state: 'running', currentTime: 0, sampleRate: 48000,
    createGain: () => ({ ...node(), gain: param() }),
    createStereoPanner: () => ({ ...node(), pan: param() }),
    createDelay: () => ({ ...node(), delayTime: param() }),
    createConstantSource: () => ({ ...node(), offset: param(), start() {}, stop() {} }),
  }
  ctx.destination = node()
  const tape = {
    a: { input: node(), output: node(), insert: { whenRetimed() {} } },
    b: { input: node(), output: node(), insert: { whenRetimed() {} } },
    solo: s => s.audioTapeASolo || s.audioTapeBSolo,
    update() {},
  }
  const desk = createMixer(audioNodes(ctx), ctx.destination, tape.b.input, ctx.destination, tape, undefined, true)
  return { desk, main: ctx.destination, a: tape.a.input, b: tape.b.input }
}

function passes(from, to, seen = new Set()) {
  if (seen.has(from) || from.gain?.value === 0) return false
  if (from === to) return true
  seen.add(from)
  return [...from.targets].some(next => passes(next, to, seen))
}

test('solo A or B keeps upstream Music submix and Post Mixer feeds while silencing dry Main', () => {
  for (const tap of [false, true]) {
    const { desk, main, a, b } = musicDesk()
    const field = desk.strip('Field')
    const frame = {
      ...audioDefaults, audioMixFieldDry: 0, audioMixBirdsDry: 0,
      audioMixFieldTapeA: -60, audioMixFieldTapeB: -60,
      audioMixBirdsTapeA: 0, audioMixBirdsTapeB: 0,
    }
    if (tap) desk.submix({}, undefined, { Birds: { bus: 'Field', stage: 'mixer' } })
    else desk.submix({ Field: 'Birds' })
    desk.update(frame)
    assert.ok(passes(field.output, main))
    for (const id of ['A', 'B']) {
      const solo = { ...frame, ['audioTape' + id + 'Solo']: 1 }
      desk.update(solo)
      assert.ok(passes(field.output, desk.inputs.Birds))
      assert.ok(passes(field.output, id === 'A' ? a : b))
      assert.equal(passes(field.output, main), false)
      desk.update({ ...solo, audioMixFieldMute: 1 })
      assert.equal(passes(field.output, desk.inputs.Birds), false)
      desk.update(frame)
      assert.ok(passes(field.output, main))
    }
    desk.close()
  }
})

const generator = (active, patch) => ({
  active, patches: { [active]: { ...generatorDefaults(generators[active]), ...patch } },
})
const attacks = s => s.messages().filter(e => e.bytes[0] >> 4 === 9)

test('Note Water Motel reads conditional PX input per bar, including revisions hidden by a first-bar rest', () => {
  const s = new StepSequence()
  s.clock(120, 4)
  s.setStep(3, 2, { velocity: 90, note: 63, gate: 75, bar: 2, shift: 1 })
  s.setTrack(3, { transpose: 3 })
  const row = s.notePattern(3)
  const choose = pitch0 => s.setGenerator(3, generator('notemotel', {
    stepSource: 1, advance: 0, transpose: 0, pitchLength: 1, pitch0,
    durationLength: 1, duration0: 0, velocityLength: 1, velocity0: 5, muteLength: 1, mute0: 0,
  }))
  choose(2)
  assert.deepEqual(s.tap(3, 'channel'), [{ start: .625, end: .71875, note: 68, velocity: 95 }])
  const version = s.performanceVersion
  choose(3)
  assert.ok(s.performanceVersion > version)
  assert.deepEqual(attacks(s).map(e => e.bytes), [[146, 69, 95]])
  s.setGenerator(1, generator('onedrop', { cue: 2, armed: 3.9, boundary: 4 }))
  const preview = s.currentLap(.488, () => s.tap(3, 'channel'))
  assert.deepEqual(preview, [{ start: .625, end: .71875, note: 69, velocity: 95 }])
  assert.deepEqual(s.notePattern(3), row)
})

const fourFalls = (extra = {}) => generator('fourfalls', {
  size: 1, on0: 1, on1: 0, on2: 0, on3: 0,
  p0: 61, v0: 92, c0: 100, level0: 100, shift0: 0, gate: 100, ...extra,
})

test('Four Falls follows the strip, its chain, solo and send', () => {
  const s = new StepSequence()
  s.clock(120, 1)
  s.setTrack(1, { channel: 7, transpose: 2 })
  s.setEffects(1, { gateScale: 50 })
  s.editChain(7, { add: 'pitch' })
  s.editChain(7, { set: { semitones: 3 } })
  s.setGenerator(1, fourFalls())
  assert.deepEqual(s.tap(7, 'channel-pre'), [{ note: 63, velocity: 92, start: 0, end: .0625 }])
  assert.deepEqual(attacks(s).map(e => e.bytes), [[150, 66, 92]])
  assert.equal(s.enabled(1, false, 4), false)
  assert.equal(s.enabled(1, false, 7), true)
  s.setChannel(4, { mute: true })
  s.setRouting(7, { to: 8 })
  s.setChannel(7, { solo: true })
  assert.equal(s.enabled(1), true)
  assert.deepEqual(attacks(s).map(e => e.bytes), [[150, 66, 92], [151, 66, 92]])
  s.setChannel(7, { solo: false })
  s.setChannel(8, { solo: true })
  assert.equal(s.enabled(1), true)
  assert.deepEqual(attacks(s).map(e => e.bytes), [[151, 66, 92]])
  s.setChannel(7, { mute: true })
  assert.deepEqual(attacks(s), [])
  s.setChannel(7, { mute: false })
  s.setInstrumentChannels(new Set([7]))
  assert.deepEqual(attacks(s), [])
  s.setInstrumentChannels(new Set())
  s.setTrack(1, { mute: true })
  assert.deepEqual(attacks(s), [])
})

test('generator and PX unisons follow the same mixer layers, and a generator plays on beside the notes it monitors', () => {
  const s = new StepSequence()
  s.clock(120, 1)
  s.setStep(1, 1, { note: 44, velocity: 99 })
  s.setLayers(1, [2])
  const source = fourFalls({ on1: 1, shift1: 0, level1: 100 })
  s.setGenerator(1, { ...source, layer: true })
  for (const status of [144, 145]) {
    const events = attacks(s).filter(e => e.bytes[0] === status)
    assert.deepEqual(events.map(e => e.bytes[1]).sort(), [44, 61, 61])
    const hits = events.filter(e => e.bytes[1] === 61)
    assert.notEqual(hits[0].voice, hits[1].voice)
    const releases = s.messages().filter(e => e.bytes[0] === status - 16 && e.bytes[1] === 61)
    assert.deepEqual(new Set(releases.map(e => e.voice)), new Set(hits.map(e => e.voice)))
  }
  assert.equal(attacks(s).length, 6)
  s.setStep(7, 1, { note: 77, velocity: 70 })
  s.setRouting(1, listen(7))
  // The input takes the place of the track's own step 44. Each of its two
  // channels gets the input once, and the generator as before.
  for (const status of [144, 145])
    assert.deepEqual(
      attacks(s).filter(e => e.bytes[0] === status).map(e => e.bytes[1]).sort(), [61, 61, 77])
  assert.deepEqual(attacks(s).filter(e => e.bytes[0] === 150).map(e => e.bytes), [[150, 77, 70]])
})

test('Lucky Crate preserves local kit and pad numbers across FX without changing the channel notes', () => {
  const s = new StepSequence()
  s.clock(120, 1)
  const choose = voiceKit => s.setGenerator(3, generator('luckycrate', {
    voiceKit, mutes: 65534, steps0: 1, sound0: 37, wire0: 3,
  }))
  choose(1)
  s.setEffects(3, { gateScale: 50 })
  s.editChain(3, { add: 'pitch' })
  s.editChain(3, { set: { semitones: 2 } })
  s.setRouting(3, { to: 9 })
  const metadata = hit => [hit.padOverride, hit.kitOverride]
  assert.deepEqual(metadata(s.score(3).notes[0]), [5, 2])
  assert.deepEqual(metadata(s.tap(9, 'channel')[0]), [5, 2])
  assert.deepEqual(attacks(s).map(metadata), [[5, 2], [5, 2]])
  const live = performanceFor(s, 9)
  live.refill(0)
  assert.deepEqual(live.sent.map(e => e.bytes), [[152, 41, 114]])
  choose(0)
  assert.deepEqual(attacks(s).map(e => e.bytes), [[146, 41, 114], [152, 41, 114]])
  assert.ok(attacks(s).every(e => e.padOverride === undefined && e.kitOverride === undefined))
})

test('Note Water Motel waits for its delayed input in a one-step loop, including after seek', () => {
  const s = new StepSequence()
  s.clock(300, 1)
  s.setStep(3, 1, { velocity: 90, note: 63, gate: 75, delayMs: 127 })
  s.setGenerator(3, generator('notemotel', {
    stepSource: 1, advance: 0, transpose: 0, pitchLength: 1, pitch0: 0,
    durationLength: 1, duration0: 0, velocityLength: 1, velocity0: 5, muteLength: 1, mute0: 0,
  }))
  const read = () => s.tap(3, 'channel').map(hit => Math.round(hit.start * 1000))
  assert.deepEqual(s.laps(read), [[], [], [27]])
  assert.deepEqual(s.laps(read, 1), [[], [27]])
  assert.deepEqual(s.laps(read, 4), [[27]])
})

/** Attacks as Play sends them, a tick at a time, and as a bounce lays them out. */
function pagesOf(song, seconds, channel = 1) {
  const pitches = events => events.filter(e => e.bytes[0] === 143 + channel)
  const bounce = new StepSequence()
  bounce.replaceFrom(song)
  bounce.turnAhead(seconds)
  const last = Math.ceil(seconds / bounce.seconds - 1e-9) - 1
  const laid = bounce.laps(() => pitches(bounce.messages()), 0, last)
    .flatMap((lap, i) => lap.map(e => [Math.round((i * bounce.seconds + e.seconds) * 1000), ...e.bytes.slice(1)]))
  const { sent, refill } = performanceFor(song, channel)
  for (let ms = 0; ms < seconds * 1000; ms += 10) refill(ms)
  const live = pitches(sent).map(e => [Math.round(e.at), ...e.bytes.slice(1)])
  const sort = rows => rows.filter(([at]) => at < seconds * 1000 - 20).sort((a, b) => a[0] - b[0] || a[1] - b[1])
  return { live: sort(live), laid: sort(laid) }
}
const roadbook = change => ({
  active: 'roadbook',
  patches: { roadbook: { ...generatorDefaults(generators.roadbook), auto: 1, lock: 0, density: 80, ...change } },
})

test('a bounce turns Roadbook pages on the same bars as Play, inside a cycle and across cycles', () => {
  for (const bar of [1, 4]) {
    const song = new StepSequence()
    song.clock(120, 16)
    song.setStep(2, 1, { velocity: 80, bar })
    song.setGenerator(1, roadbook())
    assert.equal(song.bars, bar)
    const { live, laid } = pagesOf(song, 8)
    assert.deepEqual(laid, live)
    const page = n => laid.filter(([at]) => Math.floor(at / 2000) === n).map(([at, ...note]) => [at % 2000, ...note])
    for (const n of [1, 2, 3]) assert.notDeepEqual(page(n), page(n - 1), 'page ' + n + ' is new')
  }
})

test('a bounce opens on the page in view and leaves other patterns as they were', () => {
  const read = song => song.laps(() => song.messages(), 0, 3)
  for (const state of [
    // Turned off, or waiting for the next loop of a performance that stopped.
    roadbook({ auto: 0 }),
    { active: 'onedrop', patches: { onedrop: { ...generatorDefaults(generators.onedrop), cue: 2, armed: 15, boundary: 16 } } },
  ]) {
    const song = new StepSequence()
    song.setGenerator(1, state)
    const before = read(song)
    song.turnAhead(8)
    assert.deepEqual(read(song), before)
  }
  const song = new StepSequence()
  song.setGenerator(1, roadbook({ armed: 1 }))
  const [shown] = read(song)
  const saved = song.generator(1)
  song.turnAhead(song.seconds)
  assert.deepEqual(read(song), [shown], 'one loop is one page')
  song.turnAhead(song.seconds * 4)
  assert.deepEqual(read(song)[0], shown)
  assert.equal(new Set(read(song).map(lap => JSON.stringify(lap))).size, 4)
  assert.equal(song.nextLap(() => true), undefined, 'the pages are already in place')
  assert.deepEqual(song.generator(1), saved, 'the patch itself never turns')
})

test('a failed initial gate plan releases every connected strip and its subscriptions', () => {
  const { sequence } = recallSong()
  const routes = new Map([['Field', 1], ['Drums', 2]])
  const connected = new Set()
  const gains = new Map()
  const project = Object.assign(new EventTarget(), {
    sequence,
    gateRouting: () => routes,
    destination: () => 'Field',
    tracks: { midi: [1, 2] },
    instruments: {
      connect(id, to) {
        if (to) connected.add(id)
        else connected.delete(id)
        return {
          cancelScheduledValues() {},
          setValueAtTime(value) { gains.set(id, value) },
        }
      },
    },
  })
  const counts = () => [
    getEventListeners(sequence, 'change').length,
    getEventListeners(sequence, 'generator-recall').length,
    getEventListeners(project, 'gate-change').length,
    getEventListeners(project, 'change').length,
  ]
  const baseline = counts()
  const mixer = { input: id => id }, ctx = withGains({ currentTime: 0 })
  for (let i = 0; i < 3; i++) {
    const planner = { envelope() {
      if (connected.has('Drums')) throw Error('bad envelope')
      return []
    } }
    assert.throws(() => new MidiGates(project, mixer, ctx, 0, 0, Infinity, undefined, planner), /bad envelope/)
    assert.deepEqual(counts(), baseline)
    assert.equal(connected.size, 0)
    assert.equal(gains.get('Field'), 1)
  }
  const gates = new MidiGates(project, mixer, ctx, 0)
  // The gates listen for the score, and the faders of both tracks for finished edits.
  const added = [1, 1, 1, 2]
  assert.deepEqual(counts(), baseline.map((n, i) => n + added[i]))
  gates.close()
  assert.deepEqual(counts(), baseline)
  assert.equal(connected.size, 0)
})
