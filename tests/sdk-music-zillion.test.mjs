import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDevice, generators, MusicProject, StepSequence, trackDevices } from './midi/workstation.mjs'

const zillion = generators.zillion
const defaults = Object.fromEntries(zillion.dials.map(d => [d.key, d.value]))
const source = name => zillion.dials.find(d => d.key === 'melody1').choices.indexOf(name)
const run = (edits = {}, length = 16) => zillion.generate({ ...defaults, ...edits }, length)
const patch = edits => ({ active: 'zillion', patches: { zillion: { ...defaults, ...edits } } })

test('Trillionaire is the single-chain generator registered under its existing ID', () => {
  assert.equal(zillion.title, 'Trillionaire')
  assert.equal(zillion.id, 'zillion')
  assert.equal(zillion.dials.find(d => d.key === 'scale').choices.length, 99)
  assert.equal(zillion.dials.find(d => d.key === 'parity').choices.length, 36)
  assert.equal(zillion.dials.filter(d => d.key.startsWith('user')).length, 664)
})

test('Trillionaire reads three little-endian counter bits and an octave bit before incrementing', () => {
  const scale = [36, 38, 40, 41, 43, 45, 47, 48]
  const pitches = [...scale, ...scale.map(note => note + 12)]
  assert.deepEqual(run().map(hit => hit.note), pitches)
  assert.ok(run().every((hit, i) => hit.at === i && hit.length === 1 && hit.velocity === 127))
  const reordered = run({ melody1: source('C08'), melody2: source('C04'), melody3: source('C02'), melody4: 0 }, 8)
  assert.deepEqual(reordered.map(hit => hit.note), [36, 36, 43, 43, 40, 40, 47, 47])
  assert.deepEqual(run({ density: 0 }), [])
  assert.equal(run({ rhythm1: 0 }).length, 16)
  assert.ok(run({ rhythm1: 0 }).every(hit => hit.length === 0.5))
})

test('Trillionaire resets counters at a cycle boundary and changes direction on the next pass', () => {
  const hits = run({ cycle: 1, direction2: 1, melody4: 0 }, 12)
  assert.deepEqual(hits.map(hit => hit.note), [36, 38, 40, 41, 36, 48, 47, 45, 36, 38, 40, 41])
  const ratchets = run({ gate: 1, rhythm1: 0 }, 2)
  assert.deepEqual(ratchets.map(hit => [hit.at, hit.length]), [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5]])
  assert.deepEqual(run({ gate: 2 }, 4).map(hit => [hit.at, hit.length]), [[0, 4]])
})

test('Trillionaire keeps programmed pitches and uses a contiguous second bank for Chromatic', () => {
  const s = new StepSequence()
  const user = patch({ scale: 99, user99_1: 61, user99_2: 66, x: 38, transpose: -1 })
  s.setGenerator(1, user)
  const copy = new StepSequence()
  copy.setGenerator(1, JSON.parse(JSON.stringify(s.generator(1))))
  assert.deepEqual(copy.score(1).notes.slice(0, 2).map(hit => hit.note), [62, 67])
  assert.deepEqual(run({ scale: 16 }).map(hit => hit.note), Array.from({ length: 16 }, (_, i) => 36 + i))
})

test('Trillionaire feeds the previous Theme into S01 and shifts it towards S32', () => {
  const hits = run({
    theme1: source('C01'), theme2: 0, theme3: 0, theme4: 0, parity: 1,
    melody1: source('S01'), melody2: source('S02'), melody3: 0, melody4: 0,
  }, 6)
  assert.deepEqual(hits.map(hit => hit.note), [36, 36, 38, 40, 38, 40])
  const random = {
    melody1: 2, melody2: 2, melody3: 2, melody4: 2, theme1: 2, theme2: 2, theme3: 2, theme4: 2,
    seed: 31, velocity1: 2, velocity2: 2, velocity3: 2, velocity4: 2,
  }
  const draws = run(random, 24)
  assert.deepEqual(draws, run(random, 24))
  assert.deepEqual(draws, run({ ...random, cycle: 1, direction2: 1 }, 24))
  assert.equal(draws.length, 24)
  assert.ok(draws.every(hit =>
    (hit.velocity === 7 && hit.note === 36) || (hit.velocity === 127 && hit.note === 60)))
})

