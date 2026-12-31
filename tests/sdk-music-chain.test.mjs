import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ChainLevels, MusicProject, addDevice, effectCount, addableDevices, catalog, deviceNames, devicesOn, laneOf, noteSources, ownSound, placeExists, placeLabel, silence, stripOf,
  trackDevices,
} from './midi/workstation.mjs'

test('Apps keeps a device only while it cannot go on a track', () => {
  const rest = catalog().filter(({ offTrack }) => offTrack)
  assert.ok(rest.length)
  for (const { key } of rest)
    for (const app of [key.replace(':', '-'), key.split(':').at(-1)])
      assert.ok(!deviceNames.has(app), app + ' has to stay in Apps')
  for (const app of ['midi', 'mixer', 'input', 'notes', 'bindings', 'interface', 'wallpaper'])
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
  assert.deepEqual(brief(noteSources(project, 2)), [['px', 'PX 02', true]])
})

test('a device that makes its own notes is a source, and stops being one while bypassed', t => {
  const { project, sequence } = desk(t)
  sequence.editChain(1, { add: 'orbitloom' })
  assert.deepEqual(noteSources(project, 1), [
    { kind: 'device', title: 'Orbit Loom', channel: 1, key: 'chain:orbitloom', uid: '1:chain:orbitloom' },
  ])
  sequence.editChain(1, { bypass: 'orbitloom', off: true })
  assert.deepEqual(brief(noteSources(project, 1)), [['px', 'PX 01', true]])
})

test('a silent track gives the first reason that its own data proves', t => {
  const { project, sequence, write } = desk(t)
  const part = patch => sequence.setChannel(1, { ...sequence.channel(1), ...patch })
  assert.equal(silence(project, 1), 'No notes')
  write(1)
  assert.equal(silence(project, 1), 'No instrument')
  assert.equal(silence(project, 1, true), undefined, 'A MIDI port plays it')
  sequence.editChain(1, { add: 'range' })
  sequence.editChain(1, { set: { lowNote: 100, highNote: 110 } })
  assert.equal(silence(project, 1), 'Note range stops every note')
  sequence.editChain(1, { remove: 'range' })
  sequence.editChain(1, { add: 'glassfin' })
  project.routeAudio(1, 'off')
  assert.equal(silence(project, 1), 'No audio output')
  project.routeAudio(1, project.addAudioTrack())
  assert.equal(silence(project, 1), undefined)
  sequence.editChain(1, { bypass: 'glassfin', off: true })
  assert.equal(silence(project, 1), 'Glassfin bypassed')
  sequence.editChain(1, { bypass: 'glassfin', off: false })
  part({ volume: 0 })
  assert.equal(silence(project, 1), 'Volume is at zero')
  part({ volume: 100, mute: true })
  assert.equal(silence(project, 1), 'Muted')
  part({ mute: false })
  sequence.setChannel(2, { ...sequence.channel(2), solo: true })
  assert.equal(silence(project, 1), 'Another track is soloed')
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

test('the FX number of a track counts the effects in its chain and on its audio strip', () => {
  const project = new MusicProject()
  project.addMidiTrack()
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
})
