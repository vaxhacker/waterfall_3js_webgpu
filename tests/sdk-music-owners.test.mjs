import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicDocuments, MusicProject, MusicTransport, addDevice, addable, channelTitle, constellation,
  devicesOn, fresh, players, programSource, silence, songDevices, trackDevices,
} from './midi/workstation.mjs'
import { browserTest } from './midi/shared-process.mjs'

function desk(t) {
  const p = new MusicProject()
  const transport = new MusicTransport(p)
  t.after(() => { transport.close(); p.close() })
  p.addMidiTrack()
  p.addMidiTrack()
  const docs = new MusicDocuments(p, transport)
  const row = (key, n = 1) => devicesOn(p, n).find(d => d.entry.key === key)
  return { p, transport, docs, row, song: () => JSON.parse(docs.save()) }
}

const patterns = Object.keys(constellation).filter(id => !constellation[id].midi && constellation[id].kind === 'instrument')
const first = 'constellation:foreverfalls'
const second = 'constellation:glaciermill'

test('13 pattern instruments sit on a track without consuming its notes or changing its clock', t => {
  const { p, transport, row, docs, song } = desk(t)
  const { sequence: s } = p
  s.clock(139, 12)
  p.tune({ audioSwing: 21 })
  s.setRouting(1, { to: 2 })
  s.setStep(1, 1, { note: 72, velocity: 100 })
  const notes = s.messages()
  const available = addable(1)
  assert.equal(patterns.length, 13)
  for (const id of patterns) {
    const key = `constellation:${id}`
    const entry = available.find(d => d.key === key)
    assert.ok(entry?.tags.includes('generator') && entry.folder !== 'More', key)
    assert.equal(addDevice(p, 1, key), `1:${key}`)
    assert.ok(!songDevices(p).some(d => d.entry.key === key))
    assert.deepEqual(players(p, 1).at(-1), { title: entry.title, bypassed: false })
    assert.ok(!('owner' in p.constellation[id]) && !('channel' in p.constellation[id]))
    const source = programSource(row(key))
    source.load(source.list().at(-1).id)
    assert.deepEqual([s.tempo, p.settings.audioSwing, transport.playing, transport.position], [139, 21, false, 0])
    assert.deepEqual(s.messages(), notes)
  }
  assert.equal(channelTitle(p, 1), constellation.foreverfalls.title)
  assert.equal(p.audioInputSources().get(p.audioTo(1)).filter(src => src.channel === 1).length, 13)
  assert.equal(s.routing(1).to, 2)
  s.setStep(1, 1, { velocity: 0 })
  assert.equal(silence(p, 1), undefined)
  p.routeAudio(1, 'off')
  assert.equal(silence(p, 1), 'No audio output')
  assert.equal(song().devices.placed.length, 13)
  const copy = desk(t)
  copy.docs.load(docs.save())
  assert.equal(copy.docs.save(), docs.save())
})

test('only placement requires v4, and a v3 pattern stays free until placed', t => {
  const { p, docs, row, song } = desk(t)
  p.routeAudio(1, 'Bells')
  p.setConstellation({ foreverfalls: { ...fresh('foreverfalls'), on: true, level: 31, rhythm: 2 } })
  const old = docs.save()
  assert.equal(song().version, 3)
  assert.equal(song().devices, undefined)
  assert.ok(songDevices(p).find(d => d.uid === first)?.on)
  assert.equal(p.audioInputSources().get('Synth')[0].channel, undefined)
  addDevice(p, 1, first)
  assert.equal(song().version, 4)
  assert.deepEqual(song().devices, { next: 2, placed: [{ id: 1, key: first, track: 1 }] })
  assert.deepEqual(song().constellation, JSON.parse(old).constellation)
  assert.equal(row(first).id, 1)
  assert.equal(p.audioInputSources().get('Bells')[0].channel, 1)
  const placed = docs.save()
  docs.load(old)
  assert.equal(docs.save(), old)
  assert.equal(row(first), undefined)
  docs.revert()
  assert.equal(docs.save(), placed)
  row(first).remove()
  assert.equal(song().version, 3)
  assert.ok(!('devices' in song()))
  assert.equal(p.constellation.foreverfalls.on, false)
  addDevice(p, 1, first)
  assert.equal(row(first).id, 2)
})

