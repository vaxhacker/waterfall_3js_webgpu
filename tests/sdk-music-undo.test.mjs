import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MusicDocuments, MusicProject, MusicScript, MusicTransport } from './midi/workstation.mjs'

// Bringing a removed track back must never cost anything done since.
function desk(t, midi = 0, audio = 0) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  const docs = new MusicDocuments(project, transport)
  const strips = Array.from({ length: audio }, () => project.addAudioTrack())
  for (let i = 0; i < midi; i++) {
    const n = project.addMidiTrack()
    if (!audio) project.routeAudio(n, 'off', false)
  }
  return { p: project, s: project.sequence, docs, transport, strips }
}

test('a track whose loop no longer fits stays removed, says why and can return later', t => {
  const { p, s, docs } = desk(t, 2)
  s.setStep(1, 1, { note: 60, velocity: 90, bar: 5 })
  p.removeMidiTrack(1)
  s.setStep(2, 1, { note: 62, velocity: 90, bar: 4 })
  const before = docs.save()
  assert.equal(p.undoRemoveTrack(), false)
  assert.match(p.undoProblem, /^MIDI 01 · PX-24XXL cannot come back yet\. .*16 bars/)
  assert.equal(docs.save(), before)
  assert.equal(p.removedTrack, 'MIDI 01 · PX-24XXL')
  s.setStep(2, 1, { note: 62, velocity: 90, bar: 1 })
  assert.equal(p.undoRemoveTrack(), true)
  assert.equal(p.undoProblem, undefined)
  assert.equal(s.steps(1)[0].bar, 5)
  assert.doesNotThrow(() => docs.load(docs.save()))
})

test('a listener that refills the slot at once keeps its own notes', t => {
  const { p, s } = desk(t, 1)
  s.setStep(1, 1, { note: 40, velocity: 90 })
  const labels = []
  p.addEventListener('tracks', () => labels.push(p.removedTrack))
  p.addEventListener('tracks', () => {
    if (p.tracks.midi.length) return
    p.addMidiTrack()
    s.setStep(1, 1, { note: 77, velocity: 90 })
  })
  p.removeMidiTrack(1)
  assert.equal(labels[0], 'MIDI 01 · PX-24XXL', 'The removal is already on offer when listeners hear of it')
  assert.equal(p.undoRemoveTrack(), false)
  assert.equal(s.steps(1)[0].note, 77)
})

test('a script that writes into a removed slot owns it', t => {
  const { p, s, transport } = desk(t, 1)
  s.setStep(1, 1, { note: 40, velocity: 90 })
  p.removeMidiTrack(1)
  new MusicScript(p, transport).run('step(1, 1, {note:77, velocity:90})')
  assert.deepEqual(p.tracks.midi, [1])
  assert.equal(p.undoRemoveTrack(), false)
  assert.equal(s.steps(1)[0].note, 77)
})

test('layers come back in their order, with or without a change of main channel', t => {
  const { p, s, docs } = desk(t, 4)
  s.setTrack(1, { ...s.track(1), channel: 2 })
  s.setLayers(1, [1])
  s.setLayers(4, [2, 3])
  const before = docs.save()
  p.removeMidiTrack(2)
  p.undoRemoveTrack()
  assert.equal(docs.save(), before)
  p.removeMidiTrack(2)
  s.setLayers(4, [3, 1])
  p.undoRemoveTrack()
  assert.deepEqual(s.layerChannels(4), [3, 1, 2], 'A later edit keeps its order')
})

