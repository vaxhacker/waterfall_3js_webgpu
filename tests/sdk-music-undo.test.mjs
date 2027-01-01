import assert from 'node:assert/strict'
import { test } from 'node:test'
import { addDevice, addStripDevice, constellation, mixerBuses, songHistory, stripDevices, trackDevices, MusicDocuments, MusicProject, MusicScript, MusicTransport, StepSequence } from './midi/workstation.mjs'

// Each step restores the complete song, including its links.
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

test('history keeps different loop lengths on separate branches', t => {
  const { p, s, docs } = desk(t, 2)
  s.setStep(1, 1, { note: 60, velocity: 90, bar: 5 })
  const history = songHistory(t, docs)
  p.removeMidiTrack(1)
  history.look()
  s.setStep(2, 1, { note: 62, velocity: 90, bar: 4 })
  history.look()
  const branch = history.line.at, before = docs.save()
  assert.ok(history.go(0))
  assert.equal(s.steps(1)[0].bar, 5)
  s.setStep(1, 1, { velocity: 71 })
  history.look()
  assert.ok(history.go(branch))
  assert.equal(docs.save(), before)
})

test('a listener that refills the slot at once keeps its own notes', t => {
  const { p, s } = desk(t, 1)
  s.setStep(1, 1, { note: 40, velocity: 90 })
  p.addEventListener('tracks', () => {
    if (p.tracks.midi.length) return
    p.addMidiTrack()
    s.setStep(1, 1, { note: 77, velocity: 90 })
  })
  p.removeMidiTrack(1)
  assert.equal(s.steps(1)[0].note, 77)
})

test('a script that writes into a removed slot owns it', t => {
  const { p, s, transport } = desk(t, 1)
  s.setStep(1, 1, { note: 40, velocity: 90 })
  p.removeMidiTrack(1)
  new MusicScript(p, transport).run('step(1, 1, {note:77, velocity:90})')
  assert.deepEqual(p.tracks.midi, [1])
  assert.equal(s.steps(1)[0].note, 77)
})

test('layers come back in their order, with or without a change of main channel', t => {
  const { p, s, docs } = desk(t, 4)
  const history = songHistory(t, p)
  s.setTrack(1, { ...s.track(1), channel: 2 })
  s.setLayers(1, [1])
  s.setLayers(4, [2, 3])
  const before = docs.save()
  history.look()
  p.removeMidiTrack(2)
  history.undo()
  assert.equal(docs.save(), before)
  assert.ok(history.redo())
  assert.deepEqual(s.layerChannels(4), [3])
})

test('Undo of a WF-33 move restores the program it replaced on the first track', t => {
  const { p, s, docs } = desk(t, 2)
  const uid = addDevice(p, 1, 'wf33')
  p.tune({ audioWf33Sound: 2 })
  const before = docs.save()
  const history = songHistory(t, docs)
  addDevice(p, 2, 'wf33')
  assert.equal(s.channel(1).program, 0)
  assert.ok(history.undo())
  assert.equal(docs.save(), before)
  const remove = () => trackDevices(p, 1).find(d => d.uid === uid).remove()
  remove()
  assert.equal(s.channel(1).program, 0)
  assert.ok(history.undo())
  assert.equal(s.channel(1).program, 2)
  remove()
  assert.equal(s.channel(1).program, 0)
})

test('reusing a MIDI number leaves the old strip and its inserts with their other players', t => {
  const { p, s, docs, strips: [a] } = desk(t, 2, 1)
  p.routeAudio(2, a)
  for (const key of ['wf33', 'generator:rill', 'chain:pitch', 'strip:Reverb']) addDevice(p, 1, key)
  s.setStep(2, 1, { note: 40, velocity: 90 })
  const before = docs.save()
  const history = songHistory(t, docs)
  p.removeMidiTrack(1)
  history.look()
  assert.equal(p.addMidiTrack(), 1)
  history.look()
  assert.equal(p.audioTo(1), 'off')
  assert.equal(p.receiver.channel, 0)
  assert.deepEqual(trackDevices(p, 1).map(d => d.entry.key), [])
  assert.equal(p.audioTo(2), a)
  assert.equal(s.steps(2)[0].note, 40)
  assert.ok(trackDevices(p, 2).some(d => d.entry.key === 'strip:Reverb'))
  addDevice(p, 1, 'chain:glassfin')
  assert.ok(p.destination(1) && p.destination(1) !== a)
  assert.ok(history.undo())
  assert.ok(history.undo())
  assert.ok(history.undo())
  assert.equal(docs.save(), before)
})

