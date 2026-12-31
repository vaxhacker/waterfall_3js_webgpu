// Devices that play on for several bars, and sound that carries over the loop.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  StepSequence,
  MusicProject,
  MusicTransport,
  MusicDocuments,
  renderDevices,
  blendSeam,
  renderOn,
  deviceBank,
  fresh,
} from './midi/workstation.mjs'

const rate = 48000
// The renderer only needs the shape of an AudioBuffer.
globalThis.AudioBuffer ??= class {
  constructor({ length, numberOfChannels, sampleRate }) {
    this.length = length
    this.numberOfChannels = numberOfChannels
    this.sampleRate = sampleRate
    this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  }
  getChannelData(side) {
    return this.data[side]
  }
}

const run = { key: 'repeats', label: 'Repeats', min: 0, max: 5, step: 1, value: 0, added: true }
const bars = p => (p.repeats ? 2 ** (p.repeats - 1) : 1)
const base = {
  title: 'Test',
  help: '',
  accent: '',
  surface: '',
  presets: [],
  dials: [run],
  face: () => null,
}
// 101 Hz does not fit a two second bar in whole turns, so a restart is audible.
const drone = {
  ...base,
  id: 'test-drone',
  kind: 'instrument',
  continuous: () => true,
  cycle: bars,
  carries: p => (p.repeats ? 0.1 : 0),
  render(_, { left, right }) {
    for (let i = 0; i < left.length; i++)
      left[i] = right[i] = 0.25 * Math.sin((2 * Math.PI * 101.3 * i) / rate)
  },
}
// One echo, exactly one bar late. Its input is the only sound.
const echo = {
  ...base,
  id: 'test-echo',
  kind: 'effect',
  carries: p => (p.repeats ? 0.01 : 0),
  render(_, { left, right }) {
    const late = rate / 2
    for (const side of [left, right])
      for (let i = side.length - 1; i >= late; i--) side[i] += 0.5 * side[i - late]
  },
}
// A tone that turns up five seconds after the start of a run, two and a half bars late.
const late = {
  ...drone,
  id: 'test-late',
  settles: () => 5,
  render(patch, frame) {
    drone.render(patch, frame)
    for (const side of [frame.left, frame.right]) side.fill(0, 0, 5 * rate)
  },
}
// Repeats each note four steps later, also over the loop point, and lets it ring as long as it may.
const canon = {
  ...base,
  id: 'test-canon',
  kind: 'transform',
  cycle: bars,
  wraps: p => p.repeats > 0,
  whole: p => p.repeats === 5,
  process(p, score) {
    canon.seen.push({ first: score.first, until: score.until, held: score.held?.map(h => [h.at, h.note]), bars: score.bars })
    const notes = [...score.notes]
    for (const hit of score.notes) {
      const due = hit.at + 4
      if (due < score.length) notes.push({ ...hit, at: due })
      else if (p.repeats && !score.first) notes.push({ ...hit, at: due - score.length })
    }
    return { notes }
  },
  seen: [],
}
for (const d of [drone, echo, late, canon]) deviceBank.set(d.id, d)
const songWith = (order, patches) => {
  const song = new MusicProject()
  song.sequence.setChain(1, { ...song.sequence.chain(1), order, patches })
  return song
}

test('a device can make the cycle longer, and never longer than 16 bars', () => {
  const s = new StepSequence()
  assert.equal(s.bars, 1)
  s.setChain(1, {
    ...s.chain(1),
    order: ['test-drone'],
    patches: { 'test-drone': { repeats: 3 } },
  })
  assert.equal(s.bars, 4)
  assert.equal(s.seconds, 8)
  // A step that plays every third bar still comes round with the device.
  s.setStep(2, 1, { velocity: 100, bar: 3 })
  assert.equal(s.bars, 12)
  // Three bars and sixteen do not meet within 16. The device gives way.
  s.editChain(1, { configure: 'test-drone', patch: { repeats: 5 } })
  assert.equal(s.bars, 15)
  s.editChain(1, { bypass: 'test-drone', off: true })
  assert.equal(s.bars, 3)
  s.editChain(1, { bypass: 'test-drone', off: false })
  s.editChain(1, { remove: 'test-drone' })
  assert.equal(s.bars, 3)
})

test('a removed track takes its longer cycle along and brings it back', () => {
  const s = new StepSequence()
  s.setChain(3, {
    ...s.chain(3),
    order: ['test-drone'],
    patches: { 'test-drone': { repeats: 4 } },
  })
  assert.equal(s.bars, 8)
  const undo = s.clearChannel(3)
  assert.equal(s.bars, 1)
  undo()
  assert.equal(s.bars, 8)
})

