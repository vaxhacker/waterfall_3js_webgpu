import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import {
  addable, songHistory, undoOf, MusicDocuments, MusicProject, MusicTransport, addDevice, addStripDevice, addableDevices, appDirectory, availableEffects, catalog,
  constellation, deviceBank, findDevices, fresh, generators, indexDevices, mixerBuses, stripDevices,
  studioApp, synonyms, trackDevices, vintageUnits, generatorInput,
} from './midi/workstation.mjs'

function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => {
    transport.close()
    project.close()
  })
  return { project, transport, docs: new MusicDocuments(project, transport) }
}
const entry = key => catalog().find(row => row.key === key)
const keys = (project, n) => trackDevices(project, n).map(d => d.entry.key)
const on = (project, n, key) => trackDevices(project, n).find(d => d.entry.key === key)
const notes = (sequence, track, slot = sequence.playingSlot(track)) =>
  sequence.setNotePattern(track, slot, {
    steps: sequence.steps(track, slot).map((cell, i) => sequence.lite(track) && i >= 16 ? cell :
      { note: 60 + (i % 5), velocity: i % 3 ? 0 : 90, gate: sequence.lite(track) ? 85 : 70 }),
  })
const effects = [...availableEffects('Master'), 'Avenue']
const studio = [
  'drums', 'infinity', 'agate', 'tekher', 'synth', 'steel', 'didgeridoo', 'bells', 'rainmaker', 'sankyoku', 'chant',
  'choir', 'drone', 'brin', 'city', 'carrier', 'wf2080', 'panford', 'leakypipe', 'falls', 'noisemachine', 'fire',
  'birds', 'crickets', 'field', 'apollo', 'scripture', 'grains', 'metal', 'spirit',
]

test('Add Device lists only available sources and effects for the current destination', t => {
  const { project: p } = desk(t)
  p.addMidiTrack()
  p.addMidiTrack()
  const offered = (place, key) => addable(place, p).some(d => d.key === key)
  assert.equal(offered(1, 'px'), true)
  addDevice(p, 1, 'px')
  assert.equal(offered(1, 'px'), false)
  assert.equal(offered(1, 'chain:jetsteps'), true)
  addDevice(p, 1, 'chain:jetsteps')
  assert.equal(offered(1, 'chain:jetsteps'), true)
  assert.equal(offered(2, 'chain:jetsteps'), true)
  on(p, 1, 'chain:jetsteps').remove()
  assert.equal(offered(1, 'chain:jetsteps'), true)
  p.sequence.setTrack(2, { channel: 1 })
  assert.equal(offered(2, 'generator:millrace'), false)
  assert.equal(offered(2, 'roll'), false)
  assert.equal(offered(2, 'chain:pitch'), true)
  p.sequence.setTrack(2, { channel: 2 })
  assert.equal(offered(2, 'generator:millrace'), true)
  addDevice(p, 1, 'chain:glassfin')
  const bus = p.destination(1)
  assert.ok(bus)
  assert.ok(offered(bus, 'strip:EQ+'))
  addStripDevice(p, bus, 'strip:EQ+')
  for (const place of [bus, 1]) {
    assert.ok(addable(place, p).some(({ key }) => key.startsWith('strip:EQ+')))
    assert.ok(offered(place, 'strip:Reverb'))
  }
  assert.ok(!addable(bus, p).some(({ kind }) => kind !== 'effect'))
})

test('the Piano Roll occupies only its MIDI track and leaves every reverb available', t => {
  const { project } = desk(t)
  const track = project.addMidiTrack()
  const strip = project.addAudioTrack()
  const keysAt = place => addable(place, project).map(entry => entry.key)
  assert.ok(keysAt(track).includes('roll'))
  addDevice(project, track, 'roll')
  for (const place of [track, strip, ...project.returns.map(id => project.returnChannel(id)), 'Master']) {
    const offered = keysAt(place)
    assert.ok(!offered.includes('roll'), String(place))
    for (const key of ['strip:Reverb', 'strip:BLKH0LE', 'strip:MISTBANK', 'constellation:highmist'])
      assert.ok(offered.includes(key), place + ' offers ' + key)
  }
})

test('Add Device offers the local writer even with another track sending the same device', t => {
  const { project: p } = desk(t)
  p.addMidiTrack()
  p.addMidiTrack()
  notes(p.sequence, 2)
  addDevice(p, 2, 'generator:millrace')
  p.sequence.setTrack(2, { channel: 1 })
  on(p, 1, 'px').setBypassed(true)
  for (const key of ['px', 'generator:millrace']) {
    assert.ok(addable(1, p).some(e => e.key === key))
    assert.equal(addDevice(p, 1, key), '1:' + key)
    assert.equal(keys(p, 1).filter(k => k === key).length, 2)
    assert.ok(!addable(1, p).some(e => e.key === key))
  }
})

test('Add Device hides a parked PX until its saved bar cycle fits again', t => {
  const { project: p } = desk(t)
  p.addMidiTrack()
  p.addMidiTrack()
  const s = p.sequence
  s.setStep(1, 1, { note: 61, velocity: 90, bar: 5 })
  on(p, 1, 'px').remove()
  s.setStep(2, 1, { note: 58, velocity: 90, bar: 7 })
  assert.ok(!addable(1, p).some(e => e.key === 'px'))
  s.setStep(2, 1, { bar: 1 })
  assert.ok(addable(1, p).some(e => e.key === 'px'))
  addDevice(p, 1, 'px')
  assert.equal(s.stepBars, 5)
  assert.equal(s.score(1).notes[0].note, 61)
  s.setStep(1, 1, { bar: 7 })
  on(p, 1, 'px').setBypassed(true)
  s.setStep(2, 1, { bar: 3 })
  assert.ok(!addable(1, p).some(e => e.key === 'px'))
  s.setStep(2, 1, { bar: 1 })
  assert.ok(addable(1, p).some(e => e.key === 'px'))
})

test('Add Device gives another track an independent hosted effect', t => {
  const { project: p } = desk(t)
  p.addMidiTrack()
  const bus = p.addAudioTrack()
  const key = 'constellation:chophouse'
  const uid = addStripDevice(p, bus, key)
  assert.ok(!p.destination(1))
  assert.ok(addable(1, p).some(e => e.key === key))
  assert.notEqual(addDevice(p, 1, key), uid)
  assert.equal(stripDevices(p, bus)[0].uid, uid)
  // The strip was made by hand, so the track gets one of its own.
  assert.ok(p.destination(1) && p.destination(1) !== bus)
  assert.ok(on(p, 1, key))
  assert.ok(addable(1, p).some(e => e.key === key))
})

function expectedDeviceKeys() {
  return [
    'px', 'roll', 'wf33',
    ...Object.keys(generators).map(id => 'generator:' + id),
    ...['pitch', 'range', 'velocity', 'length', 'timing', ...deviceBank.keys()].map(id => 'chain:' + id),
    ...effects.map(id => 'strip:' + id),
    ...vintageUnits.map(unit => 'strip:EQ+:' + unit.id),
    ...Object.keys(constellation).map(id => 'constellation:' + id),
    ...studio.map(id => 'studio:' + id),
  ]
}

test('the catalog describes every device of every bank once', () => {
  const rows = catalog()
  assert.equal(new Set(rows.map(r => r.key)).size, rows.length)
  assert.equal(new Set(rows.map(r => r.title.toLowerCase())).size, rows.length, 'No two devices share a title')
  assert.deepEqual(rows.map(r => r.key).sort(), expectedDeviceKeys().sort())
  for (const row of rows) {
    assert.ok(['midi', 'instrument', 'effect', 'modulator'].includes(row.kind), row.key)
    assert.ok(row.title && row.help && row.folder, row.key)
    assert.notEqual(row.folder, 'More', row.key + ' needs a row in device-tags.ts')
    assert.ok(row.tags.length && row.tags.every(tag => /^[a-z0-9][a-z0-9-]*$/.test(tag)), row.key)
    assert.equal(new Set(row.tags).size, row.tags.length, row.key)
  }
  // One folder never comes back later in the list.
  const places = rows.map(r => r.kind + '/' + r.folder)
  assert.equal(places.filter((place, i) => place !== places[i - 1]).length, new Set(places).size)
})

test('kinds, tags and the two Millwheels tell devices apart', () => {
  assert.equal(entry('px').kind, 'midi')
  for (const id of Object.keys(generators)) {
    assert.equal(entry('generator:' + id).kind, 'midi')
    assert.ok(entry('generator:' + id).tags.includes('generator'), id)
  }
  for (const [id, { kind }] of Object.entries(constellation)) assert.equal(entry('constellation:' + id).kind, kind)
  assert.equal(entry('chain:orbitloom').kind, 'midi')
  assert.ok(entry('chain:orbitloom').tags.includes('generator'))
  assert.equal(entry('chain:pulseforge').kind, 'instrument')
  assert.equal(entry('chain:millwheel').kind, 'midi')
  assert.equal(entry('constellation:millwheel').kind, 'effect')
  assert.notEqual(entry('chain:millwheel').title, entry('constellation:millwheel').title)
  assert.equal(entry('wf33').scope, 'song')
  assert.equal(entry('px').scope, 'track')
})

test('devices on a track can be added, bypassed, moved and removed through one interface', t => {
  const { project } = desk(t)
  assert.throws(() => addDevice(project, 1, 'chain:pitch'), /No such MIDI track/)
  assert.deepEqual(project.tracks.midi, [], 'A failed add must not create a track')
  assert.deepEqual(trackDevices(project, 1), [])
  const n = project.addMidiTrack()
  addDevice(project, n, 'px')
  const first = addDevice(project, n, 'chain:pitch')
  addDevice(project, n, 'chain:timing')
  assert.throws(() => addDevice(project, n, 'chain:nothing'), /Unknown device/)
  const next = addDevice(project, n, 'chain:pitch')
  assert.notEqual(first, next)
  trackDevices(project, n).find(d => d.uid === next).remove()
  const titles = () => trackDevices(project, n).map(d => d.entry.title)
  assert.deepEqual(titles(), ['PX19Lite', 'Transpose', 'Timing'])
  const pitch = on(project, n, 'chain:pitch')
  assert.equal(pitch.uid, first)
  assert.deepEqual(pitch.settings.read(), { semitones: 0 })
  pitch.settings.write({ semitones: 7, lowNote: 40 })
  assert.deepEqual(on(project, n, 'chain:pitch').settings.read(), { semitones: 7 })
  assert.equal(project.sequence.chain(n).values.lowNote, 0, 'A preset never reaches past its device')
  pitch.setBypassed(true)
  assert.equal(on(project, n, 'chain:pitch').bypassed, true)
  assert.equal(pitch.index, 1)
  pitch.moveTo(2)
  assert.deepEqual(titles(), ['PX19Lite', 'Timing', 'Transpose'])
  assert.throws(() => pitch.moveTo(3), RangeError)
  const undo = undoOf(t, project, () => pitch.remove())
  assert.deepEqual(titles(), ['PX19Lite', 'Timing'])
  undo()
  assert.deepEqual(titles(), ['PX19Lite', 'Timing', 'Transpose'])
  assert.equal(on(project, n, 'chain:pitch').bypassed, true)
  assert.deepEqual(on(project, n, 'chain:pitch').settings.read(), { semitones: 7 })
})

test('a MIDI track starts empty and an explicitly added PX survives save, removal and Undo', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  assert.deepEqual(keys(project, n), [])
  assert.equal(addDevice(project, n, 'px'), n + ':px')
  assert.notEqual(on(project, n, 'px').canRemove, false)
  const saved = docs.save()
  docs.load(saved)
  assert.deepEqual(keys(project, n), ['px'])
  const restore = undoOf(t, docs, () => on(project, n, 'px').remove())
  assert.deepEqual(keys(project, n), [])
  restore()
  assert.equal(docs.save(), saved)
  project.sequence.setStep(n, 1, { velocity: 90 }, 3)
  addDevice(project, n, 'chain:onewave')
  const bus = project.audioTo(n)
  const before = docs.save()
  const undo = undoOf(t, docs, () => on(project, n, 'px').remove())
  assert.deepEqual(keys(project, n), ['chain:onewave'])
  assert.deepEqual(project.sequence.score(n).notes, [], 'Parked steps are silent')
  assert.equal(project.audioTo(n), bus)
  undo()
  assert.equal(docs.save(), before)
})

test('PX19Lite has one device per track and saves its own clock, offsets and 16 slots', t => {
  const { project, docs } = desk(t)
  const s = project.sequence
  const n = project.addMidiTrack()
  assert.equal(addDevice(project, n, 'px'), '1:px')
  assert.throws(() => addDevice(project, n, 'px'), RangeError)
  assert.deepEqual(s.lite(n), { clock: 16, length: 16, mono: false, base: 60, time: 10, input: 'Off' })
  assert.equal(s.playingSlot(n), 0)
  s.setLite(n, { clock: 32, length: 4, base: 48, time: 10 })
  s.setStep(n, 1, { note: 67, velocity: 85, durationOffset: -3, delayMs: 5, bar: 2, shift: 1 })
  s.setStep(n, 16, { velocity: 112, note: 64 })
  s.copyPattern(n, 0, 15)
  s.launch(n, 15)
  assert.throws(() => s.launch(n, 16), RangeError)
  assert.throws(() => s.setStep(n, 17, { velocity: 1 }), RangeError)
  assert.throws(() => s.setLite(n, { length: 17 }), RangeError)
  const saved = docs.save()
  const events = () => s.messages().filter(e => e.voice !== undefined).map(e => [Math.round(e.seconds * 1000), e.bytes])
  assert.deepEqual(events().slice(0, 2), [[255, [144, 55, 85]], [270, [128, 55, 0]]])
  const before = events()
  s.setLite(n, { time: 64 })
  docs.load(saved)
  assert.equal(docs.save(), saved)
  assert.deepEqual(events(), before)
  s.rotatePattern(n, 15, 1)
  assert.equal(s.steps(n)[1].velocity, 85)
  assert.equal(s.steps(n)[15].velocity, 112)
  on(project, n, 'px').remove()
  assert.deepEqual(events(), [])
  addDevice(project, n, 'px')
  assert.equal(s.playingSlot(n), 15)
  assert.equal(s.steps(n)[1].velocity, 85)
})

test('PX19Lite consumes incoming keys at its position and only sends its own notes', t => {
  const { project } = desk(t)
  const s = project.sequence
  const source = project.addMidiTrack(), n = project.addMidiTrack()
  s.setStep(source, 1, { note: 64, velocity: 50 })
  s.setRouting(n, { feed: { source, stage: 'channel' } })
  addDevice(project, n, 'chain:pitch')
  on(project, n, 'chain:pitch').settings.write({ semitones: 3 })
  addDevice(project, n, 'px')
  s.setStep(n, 1, { velocity: 80 })
  s.setStep(n, 1, { note: 48, velocity: 70 }, 7)
  const notes = () => s.score(n).notes.map(h => [h.note, h.velocity])
  assert.deepEqual(notes(), [[60, 80]])
  s.setLite(n, { input: 'Pattern' })
  assert.deepEqual(notes(), [[48, 70]])
  s.setLite(n, { input: 'Transpose' })
  assert.deepEqual(notes(), [[67, 40]])
  on(project, n, 'px').moveTo(0)
  assert.deepEqual(notes(), [[67, 40]])
  on(project, n, 'px').setBypassed(true)
  assert.deepEqual(notes(), [[67, 50]])
  assert.equal(s.playingSlot(n), 0)
})

test('PX19Lite carries a delayed last step into the next lap only after it has played', t => {
  const { project } = desk(t)
  const s = project.sequence
  const n = project.addMidiTrack()
  addDevice(project, n, 'px')
  s.clock(120, 16)
  s.setStep(n, 16, { velocity: 92, delayMs: 150 })
  const laps = s.laps(() => s.score(n).notes.map(hit => [hit.note, Math.round(hit.at * 125)]), 0, 1)
  assert.deepEqual(laps, [[], [[60, 25]]])
})