test('song validation rejects conflicting or incomplete ownership before swapping anything', t => {
  const { p, docs, song } = desk(t)
  addDevice(p, 1, first)
  addDevice(p, 1, second)
  const before = docs.save()
  for (const edit of [
    s => { s.version = 3 },
    s => { delete s.trackLayout },
    s => { delete s.devices },
    s => { s.devices.placed = [] },
    s => { s.devices.next = 2 },
    s => { s.devices.next = 4.5 },
    s => { s.devices.next = 2 ** 54 },
    s => { s.devices.placed[0].id = 2 },
    s => { s.devices.placed[0].id = -1 },
    s => { s.devices.placed[0].key = second },
    s => { s.devices.placed[0].key = 'constellation:darwin' },
    s => { s.devices.placed[0].key = 'constellation:opalfall' },
    s => { s.devices.placed[0].key = 'unknown' },
    s => { s.devices.placed[0].track = 3 },
    s => { s.devices.placed[0].off = true },
    s => { s.devices.placed[0].tap = 'Bells' },
    s => { delete s.constellation.foreverfalls },
    s => { s.constellation.foreverfalls.owner = 1 },
  ]) {
    const changed = song()
    edit(changed)
    const file = JSON.stringify(changed)
    assert.throws(() => docs.inspect(file), undefined, String(edit))
    assert.throws(() => docs.load(file), undefined, String(edit))
    assert.equal(docs.save(), before)
    assert.equal(docs.canRevert, false)
  }
})

// Builds between cf8ce67547 and 929278f02b saved these as pattern instruments
// on a track, before they learned to play the track's notes.
const once = [
  'floodbell', 'eightings', 'foldwater', 'facets', 'mouthriver', 'confluence', 'ripplewell', 'watershed',
  'rainradarbox', 'junglegymbox', 'notemotelbox',
]
/** Such a song: the slots have no channel, the list has the track. */
function patternSong({ p, song }) {
  p.setConstellation(Object.fromEntries(once.map(id => [id, { ...fresh(id), on: true }])))
  const placed = once.map((id, i) => ({ id: i + 1, key: 'constellation:' + id, track: 1 + (i % 2) }))
  return { ...song(), version: 4, devices: { next: once.length + 1, placed } }
}

test('a song with a pattern on a track opens the same after its instrument learned to play notes', t => {
  const d = desk(t)
  const { p, docs, row, song } = d
  p.routeAudio(1, 'Bells')
  p.routeAudio(2, 'Falls')
  const saved = patternSong(d)
  docs.load(JSON.stringify(saved))
  assert.deepEqual(song(), saved)
  const heard = [...p.audioInputSources().values()].flat()
  for (const { id, key, track } of saved.devices.placed) {
    const model = key.slice('constellation:'.length)
    const { title } = constellation[model]
    assert.equal(row(key, track).id, id)
    assert.equal(p.constellation[model].channel, undefined, title + ' would drop its pattern for the notes')
    assert.deepEqual(heard.filter(s => s.label === title).map(s => s.channel), [track], title)
    assert.ok(!songDevices(p).some(s => s.uid === key), title)
  }
  // A channel in the slot as well would put one instrument in two places.
  const both = structuredClone(saved)
  both.constellation.floodbell.channel = 2
  assert.throws(() => docs.load(JSON.stringify(both)), /placement/)
})

test('a pattern from such a song leaves its old place when it moves to the notes of a track', t => {
  const d = desk(t)
  const { p, docs, row, song } = d
  docs.load(JSON.stringify(patternSong(d)))
  const key = 'constellation:floodbell'
  const back = row(key).remove()
  assert.equal(row(key), undefined)
  assert.equal(p.constellation.floodbell.on, false)
  back()
  assert.equal(row(key).id, 1)
  assert.equal(p.constellation.floodbell.on, true)

  const late = row(key).remove()
  addDevice(p, 2, key)
  late()
  assert.equal(p.constellation.floodbell.channel, 2)
  assert.equal(row(key), undefined, 'undo took it back from its new track')

  const eight = 'constellation:eightings'
  addDevice(p, 1, eight)
  assert.equal(p.constellation.eightings.channel, 1)
  assert.equal(row(eight, 2), undefined)
  assert.equal(trackDevices(p, 1).filter(r => r.entry.key === eight).length, 1)
  const after = song()
  assert.ok(!after.devices.placed.some(r => r.key === key || r.key === eight))
  docs.load(JSON.stringify(after))
  assert.deepEqual(song(), after)
})

