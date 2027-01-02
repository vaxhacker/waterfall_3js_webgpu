// The piano roll without a page: keys, chords, note edits, and what the engine plays.
// Pointers, zoom and the picture are checked in the browser, in sdk-music-piano-roll-browser.mjs.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['scales', 'roll-notes', 'sequence', 'generators/bank'].map(name => `export * from '@waterfallmusic/sdk/${name}'`).join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const sdk = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { add, alike, chordNotes, gridFor, inKey, louder, move, nearest, pitchName, remove, scales, step, stepsBetween, stretch, StepSequence } = sdk
const C = { root: 0, scale: 'Major' }
const n = (at, note, length = 1, velocity = 100) => ({ at, length, note, velocity })
const names = notes => notes.map(pitchName).join(' ')
const all = notes => ({ notes, chosen: new Set(notes.keys()) })

test('chords come out of the key', () => {
  // C D E F G A B in C major: major, minor, minor, major, major, minor, diminished.
  const triads = [60, 62, 64, 65, 67, 69, 71].map(note => names(chordNotes('Triad', note, C)))
  assert.deepEqual(triads, ['C4 E4 G4', 'D4 F4 A4', 'E4 G4 B4', 'F4 A4 C5', 'G4 B4 D5', 'A4 C5 E5', 'B4 D5 F5'])
  assert.equal(names(chordNotes('7th', 67, C)), 'G4 B4 D5 F5')
  assert.equal(names(chordNotes('9th', 60, C)), 'C4 E4 G4 B4 D5')
  assert.equal(names(chordNotes('Triad', 60)), 'C4 E4 G4', 'Without a key it is major')
  assert.equal(names(chordNotes(undefined, 61, C)), 'C♯4', 'No chord is one note')
  assert.deepEqual(chordNotes('9th', 120), [120, 124, 127], 'Nothing passes the last MIDI note')
  // Every chord on every note of every key stays inside it.
  for (const scale of Object.keys(scales)) for (let root = 0; root < 12; root++) for (const chord of Object.keys(sdk.chords)) {
    const key = { root, scale }
    const low = nearest(key, 60)
    for (const note of chordNotes(chord, low, key)) assert.ok(inKey(key, note), `${chord} in ${root} ${scale}`)
  }
})

test('steps in a key skip what is outside it, and undo each other', () => {
  assert.equal(step(C, 64, 1), 65)
  assert.equal(step(C, 60, 7), 72)
  assert.equal(step(C, 61, 1), 62, 'A note outside goes to its neighbour')
  assert.equal(step(undefined, 60, -1), 59)
  assert.equal(step(C, 127, 1), undefined)
  for (let from = 30; from < 60; from++) for (let to = 30; to < 60; to++)
    if (inKey(C, to)) assert.equal(step(C, from, stepsBetween(C, from, to)), to)
})

test('notes move together, stay in the key and stop at the edges', () => {
  const chord = all([n(0, 60), n(0, 64), n(0, 67)])
  const up = move(chord, 4, 1, 64, C)
  assert.equal(names(up.notes.map(hit => hit.note)), 'D4 F4 A4')
  assert.deepEqual(up.notes.map(hit => hit.at), [4, 4, 4])
  assert.deepEqual(move(chord, -4, 0, 64).notes, chord.notes, 'Nothing before the start')
  assert.equal(move(chord, 400, 0, 64).notes[0].at, 63, 'Nothing after the end')
  assert.deepEqual(move(all([n(0, 120), n(0, 126)]), 0, 9, 64).notes.map(hit => hit.note), [121, 127], 'The shape holds at the top')
  assert.deepEqual(chord.notes[0], n(0, 60), 'The old list is untouched')
})

test('one key plays one note at a time', () => {
  const long = [n(0, 60, 4)]
  assert.deepEqual(add(long, [n(2, 60, 1)]).notes, [n(0, 60, 2), n(2, 60, 1)], 'A new note cuts off the one it lands in')
  assert.deepEqual(add([n(2, 60)], [n(1, 60, 4)]).notes, [n(1, 60, 4)], 'It replaces one that starts under it')
  assert.deepEqual(add(long, [n(2, 61, 1)]).notes.length, 2, 'Other pitches are left alone')
  const moved = move({ notes: [n(0, 60), n(1, 60), n(2, 60)], chosen: new Set([2]) }, -1, 0, 16)
  assert.deepEqual([moved.notes, [...moved.chosen]], [[n(0, 60), n(1, 60)], [1]], 'The selection follows')
  assert.deepEqual(remove([n(0, 60), n(1, 61)], new Set([0])).notes, [n(1, 61)])
  // C and C sharp both climb to D. The one that gives way must not take the D behind it along.
  const met = move({ notes: [n(0, 60), n(0, 61, 6), n(3, 62)], chosen: new Set([0, 1]) }, 0, 1, 16, C)
  assert.deepEqual([met.notes, [...met.chosen]], [[n(0, 62), n(3, 62)], [0]])
})

test('moving a selection preserves list order and resolves near unisons by source', () => {
  const notes = [
    n(6, 60, 2), n(2, 60, 6), n(2 - 5e-7, 60), n(2 + 5e-7, 60),
    { ...n(2, 60, 8), source: 'px' }, n(0, 61, 4), n(7, 61),
  ]
  const edit = move({ notes, chosen: new Set([4, 3, 2, 1, 0]) }, 0, 1, 16)
  assert.deepEqual(edit.notes, [
    n(6, 61, 2), n(2, 61, 4), { ...n(2, 61, 8), source: 'px' }, n(0, 61, 2),
  ])
  assert.deepEqual([...edit.chosen], [0, 1, 2])
})

test('a note that is cut short keeps the pace of its bend, and a stretched one spreads it', () => {
  // Two semitones up over sixteen steps, and a pressure that goes up and down again.
  const bent = { ...n(0, 60, 16), curves: { bend: [0, .5, 1, 1.5, 2], pressure: [0, 64, 0] } }
  const bendAt = (notes, sixteenth) => {
    const s = new StepSequence()
    s.setNotes(1, { length: 16, notes })
    const wheel = s.messages().filter(e => e.bytes[0] === 0xe0 && e.seconds <= sixteenth * .125 + 1e-9).at(-1)
    return wheel ? (wheel.bytes[1] + 128 * wheel.bytes[2] - 8192) / 4096 : 0
  }
  const { notes } = add([bent], [n(4, 60)])
  assert.deepEqual(notes, [{ ...n(0, 60, 4), curves: { bend: [0, .5], pressure: [0, 32] } }, n(4, 60)])
  for (const at of [1, 2, 3, 3.9])
    assert.ok(Math.abs(bendAt(notes, at) - bendAt([bent], at)) < .03, `step ${at}: ${bendAt(notes, at)}, before ${bendAt([bent], at)}`)
  const moved = move({ notes: [bent, n(6, 61)], chosen: new Set([1]) }, 0, -1, 16)
  assert.deepEqual(moved.notes[0].curves, { bend: [0, .375, .75], pressure: [0, 48] }, 'A note moved onto it cuts it as well')
  const longer = stretch(all([bent]), 8, 32).notes[0]
  assert.deepEqual([longer.length, longer.curves], [24, bent.curves])
})