const render = (song, parts = [], loop = true) => renderDevices(song, song, parts, loop)
/** The volume a new track starts with. */
const volume = (({ expression, volume }) => (expression * volume) / 127 ** 2)(new StepSequence().channel(1))
/** The largest step between two samples. */
const jump = (data, from = 1, to = data.length) => {
  let most = 0
  for (let i = from; i < to; i++) most = Math.max(most, Math.abs(data[i] - data[i - 1]))
  return most
}

test('a drone runs on over the loop point, and an older song keeps its restart', () => {
  const [old] = render(songWith(['test-drone'], { 'test-drone': { repeats: 0 } }))
  assert.equal(old.opening, undefined)
  assert.equal(old.buffer.length, 2 * rate)
  const [part] = render(songWith(['test-drone'], { 'test-drone': { repeats: 1 } }))
  assert.equal(part.opening, 2)
  assert.equal(part.buffer.length, 4 * rate)
  const data = part.buffer.getChannelData(0)
  const smooth = jump(data.slice(0, rate))
  // From the first pass into the second, and from the end back to its start.
  assert.ok(jump(data, 2 * rate - 50, 2 * rate + 50) <= smooth * 1.01)
  const around = Float32Array.from([...data.slice(-50), ...data.slice(2 * rate, 2 * rate + 50)])
  assert.ok(jump(around) <= smooth * 1.3, `${jump(around)} against ${smooth}`)
  // The second pass goes on where the first stopped. It does not start over.
  assert.ok(Math.abs(data[2 * rate + 1000] - data[1000]) > 0.01)
})

test('an echo from the end of a pass is heard in the next one', () => {
  const buffer = new AudioBuffer({
    length: 2 * rate,
    numberOfChannels: 2,
    sampleRate: rate,
  })
  // A short sound 0.1 seconds before the end, whose echo falls after it.
  for (const side of [0, 1]) buffer.getChannelData(side).fill(0.5, 1.9 * rate, 1.95 * rate)
  const input = () => [{ channel: 1, source: 'Wf33', buffer }]
  const level = (part, seconds) => Math.abs(part.buffer.getChannelData(0)[Math.round(seconds * rate)])
  const [old] = render(songWith(['test-echo'], { 'test-echo': { repeats: 0 } }), input())
  assert.equal(level(old, 0.42), 0)
  const [part] = render(songWith(['test-echo'], { 'test-echo': { repeats: 1 } }), input())
  assert.equal(part.opening, 2)
  assert.equal(level(part, 0.42), 0, 'nothing has played yet in the first pass')
  assert.ok(Math.abs(level(part, 2.42) - 0.25) < 1e-6)
})

test('an effect runs on at every tempo, also where a bar is no whole number of frames', () => {
  for (const tempo of [30, 110, 121, 299]) {
    const song = songWith(['test-echo'], { 'test-echo': { repeats: 1 } })
    song.sequence.clock(tempo)
    const { seconds } = song.sequence
    const length = Math.ceil(seconds * rate)
    const buffer = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: rate })
    for (const side of [0, 1]) buffer.getChannelData(side).fill(0.25)
    const [part] = render(song, [{ channel: 1, source: 'Wf33', buffer }])
    assert.equal(part.opening, Math.round(seconds * rate) / rate, tempo + ' BPM')
    assert.equal(part.buffer.length, Math.round(seconds * rate) + length)
    // Input and echo together, with no gap where the passes meet.
    const at = Math.round(seconds * rate)
    const data = part.buffer.getChannelData(0)
    for (let i = at - 20; i < at + 20; i++)
      assert.ok(Math.abs(data[i] - 0.375) < 1e-6, tempo + ' BPM, frame ' + i)
  }
})

test('the order of the devices does not change the length of the song', () => {
  const lengths = [
    [2, 5],
    [5, 2],
  ].map(([one, two]) => {
    const s = new StepSequence()
    s.setStep(9, 1, { velocity: 100, bar: 3 })
    s.setChain(1, { ...s.chain(1), order: ['test-drone'], patches: { 'test-drone': { repeats: one } } })
    s.setChain(2, { ...s.chain(2), order: ['test-drone'], patches: { 'test-drone': { repeats: two } } })
    return s.bars
  })
  assert.deepEqual(lengths, [12, 12])
})

