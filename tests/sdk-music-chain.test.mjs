import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ChainLevels, MusicProject, addDevice, effectCount, addableDevices, catalog, deviceNames, devicesOn, laneOf, noteSources, ownSound, placeExists, placeLabel, stripOf,
  trackDevices,
} from './midi/workstation.mjs'

test('the launcher finds all Constellation devices on tracks and leaves tools in Apps', () => {
  for (const { key } of catalog().filter(({ key }) => key.startsWith('constellation:')))
    assert.ok(deviceNames.has(key.replace(':', '-')), key)
  for (const app of ['midi', 'mixer', 'bindings', 'interface', 'wallpaper'])
    assert.ok(!deviceNames.has(app), app + ' is a tool')
  for (const app of ['steps', 'wf33', 'sampler', 'agate', 'generate-millrace', 'midi-effects'])
    assert.ok(deviceNames.has(app), app + ' belongs on a track')
  const windowed = addableDevices('track').filter(({ key }) => /^(px|wf33|sampler|generator|constellation|studio)\b/.test(key))
  assert.equal(deviceNames.size, windowed.length + 2, 'Each of them once, the note tools together, and Avenue')
})

function desk(t, tracks = 2) {
  const project = new MusicProject()
  t.after(() => project.close())
  for (let i = 0; i < tracks; i++) project.addMidiTrack()
  const { sequence } = project
  const write = (n, velocity = 100) => sequence.setStep(n, 1, { note: 60, velocity })
  return { project, sequence, write }
}
const brief = sources => sources.map(({ kind, title, empty = false }) => [kind, title, empty])

test('a track names what plays its notes', t => {
  const { project, sequence, write } = desk(t)
  assert.deepEqual(noteSources(project, 1), [])
  addDevice(project, 1, 'px')
  const steps = { kind: 'px', title: 'PX 01', channel: 1, key: 'px', uid: '1:px' }
  assert.deepEqual(noteSources(project, 1), [{ ...steps, empty: true }])
  write(1)
  assert.deepEqual(noteSources(project, 1), [steps])
  sequence.setGenerator(1, { active: 'millrace', patches: {} })
  assert.deepEqual(brief(noteSources(project, 1)), [['generator', 'Millrace', false]], 'The steps are replaced')
  sequence.setGenerator(1, { active: 'millrace', layer: true, patches: {} })
  assert.deepEqual(brief(noteSources(project, 1)), [
    ['generator', 'Millrace', false],
    ['px', 'PX 01', false],
  ])
})

test('two lanes with the same generator each keep their own note source', t => {
  const { project, sequence } = desk(t)
  sequence.setTrack(2, { channel: 1 })
  for (const lane of [1, 2]) sequence.setGenerator(lane, { active: 'millrace', patches: {} })
  const sources = noteSources(project, 1)
  assert.deepEqual(sources.map(source => source.uid), ['1:generator:millrace', '1:generator:millrace@2'])
  assert.notEqual(sources[0].title, sources[1].title)
})

test('a track that another one plays into names it, even when its own steps are empty', t => {
  const { project, sequence, write } = desk(t)
  write(1)
  sequence.renameChannel(1, 'Bass')
  sequence.setRouting(1, { ...sequence.routing(1), to: 2 })
  assert.deepEqual(brief(noteSources(project, 2)), [['track', 'CH 01 · Bass', false]])
  sequence.setChannel(1, { ...sequence.channel(1), mute: true })
  assert.deepEqual(brief(noteSources(project, 2)), [])
})

test('a device that makes its own notes is a source, and stops being one while bypassed', t => {
  const { project, sequence } = desk(t)
  sequence.editChain(1, { add: 'orbitloom' })
  assert.deepEqual(noteSources(project, 1), [
    { kind: 'device', title: 'Orbit Loom', channel: 1, key: 'chain:orbitloom', uid: '1:chain:orbitloom' },
  ])
  sequence.editChain(1, { bypass: 'orbitloom', off: true })
  assert.deepEqual(brief(noteSources(project, 1)), [])
})

test('a track that sounds without notes is measured at its own strip', t => {
  const { project } = desk(t, 3)
  addDevice(project, 1, 'chain:glassfin')
  assert.equal(ownSound(project, 1), undefined, 'It needs notes, which the meter shows')
  addDevice(project, 2, 'constellation:foreverfalls')
  const bus = project.audioTo(2)
  assert.ok(project.tracks.audio.includes(bus))
  assert.equal(ownSound(project, 2), bus)
  // The strip carries the sound of two tracks now.
  project.routeAudio(3, bus)
  assert.equal(ownSound(project, 2), undefined)
  project.routeAudio(3, 'off')
  assert.equal(ownSound(project, 2), bus)
  project.routeAudio(2, 'off')
  assert.equal(ownSound(project, 2), undefined)
})