test('a bend that is cut short keeps its peaks, wherever the cut lands', () => {
  const value = (line, x) => {
    const at = Math.min(line.length - 1, x)
    return line[Math.floor(at)] + (line[Math.ceil(at)] - line[Math.floor(at)]) * (at % 1)
  }
  // How far the kept part is off at any point that the line had before the cut.
  const miss = (line, kept, length, end) => Math.max(...line.flatMap((v, i) => {
    const at = i * length / (line.length - 1)
    return at <= end ? [Math.abs(v - value(kept, at / end * (kept.length - 1)))] : []
  }))
  const cut = (curves, end, more = []) => add([{ ...n(0, 60, 16), curves }, ...more], [n(end, 60)]).notes[0].curves
  // Up two semitones by the middle and back. Three quarters of it hold the peak and half of the way down.
  const bend = [0, 2, 0]
  assert.deepEqual(cut({ bend }, 12), { bend: [0, 1, 2, 1] })
  // No even spacing meets both the peak and these ends, so it is as close as a cent.
  for (const end of [8.1, 9.7, 11.3, 4 * Math.E, 5 * Math.PI]) {
    const { bend: kept } = cut({ bend }, end)
    assert.ok(miss(bend, kept, 16, end) <= .01, `cut at ${end}: ${miss(bend, kept, 16, end)} semitones off`)
    assert.ok(Math.abs(kept.at(-1) - value(bend, end / 8)) < 1e-9, 'It ends with the value at the cut')
  }
  // All three lines of a wild gesture, each on its own points.
  const wild = { bend: [0, 2, -1, 1, 0, 2, 0], pressure: [0, 127, 0, 90, 10], timbre: [64, 0, 127, 64] }
  const kept = cut(wild, 11.3)
  for (const [axis, close] of [['bend', .01], ['pressure', .5], ['timbre', .5]])
    assert.ok(miss(wild[axis], kept[axis], 16, 11.3) <= close, `${axis}: ${miss(wild[axis], kept[axis], 16, 11.3)}`)
  // A roll with no room for more points still takes the edit.
  const s = new StepSequence()
  const line = Array.from({ length: 1024 }, (_, i) => i % 2)
  const full = Array.from({ length: 16 }, (_, i) => ({ ...n(0, 60 + i, 16), curves: { bend: line } }))
  const { notes } = add(full, full.map(({ note }) => n(11.3, note)))
  s.setNotes(1, { length: 16, notes })
  assert.equal(s.written(1).notes.length, 32)
  // The end of a file cuts a note as well, here the first of its two bars.
  s.setNotes(1, { length: 32, notes: [{ ...n(0, 60, 32), curves: { bend: [0, 2, 0, 2] } }] })
  assert.equal(s.loopBars(0, 2), 0)
  const wheel = s.messages().filter(({ bytes }) => bytes[0] === 0xe0).map(({ bytes }) => (bytes[1] + 128 * bytes[2] - 8192) / 4096)
  assert.ok(Math.max(...wheel) > 1.99, `${Math.max(...wheel)} semitones at the peak`)
})

test('an overlap preview counts curve points only when it clips a bend, once per edit', () => {
  let reads = 0, clocks = 0
  const untouched = { ...n(0, 64), get curves() { reads++; return { pressure: [0, 127] } } }
  const swing = at => { clocks++; return at === 1 ? 1.25 : at }
  const plain = add([untouched, n(0, 60, 2)], [n(1, 60)], swing)
  assert.deepEqual([reads, clocks, plain.notes[1].length], [0, 0, 1])
  // A chosen note cuts another chosen one. An untouched onset lies under
  // the bend and another in the gap after the new note.
  const bent = { ...n(0, 60, 2), curves: { bend: [0, 2] } }
  const edit = add(
    [untouched, n(.5, 60), n(1.5, 60, .25), { ...bent, note: 61 }],
    [bent, n(1, 60, .25), n(1, 61, .25)], swing,
  )
  assert.deepEqual([reads, clocks], [1, 6], 'one budget scan for two swung cuts')
  const cut = pitch => ({ ...n(0, pitch), curves: { bend: [0, 1.25] } })
  assert.deepEqual(edit.notes.slice(1), [n(1.5, 60, .25), cut(61), cut(60), n(1, 60, .25), n(1, 61, .25)])
  assert.deepEqual([...edit.chosen], [3, 4, 5])
  assert.deepEqual(bent.curves.bend, [0, 2])
})

test('the roll compares copied expression lines and stops at the first change', () => {
  const hit = { ...n(0, 60), curves: { bend: [0, 2], pressure: [7, 20], timbre: [10, 0] } }
  const matches = curves => alike([hit], [{ ...hit, curves }])
  assert.ok(matches(structuredClone(hit.curves)))
  for (const axis of ['bend', 'pressure', 'timbre']) {
    const copy = structuredClone(hit.curves)
    copy[axis].pop()
    assert.ok(!matches(copy))
    copy[axis].push(1)
    assert.ok(!matches(copy))
    delete copy[axis]
    assert.ok(!matches(copy))
  }
  let reads = 0
  const bend = [1, 2]
  Object.defineProperty(bend, 1, { get() { reads++; return 2 } })
  assert.ok(!matches({ ...hit.curves, bend }))
  assert.equal(reads, 0)
})

test('dragging alternate notes across a full roll avoids a scan per untouched note', () => {
  let reads = 0
  const notes = Array.from({ length: 4096 }, (_, i) => {
    const hit = n(i / 16, 60, 1 / 16)
    if (i % 2 === 0) return hit
    return {
      ...hit,
      get at() {
        reads++
        return hit.at
      },
    }
  })
  const chosen = new Set(Array.from({ length: notes.length / 2 }, (_, i) => 2 * i))
  const edit = move({ notes, chosen }, 1 / 16, 0, 256)
  assert.ok(reads < notes.length * 16, reads + ' untouched onset reads')
  assert.deepEqual(edit.notes, Array.from({ length: chosen.size }, (_, i) => n((2 * i + 1) / 16, 60, 1 / 16)))
  assert.deepEqual([...edit.chosen], [...edit.notes.keys()])
})

test('overlap lookup respects a long note beside a short one at the rounding boundary', () => {
  const notes = [n(0, 60, 2), n(1e-6, 60, .25), n(1, 60), n(2, 60)]
  const edit = sdk.settle({ notes, chosen: new Set([0, 1]) })
  assert.deepEqual(edit.notes, [notes[0], notes[1], notes[3]])
  assert.deepEqual([...edit.chosen], [0, 1])
  const later = sdk.settle({ notes: [notes[0], n(.5, 60, .25), notes[2]], chosen: edit.chosen })
  assert.deepEqual(later.notes, [n(0, 60, .5), n(.5, 60, .25), notes[2]], 'A cut leaves the following gap free')
})

test('length and velocity keep to what a note can be', () => {
  const one = all([n(2, 60, 2)])
  assert.deepEqual(stretch(one, 1, 16).notes, [n(2, 60, 3)])
  assert.deepEqual(stretch(one, 90, 16).notes, [n(2, 60, 14)])
  assert.deepEqual(stretch(one, 1, 16, true).notes, [n(3, 60, 1)], 'The end stays when the start moves')
  assert.ok(stretch(one, -90, 16).notes[0].length > 0)
  assert.deepEqual(stretch(all([n(14, 60, 9)]), 1, 16).notes, [n(14, 60, 9)], 'Longer never makes a long note shorter')
  assert.equal(louder(one, 90).notes[0].velocity, 127)
  assert.equal(louder(one, -900).notes[0].velocity, 1)
})

test('the grid gets finer as a sixteenth gets wider', () => {
  assert.deepEqual([3, 5, 13, 20, 50, 61, 130].map(width => gridFor(width, 16)), [16, 4, 1, 1, 1, 0.5, 0.25])
  assert.equal(gridFor(1, 12), 12, 'Never coarser than a bar')
})

// Without installing a device, the SDK can still read and print a track as a legacy take.
test('printing the SDK pattern as a legacy take changes nothing that is heard', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { note: 60, velocity: 90, gate: 50 })
  s.setStep(1, 5, { note: 64, velocity: 70, gate: 100 })
  s.setTrack(1, { transpose: 5 })
  const before = s.messages()
  const shown = s.written(1)
  assert.deepEqual(shown, { length: 16, notes: [n(0, 60, .5, 90), n(4, 64, 1, 70)] }, 'As written, before the transpose')
  s.setTrack(1, { mute: true })
  assert.deepEqual(s.written(1), shown, 'A muted track still shows its notes')
  s.setTrack(1, { mute: false })
  s.setNotes(1, shown)
  const heard = events => events.map(({ voice, ...event }) => event)
  assert.deepEqual(heard(s.messages()), heard(before))
})

