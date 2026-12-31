import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicDocuments, MusicProject, MusicTransport, addDevice, audioTrackLimit, busAudible, canBypass, canMoveTo,
  catalog, devicesOn, laneOf, mixerBuses, noteSources, trackDevices,
} from './midi/workstation.mjs'

// An edit of a device changes what it says and nothing else. A refused one changes nothing.
function desk(t, midi = 0, audio = 0) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  for (let i = 0; i < midi; i++) project.addMidiTrack()
  const strips = Array.from({ length: audio }, () => project.addAudioTrack())
  return { project, s: project.sequence, strips, docs: new MusicDocuments(project, transport) }
}
const keys = (project, n) => trackDevices(project, n).map(d => d.entry.key)
const on = (project, n, key) => trackDevices(project, n).find(d => d.entry.key === key)
/** Each strip but the first listens to the one before it. */
const fill = (project, strips) => strips.slice(1).forEach((bus, i) => project.listenTo(bus, strips[i]))
const heard = (project, n) => {
  const bus = project.audioTo(n)
  return project.tracks.audio.includes(bus) && busAudible(project.settings, bus) && !!project.audioInputs().get(bus)
}

test('with 16 audio tracks a new instrument shares a strip and is heard', t => {
  const { project, strips } = desk(t, 2, audioTrackLimit)
  const [falls, second] = strips
  project.routeAudio(2, falls)
  addDevice(project, 2, 'wf33')
  addDevice(project, 1, 'wf33')
  assert.equal(project.receiver.channel, 1)
  assert.equal(project.audioTo(1), second, 'Nothing else plays into this one')
  assert.ok(heard(project, 1))
  assert.equal(project.tracks.audio.length, audioTrackLimit)

  // Every strip is in use now, and the one with the same number is muted.
  fill(project, strips)
  const n = project.addMidiTrack()
  project.routeAudio(n, 'off')
  project.tune({ ['audioMix' + strips[n - 1] + 'Mute']: 1 })
  addDevice(project, n, 'chain:glassfin')
  assert.ok(heard(project, n))
  assert.equal(project.tracks.audio.length, audioTrackLimit)
})

test('a strip outside the first 16 never makes a seventeenth audio track', t => {
  const { project } = desk(t, 1)
  for (const { id } of mixerBuses.slice(1, 1 + audioTrackLimit)) project.routeAudio(1, id)
  project.routeAudio(1, 'off')
  assert.ok(!project.tracks.audio.includes(mixerBuses[0].id))
  addDevice(project, 1, 'studio:bells')
  assert.equal(project.tracks.audio.length, audioTrackLimit)
  assert.ok(heard(project, 1))
})

test('an effect that finds no strip of its own is refused and changes nothing', t => {
  const { project, strips, docs } = desk(t, 1, audioTrackLimit)
  fill(project, strips)
  project.routeAudio(project.addMidiTrack(), strips[0])
  const before = docs.save()
  assert.throws(() => addDevice(project, 1, 'strip:Reverb'), /16\/16 audio tracks are in use/)
  assert.equal(docs.save(), before)
})

const instrument = catalog().filter(row => row.key.startsWith('chain:') && row.kind === 'instrument')
test('a new instrument goes ahead of the effects that work on it', t => {
  for (const { key } of instrument) {
    const { project } = desk(t, 1)
    for (const id of ['amp', 'timing', 'cabinet']) addDevice(project, 1, 'chain:' + id)
    addDevice(project, 1, key)
    assert.deepEqual(keys(project, 1), ['px', 'chain:timing', key, 'chain:amp', 'chain:cabinet'], key)
  }
})

test('no drag leaves an effect without a sound to work on', t => {
  const { project, s } = desk(t, 1)
  for (const id of ['pitch', 'glassfin', 'spectraveil', 'amp', 'cabinet']) addDevice(project, 1, 'chain:' + id)
  const rows = () => trackDevices(project, 1).filter(d => d.index !== undefined)
  const places = key => rows().map((_, to) => to).filter(to => canMoveTo(on(project, 1, 'chain:' + key), to))
  assert.deepEqual(places('amp'), [2, 4])
  assert.deepEqual(places('cabinet'), [2, 3])
  assert.deepEqual(places('glassfin'), [2, 3, 4], 'The other one still plays into both')
  assert.throws(() => on(project, 1, 'chain:amp').moveTo(1), RangeError)
  on(project, 1, 'chain:spectraveil').remove()
  assert.deepEqual(places('glassfin'), [])
  assert.deepEqual(places('amp'), [3])
  assert.throws(() => on(project, 1, 'chain:glassfin').moveTo(3), RangeError)
  assert.deepEqual(keys(project, 1), ['px', 'chain:pitch', 'chain:glassfin', 'chain:amp', 'chain:cabinet'])
  // WF-33 and the Sampler always join ahead of the first effect.
  addDevice(project, 1, 'sampler')
  assert.deepEqual(places('amp'), [1, 3])
  on(project, 1, 'sampler').remove()
  // A song that has them the other way round can put them right, never worse.
  s.setChain(1, { ...s.chain(1), order: ['amp', 'cabinet', 'glassfin'], bypassed: [] })
  assert.deepEqual(keys(project, 1), ['px', 'chain:amp', 'chain:cabinet', 'chain:glassfin'])
  assert.deepEqual(places('amp'), [2])
  assert.deepEqual(places('glassfin'), [0, 1])
})

test('one rule says whose steps a track shows, takes and opens', t => {
  const { project, s, docs } = desk(t, 3)
  s.setTrack(2, { channel: 3 })
  s.setTrack(1, { channel: 2 })
  assert.deepEqual(trackDevices(project, 2).map(d => d.uid), ['2:px@1'], 'The steps that its editor opens')
  const before = docs.save()
  assert.throws(() => addDevice(project, 2, 'px'), /already on this track/)
  assert.equal(docs.save(), before)
  assert.equal(addDevice(project, 2, 'generator:rill'), '2:generator:rill@1')
  assert.equal(addDevice(project, 2, 'px'), '2:px@1')
  assert.equal(s.generator(1).layer, true)

  // Every source that a chain names leads to the device that shows it.
  s.setStep(2, 1, { velocity: 90 })
  s.setStep(3, 1, { velocity: 90 })
  s.setLayers(3, [2])
  for (const n of [2, 3])
    for (const { title, kind, channel, uid } of noteSources(project, n)) {
      const device = trackDevices(project, channel).find(d => d.uid === uid)
      assert.ok(device, `${n}: ${title}`)
      if (kind === 'px') assert.equal('PX 0' + laneOf(device), title)
    }
  assert.deepEqual(noteSources(project, 3).map(source => source.uid), ['3:px@2', '3:px'])
})

test('PX has a switch while a generator plays beside or over its steps', t => {
  const { project, s } = desk(t, 1)
  const px = () => on(project, 1, 'px')
  assert.equal(canBypass(px()), false)
  s.setStep(1, 1, { velocity: 90 })
  assert.equal(canBypass(px()), false)
  addDevice(project, 1, 'generator:rill')
  assert.deepEqual([canBypass(px()), px().bypassed], [true, true])
  px().setBypassed(false)
  assert.deepEqual([canBypass(px()), px().bypassed], [true, false])
  assert.deepEqual(devicesOn(project, 1).map(d => d.bypassed), [false, false])
  s.setStep(1, 1, { velocity: 0 })
  assert.equal(canBypass(px()), false, 'Without steps it would only disappear')
})