test('a longer device leaves the other tracks as they were', () => {
  const song = new MusicProject()
  const s = song.sequence
  s.setStep(1, 1, { velocity: 100 })
  s.setStep(1, 7, { velocity: 80, note: 67 })
  s.setChain(1, { ...s.chain(1), order: ['glassfin'], patches: { glassfin: {} } })
  const own = () => render(song).find(part => part.channel === 1)
  const before = own()
  const notes = () => s.messages().filter(e => e.bytes[0] === 0x90).length
  assert.equal(notes(), 2)
  s.setChain(2, { ...s.chain(2), order: ['test-drone'], patches: { 'test-drone': { repeats: 3 } } })
  assert.equal(s.bars, 4)
  assert.equal(notes(), 8)
  const after = own()
  assert.equal(after.opening, 8)
  assert.equal(after.buffer.length, 16 * rate)
  for (const side of [0, 1]) {
    const was = before.buffer.getChannelData(side)
    const is = after.buffer.getChannelData(side)
    // The first pass, and then the repeating one in all bars that follow.
    for (let i = 0; i < 16 * rate; i += 7) {
      const from = i < 2 * rate ? i : 2 * rate + (i % (2 * rate))
      if (is[i] !== was[from]) assert.fail('frame ' + i + ' differs')
    }
  }
})

test('a device that settles later than its pass is heard in the pass that repeats', () => {
  const [part] = render(songWith(['test-late'], { 'test-late': { repeats: 1 } }))
  assert.equal(part.opening, 2)
  assert.equal(part.buffer.length, 4 * rate)
  const data = part.buffer.getChannelData(0)
  assert.ok(data.slice(0, 1.8 * rate).every(v => v === 0), 'the first pass is still silent')
  const level = data.slice(2 * rate).reduce((top, v) => Math.max(top, Math.abs(v)), 0)
  assert.ok(Math.abs(level / volume - 0.25) < 0.005, 'level ' + level)
  // It comes in with a fade, and goes on smoothly into and around the loop.
  const smooth = jump(data.slice(2 * rate, 3 * rate))
  assert.ok(jump(data, 1.7 * rate, 2 * rate + 50) <= smooth * 1.3)
  const around = Float32Array.from([...data.slice(-50), ...data.slice(2 * rate, 2 * rate + 50)])
  assert.ok(jump(around) <= smooth * 1.3)
})

test('the join of two passes is never louder than the passes', () => {
  // Two seconds at a limited level. The passes are opposite at first and agree in
  // the middle of the join. On average they differ, so the join adds gain there.
  const square = turned => {
    const side = Float32Array.from({ length: 2 * rate }, (_, i) =>
      0.9 * Math.sign(Math.sin((2 * Math.PI * 50 * i + 0.1) / rate)) * (turned(i / rate) ? -1 : 1))
    return { left: side, right: side.slice() }
  }
  const next = square(t => t < 1.93)
  blendSeam(square(() => false), next, 0.1 * rate)
  for (const side of [next.left, next.right]) {
    const peak = side.reduce((top, v) => Math.max(top, Math.abs(v)), 0)
    assert.ok(Math.abs(peak - 0.9) < 1e-5, 'peak ' + peak)
  }
})

test('an export runs on inside the song, like playback, and fades at its end', () => {
  const song = songWith(['test-drone'], { 'test-drone': { repeats: 1 } })
  const s = song.sequence
  s.setChain(2, { ...s.chain(2), order: ['test-drone'], patches: { 'test-drone': { repeats: 2 } } })
  const of = loop => render(song, [], loop).find(part => part.channel === 1)
  const played = of(true).buffer.getChannelData(0)
  const { buffer, opening } = of(false)
  const data = buffer.getChannelData(0)
  assert.equal(opening, undefined)
  assert.equal(data.length, 4 * rate)
  const last = 4 * rate - 0.01 * rate
  assert.deepEqual(data.slice(0, last), played.slice(0, last))
  assert.ok(Math.abs(data.at(-1)) < 1e-6)
  // On its own it is as long as the song. It then starts and stops as before.
  const [alone] = render(songWith(['test-drone'], { 'test-drone': { repeats: 1 } }), [], false)
  assert.equal(alone.buffer.length, 2 * rate)
})

test('a song from before a new dial opens, and is saved as it was', () => {
  const song = new MusicProject()
  const s = song.sequence
  s.setChain(1, {
    ...s.chain(1),
    order: ['test-drone'],
    patches: { 'test-drone': {}, 'test-echo': { repeats: 0 } },
  })
  const documents = new MusicDocuments(song, new MusicTransport(song))
  const saved = JSON.parse(documents.save())
  assert.deepEqual(saved.chains[0].patches, { 'test-drone': {}, 'test-echo': {} })
  assert.doesNotThrow(() => documents.inspect(JSON.stringify(saved)))
  // A file may also spell out the older value.
  const spelled = structuredClone(saved)
  spelled.chains[0].patches['test-drone'].repeats = 0
  assert.doesNotThrow(() => documents.inspect(JSON.stringify(spelled)))
  spelled.chains[0].patches['test-drone'].other = 0
  assert.throws(() => documents.inspect(JSON.stringify(spelled)))
  s.editChain(1, { configure: 'test-drone', patch: { repeats: 2 } })
  const changed = JSON.parse(documents.save())
  assert.deepEqual(changed.chains[0].patches['test-drone'], { repeats: 2 })
  assert.doesNotThrow(() => documents.inspect(JSON.stringify(changed)))
})