test('PX19Lite Mono ends the previous note, while Poly permits different pitches to overlap', t => {
  const { project } = desk(t)
  const s = project.sequence
  const n = project.addMidiTrack()
  addDevice(project, n, 'px')
  s.setLite(n, { time: 100 })
  s.setStep(n, 1, { note: 60, velocity: 100 })
  s.setStep(n, 2, { note: 67, velocity: 80 })
  const first = () => s.score(n).notes[0]
  assert.ok(first().length > 1)
  s.setLite(n, { mono: true })
  assert.equal(first().length, 1)
  s.setLite(n, { mono: false })
  s.setStep(n, 2, { note: 60 })
  assert.equal(first().length, 1)
})

test('a generator can play alone after PX left', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  addDevice(project, n, 'px')
  assert.throws(() => addDevice(project, n, 'px'), /already on this track/)
  on(project, n, 'px').remove()
  addDevice(project, n, 'generator:acidrain')
  assert.deepEqual(keys(project, n), ['generator:acidrain'])
})

test('PX can leave, come back with its steps, and play on either side of a processor', t => {
  const { project, docs } = desk(t)
  const { sequence } = project
  const n = project.addMidiTrack()
  const px = () => on(project, n, 'px')
  addDevice(project, n, 'px')
  sequence.setStep(n, 1, { velocity: 90 })
  const written = sequence.steps(n)
  const line = () => sequence.score(n).notes.map(note => note.note)
  const original = line()
  px().setBypassed(true)
  assert.deepEqual(line(), [])
  px().setBypassed(false)
  addDevice(project, n, 'chain:pitch')
  on(project, n, 'chain:pitch').settings.write({ semitones: 7 })
  assert.deepEqual(line(), original.map(key => key + 7))
  px().moveTo(1)
  assert.deepEqual(line(), original)
  const before = docs.save()
  const undo = undoOf(t, docs, () => px().remove())
  assert.deepEqual(keys(project, n), ['chain:pitch'])
  assert.deepEqual(line(), [])
  assert.deepEqual(sequence.steps(n), written)
  undo()
  assert.equal(docs.save(), before)
  px().remove()
  addDevice(project, n, 'px')
  assert.deepEqual(keys(project, n), ['chain:pitch', 'px'])
  assert.deepEqual(line(), original)
})

test('a generator follows the actual output at its position, through moves, bypass, save and undo', t => {
  const { project, docs } = desk(t)
  const { sequence } = project
  const n = project.addMidiTrack()
  const dev = key => on(project, n, key)
  const line = before => sequence.score(n, before).notes.map(note => note.note)
  addDevice(project, n, 'generator:millrace')
  const first = line()
  assert.ok(first.length)
  addDevice(project, n, 'chain:pitch')
  dev('chain:pitch').settings.write({ semitones: 12 })
  addDevice(project, n, 'generator:acidrain')
  assert.equal(dev('generator:acidrain').settings.read().stepSource, 1)
  assert.deepEqual(keys(project, n), ['generator:millrace', 'chain:pitch', 'generator:acidrain'])
  assert.deepEqual(line('@1:acidrain'), first.map(note => note + 12))
  const high = line()
  assert.ok(high.length)
  assert.notDeepEqual(high, line('@1:acidrain'))
  dev('chain:pitch').moveTo(0)
  assert.deepEqual(line(), high.map(note => note - 12))
  dev('generator:acidrain').setBypassed(true)
  assert.deepEqual(line(), first)
  dev('generator:acidrain').setBypassed(false)
  dev('generator:millrace').setBypassed(true)
  assert.deepEqual(line(), [], 'An empty input stays silent in Track keys mode')
  dev('generator:millrace').setBypassed(false)
  addDevice(project, n, 'px')
  assert.deepEqual(keys(project, n), ['chain:pitch', 'generator:millrace', 'generator:acidrain', 'px'])
  notes(sequence, n)
  const saved = docs.save()
  const played = sequence.messages()
  assert.ok(played.length)
  const undo = undoOf(t, docs, () => dev('generator:acidrain').remove())
  assert.deepEqual(keys(project, n), ['chain:pitch', 'generator:millrace', 'px'])
  undo()
  assert.equal(docs.save(), saved)
  const copy = desk(t)
  copy.docs.load(saved)
  assert.equal(copy.docs.save(), saved)
  assert.deepEqual(copy.project.sequence.messages(), played)
  dev('chain:pitch').remove()
  addDevice(project, n, 'chain:velocity')
  assert.deepEqual(keys(project, n), ['generator:millrace', 'generator:acidrain', 'px', 'chain:velocity'])
})

test('two independent sources layer, then send their combined notes into a second track', t => {
  const { project } = desk(t)
  const s = project.sequence
  const n = project.addMidiTrack()
  const to = project.addMidiTrack()
  addDevice(project, n, 'generator:millrace')
  const first = s.score(n).notes.length
  addDevice(project, n, 'generator:rill')
  const both = s.score(n).notes.length
  assert.ok(both > first)
  on(project, n, 'generator:millrace').setBypassed(true)
  assert.equal(s.score(n).notes.length, both - first)
  on(project, n, 'generator:millrace').setBypassed(false)
  s.setRouting(n, { to })
  addDevice(project, to, 'generator:acidrain')
  assert.equal(on(project, to, 'generator:acidrain').settings.read().stepSource, 1)
  assert.equal(s.score(to, '@2:acidrain').notes.length, both)
  assert.ok(s.score(to).notes.length)
  on(project, to, 'generator:acidrain').setBypassed(true)
  assert.equal(s.score(to).notes.length, both)
})

test('MIDI From and piano-roll notes reach a follower through earlier devices', t => {
  const { project } = desk(t)
  const s = project.sequence
  const source = project.addMidiTrack()
  const to = project.addMidiTrack()
  s.setStep(source, 1, { note: 54, velocity: 91, gate: 95 })
  s.setRouting(to, { feed: { source, stage: 'channel', onStrip: true } })
  addDevice(project, to, 'chain:pitch')
  on(project, to, 'chain:pitch').settings.write({ semitones: 7 })
  addDevice(project, to, 'generator:acidrain')
  const input = () => s.score(to, '@2:acidrain').notes.map(hit => hit.note)
  assert.deepEqual(input(), [61])
  assert.ok(s.score(to).notes.length)
  s.setNotes(to, { length: 16, notes: [{at: 0, length: 2, velocity: 90, note: 60}] })
  assert.deepEqual(input(), [67])
  assert.ok(s.score(to).notes.length)
  s.setNotes(to, undefined)
  assert.deepEqual(input(), [61])
})

test('every generator can move from first to later, and all key and step followers hear the chain', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  const s = project.sequence
  const empty = docs.save()
  for (const [id, spec] of Object.entries(generators)) {
    docs.load(empty)
    const key = 'generator:' + id
    const maker = () => on(project, n, key)
    addDevice(project, n, key)
    // Moving into the chain assigns a new voice owner. The wire notes and times stay the same.
    const events = () => s.messages().map(({ seconds, bytes }) => ({ seconds, bytes }))
    const original = events()
    assert.ok(original.length, id)
    addDevice(project, n, 'chain:pitch')
    on(project, n, 'chain:pitch').moveTo(0)
    assert.deepEqual(events(), original, id + ' behind a neutral processor')
    maker().setBypassed(true)
    assert.equal(s.score(n).notes.length, 0, id)
    maker().setBypassed(false)
    maker().remove()
    addDevice(project, n, 'px')
    s.setStep(n, 1, { velocity: 100, note: 57, durationOffset: 6 })
    addDevice(project, n, key)
    if (spec.dials.some(d => d.key === 'stepSource')) {
      maker().settings.write({ stepSource: 1 })
      assert.equal(s.score(n, '@1:' + id).notes[0].note, 57, id)
      assert.ok(s.score(n).notes.length, id)
      on(project, n, 'px').setBypassed(true)
      assert.equal(s.score(n).notes.length, 0, id + ' with silent input')
      on(project, n, 'px').setBypassed(false)
    }
    const file = docs.save()
    const played = s.messages()
    maker().moveTo(0)
    assert.equal(maker().index, 0)
    docs.load(file)
    assert.equal(maker().index, 2)
    assert.deepEqual(s.messages(), played, id + ' after reopening')
  }
})

test('PX and Jet Steps trade places while the instrument stays and the song remembers', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  const s = project.sequence
  s.setStep(n, 1, { note: 88, velocity: 100 })
  addDevice(project, n, 'chain:jetsteps')
  addDevice(project, n, 'chain:glassfin')
  const px = () => on(project, n, 'px')
  const jet = () => on(project, n, 'chain:jetsteps')
  assert.deepEqual(s.score(n, 'jetsteps').notes.map(h => h.note), [88])
  assert.ok(jet().canMoveTo(px().index))
  jet().moveTo(px().index)
  assert.deepEqual(keys(project, n), ['chain:jetsteps', 'px', 'chain:glassfin'])
  assert.equal(s.score(n, 'jetsteps').notes.length, 0)
  assert.equal(s.score(n).notes.filter(h => h.note === 88).length, 1)
  const saved = docs.save()
  px().moveTo(0)
  assert.deepEqual(keys(project, n), ['px', 'chain:jetsteps', 'chain:glassfin'])
  docs.load(saved)
  assert.deepEqual(keys(project, n), ['chain:jetsteps', 'px', 'chain:glassfin'])
  assert.equal(s.score(n, 'jetsteps').notes.length, 0)
})

test('parallel destinations, taps and the roll get the whole lane without channel devices', t => {
  const { project, docs } = desk(t)
  const s = project.sequence
  for (let i = 1; i <= 5; i++) project.addMidiTrack()
  notes(s, 1)
  s.setLayers(1, [2])
  addDevice(project, 1, 'generator:oxbow')
  addDevice(project, 1, 'chain:pitch')
  on(project, 1, 'chain:pitch').settings.write({ semitones: 7 })
  addDevice(project, 2, 'chain:pitch')
  on(project, 2, 'chain:pitch').settings.write({ semitones: -5 })
  const pitches = n => s.score(n).notes.map(h => h.note)
  const plain = () => s.written(1).notes.map(h => h.note)
  const original = plain()
  assert.equal(original.length, 22)
  assert.deepEqual(pitches(1), original.map(note => note + 7))
  assert.deepEqual(pitches(2), original.map(note => note - 5))
  for (const [i, stage] of ['pre', 'post', 'channel-pre'].entries()) {
    s.setRouting(3 + i, { feed: { source: 1, stage } })
    assert.deepEqual(pitches(3 + i), original, stage)
    assert.deepEqual(s.tap(1, stage).map(h => h.note), original, stage)
  }
  assert.equal(s.messages('input').filter(e => e.bytes[0] === 144).length, 22)
  s.setEffects(1, { lowNote: 100 })
  assert.deepEqual(pitches(3), original)
  assert.deepEqual(pitches(4), original.filter(note => note >= 100))
  assert.deepEqual(pitches(2), pitches(4).map(note => note - 5))
  s.setEffects(1, { lowNote: 0 })
  s.setTrack(1, { mute: true })
  assert.deepEqual(pitches(2), [])
  assert.deepEqual(plain(), original)
  s.setTrack(1, { mute: false })
  s.setChannel(2, { solo: true })
  assert.equal(s.tap(2, 'channel').length, 22)
  assert.deepEqual(s.tap(1, 'channel'), [])
  s.setChannel(2, { solo: false })
  s.setNotes(1, { length: 16, notes: [{ at: 0, length: 1, velocity: 88, note: 65 }] })
  assert.deepEqual(pitches(1), [72])
  assert.deepEqual(pitches(2), [60])
  docs.load(docs.save())
  assert.deepEqual(pitches(2), [60])
  s.setNotes(1, undefined)
  assert.deepEqual(plain(), original)
  const file = docs.save()
  on(project, 1, 'generator:oxbow').setBypassed(true)
  assert.equal(pitches(2).length, 6)
  docs.load(file)
  assert.deepEqual(pitches(2), original.map(note => note - 5))
})

test('a parallel lane follows reordered sources, monitored keys and chosen bars', t => {
  const { project } = desk(t)
  const s = project.sequence
  for (let i = 1; i <= 3; i++) project.addMidiTrack()
  s.setStep(1, 1, { note: 55, velocity: 100 })
  s.setLayers(1, [2])
  addDevice(project, 1, 'generator:acidrain')
  const line = n => s.score(n).notes.map(({ at, note, velocity }) => [at, note, velocity])
  const check = () => assert.deepEqual(line(2), line(1))
  check()
  on(project, 1, 'generator:acidrain').moveTo(0)
  check()
  assert.deepEqual(line(2), [[0, 55, 100]])
  on(project, 1, 'px').moveTo(0)
  s.setStep(3, 1, { note: 62, velocity: 95, bar: 2 })
  s.setStep(3, 3, { note: 65, velocity: 97 })
  s.setRouting(1, { feed: { source: 3, stage: 'channel', onStrip: true } })
  check()
  assert.ok(line(2).length)
  assert.equal(s.bars, 2)
  const second = line(2).filter(([at]) => at >= s.length).map(([at, ...keys]) => [at - s.length, ...keys])
  assert.ok(second.length)
  s.loopBars(s.seconds / 2, s.seconds / 2)
  check()
  assert.deepEqual(line(2), second)
})

function chainDesk(t) {
  const { project: p, docs } = desk(t)
  for (let i = 0; i < 3; i++) p.addMidiTrack()
  const s = p.sequence
  const toggle = key => {
    on(p, 1, key).setBypassed(true)
    on(p, 1, key).setBypassed(false)
  }
  return { p, docs, s, toggle }
}
const strike = (at, length = 1) => ({ at, length, note: 36, velocity: 90 })

/** Each note of a track as one word, to compare what two moments play. */
const heardOn = (s, track) => s.score(track).notes.map(h => [h.at, h.length, h.note, h.velocity].join())

test('the pulse of Note Water Motel is drawn once, whatever happens to the device afterwards', t => {
  // On an empty track the device plays a pulse of its own. The first edit in the
  // Piano Roll copies it, and the device must not work on that copy again.
  const ways = {
    'a power cycle': (p, track, motel) => { motel().setBypassed(true); motel().setBypassed(false) },
    'an empty PX': (p, track) => addDevice(p, track, 'px'),
    'MIDI From': (p, track) => {
      const { take } = p.sequence.routing(track)
      p.sequence.setRouting(track, { take, feed: { source: p.addMidiTrack(), stage: 'channel' } })
    },
  }
  for (const [name, change] of Object.entries(ways)) {
    const { p, s } = chainDesk(t), track = p.addMidiTrack(), key = 'generator:notemotel'
    addDevice(p, track, key)
    const motel = () => trackDevices(p, track).find(d => d.entry.key === key)
    motel().settings.write({ stepSource: 1 })
    const pulse = heardOn(s, track)
    assert.ok(pulse.length > 4, 'the device plays by itself')
    const { length, notes } = structuredClone(s.written(track))
    notes[0].velocity = 90
    s.setNotes(track, { length, notes })
    const drawn = heardOn(s, track)
    assert.deepEqual(drawn.slice(1), pulse.slice(1), 'the copy is what played')
    change(p, track, motel)
    assert.deepEqual(heardOn(s, track), drawn, name)
  }
})

