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
  renderParts,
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

const run = { key: 'repeats', label: 'Repeats', min: 0, max: 5, step: 1, value: 0 }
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
    canon.seen.push({
      first: score.first,
      until: score.until,
      held: score.held?.map(h => [h.at, h.note]),
      bars: score.bars,
    })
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
// One click of 0.5 for each note.
const ping = {
  ...base,
  id: 'test-ping',
  kind: 'instrument',
  render(_, f) {
    for (const hit of f.notes) {
      const i = Math.round((hit.at * 15 * f.rate) / f.tempo)
      f.left[i] = f.right[i] = 0.5
    }
  },
}
for (const d of [drone, echo, late, canon, ping]) deviceBank.set(d.id, d)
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

test('a removed track takes its longer cycle along', () => {
  const s = new StepSequence()
  s.setChain(3, {
    ...s.chain(3),
    order: ['test-drone'],
    patches: { 'test-drone': { repeats: 4 } },
  })
  assert.equal(s.bars, 8)
  s.clearChannel(3)
  assert.equal(s.bars, 1)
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

test('a drone runs on over the loop point, or restarts there when it is set to', () => {
  const [restarting] = render(songWith(['test-drone'], { 'test-drone': { repeats: 0 } }))
  assert.equal(restarting.opening, undefined)
  assert.equal(restarting.buffer.length, 2 * rate)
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
  const [restarting] = render(songWith(['test-echo'], { 'test-echo': { repeats: 0 } }), input())
  assert.equal(level(restarting, 0.42), 0)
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

/** What the desk plays of a part in its first seconds: the passes that are heard once, and then
 * the one that repeats. For cycles of a whole number of frames. */
function played({ buffer, prefix = 0, opening = 0 }, cycle, seconds) {
  const data = buffer.getChannelData(0)
  const loop = Math.round((prefix * cycle + opening) * rate)
  const at = i => (i < loop ? i : loop + ((i - loop) % Math.round(cycle * rate)))
  return Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => data[at(i)])
}
const top = data => data.reduce((most, v) => Math.max(most, Math.abs(v)), 0)

test('a sound that is due after a few passes is heard then, and not a pass early', () => {
  const [part] = render(songWith(['test-late'], { 'test-late': { repeats: 1 } }))
  // Five seconds in bars of two. The third one is heard as it is, and the fourth repeats.
  assert.deepEqual([part.prefix, part.opening, part.buffer.length], [2, 2, 8 * rate])
  const data = played(part, 2, 14)
  assert.equal(top(data.slice(0, 5 * rate)), 0, 'nothing sounds before it is due')
  assert.ok(Math.abs(top(data.slice(5 * rate, 5.1 * rate)) / volume - 0.25) < 0.005)
  assert.ok(Math.abs(top(data.slice(6 * rate)) / volume - 0.25) < 0.005)
  // It goes on smoothly into the pass that repeats and around the loop.
  const smooth = jump(data.slice(5.1 * rate, 5.9 * rate))
  assert.ok(jump(data.slice(5.1 * rate)) <= smooth * 1.3)
})

test('a shorter track keeps its place in the opening of a longer song', () => {
  const song = songWith(['test-late'], { 'test-late': { repeats: 1 } })
  const s = song.sequence
  s.setChain(2, { ...s.chain(2), order: ['test-drone'], patches: { 'test-drone': { repeats: 2 } } })
  assert.equal(s.seconds, 4)
  const of = loop => render(song, [], loop).find(part => part.channel === 1)
  const part = of(true)
  assert.deepEqual([part.prefix, part.opening, part.buffer.length], [1, 4, 12 * rate])
  const data = played(part, 4, 16)
  assert.equal(top(data.slice(0, 5 * rate)), 0)
  for (let at = 5; at < 16; at++) assert.ok(top(data.slice(at * rate, (at + 1) * rate)) > 0.2 * volume, at + ' s')
  // A file of one round ends before the sound is due.
  assert.equal(of(false).buffer.length, 4 * rate)
  assert.equal(top(of(false).buffer.getChannelData(0)), 0)
})

test('two delays in a row add up', () => {
  const wait = (id, seconds) =>
    deviceBank.set(id, {
      ...base,
      id,
      kind: 'effect',
      carries: () => 0.01,
      settles: () => seconds,
      render(_, { left, right }) {
        for (const side of [left, right]) {
          side.copyWithin(seconds * rate, 0)
          side.fill(0, 0, seconds * rate)
        }
      },
    })
  wait('test-wait', 3)
  wait('test-wait-more', 2.5)
  const buffer = new AudioBuffer({ length: 2 * rate, numberOfChannels: 2, sampleRate: rate })
  for (const side of [0, 1]) buffer.getChannelData(side).fill(0.5)
  const song = songWith(['test-wait', 'test-wait-more'], {})
  const [part] = render(song, [{ channel: 1, source: 'Wf33', buffer }])
  const data = played(part, 2, 12)
  assert.equal(top(data.slice(0, 5.5 * rate)), 0)
  assert.ok(
    data.slice(5.5 * rate).every(x => Math.abs(x - 0.5) < 1e-6),
    'from there on it is steady',
  )
})

test('an effect that starts every pass from rest keeps the end of a late sound', () => {
  const through = { ...base, id: 'test-through', kind: 'effect', render() {} }
  deviceBank.set(through.id, through)
  const patches = { 'test-late': { repeats: 1 }, 'test-through': {} }
  const [alone] = render(songWith(['test-late'], patches))
  const [part] = render(songWith(['test-late', 'test-through'], patches))
  // The tone comes after five seconds. The end of the first pass is still silent, and the
  // end of the one that repeats must not go back to that.
  const [plain, data] = [alone, part].map(x => played(x, 2, 14))
  // A sample of this tone is at most 0.0034 from the next one, and the level of a pass ends on one.
  const apart = data.reduce((most, x, i) => Math.max(most, Math.abs(x - plain[i])), 0)
  assert.ok(apart < 0.004, 'differs by ' + apart)
})

/** Play a tone of 110 Hz on the WF-33 through some effects, in passes of so many sixteenths.
 * With `first` in a file of one bar, counted from 0, out of four. */
function toneInto(order, patches, tempo, steps, { level = 0.6, first } = {}) {
  const song = songWith(order, patches)
  song.sequence.clock(tempo, steps)
  if (first !== undefined) {
    song.sequence.setNotes(3, { length: 4 * steps, notes: [{ at: 0, length: 1, note: 60, velocity: 90 }] })
    assert.equal(song.sequence.bars, 4)
    assert.equal(song.sequence.loopBars(first * steps * 15 / tempo, steps * 15 / tempo), 0)
  }
  const { seconds } = song.sequence
  const buffer = new AudioBuffer({ length: seconds * rate, numberOfChannels: 2, sampleRate: rate })
  for (const side of [0, 1])
    buffer.getChannelData(side).forEach((_, i, data) => {
      data[i] = level * Math.sin((2 * Math.PI * 110 * i) / rate)
    })
  const [part] = render(song, [{ channel: 1, source: 'Wf33', buffer }])
  return { part, seconds }
}
/** One grain cloud that stands at its longest delay, without any other motion. */
const longTap = { repeats: 1, read: 1, hold: 1, count: 1, positionA: 100, smearA: 0, shiftA: 0, waver: 0, width: 0, echo: 0, filter: 0 }
const slots = (key, value) => Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map(n => [key + n, value]))
const longTape = {
  ...{ repeats: 1, read: 1, mode: 2, scene: 1, count: 1, reach: 100, history: 60, mix: 100 },
  ...{ steady: 0, scatter: 0, pan: 0, echo: 0, filter: 0, ...slots('snap', 0), ...slots('shift', 0) },
  ...{ ...slots('position', 100), ...slots('spread', 0), ...slots('window', 40), ...slots('jitter', 0) },
}
/** The first sound comes when it is due, and no repeat of the last pass dips at its end. */
function returnsAt(due, { part, seconds }, label) {
  const start = ((part.prefix ?? 0) + 1) * seconds
  const data = played(part, seconds, start + 3 * seconds)
  const first = data.findIndex(x => Math.abs(x) > 0.05) / rate
  assert.ok(first >= due && first < due + 0.02, label + ': ' + first + ' s')
  // Ten milliseconds hold a whole turn of the tone.
  const at = from => top(data.slice(Math.round(from * rate), Math.round((from + 0.01) * rate)))
  const level = at(start + 0.5 * seconds)
  for (const round of [0, 1, 2, 3]) {
    const end = at(start + round * seconds - 0.01)
    // Before the first repeat a returning echo can still lack its own echoes.
    if (round) assert.ok(Math.abs(end / level - 1) < 0.05, `${label}: ${end} at the end of round ${round}, ${level} before`)
    else assert.ok(end > 0.5 * level, label + ' has returned before the repeat')
  }
  return level
}

test('Frost Mill returns a sound after the time that its delay names, however short the bar is', () => {
  // A bar of one sixteenth at 30 BPM lasts half a second, and so does a step of the delay.
  for (const memory of [2, 12, 32])
    for (const recycleA of [0, 50]) {
      const tone = toneInto(['frostmill'], { frostmill: { ...longTap, memory, recycleA } }, 30, 1)
      assert.equal(tone.seconds, 0.5)
      const level = returnsAt(memory / 2, tone, memory + ' steps, recycle ' + recycleA)
      // The level of the same renderer when it runs past the delay without a loop. Recycle adds
      // to it from the second return on, which nobody waits for after more than 8 seconds.
      if (memory > 2 || !recycleA) assert.ok(Math.abs(level - 0.4403) < 0.001)
      else assert.ok(level > 0.55)
    }
  // Delays of one, two and four bars of two seconds.
  for (const memory of [16, 32, 64])
    for (const recycleA of [0, 60, 90])
      returnsAt(memory / 8, toneInto(['frostmill'], { frostmill: { ...longTap, memory, recycleA } }, 120, 16),
        memory / 16 + ' bars, recycle ' + recycleA)
})

test('Still Room returns a sound after four seconds, and no repeat dips', () => {
  for (const back of [0, 60])
    for (const [tempo, steps] of [[30, 1], [120, 8], [120, 16]])
      returnsAt(4, toneInto(['stillroom'], { stillroom: { ...longTape, ...slots('feedback', back) } }, tempo, steps),
        `${steps} steps at ${tempo} BPM, return ${back}`)
})

test('a file of one bar holds the return of a sound from four bars before to its end', () => {
  // A bar lasts one second. The tone repeats in all bars of the song.
  for (const first of [0, 1, 3])
    for (const recycleA of [0, 60]) {
      const { part } = toneInto(['frostmill'], { frostmill: { ...longTap, memory: 64, recycleA } }, 240, 16, { first })
      const bar = part.buffer.getChannelData(0).slice(-rate)
      const at = from => top(bar.slice(from * rate, (from + 0.01) * rate))
      for (const from of [0, 0.95, 0.99]) assert.ok(Math.abs(at(from) / at(0.5) - 1) < 0.05, `bar ${first + 1}, recycle ${recycleA}, ${from} s`)
    }
})

// In the three tests below a file has so many bars, from a bar counted from 0, out of a song of so
// many bars. Two bars fit into a song of four and not into one of three. Some of these files go
// on past the end of the song, and some are longer than the song.
/** The peak of each bar of a file when one bar of the file begins with a tone and the rest is
 * silent. A bar has four sixteenths and lasts half a second. */
function peaksOf(id, patch, [bars, first, cycle], sounding = 0) {
  const song = songWith([id], { [id]: patch })
  const s = song.sequence
  s.clock(120, 4)
  s.setNotes(3, { length: 4 * cycle, notes: [{ at: 0, length: 1, note: 60, velocity: 90 }] })
  assert.equal(s.bars, cycle)
  assert.equal(s.loopBars(first / 2, bars / 2), 0)
  const bar = rate / 2
  const buffer = new AudioBuffer({ length: bars * bar, numberOfChannels: 2, sampleRate: rate })
  for (const side of [0, 1])
    for (let i = 0; i < bar / 2; i++)
      buffer.getChannelData(side)[sounding * bar + i] = 0.6 * Math.sin((2 * Math.PI * 110 * i) / rate)
  const [part] = render(song, [{ channel: 1, source: 'Wf33', buffer }])
  const pass = part.buffer.getChannelData(0).slice(-buffer.length)
  return Array.from({ length: bars }, (_, n) => top(pass.slice(n * bar, (n + 1) * bar)))
}

test('a long delay returns the bars that a file repeats, whatever the length of the song', () => {
  for (const file of [[2, 0, 4], [2, 0, 3], [2, 2, 3], [3, 0, 3], [3, 0, 4]])
    // Delays of two and three bars.
    for (const late of [2, 3])
      for (const [bar, peak] of peaksOf('frostmill', { ...longTap, recycleA: 0, memory: 4 * late }, file).entries()) {
        const [bars, first, cycle] = file
        const due = bar === late % bars ? 0.4403 : 0
        assert.ok(Math.abs(peak - due) < 0.001, `${bars} bars from bar ${first + 1} of ${cycle}, ${late} late: ${peak} in bar ${bar + 1}, not ${due}`)
      }
})

test('a file has the piece of the song that a device froze in Play', () => {
  // Both keep the first bar of the song, the only one with a tone, for good.
  for (const file of [[2, 0, 4], [2, 0, 3], [2, 2, 3], [3, 0, 4], [3, 3, 4]]) {
    const [bars, first, cycle] = file
    for (const [id, patch] of [
      ['frostmill', { ...longTap, recycleA: 0, memory: 4, freeze: 1, capture: Math.round(100 / cycle) }],
      // A Reach of 13 % is half a second.
      ['stillroom', { ...longTape, reach: 13, freeze: 1, latch: 4 }],
    ])
      for (const [bar, peak] of peaksOf(id, patch, file, (cycle - first) % cycle).entries())
        assert.ok(peak > 0.3, `${id}: ${bars} bars from bar ${first + 1} of ${cycle}, ${peak} in bar ${bar + 1}`)
  }
})

test('a device with a delay has the sound, the notes and the controls of a file at one time', () => {
  // Bars of one second at 60 BPM. Every bar of the file has a mark of its own in each of the three.
  const step = rate / 4
  const marks = { sound: 1, note: 2, control: 3 }
  for (const [bars, first, cycle] of [
    [2, 0, 4], [2, 0, 3], [2, 1, 3], [2, 2, 3], [3, 0, 3], [3, 0, 4], [3, 3, 4], [1, 2, 3], [4, 1, 6], [4, 0, 3], [3, 1, 2],
  ])
    for (const late of [1, 2, 3]) {
      const returns = {
        ...echo,
        settles: () => late,
        render(_, { left, right, notes, controls }) {
          const wait = 4 * late
          for (const side of [left, right]) {
            side.copyWithin(wait * step, 0)
            side.fill(0, 0, wait * step)
            const mark = (at, value) => { if ((at + wait) * step < side.length) side[Math.round((at + wait) * step)] += value }
            for (const { at, note } of notes) mark(at, note / 100)
            for (const { at, value } of controls) mark(at, value / 100)
          }
        },
      }
      const each = Array.from({ length: bars }, (_, bar) => bar)
      const blank = () => ({ left: new Float32Array(bars * rate), right: new Float32Array(bars * rate) })
      const frame = {
        ...{ ...blank(), rate, tempo: 60, bars, length: 4 * bars, part: { first, cycle }, loop: true },
        notes: each.map(bar => ({ at: 4 * bar + marks.note, length: 1, note: 20 + bar, velocity: 90 })),
        controls: each.map(bar => ({ at: 4 * bar + marks.control, cc: 20, value: 30 + bar })),
      }
      for (const side of [frame.left, frame.right]) for (const bar of each) side[(4 * bar + marks.sound) * step] = (10 + bar) / 100
      renderOn(returns, { repeats: 1 }, frame, { left: frame.left.slice(), right: frame.right.slice() }, 0.01)
      const heard = Object.values(marks).map(at => each.map(bar => Math.round(100 * frame.left[(4 * bar + at) * step])))
      const due = each.map(bar => (((bar - late) % bars) + bars) % bars)
      assert.deepEqual(heard, [10, 20, 30].map(from => due.map(bar => from + bar)), `${bars} bars from bar ${first + 1} of ${cycle}, ${late} late`)
    }
})

test('Drift Bank and Cirrus Bay hold an echo of one bar to the end of every repeat', () => {
  const echo = { ...{ low: 16, high: 16, mix: 100 }, ...{ lowTime: 16, highTime: 16, echo: 100 }, lowReturn: 0, highReturn: 0 }
  const level = data => Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length)
  for (const id of ['driftbank', 'cirrusbay']) {
    const keys = new Set(deviceBank.get(id).dials.map(d => d.key))
    const patch = { repeats: 1, ...(id === 'cirrusbay' && { gate: 2 }), ...Object.fromEntries(Object.entries(echo).filter(([key]) => keys.has(key))) }
    const [part] = render(songWith([id], { [id]: patch }))
    const pass = part.buffer.getChannelData(0).slice(-2 * rate)
    // The grains come and go, but some always sound.
    assert.ok(level(pass.slice(-0.02 * rate)) > 0.3 * level(pass), id)
  }
})

test('a delay waits for all the returns of the one before it', () => {
  const patches = {
    frostmill: { ...longTap, memory: 8, recycleA: 90 },
    stillroom: { ...longTape, ...slots('feedback', 0) },
  }
  const into = (order, level) => toneInto(order, patches, 120, 16, { level })
  // The tape bends loud sounds, so give it a tone as loud as the one that Frost Mill settles on.
  const settled = returnsAt(1, into(['frostmill']), 'Frost Mill')
  const due = returnsAt(4, into(['stillroom'], settled), 'Still Room')
  const both = returnsAt(5, into(['frostmill', 'stillroom']), 'both')
  assert.ok(Math.abs(both / due - 1) < 0.02, `${both}, and ${due} for a tone of that level`)
})

test('the echoes of Cellarium are heard in a bar that is shorter than they are', () => {
  const lanes = (key, value) => Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7].map(i => [key + i, value]))
  for (const drums of [0, 1]) {
    // Every echo comes eight sixteenths late, which is two of these bars. Without the dry drums.
    const patch = { repeats: 1, drums, mix: 100, feedback: 0, echoDepth: 0, toneDepth: 0, ...lanes('delay', 32), ...lanes('tail', 100), ...lanes('return', 100) }
    const song = songWith(['cellarium'], { cellarium: patch })
    song.sequence.clock(120, 4)
    assert.equal(song.sequence.seconds, 0.5)
    const [part] = render(song)
    const data = played(part, 0.5, 4)
    assert.ok(top(data.slice(0, rate)) < 0.001, 'nothing before the first echo')
    for (let bar = 2; bar < 8; bar++) assert.ok(top(data.slice(bar * rate / 2, (bar + 1) * rate / 2)) > 0.05, 'bar ' + (bar + 1))
  }
})