test('The Muse feedback preset reproduces the published ten register inputs', () => {
  const preset = zillion.presets.find(p => p.name === 'Muse feedback')
  const hits = run({ ...preset.patch, melody1: source('S01'), melody2: 0, melody3: 0, melody4: 0 }, 11)
  // S01 reads the bit that was shifted in on the previous clock.
  assert.deepEqual(hits.map(hit => Number(hit.note === 38)), [0, 1, 0, 1, 1, 0, 0, 1, 0, 0, 1])
})

test('Trillionaire uses the song position to continue a free cycle across odd bar lengths', () => {
  const s = new StepSequence()
  s.clock(120, 7)
  s.setBars(2)
  s.setGenerator(1, patch({}))
  const expected = run({}, 14).map(hit => hit.note)
  assert.deepEqual(s.score(1).notes.map(hit => hit.note), expected)
  const barSeconds = s.seconds / 2
  s.loopBars(barSeconds, barSeconds)
  assert.deepEqual(s.score(1).notes.map(hit => hit.note), expected.slice(7))
})

test('Trillionaire uses the incoming line for scale and transpose without changing its source', () => {
  const s = new StepSequence()
  const notes = [48, 53, 57].map((note, at) => ({ note, at, velocity: 90, length: 1 }))
  s.setNotes(2, { length: 16, notes })
  s.setRouting(1, { feed: { source: 2, stage: 'pre' } })
  const input = s.score(2).notes
  s.setGenerator(1, patch({ stepSource: 2 }))
  assert.deepEqual(s.score(1).notes.slice(0, 3).map(hit => hit.note), [48, 53, 57])
  s.setGenerator(1, patch({ stepSource: 1, transpose: 2 }))
  assert.deepEqual(s.score(1).notes.slice(0, 3).map(hit => hit.note), [50, 57, 63])
  assert.deepEqual(s.score(2).notes, input)
  s.setNotes(2, { length: 16, notes: [] })
  assert.deepEqual(s.score(1).notes, [])
})

test('Trillionaire accepts on-beat roots at 150 BPM without anticipating a later strike', () => {
  const s = new StepSequence()
  s.clock(150, 16)
  const notes = [48, 53].map((note, i) => ({ note, at: i * 3, velocity: 100, length: 1 }))
  s.setNotes(2, { length: 16, notes })
  s.setRouting(1, { feed: { source: 2, stage: 'pre' } })
  const state = patch({ stepSource: 1, melody1: 0, melody2: 0, melody3: 0, melody4: 0 })
  s.setGenerator(1, state)
  assert.deepEqual(s.score(1).notes.slice(0, 5).map(h => h.note), [48, 48, 48, 53, 53])
  const line = at => zillion.generate(state.patches.zillion, 5, [notes[0], { ...notes[1], at }])
  const tick = 15 / 150
  assert.equal(line((3 * tick) / tick)[3].note, 53)
  assert.equal(line(3.001)[3].note, 48)
})

test('Swung track inputs arrive on the right subdivision and bar at 100 BPM', t => {
  const project = new MusicProject()
  t.after(() => project.close())
  const target = project.addMidiTrack()
  const from = project.addMidiTrack()
  const s = project.sequence
  s.clock(100, 16)
  s.setBars(8)
  s.setRouting(target, { feed: { source: from, stage: 'pre' } })
  for (const audioSwing of [0, 25, 50]) {
    project.tune({ audioSwing })
    for (const stepSource of [1, 2]) {
      s.setGenerator(target, patch({ stepSource, melody1: 0, melody2: 0, melody3: 0, melody4: 0 }))
      for (const at of [7, 112]) {
        s.setNotes(from, { length: 128, notes: [{ note: 67, at, velocity: 105, length: 0.5 }] })
        const first = s.score(target).notes[0]
        assert.equal(first.note, 67)
        assert.ok(Math.abs(first.at - at - (at % 2) * audioSwing / 100) < 1e-6)
      }
    }
  }
})