test('the Piano Roll can always be removed, also when the steps under it no longer fit', t => {
  const { p, s } = chainDesk(t), track = p.addMidiTrack(), other = p.addMidiTrack()
  const device = key => trackDevices(p, track).find(d => d.entry.key === key)
  s.setStep(track, 1, { note: 60, velocity: 100, bar: 5 })
  s.setNotes(track, { length: 16, notes: [{ at: 0, length: 1, note: 72, velocity: 100 }] })
  // Steps every 5 and every 7 bars meet again after 35, and a song has 16. The
  // roll covers the first ones, so nothing refuses the second.
  s.setStep(other, 1, { note: 48, velocity: 100, bar: 7 })
  device('roll').remove()
  assert.equal(device('roll'), undefined)
  assert.equal(device('px').bypassed, true)
  assert.equal(device('px').canBypass, false, 'no switch that could only fail')
  assert.equal(s.steps(track)[0].bar, 5, 'the steps are kept')
  s.setStep(other, 1, { bar: 1 })
  assert.notEqual(device('px').canBypass, false)
  device('px').setBypassed(false)
  assert.deepEqual(s.score(track).notes.map(h => h.note), [60])
  // Steps that fit come back by themselves.
  s.setNotes(track, { length: 16, notes: [] })
  device('roll').remove()
  assert.equal(device('px').bypassed, false)
})

test('a MIDI To that an instrument has parked leaves the receiving track alone', t => {
  const { p, s } = chainDesk(t), track = p.addMidiTrack(), sender = p.addMidiTrack()
  addDevice(p, track, 'generator:notemotel')
  trackDevices(p, track).find(d => d.entry.key === 'generator:notemotel').settings.write({ stepSource: 1 })
  const alone = heardOn(s, track)
  s.setStep(sender, 1, { note: 60, velocity: 100 })
  s.setRouting(sender, { to: track })
  assert.notDeepEqual(heardOn(s, track), alone, 'the note arrives')
  addDevice(p, sender, 'chain:onewave')
  assert.deepEqual(heardOn(s, track), alone, 'the sender plays audio now')
  // A muted sender still counts as an input, so its silence is meant.
  trackDevices(p, sender).find(d => d.entry.key === 'chain:onewave').remove()
  s.setTrack(sender, { mute: true })
  assert.deepEqual(heardOn(s, track), [])
})

test('a power cycle, a new PX or a move never changes how a generator meets other notes', t => {
  // Astra's two cases first: Millrace beside a monitored track, and Spin Rack
  // behind three notes that arrive through MIDI To.
  const ways = {
    monitored: (s, track, other) => s.setRouting(track, { feed: { source: other, stage: 'channel' } }),
    sent: (s, track, other) => s.setRouting(other, { to: track }),
    shared: (s, track, other) => s.setTrack(other, { channel: track }),
  }
  for (const key of ['generator:millrace', 'generator:spinrack', 'generator:notemotel'])
    for (const [way, connect] of Object.entries(ways))
      for (const follow of [0, 1]) {
        const { p, s } = chainDesk(t)
        const track = p.addMidiTrack(), other = p.addMidiTrack()
        addDevice(p, track, key)
        const device = () => trackDevices(p, track).find(d => d.entry.key === key)
        if (!('stepSource' in device().settings.read()) && follow) continue
        if ('stepSource' in device().settings.read()) device().settings.write({ stepSource: follow })
        for (const step of [1, 6, 11]) s.setStep(other, step, { note: 36, velocity: 100 })
        connect(s, track, other)
        const line = () => s.score(track).notes.map(h => [h.at, h.length, h.note, h.velocity].join()).sort()
        const before = line(), name = [key, way, follow].join(' ')
        // An independent phrase plays beside the three notes. A follower plays from them.
        if (!follow) assert.equal(before.filter(h => h.split(',')[2] === '36').length >= 3, true, name)
        assert.ok(before.length, name)
        device().setBypassed(true)
        assert.equal(line().length, 3, name + ' off')
        device().setBypassed(false)
        assert.deepEqual(line(), before, name + ' after a power cycle')
        const uid = addDevice(p, track, 'px')
        assert.deepEqual(line(), [], name + ' with an empty PX at the end of the chain')
        trackDevices(p, track).find(d => d.uid === uid).setBypassed(true)
        assert.deepEqual(line(), before, name + ' with PX bypassed')
      }
})

test('notes drawn before PX came keep their place ahead of Transpose', t => {
  for (const from of ['drawn', 'monitored']) {
    const { p, s } = chainDesk(t)
    const line = () => s.score(1).notes.map(h => h.note)
    if (from === 'drawn') s.setNotes(1, { length: 16, notes: [strike(0, 2)] })
    else {
      // The first edit in the piano roll copies what the track hears.
      s.setStep(2, 1, { note: 36, velocity: 90 })
      s.setRouting(1, { feed: { source: 2, stage: 'channel' } })
      s.setNotes(1, s.written(1))
    }
    addDevice(p, 1, 'chain:pitch')
    on(p, 1, 'chain:pitch').settings.write({ semitones: 7 })
    assert.deepEqual(line(), [43], from)
    addDevice(p, 1, 'px')
    assert.deepEqual(line(), [43], from + ', with PX behind Transpose')
    // A note drawn now sounds like its neighbours.
    const { length, notes } = s.written(1)
    s.setNotes(1, { length, notes: [...notes, strike(8)] })
    assert.deepEqual(line(), [43, 43], from + ', with one more note')
    on(p, 1, 'px').remove()
    assert.deepEqual(line(), [43, 43], from + ', without PX')
  }
})

test('steps of a removed PX neither silence Note Water Motel nor reach a device that reads the track', t => {
  const { p, s } = chainDesk(t)
  const line = (track = 1) => s.score(track).notes.length
  addDevice(p, 2, 'generator:notemotel')
  const pulse = line(2)
  assert.ok(pulse > 1, 'The Motel has a pulse of its own on an empty track')
  s.setStep(1, 1, { note: 60, velocity: 73 })
  addDevice(p, 1, 'generator:notemotel')
  assert.equal(generatorInput(s, 1).length, 1)
  // Switched off, PX is still there: its steps rest.
  on(p, 1, 'px').setBypassed(true)
  assert.equal(line(), 0)
  assert.deepEqual(generatorInput(s, 1), [])
  on(p, 1, 'px').remove()
  assert.equal(line(), pulse, 'Nothing is left on the track but the Motel')
  assert.deepEqual(generatorInput(s, 1), [])
  addDevice(p, 1, 'px')
  assert.equal(generatorInput(s, 1)[0].velocity, 73, 'The steps come back with PX')
})

test('a track is as empty after its last generator left as a new one', t => {
  const { p, s } = chainDesk(t)
  addDevice(p, 1, 'generator:millrace')
  on(p, 1, 'generator:millrace').remove()
  // Track 2 never had a device.
  for (const track of [1, 2]) {
    assert.deepEqual(trackDevices(p, track), [])
    s.setStep(track, 1, { note: 64, velocity: 90 }, 2)
    s.launch(track, 2)
    assert.deepEqual(trackDevices(p, track).map(d => d.entry.key), ['px'])
    assert.deepEqual(s.score(track).notes.map(h => h.note), [64])
  }
  // Steps that were there stay parked when PX is taken away.
  on(p, 1, 'px').remove()
  assert.deepEqual(trackDevices(p, 1), [])
  assert.deepEqual(s.score(1).notes, [])
  addDevice(p, 1, 'px')
  assert.deepEqual(s.score(1).notes.map(h => h.note), [64])
})

test('a song counts each written note once, with a phrase beside a roll and without what a track listens to', t => {
  const { p, docs, s } = chainDesk(t)
  const count = () => docs.describe().hits.slice(0, 2)
  s.setStep(2, 1, { note: 36, velocity: 90 })
  s.setRouting(1, { feed: { source: 2, stage: 'channel' } })
  assert.deepEqual(count(), [0, 1])
  addDevice(p, 1, 'px')
  assert.deepEqual(count(), [0, 1], 'with an empty PX')
  on(p, 1, 'px').remove()
  assert.deepEqual(count(), [0, 1], 'without it')
  // One drawn note, and Millrace beside it.
  s.setRouting(1, {})
  s.setNotes(1, { length: 16, notes: [strike(0)] })
  addDevice(p, 1, 'generator:millrace')
  const played = s.score(1).notes.length
  assert.ok(played > 1)
  assert.deepEqual(count(), [played, 1])
  on(p, 1, 'generator:millrace').setBypassed(true)
  assert.deepEqual(count(), [1, 1])
})

test('a one-bar 6/8 song keeps its last bar and PX automation through recovery and Undo', t => {
  const { s, docs } = chainDesk(t)
  s.clock(120, 12)
  for (const n of [1, 2]) {
    s.setStep(n, 1, { note: 60, velocity: 90 })
    s.setStep(n, 2, { note: 67, velocity: 90, bar: 16, shift: 15 })
  }
  // A track with an explicit source order must count the same as a plain PX.
  s.setGenerator(1, { active: null, patches: {}, stages: [{ id: 'px', after: 0 }] })
  const pattern = s.pattern(1)
  pattern.on = true
  pattern.lanes[0].values[23] = 7
  s.setPattern(1, pattern)
  s.setNotes(3, { length: 192, notes: [strike(0), strike(191)] })
  const old = docs.save()
  assert.equal(JSON.parse(old).bars, undefined)
  assert.equal(JSON.parse(old).beatUnit, undefined)
  s.clock(120, 12, 8)
  s.setBars(1)
  const short = docs.save()
  assert.deepEqual(docs.inspect(short).hits.slice(0, 3), [1, 1, 1])
  const history = songHistory(t, docs)
  s.setBars(16)
  history.look()
  assert.deepEqual(s.score(1).notes.map(h => h.note), [...Array(16).fill(60), 67])
  assert.deepEqual(docs.describe().hits.slice(0, 3), [2, 2, 2])
  assert.ok(history.undo())
  assert.equal(docs.save(), short)
  assert.ok(history.redo())
  assert.deepEqual(docs.inspect(docs.save()).hits.slice(0, 3), [2, 2, 2])

  const recovered = desk(t).docs
  const copy = recovered.project.sequence
  recovered.recover(short, old)
  assert.equal(recovered.save(), short)
  assert.deepEqual(copy.signature, { beats: 6, unit: 8 })
  assert.equal(copy.bars, 1)
  assert.equal(copy.pattern(1).lanes[0].values[23], 7)
  assert.deepEqual(copy.written(3).notes.map(h => h.at), [0, 191])
  recovered.revert()
  assert.equal(recovered.save(), old)
  assert.deepEqual(copy.signature, { beats: 3, unit: 4 })
  assert.equal(copy.bars, 16)
})

test('ordered PX lands on the bar at 122 BPM after bypass and restore', t => {
  const { p, s, toggle } = chainDesk(t)
  s.clock(122, 16)
  s.setStep(1, 1, { note: 60, velocity: 90, gate: 70 })
  s.setStep(2, 1, { note: 60, velocity: 90, gate: 70, bar: 4 })
  addDevice(p, 1, 'chain:tidegate')
  addDevice(p, 1, 'chain:timing')
  const events = () => s.messages().map(({ seconds, bytes }) => [seconds, bytes])
  const before = events()
  assert.ok(before.length)
  toggle('px')
  assert.deepEqual(events(), before)
})

test('ordered drop keeps devices and edits made after the drag started', t => {
  const { p } = chainDesk(t)
  notes(p.sequence, 1)
  addDevice(p, 1, 'chain:pitch')
  const px = on(p, 1, 'px')
  addDevice(p, 1, 'generator:millrace')
  on(p, 1, 'generator:millrace').setBypassed(true)
  px.moveTo(1)
  assert.deepEqual(keys(p, 1), ['chain:pitch', 'px', 'generator:millrace'])
  assert.ok(on(p, 1, 'generator:millrace').bypassed)
  px.remove()
  assert.throws(() => px.moveTo(0), RangeError)
})

test('ordered source keeps both listeners and applies the track rack once', t => {
  const { p, s, toggle } = chainDesk(t)
  addDevice(p, 1, 'generator:millrace')
  s.setLayers(1, [2])
  s.setRouting(3, { feed: { source: 1, stage: 'post' } })
  const line = n => s.score(n).notes.map(({ at, note, length }) => [at, note, length])
  const original = line(1)
  assert.equal(original.length, 24)
  toggle('generator:millrace')
  assert.equal(s.written(1).notes.length, 24)
  for (const n of [1, 2, 3]) assert.deepEqual(line(n), original)
  s.setEffects(1, { gateScale: 50 })
  for (const n of [1, 2, 3]) assert.ok(Math.abs(line(n)[0][2] - original[0][2] / 2) < 1e-8)
  s.setEffects(1, { lowNote: 90 })
  for (const n of [1, 2, 3]) assert.deepEqual(line(n), original.filter(([, note]) => note >= 90))
})

test('ordered Jungle Gym plays its entire phrase over a one-bar take', t => {
  const { p, s } = chainDesk(t)
  s.setNotes(1, { length: 16, notes: [] })
  addDevice(p, 1, 'generator:junglegym')
  assert.equal(s.bars, 4)
  assert.ok(s.score(1).notes.some(hit => hit.at >= 48))
  on(p, 1, 'generator:junglegym').setBypassed(true)
  assert.equal(s.bars, 1)
})

test('ordered step follower on a bus still processes a soloed sender', t => {
  const { p, s } = chainDesk(t)
  s.setRouting(1, { to: 2 })
  s.setNotes(1, { length: 16, notes: [strike(0), strike(2)] })
  addDevice(p, 2, 'generator:spinrack')
  const pitches = () => s.score(2).notes.map(h => h.note)
  assert.deepEqual(pitches(), [36, 48])
  s.setChannel(1, { solo: true })
  assert.deepEqual(pitches(), [36, 48])
})

test('ordered rotor counts only attacks in the selected bar', t => {
  const { p, s } = chainDesk(t)
  s.setNotes(1, { length: 32, notes: [strike(15, 2), strike(18)] })
  addDevice(p, 1, 'generator:spinrack')
  const pitches = () => s.score(1).notes.map(h => h.note)
  assert.deepEqual(pitches(), [36, 36])
  s.loopBars(2, 2)
  assert.deepEqual(pitches(), [36])
})

test('ordered rotor preserves the full gate until downstream Length finishes', t => {
  const { p, s } = chainDesk(t)
  s.setNotes(1, { length: 32, notes: [strike(15, 4)] })
  addDevice(p, 1, 'generator:spinrack')
  addDevice(p, 1, 'chain:length')
  on(p, 1, 'chain:length').settings.write({ gateScale: 50 })
  assert.equal(s.score(1).notes[0].length, 2)
  s.loopBars(0, 2)
  assert.equal(s.score(1).notes[0].length, 1)
})

test('ordered recall Undo on one generator keeps another page on the same lane', t => {
  const { p, s, docs } = chainDesk(t)
  addDevice(p, 1, 'generator:roadbook')
  addDevice(p, 1, 'generator:onedrop')
  const set = (id, edit) => {
    const state = s.generator(1)
    Object.assign(state.patches[id], edit)
    s.setGenerator(1, state)
  }
  set('roadbook', { auto: 1, armed: 1 })
  const history = songHistory(t, docs)
  const page = () => s.generator(1).patches.roadbook.pass
  const start = page()
  set('onedrop', { cue: 2, armed: 8, boundary: 16 })
  history.look()
  s.advanceGenerators(2, true)
  const played = page()
  assert.equal(played, start + 1)
  assert.ok(history.undo())
  assert.equal(page(), played)
  assert.equal(s.generator(1).patches.onedrop.cue, 0)
  assert.ok(history.redo())
  assert.equal(page(), played)
})

test('ordered PX still reaches the channel input tap when restored', t => {
  const { s, toggle } = chainDesk(t)
  s.setStep(1, 1, { note: 49, velocity: 90 })
  s.setRouting(2, { feed: { source: 1, stage: 'channel-pre' } })
  toggle('px')
  assert.deepEqual(s.score(2).notes.map(h => h.note), [49])
})

