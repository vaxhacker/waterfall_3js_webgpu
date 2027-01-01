import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle, desk, rate, Sound } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { MusicTransport, renderParts } from '@waterfallmusic/sdk/transport'
  export { StepSequence, expression } from '@waterfallmusic/sdk/sequence'
  export { MidiSampler } from '@waterfallmusic/sdk/sampler'
  export { renderDevices } from '@waterfallmusic/sdk/devices/audio'
`)
const { StepSequence, renderDevices } = api

test('repeated controller holds keep the same performance until the override changes', () => {
  const s = new StepSequence()
  const volume = { channel: 1, field: 'volume', value: 100 }
  const pan = { channel: 2, field: 'pan', value: 0 }
  const version = s.performanceVersion
  let changes = 0
  s.addEventListener('change', () => changes++)
  s.hold([volume, pan])
  for (let i = 0; i < 600; i++) s.hold([pan, { ...volume, value: 0 }, volume])
  assert.equal(s.performanceVersion, version + 1)
  assert.equal(changes, 1)
  assert.throws(() => s.hold([pan, { ...volume, value: -1 }, volume]), RangeError)
  s.setChannel(1, { volume: 80 })
  assert.equal(s.channel(1).volume, 100, 'a hold matching the initial value is still an override')
  s.hold([volume])
  assert.equal(s.channel(2).pan, 64)
  s.hold([])
  s.hold([])
  assert.equal(s.channel(1).volume, 80)
  assert.equal(changes, 4)
})

test('expression resumes earlier held notes, respects ties and keeps caller order', () => {
  const output = notes => {
    const events = []
    api.expression({ notes }, 2, 1, events)
    return events.map(e => [e.seconds, ...e.bytes])
  }
  const a = { at: 0, length: 8, pressure: 10 }
  const b = { at: 1, length: 3, pressure: 20 }
  const c = { at: 1, length: 2, pressure: 30 }
  const d = { at: 3, length: 2, pressure: 40 }
  assert.deepEqual(output([a, b, c]), [[0, 210, 10], [1, 210, 30], [3, 210, 20], [4, 210, 10], [8, 210, 0]])
  assert.deepEqual(output([a, b, c, d]), [[0, 210, 10], [1, 210, 30], [3, 210, 40], [5, 210, 10], [8, 210, 0]])
  assert.deepEqual(output([b, a]), [[0, 210, 10], [8, 210, 0]])
})

test('linked pads share unchanged PCM across level, gate, trim, clear and history edits', () => {
  const sampler = new api.MidiSampler()
  const audio = new Sound({ length: 480 })
  audio.getChannelData(0)[0] = .5
  audio.getChannelData(1)[479] = .25
  sampler.loadBuffer(2, audio)
  sampler.loadBuffer(16, audio)
  const [a, b] = sampler.instrumentSources()
  const original = sampler.instrumentSources()
  const checkpoint = sampler.rememberPads()
  sampler.edit(2, { level: 50, gate: true })
  assert.equal(sampler.instrumentSources(), original)
  sampler.edit(2, { reverse: true })
  const reversed = sampler.instrumentSources()
  assert.notEqual(reversed[0], a)
  assert.equal(reversed[0].right[0], .25)
  assert.equal(reversed[1], b)
  sampler.edit(2, { start: 24 })
  assert.equal(sampler.instrumentSources()[0].left.length, 456)
  assert.equal(sampler.instrumentSources()[1], b)
  sampler.clear(2)
  assert.equal(sampler.instrumentSources()[0], b)
  checkpoint.restore()
  assert.deepEqual(sampler.instrumentSources(), original)
  assert.equal(sampler.instrumentSources()[1], b)
  sampler.loadBuffer(2, new Sound({ length: 480, numberOfChannels: 1 }))
  const [mono] = sampler.instrumentSources()
  assert.equal(mono.left, mono.right)
  assert.equal(mono.left[0], 0)
})

function add(s, n, id, patch) {
  s.editChain(n, { add: id })
  if (patch) s.editChain(n, { configure: id, patch })
}
const tap = (source, stage = 'channel') => ({ source, stage, onStrip: true })
const automation = (s, n) => s.messages()
  .filter(e => e.automation && (e.bytes[0] & 15) === n - 1)
  .map(({ seconds, bytes }) => [seconds, bytes[0] >> 4, ...bytes.slice(1)])

function render(s, n, loop) {
  const song = { sequence: s, receiver: { tuning: 440 } }
  const before = Object.getOwnPropertyDescriptor(globalThis, 'AudioBuffer')
  globalThis.AudioBuffer = Sound
  try {
    const parts = renderDevices(song, song, [], loop)
    const { buffer } = parts.find(part => part.channel === n && part.source === 'Synth')
    return [buffer.getChannelData(0), buffer.getChannelData(1)]
  } finally {
    if (before) Object.defineProperty(globalThis, 'AudioBuffer', before)
    else delete globalThis.AudioBuffer
  }
}
const active = side => side.some(sample => Math.abs(sample) > 1e-5)
function sameSamples(actual, expected) {
  assert.equal(actual.length, expected.length)
  assert.equal(actual.findIndex((sample, frame) => sample !== expected[frame]), -1, 'first changed frame')
}

test('DRUMWELT counts strikes through identical bars for cycling slices and random variation', () => {
  const s = new StepSequence()
  s.clock(120, 16)
  add(s, 1, 'legowelt')
  for (const patch of [{ 'p0.chop': 2, 'p0.pick': 1 }, { 'p0.chop': 1, 'p0.jitter': 50, 'p0.drift': 600 }]) {
    s.editChain(1, { configure: 'legowelt', patch })
    let reference
    for (const velocity of [126, 127]) {
      const hit = { at: 0, length: 1, note: 36, velocity }
      s.setNotes(1, { length: 32, notes: [hit, { ...hit, at: 16, velocity: 127 }] })
      const [data] = render(s, 1, true)
      const first = data.subarray(0, rate / 5)
      const second = data.subarray(2 * rate, 2 * rate + rate / 5)
      assert.ok(active(second))
      reference ??= second
      sameSamples(second, reference)
      if (velocity === 127) assert.ok(second.some((x, i) => x !== first[i]))
    }
  }
})

test('a delayed closed hat chokes the previous lap on both the first return and the steady loop', t => {
  const { s, song } = desk(t, api)
  s.clock(120, 16)
  add(s, 2, 'legowelt')
  s.setNotes(2, { length: 16, notes: [
    { at: 0, length: 1, note: 40, velocity: 127, late: 1 },
    { at: 15.75, length: 0.25, note: 41, velocity: 127 },
  ] })
  for (const group of [0, 1]) {
    // Mute the closed hat so only the tail of the open hat can be heard.
    s.editChain(2, { configure: 'legowelt', patch: { 'p4.level': 0, 'p4.group': group } })
    const { voices } = api.renderParts(song, true)
    const samples = voices.find(p => p.channel === 2 && p.source === 'Synth').buffer.getChannelData(0)
    const lap = 2 * rate
    assert.equal(samples.length, 3 * lap)
    for (const start of [lap, 2 * lap])
      assert.equal(active(samples.subarray(start + rate / 100, start + rate / 4)), !group)
  }
})

for (const tempo of [120, 170]) {
  test(`a long DRUMWELT release joins the third lap smoothly at ${tempo} BPM`, t => {
    const { s, song } = desk(t, api)
    s.clock(tempo, 16)
    s.setStep(1, 5, { note: 36, velocity: 100 })
    // The last step lands on the next lap. Only the first lap lacks it.
    s.setStep(1, 16, { note: 37, velocity: 30, delayMs: 125 })
    add(s, 1, 'legowelt', { 'p0.play': 2, 'p0.release': 10000 })
    const { voices } = api.renderParts(song, true, 0)
    const part = voices.find(p => p.channel === 1 && p.source === 'Synth')
    const seam = Math.round(rate * 480 / tempo)
    for (const side of [0, 1]) {
      const data = part.buffer.getChannelData(side)
      assert.ok(data.length > seam + 2)
      assert.ok(active(data.subarray(seam - 500, seam - 100)), 'the held pad should still sound')
      let jump = 0
      for (let i = seam - 2; i <= seam + 2; i++) jump = Math.max(jump, Math.abs(data[i] - data[i - 1]))
      assert.ok(jump < 0.01, `discontinuity of ${jump} on side ${side}`)
    }
  })
}

// Pressure and the modulation wheel both pan fully right. Dropping either
// restores the left channel even though the note itself arrives unchanged.
for (const instrument of ['onewave', 'legowelt']) {
  for (const [source, name] of [[8, 'CC1'], [9, 'pressure']]) {
    test(`${instrument} plays ${name} identically on the same strip and through each Post FX route`, () => {
      const drum = instrument === 'legowelt'
      const key = drum ? 'p0.' : ''
      const patch = {
        [key + 'route1Source']: source,
        [key + 'route1Target']: 5,
        [key + 'route1Depth']: 100,
        ...(!drum && { mode: 0 }),
      }
      const play = (send, monitor) => {
        const s = new StepSequence()
        s.clock(120, 4)
        s.setStep(1, 1, { note: drum ? 36 : 48, velocity: 127, gate: 100 })
        add(s, 1, 'ribbonbend', { slideOut: 1, slideDefault: 127 })
        if (send) s.setRouting(1, { to: 2 })
        if (monitor) s.setRouting(2, { feed: tap(1) })
        const n = send || monitor ? 2 : 1
        add(s, n, instrument, patch)
        const { notes, controls } = s.score(n)
        assert.equal(notes.length, 1)
        assert.equal(notes[0].pressure, 127)
        assert.deepEqual(controls, [{ at: 0, cc: 1, value: 127 }])
        const audio = [false, true].map(loop => render(s, n, loop))
        for (const [left, right] of audio) {
          assert.ok(!active(left))
          assert.ok(active(right))
        }
        return { notes, controls, audio: audio.flat(), changes: automation(s, n) }
      }
      const { audio, ...direct } = play(false, false)
      for (const [send, monitor] of [[true, false], [false, true], [true, true]]) {
        const { audio: routed, ...events } = play(send, monitor)
        assert.deepEqual(events, direct)
        for (const [i, side] of routed.entries()) sameSamples(side, audio[i])
      }
    })
  }
}

test('MIDI samples the interior peak and final ramp before releasing to neutral', () => {
  const s = new StepSequence()
  s.clock(120, 16)
  const curves = { bend: [0, 2, 0], pressure: [0, 127, 0], timbre: [64, 127] }
  s.setNotes(1, { length: 16, notes: [{ at: 0, length: 4, note: 60, velocity: 100, curves }] })
  const moves = automation(s, 1)
  const at = (time, kind) => moves.find(([t, op]) => t === time && op === kind)?.slice(2)
  assert.deepEqual(at(0.25, 14), [127, 127])
  assert.deepEqual(at(0.25, 13), [127])
  assert.ok(moves.some(([t, op, cc, value]) => t > 0.49 && t < 0.5 && op === 11 && cc === 74 && value === 127))
  assert.deepEqual(at(0.5, 14), [0, 64])
  assert.deepEqual(at(0.5, 13), [0])
  assert.deepEqual(at(0.5, 11), [74, 64])
})

test('a monitored pitch curve survives a second send, a basic FX rack and each adjacent tap', () => {
  const s = new StepSequence()
  s.clock(120, 4)
  s.setStep(1, 1, { note: 48, velocity: 127, gate: 100 })
  s.setStep(1, 2, { note: 60, velocity: 127, gate: 100 })
  s.setChannel(1, { volume: 27, pan: 15, expression: 42, program: 10 })
  add(s, 1, 'driftwood')
  add(s, 1, 'ribbonbend', { slideOut: 1, slideDefault: 94, pressureRise: 20, timbreRise: 30 })
  const source = s.score(1)
  const { bend, pressure, timbre } = source.notes[0].curves
  assert.equal(bend.at(-1), 12)
  assert.ok(pressure.at(-1) > pressure[0])
  assert.ok(timbre.at(-1) > timbre[0])
  const moves = automation(s, 1)
  assert.ok(moves.some(([, kind]) => kind === 14))
  s.setRouting(1, { to: 2 })
  s.setRouting(2, { to: 3, feed: tap(1) })
  add(s, 2, 'pitch')
  s.editChain(2, { set: { semitones: 1 } })
  add(s, 3, 'onewave')
  for (const [i, stage] of ['pre', 'post', 'channel-pre', 'channel'].entries()) {
    s.setRouting(i + 4, { feed: tap(2, stage) })
  }
  for (const n of [2, 3, 4, 5, 6, 7]) {
    const score = s.score(n)
    const shift = n === 2 || n === 3 || n === 7 ? 1 : 0
    assert.deepEqual(score.notes, source.notes.map(h => ({ ...h, note: h.note + shift })))
    assert.deepEqual(score.controls, source.controls)
    assert.deepEqual(automation(s, n), moves)
    assert.deepEqual(s.channel(n), { volume: 100, pan: 64, expression: 127, program: 0, mute: false, solo: false })
    score.notes[0].curves.bend.fill(-1)
    score.controls[0].value = 0
  }
  assert.deepEqual(s.score(1), source)
  s.setChannel(1, { solo: true })
  assert.deepEqual(automation(s, 3), moves)
  s.setChannel(1, { solo: false, mute: true })
  assert.deepEqual(automation(s, 3), [])
  s.setChannel(1, { mute: false })
  s.setRouting(1, {})
  s.setRouting(2, { to: 3, feed: tap(1, 'channel-pre') })
  assert.deepEqual(automation(s, 3), [])
  assert.equal(s.score(3).notes[0].curves, undefined)
})

test('controller-only senders follow the monitor, mute, solo and active roll without duplicate CCs', () => {
  const s = new StepSequence()
  s.clock(120, 4)
  for (const n of [1, 2]) {
    add(s, n, 'conduit', { wheel: n * 40, addressB: -1, addressC: -1, start: 1, repeat: 2 })
    s.setRouting(n, { to: 3 })
  }
  s.setRouting(3, { feed: tap(1) })
  const moves = () => automation(s, 3)
  const due = (...values) => [0.125, 0.375].flatMap(t => values.map(value => [t, 11, 1, value]))
  assert.deepEqual(s.score(3).notes, [])
  assert.deepEqual(moves(), due(40, 80))
  s.setChannel(1, { solo: true })
  assert.deepEqual(moves(), due(40))
  s.setChannel(1, { solo: false, mute: true })
  assert.deepEqual(moves(), due(80))
  s.setChannel(1, { mute: false })
  s.setNotes(3, { length: 4, notes: [] })
  assert.deepEqual(moves(), due(80))
  s.setNotes(3, undefined)
  assert.deepEqual(moves(), due(40, 80))
})

test('Bay Light preserves a held key across the bar and in a file of the second bar', () => {
  const s = new StepSequence()
  s.clock(120, 16)
  s.setNotes(1, { length: 32, notes: [{ at: 0, length: 30, note: 48, velocity: 100 }] })
  add(s, 1, 'baylight', { amount: 0, base: 0 })
  add(s, 1, 'onewave')
  assert.equal(s.score(1).notes[0].length, 30)
  const late = () => render(s, 1, false)[0].subarray(rate * 2.5, rate * 3)
  const samples = late()
  assert.ok(active(samples))
  s.editChain(1, { bypass: 'baylight', off: true })
  sameSamples(late(), samples)
  s.editChain(1, { bypass: 'baylight', off: false })
  s.editChain(1, { configure: 'baylight', patch: { amount: 25 } })
  assert.equal(s.score(1).notes[0].length, 30)
  s.loopBars(2, 2)
  const held = s.score(1).held
  assert.equal(held.length, 1)
  assert.equal(held[0].at, -16)
  assert.equal(held[0].length, 30)
})

test('Bay Light Steps keeps later attacks and slide events in their original bar', () => {
  for (const target of [0, 1, 2]) {
    const s = new StepSequence()
    s.clock(120, 16)
    s.setNotes(1, { length: 32, notes: [{ at: 0, length: 30, note: 48, velocity: 100 }] })
    add(s, 1, 'baylight', { delivery: 1, target, amount: 35, base: 35 })
    const events = score => target === 1 ? score.controls : score.notes
    const later = events(s.score(1)).filter(e => e.at >= 16).map(e => ({ ...e, at: e.at - 16 }))
    assert.ok(later.length > 1)
    s.loopBars(2, 2)
    assert.deepEqual(events(s.score(1)), later)
  }
})