test('a generator that reads the roll does not play its own notes a second time', () => {
  // Spin Rack moves the second of two equal notes an octave up. Edited from what it
  // plays, it would take 36 and 48 as input and drop the 48, which has no row.
  const heard = s => s.messages().filter(event => event.channel === 1).map(({ voice, ...event }) => event)
  const spin = s => s.setGenerator(1, { active: 'spinrack', patches: { spinrack: { ...sdk.generatorDefaults(sdk.generators.spinrack), stepSource: 1, pass: 0 } } })
  for (const input of ['steps', 'another track']) {
    const s = new StepSequence()
    const from = input === 'steps' ? 1 : 2
    for (const at of [1, 9]) s.setStep(from, at, { note: 36, velocity: 80, gate: 100 })
    if (from === 2) s.setRouting(1, { feed: { source: 2, stage: 'pre' } })
    spin(s)
    const before = heard(s)
    assert.deepEqual(s.score(1).notes.map(hit => hit.note), [36, 48], input)
    const shown = s.written(1)
    assert.deepEqual(shown.notes.map(hit => hit.note), [36, 36], 'The roll shows what goes in')
    s.setNotes(1, shown)
    assert.deepEqual(heard(s), before, 'The first edit changes no sound: ' + input)
    assert.deepEqual(s.written(1).notes, shown.notes)
  }
})

test('a longer roll repeats at its own length and every repeat has its own voice', () => {
  const s = new StepSequence()
  s.setStep(2, 1, { note: 40, velocity: 100 })
  s.setNotes(1, { length: 48, notes: [n(0, 60), n(40, 62)] })
  assert.equal(s.bars, 3)
  assert.equal(s.tap(2, 'pre').length, 3, 'The pattern of the other track goes on')
  s.setNotes(3, { length: 32, notes: [n(0, 70), n(31, 71)] })
  assert.equal(s.bars, 6, 'Three bars and two bars meet after six')
  const starts = track => s.tap(track, 'pre').map(hit => Math.round(hit.start * 8))
  assert.deepEqual(starts(1), [0, 40, 48, 88])
  assert.deepEqual(starts(3), [0, 31, 32, 63, 64, 95])
  const on = s.messages().filter(e => e.bytes[0] >> 4 === 9)
  assert.equal(new Set(on.map(e => e.voice)).size, on.length)
  // Seven bars and five bars would need 35. The longest one still plays to its end.
  s.setNotes(1, { length: 5 * 16, notes: [n(79, 60)] })
  s.setNotes(3, { length: 7 * 16, notes: [n(111, 70)] })
  assert.equal(s.bars, 7)
  assert.deepEqual(starts(3), [111])
})

/** What a sequence sends, as [start, end, note, velocity] in sixteenths. */
const heard = (s, track = 1, stage = 'pre') => s.tap(track, stage).map(({ start, end, note, velocity }) =>
  [start, end].map(t => +((t * s.tempo) / 15).toFixed(4)).concat(note, velocity))

test('no chord has a pitch twice', () => {
  for (const scale of Object.keys(scales)) for (let root = 0; root < 12; root++) for (const chord of Object.keys(sdk.chords))
    for (let note = 0; note < 128; note++) {
      const key = { root, scale }
      if (!inKey(key, note)) continue
      const pitches = chordNotes(chord, note, key)
      assert.equal(new Set(pitches).size, pitches.length, `${chord} on ${note} in ${root} ${scale}`)
      assert.ok(pitches.every(pitch => inKey(key, pitch)))
    }
})

test('two chosen notes never sound over each other', () => {
  // Next to each other and both longer: the first ends where the second starts.
  const long = stretch(all([n(0, 60), n(1, 60)]), 1, 16)
  assert.deepEqual(long.notes, [n(0, 60, 1), n(1, 60, 2)])
  // C and C♯ both climb to D. One is left, and it stays chosen.
  const both = move(all([n(0, 60), n(0, 61)]), 0, 1, 16, C)
  assert.deepEqual([both.notes, [...both.chosen]], [[n(0, 62)], [0]])
})

test('every bar line is on the grid', () => {
  for (let bar = 1; bar <= 24; bar++) for (let width = 1; width < 200; width++) {
    const grid = gridFor(width, bar)
    assert.equal(bar % grid, 0, `${bar} steps at ${width} px`)
  }
})

test('drawing on one track leaves the pattern of another alone', () => {
  const play = (edit, length) => {
    const s = new StepSequence()
    s.clock(120, 16)
    edit(s)
    const own = s.bars
    const alone = heard(s)
    if (length) s.setNotes(2, { length: length * 16, notes: [n(0, 40)] })
    return { alone, beside: heard(s), own, bars: s.bars }
  }
  const cases = {
    'a long note at the end of the bar': s => s.setStep(1, 16, { velocity: 100, note: 60, gate: 100, time: 4 }),
    'every fifth bar': s => s.setStep(1, 1, { velocity: 100, note: 60, bar: 5, shift: 0 }),
    'a delay past the end': s => { s.setStep(1, 16, { velocity: 100, note: 60 }); s.setTrackDelay(1, 127) },
  }
  for (const [name, edit] of Object.entries(cases)) for (const length of [2, 3, 7, 12]) {
    const { alone, beside, own, bars } = play(edit, length)
    assert.equal(bars % own, 0, name + ': the pattern stays whole')
    assert.ok(bars >= length)
    const expected = Array.from({ length: bars / own }, (_, i) => alone.map(([start, end, ...rest]) =>
      [+(start + i * own * 16).toFixed(4), +(end + i * own * 16).toFixed(4), ...rest])).flat()
    assert.deepEqual(beside, expected, `${name} beside ${length} bars`)
  }
})

test('chosen bars of a song have the notes that those bars play', () => {
  // A roll of three bars beside steps that repeat after two: six bars in all.
  const song = () => {
    const s = new StepSequence()
    s.clock(120, 16)
    // One note is held into the second bar, another one all through it.
    s.setNotes(1, { length: 48, notes: [n(0, 60, 2), n(6, 67, 30), n(14, 65, 12), n(17, 62), n(46, 64, 2)] })
    s.setStep(2, 1, { velocity: 90, note: 40, bar: 2 })
    s.setStep(2, 16, { velocity: 80, note: 41, gate: 100 })
    // Held into the second of its two bars.
    s.setStep(2, 15, { velocity: 80, note: 43, gate: 100, time: 4, bar: 2 })
    return s
  }
  const tidy = x => Math.round(x * 1e6) / 1e6
  const played = s => [1, 2].map(channel => s.tap(channel, 'channel')
    .map(({ start, end, note }) => [tidy(start * 8), tidy(end * 8), note])
    .sort((a, b) => a[0] - b[0] || a[2] - b[2]))
  const whole = song()
  assert.equal(whole.bars, 6)
  // Two rounds of the song on one line, so that a choice can run over its end.
  const line = played(whole).map(hits => [0, 96].flatMap(on => hits.map(([start, end, note]) => [start + on, end + on, note])))
  for (const [first, bars] of [[0, 2], [1, 1], [1, 3], [2, 4], [4, 4], [4, 1], [5, 1], [5, 2], [1, 6], [7, 1]]) {
    const cut = song()
    // A bar lasts two seconds.
    assert.equal(cut.loopBars(first * 2, bars * 2), 0)
    const from = (first % 6) * 16, to = from + bars * 16
    // A note that began earlier and is still held sounds from the start of the file.
    const expected = line.map(hits => hits.filter(([start, end]) => start < to && end > from)
      .map(([start, end, note]) => [tidy(Math.max(from, start) - from), tidy(Math.min(end, to) - from), note])
      .sort((a, b) => a[0] - b[0] || a[2] - b[2]))
    assert.deepEqual(played(cut), expected, `${bars} bars from ${first}`)
  }
})

