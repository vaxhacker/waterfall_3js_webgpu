// Envelope Factory without its window: the shapes, the followers on a fake sound, and the
// way through a song, its files and its history to the dial.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  EnvelopePlayer, MusicDocuments, MusicProject, MusicTransport, addDevice, defaultRack, editRow, envelopePrograms, freshRack,
  gatesOf, gridHits, levelAt, mixKey, neededFollowers, programSource, readRack, songHistory, studioApp, usedEnvelopes,
} from './midi/workstation.mjs'
import { browserTest } from './midi/shared-process.mjs'

// The lane IDs that songs are saved with.
const [beat, , notes, struck] = [64, 65, 66, 67]
const [main, bass] = [68, 69]
const near = (actual, expected, message) =>
  assert.ok(Math.abs(actual - expected) < 1e-6, `${message ?? 'level'}: ${actual}, not ${expected}`)
// Straight lines, so that every level can be worked out by hand.
const line = { from: 'beat:4', attack: 100, hold: 50, decay: 100, sustain: 50, release: 200, curve: 0, velocity: 100 }

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  const docs = new MusicDocuments(project, transport)
  t.after(() => { transport.close(); project.close() })
  // 120 BPM, so a beat is half a second and a bar two seconds.
  project.sequence.clock(120, 16)
  project.tune({ audioSwing: 0 })
  return { project, sequence: project.sequence, docs }
}

test('an envelope goes through its five stages, and a new start takes off from where it was', () => {
  const gates = gatesOf(line, [{ start: 1, end: 1.4, velocity: 127 }])
  const at = seconds => levelAt(line, gates, seconds)
  for (const [seconds, level] of [[.9, 0], [1, 0], [1.05, .5], [1.1, 1], [1.14, 1], [1.2, .75], [1.3, .5], [1.5, .25], [1.6, 0], [9, 0]])
    near(at(seconds), level, 'at ' + seconds)
  const again = gatesOf(line, [{ start: 1, end: 1.4, velocity: 127 }, { start: 1.5, end: 2, velocity: 127 }])
  near(levelAt(line, again, 1.5), .25)
  near(levelAt(line, again, 1.55), .625)
  // The notes of a chord are one start, as loud as the loudest and as long as the longest.
  const chord = gatesOf(line, [{ start: 1, end: 1.2, velocity: 40 }, { start: 1.0004, end: 1.4, velocity: 127 }])
  assert.equal(chord.length, 1)
  assert.deepEqual([chord[0].end, chord[0].peak], [1.4, 1])
  // Half of the velocity dial takes back half of what a soft note lacks.
  near(gatesOf({ ...line, velocity: 50 }, [{ start: 0, end: 1, velocity: 0 }])[0].peak, .5)
})

test('beats count from the bar line, also in seven eight', () => {
  const starts = (...args) => gridHits(...args).map(hit => hit.start)
  const sixteenth = .125
  assert.deepEqual(starts('beat:4', 1.9, 2, sixteenth), [0, .5, 1, 1.5])
  // Fourteen sixteenths: the fourth beat is cut short and the next bar starts on time.
  assert.deepEqual(starts('beat:4', 1.75, 1.75, sixteenth), [0, .5, 1, 1.5, 1.75])
  assert.deepEqual(starts('bar:2', 9, 2, sixteenth), [0, 4, 8])
})

test('a rack takes only complete rows with values that the dials can show', () => {
  assert.deepEqual(readRack(JSON.parse(JSON.stringify(defaultRack))), freshRack)
  for (const { name, patch } of envelopePrograms) assert.ok(readRack(patch), name)
  const broken = patch => () => editRow(freshRack, beat, patch)
  for (const patch of [{ attack: -1 }, { decay: 0 }, { sustain: 101 }, { curve: NaN }, { from: 'beat:3' }, { from: 'sound:5' }, { from: 'Main' }, { extra: 1 }])
    assert.throws(broken(patch), undefined, JSON.stringify(patch))
  for (const value of [null, [], {}, { shapes: [], followers: [] }, { ...defaultRack, more: 1 }])
    assert.throws(() => readRack(value))
})

/** A sound whose peak the test sets. It counts who is listening. */
function room() {
  const param = () => ({ value: 0 })
  const ctx = {
    sampleRate: 48000,
    createBiquadFilter: () => ({ frequency: param(), connect: node => node, disconnect() {} }),
  }
  const state = { ctx, peak: 0, open: [] }
  const hearing = {
    context: () => state.ctx,
    open(source) {
      state.open.push(source)
      return {
        node: { context: state.ctx, connect: node => node, disconnect() {} },
        close: () => state.open.splice(state.open.indexOf(source), 1),
      }
    },
    meter: () => ({ peaks: () => [state.peak, state.peak / 2], disconnect() {} }),
  }
  return { state, hearing }
}

test('a follower goes with the sound at its own speed, and only listens while something takes it', () => {
  let rack = editRow(freshRack, main, { from: 'Falls', gain: 0, attack: 100, release: 200 })
  const { state, hearing } = room()
  const player = new EnvelopePlayer(() => rack, () => 0, hearing)
  player.advance(0, .01, new Set())
  assert.deepEqual(state.open, [])
  state.peak = .8
  const taken = new Set([main])
  // 100 ms is its time constant: after that long it has covered 63 % of the way.
  for (let i = 0; i < 10; i++) player.advance(i / 100, .01, taken)
  near(player.level(main), .8 * (1 - Math.exp(-1)))
  assert.deepEqual(state.open, ['Falls'])
  state.peak = 0
  const top = player.level(main)
  player.advance(1, .2, taken)
  near(player.level(main), top * Math.exp(-1))
  // A tick without any time in it, as after a seek, moves nothing.
  state.peak = 1
  const before = player.level(main)
  player.advance(0, 0, taken)
  near(player.level(main), before)
  rack = editRow(rack, main, { from: 'Main' })
  player.advance(0, .01, taken)
  assert.deepEqual(state.open, ['Main'])
  // No sound any more, as when the song stops.
  state.ctx = undefined
  player.advance(0, .01, taken)
  assert.deepEqual([state.open, player.level(main)], [[], 0])
})