test('A C½ rhythm attacks again at the midpoint after a short gate', () => {
  for (const gate of [0, 1, 2]) {
    const hits = run({ gate, rhythm1: source('C½') }, 1)
    assert.deepEqual(hits.map(h => [h.at, h.length]), [[0, 0.5], [0.5, 0.5]])
  }
})

test('C½ is low then high in both directions and Theme clocks its final bit into S01', () => {
  for (const direction1 of [0, 1]) {
    const settings = {
      direction1, theme1: source('C½'), theme2: 0, theme3: 0, theme4: 0,
      melody1: source('S01'), melody2: 0, melody3: 0, melody4: 0,
    }
    assert.deepEqual(run(settings, 2).map(h => h.note), [36, 38])
    assert.deepEqual(run({ ...settings, melody2: source('C½') }, 2).map(h => h.note), [36, 40, 38, 41])
  }
})

test('Trillionaire velocity bits change dynamics on one channel', () => {
  const velocity = { velocity1: source('C01'), velocity2: 1, velocity3: 0, velocity4: 0 }
  const hits = run(velocity)
  assert.deepEqual(hits.slice(0, 4).map(hit => hit.velocity), [23, 31, 23, 31])
  assert.ok(hits.every(hit => !Object.hasOwn(hit, 'channel')))
  assert.ok(!zillion.dials.some(d => d.key.startsWith('output')))
  for (const staged of [false, true]) {
    const s = new StepSequence()
    const state = patch(velocity)
    s.setGenerator(3, staged ? { ...state, active: null, stages: [{ id: 'zillion', after: 0 }] } : state)
    const events = s.messages().filter(e => e.voice !== undefined)
    const attacks = events.filter(e => e.bytes[0] === 0x92)
    assert.equal(attacks.length, 16)
    assert.equal(events.length, 32)
    for (const { voice, bytes } of attacks) {
      const release = events.find(e => e.voice === voice && e.bytes[0] === 0x82)
      assert.deepEqual(release.bytes.slice(0, 2), [0x82, bytes[1]])
    }
  }
})

test('Trillionaire can start a MIDI chain or follow an upstream transpose on that same track', t => {
  const project = new MusicProject()
  t.after(() => project.close())
  const n = project.addMidiTrack()
  const s = project.sequence
  const devices = () => trackDevices(project, n)
  const device = key => devices().find(d => d.entry.key === key)
  const pitches = () => s.score(n).notes.slice(0, 3).map(hit => hit.note)
  addDevice(project, n, 'generator:zillion')
  addDevice(project, n, 'chain:pitch')
  device('chain:pitch').settings.write({ semitones: 7 })
  assert.deepEqual(pitches(), [43, 45, 47])
  assert.equal(device('generator:zillion').index, 0)
  const other = project.addMidiTrack()
  addDevice(project, other, 'px')
  s.setStep(other, 1, { note: 48, velocity: 100 })
  addDevice(project, other, 'chain:pitch')
  const on = key => trackDevices(project, other).find(d => d.entry.key === key)
  on('chain:pitch').settings.write({ semitones: 7 })
  addDevice(project, other, 'generator:zillion')
  const generator = on('generator:zillion')
  assert.equal(generator.settings.read().stepSource, 1)
  generator.settings.write({ stepSource: 2 })
  assert.equal(generator.settings.read().stepSource, 2)
  generator.settings.write({ stepSource: 1, transpose: 2 })
  const line = () => s.score(other).notes.slice(0, 3).map(hit => hit.note)
  assert.deepEqual(line(), [57, 59, 61])
  // An upstream delay puts the first pitch after the downbeat. It should
  // drive the next step without a second 30 ms offset on the output.
  s.setEffects(other, { offsetMs: 30 })
  assert.equal(s.score(other).notes[0].at, 1)
  assert.deepEqual(line(), [59, 61, 62])
  s.setEffects(other, { offsetMs: 0 })
  generator.moveTo(1)
  assert.deepEqual(line(), [57, 59, 61])
  on('generator:zillion').setBypassed(true)
  assert.deepEqual(line(), [55])
  assert.deepEqual(pitches(), [43, 45, 47])
})