test('ordered sources reject a sparse list before touching the song', t => {
  const { s, docs } = chainDesk(t)
  const file = docs.save()
  const stages = new Array(2)
  stages[1] = { id: 'px', after: 0 }
  assert.throws(() => s.setGenerator(1, { active: null, patches: {}, stages }), TypeError)
  assert.equal(docs.save(), file)
  docs.load(file)
})

test('ordered roll enters where PX was moved, including after save and reload', t => {
  const { p, s, docs } = chainDesk(t)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  addDevice(p, 1, 'chain:range')
  s.editChain(1, { set: { lowNote: 70 } })
  on(p, 1, 'px').moveTo(1)
  const heard = () => s.score(1).notes.map(h => h.note)
  assert.deepEqual(heard(), [60])
  s.setNotes(1, s.written(1))
  assert.deepEqual(heard(), [60])
  docs.load(docs.save())
  assert.deepEqual(heard(), [60])
  s.setRouting(1, { ...s.routing(1), feed: { source: 2, stage: 'post' } })
  assert.deepEqual(heard(), [60])
  on(p, 1, 'px').moveTo(0)
  assert.deepEqual(heard(), [])
})

test('ordered roll edits the strikes going into a follower', t => {
  const { p, s } = chainDesk(t)
  for (const i of [1, 2, 3]) s.setStep(1, i, { note: 36, velocity: 90 })
  addDevice(p, 1, 'generator:spinrack')
  const heard = () => s.score(1).notes.map(h => h.note)
  assert.deepEqual(heard(), [36, 48, 36])
  assert.deepEqual(s.written(1).notes.map(h => h.note), [36, 36, 36])
  s.setNotes(1, s.written(1))
  assert.deepEqual(heard(), [36, 48, 36])
})

test('ordered implicit part stays captured when bypass makes it movable', t => {
  const { p, s, docs, toggle } = chainDesk(t)
  addDevice(p, 1, 'generator:millrace')
  const heard = () => s.score(1).notes.map(h => h.note)
  const original = heard()
  assert.equal(original.length, 24)
  s.setNotes(1, s.written(1))
  toggle('generator:millrace')
  assert.deepEqual(heard(), original)
  docs.load(docs.save())
  assert.deepEqual(heard(), original)
  s.setNotes(1, undefined)
  assert.deepEqual(heard(), original)
})

test('ordered gate handling leaves the original implicit PX follower unchanged', t => {
  const { p, s } = chainDesk(t)
  s.setStep(1, 16, { note: 36, velocity: 90, bar: 2, gate: 100, time: 4 })
  addDevice(p, 2, 'generator:spinrack')
  const ready = s.generator(2).patches.spinrack
  s.setGenerator(1, { active: 'spinrack', patches: { spinrack: { ...ready, stepSource: 1 } } })
  addDevice(p, 1, 'chain:length')
  s.editChain(1, { set: { gateScale: 50 } })
  s.loopBars(0, 2)
  assert.deepEqual(s.score(1).notes.map(h => [h.at, h.length]), [[15, 0.5]])
})

test('ordered layers and taps filter input before the rotor on every destination', t => {
  const { p, s } = chainDesk(t)
  for (const step of [1, 2]) s.setStep(1, step, { note: 36, velocity: 90 })
  addDevice(p, 1, 'generator:spinrack')
  s.setLayers(1, [2])
  s.setRouting(3, { feed: { source: 1, stage: 'post' } })
  s.setEffects(1, { highNote: 40 })
  for (const n of [1, 2, 3]) assert.deepEqual(s.score(n).notes.map(h => h.note), [36, 48])
  assert.deepEqual(s.tap(1, 'post').map(h => h.note), [36, 48])
})

test('ordered timing includes attacks pulled in from the next bar on every destination', t => {
  const { p, s, toggle } = chainDesk(t)
  addDevice(p, 1, 'generator:millrace')
  toggle('generator:millrace')
  s.setLayers(1, [2])
  s.setNotes(2, { length: 32, notes: [] })
  s.setEffects(1, { offsetMs: -100 })
  const first = n => s.score(n).notes.filter(h => h.at < 16).map(h => [h.note, h.at])
  const full = first(1)
  assert.equal(full.length, 27)
  s.loopBars(0, 2)
  for (const n of [1, 2]) assert.deepEqual(first(n), full)
})

test('ordered lanes keep a second pattern upstream of the follower through bypass', t => {
  const { p, s } = chainDesk(t)
  for (const step of [1, 2]) s.setStep(2, step, { note: 36, velocity: 90 })
  s.setTrack(2, { channel: 1 })
  addDevice(p, 1, 'generator:spinrack')
  const heard = () => s.score(1).notes.map(h => h.note)
  assert.deepEqual(heard(), [36, 48])
  const other = () => trackDevices(p, 1).find(d => d.uid === '1:px@2')
  other().setBypassed(true)
  assert.deepEqual(heard(), [])
  other().setBypassed(false)
  assert.deepEqual(heard(), [36, 48])
})

test('ordered rotor keeps pressure, key-up velocity and expressive curves', t => {
  const { p, s } = chainDesk(t)
  const curves = { bend: [0, 1, 0] }
  s.setNotes(1, { length: 16, notes: [{ ...strike(0), pressure: 74, releaseVelocity: 100, curves }] })
  addDevice(p, 1, 'generator:spinrack')
  const [out] = s.score(1).notes
  assert.equal(out.pressure, 74)
  assert.equal(out.releaseVelocity, 100)
  assert.deepEqual(out.curves, curves)
})

test('ordered follower divides the line once while another device turns its pages', t => {
  const { p, s } = chainDesk(t)
  s.setStep(1, 1, { note: 36, velocity: 90 })
  addDevice(p, 1, 'generator:roadbook')
  const state = s.generator(1)
  state.patches.roadbook.auto = 1
  s.setGenerator(1, state)
  addDevice(p, 1, 'generator:spinrack')
  s.turnAhead(128)
  s.loopBars(0, 128)
  const count = t.mock.method(generators.spinrack, 'generate')
  assert.ok(s.score(1).notes.length)
  assert.equal(s.bars, 64)
  assert.equal(count.mock.callCount(), 64)
})

test('ordered roll keeps monitored input ahead of a moved PX while editing', t => {
  const { p, s, docs } = chainDesk(t)
  s.setStep(2, 1, { note: 60, velocity: 91 })
  s.setRouting(1, { feed: { source: 2, stage: 'post' } })
  addDevice(p, 1, 'px')
  addDevice(p, 1, 'chain:pitch')
  s.editChain(1, { set: { semitones: 7 } })
  on(p, 1, 'px').moveTo(1)
  s.setLite(1, { input: 'Transpose' })
  s.setStep(1, 1, { velocity: 100 })
  addDevice(p, 1, 'generator:millrace')
  const heard = () => s.score(1).notes.map(h => [h.note, h.velocity])
  const before = heard()
  assert.deepEqual(before[0], [67, 91])
  s.setNotes(1, s.written(1))
  assert.deepEqual(heard(), before)
  docs.load(docs.save())
  assert.deepEqual(heard(), before)
})

test('ordered roll never retriggers Stairwell at a shared Fourfalls boundary', t => {
  const { p, s } = chainDesk(t)
  addDevice(p, 1, 'generator:fourfalls')
  addDevice(p, 1, 'chain:stairwell')
  const heard = () => s.score(1).notes.map(h => [h.note, h.velocity])
  const before = heard()
  assert.ok(before.length)
  s.setNotes(1, s.written(1))
  assert.deepEqual(heard(), before)
})

test('ordered roll edits the input of a legacy Spin Rack only once', t => {
  const { p, s, toggle } = chainDesk(t)
  addDevice(p, 1, 'generator:spinrack')
  for (const step of [1, 2, 3]) s.setStep(1, step, { note: 36, velocity: 90 })
  const state = s.generator(1)
  state.patches.spinrack.stepSource = 1
  s.setGenerator(1, state)
  assert.deepEqual(s.written(1).notes.map(h => h.note), [36, 36, 36])
  s.setNotes(1, s.written(1))
  const heard = () => s.score(1).notes.map(h => h.note)
  assert.deepEqual(heard(), [36, 48, 36])
  toggle('generator:spinrack')
  assert.deepEqual(heard(), [36, 48, 36])
})

test('ordered empty Note Water Motel keeps its pulse through power and respects an empty take', t => {
  const { p, s, docs, toggle } = chainDesk(t)
  addDevice(p, 1, 'generator:notemotel')
  const state = s.generator(1)
  state.patches.notemotel.stepSource = 1
  s.setGenerator(1, state)
  const heard = () => s.score(1).notes.map(h => h.note)
  const before = heard()
  assert.ok(before.length)
  const count = docs.describe().hits[0]
  assert.ok(count > 0)
  toggle('generator:notemotel')
  assert.equal(docs.describe().hits[0], count)
  assert.deepEqual(heard(), before)
  s.setNotes(1, s.written(1))
  assert.deepEqual(heard(), before)
  s.setNotes(1, { length: 16, notes: [] })
  assert.deepEqual(heard(), [])
})

test('ordered offsets discard a rounded zero-length strike before Length', t => {
  const { p, s, docs } = chainDesk(t)
  for (const key of ['generator:rill', 'generator:acidrain', 'chain:length']) addDevice(p, 1, key)
  s.setEffects(1, { offsetMs: 50 })
  const events = () => s.messages().map(({ seconds, bytes }) => [seconds, bytes])
  const before = events()
  assert.ok(before.length)
  docs.load(docs.save())
  assert.deepEqual(events(), before)
})

test('ordered roll keeps Millrace on the far side of Range and of a follower', t => {
  for (const follower of [false, true]) {
    const { p, s } = chainDesk(t)
    s.setStep(1, 1, { note: follower ? 36 : 72, velocity: 90 })
    if (follower) addDevice(p, 1, 'generator:acidrain')
    addDevice(p, 1, 'generator:millrace')
    if (follower) addDevice(p, 1, 'generator:spinrack')
    else {
      addDevice(p, 1, 'chain:range')
      s.editChain(1, { set: { lowNote: 70 } })
      on(p, 1, 'chain:range').moveTo(1)
    }
    const heard = () => s.score(1).notes.map(h => h.note)
    const before = heard()
    assert.equal(before.length, 25)
    s.setNotes(1, s.written(1))
    assert.deepEqual(heard(), before)
  }
})

test('ordered Note Water Motel still follows PX when a roll is added after it', t => {
  const { p, s, docs, toggle } = chainDesk(t)
  addDevice(p, 1, 'generator:notemotel')
  const state = s.generator(1)
  state.patches.notemotel.stepSource = 1
  s.setGenerator(1, state)
  for (const step of [1, 2]) s.setStep(1, step, { note: 36, velocity: 90 })
  const heard = () => s.score(1).notes.map(h => h.note)
  assert.deepEqual(heard(), [36, 43])
  assert.deepEqual(s.written(1).notes.map(h => h.note), [36, 36])
  addDevice(p, 1, 'roll')
  const history = songHistory(t, docs)
  const before = docs.save()
  assert.deepEqual(s.written(1).notes, [])
  s.setNotes(1, { length: 16, notes: [strike(5)] })
  assert.deepEqual(heard(), [36, 43, 36])
  const captured = docs.save()
  assert.ok(history.undo())
  assert.equal(docs.save(), before)
  assert.ok(history.redo())
  assert.equal(docs.save(), captured)
  docs.load(captured)
  assert.equal(docs.save(), captured)
  toggle('generator:notemotel')
  docs.load(docs.save())
  assert.deepEqual(heard(), [36, 43, 36])
})

test('ordered shared strip inserts a legacy generator in the same place through power', t => {
  const { p, s, toggle } = chainDesk(t)
  s.setStep(1, 1, { note: 36, velocity: 90 })
  addDevice(p, 1, 'generator:acidrain')
  addDevice(p, 2, 'generator:millrace')
  s.setTrack(2, { channel: 1 })
  const heard = () => s.score(1).notes.map(h => [h.at, h.note, h.velocity])
  assert.deepEqual(s.noteOrder(1), ['@1:px', '@1:acidrain', '@2:millrace'])
  const before = heard()
  assert.equal(before.length, 25)
  toggle('generator:millrace')
  assert.deepEqual(heard(), before)
})

test('ordered chord members stay in order on a parallel send and a selected bar at 122 BPM', t => {
  const { p, s } = chainDesk(t)
  s.clock(122, 16)
  s.setNotes(1, { length: 64, notes: [strike(48, 2)] })
  addDevice(p, 1, 'generator:ricochet')
  addDevice(p, 1, 'generator:notemotel')
  s.setLayers(1, [2])
  const pitches = (n, from = 0) => s.score(n).notes.filter(h => h.at >= from - 1e-9).map(h => h.note)
  const last = pitches(1, 48)
  assert.deepEqual(last.slice(0, 2), [36, 70])
  assert.deepEqual(pitches(2, 48), last)
  s.loopBars(720 / 122, 240 / 122)
  assert.deepEqual(pitches(1), last)
  assert.deepEqual(pitches(2), last)
})

test('ordered song summary counts each source on the strip it feeds exactly once', t => {
  const { p, s, docs, toggle } = chainDesk(t)
  addDevice(p, 1, 'generator:millrace')
  toggle('generator:millrace')
  s.setTrack(1, { channel: 2 })
  assert.deepEqual(docs.inspect(docs.save()).hits.slice(0, 2), [0, 24])
  s.setStep(2, 1, { note: 60, velocity: 90 })
  assert.deepEqual(docs.inspect(docs.save()).hits.slice(0, 2), [0, 25])
})

test('ordered first roll edit leaves a generator behind Range audible', t => {
  const { p, s, docs } = chainDesk(t)
  addDevice(p, 1, 'chain:range')
  s.editChain(1, { set: { lowNote: 100 } })
  addDevice(p, 1, 'generator:millrace')
  const heard = () => s.score(1).notes.map(h => [h.note, h.velocity])
  const before = heard()
  assert.equal(before.length, 24)
  s.setNotes(1, s.written(1))
  assert.deepEqual(heard(), before)
  assert.equal(s.score(1, 'range').notes.length, 0)
  docs.load(docs.save())
  assert.deepEqual(heard(), before)
  on(p, 1, 'generator:millrace').moveTo(0)
  assert.equal(heard().length, 0)
  on(p, 1, 'generator:millrace').moveTo(1)
  assert.deepEqual(heard(), before)
})

test('ordered Track keys preview includes the key held into a selected bar', t => {
  const { p, s } = chainDesk(t)
  s.setNotes(1, { length: 32, notes: [strike(15, 2)] })
  addDevice(p, 1, 'generator:acidrain')
  s.loopBars(2, 2)
  const [preview] = s.generatorRoute(1, { active: 'acidrain', patches: s.generator(1).patches })
  assert.deepEqual(preview.input.map(h => [h.note, h.at]), [[36, -1]])
})

test('ordered roll preserves each source on the right side of a processor', t => {
  const { p, s, docs } = chainDesk(t)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  addDevice(p, 1, 'chain:pitch')
  s.editChain(1, { set: { semitones: 7 } })
  addDevice(p, 1, 'generator:oxbow')
  s.setLayers(1, [2])
  const heard = n => s.score(n).notes.map(h => [h.at, h.note, h.velocity])
  const whole = () => [heard(1), heard(2)]
  const before = whole()
  assert.ok(before[0].length > 1)
  const history = songHistory(t, docs)
  const roll = s.written(1)
  assert.ok(roll.notes.some(h => h.source === 'oxbow'))
  s.setNotes(1, roll)
  assert.deepEqual(whole(), before)
  assert.ok(history.undo())
  assert.deepEqual(whole(), before)
  assert.ok(history.redo())
  assert.deepEqual(whole(), before)
  const saved = docs.save()
  docs.load(saved)
  assert.deepEqual(whole(), before)
  s.setNotes(1, { length: roll.length, notes: roll.notes.map(h => h.source ? h : { ...h, note: 61 }) })
  assert.ok(heard(1).some(([, note]) => note === 68))
  assert.equal(heard(1).filter((hit, i) => hit[1] !== before[0][i][1]).length, 1)
  on(p, 1, 'generator:oxbow').remove()
  assert.ok(s.written(1).notes.every(hit => !hit.source))
  docs.load(docs.save())
})