test('an idle strip with inserts stays separate until explicitly routed', t => {
  for (const key of ['strip:Reverb', 'constellation:icesieve', 'strip:Avenue']) {
    const { p, s, strips: [a] } = desk(t, 1, 1)
    addStripDevice(p, a, key)
    p.removeMidiTrack(1)
    p.addMidiTrack()
    assert.equal(p.audioTo(1), 'off')
    if (key === 'strip:Reverb') s.editChain(1, { add: 'glassfin' })
    else addDevice(p, 1, 'chain:glassfin')
    assert.ok(p.destination(1) && p.destination(1) !== a)
    assert.deepEqual(stripDevices(p, a).map(d => d.entry.key), [key])
    p.routeAudio(1, a)
    assert.ok(trackDevices(p, 1).some(d => d.entry.key === key))
  }
})

test('an effect added first on a reused MIDI number leaves the old strip alone', t => {
  const { p, strips: [a] } = desk(t, 1, 1)
  addStripDevice(p, a, 'strip:Avenue')
  p.removeMidiTrack(1)
  p.addMidiTrack()
  addDevice(p, 1, 'strip:Gate')
  assert.notEqual(p.audioTo(1), a)
  assert.deepEqual(trackDevices(p, 1).map(d => d.entry.key), ['strip:Gate'])
  assert.deepEqual(stripDevices(p, a).map(d => d.entry.key), ['strip:Avenue'])
})

test('at the audio track limit a recycled MIDI slot avoids old inserts on every add path', t => {
  for (const count of [8, 16]) {
    for (const kind of ['instrument', 'direct', 'insert']) {
      const { p, s, strips, docs } = desk(t, count, 16)
      const old = strips[7]
      addStripDevice(p, old, 'strip:Reverb')
      p.removeMidiTrack(8)
      assert.equal(p.addMidiTrack(), 8)
      assert.equal(p.audioTo(8), 'off')
      const before = docs.save()
      const history = songHistory(t, docs)
      const effect = kind === 'insert'
      if (effect && count === 16) {
        assert.throws(() => addDevice(p, 8, 'strip:Gate'), /16\/16/)
        assert.equal(docs.save(), before)
        continue
      }
      const key = effect ? 'strip:Gate' : 'chain:glassfin'
      if (kind === 'direct') s.editChain(8, { add: 'glassfin' })
      else addDevice(p, 8, key)
      assert.equal(p.tracks.audio.length, 16)
      assert.deepEqual(trackDevices(p, 8).map(d => d.entry.key), [key])
      assert.deepEqual(stripDevices(p, old).map(d => d.entry.key), ['strip:Reverb'])
      const to = p.audioTo(8)
      assert.ok(to !== 'off' && to !== old)
      if (count === 8) assert.ok(strips.indexOf(to) >= 8, 'Prefer a free clean strip')
      assert.ok(history.undo())
      assert.equal(docs.save(), before)
    }
  }
})

test('automatic routing leaves a customized manual strip alone, even without reopening', t => {
  for (const mode of ['instrument', 'edit', 'insert']) {
    const { p, s } = desk(t)
    addDevice(p, p.addMidiTrack(), 'chain:onewave')
    const saved = p.addAudioTrack()
    p.renameAudio(2, 'Keep me')
    p.tune({ ['audioMix' + saved + 'Mute']: 1, ['audioMix' + saved + 'Dry']: -23 })
    const n = p.addMidiTrack()
    assert.equal(p.audioTo(n), 'off')
    if (mode === 'edit') s.editChain(n, { add: 'glassfin' })
    else addDevice(p, n, mode === 'insert' ? 'strip:Gate' : 'chain:glassfin')
    assert.equal(p.audioTo(n), p.tracks.audio[2], mode)
    assert.equal(p.settings['audioMix' + saved + 'Dry'], -23)
    assert.equal(p.settings['audioMix' + saved + 'Mute'], 1)
    assert.deepEqual(stripDevices(p, saved), [])
  }
})

test('a reopened full desk lends an unused default strip without giving up ownership', t => {
  for (const key of ['chain:legowelt', 'strip:Reverb', 'edit']) {
    const { docs, strips } = desk(t, 0, 16)
    const { p, s, docs: other } = desk(t)
    other.load(docs.save())
    const n = p.addMidiTrack()
    if (key === 'edit') s.editChain(n, { add: 'glassfin' })
    else addDevice(p, n, key)
    assert.equal(p.audioTo(n), strips[0], key)
    p.removeMidiTrack(n)
    assert.deepEqual(p.tracks.audio, strips)
  }
})