test('links never reach a new track that took an old number', t => {
  const { p, s, strips: [a, b, c] } = desk(t, 3, 4)
  s.setRouting(1, { to: 2 })
  p.routeAudio(3, b, false)
  p.routeStrip(a, b)
  p.removeMidiTrack(2)
  p.removeMidiTrack(1)
  assert.equal(p.addMidiTrack(), 1)
  p.undoRemoveTrack()
  assert.deepEqual(p.tracks.midi, [1, 2, 3])
  assert.deepEqual(s.routing(1), {})
  p.removeAudioTrack(b)
  p.removeAudioTrack(a)
  assert.equal(p.addAudioTrack(), a)
  p.removeMidiTrack(3)
  p.addMidiTrack()
  p.undoRemoveTrack()
  assert.ok(p.tracks.audio.includes(b) && p.tracks.audio.includes(c))
  assert.deepEqual(p.submix, {})
  assert.notEqual(p.audioTo(3), b)
})

test('one link that would feed back does not cost the others', t => {
  const { p, s, strips: [a, b, c, d] } = desk(t, 4, 4)
  p.routeStrip(a, b)
  p.routeStrip(b, c)
  p.routeStrip(d, b)
  p.removeAudioTrack(b)
  p.routeStrip(c, a)
  p.undoRemoveTrack()
  assert.deepEqual(p.submix, { [b]: c, [c]: a, [d]: b })
  s.setRouting(1, { to: 2 })
  s.setRouting(2, { to: 3 })
  s.setRouting(4, { to: 2 })
  p.removeMidiTrack(2)
  s.setRouting(3, { to: 1 })
  p.undoRemoveTrack()
  assert.deepEqual([1, 2, 3, 4].map(n => s.routing(n).to), [undefined, 3, 1, 2])
})

test('removing a track is not a step in the sampler history', t => {
  const { p, s } = desk(t, 1)
  const { sampler } = p
  s.setStep(1, 1, { note: 40, velocity: 90 })
  sampler.route({ baseNote: 40 })
  sampler.route({ channel: 1 })
  sampler.route({ baseNote: 50 })
  sampler.undo()
  assert.ok(sampler.canRedo)
  p.removeMidiTrack(1)
  assert.equal(sampler.routing.channel, 0)
  assert.ok(sampler.canRedo)
  sampler.redo()
  assert.deepEqual([sampler.routing.channel, sampler.routing.baseNote], [0, 50])
  assert.deepEqual(p.tracks.midi, [], 'Sampler history never recreates a removed track')
  sampler.route({ keyPad: 2 })
  assert.equal(p.undoRemoveTrack(), true)
  assert.deepEqual({ ...sampler.routing }, { channel: 1, baseNote: 50, keyPad: 2 })
  assert.equal(s.steps(1)[0].note, 40)
})

test('a device goes off with its track and comes back as it was, unless somebody switched it since', t => {
  const { p } = desk(t, 1)
  const [{ id }] = p.constellationTriggers()
  p.routeTrigger(id, 1)
  p.setConstellation({ ...p.constellation, [id]: { ...p.constellation[id], on: true } })
  const { channel: _, ...legacy } = p.constellation[id]
  p.setConstellation({ ...p.constellation, [id]: legacy })
  p.removeMidiTrack(1)
  assert.equal(p.constellation[id].on, false, 'Without its notes it would follow the clock')
  p.undoRemoveTrack()
  assert.equal(p.constellation[id].on, true)
  assert.equal(p.constellationTriggers().find(slot => slot.id === id).channel, 1)
  assert.equal('channel' in p.constellation[id], false, 'An older song keeps its shape')
  const power = on => p.setConstellation({ ...p.constellation, [id]: { ...p.constellation[id], on } })
  power(false)
  p.removeMidiTrack(1)
  power(true)
  p.undoRemoveTrack()
  assert.equal(p.constellation[id].on, true)
})

test('a strip leaves nothing behind, and brings back its own effects only', t => {
  const { p, docs, strips: [a, b] } = desk(t, 0, 2)
  p.tune({
    [`audioTone${a}Model`]: 1,
    effectChains: { [a]: ['Reverb', 'EQ'], [b]: ['Gate'] },
  })
  const before = docs.save()
  p.removeAudioTrack(a)
  assert.equal(p.settings[`audioTone${a}Model`], 0)
  assert.deepEqual(p.settings.effectChains, { [b]: ['Gate'] })
  p.undoRemoveTrack()
  assert.equal(docs.save(), before)
  p.removeAudioTrack(a)
  p.tune({ effectChains: { [b]: ['Comb'] } })
  p.undoRemoveTrack()
  assert.deepEqual(p.settings.effectChains, { [a]: ['Reverb', 'EQ'], [b]: ['Comb'] })
})