test('ordered roll keeps independent strikes downstream of a step follower', t => {
  const { p, s } = chainDesk(t)
  for (const step of [1, 2, 3]) s.setStep(1, step, { note: 36, velocity: 90 })
  addDevice(p, 1, 'generator:spinrack')
  addDevice(p, 1, 'generator:millrace')
  const heard = () => s.score(1).notes.map(h => [Number(h.at.toFixed(6)), h.note, h.velocity])
  const before = heard()
  s.setNotes(1, s.written(1))
  assert.deepEqual(heard(), before)
  s.setRouting(1, { ...s.routing(1), feed: { source: 2, stage: 'post' } })
  assert.deepEqual(heard(), before)
})

test('ordered roll rejects forged source labels before installing a take', t => {
  const { p, s, docs } = chainDesk(t)
  addDevice(p, 1, 'generator:millrace')
  const file = docs.save()
  assert.throws(() => s.setNotes(1, { length: 16, notes: [{ ...strike(0), source: 'other' }] }), TypeError)
  assert.equal(docs.save(), file)
})

test('ordered source handles follow the strip that processes the monitored input', t => {
  const { p, s } = chainDesk(t)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  addDevice(p, 1, 'generator:oxbow')
  s.setTrack(1, { channel: 2 })
  assert.ok(on(p, 2, 'generator:oxbow'))
  s.setRouting(1, { feed: { source: 3, stage: 'channel', onStrip: true } })
  assert.equal(s.sourceOn(1), 1)
  assert.ok(on(p, 1, 'generator:oxbow'))
  assert.equal(on(p, 2, 'generator:oxbow'), undefined)
})

test('an invalid source order cannot overwrite a playing song', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  const before = docs.save()
  const px = { id: 'px', after: 0 }
  for (const stages of [[px, px], [{id: 'unknown', after: 0}], [{...px, after: -1}], [{...px, layer: 5}]]) {
    assert.throws(() => project.sequence.setGenerator(n, { active: null, patches: {}, stages }), TypeError)
    assert.equal(docs.save(), before)
  }
})

test('phrase devices can keep incoming notes, and their layer switch follows the song', t => {
  for (const id of ['orbitloom', 'orbitrain', 'millwheel', 'pillarchord']) {
    const { project, docs } = desk(t)
    const n = project.addMidiTrack()
    const s = project.sequence
    s.setStep(n, 1, { note: 99, velocity: 87 })
    addDevice(project, n, 'chain:' + id)
    const phrase = s.score(n).notes.length
    const input = s.score(n, id).notes.length
    assert.equal(input, s.bars)
    assert.ok(phrase, id)
    s.editChain(n, { layer: id, on: true })
    assert.equal(s.score(n).notes.length, phrase + input)
    const song = docs.save()
    docs.load(song)
    assert.equal(s.score(n).notes.length, phrase + input)
    assert.ok(s.score(n).notes.some(hit => hit.note === 99 && hit.velocity === 87))
    on(project, n, 'chain:' + id).remove()
    assert.equal(s.chain(n).layered, undefined)
    assert.equal(s.score(n).notes.length, 1)
  }
})

test('a chain lists the order the signal takes, and a move never changes the sound by itself', t => {
  const { project } = desk(t)
  const { sequence } = project
  const n = project.addMidiTrack()
  notes(sequence, n)
  // Added in an order that the signal does not take.
  for (const id of ['spectraveil', 'pitch', 'amp', 'pulseforge', 'timing', 'cabinet', 'length'])
    sequence.editChain(n, { add: id })
  addDevice(project, n, 'wf33')
  addDevice(project, n, 'constellation:cascade8')
  addDevice(project, n, 'studio:bells')
  addDevice(project, n, 'constellation:tinharp')
  const order = [
    'px',
    'chain:pitch', // Notes first, whatever stands before them.
    'chain:spectraveil',
    'wf33', // Joins the chain before its first effect.
    'chain:amp',
    'chain:pulseforge', // Makes notes and sound, so later note tools stay behind it.
    'chain:timing',
    'chain:length',
    'chain:cabinet',
    'constellation:tinharp', // Past the effects of the chain.
    'studio:bells',
    'constellation:cascade8', // Watches the notes, adds no sound.
  ]
  assert.deepEqual(keys(project, n), order)
  const movable = trackDevices(project, n).filter(d => d.index !== undefined)
  assert.deepEqual(movable.map(d => d.index), [0, 1, 2, 3, 4, 5, 6, 7])

  // Writing the shown order into the song changes no note.
  const played = JSON.stringify(sequence.messages())
  sequence.setChain(n, { ...sequence.chain(n), order: movable.slice(1).map(d => d.entry.key.slice(6)) })
  assert.equal(JSON.stringify(sequence.messages()), played)
  assert.deepEqual(keys(project, n), order)

  const amp = on(project, n, 'chain:amp')
  const pitch = on(project, n, 'chain:pitch')
  assert.equal(pitch.canMoveTo(2), false, 'Behind an instrument is the same place')
  assert.equal(amp.canMoveTo(7), true)
  assert.equal(amp.canMoveTo(amp.index), false)
  amp.moveTo(7)
  assert.equal(keys(project, n).at(-4), 'chain:amp')
  assert.ok(keys(project, n).indexOf('wf33') > keys(project, n).indexOf('chain:spectraveil'))
})

test('every device that fits a track goes there, is heard, comes off without a trace and comes back', t => {
  const fits = catalog().filter(row => row.key !== 'px')
  assert.deepEqual(fits.map(row => row.key).sort(), expectedDeviceKeys().filter(key => key !== 'px').sort())
  for (const { key, kind, scope } of fits) {
    const { project, docs } = desk(t)
    const n = project.addMidiTrack()
    const other = project.addMidiTrack()
    const uid = addDevice(project, n, key)
    const device = trackDevices(project, n).find(d => d.uid === uid)
    const effect = key.startsWith('strip:') || (key.startsWith('constellation:') && kind === 'effect')
    // A circuit goes into EQ+, so that is the device on the strip.
    assert.equal(device?.entry.key, effect ? key.split(':', 2).join(':') : key)
    if (kind === 'effect' || key.startsWith('chain:')) {
      const copy = addDevice(project, n, key)
      assert.notEqual(copy, uid)
      trackDevices(project, n).find(d => d.uid === copy).remove()
    } else assert.throws(() => addDevice(project, n, key), /already on this/, key)
    assert.equal(project.audioTo(n) !== 'off', kind === 'instrument' || effect, key)
    if (kind === 'instrument') {
      assert.ok(project.tracks.audio.includes(project.audioTo(n)), key)
      assert.ok(project.audioInputs().get(project.audioTo(n))?.length, key + ' feeds its strip')
    }
    const audio = project.tracks.audio
    const before = docs.save()
    const undo = undoOf(t, docs, () => device.remove())
    assert.ok(!trackDevices(project, n).some(d => d.uid === uid), key)
    assert.deepEqual(project.tracks.audio, audio, key + ' leaves the audio track')
    assert.equal(project.audioInputs().size, 0, key + ' leaves no route')
    if (effect && scope === 'song') assert.equal(project.constellation[key.split(':')[1]], undefined)
    undo()
    assert.equal(docs.save(), before, key)
    if (scope === 'song') {
      addDevice(project, other, key)
      assert.ok(!keys(project, n).includes(key), key + ' moves')
      assert.ok(keys(project, other).includes(key), key)
      if (kind === 'instrument') assert.notEqual(project.audioTo(other), 'off', key)
    }
    project.removeMidiTrack(n)
    assert.deepEqual(trackDevices(project, n), [], key + ' leaves with its track')
  }
})

test('an instrument gets the strip with its own number, or a new one when that is in use', t => {
  const { project } = desk(t)
  const [one, two, three] = [project.addMidiTrack(), project.addMidiTrack(), project.addMidiTrack()]
  const id = n => mixerBuses[n - 1].id
  const mix = () => Object.entries(project.settings).filter(([key]) => key.startsWith('audioMix'))
  const before = mix()
  addDevice(project, two, 'chain:spectraveil')
  assert.equal(project.audioTo(two), id(2))
  project.routeAudio(two, id(1))
  addDevice(project, one, 'chain:glassfin')
  assert.equal(project.audioTo(one), id(3), 'Audio 01 already plays track 2')
  addDevice(project, three, 'chain:abyssal')
  assert.equal(project.audioTo(three), id(4))
  assert.deepEqual(mix(), before, 'The mix stays as it was')
  // Somebody's own choice stays, and so does a strip that an instrument left.
  project.routeAudio(two, id(9))
  on(project, two, 'chain:spectraveil').remove()
  addDevice(project, two, 'wf33')
  assert.equal(project.audioTo(two), id(9))
  addDevice(project, project.addMidiTrack(), 'chain:pitch')
  assert.equal(project.audioTo(4), 'off', 'Adding a MIDI tool must not claim track 3’s strip')
})

test('a Studio sound arrives at a level you can hear and never changes one that is set', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  const level = () => project.settings.audioBells
  assert.equal(level(), 0)
  addDevice(project, n, 'studio:bells')
  assert.ok(level() >= 10 && level() <= 80, 'Level ' + level())
  project.tune({ audioBells: 7 })
  on(project, n, 'studio:bells').remove()
  addDevice(project, n, 'studio:bells')
  assert.equal(level(), 7)
  for (const id of studio) if (id !== 'bells') addDevice(project, n, 'studio:' + id)
  for (const { id, sources } of mixerBuses)
    assert.ok(sources.some(key => project.settings[key] > 0), id)
})

test('WF-33 keeps its sound when it moves', t => {
  const { project } = desk(t)
  const [one, two] = [project.addMidiTrack(), project.addMidiTrack()]
  project.tune({ audioWf33Sound: 2 })
  addDevice(project, one, 'wf33')
  assert.equal(project.settings.audioWf33Sound, 2)
  on(project, one, 'wf33').settings.write({ audioWf33Sound: 3 })
  addDevice(project, two, 'wf33')
  assert.equal(project.settings.audioWf33Sound, 3)
})

test('a bypassed instrument is still an instrument on its track', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  for (const key of ['chain:spectraveil', 'constellation:tinharp']) {
    addDevice(project, n, key)
    on(project, n, key).setBypassed(true)
    assert.equal(on(project, n, key).bypassed, true)
    assert.equal(on(project, n, key).entry.kind, 'instrument')
  }
  assert.equal(project.audioInputs().size, 0, 'Neither one sounds')
  for (const key of ['wf33', 'studio:choir']) {
    addDevice(project, n, key)
    assert.equal(on(project, n, key).canBypass, false)
    assert.throws(() => on(project, n, key).setBypassed(true), /no bypass/)
    on(project, n, key).setBypassed(false)
  }
  // Reusing the number never restores deleted devices.
  project.removeMidiTrack(n)
  assert.equal(project.addMidiTrack(), n)
  assert.deepEqual(keys(project, n), [])
})

test('every device with numbers takes its factory programs and reads them back', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  const clocks = ['tempo', 'audioTempo', 'audioSwing', 'audioRoot', 'noteSource', 'manual']
  const check = ({ key }, settings) => {
    const { factory } = settings
    assert.ok(factory.length, key)
    const names = factory.map(p => p.name)
    assert.equal(new Set(names.map(name => name.toLowerCase())).size, names.length, key)
    assert.equal(names.filter(name => name.toLowerCase() === 'default').length, 1, key)
    const known = Object.keys(settings.read())
    assert.ok(known.length && !clocks.some(clock => known.includes(clock)), key)
    for (const { name, patch } of factory) {
      settings.write(patch)
      const now = settings.read()
      assert.deepEqual({ ...now, ...patch }, now, key + ' · ' + name)
      // Each circuit of EQ+ has knobs of its own.
      if (key !== 'strip:EQ+') assert.deepEqual(Object.keys(now), known, key)
    }
  }
  const { tempo } = project.sequence
  let programs = 0
  for (const row of catalog()) {
    const uid = addDevice(project, n, row.key)
    const device = trackDevices(project, n).find(d => d.uid === uid)
    if (row.key === 'roll') {
      assert.equal(device.settings, undefined, 'Notes belong to the song')
      device.remove()
      continue
    }
    check(device.entry, device.settings)
    programs += device.settings.factory.length
    device.remove()
  }
  assert.ok(programs > 1200, programs + ' programs')
  assert.equal(project.sequence.tempo, tempo)
})

test('a PX preset is the whole pattern that plays', t => {
  const { project } = desk(t)
  const { sequence } = project
  const n = project.addMidiTrack()
  notes(sequence, n)
  sequence.setStep(n, 4, { velocity: 100, bar: 2, delayMs: 12 })
  const { settings } = on(project, n, 'px')
  const saved = settings.read()
  const pattern = sequence.notePattern(n)
  settings.write(settings.factory[0].patch)
  assert.ok(!sequence.occupied(n, sequence.playingSlot(n)))
  settings.write(saved)
  assert.deepEqual(sequence.notePattern(n), pattern, 'Neutral cells stay as short as they were')
  settings.write({ velocity1: 5 })
  assert.equal(sequence.steps(n)[0].velocity, 5)
  assert.throws(() => settings.write({ note1: 200 }), RangeError)
})

test('steps that play on another channel are shown where they are heard', t => {
  const { project } = desk(t)
  const { sequence } = project
  const [one, two] = [project.addMidiTrack(), project.addMidiTrack()]
  addDevice(project, one, 'px')
  notes(sequence, two)
  sequence.setTrack(two, { channel: one })
  assert.deepEqual(trackDevices(project, one).map(d => d.uid), ['1:px', '1:px@2'])
  assert.deepEqual(keys(project, two), [])
  assert.throws(() => addDevice(project, two, 'generator:rill'), /play on CH 01/)
  addDevice(project, two, 'chain:pitch')
})

/** One song with every device of every bank in it. */
function everything(project) {
  const { sequence } = project
  const chain = ['pitch', 'range', 'velocity', 'length', 'timing', ...deviceBank.keys()]
  const makers = Object.keys(generators)
  for (let n = 1; n <= 16; n++) {
    assert.equal(project.addMidiTrack(), n)
    notes(sequence, n)
    notes(sequence, n, 3)
    for (const id of chain.filter((_, i) => i % 16 === n - 1)) sequence.editChain(n, { add: id })
    const [first, second] = [makers[n - 1], makers[n + 15]]
    const patch = id => {
      const { dials, presets } = generators[id]
      return { ...Object.fromEntries(dials.map(d => [d.key, d.value])), ...presets.at(-1).patch }
    }
    if (n % 4)
      sequence.setGenerator(n, {
        active: n % 2 ? first : second,
        patches: { [first]: patch(first), [second]: patch(second) },
        ...(n % 3 ? {} : { layer: true }),
      })
    project.routeAudio(n, mixerBuses[n % 5].id)
  }
  addDevice(project, 1, 'roll')
  sequence.editChain(1, { bypass: 'pitch', off: true })
  sequence.setTrack(16, { channel: 9 })
  project.receive('Wf33', 2)
  mixerBuses.forEach(({ id, sources }, i) => {
    if (id === 'Wf33') return
    project.receive(id, (i % 16) + 1)
    project.tune({ [sources[0]]: 20 + i })
  })
  const rack = {}
  Object.entries(constellation).forEach(([id, { midi, kind }], i) => {
    if (kind === 'effect') return
    const slot = fresh(id)
    const watching = midi && kind === 'modulator'
    rack[id] = {
      ...slot,
      on: i % 3 !== 0,
      level: i,
      ...(midi ? { channel: (i % 16) + 1 } : {}),
      patch: { ...slot.patch, ...(watching ? { noteSource: 1 } : {}) },
    }
  })
  project.setConstellation(rack)
  Object.entries(constellation).forEach(([id, { midi }], i) => {
    if (!midi) addDevice(project, (i % 16) + 1, 'constellation:' + id)
  })
  mixerBuses.slice(0, 5).forEach(({ id }, i) => {
    for (const [at, effect] of effects.entries()) if (at % 5 === i) addStripDevice(project, id, 'strip:' + effect)
  })
  addStripDevice(project, 'Master', 'strip:EQ+:tilt')
  addStripDevice(project, 'TapeA', 'strip:Drive')
}

