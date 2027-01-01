import assert from 'node:assert/strict'
import { test } from 'node:test'
import './music-devices/riffle-track.mjs'
import {
  songHistory, undoOf, MusicDocuments, MusicProject, MusicTransport, addable, addDevice, audioTrackLimit, busAudible, canBypass, canMoveTo,
  catalog, constellation, deviceBank, devicesOn, laneOf, mixerBuses, noteSources, players,
  stripTitle, trackDevices,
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
const fill = (project, strips) => {
  for (const [i, bus] of strips.slice(1).entries()) project.listenTo(bus, strips[i])
}
const heard = (project, n) => {
  const bus = project.audioTo(n)
  return project.tracks.audio.includes(bus) && busAudible(project.settings, bus) && !!project.audioInputs().get(bus)
}

test('Undo brings the Sampler back to its track with its first note', t => {
  const { project } = desk(t, 2)
  const { sampler } = project
  addDevice(project, 1, 'sampler')
  sampler.route({ baseNote: 40 })
  const undo = undoOf(t, project, () => on(project, 1, 'sampler').remove())
  assert.equal(sampler.routing.channel, 0)
  undo()
  assert.deepEqual({ ...sampler.routing }, { channel: 1, baseNote: 40, keyPad: 0 })
})

test('with 16 audio tracks a new instrument shares a strip and is heard', t => {
  const { project, strips } = desk(t, 3, audioTrackLimit)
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
  const n = 3
  assert.equal(project.audioTo(n), 'off')
  project.tune({ ['audioMix' + strips[n - 1] + 'Mute']: 1 })
  addDevice(project, n, 'chain:glassfin')
  assert.ok(heard(project, n))
  assert.equal(project.tracks.audio.length, audioTrackLimit)
})

test('a strip outside the first 16 never makes a seventeenth audio track', t => {
  const { project } = desk(t, 1)
  // Open exactly these addresses, then leave a real path to Main.
  for (const { id } of mixerBuses.slice(1, 1 + audioTrackLimit)) {
    project.routeStrip(id, 'sends')
    project.routeStrip(id, 'main')
  }
  assert.equal(project.audioTo(1), 'off')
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
  const choices = addable(1, project).map(entry => entry.key)
  assert.ok(!choices.includes('strip:Reverb'))
  assert.ok(choices.includes('chain:glassfin'), 'a new instrument can still share a strip')
  assert.throws(() => addDevice(project, 1, 'strip:Reverb'), /16\/16 audio tracks are in use/)
  assert.equal(docs.save(), before)
})

test('Removing PX parks every part and Undo brings the device back', t => {
  const { project, s, docs } = desk(t, 2)
  const written = bar => ({ steps: s.steps(1, 0).map((step, i) => (i ? step : { ...step, velocity: 90, bar })) })
  // The part that plays is in the last of three slots.
  s.setNotePattern(1, 0, written(2))
  s.setNotePattern(1, 1, { ...written(3), baseNote: 50 })
  s.setNotePattern(1, 4, written(5))
  s.launch(1, 4)
  addDevice(project, 1, 'generator:rill')
  const before = docs.save()
  const undo = undoOf(t, docs, () => on(project, 1, 'px').remove())
  assert.equal(s.pxEnabled(1), false)
  assert.equal(s.stepBars, 1)
  assert.deepEqual([0, 1, 4].map(slot => s.occupied(1, slot)), [true, true, true])
  undo()
  assert.deepEqual([0, 1, 4].map(slot => s.steps(1, slot)[0].bar), [2, 3, 5])
  assert.equal(docs.save(), before)
})

test('restoring Studio instruments leaves other switches alone', t => {
  const { project } = desk(t, 1)
  addDevice(project, 1, 'studio:bells')
  addDevice(project, 1, 'studio:leakypipe')
  project.tune({ audioBells: 33, stoppedVoices: ['audioWf2080'] })
  const history = songHistory(t, project)
  on(project, 1, 'studio:bells').remove()
  history.look()
  on(project, 1, 'studio:leakypipe').remove()
  assert.ok(history.undo())
  assert.ok(on(project, 1, 'studio:leakypipe'))
  assert.ok(!on(project, 1, 'studio:bells'))
  assert.ok(history.undo())
  assert.equal(project.settings.audioBells, 33)
  assert.deepEqual(project.settings.stoppedVoices, ['audioWf2080'])
})

test('a sound goes quiet with its track as it does by itself, and both undo the same way', t => {
  const { project, docs } = desk(t, 1)
  project.tune({ audioBells: 33 })
  addDevice(project, 1, 'studio:bells')
  project.tune({ audioBells: 33 })
  const before = docs.save()
  const saved = () => JSON.parse(docs.save())
  const undo = undoOf(t, docs, () => on(project, 1, 'studio:bells').remove())
  const alone = saved()
  undo()
  assert.equal(docs.save(), before)
  const history = songHistory(t, project)
  project.removeMidiTrack(1)
  assert.deepEqual(saved().settings, alone.settings)
  history.undo()
  project.tune({ audioChoir: 12 })
  assert.deepEqual([project.settings.audioBells, project.settings.audioChoir], [33, 12])
  assert.equal(on(project, 1, 'studio:bells')?.entry.title, 'Belfry')
})

test('a modulator stops with its track instead of following its own clock', t => {
  const { project, docs } = desk(t, 1)
  addDevice(project, 1, 'constellation:cascade8')
  const before = docs.save()
  const undo = undoOf(t, docs, () => on(project, 1, 'constellation:cascade8').remove())
  const alone = project.constellation.cascade8
  undo()
  const history = songHistory(t, project)
  project.removeMidiTrack(1)
  assert.deepEqual(project.constellation.cascade8, alone)
  assert.equal(project.constellation.cascade8.on, false)
  history.undo()
  assert.equal(docs.save(), before)
  history.redo()
  assert.deepEqual(project.constellation.cascade8, alone)
})

test('WF-33 leaves the program of its channel alone', t => {
  for (const program of [1, 2, 3, 4, 77, 127]) {
    const { project, s, docs } = desk(t, 2)
    s.setChannel(1, { program })
    const saved = () => JSON.parse(docs.save()).channels[0].program
    const sent = () => s.messages().filter(e => e.bytes[0] === 0xc0).map(e => e.bytes[1])
    const same = what => {
      assert.equal(s.channel(1).program, program, what)
      assert.equal(saved(), program, what)
      assert.deepEqual([...new Set(sent())], [program], what)
    }
    project.tune({ audioWf33Sound: 2 })
    addDevice(project, 1, 'wf33')
    same('added')
    const sound = program < 4 ? program : 2
    assert.equal(project.settings.audioWf33Sound, sound)
    const undo = undoOf(t, docs, () => on(project, 1, 'wf33').remove())
    same('removed')
    undo()
    same('back')
    assert.equal(project.settings.audioWf33Sound, sound)
    addDevice(project, 2, 'wf33')
    same('moved on')
    assert.equal(project.settings.audioWf33Sound, sound, 'It keeps its sound')
    addDevice(project, 1, 'wf33')
    same('moved here')
    if (program < 4) continue
    // Such a program belongs to something else on the channel.
    on(project, 1, 'wf33').settings.write({ audioWf33Sound: 3 })
    same('its own sound')
    project.receiver.tune({ audioWf33Sound: 1 })
    same('through the receiver')
    assert.equal(project.settings.audioWf33Sound, 1)
    const { project: opened, docs: copy } = desk(t)
    copy.load(docs.save())
    assert.equal(opened.settings.audioWf33Sound, 1)
    assert.equal(opened.sequence.channel(1).program, program)
  }
})

test('WF-33 gives a channel without a program back as it was', t => {
  const { project, s } = desk(t, 2)
  project.tune({ audioWf33Sound: 2 })
  addDevice(project, 1, 'wf33')
  assert.equal(project.settings.audioWf33Sound, 2)
  addDevice(project, 2, 'wf33')
  assert.deepEqual([1, 2].map(n => s.channel(n).program), [0, 2])
  const undo = undoOf(t, project, () => on(project, 2, 'wf33').remove())
  assert.equal(s.channel(2).program, 0)
  undo()
  assert.equal(project.settings.audioWf33Sound, 2)
  assert.equal(s.channel(2).program, 2)
  on(project, 2, 'wf33').remove()
  assert.equal(s.channel(2).program, 0, 'Also when it had come back')
})

test('WF-33 never puts the program of one song into another', t => {
  const { project, s, docs } = desk(t, 1)
  project.tune({ audioWf33Sound: 2 })
  addDevice(project, 1, 'wf33')
  undoOf(t, docs, () => on(project, 1, 'wf33').remove())()
  docs.load(docs.save().replace('"tempo":120', '"tempo":90'))
  on(project, 1, 'wf33').remove()
  assert.equal(s.channel(1).program, 2)
})

const instrument = catalog().filter(row => row.key.startsWith('chain:') && row.kind === 'instrument')
test('a new instrument goes ahead of the effects that work on it', t => {
  for (const { key } of instrument) {
    const { project } = desk(t, 1)
    for (const id of ['amp', 'timing', 'cabinet']) addDevice(project, 1, 'chain:' + id)
    addDevice(project, 1, key)
    assert.deepEqual(keys(project, 1), ['chain:timing', key, 'chain:amp', 'chain:cabinet'], key)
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
  assert.deepEqual(keys(project, 1), ['chain:pitch', 'chain:glassfin', 'chain:amp', 'chain:cabinet'])
  // WF-33 and the Sampler always join ahead of the first effect.
  addDevice(project, 1, 'sampler')
  assert.deepEqual(places('amp'), [1, 3])
  on(project, 1, 'sampler').remove()
  // A song that has them the other way round can put them right, never worse.
  s.setChain(1, { ...s.chain(1), order: ['amp', 'cabinet', 'glassfin'], bypassed: [] })
  assert.deepEqual(keys(project, 1), ['chain:amp', 'chain:cabinet', 'chain:glassfin'])
  assert.deepEqual(places('amp'), [2])
  assert.deepEqual(places('glassfin'), [0, 1])
})

test('a bypassed instrument keeps its name and its strip, whichever bank it is from', t => {
  for (const [id, { kind, title }] of Object.entries(constellation)) {
    if (kind !== 'instrument') continue
    const { project, s } = desk(t, 2)
    addDevice(project, 1, 'constellation:' + id)
    const bus = project.audioTo(1)
    const name = stripTitle(project, bus)
    s.setRouting(1, { to: 2 })
    s.setStep(1, 1, { velocity: 90 })
    on(project, 1, 'constellation:' + id).setBypassed(true)
    assert.deepEqual(players(project, 1), [{ title, bypassed: true }], id)
    assert.equal(stripTitle(project, bus), name)
    s.setRouting(1, {})
    on(project, 1, 'constellation:' + id).setBypassed(false)
    assert.deepEqual(players(project, 1), [{ title, bypassed: false }], id)
  }
})

test('one rule says whose steps a track shows, takes and opens', t => {
  const { project, s, docs } = desk(t, 3)
  s.setTrack(2, { channel: 3 })
  s.setTrack(1, { channel: 2 })
  assert.deepEqual(trackDevices(project, 2), [])
  assert.equal(addDevice(project, 2, 'px'), '2:px@1')
  const before = docs.save()
  assert.throws(() => addDevice(project, 2, 'px'), /already on this track/)
  assert.equal(docs.save(), before)
  on(project, 2, 'px').remove()
  assert.equal(addDevice(project, 2, 'generator:rill'), '2:generator:rill@1')
  assert.equal(addDevice(project, 2, 'px'), '2:px@1')
  assert.deepEqual(s.generator(1).stages.map(stage => stage.id), ['rill', 'px'])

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

test('PX has a switch even on an empty lane or beside another source', t => {
  const { project, s } = desk(t, 1)
  const px = () => on(project, 1, 'px')
  assert.equal(px(), undefined)
  s.setStep(1, 1, { velocity: 90 })
  addDevice(project, 1, 'generator:rill')
  assert.deepEqual(devicesOn(project, 1).map(d => d.bypassed), [false, false])
  px().setBypassed(true)
  assert.deepEqual(devicesOn(project, 1).map(d => d.bypassed), [true, false])
  s.setStep(1, 1, { velocity: 0 })
  assert.equal(canBypass(px()), true)
})

test('a pad deck recalls each grid of a scene as its register says', () => {
  const html = (strings, ...values) => ({ strings, values })
  const visit = part =>
    Array.isArray(part) ? part.flatMap(visit) : part?.strings ? [part, ...part.values.flatMap(visit)] : []
  for (const id of ['octaslice', 'cracklebank']) {
    const d = deviceBank.get(id)
    const click = (patch, label) => {
      const next = { ...patch }
      const face = d.face({
        html, svg: html, patch, tick: -1, now: () => -1, channel: 1, tempo: 120, notes: [], controls: [], length: 16,
        change: values => Object.assign(next, values),
      })
      for (const { strings, values } of visit(face)) {
        const i = strings.findIndex((text, i) =>
          text.endsWith('@click=') && (values.includes(label) || strings[i + 1]?.startsWith('>' + label + '<')))
        if (i < 0) continue
        values[i]({ detail: 0, currentTarget: {} })
        return next
      }
      assert.fail('No button ' + label)
    }
    const live = d.dials.find(f => f.label === 'Grid 10 register 01')
    const stored = d.dials.find(f => f.label === 'Scene 02 Grid 10 register 01')
    assert.deepEqual([stored.min, stored.max], [live.min, live.max])
    const start = { ...Object.fromEntries(d.dials.map(f => [f.key, f.value])), gates0: 1, target: 1 }
    const saved = click(start, 'Store scene')
    // -1 turns the row in the middle, 0 is silence, and 1 is the first step of the first lane.
    for (const value of [-1, 0, 1, live.max]) {
      assert.equal(click({ ...saved, [stored.key]: value }, 'Edit scene 02')[live.key], value, id + ' ' + value)
      assert.equal(click({ ...start, [live.key]: value }, 'Store scene')[stored.key], value, id + ' stores ' + value)
    }
  }
})

test('Studio patterns keep a MIDI send open until something on the track takes notes', t => {
  const { project, s, docs } = desk(t, 2)
  s.setStep(1, 1, { note: 52, velocity: 100 })
  s.setRouting(1, { to: 2 })
  const heard = () => s.score(2).notes.map(hit => hit.note)
  addDevice(project, 1, 'studio:falls')
  assert.deepEqual(heard(), [52])
  assert.deepEqual(players(project, 1, undefined, true), [])
  assert.equal(players(project, 1).length, 1)
  project.setStudioMode('Falls', 'gate')
  assert.deepEqual(heard(), [])
  project.setStudioMode('Falls', 'free')
  addDevice(project, 1, 'studio:panford')
  assert.deepEqual(heard(), [])
  project.setStudioMode('PanFord', 'free')
  assert.deepEqual(heard(), [52])
  const saved = docs.save()
  project.setStudioMode('PanFord', 'notes')
  docs.load(saved)
  assert.deepEqual(heard(), [52])
})

test('Studio performance belongs to each instrument across moves, history and song swaps', t => {
  const { project, docs } = desk(t, 2)
  addDevice(project, 1, 'studio:panford')
  addDevice(project, 1, 'studio:falls')
  assert.equal(project.studioMode('PanFord'), 'notes')
  assert.equal(project.studioMode('Falls'), 'free')
  assert.throws(() => project.setStudioMode('Falls', 'notes'), RangeError)
  assert.throws(() => project.setStudioMode('Wf33', 'gate'), RangeError)
  assert.throws(() => project.setStudioMode('Steel', 'free'), RangeError)
  const initial = docs.save()
  assert.deepEqual(JSON.parse(initial).inputModes, { Falls: 'free', PanFord: 'notes' })
  const history = songHistory(t, docs)
  let refreshes = 0
  project.addEventListener('gate-change', () => refreshes++)
  project.setStudioMode('PanFord', 'free')
  project.setStudioMode('PanFord', 'free')
  assert.equal(refreshes, 1)
  assert.ok(history.undo())
  assert.equal(docs.save(), initial)
  assert.ok(history.redo())
  assert.equal(project.studioMode('PanFord'), 'free')
  addDevice(project, 2, 'studio:panford')
  assert.equal(project.channel('PanFord'), 2)
  assert.equal(project.studioMode('PanFord'), 'free')
  const moved = docs.save()
  on(project, 2, 'studio:panford').remove()
  assert.deepEqual(JSON.parse(docs.save()).inputModes, { Falls: 'free' })
  docs.load(moved)
  assert.equal(docs.save(), moved)
  const legacy = JSON.parse(moved)
  delete legacy.inputModes
  docs.load(JSON.stringify(legacy))
  assert.equal(project.studioMode('PanFord'), 'gate')
  assert.equal(project.studioMode('Falls'), 'gate')
  assert.equal(project.settings.audioPanFordSpace, 0, 'older mixes never heard the default echo')
  const dry = JSON.parse(docs.save())
  assert.deepEqual(dry.inputModes, { PanFord: 'gate' })
  assert.deepEqual(dry.settings, { ...legacy.settings, audioPanFordSpace: 0 })
  docs.revert()
  assert.equal(docs.save(), moved)
})

test('a pre-echo mix stays dry until the player brings up the echo, including in Gate', t => {
  const { project, docs } = desk(t, 1)
  addDevice(project, 1, 'studio:panford')
  project.tune({ audioPanFordSpace: 135, audioPanFordTailDecay: 7 })
  const legacy = JSON.parse(docs.save())
  delete legacy.inputModes
  docs.load(JSON.stringify(legacy))
  assert.equal(project.frame(0).audioPanFordSpace, 0)
  assert.equal(project.settings.audioPanFordTailDecay, 7)
  project.tune({ audioPanFordSpace: 44 })
  const wet = docs.save()
  project.tune({ audioPanFordSpace: 0 })
  docs.load(wet)
  assert.equal(project.studioMode('PanFord'), 'gate')
  assert.equal(project.frame(0).audioPanFordSpace, 44)
  assert.equal(docs.save(), wet)
})

test('Studio modes reject malformed and unowned inputs without changing the song', t => {
  const { project, docs } = desk(t, 1)
  addDevice(project, 1, 'studio:leakypipe')
  addDevice(project, 1, 'studio:steel')
  addDevice(project, 1, 'studio:sankyoku')
  addDevice(project, 1, 'studio:drums')
  addDevice(project, 1, 'wf33')
  const before = docs.save()
  const song = JSON.parse(before)
  assert.deepEqual(song.inputModes, { LeakyPipe: 'notes', Steel: 'notes', Sankyoku: 'notes', Drums: 'free' })
  for (const inputModes of [null, [], {}, { Unknown: 'free' }, { Drums: 'gate' }, { Drums: 'notes' },
    { Drums: 'bad' }, { PanFord: 'free' }, { Wf33: 'notes' }, { Steel: 1 }]) {
    assert.throws(() => docs.load(JSON.stringify({ ...song, inputModes })), TypeError)
    assert.equal(docs.save(), before)
  }
  assert.ok(project.frame(0).audioBeat > 0 || project.frame(0).audioPulse > 0)
  project.setStudioMode('Drums', 'gate')
  assert.equal(project.frame(0).audioBeat, 0)
  assert.equal(project.frame(0).audioPulse, 0)
})