test('a song leaves out the newer controls of a Constellation device while they keep the older sound', () => {
  const start = () => {
    const project = new MusicProject()
    return { project, documents: new MusicDocuments(project, new MusicTransport(project)) }
  }
  const { project, documents } = start()
  const slot = fresh('windover')
  const sound = quantize => project.setConstellation({ windover: { ...slot, patch: { ...slot.patch, quantize } } })
  sound(0)
  const saved = documents.save()
  assert.equal('quantize' in JSON.parse(saved).constellation.windover.patch, false)

  // It opens with the older sound filled in, and saves the same file again.
  const next = start()
  next.documents.load(saved)
  assert.equal(next.project.constellation.windover.patch.quantize, 0)
  assert.equal(next.documents.save(), saved)

  // The song that is already open is recognised and left alone.
  let changes = 0
  next.documents.addEventListener('change', () => changes++)
  next.documents.load(saved)
  assert.equal(changes, 0)

  sound(1)
  assert.equal(JSON.parse(documents.save()).constellation.windover.patch.quantize, 1)
})

test('what a device moves over the loop point is missing from the first pass only', () => {
  const s = new StepSequence()
  const starts = () => s.laps(() => s.messages().filter(e => e.bytes[0] === 0x90).map(e => Math.round(e.seconds * 8)))
  s.setStep(1, 15, { velocity: 100 })
  s.setChain(1, { ...s.chain(1), order: ['test-canon'], patches: { 'test-canon': { repeats: 0 } } })
  assert.deepEqual(starts(), [[14]], 'an older setting has one pass, as before')
  s.editChain(1, { configure: 'test-canon', patch: { repeats: 1 } })
  assert.deepEqual(starts(), [[14], [2, 14]])
  // Playback that joins later has the echo right away.
  assert.deepEqual(s.laps(() => s.score(1).notes.length, 3), [2])
  s.editChain(1, { bypass: 'test-canon', off: true })
  assert.deepEqual(starts(), [[14]])
})

test('a device that reads bar by bar knows what still sounds and for how long', () => {
  const s = new StepSequence()
  // Another track makes the song two bars long. One note is held from step 13 into the second bar.
  s.setStep(9, 1, { velocity: 100, bar: 2 })
  s.setRouting(1, { take: { length: 32, active: true, notes: [{ at: 12, length: 10, note: 64, velocity: 90 }] } })
  s.setChain(1, { ...s.chain(1), order: ['test-canon'], patches: { 'test-canon': { repeats: 0 } } })
  canon.seen.length = 0
  const { notes } = s.score(1)
  assert.deepEqual(canon.seen, [
    { first: undefined, until: 32, held: undefined, bars: 1 },
    { first: undefined, until: 16, held: [[-4, 64]], bars: 1 },
  ])
  assert.deepEqual(notes.map(h => [h.at, h.length]), [[12, 10]])
})

test('a device can read the whole song without making it longer', () => {
  const s = new StepSequence()
  s.setChain(1, { ...s.chain(1), order: ['test-canon'], patches: { 'test-canon': { repeats: 5 } } })
  // The test's own cycle asks for 16 bars. Replace it by one bar, as in Windsock.
  const { cycle } = canon
  canon.cycle = () => 1
  try {
    s.setStep(9, 1, { velocity: 100, bar: 3 })
    const { bars } = s
    assert.ok(bars > 1 && bars < 16)
    canon.seen.length = 0
    s.score(1)
    assert.deepEqual(canon.seen.map(({ bars, until }) => [bars, until]), [[bars, undefined]])
  } finally {
    canon.cycle = cycle
  }
})

test('a short pass gets as many unheard passes as a late sound needs', () => {
  // A click that arrives two seconds after its note, in passes of a tenth of a second.
  const rate = 1000
  const seen = []
  const late = {
    settles: () => 2,
    render(_, f) {
      seen.push([f.pass, f.left.length])
      for (const hit of f.notes) {
        const i = Math.round((hit.at * 15 * f.rate) / f.tempo) + 2 * f.rate
        if (i < f.left.length) f.left[i] = f.right[i] = 0.5
      }
    },
  }
  const silent = () => ({ left: new Float32Array(100), right: new Float32Array(100) })
  const frame = {
    ...silent(), rate, root: 440, tempo: 150, length: 1, bars: 1, channel: 1,
    controls: [], sources: [], notes: [{ at: 0, length: 1, note: 60, velocity: 100 }],
  }
  const first = silent()
  renderOn(late, {}, frame, first, 0)
  assert.deepEqual(seen, [[100, 2100]])
  assert.equal(frame.left[0], 0.5)
  assert.ok(first.left.every(x => x === 0))
})