test('each device shows the notes that leave it', t => {
  const { sequence, write } = desk(t)
  write(1, 100)
  // The tools are stored behind the instrument. They still work in this order.
  for (const add of ['glassfin', 'velocity', 'range']) sequence.editChain(1, { add })
  sequence.editChain(1, { set: { curve: -80, lowNote: 100, highNote: 110 } })
  const levels = new ChainLevels(sequence)
  const at = tap => levels.read(1, tap, 0.001)
  assert.equal(at({ lane: 1 }), 100)
  assert.equal(at({ before: 'velocity' }), 100)
  const softer = at({ before: 'range' })
  assert.ok(softer > 0 && softer < 100, String(softer))
  assert.equal(at({ before: undefined }), 0, 'The range lets nothing out')
  assert.equal(levels.read(1, { lane: 1 }, undefined), 0, 'A stopped song shows nothing')
  sequence.setChannel(1, { ...sequence.channel(1), mute: true })
  assert.equal(at({ lane: 1 }), 0)
})

test('an editor pinned to a channel finds the steps that play on it', t => {
  const { sequence } = desk(t, 3)
  assert.equal(sequence.sourceOn(2), 2)
  sequence.setTrack(2, { ...sequence.track(2), channel: 3 })
  assert.equal(sequence.sourceOn(2), undefined)
  assert.equal(sequence.sourceOn(3), 3)
  sequence.selectChannel(3)
  assert.equal(sequence.editorSource, 3)
  assert.equal(laneOf({ uid: '3:px@2', channel: 3 }), 2)
  assert.equal(laneOf({ uid: '3:px', channel: 3 }), 3)
})

test('a chain belongs to a MIDI track or to an audio strip', t => {
  const { project, sequence } = desk(t, 1)
  const bus = project.addAudioTrack()
  sequence.renameChannel(1, 'Bass')
  assert.equal(placeLabel(project, 1), 'CH 01 · Bass')
  assert.equal(placeLabel(project, bus), 'Audio 1')
  assert.equal(placeLabel(project, 'Master'), 'Main')
  assert.ok(placeExists(project, bus) && placeExists(project, 'TapeA') && !placeExists(project, 2))
  project.removeAudioTrack(bus)
  assert.equal(placeExists(project, bus), false)
  assert.deepEqual(devicesOn(project, 2), [])
  addDevice(project, 1, 'chain:pitch')
  assert.deepEqual(devicesOn(project, 1).map(d => d.uid), trackDevices(project, 1).map(d => d.uid))
  project.routeAudio(1, 'off')
  assert.equal(stripOf(project, { channel: 1 }), undefined)
})

test('the FX number of a track counts the effects in its chain and on its audio strip', t => {
  const { project, sequence } = desk(t)
  addDevice(project, 1, 'chain:pitch')
  addDevice(project, 1, 'wf33')
  assert.equal(effectCount(project, 1), 0, 'A note tool and an instrument are no effects')
  addDevice(project, 1, 'strip:Reverb')
  addDevice(project, 1, 'strip:Avenue')
  assert.equal(effectCount(project, 1), 2)
  addDevice(project, 1, 'chain:cabinet')
  assert.equal(effectCount(project, 1), 3)
  devicesOn(project, 1).find(d => d.uid.endsWith(':Reverb')).remove()
  assert.equal(effectCount(project, 1), 2)
  sequence.editChain(1, { bypass: 'cabinet', off: true })
  addDevice(project, 1, 'constellation:bentreed')
  project.routeAudio(2, project.audioTo(1))
  const check = (channel, count) => {
    assert.equal(effectCount(project, channel), count)
    assert.equal(trackDevices(project, channel).filter(d => d.entry.kind === 'effect').length, count)
  }
  check(1, 3)
  check(2, 2)
  check(3, 0)
  project.routeAudio(1, 'off')
  check(1, 1)
})