test('the newest routing edits can still be undone after a track returns', t => {
  const { p, s, strips: [a, b, c] } = desk(t, 3, 4)
  p.routeStrip(c, a)
  p.removeAudioTrack(a)
  p.routeStrip(b, c)
  p.undoRemoveTrack()
  assert.deepEqual(p.submix, { [b]: c, [c]: a })
  assert.ok(p.canUndoSubmix)
  p.undoSubmix()
  assert.deepEqual(p.submix, { [c]: a })
  s.setRouting(3, { to: 1 })
  p.removeMidiTrack(1)
  s.setRouting(2, { to: 3 })
  p.undoRemoveTrack()
  assert.ok(s.canUndoRouting)
  s.undoRouting()
  assert.deepEqual([1, 2, 3].map(n => s.routing(n).to), [undefined, undefined, 1])
  p.routeAudio(2, b)
  p.removeMidiTrack(1)
  p.routeAudio(2, c)
  p.undoRemoveTrack()
  p.undoInput()
  assert.equal(p.audioTo(2), b)
})

test('listeners hear about a restored track once, with its connections in place', t => {
  const { p, s, strips: [a] } = desk(t, 3, 1)
  s.setStep(1, 1, { note: 40, velocity: 90 })
  s.setRouting(1, { to: 2 })
  p.receive('Wf33', 1)
  const heard = channel => s.messages().some(e => (e.data?.[0] & 0x0f) === channel - 1 && (e.data[0] & 0xf0) === 0x90)
  assert.equal(heard(2), false, 'The instrument parks the send')
  p.removeMidiTrack(1)
  const seen = []
  const listen = () => seen.push(heard(2))
  s.addEventListener('change', listen)
  p.undoRemoveTrack()
  s.removeEventListener('change', listen)
  assert.ok(seen.length)
  assert.ok(!seen.includes(true), 'The send is parked from the first event')

  for (const n of [1, 2, 3]) p.routeAudio(n, a, false)
  for (const slot of [0, 1]) p.routeClip(slot, a, false)
  p.removeAudioTrack(a)
  const events = []
  for (const type of ['clip-route', 'audio-route', 'gate-change', 'tracks', 'change'])
    p.addEventListener(type, () => events.push([type, p.audioTo(1), p.audioTo(3), p.clipTo(1)]))
  p.undoRemoveTrack()
  assert.deepEqual(events.map(([type]) => type).sort(), ['audio-route', 'change', 'clip-route', 'gate-change', 'tracks'])
  for (const [type, ...routes] of events) assert.deepEqual(routes, [a, a, a], type)
})

test('an Octopus link to a removed scene effect is dropped, and its other arms stay', t => {
  const { p, docs } = desk(t)
  const key = 'audioMixFallsPan'
  p.tune({ octopus: { source: 'octopusInput', targets: [{ key, low: -50, high: 50, at: 50, home: 0, curve: 1 }] } })
  const song = JSON.parse(docs.save())
  const [kept] = song.settings.octopus.targets
  song.settings.octopus.targets = [kept, { ...kept, key: 'audioMood', low: 0, high: 1, home: 0 }]
  docs.load(JSON.stringify(song))
  assert.deepEqual(p.settings.octopus.targets.map(target => target.key), [key])
  song.settings.octopus = { source: 'audioBeatDevil', targets: [kept] }
  docs.load(JSON.stringify(song))
  assert.deepEqual(p.settings.octopus, { source: 'octopusInput', targets: [] })
})