test('free outputs beat sharing, mute, altered levels, names, sends and taps on a full desk', t => {
  const { p, docs, strips } = desk(t, 1, 16)
  addDevice(p, 1, 'chain:onewave')
  const [a, b, c, d, e, f, g, h, automated, free] = strips
  p.tune({ ['audioMix' + a + 'Mute']: 1, ['audioMix' + b + 'Dry']: -23, ['audioMix' + c + 'Mute']: 1 })
  p.renameAudio(4, 'Do not use')
  p.listenTo(f, e)
  p.setSend(g, 'A', -12)
  addStripDevice(p, h, 'strip:Reverb')
  const pattern = p.sequence.pattern(1)
  pattern.on = true
  Object.assign(pattern.lanes[0], { key: 'audioMix' + automated + 'Dry', low: -20, high: 0, muted: false })
  p.sequence.setPattern(1, pattern)
  const { p: opened, docs: other } = desk(t)
  other.load(docs.save())
  const n = opened.addMidiTrack()
  addDevice(opened, n, 'chain:glassfin')
  assert.equal(opened.audioTo(n), free)
  assert.equal(opened.audioTo(1), a)
  assert.equal(opened.audioName(4), 'Do not use')
  assert.equal(opened.settings['audioMix' + d + 'Mute'], 0)
})

test('a tap on the last free strip prevents an insert from changing its listener', t => {
  const { p, docs, strips } = desk(t, 15, 16)
  p.listenTo(strips[1], strips[15])
  const n = p.addMidiTrack()
  const before = docs.save()
  assert.throws(() => addDevice(p, n, 'strip:Gate'), /16\/16/)
  assert.equal(docs.save(), before)
  assert.equal(p.audioTo(n), 'off')
  assert.deepEqual(stripDevices(p, strips[15]), [])
})

test('a full mixer with inserts everywhere waits for an explicit output', t => {
  const { p, strips } = desk(t, 1, 16)
  for (const strip of strips) addStripDevice(p, strip, 'strip:EQ')
  p.removeMidiTrack(1)
  p.addMidiTrack()
  addDevice(p, 1, 'chain:glassfin')
  assert.equal(p.audioTo(1), 'off')
  assert.deepEqual(trackDevices(p, 1).map(d => d.entry.key), ['chain:glassfin'])
  assert.throws(() => addDevice(p, 1, 'strip:Gate'), /16\/16/)
  p.routeAudio(1, strips[0])
  assert.deepEqual(trackDevices(p, 1).map(d => d.entry.key), ['chain:glassfin', 'strip:EQ'])
})

test('a deleted track frees only the private output created for it, including after Undo', t => {
  const { p, docs } = desk(t)
  const n = p.addMidiTrack()
  addDevice(p, n, 'chain:legowelt')
  const bus = p.audioTo(n)
  addDevice(p, n, 'strip:Avenue')
  p.renameAudio(1, 'Old mix')
  p.tune({ ['audioMix' + bus + 'Mute']: 1, ['audioMix' + bus + 'Dry']: -20 })
  const history = songHistory(t, docs)
  const saved = docs.save()
  p.removeMidiTrack(n)
  assert.deepEqual(p.tracks.audio, [])
  assert.ok(history.undo())
  assert.equal(docs.save(), saved)
  p.removeMidiTrack(n)
  assert.deepEqual(p.tracks.audio, [])
  assert.equal(p.addMidiTrack(), n)
  addDevice(p, n, 'chain:glassfin')
  assert.equal(p.settings['audioMix' + bus + 'Mute'], 0)
  assert.notEqual(p.settings['audioMix' + bus + 'Dry'], -20)
  assert.notEqual(p.audioName(1), 'Old mix')
  assert.deepEqual(trackDevices(p, n).map(d => d.entry.key), ['chain:glassfin'])
})

test('repeated insert-first creation and deletion never exhaust the mixer', t => {
  const { p } = desk(t)
  for (let i = 0; i < 18; i++) {
    const n = p.addMidiTrack()
    addDevice(p, n, 'strip:EQ+')
    assert.equal(p.tracks.audio.length, 1)
    p.removeMidiTrack(n)
    assert.deepEqual(p.tracks.audio, [])
  }
})