test('a song that uses every bank opens and saves byte for byte, whatever reads it', t => {
  const { project, docs } = desk(t)
  everything(project)
  const file = docs.save()
  const played = JSON.stringify(project.sequence.messages())
  const read = target => {
    catalog()
    return target.tracks.midi.map(n => trackDevices(target, n).map(d => (d.settings?.read(), d.uid)))
  }
  const listed = read(project)
  assert.equal(docs.save(), file, 'Looking at a song never writes to it')

  const { project: opened, docs: copy } = desk(t)
  copy.load(file)
  assert.equal(copy.save(), file)
  assert.deepEqual(read(opened), listed)
  assert.equal(JSON.stringify(opened.sequence.messages()), played)
  assert.equal(copy.save(), file)
  const shown = new Set(listed.flat().map(uid => uid.replace(/^\d+:|@\d+$/g, '').replace(/^strip:[^:]+/, 'strip')))
  for (const row of catalog())
    if (!/^generator:|^strip:EQ\+:/.test(row.key)) assert.ok(shown.has(row.key), row.key)
})

test('History restores every device of every track', t => {
  const { project, docs } = desk(t)
  everything(project)
  project.sequence.setTrack(16, { channel: 16 })
  const history = songHistory(t, docs)
  for (const n of project.tracks.midi.slice()) {
    project.sequence.selectChannel(n)
    const before = docs.save()
    const listed = trackDevices(project, n).map(d => [d.uid, d.bypassed])
    project.removeMidiTrack(n)
    assert.deepEqual(trackDevices(project, n), [])
    assert.ok(!Object.values(project.constellation).some(slot => slot.channel === n), 'Nothing waits for the number')
    history.undo()
    assert.deepEqual(trackDevices(project, n).map(d => [d.uid, d.bypassed]), listed)
    assert.deepEqual(JSON.parse(docs.save()), JSON.parse(before))
  }
})

test('effects have one plain folder per type', () => {
  const folders = [...new Set(catalog().filter(e => e.kind === 'effect').map(e => e.folder))]
  assert.deepEqual(folders.sort(), [
    'Delay', 'Distortion', 'Dynamics', 'EQ', 'Filter', 'Grains and slices', 'Modulation', 'Reverb',
  ])
  const find = word => addableDevices('strip').filter(({ tags, words = [] }) => [...tags, ...words].includes(word))
  for (const word of ['chorus', 'flanger', 'modulation']) assert.ok(find(word).length, word)
  assert.equal(find('vintage').filter(e => e.folder === 'EQ').length, 16, 'EQ+ and its 15 circuits')
  // Every other word for a type leads somewhere in the picker.
  const [strip, track] = ['strip', 'track'].map(place => indexDevices(addableDevices(place)))
  for (const query of [...Object.keys(synonyms), 'modulation', 'RE-201', '1176']) {
    const devices = query in synonyms ? track : strip
    const look = { query, tags: new Set(), place: 'all' }
    const { rows, near } = findDevices(devices, look, { favorites: new Set() })
    assert.ok(rows.length && !near, query)
  }
})

test('a picker is offered exactly what a track or a strip takes', t => {
  const { project } = desk(t)
  const offered = addableDevices('track')
  assert.deepEqual(offered, catalog())
  const effects = addableDevices('strip')
  assert.ok(effects.every(e => e.kind === 'effect' && offered.includes(e)))
  for (const entry of catalog()) {
    if (effects.includes(entry)) for (const d of stripDevices(project, 'Master')) d.remove()
    const add = () => addStripDevice(project, 'Master', entry.key)
    if (effects.includes(entry)) add()
    else assert.throws(add, RangeError, entry.key)
  }
})

test('every effect of a WaterfallSim strip is here under the name from its menu', () => {
  assert.equal(effects.length, 24)
  // A keyboard alias may differ from the label printed in the menu.
  const menu = readFileSync('src/ui/rack-add.ts', 'utf8').match(/^export const effectNames\b[\s\S]*?^}/m)[0]
  for (const id of effects) {
    const { kind, title, scope, tags } = entry('strip:' + id)
    assert.deepEqual([kind, scope], ['effect', 'track'], id)
    const written = menu.match(new RegExp("^  '?" + id.replace('+', '\\+') + "'?: '([^']+)',$", 'm'))
    if (written) assert.equal(title, written[1])
    assert.ok(tags.length, id)
  }
  // What people know the circuits by finds the effect that holds them.
  const holds = (id, ...tags) => {
    const { tags: mine, words } = entry('strip:' + id)
    for (const tag of tags) assert.ok([...mine, ...words].includes(tag), tag)
  }
  holds('Glue', 'opto', 'fet', 'vari-mu', '1176')
  holds('SPACEDUB', 're-201', 'dimension-d', 'ce-2')
  holds('Reverb', 'reverb', 'steel-plate', 'three-springs')
  holds('Converter', 'sp-1200')
  assert.equal(entry('strip:EQ+:classicEx').title, 'EQ+ · Albion EX')
})

test('effects from the mixer sit on the strip the track plays into, in the order of the rack', t => {
  const { project, docs } = desk(t)
  const [one, two] = [project.addMidiTrack(), project.addMidiTrack()]
  addDevice(project, one, 'studio:bells')
  addDevice(project, one, 'constellation:cascade8')
  const bus = project.audioTo(one)
  const uid = addDevice(project, one, 'strip:Reverb')
  addDevice(project, one, 'strip:Gate')
  addDevice(project, one, 'strip:EQ')
  assert.deepEqual(project.settings.effectChains[bus], ['Reverb', 'Gate', 'EQ'], 'It is the rack of the Mixer')
  const strip = ['strip:Reverb', 'strip:Gate', 'strip:EQ']
  assert.deepEqual(keys(project, one), ['studio:bells', ...strip, 'constellation:cascade8'])
  assert.deepEqual(stripDevices(project, bus).map(d => [d.uid, d.channel, d.bus]), [
    ['strip:' + bus + ':Reverb', 0, bus], ['strip:' + bus + ':Gate', 0, bus], ['strip:' + bus + ':EQ', 0, bus],
  ])
  assert.equal(uid, 'strip:' + bus + ':Reverb')
  assert.deepEqual(keys(project, two), [])

  const reverb = () => on(project, one, 'strip:Reverb')
  assert.equal(reverb().index, 0)
  assert.equal(reverb().shared, undefined)
  assert.equal(reverb().canMoveTo(0), false)
  assert.equal(reverb().canMoveTo(3), false)
  assert.throws(() => reverb().moveTo(3), RangeError)
  reverb().moveTo(2)
  assert.deepEqual(project.settings.effectChains[bus], ['Gate', 'EQ', 'Reverb'])
  reverb().setBypassed(true)
  assert.equal(reverb().bypassed, true)
  assert.equal(project.settings['audioFx' + bus + 'ReverbBypass'], 1)
  reverb().settings.write({ audioRoom: 9, audioReverbMix: 41, audioReverbBypass: 0, audioTempo: 90 })
  assert.equal(project.settings['audioFx' + bus + 'Room'], 9)
  assert.equal(reverb().bypassed, true, 'A preset leaves the switch alone')
  assert.notEqual(project.sequence.tempo, 90)

  const before = docs.save()
  const undo = undoOf(t, docs, () => reverb().remove())
  assert.ok(!keys(project, one).includes('strip:Reverb'))
  undo()
  assert.equal(docs.save(), before)
  assert.equal(reverb().bypassed, true)
  assert.equal(reverb().settings.read().audioRoom, 9)
})

test('an effect gives a silent track a strip, and a refused one leaves no route', t => {
  const { project } = desk(t)
  const [one, two] = [project.addMidiTrack(), project.addMidiTrack()]
  addDevice(project, one, 'strip:BLKH0LE')
  assert.equal(project.audioTo(one), mixerBuses[0].id)
  assert.notEqual(addDevice(project, one, 'strip:BLKH0LE'), on(project, one, 'strip:BLKH0LE').uid)
  assert.throws(() => addDevice(project, two, 'strip:Nothing'), /Unknown device/)
  assert.throws(() => addStripDevice(project, 'Choir', 'strip:EQ'), /No such audio strip/)
  assert.throws(() => addStripDevice(project, 'Master', 'chain:amp'), /goes on a MIDI track/)
  assert.equal(project.audioTo(two), 'off')
  assert.deepEqual(stripDevices(project, 'Choir'), [])
})

test('tracks that share a strip share its effects, and each one says so', t => {
  const { project } = desk(t)
  const [one, two, three] = [project.addMidiTrack(), project.addMidiTrack(), project.addMidiTrack()]
  const [a, b] = [project.addAudioTrack(), project.addAudioTrack()]
  project.routeAudio(one, a)
  project.routeAudio(two, a)
  project.routeAudio(three, b)
  addDevice(project, one, 'strip:MISTBANK')
  const [first, second] = [one, two].map(n => on(project, n, 'strip:MISTBANK'))
  assert.equal(first.uid, second.uid)
  assert.deepEqual([first.channel, first.shared], [one, [two]])
  assert.deepEqual([second.channel, second.shared], [two, [one]])
  assert.equal(on(project, three, 'strip:MISTBANK'), undefined)
  second.settings.write({ audioMistPre: 87 })
  assert.equal(first.settings.read().audioMistPre, 87)
  // Audio 02 now runs through Audio 01, so its track is changed as well.
  project.routeStrip(b, a)
  assert.deepEqual(on(project, one, 'strip:MISTBANK').shared, [two, three])
  project.routeAudio(two, 'off')
  assert.equal(on(project, two, 'strip:MISTBANK'), undefined)
})

test('returns and the Master have the same effects', t => {
  const { project } = desk(t)
  addDevice(project, project.addMidiTrack(), 'studio:bells')
  for (const bus of ['TapeA', 'TapeB', 'Master', project.tracks.audio[0]]) {
    // Return A starts with its tape running.
    const installed = stripDevices(project, bus).map(d => d.entry.key)
    assert.deepEqual(installed, bus === 'TapeA' ? ['strip:Tape'] : [])
    stripDevices(project, bus)[0]?.remove()
    for (const id of effects) {
      const uid = addStripDevice(project, bus, 'strip:' + id)
      const device = stripDevices(project, bus).at(-1)
      assert.deepEqual([device.uid, device.entry.key, device.bypassed], [uid, 'strip:' + id, false])
      const second = addStripDevice(project, bus, 'strip:' + id)
      assert.notEqual(second, uid)
      const copy = stripDevices(project, bus).find(d => d.uid === second)
      copy.setBypassed(true)
      copy.settings.write(copy.settings.factory.at(-1).patch)
      assert.equal(stripDevices(project, bus).find(d => d.uid === second).bypassed, true)
      assert.equal(stripDevices(project, bus).find(d => d.uid === uid).bypassed, false)
      copy.remove()
      device.setBypassed(true)
      assert.equal(stripDevices(project, bus).at(-1).bypassed, true, bus + ' ' + id)
      device.setBypassed(false)
      const { settings } = device
      const now = settings.read()
      const { name, patch } = settings.factory.at(-1)
      settings.write(patch)
      assert.deepEqual({ ...settings.read(), ...patch }, settings.read(), bus + ' ' + id + ' ' + name)
      if (id !== 'EQ+') assert.deepEqual(Object.keys(settings.read()), Object.keys(now))
      assert.equal(stripDevices(project, bus).at(-1).bypassed, false, 'A program leaves the switch alone')
    }
    assert.deepEqual(stripDevices(project, bus).map(d => d.entry.key.slice(6)), effects)
  }
  for (const device of stripDevices(project, 'Master')) device.remove()
  assert.deepEqual(stripDevices(project, 'Master'), [])
})

test('each vintage circuit goes into EQ+ and keeps its own knobs', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  addDevice(project, n, 'strip:EQ+:classic')
  const eq = () => on(project, n, 'strip:EQ+')
  const bus = project.audioTo(n)
  assert.equal(eq().settings.read().model, 'classic')
  assert.equal(eq().bypassed, false)
  const id = addDevice(project, n, 'strip:EQ+:bells')
  const bells = () => trackDevices(project, n).find(d => d.uid === id)
  assert.equal(bells().settings.read().model, 'bells')
  assert.equal(eq().settings.read().model, 'classic')
  eq().settings.write({ a: 4, lift: 9 })
  assert.equal(project.settings.vintageFX[bus]['EQ+'].values.a, 4)
  assert.ok(!('lift' in eq().settings.read()), 'That knob belongs to another circuit')
  eq().setBypassed(true)
  eq().settings.write({ model: 'program', lift: 9 })
  assert.deepEqual([eq().settings.read().model, eq().settings.read().lift, eq().bypassed], ['program', 9, true])
  assert.throws(() => eq().settings.write({ model: 'nothing' }), RangeError)
  undoOf(t, project, () => eq().remove())()
  assert.deepEqual([eq().settings.read().lift, eq().bypassed], [9, true])
})

test('a rack that nobody has arranged stays as it is until somebody edits it', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  const bus = project.addAudioTrack()
  project.routeAudio(n, bus)
  // No saved rack, but a filter that is up.
  project.tune({ ['audioMix' + bus + 'Bass']: 4 })
  assert.equal(project.settings.effectChains[bus], undefined)
  const before = docs.save()
  assert.deepEqual(keys(project, n), ['strip:EQ'])
  assert.equal(docs.save(), before)
  const undo = undoOf(t, docs, () => on(project, n, 'strip:EQ').remove())
  assert.deepEqual(keys(project, n), [])
  undo()
  assert.equal(docs.save(), before)
  // A flat EQ would drop out of an unsaved rack.
  const eq = on(project, n, 'strip:EQ')
  eq.settings.write(eq.settings.factory.find(p => p.name === 'Default').patch)
  assert.deepEqual(keys(project, n), ['strip:EQ'])
})

test('LFO Studio, Octopus, TEKHER and SCRIPTURE keep their shapes, lists and words', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  const song = id => studioApp(project, id).settings
  const lfo = song('lfo').read()
  assert.equal(typeof lfo.shapeA, 'string')
  assert.equal(typeof lfo.loopA, 'boolean')
  song('lfo').write({ loopA: !lfo.loopA })
  assert.equal(song('lfo').read().loopA, !lfo.loopA)
  assert.throws(() => song('lfo').write({ shapeA: 'Nothing' }))
  const octopus = song('octopus').read()
  assert.equal(typeof octopus.octopus, 'object')
  song('octopus').write(octopus)
  assert.deepEqual(song('octopus').read(), octopus)
  for (const [id, key] of [['tekher', 'audioTekherLoop'], ['scripture', 'scriptureWords']]) {
    addDevice(project, n, 'studio:' + id)
    assert.equal(typeof on(project, n, 'studio:' + id).settings.read()[key], 'string')
  }
  // The programs of the sensor shape how it follows the sound as well.
  assert.ok(song('sensor').factory.some(({ patch }) => patch.chainAttack !== undefined))
})

