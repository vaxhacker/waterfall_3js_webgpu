// A file of a few bars of a song: what moves slowly in a device is where Play has it
// in those bars, and does not begin again with the file.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MusicProject, StepSequence, deviceBank, renderParts } from './midi/workstation.mjs'

/** Frames per second. */
const rate = 48000
// The renderer only needs the shape of an AudioBuffer.
globalThis.AudioBuffer ??= class {
  constructor({ length, numberOfChannels, sampleRate }) {
    Object.assign(this, { length, numberOfChannels, sampleRate })
    this.data = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
  }
  getChannelData(side) {
    return this.data[side]
  }
}

/** A song of four bars that last one second each, with a chain on track 1. */
function songWith(order, patches, { steps = 16, notes } = {}) {
  const song = new MusicProject()
  const s = song.sequence
  s.clock(15 * steps, steps)
  // A roll on another track, so that the song has four bars whatever the devices do.
  s.setNotes(3, { length: 4 * steps, notes: [{ at: 0, length: 1, note: 60, velocity: 90 }] })
  if (notes) s.setNotes(1, { length: 4 * steps, notes })
  s.setChain(1, { ...s.chain(1), order, patches })
  assert.equal(s.bars, 4)
  assert.equal(s.seconds, 4)
  return song
}
/** The left side of track 1 in the pass that repeats, cut into its bars. */
function barsOf(song) {
  const { seconds } = song.sequence
  const { buffer, prefix = 0, opening = 0 } = renderParts(song, true).voices.find(p => p.channel === 1)
  const from = Math.round((prefix * seconds + opening) * rate)
  const data = buffer.getChannelData(0).slice(from, from + seconds * rate)
  return Array.from({ length: seconds }, (_, i) => data.slice(i * rate, (i + 1) * rate))
}
/** The same for a file of `count` bars, the first of which is bar `first`, from 0. */
function fileOf(song, first, count = 1) {
  assert.equal(song.sequence.loopBars(first, count), 0)
  return barsOf(song)
}

/** How strong each semitone from C1 to B6 is in each quarter of a bar but the last. That one
 * leads back to the start of the file, and so to another bar than in Play. */
function spectrum(bar) {
  const size = bar.length >> 2
  return Array.from({ length: 3 * 72 }, (_, n) => {
    const turn = (2 * Math.PI * 440 * 2 ** (((n % 72) - 45) / 12)) / rate
    const from = Math.floor(n / 72) * size
    let re = 0, im = 0
    // Every fourth sample still holds all below 6 kHz.
    for (let i = from; i < from + size; i += 4) {
      re += bar[i] * Math.cos(turn * i)
      im += bar[i] * Math.sin(turn * i)
    }
    return Math.hypot(re, im)
  })
}
/** 1 for two spectra of one shape, 0 for two that share no note. */
function alike(a, b) {
  const sum = (x, y) => x.reduce((total, v, i) => total + v * y[i], 0)
  return sum(a, b) / Math.sqrt(sum(a, a) * sum(b, b))
}
/** Bar by bar, a file has the sound of its own bar of Play, and of no other. */
function agree(live, file, first, label) {
  const shapes = live.map(spectrum)
  for (const [n, bar] of file.entries()) {
    const own = (first + n) % live.length
    const heard = spectrum(bar)
    const scores = shapes.map(shape => alike(shape, heard))
    assert.ok(
      scores.every((score, i) => i === own || scores[own] > score + 0.1),
      `${label}: bar ${own + 1} against each bar of Play: ${scores.map(x => x.toFixed(2))}`,
    )
  }
}