test('the join of two passes is never louder than the passes', () => {
  // Two seconds at a limited level. The passes are opposite at first and agree in
  // the middle of the join. On average they differ, so the join adds gain there.
  const square = turned => {
    const side = Float32Array.from(
      { length: 2 * rate },
      (_, i) => 0.9 * Math.sign(Math.sin((2 * Math.PI * 50 * i + 0.1) / rate)) * (turned(i / rate) ? -1 : 1),
    )
    return { left: side, right: side.slice() }
  }
  const next = square(t => t < 1.93)
  blendSeam(
    square(() => false),
    next,
    0.1 * rate,
  )
  for (const side of [next.left, next.right]) {
    const peak = side.reduce((top, v) => Math.max(top, Math.abs(v)), 0)
    assert.ok(Math.abs(peak - 0.9) < 1e-5, 'peak ' + peak)
  }
})

test('a peak just before either pass joins can give the whole stereo crossfade more headroom', () => {
  const pass = (size, end) => {
    const right = new Float32Array(size)
    right.set(end, size - end.length)
    return { left: right.map(x => x / 2), right }
  }
  // Equal energy and zero correlation give the middle sample a gain of sqrt(2).
  // A peak on the other side can allow all, some or none of that boost.
  for (const delta of [-1, 0, 1])
    for (const which of [0, 1])
      for (const peak of [0.5, 0.625, 0.75]) {
        const first = pass(16 + delta, [0.5, 0.5, 0.5, 0.5])
        const next = pass(16, [-0.5, 0.5, -0.5, 0.5])
        const { left } = [first, next][which]
        left[left.length - 5] = peak
        blendSeam(first, next, 4)
        const expected = Math.fround(Math.min(peak, 0.5 * Math.SQRT2))
        assert.equal(next.right.at(-3), expected)
        assert.equal(next.left.at(-3), expected / 2)
        assert.equal(left.at(-5), peak)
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

test('a song keeps the settings of a device and refuses one that it does not have', () => {
  const song = new MusicProject()
  const s = song.sequence
  s.setChain(1, {
    ...s.chain(1),
    order: ['test-drone'],
    patches: { 'test-drone': { repeats: 0 } },
  })
  const documents = new MusicDocuments(song, new MusicTransport(song))
  const unknown = JSON.parse(documents.save())
  assert.doesNotThrow(() => documents.inspect(JSON.stringify(unknown)))
  unknown.chains[0].patches['test-drone'].other = 0
  assert.throws(() => documents.inspect(JSON.stringify(unknown)))
  s.editChain(1, { configure: 'test-drone', patch: { repeats: 2 } })
  const changed = JSON.parse(documents.save())
  assert.deepEqual(changed.chains[0].patches['test-drone'], { repeats: 2 })
  assert.doesNotThrow(() => documents.inspect(JSON.stringify(changed)))
})

test('a song keeps a Constellation setting that is not the default', () => {
  const start = () => {
    const project = new MusicProject()
    return { project, documents: new MusicDocuments(project, new MusicTransport(project)) }
  }
  const { project, documents } = start()
  const slot = fresh('windover')
  assert.equal(slot.patch.quantize, 1)
  project.setConstellation({ windover: { ...slot, patch: { ...slot.patch, quantize: 0 } } })
  const saved = documents.save()
  assert.equal(JSON.parse(saved).constellation.windover.patch.quantize, 0)

  // It opens with the same setting, and saves the same file again.
  const next = start()
  next.documents.load(saved)
  assert.equal(next.project.constellation.windover.patch.quantize, 0)
  assert.equal(next.documents.save(), saved)

  // The song that is already open is recognised and left alone.
  let changes = 0
  next.documents.addEventListener('change', () => changes++)
  next.documents.load(saved)
  assert.equal(changes, 0)
})

test('what a device moves over the loop point is missing from the first pass only', () => {
  const s = new StepSequence()
  const starts = () =>
    s.laps(() =>
      s
        .messages()
        .filter(e => e.bytes[0] === 0x90)
        .map(e => Math.round(e.seconds * 8)),
    )
  s.setStep(1, 15, { velocity: 100 })
  s.setChain(1, { ...s.chain(1), order: ['test-canon'], patches: { 'test-canon': { repeats: 0 } } })
  assert.deepEqual(starts(), [[14]], 'without repeats there is one pass')
  s.editChain(1, { configure: 'test-canon', patch: { repeats: 1 } })
  assert.deepEqual(starts(), [[14], [2, 14]])
  // Playback that joins later has the echo right away.
  assert.deepEqual(
    s.laps(() => s.score(1).notes.length, 3),
    [2],
  )
  s.editChain(1, { bypass: 'test-canon', off: true })
  assert.deepEqual(starts(), [[14]])
})

test('a device that reads bar by bar knows what still sounds and for how long', () => {
  const s = new StepSequence()
  // Another track makes the song two bars long. One note is held from step 13 into the second bar.
  s.setStep(9, 1, { velocity: 100, bar: 2 })
  s.setRouting(1, {
    take: { length: 32, active: true, notes: [{ at: 12, length: 10, note: 64, velocity: 90 }] },
  })
  s.setChain(1, { ...s.chain(1), order: ['test-canon'], patches: { 'test-canon': { repeats: 0 } } })
  canon.seen.length = 0
  const { notes } = s.score(1)
  assert.deepEqual(canon.seen, [
    { first: undefined, until: 32, held: undefined, bars: 1 },
    { first: undefined, until: 16, held: [[-4, 64]], bars: 1 },
  ])
  assert.deepEqual(
    notes.map(h => [h.at, h.length]),
    [[12, 10]],
  )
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
    assert.deepEqual(
      canon.seen.map(({ bars, until }) => [bars, until]),
      [[bars, undefined]],
    )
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
      seen.push([f.starts.length, f.starts.at(-1), f.left.length])
      for (const hit of f.notes) {
        const i = Math.round((hit.at * 15 * f.rate) / f.tempo) + 2 * f.rate
        if (i < f.left.length) f.left[i] = f.right[i] = 0.5
      }
    },
  }
  const silent = () => ({ left: new Float32Array(100), right: new Float32Array(100) })
  const frame = {
    ...silent(),
    rate,
    root: 440,
    tempo: 150,
    length: 1,
    bars: 1,
    channel: 1,
    controls: [],
    sources: [],
    notes: [{ at: 0, length: 1, note: 60, velocity: 100 }],
  }
  const first = silent()
  renderOn(late, {}, frame, first, 0)
  assert.deepEqual(seen, [[21, 2000, 2100]])
  assert.equal(frame.left[0], 0.5)
  assert.ok(first.left.every(x => x === 0))
})

test('an echo over a bar line comes from the bar before it, whatever that holds', () => {
  const s = new StepSequence()
  const starts = () =>
    s.laps(() =>
      s
        .score(1)
        .notes.map(e => e.at)
        .sort((a, b) => a - b),
    )
  // Another track makes the song two bars long.
  s.setStep(9, 1, { velocity: 100, bar: 2 })
  s.setChain(1, { ...s.chain(1), order: ['test-canon'], patches: { 'test-canon': { repeats: 1 } } })
  const only = at =>
    s.setRouting(1, {
      take: { length: 32, active: true, notes: [{ at, length: 1, note: 64, velocity: 90 }] },
    })
  only(14)
  assert.deepEqual(starts(), [
    [14, 18],
    [14, 18],
  ])
  only(30)
  assert.deepEqual(starts(), [[30], [2, 30]])
})

test('a muted track with a pattern that wraps adds no lap', () => {
  const s = new StepSequence()
  s.setStep(1, 15, { velocity: 100 })
  s.setChain(1, { ...s.chain(1), order: ['test-canon'], patches: { 'test-canon': { repeats: 1 } } })
  const laps = () => s.laps(() => 0).length
  assert.equal(laps(), 2)
  s.setChannel(1, { mute: true })
  assert.equal(laps(), 1)
  s.setChannel(1, { mute: false })
  assert.equal(laps(), 2)
})

// A voice with a memory: each note glides from the last pitch, and the level follows the notes.
// Rendered in two goes, neither the phase nor the level fits.
const glide = {
  ...base,
  id: 'test-glide',
  kind: 'instrument',
  dials: [run, { ...run, key: 'page' }],
  silent: ['page'],
  cycle: bars,
  carries: p => (p.repeats ? 0.1 : 0),
  render(_, f) {
    glide.renders++
    const notes = [...f.notes].sort((a, b) => a.at - b.at)
    let phase = 0,
      pitch = 110,
      level = 0,
      next = 0,
      goal = 110
    for (let i = 0; i < f.left.length; i++) {
      while (next < notes.length && (notes[next].at * 15 * f.rate) / f.tempo <= i)
        goal = 440 * 2 ** ((notes[next++].note - 69) / 12)
      pitch += (goal - pitch) / 20000
      level += ((next ? 0.95 : 0) - level) / 2000
      phase += pitch / f.rate
      f.left[i] = f.right[i] = level * Math.sin(2 * Math.PI * phase)
    }
  },
  renders: 0,
}
deviceBank.set(glide.id, glide)
const partsOf = (song, lap = 0) => renderParts(song, true, lap).voices

test('a sound that runs on plays through all laps in one go', () => {
  const song = songWith(['test-glide'], { 'test-glide': { repeats: 1 } })
  const s = song.sequence
  s.setStep(1, 5, { note: 60, velocity: 100 })
  // Due after the loop point, so the first lap has one note and the others two.
  s.setStep(1, 16, { note: 72, velocity: 100, delayMs: 125 })
  assert.deepEqual(
    s.laps(() => s.score(1).notes.map(h => h.at)),
    [[4], [0, 4]],
  )
  const [part] = partsOf(song)
  // Two laps, and then the one that repeats.
  assert.equal(part.opening, 2)
  assert.equal(part.buffer.length, 6 * rate)
  const data = part.buffer.getChannelData(0)
  // The same notes on one long line.
  const whole = { left: new Float32Array(6 * rate), right: new Float32Array(6 * rate) }
  const at = [4, 16, 20, 32, 36]
  glide.render({}, { ...whole, rate, tempo: 120, notes: at.map((at, i) => ({ at, note: i % 2 ? 72 : 60 })) })
  for (let i = 0; i < 5.8 * rate; i += 3)
    if (Math.abs(data[i] - volume * whole.left[i]) > 1e-6) assert.fail('frame ' + i + ': ' + data[i])
  // And once more around the loop.
  const smooth = jump(data.slice(4 * rate))
  assert.ok(
    jump(Float32Array.from([...data.slice(-50), ...data.slice(4 * rate, 4 * rate + 50)])) <= smooth * 1.01,
  )
  // A mix edit plays the same sound again without a render.
  const { renders } = glide
  s.setChannel(1, { pan: 20 })
  partsOf(song)
  assert.equal(glide.renders, renders)
  // Playback that joins at the last lap needs no earlier one.
  const [later] = partsOf(song, 1)
  assert.equal(later.buffer.length, 4 * rate)
})

test('an effect that runs on hears each lap as it is played', () => {
  const song = songWith(['test-ping', 'test-echo'], { 'test-ping': {}, 'test-echo': { repeats: 1 } })
  const s = song.sequence
  s.setStep(1, 5, { velocity: 100 })
  s.setStep(1, 16, { velocity: 100, delayMs: 125 })
  const [part] = partsOf(song)
  const data = part.buffer.getChannelData(0)
  const heard = []
  for (let i = 1; i < data.length; i++)
    if (Math.abs(data[i]) > 0.01) heard.push([i / rate, Math.round((data[i] / volume) * 100) / 100])
  // Notes at 0.5 in the first lap, at 0 and 0.5 in the next, each with an echo half a second later.
  assert.deepEqual(heard, [
    [0.5, 0.5],
    [1, 0.25],
    [2, 0.5],
    [2.5, 0.75],
    [3, 0.25],
    [4, 0.5],
    [4.5, 0.75],
    [5, 0.25],
  ])
})

test('a shorter track in an export ends with a fade that adds nothing', () => {
  // At 157 beats a minute a bar is 73377 frames in one place and 73376 in another.
  for (const tempo of [120, 122, 157, 163]) {
    const song = songWith(['test-drone'], { 'test-drone': { repeats: 1 } })
    const s = song.sequence
    s.clock(tempo, 16)
    s.setChain(2, { ...s.chain(2), order: ['test-drone'], patches: { 'test-drone': { repeats: 3 } } })
    const data = render(song, [], false)
      .find(part => part.channel === 1)
      .buffer.getChannelData(0)
    const top = data.reduce((top, v) => Math.max(top, Math.abs(v)), 0)
    assert.ok(top <= 0.25 * volume + 1e-6, tempo + ': ' + top)
    assert.ok(jump(data) <= jump(data, 1, rate) * 1.35, tempo + ': a step of ' + jump(data))
    assert.ok(Math.abs(data.at(-1)) < 1e-6)
  }
})

test('the page that a panel shows starts no new render', () => {
  const song = songWith(['test-glide'], { 'test-glide': { repeats: 1 } })
  const s = song.sequence
  s.setStep(1, 5, { note: 60, velocity: 100 })
  render(song)
  const { renders } = glide
  s.editChain(1, { configure: 'test-glide', patch: { page: 1 } })
  render(song)
  assert.equal(glide.renders, renders)
  s.editChain(1, { configure: 'test-glide', patch: { repeats: 2 } })
  render(song)
  assert.equal(glide.renders, renders + 1)
})

test('a note device keeps every downbeat at every whole tempo', () => {
  // 15 / tempo seconds a step do not always add up to whole bars. At 122 BPM bar 4 came out
  // a hair early, its downbeat was lost, and Timing after the device stopped the song.
  const song = (tempo, ...chain) => {
    const s = new StepSequence()
    s.clock(tempo, 16)
    s.setNotes(1, {
      length: 64,
      notes: [0, 16, 32, 48].map(at => ({ at, length: 4, note: 60, velocity: 100 })),
    })
    for (const id of chain) s.editChain(1, { add: id })
    return s.tap(1, 'channel')
  }
  for (const id of ['driftwood', 'irisdrop', 'tidegate']) {
    const usual = song(120, id).length
    const lost = []
    for (let tempo = 60; tempo <= 180; tempo++) {
      if (song(tempo, id).length !== usual) lost.push(tempo)
      assert.doesNotThrow(() => song(tempo, id, 'timing'), `${id} and Timing at ${tempo} BPM`)
    }
    assert.deepEqual(lost, [], `${id} loses notes at these tempos`)
  }
})