test('every WaterfallSim app that makes, shapes or moves sound is a device, or is left out on purpose', () => {
  const apps = Object.entries(appDirectory).filter(([, { group }]) => ['Sound', 'Modulation'].includes(group))
  const missing = apps.map(([id]) => id).filter(id => !entry('studio:' + id) && id !== 'wf33')
  assert.deepEqual(missing.sort(), [
    'avenue', // A fixed insert on the audio strip.
    'beatdevil',
    'puremoods',
    'lfo', 'octopus', 'sensor', // Song-wide apps.
    'input', // Belongs to WaterfallSim. Here the sidechain is the mix.
    'mixer', // Its strips are the audio tracks, its effects are in the catalog.
    'px24', // PX19Lite is its larger version.
    'scrubz', // Belongs to WaterfallSim.
    'spectra', // Only looks at the sound.
  ].sort())
})

// Audio 01 to 16, and one of the strips that match no MIDI channel.
const blank = new MusicProject()
const slots = Array.from({ length: 16 }, (_, i) => blank.audioTo(i + 1))
const spare = Object.keys(blank.settings).map(key => /^audioMix(\w+)Mute$/.exec(key)?.[1])
  .find(id => id && !slots.includes(id))
blank.close()
/** A project with new MIDI channels and no audio channel. */
function empty(t, channels = 1) {
  const project = new MusicProject()
  t.after(() => project.close())
  for (let i = 0; i < channels; i++) project.addMidiTrack()
  return project
}
const outputs = (p, n = 1) => [p.audioTo(n), [...p.tracks.audio]]

test('the first instrument on a new channel connects it to its own audio channel, in one undo step', t => {
  const p = empty(t, 2)
  // MIDI tools, pattern makers and effects make no sound of their own.
  for (const key of ['chain:pitch', 'chain:orbitloom', 'chain:cabinet']) addDevice(p, 2, key)
  assert.deepEqual(outputs(p, 2), ['off', []])
  let events = 0
  p.addEventListener('tracks', () => events++)
  const history = songHistory(t, p)
  addDevice(p, 2, 'chain:glassfin')
  assert.deepEqual(outputs(p, 2), [slots[1], [slots[1]]], 'MIDI 02 belongs to Audio 02')
  assert.equal(events, 1)
  assert.equal(p.destination(2, 'Synth'), slots[1])
  history.undo()
  assert.deepEqual(outputs(p, 2), ['off', []])
  assert.ok(!p.sequence.chain(2).order.includes('glassfin'))
  addDevice(p, 2, 'chain:driftbank')
  assert.deepEqual(outputs(p, 2), [slots[1], [slots[1]]])
})

test('every kind of instrument connects a new channel, from every menu', t => {
  for (const [name, attach] of Object.entries({
    picker: p => addDevice(p, 1, 'chain:glassfin'),
    'strip menu': p => p.sequence.editChain(1, { add: 'glassfin' }),
    'WF-33': p => p.receive('Wf33', 1),
    Constellation: p => p.receiveConstellation('tinharp', 1),
    Studio: p => p.receive('Bells', 1),
  })) {
    const p = empty(t)
    p.sequence.setStep(1, 1, { note: 60, velocity: 90 })
    assert.deepEqual(outputs(p), ['off', []], name + ': notes alone need no output')
    const history = songHistory(t, p)
    attach(p)
    assert.deepEqual(outputs(p), [slots[0], [slots[0]]], name)
    history.undo()
    assert.deepEqual(outputs(p), ['off', []], name)
    // Later edits leave the refusal alone.
    p.sequence.setStep(1, 2, { note: 60, velocity: 90 })
    p.addAudioTrack()
    assert.equal(p.audioTo(1), 'off', name)
  }
})

test('an audio channel that is already there is used, and undo keeps it', t => {
  const p = empty(t, 2)
  p.addAudioTrack()
  p.addAudioTrack()
  assert.equal(p.audioTo(2), 'off')
  const history = songHistory(t, p)
  addDevice(p, 2, 'chain:glassfin')
  assert.deepEqual(outputs(p, 2), [slots[1], slots.slice(0, 2)])
  history.undo()
  assert.deepEqual(outputs(p, 2), ['off', slots.slice(0, 2)])
})

test('a new channel gets an audio channel of its own when another one plays into the matching one', t => {
  const p = empty(t, 2)
  p.routeAudio(2, slots[0])
  const history = songHistory(t, p)
  p.sequence.editChain(1, { add: 'glassfin' })
  assert.deepEqual(outputs(p), [slots[1], slots.slice(0, 2)])
  assert.equal(p.audioTo(2), slots[0])
  history.undo()
  assert.deepEqual(outputs(p), ['off', slots.slice(0, 1)])
})

test('undo steps back through later uses of a new audio channel before removing it', t => {
  for (const use of [
    p => p.tune({ ['audioMix' + slots[0] + 'Dry']: -6 }),
    p => p.renameAudio(1, 'Bells'),
    p => p.routeStrip(p.addAudioTrack(), slots[0]),
    p => addDevice(p, 1, 'strip:Reverb'),
    p => p.setSend(slots[0], 'A', -6),
    p => p.setSend(slots[0], p.addReturn(), -6),
    p => p.routeReturn('A', slots[0]),
  ]) {
    const p = empty(t)
    const history = songHistory(t, p)
    addDevice(p, 1, 'chain:glassfin')
    history.look()
    use(p)
    history.undo()
    assert.deepEqual(outputs(p), [slots[0], [slots[0]]], String(use))
    history.undo()
    assert.deepEqual(outputs(p), ['off', []])
  }
})

test('an output that somebody chose or turned off stays as it is', t => {
  const add = p => { addDevice(p, 1, 'chain:glassfin'); return outputs(p) }
  const off = empty(t)
  // It was off already, but now somebody has said so.
  off.routeAudio(1, 'off')
  assert.deepEqual(add(off), ['off', []])
  const chosen = empty(t)
  chosen.routeAudio(1, slots[4])
  assert.deepEqual(add(chosen), [slots[4], [slots[4]]])
  const closed = empty(t)
  addDevice(closed, 1, 'chain:driftbank')
  closed.routeAudio(1, 'off')
  assert.deepEqual(add(closed), ['off', [slots[0]]])
  const removed = empty(t)
  addDevice(removed, 1, 'chain:driftbank')
  removed.removeAudioTrack(slots[0])
  assert.deepEqual(add(removed), ['off', []])
  // A removed channel comes back as it was, new or decided.
  const refused = empty(t)
  refused.routeAudio(1, 'off')
  const chosenOff = songHistory(t, refused)
  refused.removeMidiTrack(1)
  chosenOff.undo()
  assert.deepEqual(add(refused), ['off', []])
  const back = empty(t)
  const automatic = songHistory(t, back)
  back.removeMidiTrack(1)
  automatic.undo()
  assert.deepEqual(add(back), [slots[0], [slots[0]]])
})

test('an opened song connects only what never had an instrument', t => {
  const p = empty(t, 2)
  addDevice(p, 2, 'chain:driftbank')
  p.routeAudio(2, 'off')
  const transport = new MusicTransport(p)
  t.after(() => transport.close())
  const docs = new MusicDocuments(p, transport)
  const saved = docs.save()
  p.sequence.setStep(1, 1, { note: 60, velocity: 90 })
  docs.load(saved)
  assert.equal(docs.save(), saved)
  // Channel 2 has an instrument, so somebody turned its output off.
  addDevice(p, 2, 'chain:glassfin')
  assert.equal(p.audioTo(2), 'off')
  // Channel 1 is as new as before it was saved.
  addDevice(p, 1, 'chain:glassfin')
  assert.equal(p.audioTo(1), slots[0])
  const n = p.addMidiTrack()
  addDevice(p, n, 'chain:glassfin')
  assert.equal(p.audioTo(n), slots[n - 1])
})

test('a saved song keeps No Output, whatever became of the instrument it was chosen for', t => {
  // A chain instrument, a receiver of the rack, one of the rack that plays by itself, and a Studio sound.
  for (const key of ['chain:glassfin', 'constellation:tinharp', 'constellation:fogparlor', 'studio:choir', ''])
    for (const fate of key ? ['plays', 'off', 'gone'] : ['never there']) {
      const { project, docs } = desk(t)
      const n = project.addMidiTrack()
      const untouched = project.addMidiTrack()
      if (key) addDevice(project, n, key)
      project.routeAudio(n, 'off')
      const device = key && on(project, n, key)
      if (fate === 'off' && device.canBypass !== false) device.setBypassed(true)
      if (fate === 'gone') device.remove()
      const { project: opened, docs: other } = desk(t)
      const file = docs.save()
      other.load(file)
      assert.equal(other.save(), file)
      if (fate === 'off' && device.canBypass !== false) on(opened, n, key).setBypassed(false)
      // The next instrument meets the same choice as it does before saving.
      for (const p of [project, opened]) {
        addDevice(p, n, 'chain:driftbank')
        assert.equal(p.audioTo(n), 'off', key + ' ' + fate)
        addDevice(p, untouched, 'chain:driftbank')
        assert.notEqual(p.audioTo(untouched), 'off', key + ' ' + fate)
      }
    }
})

test('Swap back keeps No Output on a track that never had an instrument', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  project.routeAudio(n, 'off')
  docs.clear()
  docs.revert()
  addDevice(project, n, 'chain:driftbank')
  assert.equal(project.audioTo(n), 'off')
})

test('a song file cannot refuse an output to a track that has one', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  addDevice(project, n, 'chain:driftbank')
  const song = JSON.parse(docs.save())
  for (const noOutput of [[n], [], [n + 1], {}])
    assert.throws(() => docs.load(JSON.stringify({ ...song, noOutput })), /without an output/)
})

test('no song grows past 16 audio channels by itself', t => {
  const p = empty(t)
  // Another strip holds the place of the matching one.
  for (const id of [...slots.slice(1), spare]) p.routeStrip(id, 'sends')
  assert.equal(p.tracks.audio.length, 16)
  p.sequence.editChain(1, { add: 'glassfin' })
  assert.equal(p.audioTo(1), 'off')
  assert.equal(p.tracks.audio.length, 16)
  // Making room is no reason to connect something later.
  p.removeAudioTrack(spare)
  assert.equal(p.audioTo(1), 'off')
  assert.equal(p.tracks.audio.length, 15)
})

test('a refused seventeenth strip leaves the first instrument free to connect', t => {
  const p = empty(t)
  for (const id of slots) assert.equal(p.addAudioTrack(), id)
  assert.throws(() => p.routeAudio(1, spare), /16\/16 audio tracks are in use/)
  addDevice(p, 1, 'chain:glassfin')
  assert.equal(p.audioTo(1), slots[0])
  assert.equal(p.tracks.audio.length, 16)
})

test('at 16 audio channels both direct edits and the picker prefer a free strip to sharing', t => {
  for (const attach of [
    p => p.sequence.editChain(1, { add: 'glassfin' }),
    p => addDevice(p, 1, 'chain:glassfin'),
  ]) {
    const p = empty(t, 2)
    for (const id of slots) assert.equal(p.addAudioTrack(), id)
    p.routeAudio(2, slots[0])
    const history = songHistory(t, p)
    attach(p)
    assert.equal(p.audioTo(1), slots[1])
    assert.equal(p.tracks.audio.length, 16)
    history.undo()
    assert.equal(p.audioTo(1), 'off')
    assert.equal(p.audioTo(2), slots[0])
    assert.equal(p.tracks.audio.length, 16, 'Undo leaves the shared audio channel')
  }
})

test('a new Piano Roll starts empty and adds only its own notes alongside the live pattern', t => {
  const { project, docs } = desk(t)
  const { sequence: s } = project
  const n = project.addMidiTrack()
  s.setStep(n, 1, { note: 60, velocity: 95, bar: 2 })
  const initial = s.messages()
  const before = docs.save()
  assert.equal(addDevice(project, n, 'roll'), '1:roll')
  assert.deepEqual(keys(project, n), ['px', 'roll'])
  assert.deepEqual(s.written(n), { length: 16, notes: [] })
  assert.deepEqual(s.messages(), initial)
  assert.throws(() => s.installRoll(n))
  docs.load(docs.save())
  assert.deepEqual(s.written(n).notes, [])
  const heard = () => s.score(n).notes.map(h => h.note)
  s.setNotes(n, { length: 16, notes: [strike(1)] })
  assert.deepEqual(heard(), [60, 36, 36])
  s.setStep(n, 1, { note: 64 })
  assert.deepEqual(heard(), [64, 36, 36])
  assert.deepEqual(s.written(n).notes, [strike(1)])
  s.setStep(n, 1, { note: 60 })
  const edited = docs.save()
  const restore = undoOf(t, docs, () => on(project, n, 'roll').remove())
  assert.deepEqual(s.messages(), initial)
  assert.equal(docs.save(), before)
  restore()
  assert.equal(docs.save(), edited)
  s.setNotes(n, { length: 16, notes: [] })
  assert.deepEqual(s.messages(), initial)
})

test('a private Piano Roll enters only at its own processor position, including on a shared send', t => {
  const { p, s, docs } = chainDesk(t)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  s.setRouting(1, { to: 2 })
  s.setRouting(2, { feed: { source: 1, stage: 'channel', onStrip: true } })
  addDevice(p, 2, 'chain:pitch')
  on(p, 2, 'chain:pitch').settings.write({ semitones: 7 })
  const pitches = before => s.score(2, before).notes.map(hit => hit.note)
  const device = () => on(p, 2, 'roll')
  const sent = () => s.messages().filter(e => e.bytes[0] === 145)
  const original = sent()
  addDevice(p, 2, 'roll')
  assert.deepEqual(s.written(2).notes, [])
  assert.deepEqual(sent(), original)
  s.setNotes(2, { length: 16, notes: [strike(2)] })
  assert.deepEqual(pitches('pitch'), [60])
  assert.deepEqual(pitches('@2:roll'), [67])
  assert.deepEqual(pitches(), [67, 36])
  assert.equal(sent()[0].voice, original[0].voice)
  assert.ok(s.hearsInput(2))
  for (const stage of ['pre', 'post', 'channel-pre'])
    assert.deepEqual(s.tap(2, stage).map(h => h.note), [60, 36])
  s.setChannel(1, { solo: true })
  assert.deepEqual(pitches(), [67])
  assert.deepEqual(s.tap(2, 'channel-pre').map(h => h.note), [60])
  s.setChannel(1, { solo: false })
  device().moveTo(0)
  assert.deepEqual(pitches('pitch'), [60, 36])
  assert.deepEqual(pitches(), [67, 43])
  device().setBypassed(true)
  assert.deepEqual(sent(), original)
  assert.deepEqual(s.written(2).notes, [strike(2)])
  device().setBypassed(false)
  device().moveTo(1)
  on(p, 2, 'chain:pitch').remove()
  addDevice(p, 2, 'chain:pitch')
  on(p, 2, 'chain:pitch').settings.write({ semitones: -5 })
  docs.load(docs.save())
  assert.deepEqual(pitches(), [55, 31])
  s.setRouting(2, { take: s.routing(2).take })
  assert.deepEqual(pitches(), [55, 31], 'the remaining send still plays once')
  s.setRouting(1, {})
  assert.deepEqual(pitches(), [31])
})

test('a Piano Roll can start a chain and drive a follower, or add notes after it', t => {
  const { p, s, docs } = chainDesk(t)
  addDevice(p, 1, 'roll')
  addDevice(p, 1, 'generator:acidrain')
  const input = () => s.score(1, '@1:acidrain').notes.map(h => h.note)
  assert.deepEqual(s.noteOrder(1), ['@1:roll', '@1:acidrain'])
  assert.deepEqual(input(), [])
  s.setNotes(1, { length: 16, notes: [strike(1, 6)] })
  assert.deepEqual(input(), [36])
  assert.ok(s.score(1).notes.length)
  on(p, 1, 'roll').moveTo(1)
  assert.deepEqual(input(), [])
  assert.deepEqual(s.score(1).notes.map(h => h.note), [36])
  docs.load(docs.save())
  assert.deepEqual(input(), [])
  on(p, 1, 'roll').moveTo(0)
  assert.deepEqual(input(), [36])
})