test('the order of the tracks does not change how long the song is', () => {
  const bars = lengths => {
    const s = new StepSequence()
    for (const [i, length] of lengths.entries()) s.setNotes(i + 1, { length: length * 16, notes: [n(0, 60)] })
    return s.bars
  }
  for (const lengths of [[3, 4, 7], [2, 5, 7], [3, 4], [16, 3]]) {
    const all = [lengths, lengths.toReversed(), [...lengths.slice(1), lengths[0]]].map(bars)
    assert.equal(new Set(all).size, 1, lengths + ' gives ' + all)
    assert.ok(all[0] >= Math.max(...lengths) && all[0] <= 16)
  }
  assert.equal(bars([3, 4]), 12)
})

test('a bar length that has no room for a drawn roll is refused, and nothing changes', () => {
  // The last note of 16 bars of 4/4. A song has at most 16 bars, so in 3/4 it has no place.
  const s = new StepSequence()
  s.setNotes(1, { length: 256, notes: [n(0, 60), n(255, 71)] })
  const state = () => [s.tempo, s.length, s.bars, s.written(1), heard(s)]
  const before = state()
  let changes = 0
  s.addEventListener('change', () => changes++)
  assert.throws(() => s.clock(120, 12), RangeError)
  assert.throws(() => s.clock(90, 12), RangeError, 'The tempo stays as well')
  assert.deepEqual([state(), changes], [before, 0])
  // More room, the same bar at another tempo, and a roll that fits are all fine.
  s.clock(120, 20)
  s.clock(90)
  assert.ok(heard(s).some(([start]) => start === 255))
  s.clock(120, 16)
  s.setNotes(1, { length: 192, notes: [n(191, 71)] })
  s.clock(120, 12)
  assert.deepEqual([s.bars, heard(s)], [16, [[191, 192, 71, 100]]])
  // Without the roll nothing is in the way.
  s.setNotes(1, undefined)
  s.clock(120, 8)
  assert.equal(s.length, 8)
})

test('the SDK reads a pattern once, in the order it plays, without installing a roll', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { velocity: 100, note: 60 })
  s.setStep(2, 1, { velocity: 100, note: 40, bar: 4 })
  assert.equal(s.bars, 4)
  assert.deepEqual([s.written(1).length, s.written(1).notes.length], [16, 1])
  assert.equal(s.written(2).length, 64)
  assert.deepEqual([s.written(5).length, s.written(5).notes.length], [16, 0], 'An empty track is one bar')
  // Devices ask which note of a chord came first.
  s.setNotes(3, { length: 16, notes: [n(0, 72), n(0, 52), n(0, 65)] })
  s.setRouting(4, { feed: { source: 3, stage: 'post' } })
  assert.deepEqual(s.written(4).notes.map(hit => hit.note), [72, 52, 65])
})

test('a busy phrase of sixteen bars is not cut', () => {
  const s = new StepSequence()
  s.clock(120, 24)
  for (let i = 1; i <= 24; i++) s.setStep(1, i, { velocity: 100, note: 60, ...(i === 24 ? { bar: 16 } : {}) })
  for (let i = 0; i < 2; i++) s.setStep(2, i + 1, { velocity: 100, note: 50 + i })
  const { length, notes } = s.written(1)
  assert.deepEqual([length, notes.length], [16 * 24, 23 * 16 + 1])
  // Three tracks of 32nds on one channel, and one of them ends the last bar with a note of its own.
  const busy = new StepSequence()
  busy.clock(120, 24)
  for (const track of [1, 2, 3]) {
    for (let i = 1; i <= 24; i++) busy.setStep(track, i, { velocity: 100, note: 50 + track })
    if (track > 1) busy.setTrack(track, { channel: 1 })
    busy.setTrackDelay(track, track)
  }
  busy.setStep(1, 24, { velocity: 100, note: 77, bar: 16, shift: 15 })
  for (const track of [4, 5, 6]) {
    for (let i = 1; i <= 24; i++) busy.setStep(track, i, { velocity: 100, note: 40 + track })
    busy.setTrack(track, { channel: 1 })
  }
  busy.setRouting(7, { feed: { source: 1, stage: 'channel', onStrip: true } })
  const all = busy.written(7)
  assert.ok(all.notes.length > 2048, all.notes.length + ' notes')
  assert.equal(all.length, 16 * 24)
  busy.setNotes(7, { length: all.length, notes: [...all.notes, n(0, 90)] })
  assert.equal(busy.tap(7, 'pre').filter(hit => hit.note === 77).length, 1, 'The note of the last bar is still there')
  assert.equal(busy.tap(7, 'pre').length, all.notes.length + 1)
  const many = Array.from({ length: 4096 }, (_, i) => n(i % 384, i % 128, 0.5))
  s.setNotes(1, { length: 384, notes: many })
  assert.equal(s.written(1).notes.length, 4096)
  assert.throws(() => s.setNotes(1, { length: 384, notes: [...many, n(0, 0)] }), /4096/)
})

test('a delayed step plays in the first lap when its pattern does not fit the song whole', () => {
  // Nine bars of pattern beside ten bars of notes. The last step of bar 9 comes 150 ms late, in bar 10.
  const s = new StepSequence()
  s.clock(120, 16)
  s.setStep(1, 16, { velocity: 100, note: 60, bar: 9, shift: 8, delayMs: 100 })
  s.setTrackDelay(1, 50)
  s.setNotes(2, { length: 160, notes: [n(0, 40)] })
  assert.equal(s.bars, 10)
  const laps = s.laps(() => s.tap(1, 'pre').map(hit => +hit.start.toFixed(3)))
  assert.deepEqual(laps, [[18.025]])
})

test('solo does not follow a send that the drawn notes replace', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { velocity: 100, note: 60 })
  s.setRouting(1, { to: 2 })
  s.setRouting(2, { feed: { source: 1, stage: 'channel', onStrip: true } })
  s.setNotes(2, { length: 16, notes: [n(0, 67)] })
  s.setChannel(2, { solo: true })
  assert.deepEqual([s.enabled(1), s.enabled(2)], [false, true], 'Track 1 is not heard on 2 any more')
  assert.deepEqual(s.tap(2, 'channel').map(hit => hit.note), [67])
  s.setChannel(2, { solo: false })
  s.setChannel(1, { solo: true })
  assert.equal(s.channelAudible(2), false)
  s.setNotes(2, undefined)
  assert.equal(s.channelAudible(2), true, 'Without the notes the send is back')
})

test('an editor looking for a pattern on a channel finds only a track that plays there', () => {
  const s = new StepSequence()
  assert.equal(s.rollTrack(2), 2)
  s.setTrack(2, { channel: 1 })
  assert.deepEqual([s.rollTrack(1), s.rollTrack(2)], [1, undefined])
  s.setTrack(1, { channel: 3 })
  assert.equal(s.rollTrack(1), 2)
  s.setLayers(5, [2])
  assert.deepEqual([s.playsInto(5, 2), s.playsInto(5, 1)], [true, false])
})

test('a legacy take plays in place of an input, once and on the same channel', () => {
  // Channel 1 goes to 2, and 2 listens to it as well. That is one connection.
  const s = new StepSequence()
  s.setStep(1, 1, { velocity: 100, note: 60 })
  s.setRouting(1, { to: 2 })
  s.setRouting(2, { feed: { source: 1, stage: 'channel', onStrip: true } })
  const on2 = () => s.tap(2, 'channel').map(hit => hit.note)
  assert.deepEqual(on2(), [60])
  s.setNotes(2, { length: 16, notes: [...s.written(2).notes, n(4, 67)] })
  assert.deepEqual(on2(), [60, 67])
  s.setNotes(2, { length: 16, notes: [] })
  assert.deepEqual(on2(), [], 'An empty roll is silent')
  s.setNotes(2, undefined)
  assert.deepEqual(on2(), [60])
  // PX 2 plays on channel 3, but its input plays on 2. So do the notes drawn over it.
  s.setTrack(2, { channel: 3 })
  assert.deepEqual([on2(), s.tap(3, 'channel').length], [[60], 0])
  s.setNotes(2, { length: 16, notes: [n(0, 61)] })
  assert.deepEqual([on2(), s.tap(3, 'channel').length], [[61], 0])
})