test('an open window keeps all four followers listening', () => {
  const { state, hearing } = room()
  const player = new EnvelopePlayer(() => freshRack, () => 0, hearing)
  const close = player.watch()
  player.advance(0, .01, new Set())
  assert.equal(state.open.length, 4)
  close()
  close()
  player.advance(0, .01, new Set())
  assert.equal(state.open.length, 0)
})

test('a sound sets off its envelope once per hit, and wakes the follower it needs', () => {
  const rack = editRow(editRow(freshRack, bass, { gain: 0, attack: 0, release: 0 }), struck, {
    from: 'sound:2', attack: 0, hold: 0, decay: 100, sustain: 0, release: 100, curve: 0,
  })
  const taken = new Set([struck])
  assert.deepEqual([...neededFollowers(rack, taken)], [1])
  const { state, hearing } = room()
  const player = new EnvelopePlayer(() => rack, () => 0, hearing)
  const step = peak => {
    state.peak = peak
    player.advance(0, .05, taken)
    return player.level(struck)
  }
  assert.equal(step(.2), 0)
  near(step(.9), 1)
  // Still loud, so it is the same hit.
  near(step(.9), .5)
  // Between a third and a half nothing changes.
  near(step(.4), 0)
  assert.equal(step(.9), 0)
  step(.1)
  near(step(.9), 1)
})

test('a beat and the notes of a track move a dial, and the switch of the app rests them', t => {
  const { project, sequence } = desk(t)
  const pan = mixKey(project.addAudioTrack(), 'Pan')
  const channel = project.addMidiTrack()
  addDevice(project, channel, 'px')
  sequence.setEnvelopes(editRow(editRow(freshRack, beat, { ...line }), notes, { ...line, from: `notes:${channel}` }))
  const at = seconds => {
    project.envelopes.advance(seconds, 0, usedEnvelopes(project.settings))
    return project.playbackFrame(seconds)[pan]
  }
  project.route({ key: pan, bit: 16, lane: beat, amount: 1 })
  assert.deepEqual([...usedEnvelopes(project.settings)], [beat])
  const rest = at(0)
  assert.equal(rest, project.settings[pan])
  assert.ok(at(.1) > at(.05) && at(.05) > rest)
  near(at(.6), at(.1), 'each beat is the same')
  studioApp(project, 'envelopes').setBypassed(true)
  assert.equal(at(.1), rest)
  // The sidechain shares the socket. Its switch leaves the envelopes alone.
  studioApp(project, 'envelopes').setBypassed(false)
  studioApp(project, 'sensor').setBypassed(true)
  assert.ok(at(.1) > rest)

  project.route({ key: pan, bit: 16, lane: notes, amount: 1 })
  assert.equal(at(.1), rest, 'no notes yet')
  // The second step starts at 125 ms.
  sequence.setStep(channel, 1, { note: 60, velocity: 127 })
  assert.equal(at(.1), rest)
  assert.ok(at(.2) > rest)
})

test('a song keeps its envelopes, and Undo names and returns each edit', async t => {
  const { project, sequence, docs } = desk(t)
  const first = docs.save()
  // A song that never touched them says nothing about them.
  assert.equal(JSON.parse(first).envelopes, undefined)
  const history = songHistory(t, docs)
  sequence.setEnvelopes(editRow(sequence.envelopes, beat, { attack: 40 }))
  // History looks at the song once the current task is over.
  await new Promise(setImmediate)
  const edited = docs.save()
  assert.equal(JSON.parse(edited).envelopes.shapes[0].attack, 40)
  assert.match(history.step(history.line.at).name, /Envelope 1 · Attack/)
  assert.ok(history.undo())
  assert.equal(docs.save(), first)
  assert.deepEqual(sequence.envelopes, freshRack)
  const other = desk(t)
  other.docs.load(edited)
  assert.equal(other.docs.save(), edited)
  for (const envelopes of [null, {}, freshRack, { ...JSON.parse(edited).envelopes, more: 1 }]) {
    assert.throws(() => docs.load(JSON.stringify({ ...JSON.parse(edited), envelopes })))
    assert.equal(docs.save(), first)
  }
  assert.equal(project.sequence.tempo, 120)
})

browserTest(() => {})('its presets change the envelopes and leave every mapping where it is', t => {
  const { project, sequence } = desk(t)
  const pan = mixKey(project.addAudioTrack(), 'Pan')
  project.route({ key: pan, bit: 16, lane: main, amount: .5 })
  const { routes, chainLanes } = project.settings
  const source = programSource(studioApp(project, 'envelopes'))
  const factory = source.list().filter(item => item.bank === 'Factory')
  assert.deepEqual(factory.map(item => item.name), ['Default', ...envelopePrograms.map(({ name }) => name)])
  for (const item of factory) {
    source.load(item.id)
    assert.deepEqual(source.current(), { id: item.id, edited: false }, item.name)
  }
  assert.deepEqual(sequence.envelopes, readRack(envelopePrograms.at(-1).patch))
  assert.deepEqual([project.settings.routes, project.settings.chainLanes], [routes, chainLanes])
})