test('reading strip connections and device switches leaves the editable song alone', t => {
  const { sequence } = desk(t)
  sequence.setStep(1, 12, { note: 60, velocity: 80 })
  assert.equal(sequence.sourceSummary(1).written, true)
  assert.equal(sequence.sourceSummary(1, 8).written, false, 'the shorter loop omits step 12')
  sequence.setRouting(2, {
    feed: { source: 1, stage: 'channel-pre', onStrip: true },
    take: { active: true, length: 16, notes: [{ at: 1, length: 1, note: 60, velocity: 90 }] },
  })
  sequence.editChain(2, { add: 'pitch' })
  sequence.editChain(2, { bypass: 'pitch', off: true })
  const route = sequence.routing(2)
  const chain = sequence.chain(2)
  const summary = sequence.routeSummary(2)
  const layout = sequence.chainLayout(2)
  assert.deepEqual(summary, { feed: route.feed, to: route.to, pianoRoll: true })
  assert.deepEqual(layout, { order: chain.order, bypassed: chain.bypassed })
  summary.feed.source = 4
  layout.bypassed.pop()
  layout.order.pop()
  assert.deepEqual(sequence.routing(2), route)
  assert.deepEqual(sequence.chain(2), chain)
})

test('PX follows its writing lane while MIDI processors and mixer follow the receiving channel', t => {
  const { project, sequence } = desk(t)
  sequence.clock(120, 16)
  sequence.setTrack(2, { channel: 1 })
  for (const i of [1, 3]) sequence.setStep(2, i, { note: 60, velocity: 80 })
  sequence.editChain(1, { add: 'pitch' })
  project.tune({ shapeA: 'Square', rateA: 2, syncA: false, envelopeA: false, depthA: 100, phaseA: 0 })
  const original = sequence.messages()
  const before = sequence.version
  project.modRoutes = [
    { uid: '2:px', key: 'note1', bit: 1, amount: 3 / 127 },
    { uid: '2:px', key: 'velocity3', bit: 1, amount: 7 / 127 },
    { uid: '1:chain:pitch', key: 'semitones', bit: 1, amount: 12 / 96 },
    { uid: '1:mixer', key: 'pan', bit: 1, amount: 1 },
  ]
  const notes = () => sequence.score(1).notes.map(({ note, velocity }) => [note, velocity])
  assert.deepEqual(notes(), [[75, 80], [48, 73]])
  assert.deepEqual(sequence.messages().filter(e => e.bytes[0] === 0x90).map(e => e.bytes.slice(1)), notes())
  assert.equal(sequence.channel(1).pan, 127)
  assert.equal(sequence.channel(1, false).pan, 64)
  assert.equal(sequence.channel(2).pan, 64)
  assert.equal(sequence.steps(2)[0].note, 60)
  assert.equal(sequence.chain(1).values.semitones, 0)
  assert.equal(sequence.version, before, 'route edits invalidate playback without editing any step')
  project.bypassedApps = ['lfo']
  assert.deepEqual(sequence.messages(), original)
  project.bypassedApps = []
  sequence.editChain(1, { bypass: 'pitch', off: true })
  assert.deepEqual(notes(), [[63, 80], [60, 73]])
  project.modRoutes = []
  assert.deepEqual(sequence.messages(), original)
})

test('both an implicit generator and an ordered generator hear the lane modulation', t => {
  const { project, sequence } = desk(t, 1)
  project.tune({ shapeA: 'Square', rateA: 0.1, syncA: false, envelopeA: false, depthA: 100, phaseA: 0 })
  for (const source of [{ active: 'rill' }, { active: null, stages: [{ id: 'rill', after: 0 }] }]) {
    sequence.setGenerator(1, { ...source, patches: {} })
    const before = sequence.generator(1)
    const pitches = () => sequence.score(1).notes.map(hit => hit.note)
    const plain = pitches()
    assert.ok(plain.length > 0)
    project.modRoutes = [{ uid: '1:generator:rill', key: 'root', bit: 1, amount: 12 / 60 }]
    assert.deepEqual(pitches(), plain.map(note => note + 12))
    assert.deepEqual(sequence.generator(1), before)
    project.modRoutes = []
    assert.deepEqual(pitches(), plain)
  }
})

test('EF endpoint renders read the same score independently and leave the authored notes alone', t => {
  const { project, sequence, write } = desk(t, 1)
  write(1)
  project.modRoutes = [{ uid: '1:px', key: 'note1', bit: 16, amount: -12 / 127 }]
  const note = () => sequence.score(1).notes[0].note
  const start = note()
  assert.equal(project.sampleEnvelope(0, note), 60)
  assert.equal(project.sampleEnvelope(1, note), 48)
  assert.equal(note(), start)
  assert.equal(sequence.steps(1)[0].note, 60)
})