test('a legacy take suppresses the chosen input however it is connected', () => {
  // Keep this through every merge: a take beats a feed, and it stays on its own strip.
  for (const onStrip of [true, false]) for (const to of [2, undefined]) for (const stage of ['pre', 'post', 'channel-pre', 'channel']) {
    const s = new StepSequence()
    const name = `${stage}, ${onStrip ? 'on the strip' : 'on the track'}, MIDI To ${to ?? 'nowhere'}`
    const on = channel => s.tap(channel, 'channel').map(hit => hit.note)
    s.setStep(1, 1, { velocity: 100, note: 60 })
    if (to) s.setRouting(1, { to })
    s.setRouting(2, { feed: { source: 1, stage, ...(onStrip ? { onStrip } : {}) } })
    assert.ok(on(2).includes(60), name + ': the input plays')
    // Only a tap of the whole channel is the same connection as its MIDI To.
    const sent = to && stage !== 'channel' ? [60] : []
    s.setNotes(2, { length: 16, notes: [n(4, 67)] })
    assert.deepEqual(on(2).toSorted(), [...sent, 67], name + ': the drawn notes are in its place')
    assert.ok(s.routing(2).feed, name + ': the input stays chosen')
    // What the hidden pattern holds changes nothing.
    s.setStep(2, 5, { velocity: 100, note: 72 })
    assert.deepEqual(on(2).toSorted(), [...sent, 67], name + ': the hidden pattern stays silent')
    s.setNotes(2, undefined)
    assert.ok(on(2).includes(60) && !on(2).includes(67), name + ': the input is back')
  }
})

test('nobody changes the song through what they read', () => {
  const s = new StepSequence()
  s.setNotes(1, { length: 16, notes: [n(0, 60)] })
  s.setStep(2, 1, { velocity: 100, note: 60 })
  s.setKey({ root: 2, scale: 'Dorian' })
  for (const track of [1, 2]) {
    assert.throws(() => { s.written(track).notes[0].note = 72 }, TypeError)
    assert.throws(() => { s.written(track).notes.push(n(1, 1)) }, TypeError)
  }
  assert.throws(() => { s.key.scale = 'Nothing' }, TypeError)
  assert.equal(s.tap(1, 'pre')[0].note, 60)
})

test('a key is a root and a scale, and nothing else', () => {
  const s = new StepSequence()
  for (const key of [null, false, 0, '', 'C', [], {}, { root: 1 }, { root: 1, scale: ['Major'] }, { root: 12, scale: 'Major' }])
    assert.throws(() => s.setKey(key), JSON.stringify(key))
  assert.equal(s.key, undefined)
  assert.ok(alike([n(0, 60)], [n(1e-9, 60)]) && !alike([n(0, 60)], [n(0, 61)]))
})

test('another route keeps the notes, and an emptied roll is silent', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { note: 60, velocity: 90 })
  s.setRouting(1, { to: 3 })
  s.setNotes(1, { length: 16, notes: [n(0, 61)] })
  const now = () => s.written(1).notes.map(hit => hit.note)
  s.setTrack(1, { channel: 4 })
  assert.deepEqual(now(), [61])
  s.setNotes(1, { length: 16, notes: [] })
  assert.deepEqual([now(), s.tap(1, 'pre')], [[], []])
  s.setNotes(1, undefined)
  assert.deepEqual(now(), [60], 'Back at the pattern')
})

test('the key is kept, copied and changes no sound', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { note: 61, velocity: 90 })
  const version = s.performanceVersion
  s.setKey({ root: 2, scale: 'Dorian' })
  assert.equal(s.performanceVersion, version)
  const copy = new StepSequence()
  copy.replaceFrom(s)
  assert.deepEqual(copy.key, { root: 2, scale: 'Dorian' })
  assert.throws(() => s.setKey({ root: 12, scale: 'Major' }), RangeError)
  assert.throws(() => s.setKey({ root: 0, scale: 'toString' }), RangeError)
})

test('sixteen full tracks still fit in a song file', async t => {
  const { desk } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project, documents } = desk
  const s = project.sequence
  while (project.tracks.midi.length < 16) project.addMidiTrack()
  s.clock(120, 24)
  // Thirds take the most digits a time can have.
  const notes = Array.from({ length: 4096 }, (_, i) => n(200 + (i % 550) / 3 + 1e-3, 100 + (i % 8), 0.26666666666666666, 100))
  for (const track of project.tracks.midi) s.setNotes(track, { length: 384, notes })
  const file = documents.save()
  assert.ok(file.length > 4e6 && file.length < 6.5e6, file.length + ' bytes, and 8 MB is the limit')
})

test('a late step plays as late through a generator as without one, whatever the swing', async t => {
  const { desk } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project } = desk
  const s = project.sequence
  project.addMidiTrack()
  s.clock(120, 16)
  const played = () => s.laps(() => s.tap(1, 'pre').map(hit => [hit.start, hit.end]))
  // Step 3 is late by 100 ms. Step 16 lands on the next bar line with swing 20, and past it with 50.
  // It lasts half of a step, and then 50 ms whatever the swing is.
  for (const durationMs of [0, 50]) for (const swing of [0, 20, 50]) for (const step of [3, 16]) {
    project.tune({ audioSwing: swing })
    s.setNotePattern(1, 1, { ...s.notePattern(1), durationMs })
    for (const i of [3, 16]) s.setStep(1, i, { note: 60, velocity: i === step ? 100 : 0, gate: 50, delayMs: 100 })
    s.setNotes(1, undefined)
    s.setGenerator(1, { active: null, patches: {} })
    const alone = played()
    for (const id of ['mistcell', 'acidrain', 'notemotel']) {
      s.setNotes(1, undefined)
      s.setGenerator(1, { active: id, patches: { [id]: { ...sdk.generatorDefaults(sdk.generators[id]), stepSource: 1 } } })
      const name = `${id}, step ${step}, swing ${swing}`
      const through = played()
      assert.equal(through.length, alone.length, name)
      alone.forEach((lap, i) => {
        assert.equal(!!through[i].length, !!lap.length, name)
        if (!lap.length) return
        assert.ok(Math.abs(through[i][0][0] - lap[0][0]) < 1e-6, `${name}: ${through[i][0][0]} s, alone ${lap[0][0]} s`)
        const [end, up] = [through[i].at(-1)[1], lap[0][1]]
        assert.ok(end < up + 1e-6, `${name}: until ${end} s, alone ${up} s`)
      })
      s.setNotes(1, s.written(1))
      for (const [i, times] of played().at(-1).entries()) for (const [edge, time] of times.entries())
        assert.ok(Math.abs(time - through.at(-1)[i][edge]) < 1e-6, name + ', after an edit')
    }
  }
})

test('swing stays out of the roll, and the first edit keeps it to the millisecond', async t => {
  const { desk } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project } = desk
  const s = project.sequence
  project.addMidiTrack()
  for (const swing of [0, 20, 50]) for (const length of [16, 15]) {
    project.tune({ audioSwing: swing })
    s.clock(120, length)
    s.setNotes(1, undefined)
    s.setGenerator(1, { active: 'millrace', patches: {} })
    const before = s.tap(1, 'pre')
    const { notes } = s.written(1)
    assert.ok(notes.length > 4)
    s.setNotes(1, s.written(1))
    const after = s.tap(1, 'pre')
    assert.equal(after.length, before.length)
    const key = hit => hit.start * 1e4 + hit.note
    const [a, b] = [before, after].map(list => [...list].sort((x, y) => key(x) - key(y)))
    a.forEach((hit, i) => {
      assert.equal(b[i].note, hit.note)
      assert.ok(Math.abs(b[i].start - hit.start) < 1e-5 && Math.abs(b[i].end - hit.end) < 1e-5, `swing ${swing}, ${length} steps`)
    })
    // A drawn eighth is on the grid whatever the swing is.
    s.setNotes(1, { length, notes: [n(1, 60), n(2, 62)] })
    assert.deepEqual([...s.written(1).notes].map(hit => hit.at), [1, 2])
  }
})

