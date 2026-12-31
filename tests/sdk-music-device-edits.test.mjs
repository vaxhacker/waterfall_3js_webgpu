import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import {
  MusicDocuments, MusicProject, MusicTransport, addDevice, audioTrackLimit, busAudible, canBypass, canMoveTo,
  catalog, constellation, deviceOutput, devicesOn, sdkAlias, laneOf, mixerBuses, noteSources, players, silence,
  songDevices, stripTitle, trackDevices,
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

test('the undo of the pads never takes the Sampler off its track', t => {
  const { project } = desk(t, 2)
  const { sampler } = project
  addDevice(project, 1, 'sampler')
  assert.equal(sampler.canUndo, false, 'A new Sampler has nothing to undo')
  sampler.route({ baseNote: 40 })
  const undo = on(project, 1, 'sampler').remove()
  assert.equal(sampler.routing.channel, 0)
  undo()
  assert.deepEqual({ ...sampler.routing }, { channel: 1, baseNote: 40, keyPad: 0 })
  on(project, 1, 'sampler').remove()
  addDevice(project, 2, 'sampler')
  sampler.undo()
  assert.deepEqual({ ...sampler.routing }, { channel: 2, baseNote: 36, keyPad: 0 }, 'The base note goes back, the Sampler stays')
  sampler.redo()
  assert.deepEqual({ ...sampler.routing }, { channel: 2, baseNote: 40, keyPad: 0 })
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
  for (const { id } of mixerBuses.slice(1, 1 + audioTrackLimit)) project.routeStrip(id, 'sends')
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
  assert.throws(() => addDevice(project, 1, 'strip:Reverb'), /16\/16 audio tracks are in use/)
  assert.equal(docs.save(), before)
})

test('steps that no longer fit stay away whole, and come back when they do', t => {
  const { project, s, docs } = desk(t, 2)
  const written = bar => ({ steps: s.steps(1, 0).map((step, i) => (i ? step : { ...step, velocity: 90, bar })) })
  // The part that plays is in the last of three slots.
  s.setNotePattern(1, 0, written(2))
  s.setNotePattern(1, 1, { ...written(3), baseNote: 50 })
  s.setNotePattern(1, 4, written(5))
  s.launch(1, 4)
  addDevice(project, 1, 'generator:rill')
  const undo = on(project, 1, 'px').remove()
  s.setStep(2, 1, { velocity: 90, bar: 4 })
  const before = docs.save()
  assert.throws(undo, /16 bars/)
  assert.equal(docs.save(), before, 'Not a part of it came back')
  s.setStep(2, 1, { bar: 1 })
  s.setNotePattern(1, 1, { baseNote: 72 })
  undo()
  assert.deepEqual([0, 1, 4].map(slot => s.steps(1, slot)[0].bar), [2, 3, 5])
  assert.equal(s.notePattern(1, 1).baseNote, 72, 'The later edit wins')
})

test('a device never returns to another track with the same number', t => {
  const { project, strips: [a, b] } = desk(t, 1, 2)
  project.routeAudio(1, b)
  addDevice(project, 1, 'chain:pitch')
  addDevice(project, 1, 'strip:Reverb')
  const undo = ['chain:pitch', 'strip:Reverb'].map(key => on(project, 1, key).remove())
  project.removeMidiTrack(1)
  project.undoRemoveTrack()
  project.removeAudioTrack(b)
  project.undoRemoveTrack()
  for (const back of undo) back()
  assert.deepEqual(keys(project, 1), ['px', 'chain:pitch', 'strip:Reverb'], 'The same track, there again')
  const later = ['chain:pitch', 'strip:Reverb'].map(key => on(project, 1, key).remove())
  project.removeMidiTrack(1)
  project.removeAudioTrack(b)
  assert.deepEqual([project.addMidiTrack(), project.addAudioTrack()], [1, b])
  project.routeAudio(1, b)
  for (const back of later) back()
  assert.deepEqual(keys(project, 1), ['px'])
  assert.ok(project.tracks.audio.includes(a))
})

test('a generator comes back with the settings it has now', t => {
  const { project, s } = desk(t, 1)
  addDevice(project, 1, 'generator:rill')
  addDevice(project, 1, 'px')
  on(project, 1, 'generator:rill').settings.write({ threshold: 58 })
  const undo = on(project, 1, 'generator:rill').remove()
  const state = s.generator(1)
  s.setGenerator(1, { ...state, patches: { rill: { ...state.patches.rill, threshold: 0 } } })
  undo()
  assert.deepEqual([s.generator(1).active, s.generator(1).layer], ['rill', true])
  assert.equal(on(project, 1, 'generator:rill').settings.read().threshold, 0)
})

test('a chain device comes back without its old values where newer ones were set', t => {
  const { project, s } = desk(t, 1)
  addDevice(project, 1, 'chain:range')
  on(project, 1, 'chain:range').settings.write({ lowNote: 30, highNote: 90 })
  const undo = on(project, 1, 'chain:range').remove()
  const cleared = s.chain(1)
  s.setChain(1, { ...cleared, values: { ...cleared.values, lowNote: 44 } })
  undo()
  assert.deepEqual(on(project, 1, 'chain:range').settings.read(), { lowNote: 44, highNote: 90 })
})

/** A song from before the gates, where a sound without a track plays by itself. */
function older(t, settings) {
  const made = desk(t)
  const song = JSON.parse(made.docs.save())
  song.legacySources = true
  song.clipOutputs = ['Field', 'Grains']
  song.trackLayout = { midi: [1, 2], audio: mixerBuses.map(b => b.id) }
  Object.assign(song.settings, settings)
  made.docs.load(JSON.stringify(song))
  // The first edit of a loaded song also stores where its LFOs are.
  made.project.tune({})
  return made
}

test('a Studio sound that returns leaves the switches of the others alone', t => {
  const { project } = older(t, { audioBells: 33 })
  project.connect('audioWf2080', 1, true)
  project.connect('audioLeakyPipe', 1, true)
  addDevice(project, 1, 'studio:bells')
  addDevice(project, 1, 'studio:leakypipe')
  const bells = on(project, 1, 'studio:bells').remove()
  const pipe = on(project, 1, 'studio:leakypipe').remove()
  assert.deepEqual(project.settings.stoppedVoices, ['audioLeakyPipe'])
  project.tune({ audioWf2080: 0, stoppedVoices: ['audioLeakyPipe', 'audioWf2080'] })
  bells()
  assert.equal(project.settings.audioBells, 33)
  assert.deepEqual(project.settings.stoppedVoices, ['audioLeakyPipe', 'audioWf2080'])
  pipe()
  assert.deepEqual(project.settings.stoppedVoices, ['audioWf2080'])
})

test('a sound goes quiet with its track as it does by itself, and both undo the same way', t => {
  const { project, docs } = older(t, { audioBells: 33 })
  addDevice(project, 1, 'studio:bells')
  const before = docs.save()
  const saved = () => JSON.parse(docs.save())
  const undo = on(project, 1, 'studio:bells').remove()
  const alone = saved()
  undo()
  assert.equal(docs.save(), before)
  project.removeMidiTrack(1)
  assert.deepEqual(songDevices(project).filter(d => d.on), [], 'Nothing starts to play by itself')
  assert.deepEqual(saved().settings, alone.settings)
  project.tune({ audioChoir: 12 })
  project.undoRemoveTrack()
  assert.deepEqual([project.settings.audioBells, project.settings.audioChoir], [33, 12])
  assert.equal(on(project, 1, 'studio:bells')?.entry.title, 'Belfry')
})

test('a modulator stops with its track instead of following its own clock', t => {
  const { project, docs } = desk(t, 1)
  addDevice(project, 1, 'constellation:cascade8')
  const before = docs.save()
  const undo = on(project, 1, 'constellation:cascade8').remove()
  const alone = project.constellation.cascade8
  undo()
  project.removeMidiTrack(1)
  assert.deepEqual(project.constellation.cascade8, alone)
  assert.equal(project.constellation.cascade8.on, false)
  project.undoRemoveTrack()
  assert.equal(docs.save(), before)
  // Its knobs can change while it is away.
  project.removeMidiTrack(1)
  const slot = project.constellation.cascade8
  project.setConstellation({ ...project.constellation, cascade8: { ...slot, patch: { ...slot.patch, cycle: 24 } } })
  project.undoRemoveTrack()
  const { on: power, channel, patch } = project.constellation.cascade8
  assert.deepEqual([power, channel, patch.noteSource, patch.cycle], [true, 1, 1, 24])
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
    const undo = on(project, 1, 'wf33').remove()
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
  const undo = on(project, 2, 'wf33').remove()
  assert.equal(s.channel(2).program, 0)
  undo()
  assert.equal(project.settings.audioWf33Sound, 2)
  const later = on(project, 2, 'wf33').remove()
  s.setChannel(2, { program: 77 })
  later()
  assert.equal(s.channel(2).program, 77)
  assert.equal(project.settings.audioWf33Sound, 2)
  s.setChannel(2, { program: 2 })
  on(project, 2, 'wf33').remove()
  assert.equal(s.channel(2).program, 2, 'Somebody set this one')
})

test('WF-33 never puts the program of one song into another', t => {
  const { project, s, docs } = desk(t, 1)
  project.tune({ audioWf33Sound: 2 })
  addDevice(project, 1, 'wf33')
  const undo = on(project, 1, 'wf33').remove()
  undo()
  docs.load(docs.save().replace('"tempo":120', '"tempo":90'))
  on(project, 1, 'wf33').remove()
  assert.equal(s.channel(1).program, 2)
  undo()
  assert.equal(project.receiver.channel, 0, 'The way back belonged to the other song')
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
    assert.equal(silence(project, 1), title + ' bypassed')
    on(project, 1, 'constellation:' + id).setBypassed(false)
    assert.deepEqual(players(project, 1), [{ title, bypassed: false }], id)
  }
})