test('manual, shared, tapped and return strips survive without joining a recycled MIDI channel', t => {
  for (const mode of ['manual', 'shared', 'tap', 'input', 'return']) {
    const { p, docs } = desk(t)
    if (mode === 'manual') p.addAudioTrack()
    const n = p.addMidiTrack()
    addDevice(p, n, 'chain:glassfin')
    const bus = p.audioTo(n)
    if (mode === 'shared') p.routeAudio(p.addMidiTrack(), bus)
    if (mode === 'tap') p.listenTo(p.addAudioTrack(), bus)
    if (mode === 'input') p.listenTo(bus, p.addAudioTrack())
    if (mode === 'return') p.routeReturn(p.addReturn(), bus)
    const before = docs.save()
    const history = songHistory(t, docs)
    p.removeMidiTrack(n)
    history.look()
    assert.ok(p.tracks.audio.includes(bus), mode)
    assert.equal(p.addMidiTrack(), n)
    assert.equal(p.audioTo(n), 'off')
    addDevice(p, n, 'strip:Gate')
    assert.notEqual(p.audioTo(n), bus)
    assert.deepEqual(stripDevices(p, bus), [])
    history.look()
    assert.ok(history.undo())
    assert.ok(history.undo())
    assert.equal(docs.save(), before)
  }
})

test('a reused audio strip starts empty without disturbing its neighbour or undo', t => {
  const { p, docs, strips: [a, b] } = desk(t, 2, 2)
  addStripDevice(p, a, 'strip:Reverb')
  addStripDevice(p, a, 'constellation:icesieve')
  addStripDevice(p, b, 'strip:Gate')
  const before = docs.save()
  const history = songHistory(t, docs)
  p.removeAudioTrack(a)
  history.look()
  assert.equal(p.addAudioTrack(), a)
  assert.equal(p.audioTo(1), 'off')
  assert.equal(p.audioTo(2), b)
  assert.deepEqual(stripDevices(p, a), [])
  assert.deepEqual(stripDevices(p, b).map(d => d.entry.key), ['strip:Gate'])
  assert.ok(history.undo())
  assert.ok(history.undo())
  assert.equal(docs.save(), before)
})

test('deleting a MIDI track drops its WF-33 program ownership until undo', t => {
  const { p, docs } = desk(t, 1)
  addDevice(p, 1, 'wf33')
  p.tune({ audioWf33Sound: 2 })
  const program = p.wf33Program
  assert.equal(program.channel, 1)
  const history = songHistory(t, docs)
  p.removeMidiTrack(1)
  assert.equal(p.wf33Program, undefined)
  assert.ok(history.undo())
  assert.deepEqual(p.wf33Program, program)
})

test('the sampler leaves with its track and comes back with it', t => {
  const { p, s } = desk(t, 1)
  const history = songHistory(t, p)
  const { sampler } = p
  s.setStep(1, 1, { note: 40, velocity: 90 })
  sampler.route({ channel: 1, baseNote: 40 })
  history.look()
  p.removeMidiTrack(1)
  assert.equal(sampler.routing.channel, 0)
  history.look()
  sampler.route({ keyPad: 2 })
  assert.ok(history.undo())
  assert.equal(sampler.routing.keyPad, 0)
  assert.equal(sampler.routing.channel, 0)
  assert.ok(history.undo())
  assert.deepEqual({ ...sampler.routing }, { channel: 1, baseNote: 40, keyPad: 0 })
  assert.equal(s.steps(1)[0].note, 40)
})

test('the sampler never moves to a new track that took an old number', t => {
  const { p, docs } = desk(t, 1)
  const history = songHistory(t, p)
  const { sampler } = p
  sampler.route({ channel: 1 })
  history.look()
  p.removeMidiTrack(1)
  assert.equal(p.addMidiTrack(), 1)
  assert.equal(sampler.routing.channel, 0)
  history.look()
  p.removeMidiTrack(1)
  history.undo()
  assert.equal(sampler.routing.channel, 0, 'The track that returned never had the sampler')
  sampler.route({ channel: 1 })
  const before = docs.save()
  history.look()
  p.removeMidiTrack(1)
  history.undo()
  assert.equal(docs.save(), before)
})

test('a song brings its own sampler input and leaves the pads alone', t => {
  const { p, docs } = desk(t, 1)
  const history = songHistory(t, p)
  const { sampler } = p
  sampler.loadBuffer(1, { length: 4, sampleRate: 48000, numberOfChannels: 1, getChannelData: () => new Float32Array(4) })
  sampler.route({ channel: 1, baseNote: 48, keyPad: 2 })
  const other = desk(t, 2)
  other.s.setStep(1, 1, { note: 50, velocity: 90 })
  const mine = docs.save()
  history.look()
  p.removeMidiTrack(1)
  docs.load(other.docs.save())
  history.look()
  p.removeMidiTrack(1)
  history.undo()
  assert.equal(sampler.routing.channel, 0)
  assert.equal(docs.save(), other.docs.save())
  assert.equal(sampler.routing.keyPad, 2)
  assert.ok(sampler.pad(1))
  docs.load(mine)
  assert.deepEqual({ ...sampler.routing }, { channel: 1, baseNote: 48, keyPad: 2 })
})