test('a pattern under drawn notes neither stretches the song nor blocks another track', () => {
  const s = new StepSequence()
  const seven = { velocity: 100, note: 62, bar: 7, shift: 0 }
  s.setNotes(1, { length: 16, notes: [n(0, 60)] })
  s.setStep(1, 1, seven)
  assert.deepEqual([s.bars, heard(s)], [1, [[0, 1, 60, 100]]], 'A hidden step of every seventh bar')
  s.setGenerator(1, { active: 'junglegym', patches: {} })
  assert.equal(s.bars, 1, 'A hidden phrase of several bars')
  s.setGenerator(1, { active: null, patches: {} })
  s.setStep(2, 1, { velocity: 100, note: 64, bar: 3, shift: 0 })
  assert.equal(s.bars, 3, 'Only what plays counts')
  // Without the drawn notes the song would need 21 bars. It has at most 16, so a script
  // cannot bring the steps back. Removing the roll itself switches them off instead.
  const before = [s.written(1), s.bars, s.tap(2, 'pre')]
  assert.throws(() => s.setRouting(1, {}), RangeError)
  assert.throws(() => s.replaceRouting(Array.from({ length: 16 }, () => ({}))), RangeError)
  assert.deepEqual([s.written(1), s.bars, s.tap(2, 'pre')], before)
  s.setNotes(1, undefined)
  assert.deepEqual([s.bars, heard(s), s.pxEnabled(1)], [3, [], false])
  s.setStep(2, 1, { bar: 1 })
  s.setGenerator(1, { active: null, patches: {} })
  assert.deepEqual([s.bars, heard(s)], [7, [[0, 0.85, 62, 100]]], 'The pattern is back with its own bars')
  s.setNotes(1, { length: 16, notes: [] })
  assert.equal(s.bars, 1)
  // A device on the track plays the drawn notes, so its bars still count. Choice 2 is four bars.
  s.setChain(1, { ...s.chain(1), order: ['orbitrain'], patches: { orbitrain: { repeats: 2 } } })
  assert.equal(s.bars, 4)
})

test('a song with a pattern under drawn notes can be opened again', async t => {
  const { desk } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project, documents } = desk
  const s = project.sequence
  while (project.tracks.midi.length < 2) project.addMidiTrack()
  s.setNotes(1, { length: 16, notes: [n(0, 60)] })
  s.setStep(1, 1, { velocity: 100, note: 62, bar: 7, shift: 0 })
  s.setStep(2, 1, { velocity: 100, note: 64, bar: 3, shift: 0 })
  const file = documents.save()
  s.setNotes(1, { length: 32, notes: [] })
  documents.load(file)
  assert.equal(documents.save(), file)
  assert.equal(s.bars, 3)
})

test('the first edit keeps a delayed note out of the pass before its own step has played', () => {
  // What each of the first passes plays. The last one repeats.
  const passes = (s, track) => {
    const laps = s.laps(() => heard(s, track).sort((a, b) => a[0] - b[0]))
    return Array.from({ length: 6 }, (_, i) => laps[Math.min(i, laps.length - 1)])
  }
  const songs = {
    // Step 16 sounds 200 ms late, 75 ms into the next pass.
    'one bar': s => s.setStep(1, 16, { velocity: 90, note: 64, gate: 20, delayMs: 200 }),
    'beside notes in time': s => {
      s.setStep(1, 1, { velocity: 80, note: 60, gate: 20 })
      s.setStep(1, 16, { velocity: 90, note: 64, gate: 20, delayMs: 200 })
    },
    // Another track makes the song longer, and only the very first bar lacks the note.
    'a song of four bars': s => {
      s.setStep(1, 16, { velocity: 90, note: 64, gate: 20, delayMs: 200 })
      s.setStep(3, 1, { velocity: 90, note: 40, bar: 4, shift: 0 })
    },
    'more than one pass late': s => {
      s.clock(300, 3)
      s.setStep(1, 3, { velocity: 90, note: 64, gate: 20, delayMs: 499 })
    },
    'through the input of another track': s => {
      s.setStep(2, 16, { velocity: 90, note: 64, gate: 20, delayMs: 200 })
      s.setRouting(1, { feed: { source: 2, stage: 'post' } })
    },
    // Step 16 is one step late, so from the second pass on two equal notes start each bar.
    'on top of an equal note': s => {
      s.setStep(1, 1, { velocity: 90, note: 64, gate: 50 })
      s.setStep(1, 16, { velocity: 90, note: 64, gate: 50, delayMs: 125 })
    },
    // Both bars play the same later on, but the note of bar two is missing in the first pass.
    // The very first bar has it, so one roll of a single bar cannot say when it begins.
    'in one of two equal bars': s => {
      s.clock(120, 2)
      s.setStep(1, 1, { velocity: 90, note: 64, gate: 50, bar: 2, shift: 0 })
      s.setStep(1, 2, { velocity: 90, note: 64, gate: 50, bar: 2, shift: 1, delayMs: 375 })
      s.setNotes(2, { length: 4, notes: [] })
    },
  }
  for (const [name, write] of Object.entries(songs)) {
    const s = new StepSequence()
    s.clock(120, 16)
    write(s)
    const before = passes(s, 1)
    assert.notDeepEqual(before[0], before[5], name + ': the first pass lacks a note')
    s.setNotes(1, s.written(1))
    assert.deepEqual(passes(s, 1), before, name)
    // The notes are the same ones in a second edit.
    s.setNotes(1, s.written(1))
    assert.deepEqual(passes(s, 1), before, name + ', twice')
    const copy = new StepSequence()
    copy.replaceFrom(s)
    assert.deepEqual(passes(copy, 1), before, name + ', copied')
  }
})

test('the first edit of a muted track keeps its delayed note in its pass as well', () => {
  const s = new StepSequence()
  s.setStep(1, 16, { velocity: 90, note: 64, gate: 20, delayMs: 200 })
  s.setTrack(1, { mute: true })
  s.setNotes(1, s.written(1))
  s.setTrack(1, { mute: false })
  assert.deepEqual(s.laps(() => heard(s).map(([at]) => at)), [[], [0.6]])
})

test('a delayed note that is moved in the roll plays from the first pass on', () => {
  const s = new StepSequence()
  s.clock(120, 16)
  s.setStep(1, 16, { velocity: 90, note: 64, gate: 20, delayMs: 200 })
  const first = edit => {
    s.setNotes(1, { length: 16, notes: edit.notes })
    return s.laps(() => heard(s).map(([at]) => at))[0]
  }
  const roll = all(s.written(1).notes)
  assert.deepEqual(first(louder(roll, 10)), [], 'Louder is the same note')
  assert.deepEqual(first(stretch(roll, 1, 16)), [], 'So is a longer one')
  assert.deepEqual(first(move(roll, 0, 2, 16)), [], 'And another pitch')
  assert.deepEqual(first(add(roll.notes, [n(8, 60)])), [8], 'A new note plays at once')
  assert.deepEqual(first(move(roll, 4, 0, 16)), [4.6], 'At another time it has no step to wait for')
  assert.deepEqual(first(stretch(roll, 0.1, 16, true)), [0.7])
  assert.ok(!alike(roll.notes, [n(0.6, 64, 0.2, 90)]), 'The roll can tell it from a drawn note')
})