test('an instrument that plays into another strip warns about that strip alone', async t => {
  const id = Object.keys(constellation).find(id => constellation[id].midi && constellation[id].kind === 'instrument')
  const { outputFiles } = await build({
    stdin: {
      contents: "export { devicePanel } from '@waterfallmusic/sdk/constellation/faces/host'; export { render } from 'lit'",
      resolveDir: resolve('examples/mixer'),
    },
    alias: sdkAlias, bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'faces',
    loader: { '.css': 'text' },
  })
  const { window } = new JSDOM('<main></main>', { runScripts: 'outside-only', pretendToBeVisual: true })
  t.after(() => window.close())
  window.eval('window.IntersectionObserver = window.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} }')
  window.eval(outputFiles[0].text + ';window.faces = faces')
  const { project } = desk(t, 1)
  addDevice(project, 1, 'constellation:' + id)
  const warning = async output => {
    const settings = { ...project.settings, constellation: project.constellation }
    const main = window.document.querySelector('main')
    window.faces.render(window.faces.devicePanel(id, { settings, output }), main)
    await main.firstElementChild.updateComplete
    return main.firstElementChild.shadowRoot.querySelector('.warning')?.textContent.trim() ?? ''
  }
  const bus = project.audioTo(1)
  assert.notEqual(bus, 'Synth')
  project.tune({ audioMixSynthMute: 1 })
  assert.equal(await warning(deviceOutput(project, 1)), '')
  assert.equal(await warning(undefined), 'Synth muted or soloed out', 'Without a track it plays there')
  project.tune({ audioMixSynthMute: 0, ['audioMix' + bus + 'Mute']: 1 })
  assert.equal(await warning(deviceOutput(project, 1)), stripTitle(project, bus) + ' muted or soloed out')
  project.routeAudio(1, 'off')
  assert.equal(await warning(deviceOutput(project, 1)), '')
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