test('an exhausted id counter refuses a new device before powering it up', t => {
  const { p, song, docs } = desk(t)
  addDevice(p, 1, first)
  const file = song()
  file.devices.next = Number.MAX_SAFE_INTEGER
  docs.load(JSON.stringify(file))
  const before = docs.save()
  assert.throws(() => addDevice(p, 1, second))
  assert.ok(!p.constellation.glaciermill)
  assert.equal(docs.save(), before)
  addDevice(p, 2, first)
  assert.equal(song().devices.placed[0].track, 2)
})

test('order, bypass, identity and undo survive interleaved placements and changes of track', t => {
  const { p, docs, row, song } = desk(t)
  const third = 'constellation:glasslake'
  addDevice(p, 1, first)
  addDevice(p, 2, third)
  addDevice(p, 1, second)
  const id = row(second).id
  row(second).moveTo(0)
  assert.deepEqual(trackDevices(p, 1).filter(d => d.entry.kind === 'instrument').map(d => d.entry.key), [second, first])
  assert.deepEqual(song().devices.placed.map(d => d.key), [second, third, first])
  row(second).setBypassed(true)
  const saved = docs.save()
  p.removeMidiTrack(1)
  assert.deepEqual(song().devices.placed.map(d => d.key), [third])
  assert.ok(p.undoRemoveTrack())
  assert.equal(docs.save(), saved)
  addDevice(p, 2, second)
  assert.equal(row(second, 2).id, id)
  assert.ok(row(second, 2).bypassed)
  const undo = row(second, 2).remove()
  addDevice(p, 1, second)
  const later = docs.save()
  undo()
  assert.notEqual(row(second).id, id)
  assert.equal(docs.save(), later)
  const ids = p.tracks.midi.flatMap(n => devicesOn(p, n).map(d => d.id))
  assert.ok(ids.every(Number.isSafeInteger))
  assert.equal(new Set(ids).size, ids.length)
})

browserTest(() => {})('a chosen preset follows the instrument when its address changes', t => {
  const { p, row } = desk(t)
  addDevice(p, 1, first)
  const source = programSource(row(first))
  const selected = source.save('Current')
  const field = Object.keys(row(first).settings.read())[0]
  const dial = constellation.foreverfalls.dials.find(d => d.key === field)
  row(first).settings.write({ [field]: dial.value === dial.max ? dial.min : dial.max })
  addDevice(p, 2, first)
  assert.deepEqual(programSource(row(first, 2)).current(), { id: selected.id, edited: true })
  const back = row(first, 2).remove()
  back()
  assert.deepEqual(programSource(row(first, 2)).current(), { id: selected.id, edited: true })
})

browserTest(() => {})('device numbers and selected presets belong to one song', t => {
  const a = desk(t), b = desk(t)
  for (const { p } of [a, b]) addDevice(p, 1, first)
  const chosen = programSource(a.row(first))
  const program = chosen.list().at(-1)
  chosen.load(program.id)
  assert.equal(a.row(first).id, b.row(first).id)
  const dial = constellation.foreverfalls.dials.find(d => d.key === 'rate')
  for (const { row } of [a, b]) row(first).settings.write({ rate: dial.max - 1 })
  assert.deepEqual(programSource(b.row(first)).current(), { edited: false })
  assert.deepEqual(chosen.current(), { id: program.id, edited: true })
})