test('a device goes off with its track and comes back as it was', t => {
  const { p } = desk(t, 1)
  const history = songHistory(t, p)
  const [{ id }] = p.constellationTriggers()
  p.routeTrigger(id, 1)
  p.setConstellation({ ...p.constellation, [id]: { ...p.constellation[id], on: true } })
  history.look()
  p.removeMidiTrack(1)
  assert.equal(p.constellation[id].on, false, 'Without its notes it would follow the clock')
  history.undo()
  assert.equal(p.constellation[id].on, true)
  assert.equal(p.constellationTriggers().find(slot => slot.id === id).channel, 1)
  assert.equal(p.constellation[id].channel, 1)
})

test('a strip leaves nothing behind, and brings back its own effects only', t => {
  const { p, docs, strips: [a, b] } = desk(t, 0, 2)
  const history = songHistory(t, p)
  p.tune({
    [`audioTone${a}Model`]: 1,
    effectChains: { [a]: ['Reverb', 'EQ'], [b]: ['Gate'] },
  })
  const before = docs.save()
  history.look()
  p.removeAudioTrack(a)
  assert.equal(p.settings[`audioTone${a}Model`], 0)
  assert.deepEqual(p.settings.effectChains, { [b]: ['Gate'] })
  history.undo()
  assert.equal(docs.save(), before)
})

test('listeners hear about a restored track once, with its connections in place', t => {
  const { p, s, strips: [a] } = desk(t, 3, 1)
  const history = songHistory(t, p)
  s.setStep(1, 1, { note: 40, velocity: 90 })
  s.setRouting(1, { to: 2 })
  p.receive('Wf33', 1)
  const heard = channel => s.messages().some(e => (e.data?.[0] & 0x0f) === channel - 1 && (e.data[0] & 0xf0) === 0x90)
  assert.equal(heard(2), false, 'The instrument parks the send')
  history.look()
  p.removeMidiTrack(1)
  const seen = []
  const listen = () => seen.push(heard(2))
  s.addEventListener('change', listen)
  history.undo()
  s.removeEventListener('change', listen)
  assert.ok(seen.length)
  assert.ok(!seen.includes(true), 'The send is parked from the first event')

  for (const n of [1, 2, 3]) p.routeAudio(n, a, false)
  history.look()
  p.removeAudioTrack(a)
  const events = []
  for (const type of ['audio-route', 'gate-change', 'tracks', 'change'])
    p.addEventListener(type, () => events.push([type, p.audioTo(1), p.audioTo(3)]))
  history.undo()
  assert.deepEqual(events.map(([type]) => type).sort(), ['audio-route', 'change', 'gate-change', 'tracks'])
  for (const [type, ...routes] of events) assert.deepEqual(routes, [a, a], type)
})

test('an invalid Octopus link leaves every arm alone', t => {
  const { p, docs } = desk(t, 0, 1)
  const key = 'audioMixFallsPan'
  p.tune({ octopus: { source: 'octopusInput', targets: [{ key, low: -50, high: 50, at: 50, home: 0, curve: 1 }] } })
  const song = JSON.parse(docs.save())
  const [kept] = song.settings.octopus.targets
  song.settings.octopus.targets = [kept, { ...kept, key: 'audioMood', low: 0, high: 1, home: 0 }]
  assert.throws(() => docs.load(JSON.stringify(song)))
  assert.deepEqual(p.settings.octopus.targets.map(target => target.key), [key])
  song.settings.octopus = { source: 'audioBeatDevil', targets: [kept] }
  assert.throws(() => docs.load(JSON.stringify(song)))
  assert.deepEqual(p.settings.octopus.targets.map(target => target.key), [key])
})

const feed = (source, stage = 'channel') => ({ source, stage })
/** What a song holds has to open on a new desk and save the same bytes there. */
function reopens(t, text) {
  const { docs, s } = desk(t)
  docs.load(text)
  assert.equal(docs.save(), text)
  s.messages()
}

