import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ChainLevels, TrackLevels, generators, MusicProject, canShowSource, deviceReader, addDevice, effectCount, addable, addableDevices, catalog, deviceNames, devicesOn, laneOf, noteSources, ownSound, placeExists, placeLabel, stripOf,
  stripPlaces, trackDevices,
} from './midi/workstation.mjs'

test('the launcher finds all Constellation devices on tracks and leaves tools in Apps', () => {
  for (const { key } of catalog().filter(({ key }) => key.startsWith('constellation:')))
    assert.ok(deviceNames.has(key.replace(':', '-')), key)
  for (const app of ['midi', 'mixer', 'bindings', 'interface', 'wallpaper'])
    assert.ok(!deviceNames.has(app), app + ' is a tool')
  assert.ok(!deviceNames.has('roll'), 'A Piano Roll needs its own device address')
  assert.equal(addableDevices('track').filter(({ key }) => key === 'roll').length, 1)
  for (const app of ['steps', 'wf33', 'agate', 'generate-millrace', 'midi-effects'])
    assert.ok(deviceNames.has(app), app + ' belongs on a track')
  assert.equal(deviceNames.has('sampler'), false)
  assert.equal(catalog().some(({ key }) => key === 'sampler'), false)
  const windowed = addableDevices('track').filter(({ key }) => /^(px|wf33|generator|constellation|studio)\b/.test(key))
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

const part = note => ({ length: 16, notes: [{ at: 4, note, length: 2, velocity: 81 }] })

test('Piano Roll moves across processors without rewriting or reordering upstream notes', t => {
  const { project, sequence, write } = desk(t)
  write(1)
  addDevice(project, 1, 'chain:pitch')
  sequence.editChain(1, { set: { semitones: 7 } })
  const uid = addDevice(project, 1, 'roll')
  const rows = () => devicesOn(project, 1)
  const roll = () => rows().find(d => d.uid === uid)
  const pitches = () => sequence.score(1).notes.map(n => n.note)
  const sources = () => noteSources(project, 1).map(s => s.uid)
  assert.deepEqual(rows().map(d => d.uid), ['1:px', '1:chain:pitch', uid])
  assert.deepEqual(sources(), ['1:px'])
  assert.deepEqual(sequence.written(1).notes, [])
  sequence.setNotes(1, part(62))
  assert.deepEqual(sources(), ['1:px', uid])
  assert.deepEqual(pitches(), [67, 62])
  assert.ok(roll().canMoveTo(0))
  roll().moveTo(0)
  assert.deepEqual(rows().map(d => d.uid), [uid, '1:px', '1:chain:pitch'])
  assert.deepEqual(sources(), [uid, '1:px'])
  assert.deepEqual(pitches(), [67, 69])
  assert.deepEqual(sequence.generator(1).stages.map(s => s.id), ['px'])
  roll().setBypassed(true)
  assert.deepEqual(sources(), ['1:px'])
  assert.deepEqual(pitches(), [67])
  assert.deepEqual(sequence.written(1), part(62))
  roll().setBypassed(false)
  sequence.setNotes(1, { length: 16, notes: [] })
  assert.deepEqual(sources(), ['1:px'])
  assert.deepEqual(pitches(), [67])
  roll().remove()
  assert.deepEqual(pitches(), [67])
})

test('a Piano Roll at the head stays ahead of a newly installed PX and generator', t => {
  const { project, sequence, write } = desk(t)
  const uid = addDevice(project, 1, 'roll')
  addDevice(project, 1, 'px')
  write(1)
  addDevice(project, 1, 'generator:millrace')
  sequence.setNotes(1, part(54))
  const expected = [uid, '1:px', '1:generator:millrace']
  assert.deepEqual(devicesOn(project, 1).map(d => d.uid), expected)
  assert.deepEqual(noteSources(project, 1).map(s => s.uid), expected)
  assert.deepEqual(sequence.written(1), part(54))
})

test('a saved empty Piano Roll also precedes a newly added follower', t => {
  const { project, sequence } = desk(t)
  sequence.setRouting(1, { take: { active: false, length: 16, notes: [] } })
  addDevice(project, 1, 'generator:acidrain')
  sequence.setNotes(1, part(55))
  assert.deepEqual(devicesOn(project, 1).map(d => d.uid), ['1:roll', '1:generator:acidrain'])
  assert.deepEqual(sequence.score(1, '@1:acidrain').notes.map(n => n.note), [55])
})

test('the source list keeps the PX strikes driving a follower before the roll', t => {
  const { project, sequence, write } = desk(t)
  write(1)
  sequence.setGenerator(1, { active: 'acidrain', patches: {} })
  const follower = sequence.generator(1)
  follower.patches.acidrain.stepSource = 1
  sequence.setGenerator(1, follower)
  addDevice(project, 1, 'roll')
  sequence.setNotes(1, part(47))
  assert.deepEqual(noteSources(project, 1).map(s => s.uid), ['1:px', '1:generator:acidrain', '1:roll'])
})

test('a monitored input and matching MIDI To appear once beside a private Piano Roll', t => {
  const { project, sequence, write } = desk(t)
  write(1)
  sequence.renameChannel(1, 'Bass')
  sequence.setRouting(1, { to: 2 })
  sequence.setRouting(2, { feed: { source: 1, stage: 'channel', onStrip: true } })
  addDevice(project, 2, 'roll')
  sequence.setNotes(2, part(62))
  assert.deepEqual(brief(noteSources(project, 2)), [
    ['track', 'CH 01 · Bass', false], ['notes', 'Piano Roll', false],
  ])
  assert.deepEqual(sequence.score(2).notes.map(n => n.note), [60, 62])
  assert.deepEqual(sequence.written(2), part(62))
  assert.deepEqual(sequence.steps(1)[0].note, 60)
})

test('two copies of a generator on either side of a Piano Roll keep their own source links', t => {
  const { project, sequence } = desk(t)
  const before = addDevice(project, 1, 'chain:orbitloom')
  const roll = addDevice(project, 1, 'roll')
  const after = addDevice(project, 1, 'chain:orbitloom')
  sequence.setNotes(1, part(55))
  const sources = noteSources(project, 1)
  assert.deepEqual(sources.map(s => s.uid), [before, roll, after])
  assert.notEqual(sources[0].title, sources[2].title)
  assert.deepEqual(sequence.written(1), part(55))
})

test('a replaced roll rejects stale source links and device gestures on the same lane', t => {
  const { project, sequence } = desk(t)
  const add = () => {
    addDevice(project, 1, 'roll')
    sequence.setNotes(1, part(59))
  }
  add()
  const [source] = noteSources(project, 1)
  const read = deviceReader(project, devicesOn(project, 1)[0])
  assert.ok(read())
  assert.ok(canShowSource(source, project))
  assert.ok(!canShowSource({ ...source, track: 2 }, project))
  read().remove()
  add()
  assert.equal(read(), undefined)
  assert.ok(!canShowSource(source, project))
  assert.ok(canShowSource(noteSources(project, 1)[0], project))
})

test('another lane routed here neither occupies nor opens the local roll', t => {
  const { project, sequence } = desk(t)
  addDevice(project, 2, 'roll')
  sequence.setNotes(2, part(66))
  sequence.setTrack(2, { channel: 1 })
  const available = () => addable(1, project).some(d => d.key === 'roll')
  assert.ok(available())
  assert.equal(addDevice(project, 1, 'roll'), '1:roll')
  assert.ok(!available())
  assert.deepEqual(sequence.written(1).notes, [])
  sequence.setNotes(1, part(49))
  const second = devicesOn(project, 1).find(d => d.uid === '1:roll@2')
  second.setBypassed(true)
  assert.deepEqual(sequence.score(1).notes.map(n => n.note), [49])
  second.remove()
  assert.deepEqual(sequence.written(1), part(49))
  assert.ok(!sequence.hasRoll(2))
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
  const capture = t.mock.method(sequence, 'chainVelocities')
  const levels = new ChainLevels(sequence)
  const at = tap => levels.read(1, tap, 0.001)
  assert.equal(at({ lane: 1 }), 100)
  assert.equal(at({ before: 'velocity' }), 100)
  const softer = at({ before: 'range' })
  assert.ok(softer > 0 && softer < 100, String(softer))
  assert.equal(at({ before: undefined }), 0, 'The range lets nothing out')
  assert.equal(capture.mock.callCount(), 1, 'all device meters share one chain pass')
  const lap = t.mock.method(sequence, 'heardLap')
  const sample = levels.sample(1, 0.001)
  assert.equal(sample({ lane: 1 }), 100)
  assert.equal(sample({ before: 'velocity' }), 100)
  assert.equal(sample({ before: 'range' }), softer)
  assert.equal(sample({ before: undefined }), 0)
  assert.equal(lap.mock.callCount(), 1, 'all four taps share a single clock reading')
  sequence.editChain(1, { bypass: 'range', off: true })
  assert.equal(at({ before: undefined }), softer)
  assert.equal(at({ before: 'velocity' }), 100)
  assert.equal(capture.mock.callCount(), 2, 'one new pass after an edit')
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

test('the EQ peer list names the strips from a single pass over their inputs', t => {
  const { project, sequence } = desk(t)
  const first = project.addAudioTrack()
  project.addAudioTrack()
  project.receive('Wf33', 1)
  project.routeAudio(1, first)
  sequence.renameChannel(1, 'Bass')
  const inputs = project.audioInputSources.bind(project)
  let reads = 0
  project.audioInputSources = () => {
    reads++
    return inputs()
  }
  const peers = stripPlaces(project)
  assert.equal(reads, 1)
  for (const { id, name } of peers) assert.equal(name, placeLabel(project, id))
  sequence.renameChannel(1, 'Lead')
  assert.match(stripPlaces(project).find(row => row.id === first).name, /Lead/)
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

test('reading the device list leaves patch copies to the editor', t => {
  const { project, sequence } = desk(t)
  for (const id of ['pitch', 'timing', 'glassfin']) addDevice(project, 1, 'chain:' + id)
  sequence.editChain(1, { bypass: 'timing', off: true })
  const read = sequence.chain.bind(sequence)
  let copies = 0
  sequence.chain = n => { copies++; return read(n) }
  const rows = trackDevices(project, 1, false)
  assert.deepEqual(rows.map(row => [row.entry.key, row.bypassed]), [
    ['chain:pitch', false], ['chain:timing', true], ['chain:glassfin', false],
  ])
  assert.equal(copies, 0)
  const timing = rows[1]
  timing.setBypassed(false)
  assert.equal(trackDevices(project, 1, false)[1].bypassed, false)
  assert.ok(timing.settings.read())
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

test('Notes from keeps independent links for layered copies of the same MIDI generator', t => {
  const { project, sequence } = desk(t)
  const first = addDevice(project, 1, 'chain:orbitloom')
  const second = addDevice(project, 1, 'chain:orbitloom')
  const row = uid => trackDevices(project, 1).find(device => device.uid === uid)
  const sources = () => noteSources(project, 1).filter(s => s.kind === 'device')
  const links = () => sources().map(s => s.uid)
  assert.notEqual(first, second)
  for (const uid of [first, second]) sequence.editChain(1, { layer: row(uid).chainId, on: true })
  assert.deepEqual(links(), [first, second])
  assert.equal(new Set(sources().map(s => s.title)).size, 2, 'the two header buttons need distinct labels')
  const title = sources()[1].title
  row(first).setBypassed(true)
  assert.deepEqual(links(), [second])
  assert.equal(sources()[0].title, title)
  row(first).setBypassed(false)
  row(second).moveTo(0)
  assert.deepEqual(links(), [second, first])
})

test('Notes from puts a copy after the PX inserted between it and its bypassed original', t => {
  const { project, sequence } = desk(t)
  const first = addDevice(project, 1, 'chain:orbitloom')
  const px = addDevice(project, 1, 'px')
  sequence.setStep(1, 1, { note: 60, velocity: 96 })
  const second = addDevice(project, 1, 'chain:orbitloom')
  const row = uid => trackDevices(project, 1).find(device => device.uid === uid)
  sequence.editChain(1, { layer: row(second).chainId, on: true })
  row(first).setBypassed(true)
  assert.deepEqual(sequence.noteOrder(1), [row(first).chainId, '@1:px', row(second).chainId])
  assert.deepEqual(noteSources(project, 1).map(s => s.uid), [px, second])
})

test('a restart after a mid-song recall refreshes every chain tap and track meter', t => {
  const project = new MusicProject()
  t.after(() => project.close())
  const s = project.sequence
  s.clock(120, 16)
  s.setBars(4)
  const patch = Object.fromEntries(generators.onedrop.dials.map(d => [d.key, d.value]))
  patch.velocity0 = 34
  for (let i = 0; i < 16; i++) patch['Bvelocity' + i] = 113
  const use = extra => s.setGenerator(1, { active: 'onedrop', patches: { onedrop: { ...patch, ...extra } } })
  use({})
  s.editChain(1, { add: 'pitch' })
  s.editChain(1, { add: 'velocity' })
  use({ cue: 2, armed: 15.9, boundary: 16 })
  s.advanceGenerators(2.001, true)
  assert.equal(s.hasPlayedBars(), true)
  const chain = new ChainLevels(s)
  const tracks = new TrackLevels(s)
  const read = (view, before, pos) => view.read(1, { before }, pos)
  assert.equal(read(chain, undefined, 2.001), 113)
  assert.equal(tracks.read(1, 'pre', 2.001), 113)
  s.forgetPlayedBars()
  assert.equal(read(chain, undefined, .001), 113)
  assert.equal(read(chain, 'velocity', .001), 113)
  assert.equal(tracks.read(1, 'pre', .001), 113)
})
