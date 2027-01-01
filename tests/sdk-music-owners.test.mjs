import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  modRows, patchDials, readModRoutes, generators, deviceBank, songHistory, MusicDocuments, MusicProject, MusicScript, MusicTransport, addDevice, addStripDevice, addable, channelTitle, constellation,
  createMusicControllers, devicesOn, exportPlan, fresh, mixKey, mixerBuses, players, programSource, resetSends, studioApp, trackDevices, undoOf,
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
const second = 'constellation:cinderpool'

test('12 pattern instruments sit on a track without consuming its notes or changing its clock', t => {
  const { p, transport, row, docs, song } = desk(t)
  const { sequence: s } = p
  s.clock(139, 12)
  p.tune({ audioSwing: 21 })
  s.setRouting(1, { to: 2 })
  s.setStep(1, 1, { note: 72, velocity: 100 })
  const notes = s.messages()
  const available = addable(1)
  assert.equal(patterns.length, 12)
  for (const id of patterns) {
    const key = `constellation:${id}`
    const entry = available.find(d => d.key === key)
    assert.ok(entry?.tags.includes('generator') && entry.folder !== 'More', key)
    assert.equal(addDevice(p, 1, key), `1:${key}`)
    assert.deepEqual(players(p, 1).at(-1), { title: entry.title, bypassed: false })
    assert.ok(!('owner' in p.constellation[id]) && !('channel' in p.constellation[id]))
    const source = programSource(row(key))
    source.load(source.list().at(-1).id)
    assert.deepEqual([s.tempo, p.settings.audioSwing, transport.playing, transport.position], [139, 21, false, 0])
    assert.deepEqual(s.messages(), notes)
  }
  assert.equal(channelTitle(p, 1), constellation.foreverfalls.title)
  assert.equal(p.audioInputSources().get(p.audioTo(1)).filter(src => src.channel === 1).length, 12)
  assert.equal(s.routing(1).to, 2)
  s.setStep(1, 1, { velocity: 0 })
  p.routeAudio(1, 'off')
  assert.equal(song().devices.placed.length, 12)
  const copy = desk(t)
  copy.docs.load(docs.save())
  assert.equal(copy.docs.save(), docs.save())
})