test('clearChannel clears steps and routes with and without PX automation', t => {
  const { s: px } = desk(t, 4)
  for (const s of [new StepSequence(), px]) {
    s.renameChannel(1, 'Lead')
    s.setStep(1, 1, { note: 64, velocity: 101 })
    s.setTrack(2, { channel: 1 })
    s.setLayers(2, [3])
    s.setRouting(1, { to: 3, feed: feed(4) })
    if (s === px) {
      s.setPattern(1, { ...s.pattern(1), on: true, division: 2 })
    }
    const state = () => JSON.stringify([{ ...s.describe(), version: 0 }, s.messages(), [1, 2, 3, 4].map(n => [s.routing(n), s.layerChannels(n)]), s.pattern?.(1)])
    const before = state()
    s.clearChannel(1)
    assert.equal(s.channelName(1), '')
    assert.notEqual(state(), before)
    if (s === px) assert.equal(s.pattern(1).on, false)
    assert.deepEqual(s.routing(1), {})
    assert.equal(s.track(2).channel, 2)
  }
})

test('removing a track never leaves a loop behind', t => {
  const { p, s, docs } = desk(t, 3)
  const history = songHistory(t, p)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  s.setTrack(1, { channel: 2 })
  s.setRouting(1, { to: 3, feed: feed(3) })
  const before = docs.save()
  history.look()
  p.removeMidiTrack(2)
  // Track 1 plays on its own channel again. That channel feeds the one it listened to.
  assert.equal(s.track(1).channel, 1)
  assert.deepEqual(s.routing(1), { to: 3 })
  assert.ok(s.messages().length)
  reopens(t, docs.save())
  assert.equal(history.undo(), true)
  assert.equal(docs.save(), before)
})

test('a removal cuts only the input that would feed back', t => {
  const { p, s, docs } = desk(t, 5)
  const history = songHistory(t, p)
  s.setTrack(1, { channel: 2 })
  s.setTrack(4, { channel: 2 })
  s.setRouting(1, { to: 3, feed: feed(3) })
  s.setRouting(4, { feed: feed(5) })
  history.look()
  p.removeMidiTrack(2)
  assert.equal(s.routing(1).feed, undefined)
  assert.deepEqual(s.routing(4), { feed: feed(5) })
  assert.ok(history.undo())
  assert.deepEqual(s.routing(1), { to: 3, feed: feed(3) })
  assert.deepEqual([s.track(1).channel, s.track(4).channel], [2, 2])
  reopens(t, docs.save())
})

test('undo restores inputs that only fit once the outputs are back', t => {
  const { p, s, docs } = desk(t, 5)
  const history = songHistory(t, p)
  s.setTrack(1, { channel: 2 })
  s.setTrack(2, { channel: 3 })
  s.setRouting(2, { to: 5, feed: feed(1) })
  s.setRouting(1, { feed: feed(3) })
  s.setRouting(4, { to: 2 })
  const before = docs.save()
  history.look()
  p.removeMidiTrack(2)
  assert.equal(history.undo(), true)
  assert.equal(docs.save(), before)
  reopens(t, docs.save())
  reopens(t, docs.save())
})

/** The same numbers on every run, so a failure names a network to look at. */
function dice(seed) {
  let a = seed
  const roll = () => {
    a = (a + 0x6d2b79f5) | 0
    let v = Math.imul(a ^ (a >>> 15), 1 | a)
    v = (v + Math.imul(v ^ (v >>> 7), 61 | v)) ^ v
    return ((v ^ (v >>> 14)) >>> 0) / 4294967296
  }
  const below = n => Math.floor(roll() * n)
  return { below, pick: list => list[below(list.length)] }
}
const [trigger] = Object.keys(constellation).filter(id => constellation[id].kind === 'modulator' && constellation[id].midi)
/** One random edit. A loop or a repeated destination is refused, which leaves the song alone. */
function scramble({ p, s }, { below, pick }) {
  const { midi, audio } = p.tracks
  const n = pick(midi)
  const bus = pick(audio)
  const edits = [
    () => s.setTrack(n, { channel: pick(midi) }),
    () => s.setLayers(n, midi.filter(() => !below(3))),
    () => s.setRouting(n, { ...s.routing(n), to: pick(midi) }),
    () => s.setRouting(n, { ...s.routing(n), feed: feed(pick(midi), pick(['pre', 'post', 'channel', 'channel-pre'])) }),
    () => s.setRouting(n, { ...s.routing(n), feed: { ...feed(pick(midi)), onStrip: true } }),
    () => p.routeStrip(bus, pick([...audio, 'main', 'sends'])),
    () => p.listenTo(bus, pick(audio), pick(['pre', 'post', 'mixer']), 'in'),
    () => p.routeAudio(n, pick([...audio, 'off'])),
    () => p.tune({ [`audioMix${bus}Pan`]: below(100) - 50, [`audioMix${bus}TapeA`]: -below(40) }),
    () => p.receive('Wf33', n),
    () => p.sampler.route({ channel: n }),
    () => p.routeTrigger(trigger, n),
    () => s.setStep(n, 1 + below(16), { note: 40 + below(40), velocity: 90 }),
    () => s.renameChannel(n, 'Name ' + below(9)),
  ]
  try {
    pick(edits)()
  } catch (error) {
    assert.ok(error instanceof RangeError || error instanceof TypeError, error.stack)
  }
}

