// The piano roll without a page: keys, chords, note edits, and what the engine plays.
// Pointers, zoom and the picture are checked in the browser, in sdk-music-piano-roll-browser.mjs.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['scales', 'roll-notes', 'sequence'].map(name => `export * from '@waterfallmusic/sdk/${name}'`).join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const sdk = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const { add, chordNotes, gridFor, inKey, louder, move, nearest, pitchName, remove, scales, step, stepsBetween, stretch, StepSequence } = sdk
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
})

test('length and velocity keep to what a note can be', () => {
  const one = all([n(2, 60, 2)])
  assert.deepEqual(stretch(one, 1, 16).notes, [n(2, 60, 3)])
  assert.deepEqual(stretch(one, 90, 16).notes, [n(2, 60, 14)])
  assert.deepEqual(stretch(one, 1, 16, true).notes, [n(3, 60, 1)], 'The end stays when the start moves')
  assert.ok(stretch(one, -90, 16).notes[0].length > 0)
  assert.equal(louder(one, 90).notes[0].velocity, 127)
  assert.equal(louder(one, -900).notes[0].velocity, 1)
})

test('the grid gets finer as a sixteenth gets wider', () => {
  assert.deepEqual([3, 5, 13, 20, 50, 61, 130].map(width => gridFor(width, 16)), [16, 4, 1, 1, 1, 0.5, 0.25])
  assert.equal(gridFor(1, 12), 12, 'Never coarser than a bar')
})

test('the roll shows what the track plays and the first edit changes nothing that is heard', () => {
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

test('undoing a route keeps the notes, and an emptied roll is silent', () => {
  const s = new StepSequence()
  s.setStep(1, 1, { note: 60, velocity: 90 })
  s.setRouting(1, { to: 3 })
  s.setNotes(1, { length: 16, notes: [n(0, 61)] })
  const now = () => s.written(1).notes.map(hit => hit.note)
  s.undoRouting()
  assert.deepEqual([now(), s.routing(1).to], [[61], undefined])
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