const modulators = Object.keys(constellation).filter(id => !constellation[id].midi && constellation[id].kind === 'modulator')
browserTest(() => {})('17 modulators keep targets, inputs and patches when placed, moved, bypassed or restored', t => {
  const { p, docs, row, song } = desk(t)
  assert.equal(modulators.length, 17)
  assert.deepEqual(modulators.filter(id => constellation[id].sense), ['headwater', 'sounding', 'tracefossil'])
  p.sequence.setChannel(1, { mute: true, volume: 0 })
  p.sequence.setRouting(1, { to: 2 })
  addDevice(p, 2, first)
  for (const id of modulators) {
    const key = `constellation:${id}`
    const patch = { ...fresh(id), on: true, source: 'Bells', level: 78, rhythm: 2 }
    patch.destinations[0] = 'foreverfalls/rate'
    p.setConstellation({ ...p.constellation, [id]: patch })
    assert.equal(songDevices(p).find(d => d.uid === key)?.on, true, key)
    addDevice(p, 1, key)
    assert.ok(!songDevices(p).some(d => d.uid === key))
    assert.equal(p.audioTo(1), 'off')
    assert.equal(p.sequence.routing(1).to, 2)
    assert.deepEqual(p.constellation[id], patch)
    const d = row(key)
    assert.equal(d.entry.kind, 'modulator')
    assert.ok(!d.entry.offTrack && d.entry.tags.length && d.entry.folder !== 'More')
    const source = programSource(d)
    const saved = source.save('Original')
    for (const item of source.list().filter(item => item.bank === 'Factory')) {
      source.load(item.id)
      assert.equal(source.current().id, item.id)
    }
    source.load(saved.id)
    assert.deepEqual(p.constellation[id], patch)
    d.setBypassed(true)
    addDevice(p, 2, key)
    assert.equal(row(key, 2).id, d.id)
    assert.equal(row(key, 2).bypassed, true)
    row(key, 2).setBypassed(false)
    const before = docs.save()
    const undo = row(key, 2).remove()
    assert.deepEqual(p.constellation[id], { ...patch, on: false })
    undo()
    assert.equal(docs.save(), before)
    row(key, 2).remove()
    p.setConstellation({ foreverfalls: p.constellation.foreverfalls })
    assert.equal(song().devices.placed.length, 1)
  }
})

test('modulators and pattern instruments have separate positions on the same track', t => {
  const { p, row, docs, song } = desk(t)
  const a = 'constellation:headwater', b = 'constellation:wetheaven'
  for (const key of [a, first, b, second]) addDevice(p, 1, key)
  row(a).moveTo(1)
  row(second).moveTo(0)
  assert.deepEqual(song().devices.placed.map(d => d.key), [b, second, a, first])
  assert.deepEqual(devicesOn(p, 1).map(d => d.entry.key), ['px', second, first, b, a])
  assert.equal(row(b).canMoveTo(2), false)
  const file = docs.save()
  const other = desk(t)
  other.docs.load(file)
  assert.equal(other.docs.save(), file)
  p.removeMidiTrack(1)
  assert.ok(!song().devices)
  assert.ok(Object.values(p.constellation).every(slot => !slot.on))
  assert.ok(p.undoRemoveTrack())
  assert.equal(docs.save(), file)
})

const lfo = 'studio:lfo', sensor = 'studio:sensor', octopus = 'studio:octopus'
const arm = (key, high = 50) => ({ key, low: -50, high, at: 50, home: 0, curve: 1 })
const pan = 'audioMixFallsPan', otherPan = 'audioMixBellsPan'
const mixed = (...lanes) => ({
  mode: 'Mix', bypass: false, solo: -1,
  sources: lanes.map(lane => ({ lane, weight: 100, attack: 0, release: 0, manual: 70, mute: false })),
})

browserTest(() => {})('three Studio modulators share the picker, presets, placement and undo', t => {
  const { p, docs, row, song } = desk(t)
  for (const key of [lfo, sensor, octopus]) {
    addDevice(p, 1, key)
    const d = row(key)
    assert.equal(d.entry.kind, 'modulator')
    assert.ok(d.entry.tags.length && d.entry.folder !== 'More')
    const source = programSource(d)
    const original = source.save('Original')
    const start = d.settings.read()
    for (const item of source.list().filter(item => item.bank === 'Factory')) {
      source.load(item.id)
      assert.deepEqual(source.current(), { id: item.id, edited: false }, `${key} · ${item.id}`)
    }
    source.load(original.id)
    assert.deepEqual(d.settings.read(), start)
    d.setBypassed(true)
    addDevice(p, 2, key)
    assert.equal(row(key), undefined)
    assert.equal(row(key, 2).id, d.id)
    assert.equal(row(key, 2).bypassed, true)
    assert.ok(!songDevices(p).some(d => d.uid === key))
    assert.throws(() => addDevice(p, 2, key), /already on/)
  }
  assert.equal(p.audioTo(2), 'off')
  row(octopus, 2).moveTo(0)
  assert.deepEqual(song().devices.placed.map(d => [d.key, d.off]), [[octopus, true], [lfo, true], [sensor, true]])
  const file = docs.save()
  const copy = desk(t)
  copy.docs.load(file)
  assert.equal(copy.docs.save(), file)
  assert.ok(copy.row(sensor, 2).bypassed)
  p.removeMidiTrack(2)
  assert.equal(song().version, 3)
  assert.ok(p.undoRemoveTrack())
  assert.equal(docs.save(), file)
  for (const off of [false, 0, 1, null, 'true']) {
    const bad = song()
    bad.devices.placed[0].off = off
    assert.throws(() => docs.load(JSON.stringify(bad)))
    assert.equal(docs.save(), file)
  }
})