test('random networks survive removal, saving, reopening and undo', t => {
  // MUSIC_NETWORKS=1000 looks further. MUSIC_SEED starts at another network.
  const { MUSIC_NETWORKS: count = 24, MUSIC_SEED: from = 1 } = process.env
  for (let seed = +from; seed < +from + +count; seed++) {
    const random = dice(seed)
    const project = desk(t, 5, 2)
    const history = songHistory(t, project.docs)
    const { p, s, docs } = project
    for (let i = 0; i < 2; i++) p.renameAudio(3 + random.below(mixerBuses.length - 2), 'Far')
    const check = when => {
      try {
        s.messages()
        docs.inspect(docs.save())
      } catch (error) {
        error.message = 'Network ' + seed + ' ' + when + ' · ' + error.message
        throw error
      }
    }
    for (let i = 0; i < 24; i++) scramble(project, random)
    const songs = []
    for (let i = 0; i < 3; i++) {
      history.look()
      songs.push(docs.save())
      if (random.below(2)) p.removeMidiTrack(random.pick(p.tracks.midi))
      else p.removeAudioTrack(random.pick(p.tracks.audio))
      check('after removal ' + (i + 1))
    }
    for (const song of songs.toReversed()) {
      assert.equal(history.undo(), true, 'Network ' + seed)
      assert.equal(docs.save(), song, 'Network ' + seed)
    }
    for (let i = 0; i < 3; i++) {
      assert.ok(history.redo())
      check('redo ' + i)
    }
    if (seed % 10 === 0) reopens(t, docs.save())
  }
})

// Eight dials. Each argument lists the targets of one of them.
const dials = (...targets) => Array.from({ length: 8 }, (_, i) => ({ label: 'Dial ' + (i + 1), targets: targets[i] ?? [] }))

test('a macro dial rests where it did when a strip comes back', t => {
  const { p, docs, strips: [a, b] } = desk(t, 0, 2)
  const history = songHistory(t, p)
  const [mine, other] = [a, b].map(id => `audioMix${id}Dry`)
  p.tune({ macroMap: dials(
    [{ key: mine, low: -40, home: 0, high: 3, at: 50, curve: 1 }],
    [{ key: other, low: -40, home: 0, high: 3, at: 50, curve: 1 }],
  ) })
  // The dials now stand away from their rest points.
  p.tune({ macro1: 40, macro2: 20 })
  const before = docs.save()
  const level = p.settings[mine]
  assert.ok(level < -5)
  history.look()
  p.removeAudioTrack(a)
  history.undo()
  assert.equal(docs.save(), before)
  assert.equal(p.settings[mine], level)
})

test('a PX-24 lane lets go of a removed strip or return, and Undo gives it back', t => {
  const { p, docs, strips: [a, b] } = desk(t, 2, 2)
  const history = songHistory(t, p)
  const s = p.sequence, c = p.addReturn()
  const aim = (n, ...keys) => {
    const pattern = s.pattern(n)
    pattern.on = true
    // The levels are in dB.
    keys.forEach((key, i) => {
      Object.assign(pattern.lanes[i], { key, low: key === 'mist' ? 0 : -20, high: key === 'mist' ? 100 : 0 })
    })
    s.setPattern(n, pattern)
  }
  const muted = n => s.pattern(n).lanes.map(lane => lane.muted)
  const level = id => `audioMix${id}Dry`
  for (const [key, remove] of [
    [level(a), () => p.removeAudioTrack(a)],
    ['audioTapeALevel', () => p.removeReturn('A')],
    [level(p.returnChannel(c)), () => p.removeReturn(c)],
  ]) {
    aim(1, key, level(b))
    aim(2, 'mist', key)
    const before = docs.save()
    history.look()
    remove()
    assert.deepEqual([muted(1), muted(2)], [[true, false], [false, true]], key)
    assert.ok(history.undo())
    assert.equal(docs.save(), before, key)
    assert.deepEqual(muted(2), [false, false], key)
  }
})