test('a private roll stays separate from other lanes, parallel taps and selected bars', t => {
  const { p, s } = chainDesk(t)
  s.clock(120, 16)
  for (const n of [1, 2]) {
    addDevice(p, n, 'roll')
    s.setNotes(n, { length: 32, notes: [{ ...strike(18), note: 50 + n }] })
  }
  s.setTrack(2, { channel: 1 })
  s.setLayers(1, [3])
  const pitches = n => s.score(n).notes.map(h => h.note).sort()
  assert.deepEqual(pitches(1), [51, 52])
  assert.deepEqual(pitches(3), [51])
  assert.deepEqual(s.tap(2, 'post').map(h => h.note), [52])
  s.setNotes(1, { length: 32, notes: [{ ...strike(18), note: 60 }] })
  assert.deepEqual(s.written(2).notes.map(h => h.note), [52])
  s.loopBars(2, 2)
  assert.deepEqual(pitches(1), [52, 60])
  assert.deepEqual(pitches(3), [60])
  assert.deepEqual(s.score(1).notes.map(h => h.at), [2, 2])
})

test('a Piano Roll appends after unranked generators on every lane of a shared strip', t => {
  const { p, s, docs } = chainDesk(t)
  s.setStep(2, 1, { note: 36, velocity: 90 })
  addDevice(p, 2, 'generator:spinrack')
  s.setTrack(2, { channel: 1 })
  const saved = docs.save()
  addDevice(p, 1, 'roll')
  assert.deepEqual(s.noteOrder(1), ['@2:px', '@2:spinrack', '@1:roll'])
  s.setNotes(1, { length: 16, notes: [{ ...strike(2), note: 77 }] })
  assert.deepEqual(s.score(1).notes.map(h => h.note), [36, 77])
  docs.load(docs.save())
  assert.deepEqual(s.noteOrder(1), ['@2:px', '@2:spinrack', '@1:roll'])
  on(p, 1, 'roll').remove()
  assert.equal(docs.save(), saved)
})

test('a rerouted Piano Roll stays before processors added on a shorter strip', t => {
  const { p, s } = chainDesk(t)
  addDevice(p, 1, 'chain:length')
  addDevice(p, 1, 'chain:range')
  addDevice(p, 1, 'roll')
  s.setNotes(1, { length: 16, notes: [strike(1)] })
  s.setTrack(1, { channel: 3 })
  addDevice(p, 3, 'chain:pitch')
  on(p, 3, 'chain:pitch').settings.write({ semitones: 12 })
  assert.deepEqual(s.noteOrder(3), ['@1:roll', 'pitch'])
  assert.deepEqual(s.score(3).notes.map(h => h.note), [48])
})

test('Note Water Motel pulses on an untouched roll and stays quiet on bypassed input', t => {
  const { p, s } = chainDesk(t)
  addDevice(p, 1, 'roll')
  addDevice(p, 1, 'generator:notemotel')
  assert.ok(s.score(1).notes.length)
  s.setNotes(1, { length: 16, notes: [strike(0)] })
  assert.ok(s.score(1).notes.length)
  on(p, 1, 'roll').setBypassed(true)
  assert.deepEqual(s.score(1).notes, [])
  on(p, 1, 'roll').setBypassed(false)
  s.setNotes(1, { length: 16, notes: [] })
  assert.deepEqual(s.score(1).notes, [], 'a deliberately silent input stays silent')
})

test('inserting a Piano Roll preserves simultaneous strike order across lanes and layers', t => {
  const { p, s } = chainDesk(t)
  s.setStep(1, 1, { note: 82, velocity: 92 })
  s.setStep(2, 1, { note: 77, velocity: 93 })
  s.setTrack(2, { channel: 1 })
  const both = s.messages()
  addDevice(p, 1, 'roll')
  assert.deepEqual(s.messages(), both)
  on(p, 1, 'roll').remove()
  s.setTrack(2, { channel: 2 })
  addDevice(p, 3, 'generator:millrace')
  s.setGenerator(1, { ...s.generator(3), layer: true })
  const layered = s.messages()
  addDevice(p, 1, 'roll')
  assert.deepEqual(s.messages(), layered)
})

test('a soloed shared send drives a follower without the receiving Piano Roll on pre-FX taps', t => {
  const { p, s } = chainDesk(t)
  s.setRouting(1, { to: 2 })
  s.setNotes(1, { length: 16, notes: [strike(0), strike(2)] })
  s.setRouting(2, { feed: { source: 1, stage: 'channel', onStrip: true } })
  addDevice(p, 2, 'roll')
  addDevice(p, 2, 'generator:spinrack')
  s.setNotes(2, { length: 16, notes: [strike(1)] })
  s.setChannel(1, { solo: true })
  assert.deepEqual(s.tap(2, 'channel-pre').map(h => h.note), [36, 48])
  assert.deepEqual(s.score(2).notes.map(h => h.note), [36, 48])
})

test('a soloed shared send keeps only the upstream roll when track timing moves both across a bar', t => {
  const { p, s } = chainDesk(t)
  s.clock(120, 16)
  s.setRouting(1, { to: 2 })
  s.setRouting(2, { feed: { source: 1, stage: 'channel', onStrip: true } })
  for (const n of [1, 2]) {
    addDevice(p, n, 'roll')
    s.setNotes(n, { length: 32, notes: [{ ...strike(16, 2), note: 60 + n }] })
  }
  s.setEffects(2, { offsetMs: -100 })
  assert.deepEqual(s.score(2).notes.map(h => h.note).sort(), [61, 62])
  s.setChannel(1, { solo: true })
  const first = () => s.score(2).notes.map(h => [h.note, h.at])
  const whole = first()
  assert.deepEqual(whole, [[61, 15.2]])
  s.loopBars(0, 2)
  assert.deepEqual(first(), whole)
  assert.deepEqual(s.tap(2, 'channel-pre').map(h => h.note), [61])
})

test('explicitly copying an SDK snapshot to a Piano Roll imports notes without generator ownership', t => {
  const { p, s } = chainDesk(t)
  addDevice(p, 1, 'chain:pitch')
  addDevice(p, 1, 'generator:millrace')
  const part = s.written(1)
  assert.ok(part.notes.some(h => h.source === 'millrace'))
  addDevice(p, 1, 'roll')
  assert.deepEqual(s.written(1).notes, [])
  s.setNotes(1, part)
  assert.deepEqual(s.written(1).notes, part.notes.map(({ source, ...hit }) => hit))
  on(p, 1, 'generator:millrace').remove()
  assert.equal(s.score(1).notes.length, part.notes.length)
})

test('same pitch and onset on PX and the Piano Roll have independent releases', t => {
  const { p, s } = chainDesk(t)
  s.setStep(1, 1, { note: 36, velocity: 100, gate: 100 })
  const events = () => s.messages().filter(e => e.bytes[0] === 144 || e.bytes[0] === 128)
  const px = events()
  addDevice(p, 1, 'roll')
  s.setNotes(1, { length: 16, notes: [strike(0, 4)] })
  const both = events()
  assert.equal(both.length, 4)
  assert.deepEqual(both.filter(h => h.voice === px[0].voice), px)
  const extra = both.filter(h => h.voice !== px[0].voice)
  assert.equal(extra[0].voice, extra[1].voice)
  assert.ok(extra[1].seconds > px[1].seconds)
})

test('an untouched roll follows meter changes and inserting it leaves a generator running', t => {
  const { p, s } = chainDesk(t)
  addDevice(p, 1, 'generator:millrace')
  const before = s.messages()
  addDevice(p, 1, 'roll')
  assert.deepEqual(s.messages(), before)
  assert.deepEqual(s.noteOrder(1), ['@1:millrace', '@1:roll'])
  assert.deepEqual(s.written(1).notes, [])
  s.clock(120, 12)
  assert.equal(s.written(1).length, 12)
  s.setNotes(1, { length: 12, notes: [strike(1)] })
  assert.equal(s.bars, 1)
  assert.ok(s.score(1).notes.length > 1)
  assert.deepEqual(s.written(1).notes, [strike(1)])
})

test('installing a roll preserves every source and its position in an ordered chain', t => {
  const { project: p, docs } = desk(t)
  const { sequence: s } = p
  const n = p.addMidiTrack()
  notes(s, n)
  addDevice(p, n, 'chain:pitch')
  on(p, n, 'chain:pitch').settings.write({ semitones: 7 })
  addDevice(p, n, 'generator:millrace')
  const before = docs.save()
  const score = s.score(n).notes
  const uid = addDevice(p, n, 'roll')
  assert.equal(uid, '1:roll')
  assert.ok(!addable(n, p).some(d => d.key === 'roll'))
  assert.ok(keys(p, n).includes('generator:millrace'))
  assert.deepEqual(s.score(n).notes, score)
  docs.load(docs.save())
  assert.deepEqual(s.score(n).notes, score)
  assert.deepEqual(s.written(n).notes, [])
  s.setNotes(n, { length: 16, notes: [strike(1)] })
  assert.equal(s.score(n).notes.length, score.length + 1)
  assert.deepEqual(s.written(n).notes, [strike(1)])
  on(p, n, 'roll').remove()
  assert.deepEqual(s.score(n).notes, score)
  assert.equal(docs.save(), before)
})

test('reopening a saved chain reserves its copy IDs on a new branch', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  addDevice(project, n, 'chain:pitch')
  const previous = addDevice(project, n, 'chain:pitch')
  const again = desk(t)
  again.docs.load(docs.save())
  trackDevices(again.project, n).find(d => d.uid === previous).remove()
  assert.notEqual(addDevice(again.project, n, 'chain:pitch'), previous)
})

test('an added instrument copy publishes only its final position ahead of effects', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  addDevice(project, n, 'chain:glassfin')
  addDevice(project, n, 'chain:amp')
  const orders = []
  project.addEventListener('change', () => orders.push(keys(project, n)))
  addDevice(project, n, 'chain:glassfin')
  assert.deepEqual(orders, [['chain:glassfin', 'chain:glassfin', 'chain:amp']])
})

test('two Transpose devices play at their own positions with independent bypass, undo and saved settings', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  addDevice(project, n, 'px')
  notes(project.sequence, n)
  const line = (p = project) => p.sequence.score(n).notes.map(hit => hit.note)
  const initial = line()
  assert.ok(initial.length)
  const low = addDevice(project, n, 'chain:pitch')
  const range = addDevice(project, n, 'chain:range')
  const high = addDevice(project, n, 'chain:pitch')
  const row = (id, p = project) => trackDevices(p, n).find(d => d.uid === id)
  row(low).settings.write({ semitones: -12 })
  row(high).settings.write({ semitones: 7 })
  row(range).settings.write({ highNote: 53 })
  assert.deepEqual(line(), initial.map(note => note - 5))
  row(high).setBypassed(true)
  assert.deepEqual(line(), initial.map(note => note - 12))
  row(high).setBypassed(false)
  row(high).moveTo(row(range).index)
  assert.deepEqual(line(), [])
  row(range).remove()
  const undo = undoOf(t, docs, () => row(low).remove())
  assert.deepEqual(line(), initial.map(note => note + 7))
  undo()
  const file = docs.save()
  const again = desk(t)
  again.docs.load(file)
  assert.deepEqual(line(again.project), initial.map(note => note - 5))
  assert.equal(row(high, again.project).settings.read().semitones, 7)
  const bad = JSON.parse(file)
  bad.chains[n - 1].patches[row(high).chainId].semitones = 99
  assert.throws(() => docs.load(JSON.stringify(bad)), /Pitch/)
  assert.equal(docs.save(), file)
})

test('an untouched legacy roll leaves ranked and unranked sources in their saved order', t => {
  const { p, s, docs } = chainDesk(t)
  s.setStep(1, 1, { note: 63, velocity: 80 })
  s.setGenerator(1, { active: null, patches: {}, stages: [
    { id: 'millrace', after: 0, rank: 0, layer: true },
    { id: 'px', after: 0, rank: 1 },
    { id: 'spinrack', after: 0 },
  ] })
  const initial = s.noteOrder(1)
  assert.deepEqual(initial, ['@1:millrace', '@1:px', '@1:spinrack'])
  s.setRouting(1, { take: { active: false, length: 16, notes: [] } })
  const saved = docs.save()
  docs.load(saved)
  assert.equal(docs.save(), saved)
  assert.deepEqual(s.noteOrder(1), [...initial, '@1:roll'])
  s.setNotes(1, { length: 16, notes: [strike(2)] })
  assert.deepEqual(s.noteOrder(1), [...initial, '@1:roll'])
  on(p, 1, 'roll').remove()
  assert.deepEqual(s.noteOrder(1), initial)
})

test('removing a roll leaves a later PX behind the other lane’s follower', t => {
  const { p, s, docs } = chainDesk(t)
  s.setStep(2, 1, { note: 36, velocity: 90 })
  addDevice(p, 2, 'generator:spinrack')
  s.setTrack(2, { channel: 1 })
  addDevice(p, 1, 'roll')
  addDevice(p, 1, 'px')
  s.setStep(1, 2, { note: 77, velocity: 80 })
  const before = heardOn(s, 1)
  assert.deepEqual(s.noteOrder(1), ['@2:px', '@2:spinrack', '@1:roll', '@1:px'])
  on(p, 1, 'roll').remove()
  docs.load(docs.save())
  assert.deepEqual(s.noteOrder(1), ['@2:px', '@2:spinrack', '@1:px'])
  assert.deepEqual(heardOn(s, 1), before)
})

test('parallel channels and MIDI taps preserve equal-time roll attacks in chain order', t => {
  const { p, s } = chainDesk(t)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  addDevice(p, 1, 'roll')
  s.setNotes(1, { length: 16, notes: [strike(0)] })
  s.setLayers(1, [2])
  const check = expected => {
    for (const stage of ['pre', 'post', 'channel-pre', 'channel'])
      assert.deepEqual(s.tap(1, stage).map(hit => hit.note), expected, stage)
    for (const n of [1, 2]) assert.deepEqual(s.score(n).notes.map(hit => hit.note), expected)
  }
  check([60, 36])
  on(p, 1, 'roll').moveTo(0)
  check([36, 60])
})

test('a new roll appends after a follower rerouted from a longer strip', t => {
  const { p, s } = chainDesk(t)
  addDevice(p, 2, 'chain:length')
  addDevice(p, 2, 'generator:spinrack')
  s.setTrack(2, { channel: 1 })
  addDevice(p, 1, 'roll')
  assert.deepEqual(s.noteOrder(1), ['@2:spinrack', '@1:roll'])
  addDevice(p, 1, 'px')
  assert.deepEqual(s.noteOrder(1), ['@2:spinrack', '@1:roll', '@1:px'])
})

test('an inactive SDK take with notes stays bypassed until explicitly powered on', t => {
  const { p, s, docs } = chainDesk(t)
  s.setStep(1, 1, { note: 60, velocity: 90 })
  s.setRouting(1, { take: { length: 16, notes: [strike(2)], active: false } })
  const saved = docs.save()
  docs.load(saved)
  const roll = () => on(p, 1, 'roll')
  const notes = () => s.score(1).notes.map(hit => hit.note)
  assert.equal(roll().bypassed, true)
  assert.deepEqual(notes(), [60])
  assert.equal(docs.save(), saved)
  roll().setBypassed(false)
  assert.deepEqual(notes(), [60, 36])
  roll().setBypassed(true)
  s.setNotes(1, { length: 16, notes: [strike(3)] })
  assert.deepEqual(notes(), [60])
  roll().setBypassed(false)
  assert.deepEqual(notes(), [60, 36])
})