test('LFO Studio and Sens0R rest just their own edges, including an Octopus mix', t => {
  const { p, row, docs } = desk(t)
  p.tune({ octopus: { source: 'octopusInput', targets: [arm(pan)], mix: mixed('A', 0, 'Manual') } })
  for (const bit of [1, 2, 4, 8, 16]) p.route({ key: 'audioBells', bit, amount: bit / 16 })
  const authored = p.settings
  const old = docs.save()
  const expected = p.frame(.25).audioBells
  p.sequence.setChannel(1, { mute: true })
  addDevice(p, 1, lfo)
  addDevice(p, 1, sensor)
  assert.equal(p.frame(.25).audioBells, expected)
  const active = docs.save()
  row(lfo).setBypassed(true)
  assert.deepEqual(p.performance.routes, { audioBells: 16 })
  assert.equal(p.frame(.25, true).audioBells, 0)
  assert.equal(p.performance.octopus.mix.sources[0].mute, true)
  row(sensor).setBypassed(true)
  assert.deepEqual(p.performance.routes, {})
  assert.deepEqual(p.performance.octopus.mix.sources.map(s => s.mute), [true, true, false])
  assert.deepEqual(p.settings.routes, authored.routes)
  assert.deepEqual(p.settings.routeAmounts, authored.routeAmounts)
  assert.deepEqual(p.settings.octopus, authored.octopus)
  row(lfo).setBypassed(false)
  assert.deepEqual(p.performance.routes, { audioBells: 15 })
  row(sensor).setBypassed(false)
  assert.equal(docs.save(), active)
  const undo = row(lfo).remove()
  assert.deepEqual(p.settings.routes, { audioBells: 16 })
  assert.ok(p.settings.octopus.mix.sources.every(s => s.lane !== 'A' || s.mute))
  undo()
  assert.equal(docs.save(), active)
  docs.load(old)
  assert.equal(docs.save(), old)
  assert.equal(p.frame(.25).audioBells, expected)
  for (const key of [lfo, sensor, octopus]) assert.ok(songDevices(p).find(d => d.uid === key).on)
})

for (const key of [lfo, sensor, octopus]) {
  test(`undoing removal of ${key} leaves a replacement strip alone`, t => {
    const { p, row } = desk(t)
    const strip = p.addAudioTrack()
    const target = 'audioMix' + strip + 'Pan'
    addDevice(p, 1, key)
    if (key === octopus) p.tune({ octopus: { source: 'octopusInput', targets: [arm(target)] } })
    else p.connect(target, key === sensor ? 16 : 1, true)
    const linked = () => key === octopus
      ? p.settings.octopus.targets.some(arm => arm.key === target)
      : !!p.settings.routes[target]
    assert.ok(linked())
    const undo = row(key).remove()
    assert.ok(!linked())
    p.removeAudioTrack(strip)
    assert.equal(p.addAudioTrack(), strip)
    undo()
    assert.ok(row(key))
    assert.ok(!linked())
  })
}

test('route undo keeps newer amount, lane, range and mask edits on the same destination', t => {
  const { p, docs, row } = desk(t)
  for (const key of [sensor, lfo]) addDevice(p, 1, key)
  for (const key of ['audioBells', 'audioChoir', 'audioRoar'])
    for (const bit of [1, 2, 16]) p.route({ key, bit, amount: .54 })
  p.update(.18, .01)
  const file = docs.save()
  p.removeMidiTrack(1)
  assert.deepEqual(p.settings.routes, {})
  assert.ok(p.undoRemoveTrack())
  assert.equal(docs.save(), file)
  const undo = row(lfo).remove()
  assert.equal(p.settings.routes.audioBells, 16)
  p.route({ key: 'audioBells', bit: 1, amount: -.3 })
  p.connect('audioBells', 1, false)
  p.connect('audioChoir', 16, false)
  p.route({ key: 'audioRoar', bit: 2, amount: .54, range: { min: 5, max: 10, scale: 50, curve: 1 } })
  p.connect('audioRoar', 2, false)
  undo()
  assert.deepEqual(p.settings.routes, { audioBells: 18, audioChoir: 3, audioRoar: 17 })
  assert.equal(p.settings.routeAmounts.audioBells[1], -.3)
  const sensorBack = row(sensor).remove()
  p.route({ key: 'audioRoar', bit: 16, amount: .54, lane: 2 })
  p.connect('audioRoar', 16, false)
  sensorBack()
  assert.deepEqual(p.settings.routes, { audioBells: 18, audioChoir: 3, audioRoar: 1 })
  assert.equal(p.settings.chainLanes.audioRoar, 2)
})

