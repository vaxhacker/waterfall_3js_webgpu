import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicDocuments, MusicProject, MusicTransport, addDevice, exportPlan, mixKey, songHistory,
} from './midi/workstation.mjs'

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  const documents = new MusicDocuments(project, transport)
  t.after(() => {
    transport.close()
    project.close()
  })
  project.sequence.clock(120, 16)
  project.sequence.setBars(2)
  project.tune({ audioSwing: 0 })
  return { project, sequence: project.sequence, documents }
}

function mapping(key, steps, patch = {}) {
  return {
    key, low: -100, high: 100, division: 4, length: steps.length, glide: 0, muted: false,
    values: Array.from({ length: 24 }, (_, i) => steps[i] ?? 0),
    ...patch,
  }
}

test('one PX19 plays four destinations at their own length, division and glide on the song clock', t => {
  const { project, sequence } = desk(t)
  const pan1 = mixKey(project.addAudioTrack(), 'Pan')
  const pan2 = mixKey(project.addAudioTrack(), 'Pan')
  const panReturn = 'audioTapeAPan'
  if (!project.returns.includes('A')) assert.equal(project.addReturn(), 'A')

  // MIDI patterns continue to belong to their respective note chains.
  const tracks = [project.addMidiTrack(), project.addMidiTrack()]
  for (const n of tracks) {
    addDevice(project, n, 'px')
    sequence.setStep(n, 1, { note: 48 + n, velocity: 75 })
  }
  addDevice(project, tracks[0], 'studio:synth')
  const sweep = 'audioSynthSweep'
  project.tune({ [pan1]: 12, [pan2]: -7, [panReturn]: 3, [sweep]: 29 })
  const notes = tracks.map(n => sequence.score(n).notes)
  assert.ok(notes.every(part => part.length))

  sequence.setPx19({
    on: true,
    mappings: [
      mapping(pan1, [0, 50, 100]),
      mapping(pan2, [100, 0], { division: 1 }),
      mapping(panReturn, [0, 100], { division: 2, glide: 100 }),
      mapping(sweep, [0, 100], { low: 12, high: 56, division: 8 }),
    ],
  })
  const valuesAt = frame => [frame[pan1], frame[pan2], frame[panReturn], frame[sweep]]
  const checkpoints = [
    [0, [-100, 100, 100, 12]],
    [0.0625, [-100, 100, 50, 56]],
    [0.125, [0, 100, 0, 12]],
    [0.25, [100, 100, -100, 12]],
    [0.375, [-100, 100, 0, 12]],
    [0.5, [0, -100, 100, 12]],
    [2, [0, 100, 100, 12]],
  ]
  // Seek in both directions. Step 17 is the second step of the three-step sequence.
  for (const [time, values] of [...checkpoints, ...checkpoints.toReversed()]) {
    assert.deepEqual(valuesAt(project.playbackFrame(time)), values, 'live at ' + time)
    assert.deepEqual(valuesAt(project.frame(time, true, true)), values, 'offline at ' + time)
  }
  assert.deepEqual(valuesAt(project.settings), [12, -7, 3, 29])
  assert.deepEqual(tracks.map(n => sequence.score(n).notes), notes)
  assert.deepEqual(valuesAt(exportPlan(project, undefined, true).frame), checkpoints[0][1])
  sequence.clock(60, 16)
  assert.deepEqual(valuesAt(project.playbackFrame(0.25)), [0, 100, 0, 12])
})

test('PX19 mute and bypass restore the latest authored knob values', t => {
  const { project, sequence } = desk(t)
  const a = mixKey(project.addAudioTrack(), 'Pan')
  const b = mixKey(project.addAudioTrack(), 'Pan')
  project.tune({ [a]: 7, [b]: 11 })
  const program = { on: true, mappings: [mapping(a, [100]), mapping(b, [0])] }
  const read = () => {
    const frame = project.playbackFrame(0.25)
    return [frame[a], frame[b]]
  }
  assert.deepEqual(read(), [7, 11])
  sequence.setPx19(program)
  assert.deepEqual(read(), [100, -100])
  project.tune({ [a]: 9, [b]: 13 })
  sequence.setPx19({ ...program, mappings: [{ ...program.mappings[0], muted: true }, program.mappings[1]] })
  assert.deepEqual(read(), [9, -100])
  sequence.setPx19({ ...program, on: false })
  assert.deepEqual(read(), [9, 13])

  // A frame or caller-owned object must never become editable song state.
  program.mappings[0].values.fill(0)
  const readback = sequence.px19()
  readback.mappings[0].values.fill(0)
  const stored = sequence.px19()
  assert.equal(stored.mappings[0].values[0], 100)
  sequence.setPx19({ ...stored, on: true })
  assert.deepEqual(read(), [100, -100])
})