/** One value for each of the first regions or scenes of a device. */
const each = (key, names, values) => Object.fromEntries(values.map((value, i) => [key + names[i], value]))
// Four pitches in semitones, one a bar, none of them an octave of another.
const pitches = [0, 7, -5, 3]
// A steady sound for the effects.
const steady = { sustain: 1, current: 0, repeats: 1 }
const slow = {
  cirrusbay: { count: 4, echo: 0, ...each('stay', 'ABCD', [16, 16, 16, 16]), ...each('pitch', 'ABCD', pitches) },
  driftbank: { count: 4, mix: 0, ...each('span', '1234', [16, 16, 16, 16]), ...each('transpose', '1234', pitches) },
  // The pressure goes round once in 16 steps, and these bars have 12.
  brackish: { current: 100, width: 100 },
  phasewell: deviceBank.get('phasewell').presets.find(p => p.name === 'Porcelain tide').patch,
  abyssal: deviceBank.get('abyssal').presets.find(p => p.name === 'Copper Stair').patch,
  frostmill: { count: 4, echo: 0, ...each('dwell', 'ABCD', [16, 16, 16, 16]), ...each('shift', 'ABCD', pitches) },
  // Its step is a quarter here.
  stillroom: { count: 4, echo: 0, mix: 100, division: 4, ...each('dwell', '1234', [4, 4, 4, 4]), ...each('shift', '1234', pitches) },
}
for (const [id, patch] of Object.entries(slow))
  test(`a file of one bar has what ${deviceBank.get(id).title} does in that bar`, () => {
    // Repeats is 4 bars.
    const own = { ...patch, repeats: 3 }
    const make = () => deviceBank.get(id).kind === 'effect'
      ? songWith(['brackish', id], { brackish: steady, [id]: own })
      : songWith([id], { [id]: own }, { steps: id === 'brackish' ? 12 : 16 })
    const live = barsOf(make())
    for (const bar of live.keys()) agree(live, fileOf(make(), bar), bar, id)
  })

test('an effect that starts from rest has its own place in a file too', () => {
  // The steady sound lasts four bars here, and the effects play on through all of them.
  const chain = { ...steady, repeats: 3 }
  for (const [id, patch] of [
    ['frostmill', { ...slow.frostmill, repeats: 0 }],
    ['stillroom', { ...slow.stillroom, repeats: 0 }],
    // Only every tenth step sounds.
    ['slipgate', { weightEvery: 10, weight: 100, take: 0, shift: 0, copies: 1, bend: 0, echo: 0, room: 0, mix: 100 }],
  ]) {
    const make = () => songWith(['brackish', id], { brackish: chain, [id]: patch })
    const live = barsOf(make())
    for (const bar of live.keys()) agree(live, fileOf(make(), bar), bar, id)
  }
})

test('bars that go on past the end of the song take its start from Play', () => {
  // What moves in this one does not come round in four bars.
  const make = () => songWith(['phasewell'], { phasewell: { ...slow.phasewell, repeats: 3 } })
  const live = barsOf(make())
  agree(live, fileOf(make(), 3, 2), 3, 'bars 4 and 1')
  agree(live, fileOf(make(), 2, 4), 2, 'four bars from bar 3')
  // Three bars do not fit into the song a whole number of times.
  agree(live, fileOf(make(), 2, 3), 2, 'three bars from bar 3')
})

test('two chosen bars with the same notes keep the sound of each', () => {
  // The last bar has another note, so the device plays on for all four.
  const notes = [48, 48, 48, 50].map((note, bar) => ({ at: 16 * bar, length: 8, note, velocity: 90 }))
  const patch = { ...slow.driftbank, track: 0, repeats: 1 }
  const make = () => songWith(['driftbank'], { driftbank: patch }, { notes })
  agree(barsOf(make()), fileOf(make(), 0, 2), 0, 'two bars')
})

test('an echo that crosses the loop point leaves a device at its place in the song', () => {
  // All bars have the same notes, but the first echo of the last one is not there when Play
  // begins. The device then goes through the whole song and not through one bar.
  const notes = [0, 1, 2, 3].map(bar => ({ at: 16 * bar + 10, length: 5, note: 60, velocity: 90 }))
  const patch = { ...slow.driftbank, track: 0, repeats: 1 }
  const make = () => songWith(['tideglass', 'driftbank'], { tideglass: { wrap: 1 }, driftbank: patch }, { notes })
  const live = barsOf(make())
  for (const bar of [0, 2, 3]) agree(live, fileOf(make(), bar), bar, 'late echoes')
})