test('a song lists its placed devices, and a pattern that is on always has a track', t => {
  const { p, docs, row, song } = desk(t)
  p.routeAudio(1, 'Bells')
  const blank = docs.save()
  assert.equal(song().devices, undefined)
  p.setConstellation({ foreverfalls: { ...fresh('foreverfalls'), on: true } })
  assert.throws(() => docs.save(), /Missing track/)
  p.setConstellation({})
  addDevice(p, 1, first)
  assert.deepEqual(song().devices, { next: 2, placed: [{ id: 1, key: first, track: 1 }] })
  assert.equal(row(first).id, 1)
  assert.equal(p.audioInputSources().get('Bells')[0].channel, 1)
  const placed = docs.save()
  docs.load(blank)
  assert.equal(docs.save(), blank)
  assert.equal(row(first), undefined)
  docs.revert()
  assert.equal(docs.save(), placed)
  row(first).remove()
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
    s => { delete s.trackLayout },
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

// Each case is the file of a good song with one part that belongs to nothing on the desk.
test('a file with a part that belongs to no track, strip or return is refused and the open song plays on', t => {
  const { p, transport, docs, song } = desk(t)
  addDevice(p, 1, first)
  addDevice(p, 1, 'studio:bells')
  p.sequence.setStep(1, 1, { note: 60, velocity: 100 })
  const [a] = p.tracks.audio
  const b = p.addAudioTrack()
  p.addReturn()
  addDevice(p, 2, 'chain:pitch')
  p.sequence.setNotes(2, { length: 16, notes: [{ at: 0, length: 4, note: 62, velocity: 90 }] })
  addStripDevice(p, a, 'constellation:millwheel')
  p.tune({ [mixKey(b, 'TapeA')]: -5 })
  transport.seek(.5)
  const before = docs.save(), good = song()
  const absent = mixerBuses.find(bus => !p.hasStrip(bus.id) && bus.id !== 'Wf33').id
  const names = id => mixerBuses.map(bus => (bus.id === id ? 'Ghost' : ''))
  const quiet = Array(16).fill('')
  // Without A its sends are shut, which is not where a send to B starts.
  const noA = s => { s.returns = { ...s.returns, A: null }; delete s.settings[mixKey(b, 'TapeA')] }
  const link = mixKey(b, 'TapeA')
  const bad = {
    'a file without the track of its instrument': s => { s.trackLayout.midi = [2] },
    'an instrument on no track': s => { s.inputs.Drone = 5 },
    'notes without a track': s => { s.tracks[4].steps[0] = { ...s.tracks[4].steps[0], velocity: 90 } },
    'a drawn roll without a track': s => { s.routing[4] = s.routing[1] },
    'a part without a track': s => { s.channels[4].volume = 50 },
    'a chain without a track': s => { s.chains[4] = s.chains[1] },
    'a name without a track': s => { s.mixer = { names: names(), midiNames: quiet.with(4, 'Ghost') } },
    'notes sent to no track': s => { s.routing[0] = { to: 5 } },
    'steps for no track': s => { s.tracks[0].channel = 5 },
    'a layer on no track': s => { s.tracks[0].layers = [5] },
    'notes from no track': s => { s.routing[1] = { feed: { source: 5, stage: 'pre' } } },
    'a resting instrument on no track': s => { s.constellation.tinharp = { ...fresh('tinharp'), on: false, channel: 5 } },
    'an instrument into no strip': s => { s.trackLayout.audio = s.trackLayout.audio.filter(id => id !== a); s.constellation = { foreverfalls: s.constellation.foreverfalls } },
    'a strip name without a strip': s => { s.mixer = { names: names(absent), midiNames: quiet } },
    'a group on no strip': s => { s.submix = { [a]: absent } },
    'a missing strip in a group': s => { s.submix = { [absent]: a } },
    'a strip that listens to nothing': s => { s.stripFeeds = { [a]: { bus: absent, stage: 'post' } } },
    'a missing strip that listens': s => { s.stripFeeds = { [absent]: { bus: a, stage: 'post' } } },
    'a solo on no strip': s => { s.settings[mixKey(absent, 'Solo')] = 1 },
    'modulation that solos no strip': s => { s.settings.routes = { [mixKey(absent, 'Solo')]: 1 } },
    'steps that solo no strip': s => { s.tracks[0].pattern.lanes[0] = { ...s.tracks[0].pattern.lanes[0], key: mixKey(absent, 'Solo'), low: 0, high: 1 } },
    'an effect on no strip': s => { s.constellation.millwheel.strip = absent },
    'an effect past the end of its strip': s => { s.constellation.millwheel.index = 1 },
    'an empty rack': s => { s.constellation = {} },
    'a send to a removed return': s => { s.returns = { ...s.returns, A: null } },
    'the solo of a removed return': s => { noA(s); s.settings.audioTapeASolo = 1 },
    'the mode of a removed return': s => { noA(s); s.sendModes.TapeA = 'pre' },
    'the modulation of a removed return': s => { noA(s); s.settings.routes = { [link]: 1 } },
    'steps that move a removed return': s => { noA(s); s.tracks[0].pattern.lanes[0] = { ...s.tracks[0].pattern.lanes[0], key: link, low: -60, high: 0 } },
    'a return that plays into its own sender': s => { s.returns = { ...s.returns, A: { to: b } } },
    'a return that comes back through a group': s => { s.returns = { ...s.returns, A: { to: a } }; s.submix = { [a]: b } },
    'a return that comes back through the other one': s => {
      s.returns = { ...s.returns, A: { to: a }, B: { to: b } }
      s.settings[mixKey(a, 'TapeB')] = -6
    },
  }
  let opened = 0
  docs.addEventListener('before-open', () => opened++)
  for (const [name, edit] of Object.entries(bad)) {
    const file = structuredClone(good)
    file.tempo = 102
    edit(file)
    const text = JSON.stringify(file)
    assert.throws(() => docs.inspect(text), undefined, name)
    assert.throws(() => docs.load(text), undefined, name)
    assert.deepEqual([docs.save(), transport.position, opened], [before, .5, 0], name)
  }
  // The same song with another tempo opens, and so does the one without A once its sends are shut.
  docs.load(JSON.stringify({ ...good, tempo: 102 }))
  assert.deepEqual(song(), { ...good, tempo: 102 })
  docs.load(before)
  p.removeReturn('A')
  const file = docs.save()
  const other = desk(t)
  other.docs.load(file)
  assert.equal(other.docs.save(), file)
  assert.equal(opened, 2)
})

// Scripts and controllers reach dials and channels that no window shows. The desk keeps to what a file can hold.
test('whatever a script or a controller does, the song can be saved and opened again', t => {
  const { p, transport, docs, song } = desk(t)
  p.routeAudio(1, 'Falls')
  const b = p.addAudioTrack()
  const script = new MusicScript(p, transport)
  const controls = createMusicControllers({ togglePlayback() {}, stop() {}, seek() {}, position: 0 }, () => {}, p.sequence, p)
  const opens = () => {
    const other = desk(t)
    other.docs.load(docs.save())
    assert.equal(other.docs.save(), docs.save())
  }
  // The mixer refuses a send that comes back to its own strip. So does the dial behind it.
  p.routeReturn('A', 'Falls')
  p.routeReturn('B', b)
  assert.equal(p.canSend('Falls', 'A'), false)
  script.run('set("audioMixFallsTapeA", -6)')
  controls.set('@studio.audioMixFallsTapeA', 1)
  assert.equal(p.sendLevel('Falls', 'A'), -60)
  // Each of these two is fine alone. Together they make a loop, so the second one stays shut.
  p.tune({ audioMixFallsTapeB: -6, [mixKey(b, 'TapeA')]: -6 })
  assert.deepEqual([p.sendLevel('Falls', 'B'), p.sendLevel(b, 'A')].sort(), [-6, -60].sort())
  opens()
  // A channel gets its track as soon as something plays on it, listens to it or changes its patterns.
  script.run('track(1, {channel: 5})')
  script.run('receive("Bells", 6)')
  p.sequence.launch(7, 3)
  p.sequence.setGenerator(8, { active: null, patches: {}, layer: true })
  p.routeTrigger('cascade8', 9)
  assert.deepEqual(p.tracks.midi, [1, 2, 5, 6, 7, 8, 9])
  opens()
  // Reset strip takes the effects that Music hosts along with those of the shared mixer.
  addStripDevice(p, 'Falls', 'strip:Glue')
  addStripDevice(p, 'Falls', 'constellation:millwheel')
  resetSends(p, 'Falls')()
  assert.equal(p.constellation.millwheel, undefined)
  opens()
  assert.equal(song().returns.A.to, 'Falls')
})

test('an exhausted id counter refuses a new device before powering it up', t => {
  const { p, song, docs } = desk(t)
  addDevice(p, 1, first)
  const file = song()
  file.devices.next = Number.MAX_SAFE_INTEGER
  docs.load(JSON.stringify(file))
  const before = docs.save()
  assert.throws(() => addDevice(p, 1, second))
  assert.ok(!p.constellation.cinderpool)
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
  const history = songHistory(t, docs)
  p.removeMidiTrack(1)
  assert.deepEqual(song().devices.placed.map(d => d.key), [third])
  assert.ok(history.undo())
  assert.equal(docs.save(), saved)
  addDevice(p, 2, second)
  assert.equal(row(second, 2).id, id)
  assert.ok(row(second, 2).bypassed)
  row(second, 2).remove()
  addDevice(p, 1, second)
  assert.notEqual(row(second).id, id)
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
  undoOf(t, p, () => row(first, 2).remove())()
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
    addDevice(p, 1, key)
    assert.equal(p.audioTo(1), 'off')
    assert.equal(p.sequence.routing(1).to, 2)
    assert.deepEqual(p.constellation[id], patch)
    const d = row(key)
    assert.equal(d.entry.kind, 'modulator')
    assert.ok(d.entry.tags.length && d.entry.folder !== 'More')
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
    const undo = undoOf(t, docs, () => row(key, 2).remove())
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
  assert.deepEqual(devicesOn(p, 1).map(d => d.entry.key), [second, first, b, a])
  assert.equal(row(b).canMoveTo(2), false)
  const file = docs.save()
  const other = desk(t)
  other.docs.load(file)
  assert.equal(other.docs.save(), file)
  const history = songHistory(t, docs)
  p.removeMidiTrack(1)
  assert.ok(!song().devices)
  assert.ok(Object.values(p.constellation).every(slot => !slot.on))
  assert.ok(history.undo())
  assert.equal(docs.save(), file)
})

const apps = ['lfo', 'sensor', 'octopus']
const arm = key => ({ key, low: -50, high: 50, at: 50, home: 0, curve: 1 })
const pan = 'audioMixFallsPan', otherPan = 'audioMixBellsPan'
const mixed = (...lanes) => ({
  mode: 'Mix', bypass: false, solo: -1,
  sources: lanes.map(lane => ({ lane, weight: 100, attack: 0, release: 0, manual: 70, mute: false })),
})

test('a song lists the apps that are off, and never a track or a chain entry for them', t => {
  const { p, docs, song, row } = desk(t)
  p.connect('audioBells', 1, true)
  p.connect('audioBells', 16, true)
  const gyre = 'constellation:gyre', headwater = 'constellation:headwater'
  addDevice(p, 2, gyre)
  studioApp(p, 'sensor').setBypassed(true)
  addDevice(p, 2, headwater)
  studioApp(p, 'octopus').setBypassed(true)
  studioApp(p, 'sensor').setBypassed(true)
  const file = docs.save()
  // The order is that of the apps, not that of the clicks.
  assert.deepEqual(song().bypassedApps, ['sensor', 'octopus'])
  assert.deepEqual(song().devices.placed.map(d => d.key), [gyre, headwater])
  assert.deepEqual(p.performance.routes, { audioBells: 1 })
  for (const id of apps) {
    const key = 'studio:' + id
    assert.ok(!addable(1).some(d => d.key === key))
    assert.ok(!row(key, 2))
    assert.throws(() => addDevice(p, 1, key), /Unknown device/)
    assert.throws(() => p.placements.place(key, 1))
  }
  const other = desk(t)
  other.docs.load(file)
  assert.equal(other.docs.save(), file)
  assert.deepEqual(apps.map(id => studioApp(other.p, id).bypassed), [false, true, true])
  row(headwater, 2).moveTo(0)
  assert.deepEqual(song().devices.placed.map(d => d.id), [2, 1])
  row(headwater, 2).moveTo(1)
  const history = songHistory(t, docs)
  p.removeMidiTrack(2)
  assert.deepEqual(p.settings.routes, { audioBells: 17 })
  assert.deepEqual(p.performance.routes, { audioBells: 1 })
  assert.deepEqual(song().bypassedApps, ['sensor', 'octopus'])
  assert.equal(song().devices, undefined)
  other.docs.load(docs.save())
  assert.equal(other.docs.save(), docs.save())
  assert.ok(history.undo())
  assert.equal(docs.save(), file)
  for (const bypassedApps of [undefined, ['octopus', 'sensor'], ['sensor', 'sensor'], ['mixer'], 'sensor', { 0: 'sensor' }, 1, null]) {
    assert.throws(() => docs.load(JSON.stringify({ ...song(), bypassedApps })), undefined, JSON.stringify(bypassedApps))
    assert.equal(docs.save(), file)
  }
})

test('device modulation survives save, swap, history and an offline copy with muted sources', t => {
  const { p, docs, song } = desk(t)
  const uid = addDevice(p, 1, 'chain:pitch')
  addDevice(p, 2, 'chain:pitch')
  p.connect('audioBells', 1, true)
  studioApp(p, 'sensor').setBypassed(true)
  const original = docs.save()
  assert.equal(Object.hasOwn(song(), 'modRoutes'), false)
  const history = songHistory(t, docs)
  const follower = { uid, key: 'semitones', bit: 16, amount: -.375 }
  p.modRoutes = [follower]
  assert.ok(history.look())
  assert.match(history.caption(history.line.at), /EF.*MIDI 1/)
  const first = docs.save()
  p.modRoutes = [follower, { ...follower, bit: 1, amount: 0 }]
  assert.ok(history.look())
  const authored = docs.save()
  const copy = exportPlan(p).song
  assert.deepEqual(copy.modRoutes, song().modRoutes)
  assert.deepEqual(copy.bypassedApps, ['sensor'])
  assert.ok(history.undo())
  assert.equal(docs.save(), first)
  assert.ok(history.undo())
  assert.equal(docs.save(), original)
  assert.ok(history.redo())
  assert.ok(history.redo())
  assert.equal(docs.save(), authored)
  docs.load(original)
  assert.deepEqual(p.modRoutes, [])
  docs.revert()
  assert.equal(docs.save(), authored)
  assert.deepEqual(song().modRoutes, [follower, { ...follower, bit: 1, amount: 0 }])
  assert.equal(song().settings.routes.audioBells, 1)
})

test('a file identifies each modulation destination by its device, strip or writing lane', t => {
  const { p, docs } = desk(t)
  const destinations = [
    [addDevice(p, 1, 'px'), 'velocity1'],
    [addDevice(p, 1, 'generator:rill'), 'ripple'],
    [addDevice(p, 2, 'sampler'), 'keyPad'],
    [addStripDevice(p, 'Master', 'strip:EQ+:tilt'), 'tilt'],
    [addStripDevice(p, 'TapeA', 'strip:Avenue'), 'balance'],
    [addStripDevice(p, 'Master', 'constellation:icesieve'), 'slot-level'],
  ]
  addDevice(p, 1, first)
  destinations.push([first, 'slot-level'])
  const routes = destinations.map(([uid, key], i) => ({ uid, key, bit: 1 << (i % 5), amount: .125 }))
  p.modRoutes = routes
  const file = docs.save()
  const copy = desk(t)
  copy.docs.load(file)
  assert.deepEqual(copy.p.modRoutes, routes)
  assert.equal(copy.docs.save(), file)
  const history = songHistory(t, docs)
  p.removeMidiTrack(2)
  assert.ok(!p.modRoutes.some(r => r.uid === '2:sampler'))
  assert.ok(history.undo())
  assert.equal(docs.save(), file)
})

test('offline MIDI modulation samples the authored value once and respects a controller hold', t => {
  const { p, docs } = desk(t)
  p.sequence.setChannel(1, { pan: 40 })
  p.tune({ shapeA: 'Square', depthA: 100, phaseA: 0 })
  p.modRoutes = [{ uid: '1:mixer', key: 'pan', bit: 1, amount: .125 }]
  const file = docs.save()
  const playing = p.sequence.channel(1).pan
  assert.notEqual(playing, 40)
  assert.equal(exportPlan(p).song.sequence.channels[0].pan, playing)
  p.sequence.hold([{ channel: 1, field: 'pan', value: 17 }])
  assert.equal(exportPlan(p).song.sequence.channels[0].pan, 17)
  assert.equal(docs.save(), file)
})

test('invalid modulation files leave the current song, cursor and swap copy intact', t => {
  const { p, docs, transport } = desk(t)
  const uid = addDevice(p, 1, 'chain:pitch')
  const route = { uid, key: 'semitones', bit: 16, amount: .5 }
  p.modRoutes = [route]
  const file = docs.save()
  transport.seek(.25)
  const position = transport.position
  for (const modRoutes of [
    null, [], [route, route], [{ ...route, amount: 1.5 }], [{ ...route, bit: 3 }],
    [{ ...route, uid: '2:chain:pitch' }], [{ ...route, key: 'unknown' }],
  ]) {
    const bad = JSON.stringify({ ...JSON.parse(file), modRoutes })
    assert.throws(() => docs.inspect(bad))
    assert.throws(() => docs.load(bad))
    assert.equal(docs.save(), file)
    assert.equal(transport.position, position)
    assert.equal(docs.canRevert, false)
  }
})

test('an app can rest on an empty desk and survive the last track going away', t => {
  const { p, docs, song } = desk(t)
  p.removeMidiTrack(1)
  const lfo = studioApp(p, 'lfo')
  p.connect('audioBells', 1, true)
  lfo.setBypassed(true)
  assert.deepEqual(song().bypassedApps, ['lfo'])
  assert.equal(song().devices, undefined)
  p.removeMidiTrack(2)
  const sensor = studioApp(p, 'sensor')
  sensor.setBypassed(true)
  assert.deepEqual(p.tracks.midi, [])
  assert.deepEqual(p.placements.placed, [])
  assert.deepEqual(p.performance.routes, {})
  const file = docs.save()
  const other = desk(t)
  other.docs.load(file)
  assert.equal(other.docs.save(), file)
  assert.deepEqual(other.p.tracks.midi, [])
  assert.deepEqual(other.p.performance.routes, {})
  lfo.setBypassed(false)
  sensor.setBypassed(false)
  assert.deepEqual(p.performance.routes, { audioBells: 1 })
  assert.deepEqual(song().bypassedApps, [])
})

test('routes work immediately and each app rests only its own edges, including an Octopus mix', t => {
  const { p, docs, song } = desk(t)
  p.tune({ octopus: { source: 'octopusInput', targets: [arm(pan)], mix: mixed('A', 0, 'Manual') } })
  for (const bit of [1, 2, 4, 8, 16]) p.route({ key: 'audioBells', bit, amount: bit / 16 })
  p.connect(otherPan, 1, true)
  const authored = p.settings
  const initial = docs.save()
  const expected = p.frame(.2)[otherPan]
  assert.notEqual(expected, 0)
  const lfo = studioApp(p, 'lfo'), sensor = studioApp(p, 'sensor')
  lfo.setBypassed(true)
  assert.deepEqual(p.performance.routes, { audioBells: 16 })
  assert.equal(p.frame(.2, true)[otherPan], 0)
  assert.equal(p.performance.octopus.mix.sources[0].mute, true)
  sensor.setBypassed(true)
  assert.deepEqual(p.performance.routes, {})
  assert.deepEqual(p.performance.octopus.mix.sources.map(s => s.mute), [true, true, false])
  assert.deepEqual(p.settings.routes, authored.routes)
  assert.deepEqual(p.settings.routeAmounts, authored.routeAmounts)
  assert.deepEqual(p.settings.octopus, authored.octopus)
  lfo.setBypassed(false)
  assert.deepEqual(p.performance.routes, { audioBells: 15, [otherPan]: 1 })
  sensor.setBypassed(false)
  assert.equal(docs.save(), initial)
  lfo.setBypassed(true)
  docs.load(initial)
  assert.equal(docs.save(), initial)
  assert.equal(p.frame(.2)[otherPan], expected)
  assert.ok(apps.every(id => !studioApp(p, id).bypassed))
  assert.deepEqual(p.bypassedApps, [])
})

test('Octopus bypass covers hand edits and playback without changing the arms', t => {
  const { p } = desk(t)
  const original = { source: 'octopusInput', targets: [arm(pan), arm(otherPan)] }
  p.tune({ octopus: original })
  p.connect('octopusInput', 1, true)
  const app = studioApp(p, 'octopus')
  assert.notEqual(p.frame(.2)[pan], 0)
  app.setBypassed(true)
  assert.equal(p.frame(.2)[pan], 0)
  p.tune({ octopusInput: 75 })
  assert.equal(p.settings[pan], 0)
  assert.deepEqual(p.settings.octopus, original)
  app.setBypassed(false)
  assert.deepEqual(p.performance.octopus, original)
  assert.notEqual(p.frame(.2)[pan], 0)
})

browserTest(() => {})('the app banks keep user presets, named factory choices and the song clock', t => {
  const { p } = desk(t)
  p.sequence.clock(133)
  p.tune({ audioSwing: 23 })
  for (const id of apps) {
    const app = studioApp(p, id)
    const source = programSource(app)
    const original = source.save('Original')
    const start = app.settings.read()
    const factory = source.list().filter(item => item.bank === 'Factory')
    assert.equal(factory[0].name, 'Default')
    assert.ok(factory.length > 1)
    for (const item of factory) {
      source.load(item.id)
      assert.deepEqual(source.current(), { id: item.id, edited: false }, item.id)
      assert.deepEqual([p.sequence.tempo, p.settings.audioSwing], [133, 23])
    }
    programSource(studioApp(p, id)).load(original.id)
    assert.deepEqual(app.settings.read(), start)
    assert.deepEqual(p.bypassedApps, [])
  }
})

for (const id of ['foreverfalls', 'headwater']) {
  test(`${id} uses the window titlebar for power and presets, with MIDI Mixer closed`, async t => {
    const { panel } = await import('./midi/device-panel.mjs')
    const { rack, preview, chain, window, row } = await panel(t, 1, `constellation:${id}`)
    assert.ok(rack.shadowRoot.querySelector('program-bar'))
    assert.ok(rack.power)
    // The window has a × already. The chain on the track has the one that takes it off.
    assert.equal(rack.removable, false)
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

test('a song can be saved after every edit that the desk accepts', t => {
  const { p, docs, song } = desk(t)
  const reopens = () => {
    const text = docs.save()
    docs.load(text)
    assert.equal(docs.save(), text)
  }
  // A trigger without a track rests. Nothing could show or save where it is.
  addDevice(p, 1, 'constellation:cascade8')
  p.routeTrigger('cascade8', 0)
  assert.equal(p.constellation.cascade8.on, false)
  reopens()
  p.routeTrigger('cascade8', 2)
  assert.equal(p.constellation.cascade8.channel, 2)
  reopens()
  // A return that is gone has no Pre or Post to choose.
  p.removeReturn('A')
  assert.throws(() => p.setSendMode('TapeA', 'pre'), RangeError)
  reopens()
  p.setSendMode('TapeB', 'pre')
  assert.equal(song().sendModes.TapeB, 'pre')
  reopens()
})

test('EQ+ has one place in a song, the chain of its strip', t => {
  const { p, docs, song } = desk(t)
  const bus = p.addAudioTrack()
  addStripDevice(p, bus, 'strip:EQ+')
  const board = p.settings.vintageFX[bus]['EQ+']
  const before = docs.save()
  assert.throws(() => p.tune({ vintageEQ: { [bus]: board } }), RangeError)
  const file = song()
  file.settings.vintageEQ = { [bus]: board }
  assert.throws(() => docs.load(JSON.stringify(file)), TypeError)
  assert.equal(docs.save(), before)
})

test('a trigger in a file names its track', t => {
  const { p, docs, song } = desk(t)
  addDevice(p, 2, 'constellation:cascade8')
  const file = song()
  assert.equal(file.constellation.cascade8.channel, 2)
  delete file.constellation.cascade8.channel
  assert.throws(() => docs.load(JSON.stringify(file)), /Missing track|channel/)
})

test('a desk filled to the last note can be saved and opened', t => {
  const { p, docs } = desk(t)
  const { sequence: s } = p
  // The most notes of a track, with places and lengths that take the most digits.
  const notes = Array.from({ length: 4096 }, (_, i) => ({
    at: Math.floor(i / 16) + 0.0936510214757633, length: 0.7146126834254036, note: 100 + (i % 16), velocity: 120,
  }))
  while (p.tracks.midi.length < 16) p.addMidiTrack()
  for (let n = 1; n <= 16; n++) s.setNotes(n, { length: 256, notes })
  const text = docs.save()
  docs.load(text)
  assert.equal(docs.save(), text)
  // Patches of devices that were tried and removed can add 3.2 MB.
  assert.ok(text.length + 3.2e6 < 16 * 1024 * 1024, text.length + ' bytes')
})

test('drawn notes that no bar can reach are refused in a file as well as on the desk', t => {
  const { p, docs, song } = desk(t)
  const { sequence: s } = p
  s.setNotes(1, { length: 256, notes: [{ at: 255, length: 1, note: 60, velocity: 100 }] })
  assert.throws(() => s.clock(120, 12), RangeError)
  const before = docs.save()
  assert.throws(() => docs.load(JSON.stringify({ ...song(), length: 12 })), RangeError)
  assert.equal(docs.save(), before)
  s.setNotes(1, undefined)
  s.clock(120, 12)
  assert.throws(() => s.setNotes(1, { length: 256, notes: [] }), RangeError)
  s.setNotes(1, { length: 192, notes: [] })
})

test('the matrix uses unique, saveable dial addresses across the local device catalog', () => {
  const destinations = [
    ...Object.keys(constellation).map(id => 'constellation:' + id),
    ...Object.keys(generators).map(id => '1:generator:' + id),
    ...Array.from(deviceBank.keys(), id => '16:chain:' + id),
    '1:px', '1:sampler', '1:mixer', '1:midi-effects', 'strip:Falls:Avenue',
  ]
  for (const uid of destinations) {
    const dials = patchDials(uid, {})
    const keys = dials.map(d => d.key)
    assert.equal(new Set(keys).size, keys.length, uid)
    for (const { key, min, max, step } of dials) {
      assert.ok(min < max && step > 0, uid + '/' + key)
      assert.doesNotThrow(() => readModRoutes([{ uid, key, bit: 16, amount: 1 }]), uid + '/' + key)
    }
    if (['constellation:prismist', 'constellation:icesieve'].includes(uid)) assert.ok(!keys.includes('size'))
  }
})

test('the matrix and scripts share Studio assignments and accept the old SC spelling', t => {
  const { p, transport, row } = desk(t)
  addDevice(p, 1, 'wf33')
  const dial = () => modRows(p, row('wf33')).find(r => r.key === 'audioWf33X')
  const script = new MusicScript(p, transport)
  script.run('route("audioWf33X","EF",true)')
  assert.equal(dial().mask, 16)
  dial().setAmount(16, -.25)
  dial().connect(2, true)
  assert.equal(p.settings.routeAmounts.audioWf33X[16], -.25)
  assert.equal(dial().mask, 18)
  script.run('route("audioWf33X","SC",false)')
  assert.equal(dial().mask, 2)
  assert.deepEqual(p.modRoutes, [])
})

test('the matrix drives two insert models and keeps a Studio EQ connection on its own bus', t => {
  const { p, docs } = desk(t)
  const bus = p.addAudioTrack()
  const add = (key, match) => {
    const uid = addStripDevice(p, bus, key)
    const device = devicesOn(p, bus).find(d => d.uid === uid)
    return modRows(p, device).find(match)
  }
  const eq = add('strip:EQ', r => r.key.endsWith('EqMix'))
  const tilt = add('strip:EQ+:tilt', r => r.key === 'tilt')
  const balance = add('strip:Avenue', r => r.key === 'balance')
  p.tune({ shapeA: 'Square', depthA: 100, phaseA: 0 })
  eq.connect(1, true)
  assert.equal(p.settings.routes[eq.key], 1)
  tilt.setAmount(1, .125)
  balance.setAmount(1, -.25)
  const file = docs.save()
  const frame = p.frame(0, true)
  assert.ok(frame.vintageFX[bus]['EQ+'].values.tilt > p.settings.vintageFX[bus]['EQ+'].values.tilt)
  assert.ok(frame.avenue[bus].patch.balance < p.settings.avenue[bus].patch.balance)
  assert.equal(file, docs.save())
  studioApp(p, 'lfo').setBypassed(true)
  const quiet = p.frame(0, true)
  assert.deepEqual(quiet.vintageFX, p.settings.vintageFX)
  assert.deepEqual(quiet.avenue, p.settings.avenue)
  p.removeAudioTrack(bus)
  assert.deepEqual(p.modRoutes, [])
  eq.connect(2, true)
  assert.equal(p.settings.routes[eq.key], undefined)
})

test('EF receives the previous live detector controls and drops the feedback frame on edits', t => {
  const { p } = desk(t)
  const app = studioApp(p, 'sensor')
  const rows = modRows(p, { ...app, channel: 0 })
  assert.ok(rows.some(row => row.key === 'chainEqMix'))
  assert.ok(!rows.some(row => row.key === 'audioWaterInput'))
  p.tune({ shapeA: 'Square', depthA: 100, phaseA: 0 })
  const attack = rows.find(row => row.key === 'chainAttack')
  attack.connect(1, true)
  const ticks = []
  Object.defineProperty(p.chain, 'mode', { get: () => 'Mic' })
  t.mock.method(p.chain, 'tick', settings => ticks.push(settings.chainAttack))
  t.mock.method(p.audio, 'updateScene', () => {})
  const base = p.settings.chainAttack
  p.update(0, .02)
  p.update(.02, .02)
  assert.equal(ticks[0], base)
  assert.ok(ticks[1] > base)
  attack.connect(1, false)
  p.update(.04, .02)
  assert.equal(ticks[2], base)
})