test('PX19 keeps authored performance and Undo history through save, reload and older songs', t => {
  const { project, sequence, documents } = desk(t)
  const pan = mixKey(project.addAudioTrack(), 'Pan')
  const track = project.addMidiTrack()
  sequence.setStep(track, 1, { note: 64, velocity: 89 })
  const legacy = sequence.pattern(track)
  legacy.on = true
  Object.assign(legacy.lanes[0], { key: pan, low: -31, high: -31, glide: 0, muted: false })
  legacy.lanes[1].muted = true
  sequence.setPattern(track, legacy)
  const old = documents.save()
  assert.equal(JSON.parse(old).px19, undefined)
  const read = () => project.playbackFrame(0.25)[pan]
  assert.equal(read(), -31)

  const history = songHistory(t, documents)
  const program = { on: true, mappings: [mapping(pan, [0, 50, 100], { division: 2, glide: 25 })] }
  sequence.setPx19(program)
  history.look()
  const edited = documents.save()
  assert.deepEqual(JSON.parse(edited).px19, program)
  assert.equal(read(), -100)
  assert.ok(history.undo())
  assert.equal(documents.save(), old)
  assert.equal(read(), -31)
  assert.ok(history.redo())
  assert.equal(documents.save(), edited)

  const fresh = desk(t)
  fresh.documents.load(edited)
  assert.equal(fresh.documents.save(), edited)
  assert.deepEqual(fresh.sequence.px19(), program)
  assert.deepEqual(fresh.sequence.pattern(track), legacy)
  fresh.documents.load(old)
  assert.equal(fresh.documents.save(), old)
  assert.deepEqual(fresh.sequence.px19(), { on: true, mappings: [] })
  assert.equal(fresh.project.playbackFrame(0.25)[pan], -31)
})

test('PX19 rejects duplicate destinations and invalid step data without partially loading a song', t => {
  const { project, sequence, documents } = desk(t)
  const pan = mixKey(project.addAudioTrack(), 'Pan')
  const program = { on: true, mappings: [mapping(pan, [0, 75])] }
  sequence.setPx19(program)
  const before = documents.save()
  const duplicate = { ...program, mappings: [program.mappings[0], { ...program.mappings[0], muted: true }] }
  assert.throws(() => sequence.setPx19(duplicate))
  assert.throws(() => sequence.setPx19({
    ...program, mappings: [{ ...program.mappings[0], values: [0, NaN] }],
  }))
  for (const px19 of [
    duplicate,
    { ...program, mappings: [{ ...program.mappings[0], length: 25 }] },
    { ...program, mappings: [{ ...program.mappings[0], key: 'audioTempo' }] },
  ]) {
    const damaged = { ...JSON.parse(before), px19 }
    assert.throws(() => documents.load(JSON.stringify(damaged)))
    assert.equal(documents.save(), before)
  }
  assert.deepEqual(sequence.px19(), program)
})

test('PX19 loses a removed target without disturbing another mapping or taking over a reused strip', t => {
  const { project, sequence } = desk(t)
  const first = project.addAudioTrack()
  const second = project.addAudioTrack()
  const a = mixKey(first, 'Pan')
  const b = mixKey(second, 'Pan')
  sequence.setPx19({ on: true, mappings: [mapping(a, [100]), mapping(b, [0])] })
  assert.equal(project.playbackFrame(0.25)[a], 100)
  project.removeAudioTrack(first)
  assert.equal(project.addAudioTrack(), first)
  const frame = project.playbackFrame(0.25)
  assert.equal(frame[a], project.settings[a])
  assert.equal(frame[b], -100)
})

test('PX19 keeps a return send available in a stem when its first step is silent', t => {
  const { project, sequence } = desk(t)
  const source = project.addAudioTrack()
  const stem = project.addAudioTrack()
  if (!project.returns.includes('A')) assert.equal(project.addReturn(), 'A')
  project.routeReturn('A', stem)
  project.setSend(source, 'A', -60)
  const send = mixKey(source, 'TapeA')
  const hasSource = () => exportPlan(project, stem).includes(source)
  assert.equal(hasSource(), false)
  const program = { on: true, mappings: [mapping(send, [0, 100], { low: -60, high: -12 })] }
  sequence.setPx19(program)
  assert.equal(project.playbackFrame(0)[send], -60)
  assert.equal(project.playbackFrame(0.125)[send], -12)
  assert.equal(hasSource(), true)
  sequence.setPx19({ ...program, on: false })
  assert.equal(hasSource(), false)
})

test('a WF-33 mapping changes rendered notes and bypass restores the original audio', t => {
  const restoreBuffer = Object.getOwnPropertyDescriptor(globalThis, 'AudioBuffer')
  globalThis.AudioBuffer = class {
    constructor({ length, numberOfChannels, sampleRate }) {
      Object.assign(this, { length, numberOfChannels, sampleRate, duration: length / sampleRate })
      this.channels = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
    }
    getChannelData(channel) {
      return this.channels[channel]
    }
  }
  t.after(() => {
    if (restoreBuffer) Object.defineProperty(globalThis, 'AudioBuffer', restoreBuffer)
    else delete globalThis.AudioBuffer
  })
  const { project, sequence, documents } = desk(t)
  const track = project.addMidiTrack()
  addDevice(project, track, 'wf33')
  addDevice(project, track, 'px')
  sequence.setStep(track, 1, { note: 57, velocity: 100 })
  const key = 'audioWf33Bright'
  project.tune({ [key]: 25 })
  const authored = project.settings[key]
  const render = () => project.receiver.render(undefined, project.performance, true).getChannelData(0)
  const before = render()
  assert.ok(before.some(sample => Math.abs(sample) > 0.001))
  const program = { on: true, mappings: [mapping(key, [0, 100], { low: -20, high: 65 })] }
  sequence.setPx19(program)
  assert.equal(project.receiverVoice, undefined)
  const after = render()
  assert.ok(after.some((sample, i) => Math.abs(sample - before[i]) > 0.001))
  const saved = documents.save()
  assert.equal(project.settings[key], authored)
  sequence.setPx19({ ...program, on: false })
  assert.deepEqual(render(), before)
  documents.load(saved)
  assert.deepEqual(render(), after)
})