test('Octopus bypass covers hand edits and playback, and undo returns untouched arms only', t => {
  const { p, row, docs } = desk(t)
  const original = { source: 'octopusInput', targets: [arm(pan), arm(otherPan)] }
  p.tune({ octopus: original })
  p.connect('octopusInput', 1, true)
  addDevice(p, 1, octopus)
  assert.notEqual(p.frame(.2)[pan], 0)
  row(octopus).setBypassed(true)
  assert.equal(p.frame(.2)[pan], 0)
  p.tune({ octopusInput: 75 })
  assert.equal(p.settings[pan], 0)
  assert.deepEqual(p.settings.octopus, original)
  row(octopus).setBypassed(false)
  const before = docs.save()
  const back = row(octopus).remove()
  assert.deepEqual(p.settings.octopus.targets, [])
  back()
  assert.equal(docs.save(), before)
  const undo = row(octopus).remove()
  p.tune({ octopus: { source: 'octopusInput', targets: [arm(pan, 35), arm('audioMixDrumsPan')] } })
  undo()
  assert.deepEqual(p.settings.octopus.targets, [arm(pan, 35), arm(otherPan), arm('audioMixDrumsPan')])
  p.removeMidiTrack(1)
  p.tune({ octopus: { source: 'audioBells', targets: [] } })
  assert.ok(p.undoRemoveTrack())
  assert.deepEqual(p.settings.octopus, { source: 'audioBells', targets: [] })
})

test('each Studio modulator has named Factory choices beside Default', t => {
  const { p, row } = desk(t)
  for (const key of [lfo, sensor, octopus]) {
    addDevice(p, 1, key)
    const list = programSource(row(key)).list().filter(d => d.bank === 'Factory')
    assert.equal(list[0].name, 'Default')
    assert.ok(list.length > 1, key)
  }
})

test('undo of a source restores unedited mixer inputs and leaves newer rows alone', t => {
  const { p, row } = desk(t)
  const mix = mixed('A', 'B', 'Manual')
  p.tune({ octopus: { source: 'octopusInput', targets: [arm(pan)], mix } })
  assert.ok(songDevices(p).find(d => d.uid === lfo)?.on)
  addDevice(p, 1, lfo)
  const undo = row(lfo).remove()
  const now = structuredClone(p.settings.octopus)
  now.mix.sources[1].weight = 39
  now.mix.sources[2].manual = 22
  p.tune({ octopus: now })
  undo()
  const [a, b, manual] = p.settings.octopus.mix.sources
  assert.equal(a.mute, false)
  assert.deepEqual(b, { ...mix.sources[1], mute: true, weight: 39 })
  assert.equal(manual.manual, 22)
})

for (const id of ['foreverfalls', 'headwater']) {
  test(`${id} uses the window titlebar for power and presets, with MIDI Mixer closed`, async t => {
    const { panel } = await import('./midi/device-panel.mjs')
    const { rack, preview, chain, window, row } = await panel(t, 1, `constellation:${id}`)
    assert.ok(rack.shadowRoot.querySelector('program-bar'))
    assert.ok(rack.removable && rack.power)
    assert.equal(chain.shadowRoot.querySelector('music-channel-strip'), null)
    for (const host of [rack, preview]) {
      const face = host.querySelector(`music-${id}-studio`)
      await face.updateComplete
      const art = face.shadowRoot.querySelector(`article[data-instrument=${id}]`)
      assert.ok(art.querySelector('input, select'))
      assert.ok(!art.querySelector('.power, .patches'))
    }
    rack.dispatchEvent(new window.CustomEvent('power-device', { detail: false }))
    await chain.updateComplete
    assert.equal(row().bypassed, true)
  })
}