test('Trillionaire reads the last of its 32 taps only after the thirty-second clock', () => {
  const taps = { theme1: 1, theme2: 0, theme3: 0, theme4: 0,
    melody1: source('S32'), melody2: 0, melody3: 0, melody4: 0 }
  const s = new StepSequence()
  s.setBars(3)
  s.setGenerator(1, patch(taps))
  const notes = s.score(1).notes
  assert.equal(notes.length, 48)
  assert.ok(notes.slice(0, 32).every(hit => hit.note === 36))
  assert.ok(notes.slice(32).every(hit => hit.note === 38))
  assert.equal(notes[32].at, 32)
})

test('Trillionaire keeps the upstream root and scale during a selected-bar export', t => {
  for (const stepSource of [1, 2]) {
    const project = new MusicProject()
    t.after(() => project.close())
    const n = project.addMidiTrack()
    const s = project.sequence
    s.setBars(2)
    addDevice(project, n, 'px')
    s.setStep(n, 1, { note: 48, velocity: 100, bar: 2 })
    s.setStep(n, 2, { note: 53, velocity: 100, bar: 2 })
    addDevice(project, n, 'chain:pitch')
    trackDevices(project, n).find(d => d.entry.key === 'chain:pitch').settings.write({ semitones: 7 })
    addDevice(project, n, 'generator:zillion')
    trackDevices(project, n).find(d => d.entry.key === 'generator:zillion').settings.write({ stepSource })
    const pitches = () => s.score(n).notes.map(hit => hit.note)
    const expected = pitches().slice(16)
    assert.equal(expected.length, 16)
    const bar = s.seconds / 2
    s.loopBars(bar, bar)
    assert.deepEqual(pitches(), expected)
  }
})

test('Trillionaire sustains a single voice across bars and resets on the next song pass', () => {
  for (const staged of [false, true]) {
    const s = new StepSequence()
    s.setBars(3)
    const state = patch({ gate: 2, velocity1: source('C05') })
    s.setGenerator(1, staged ? { ...state, active: null, stages: [{ id: 'zillion', after: 0 }] } : state)
    const notes = s.messages().filter(e => e.voice !== undefined)
    assert.equal(notes.length, 2)
    assert.equal(notes[0].seconds, 0)
    assert.equal(notes[1].seconds, s.seconds)
    assert.equal(notes[0].voice, notes[1].voice)
    assert.equal(notes[0].bytes[0] - 16, notes[1].bytes[0])
    assert.equal(notes[0].bytes[1], notes[1].bytes[1])
    const bar = s.seconds / 3
    s.loopBars(bar, bar)
    const cut = s.messages().filter(e => e.voice !== undefined)
    assert.equal(cut.length, 2)
    assert.equal(cut[0].age, bar)
    assert.equal(cut[0].bytes[1], notes[0].bytes[1])
    assert.equal(cut[1].seconds, bar)
  }
})

test('A new hold after half gates still attacks on the first selected bar', () => {
  const s = new StepSequence()
  s.setBars(2)
  s.setGenerator(1, patch({ gate: 2, rhythm2: source('C16') }))
  const bar = s.seconds / 2
  s.loopBars(bar, bar)
  const notes = s.messages().filter(e => e.voice !== undefined)
  assert.equal(notes.length, 2)
  assert.equal(notes[0].seconds, 0)
  assert.equal(notes[0].age, undefined)
  assert.equal(notes[1].seconds, bar)
})