test('a file keeps the pass in which a drawn note first plays, and refuses a wrong one', async t => {
  const { desk } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project, documents } = desk
  const s = project.sequence
  if (!project.tracks.midi.length) project.addMidiTrack()
  s.setStep(1, 16, { velocity: 90, note: 64, gate: 20, delayMs: 200 })
  s.setNotes(1, s.written(1))
  const file = documents.save()
  s.setNotes(1, undefined)
  documents.load(file)
  assert.equal(documents.save(), file)
  assert.deepEqual([...s.laps(() => s.tap(1, 'pre').length)], [0, 1])
  const plain = new StepSequence()
  for (const late of [0, -1, 1.5, 1e9, '1', null])
    assert.throws(() => plain.setNotes(1, { length: 16, notes: [{ ...n(0, 60), late }] }), RangeError, JSON.stringify(late))
})

test('a quick drag commits its final sample once and a cancelled preview never returns', async t => {
  const { window, errors } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const grid = window.document.createElement('roll-grid')
  grid.notes = [n(2, 60, 2)]
  window.document.body.append(grid)
  await grid.updateComplete
  const surface = grid.shadowRoot.querySelector('svg[role="application"]')
  surface.setPointerCapture = () => {}
  const edits = []
  grid.addEventListener('roll-change', e => {
    edits.push(e.detail)
    grid.notes = e.detail.notes
  })
  const point = (type, at) => surface.dispatchEvent(Object.assign(new window.MouseEvent(type, {
    clientX: grid.keys + grid.x(at), clientY: grid.ruler + grid.y(60) + grid.row / 2,
  }), { pointerId: 1, pointerType: 'mouse' }))
  point('pointerdown', 3)
  point('pointermove', 5)
  point('pointermove', 6)
  point('pointerup', 7)
  await grid.updateComplete
  assert.equal(edits.length, 1)
  assert.equal(grid.notes[0].at, 6)
  point('pointerdown', 7)
  point('pointermove', 10)
  point('pointercancel', 10)
  await new Promise(done => window.requestAnimationFrame(done))
  await grid.updateComplete
  assert.equal(edits.length, 1)
  assert.equal(grid.notes[0].at, 6)
  assert.equal(grid.draft, undefined)
  assert.deepEqual(errors, [])
  grid.remove()
})

test('lifting and replacing one finger keeps a pinch out of the score', async t => {
  const { window } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const grid = window.document.createElement('roll-grid')
  window.document.body.append(grid)
  await grid.updateComplete
  const surface = grid.shadowRoot.querySelector('svg[role="application"]')
  surface.setPointerCapture = () => {}
  const edits = []
  grid.addEventListener('roll-change', e => edits.push(e.detail))
  const touch = (type, pointerId, at) => surface.dispatchEvent(Object.assign(new window.MouseEvent(type, {
    clientX: grid.keys + grid.x(at), clientY: grid.ruler + grid.h / 2,
  }), { pointerId, pointerType: 'touch' }))
  touch('pointerdown', 1, 2)
  touch('pointerdown', 2, 6)
  touch('pointerup', 2, 6)
  touch('lostpointercapture', 2, 6)
  touch('pointerdown', 3, 6)
  touch('pointercancel', 3, 6)
  touch('pointerdown', 4, 6)
  const width = grid.steps
  touch('pointermove', 4, 8)
  touch('pointerup', 4, 8)
  touch('pointerup', 1, 2)
  assert.deepEqual(edits, [])
  assert.ok(grid.steps < width)
  grid.remove()
})

test('a pinch goes on when one finger lifts and comes back, and never draws a note', async t => {
  const { window, errors } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const grid = window.document.createElement('roll-grid')
  window.document.body.append(grid)
  await grid.updateComplete
  const surface = grid.shadowRoot.querySelector('svg[role="application"]')
  surface.setPointerCapture = () => {}
  const edits = []
  grid.addEventListener('roll-change', e => edits.push(e.detail))
  const touch = (type, pointerId, x, y = 120) => surface.dispatchEvent(Object.assign(new window.MouseEvent(type, {
    clientX: grid.keys + x, clientY: grid.ruler + y,
  }), { pointerId, pointerType: 'touch' }))
  // A browser captures every finger by itself and tells of the end of it after the lift.
  const lift = (id, x) => { touch('pointerup', id, x); touch('lostpointercapture', id, x) }
  touch('pointerdown', 1, 100)
  touch('pointerdown', 2, 200)
  const wide = grid.steps
  // A palm beside the two fingers comes and goes without a say.
  touch('pointerdown', 3, 400)
  lift(3, 400)
  touch('pointermove', 2, 300)
  assert.ok(grid.steps < wide, 'The pinch survives the palm')
  lift(2, 300)
  const before = grid.steps
  touch('pointerdown', 2, 200)
  touch('pointermove', 2, 300)
  lift(2, 300)
  lift(1, 100)
  assert.deepEqual(edits, [])
  assert.ok(grid.steps < before, 'The finger that came back zooms again')
  // With all fingers gone, the next one draws.
  touch('pointerdown', 4, 100)
  lift(4, 100)
  assert.equal(edits.length, 1)
  assert.deepEqual(errors, [])
  grid.remove()
})

test('a grid needs the address of an installed device, even with a selected track and notes', async t => {
  const { api, desk, window } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project, sequence, transport, documents } = desk
  while (project.tracks.midi.length < 2) project.addMidiTrack()
  sequence.selectChannel(1)
  sequence.installRoll(1)
  sequence.setNotes(1, { length: 16, notes: [n(0, 65)] })
  sequence.setStep(2, 1, { note: 64, velocity: 100 })
  const before = documents.save()
  const roll = Object.assign(window.document.createElement('piano-roll'), { sequence, transport })
  window.document.body.append(roll)
  assert.equal(roll.show, undefined)
  for (const [channel, track] of [[undefined, undefined], [1, undefined], [undefined, 1], [2, 1], [2, 2]]) {
    Object.assign(roll, { channel, track })
    await roll.updateComplete
    assert.equal(roll.shadowRoot.querySelector('roll-grid'), null, 'No device at ' + [channel, track])
  }
  const stage = window.document.createElement('div')
  window.document.body.append(stage)
  api.render(api.catalogPreview(transport, 1, 'roll'), stage)
  const preview = stage.querySelector('piano-roll')
  await preview.updateComplete
  const grid = preview.shadowRoot.querySelector('roll-grid')
  assert.ok(grid.hasAttribute('inert'))
  assert.equal(grid.notes.length, 0, 'The picker never shows a real device’s notes')
  assert.equal(sequence.selectedChannel, 1)
  assert.equal(documents.save(), before)
  stage.remove()
  roll.remove()
})

test('changing the addressed lane resets the drawing tool and starts a fresh cursor', async t => {
  const { desk, window } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project, sequence, transport } = desk
  while (project.tracks.midi.length < 2) project.addMidiTrack()
  sequence.setTrack(2, { channel: 1 })
  for (const lane of [1, 2]) sequence.installRoll(lane)
  const roll = Object.assign(window.document.createElement('piano-roll'), {
    sequence, transport, channel: 1, track: 1,
  })
  window.document.body.append(roll)
  await roll.updateComplete
  const grid = roll.shadowRoot.querySelector('roll-grid')
  await grid.updateComplete
  grid.cursor = { at: 8, note: 64 }
  grid.last = { length: 5, velocity: 80 }
  roll.chord = 'Triad'
  await roll.updateComplete
  roll.track = 2
  await roll.updateComplete
  const next = roll.shadowRoot.querySelector('roll-grid')
  await next.updateComplete
  next.renderRoot.firstElementChild.dispatchEvent(new window.KeyboardEvent('keydown', {
    key: 'Enter', bubbles: true, composed: true, cancelable: true,
  }))
  assert.deepEqual(Array.from(sequence.written(2).notes, hit => ({ ...hit })), [n(0, 60)])
  assert.equal(sequence.written(1).notes.length, 0)
  roll.remove()
})