test('Crossferry fills the end of the song and not the end of a file of a few bars', () => {
  for (const { name, patch } of deviceBank.get('crossferry').presets) {
    // A note in the last bar, so that the track repeats after four bars and not after one.
    const notes = [{ at: 48, length: 1, note: 60, velocity: 90 }]
    const make = () => songWith(['crossferry'], { crossferry: patch }, { notes })
    const live = barsOf(make())
    // The last two go on past the end of the song.
    for (const [first, count] of [[0, 2], [2, 1], [3, 2]])
      for (const [n, bar] of fileOf(make(), first, count).entries()) {
        const own = live[(first + n) % 4]
        // Without 10 ms at each end, where a file is faded for its loop.
        let off = 0
        for (let i = 480; i < rate - 480; i++) off = Math.max(off, Math.abs(bar[i] - own[i]))
        assert.ok(off < 1e-3, `${name}, bar ${n + 1} of ${count} from bar ${first + 1}: off by ${off}`)
      }
  }
})

test('Windsock goes on counting the notes in a file of a few bars', () => {
  // Three notes a bar, each with one echo in the same bar from the device before, which
  // Windsock counts too. It counts to eight, so the next bar has other values.
  const notes = Array.from({ length: 12 }, (_, i) => ({ at: 16 * Math.floor(i / 3) + 4 * (i % 3), length: 2, note: 60 + i, velocity: 90 }))
  const lines = { input1: 7, target1: 22, steps: 8, input2: 6, target2: 23, knee: 0, inCurve: 0 }
  const values = (s, from) => s.score(1).controls
    .filter(c => c.at >= from && c.at < from + 16)
    .map(c => [c.at - from, c.cc, Math.round(c.value)])
  // Repeats is 2 bars, then 4.
  for (const repeats of [2, 3]) {
    const make = () => songWith(['rockecho', 'windsock'], { rockecho: { repeats: 1 }, windsock: { ...lines, repeats } }, { notes }).sequence
    const live = [0, 1, 2, 3].map(bar => values(make(), 16 * bar))
    assert.notDeepEqual(live[1], live[0])
    for (const [first, count] of [[0, 1], [1, 1], [2, 1], [3, 1], [1, 3], [3, 2]]) {
      const cut = make()
      assert.equal(cut.loopBars(first, count), 0)
      assert.equal(values(cut, 0).length, 12)
      for (let n = 0; n < count; n++)
        assert.deepEqual(values(cut, 16 * n), live[(first + n) % 4], `Repeats ${repeats}: bar ${first + n + 1} of a file from bar ${first + 1}`)
    }
  }
})

test('a late note of Orbit Loom comes into a file of a few bars as soon as into Play', () => {
  const loom = deviceBank.get('orbitloom')
  // One path that needs all of its run of two bars for a turn, and then waits for its line.
  const still = { objects: 1, ladder: 1, allSpiral: 0, fan: 0, span: 0, cycle: 0, repeats: 1, phase0: 0, launch: 0, curve: 0, target0: 0, target1: 0 }
  /** The attacks from the start of Play or of a file, in sixteenths, through `passes` of it. */
  const attacks = (steps, bars, patch, passes, count) => {
    const s = new StepSequence()
    // A sixteenth lasts 50 ms.
    s.clock(300, steps)
    // A note on another track makes the song so many bars long.
    s.setStep(2, 1, { note: 60, velocity: 100, bar: bars })
    s.editChain(1, { add: 'orbitloom' })
    s.editChain(1, { configure: 'orbitloom', patch: { ...Object.fromEntries(loom.dials.map(d => [d.key, d.value])), ...still, ...patch } })
    assert.equal(s.bars, bars)
    if (count) assert.equal(s.loopBars(0, count * steps / 20), 0)
    const laps = s.laps(() => s.messages().filter(({ bytes }) => bytes[0] === 144).map(({ seconds }) => seconds * 20))
    return Array.from({ length: passes }, (_, i) => laps[Math.min(i, laps.length - 1)].map(at => Math.round((at + i * s.bars * steps) * 1e3) / 1e3)).flat()
  }
  // The turn ends after 8 sixteenths, and the line is a whole note.
  const slow = { speed: 100, grid: 15, depth: 100 }
  assert.deepEqual(attacks(4, 8, slow, 1), [16, 24])
  for (const count of [6, 4, 2]) {
    const passes = 24 / count
    assert.deepEqual(attacks(4, 8, slow, passes, count),
      Array.from({ length: 12 }, (_, run) => 8 * run).filter(at => at >= 16), `${count} bars of 8`)
  }
  // Three bars hold one and a half runs, so a run begins at 0, 8, 12, 20, 24 and so on.
  assert.deepEqual(attacks(4, 8, slow, 3, 3), [20, 24, 32])
  // Ordinary bars. The turns end on every quarter, the last of them with the next run.
  const plain = attacks(16, 6, { ...slow, depth: 0 }, 1)
  assert.ok(plain.includes(32) && plain.includes(64))
  for (const count of [2, 3, 4])
    assert.deepEqual(attacks(16, 6, { ...slow, depth: 0 }, 1, count), plain.filter(at => at < 16 * count), `${count} bars of 6`)
})