test('modulation, macros and the Octopus let go of a removed strip', t => {
  const { p, docs, strips: [a, b] } = desk(t, 0, 2)
  const history = songHistory(t, p)
  const [mine, other] = [a, b].map(id => `audioMix${id}Dry`)
  const send = `audioMix${a}TapeA`
  const arm = key => ({ key, low: -40, home: 0, high: 3, at: 50, curve: 1 })
  const wire = source => {
    for (const key of [mine, other]) {
      p.connect(key, 1, true)
      p.route({ key, bit: 16, amount: .5, lane: 2, range: { min: -30, max: 0, scale: 100, curve: 1 } })
    }
    p.tune({ [mine]: 0, [other]: 0, [send]: 0 })
    p.tune({
      macroMap: dials([arm(mine), arm(other)]),
      octopus: { source, targets: [arm(source === mine ? other : mine), arm(send)] },
    })
  }
  for (const source of ['octopusInput', mine]) {
    wire(source)
    const before = docs.save()
    history.look()
    p.removeAudioTrack(a)
    const left = p.settings
    for (const key of ['routes', 'routeAmounts', 'routeRanges', 'chainLanes']) assert.deepEqual(Object.keys(left[key]), [other], key)
    assert.deepEqual(left.macroMap[0].targets.map(({ key }) => key), [other])
    assert.deepEqual(left.octopus, { source: 'octopusInput', targets: [] })
    history.undo()
    assert.equal(docs.save(), before, 'Undo connects them all again')
  }

  wire('octopusInput')
  history.look()
  p.removeAudioTrack(a)
  assert.equal(p.addAudioTrack(), a)
  p.tune({ macro1: 0, octopusInput: 0 })
  assert.equal(p.settings[mine], 0)
  assert.equal(p.settings[other], -40, 'The other strip still follows the dial')
  const live = [.1, .3, .6].map(at => p.frame(at)[mine])
  assert.deepEqual(live, [0, 0, 0], 'No oscillator moves the new fader')
})

test('opening a song with a surviving audio strip keeps it separate from a new MIDI track', t => {
  for (const manual of [true, false]) {
    const { p, docs } = desk(t)
    if (manual) p.addAudioTrack()
    const n = p.addMidiTrack()
    addDevice(p, n, 'chain:onewave')
    const old = p.audioTo(n)
    p.renameAudio(1, 'Earlier')
    p.tune({ ['audioMix' + old + 'Mute']: 1, ['audioMix' + old + 'Dry']: -23 })
    const work = manual ? { p, docs } : desk(t)
    if (!manual) work.docs.load(docs.save())
    work.p.removeMidiTrack(n)
    const { p: opened, docs: reload } = desk(t)
    reload.load(work.docs.save())
    assert.equal(opened.addMidiTrack(), n)
    assert.equal(opened.audioTo(n), 'off')
    addDevice(opened, n, 'chain:glassfin')
    const fresh = opened.audioTo(n)
    assert.notEqual(fresh, 'off')
    assert.notEqual(fresh, old)
    assert.equal(opened.settings['audioMix' + fresh + 'Mute'], 0)
    assert.equal(opened.settings['audioMix' + old + 'Dry'], -23)
    assert.equal(opened.audioName(1), 'Earlier')
  }
})

test('a full reopened desk can still use an untouched strip for a new instrument', t => {
  const { p, docs, strips } = desk(t, 0, 16)
  for (const mode of ['blank', 'configured', 'full']) {
    if (mode === 'configured') {
      p.renameAudio(1, 'Earlier')
      p.tune({ ['audioMix' + strips[1] + 'Mute']: 1, ['audioMix' + strips[2] + 'Dry']: -23 })
      addStripDevice(p, strips[3], 'strip:Reverb')
    }
    if (mode === 'full') for (let n = 5; n <= 16; n++) p.renameAudio(n, 'Reserved ' + n)
    const { p: opened, docs: other } = desk(t)
    other.load(docs.save())
    const n = opened.addMidiTrack()
    addDevice(opened, n, 'chain:legowelt')
    assert.equal(opened.audioTo(n), mode === 'blank' ? strips[0] : mode === 'configured' ? strips[4] : 'off')
    opened.removeMidiTrack(n)
    assert.equal(opened.tracks.audio.length, 16)
  }
})