test('a chain roll edits its own lane and ignores a release after its owner is replaced', async t => {
  const { desk, window } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project, sequence, transport } = desk
  while (project.tracks.midi.length < 2) project.addMidiTrack()
  sequence.renameChannel(1, 'Bass')
  sequence.setTrack(2, { channel: 1 })
  sequence.setStep(2, 1, { note: 55, velocity: 100 })
  sequence.installRoll(2)
  sequence.selectChannel(2)
  const roll = Object.assign(window.document.createElement('piano-roll'), {
    sequence, transport, channel: 1, track: 2,
  })
  window.document.body.append(roll)
  await roll.updateComplete
  const grid = roll.shadowRoot.querySelector('roll-grid')
  assert.equal(grid.track, 2)
  assert.match(grid.label, /Bass.*Lane 02/)
  assert.equal(grid.notes.length, 0, 'No PX notes on the new grid')
  assert.equal(sequence.selectedChannel, 2)
  const write = note => grid.dispatchEvent(new window.CustomEvent('roll-change', {
    detail: { length: 16, notes: [n(0, note)] },
  }))
  sequence.selectChannel(1)
  await roll.updateComplete
  write(72)
  assert.equal(sequence.routing(1).take, undefined)
  assert.equal(sequence.written(2).notes[0].note, 72)
  await roll.updateComplete
  sequence.setStep(2, 1, { note: 51, velocity: 100 })
  await roll.updateComplete
  assert.deepEqual(Array.from(grid.notes, hit => hit.note), [72])
  assert.deepEqual(Array.from(sequence.tap(2, 'pre'), hit => hit.note).sort(), [51, 72])
  sequence.setNotes(2, { length: 16, notes: [n(0, 73)] })
  write(67)
  assert.equal(sequence.written(2).notes[0].note, 73, 'A stale release cannot overwrite a newer edit')
  await roll.updateComplete
  sequence.setNotes(2, undefined)
  write(67)
  assert.equal(sequence.hasRoll(2), false, 'A stale release cannot recreate a removed device')
  sequence.installRoll(2)
  await roll.updateComplete
  sequence.setNotes(2, undefined)
  sequence.installRoll(2)
  write(67)
  assert.equal(sequence.written(2).notes.length, 0, 'A same-tick reinstall gets a new owner even with an identical grid')
  await roll.updateComplete
  project.removeMidiTrack(2)
  assert.equal(project.addMidiTrack(), 2)
  sequence.setTrack(2, { channel: 1 })
  sequence.installRoll(2)
  write(67)
  assert.equal(sequence.written(2).notes.length, 0, 'A fresh device on a reused track keeps its notes')
  roll.remove()
})

test('Piano Roll moves from the chain to its own window and returns without changing the song', async t => {
  const { desk, api, window, errors } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project, sequence, desktop, shell, windows, documents, launcher } = desk
  while (project.tracks.midi.length < 2) project.addMidiTrack()
  const settle = async () => {
    for (let i = 0; i < 4; i++) await new Promise(done => setTimeout(done))
    await shell.updateComplete
  }
  const deep = (selector, root = shell) => [
    ...(root.shadowRoot ? deep(selector, root.shadowRoot) : []),
    ...[...root.children].flatMap(el => [...(el.matches(selector) ? [el] : []), ...deep(selector, el)]),
  ]
  assert.equal(desktop.apps.some(app => app.id === 'roll'), false)
  assert.equal(shell.shortcuts.includes('roll'), false)
  assert.equal(launcher.apps.some(app => app.id === 'roll'), false)
  const uid = api.addDevice(project, 1, 'roll')
  sequence.renameChannel(1, 'Bass')
  sequence.selectChannel(1)
  await desktop.open('midi')
  await settle()
  const row = () => deep('rack-device[data-device="roll"]').find(el => el.brokenOut !== undefined)
  const grid = () => deep('roll-grid')[0]
  assert.equal(deep('roll-grid').length, 1)
  const before = documents.save()
  deep('button[aria-label="Open Piano Roll in its own window"]', row())[0].click()
  await settle()
  const id = windows.idOf(1, uid)
  assert.ok(id)
  assert.ok(deep(`desktop-window#desktop-${id}`)[0].hasAttribute('opaque'))
  assert.ok(row().brokenOut)
  await windows.open(1, uid)
  await settle()
  assert.equal(desktop.active, id)
  assert.equal(deep('roll-grid').length, 1)
  assert.equal(documents.save(), before)
  sequence.selectChannel(2)
  desktop.close('midi')
  await settle()
  assert.equal(grid().track, 1)
  assert.match(grid().label, /Bass/)
  grid().dispatchEvent(new window.CustomEvent('roll-change', { detail: { length: 16, notes: [n(1, 55)] } }))
  await settle()
  assert.equal(sequence.written(1).notes[0].note, 55)
  assert.equal(sequence.routing(2).take, undefined)
  const edited = documents.save()
  desktop.close(id)
  sequence.selectChannel(1)
  await desktop.open('midi')
  await settle()
  assert.equal(grid().notes[0].note, 55)
  assert.equal(documents.save(), edited)
  deep('button[aria-label="Remove Piano Roll"]', row())[0].click()
  await settle()
  assert.equal(deep('roll-grid').length, 0)
  desktop.close('midi')
  await settle()
  assert.deepEqual(errors, [])
})

test('an empty roll never gives the PX meter a combined generator signal', async t => {
  const { api, desk, window } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const { project, sequence, transport } = desk
  if (!project.tracks.midi.length) project.addMidiTrack()
  sequence.setStep(1, 1, { note: 60, velocity: 80 })
  sequence.setGenerator(1, { active: 'millrace', layer: true, patches: {} })
  const chain = Object.assign(window.document.createElement('music-track-chain'), {
    project, transport, sequence, channel: 1,
  })
  const pxTap = () => {
    const devices = chain.devices
    const index = devices.findIndex(device => device.entry.key === 'px')
    assert.ok(index >= 0)
    return chain.tap(devices, index)
  }
  assert.equal(pxTap(), undefined)
  api.addDevice(project, 1, 'roll')
  assert.equal(pxTap(), undefined)
})

test('shorter bars cancel a drag beyond the new end even if the notes have not changed', async t => {
  const { window } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const grid = window.document.createElement('roll-grid')
  window.document.body.append(grid)
  await grid.updateComplete
  const surface = grid.shadowRoot.querySelector('svg[role="application"]')
  surface.setPointerCapture = () => {}
  const edits = []
  grid.addEventListener('roll-change', e => edits.push(e.detail))
  grid.fitted = false
  grid.left = 160
  const point = type => surface.dispatchEvent(Object.assign(new window.MouseEvent(type, {
    clientX: grid.keys + grid.w / 2, clientY: grid.ruler + grid.h / 2,
  }), { pointerId: 1, pointerType: 'mouse' }))
  point('pointerdown')
  assert.ok(grid.draft.notes[0].at > 128)
  grid.bar = 8
  grid.most = 128
  await grid.updateComplete
  point('pointerup')
  assert.deepEqual(edits, [])
  assert.ok(grid.left + grid.steps <= grid.most * 1.05)
  grid.remove()
})

test('Enter after the bars became shorter writes on the grid', async t => {
  const { window } = (await import('./midi/desk-page.mjs')).musicDesk(t)
  const grid = window.document.createElement('roll-grid')
  window.document.body.append(grid)
  await grid.updateComplete
  const edits = []
  grid.addEventListener('roll-change', e => edits.push(e.detail))
  // The cursor stands in a bar that goes away, and the view ends between two steps.
  Object.assign(grid, { fitted: false, left: 160, cursor: { at: 168, note: 60 }, bar: 8, most: 128 })
  await grid.updateComplete
  assert.notEqual(grid.left % grid.grid, 0)
  grid.shadowRoot.querySelector('svg[role="application"]').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  const { at } = edits.at(-1).notes[0]
  assert.equal(at % grid.grid, 0)
  assert.ok(at >= grid.left && at < grid.most, String(at))
  grid.remove()
})