test('Auto Bars keeps scanning for a long roll after shorter cycles exceed the limit', () => {
  const s = new StepSequence()
  s.clock(120, 16)
  const roll = bars => ({ length: bars * 16, notes: [{ at: 0, length: 1, note: 60, velocity: 80 }] })
  s.setStep(1, 1, { note: 60, velocity: 90, bar: 2 })
  s.setNotes(2, roll(3))
  assert.equal(s.bars, 6, 'two and three meet')
  s.setNotes(3, roll(5))
  assert.equal(s.bars, 6, 'five bars rounded to a whole two-bar pattern')
  s.setNotes(16, roll(11))
  assert.equal(s.bars, 12, 'the last track still sets the minimum length')
  s.setBars(4)
  assert.equal(s.bars, 4)
  s.setBars()
  assert.equal(s.bars, 12)
  s.setNotes(16, undefined)
  assert.equal(s.bars, 6, 'removing the last roll is reflected immediately')
})

test('a step begins and ends as long after the beat through a generator, in the song and in a file of one bar', () => {
  // Attacks and releases on track 1 in bar 1, in milliseconds.
  const heard = s => s.tap(1, 'pre').filter(hit => hit.start < 2).map(({ start, end }) => [start, end].map(time => Math.round(time * 1e4) / 10))
  // Two bars of two seconds. Step 4 sits on an offbeat, or on the last third of a beat.
  const songOf = ({ swing, division, durationMs, ...cell }, id) => {
    const song = new MusicProject()
    const s = song.sequence
    song.tune({ audioSwing: swing })
    s.clock(120, 16)
    s.setPattern(1, { ...s.pattern(1), division })
    s.setNotes(3, { length: 32, notes: [{ at: 0, length: 1, note: 60, velocity: 90 }] })
    s.setNotePattern(1, 1, { ...s.notePattern(1), durationMs })
    s.setStep(1, 4, { note: 60, velocity: 100, gate: 50, ...cell })
    if (id) {
      s.setGenerator(1, { active: id, patches: {} })
      const patch = { ...s.generator(1).patches[id], stepSource: 1 }
      s.setGenerator(1, { active: id, patches: { [id]: patch } })
    }
    assert.equal(s.bars, 2)
    return s
  }
  const gates = [{ durationMs: 0 }, { durationMs: 50 }]
  const steps = gates.flatMap(gate => [3, 4].flatMap(division =>
    [{}, { delayMs: 100 }, { delayMs: 100, time: 3 }].map(cell => ({ ...gate, division, ...cell }))))
  for (const swing of [0, 50]) for (const step of steps) {
    const name = JSON.stringify({ swing, ...step })
    const alone = heard(songOf({ swing, ...step }))
    assert.equal(alone.length, 1, name)
    if (step.durationMs) assert.ok(Math.abs(alone[0][1] - alone[0][0] - 50 * (step.time ?? 1)) < .2, name)
    // The first two play while its key is down. The last two play the step itself.
    for (const id of ['acidrain', 'mistcell', 'spinrack', 'notemotel']) {
      const s = songOf({ swing, ...step }, id)
      const song = heard(s)
      assert.equal(s.loopBars(0, 2), 0)
      assert.deepEqual(heard(s), song, `${id} ${name}: a file, and the song`)
      if (id === 'spinrack' || id === 'notemotel') assert.deepEqual(song, alone, `${id} ${name}: with it, and PX alone`)
      else {
        assert.equal(song[0][0], alone[0][0], `${id} ${name}: the attack`)
        assert.ok(song.at(-1)[1] <= alone[0][1] + .1, `${id} ${name}: ${song.at(-1)[1]} ms, and the key is up at ${alone[0][1]}`)
      }
    }
  }
})