test('A half gate stays short even with a thirty-second-note melody source', () => {
  const hits = run({ melody1: source('C½'), rhythm1: 0 })
  assert.deepEqual(hits.map(hit => hit.at), Array.from({ length: 16 }, (_, i) => i))
  assert.ok(hits.every(hit => hit.length === 0.5))
})

test('A single transpose strike stays in effect over a bar line', () => {
  const s = new StepSequence()
  s.setBars(2)
  s.setNotes(2, { length: 32, notes: [{ at: 0, length: 1, note: 60, velocity: 100 }] })
  s.setRouting(1, { feed: { source: 2, stage: 'pre' } })
  s.setGenerator(1, patch({ stepSource: 1 }))
  const notes = s.score(1).notes
  assert.equal(notes.length, 32)
  assert.equal(notes[16].note, 60)
})

test('Trillionaire restores the original patch schema and persists four cycle, scale and parity keys', () => {
  const s = new StepSequence()
  const old = patch({ cycle: 7, scale: 99, parity: 32, user99_1: 61, stepSource: 2 })
  for (const key of Object.keys(old.patches.zillion)) {
    if (/^(loop|bank|rule)[1-4]$/.test(key)) delete old.patches.zillion[key]
  }
  s.setGenerator(1, old)
  const upgraded = s.generator(1)
  const current = upgraded.patches.zillion
  assert.deepEqual([current.loop1, current.bank1, current.rule1], [7, 99, 32])
  assert.equal(current.user99_1, 61)
  assert.equal(current.stepSource, 2)
  Object.assign(current, { loop4: 23, bank3: 65, rule2: 36 })
  const restored = new StepSequence()
  restored.setGenerator(1, JSON.parse(JSON.stringify(upgraded)))
  assert.deepEqual(restored.generator(1), upgraded)
  delete old.patches.zillion.melody1
  assert.throws(() => s.setGenerator(1, old), /Incomplete zillion/)
})

test('Trillionaire counter resets keep the delay line, while song restarts clear it', () => {
  const settings = { cycle: 1, melody1: source('S05'), melody2: 0, melody3: 0, melody4: 0,
    theme1: 1, theme2: 0, theme3: 0, theme4: 0 }
  const s = new StepSequence()
  s.clock(120, 4)
  s.setBars(3)
  s.setGenerator(1, patch(settings))
  const notes = () => s.score(1).notes.map(h => h.note)
  const expected = [...Array(5).fill(36), ...Array(7).fill(38)]
  assert.deepEqual(notes(), expected)
  s.setBars(1)
  assert.deepEqual(notes(), expected.slice(0, 4))
  s.setBars(3)
  assert.deepEqual(notes(), expected)
})

test('Track scale reads only available attacks and keeps the first eight, in input order', () => {
  const incoming = Array.from({ length: 9 }, (_, n) => ({ note: 60 + n, at: n + 2, length: 0.5, velocity: 80 }))
  const hits = zillion.generate({ ...defaults, stepSource: 2, melody4: 0 }, 16, incoming)
  assert.deepEqual(hits.map(h => h.at), Array.from({ length: 14 }, (_, n) => n + 2))
  assert.equal(hits[0].note, 60)
  assert.equal(hits[1].note, 61)
  assert.deepEqual(hits.slice(-8).map(h => h.note), [60, 61, 62, 63, 64, 65, 66, 67])
})

test('Bar cycles start on the song downbeat while beat cycles still count four sixteenths', () => {
  for (const length of [7, 12, 16, 24]) {
    const start = cycle => zillion.generate({ ...defaults, cycle, direction2: 1 }, length, [], 1)
    assert.deepEqual(start(17).slice(0, 3).map(h => h.note), [36, 60, 59])
    assert.equal(start(18)[0].note, run({}, 2 * length)[length].note)
    const beat = zillion.generate({ ...defaults, cycle: 1 }, length, [], 1)
    assert.equal(beat[0].note, [36, 38, 40, 41][length % 4])
  }
})
