import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import {
  MusicDocuments, MusicProject, MusicTransport, addDevice, addStripDevice, addableDevices, appDirectory, availableEffects, catalog,
  constellation, deviceBank, findDevices, fresh, generators, indexDevices, mixerBuses, songDevices, stripDevices,
  synonyms, trackDevices, vintageUnits,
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
    steps: Array.from({ length: 24 }, (_, i) => ({ note: 60 + (i % 5), velocity: i % 3 ? 0 : 90, gate: 70 })),
  })
const effects = [...availableEffects('Master'), 'Avenue']
const listening = ['trailglass', 'gritmill', 'stackshack', 'tinharp', 'darwin']
const studio = [
  'drums', 'infinity', 'agate', 'tekher', 'synth', 'steel', 'didgeridoo', 'bells', 'rainmaker', 'sankyoku', 'chant',
  'choir', 'drone', 'brin', 'city', 'carrier', 'wf2080', 'panford', 'leakypipe', 'falls', 'noisemachine', 'fire',
  'birds', 'crickets', 'field', 'apollo', 'scripture', 'grains', 'metal', 'spirit',
]

test('the catalog describes every device of every bank once', () => {
  const rows = catalog()
  assert.equal(new Set(rows.map(r => r.key)).size, rows.length)
  assert.equal(new Set(rows.map(r => r.title.toLowerCase())).size, rows.length, 'No two devices share a title')
  const expected = [
    'px', 'wf33', 'sampler',
    ...Object.keys(generators).map(id => 'generator:' + id),
    ...['pitch', 'range', 'velocity', 'length', 'timing', ...deviceBank.keys()].map(id => 'chain:' + id),
    ...effects.map(id => 'strip:' + id),
    ...vintageUnits.map(unit => 'strip:EQ+:' + unit.id),
    ...Object.keys(constellation).map(id => 'constellation:' + id),
    ...[...studio, 'lfo', 'octopus', 'sensor'].map(id => 'studio:' + id),
  ]
  assert.deepEqual(rows.map(r => r.key).sort(), expected.sort())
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
  const first = addDevice(project, n, 'chain:pitch')
  addDevice(project, n, 'chain:timing')
  assert.throws(() => addDevice(project, n, 'chain:nothing'), /Unknown device/)
  assert.throws(() => addDevice(project, n, 'chain:pitch'), /already on this track/)
  const titles = () => trackDevices(project, n).map(d => d.entry.title)
  assert.deepEqual(titles(), ['PX-24XXL', 'Transpose', 'Timing'])
  const pitch = on(project, n, 'chain:pitch')
  assert.equal(pitch.uid, first)
  assert.deepEqual(pitch.settings.read(), { semitones: 0 })
  pitch.settings.write({ semitones: 7, lowNote: 40 })
  assert.deepEqual(on(project, n, 'chain:pitch').settings.read(), { semitones: 7 })
  assert.equal(project.sequence.chain(n).values.lowNote, 0, 'A preset never reaches past its device')
  pitch.setBypassed(true)
  assert.equal(on(project, n, 'chain:pitch').bypassed, true)
  assert.equal(pitch.index, 0)
  pitch.moveTo(1)
  assert.deepEqual(titles(), ['PX-24XXL', 'Timing', 'Transpose'])
  assert.throws(() => pitch.moveTo(2), RangeError)
  const undo = pitch.remove()
  assert.deepEqual(titles(), ['PX-24XXL', 'Timing'])
  undo()
  undo()
  assert.deepEqual(titles(), ['PX-24XXL', 'Timing', 'Transpose'])
  assert.equal(on(project, n, 'chain:pitch').bypassed, true)
  assert.deepEqual(on(project, n, 'chain:pitch').settings.read(), { semitones: 7 })
})

test('PX-24XXL is there unless a generator plays in its place and it holds nothing', t => {
  const { project, docs } = desk(t)
  const { sequence } = project
  const n = project.addMidiTrack()
  assert.deepEqual(keys(project, n), ['px'])
  assert.equal(on(project, n, 'px').canRemove, false)
  assert.throws(() => on(project, n, 'px').remove(), /stays until a generator/)
  assert.throws(() => on(project, n, 'px').setBypassed(true), /no bypass/)
  assert.throws(() => addDevice(project, n, 'px'), /already on this track/)

  addDevice(project, n, 'generator:acidrain')
  assert.deepEqual(keys(project, n), ['generator:acidrain'], 'An empty PX gives way')
  addDevice(project, n, 'px')
  assert.deepEqual(keys(project, n), ['px', 'generator:acidrain'])
  assert.equal(sequence.generator(n).layer, true)
  const beside = sequence.messages().length
  notes(sequence, n)
  assert.ok(sequence.messages().length > beside, 'Both play')

  on(project, n, 'px').setBypassed(true)
  assert.equal(on(project, n, 'px').bypassed, true, 'Replaced steps stay in sight')
  assert.equal(sequence.messages().length, beside)
  assert.equal(addDevice(project, n, 'px'), n + ':px')
  assert.equal(on(project, n, 'px').bypassed, false)

  const before = docs.save()
  const undo = on(project, n, 'px').remove()
  assert.deepEqual(keys(project, n), ['generator:acidrain'])
  assert.ok(!sequence.steps(n).some(step => step.velocity))
  undo()
  assert.equal(docs.save(), before)

  // A generator that reads the steps does not replace them.
  addDevice(project, n, 'generator:notemotel')
  assert.deepEqual(keys(project, n), ['px', 'generator:notemotel'], 'One generator plays on a track')
  on(project, n, 'px').setBypassed(true)
  on(project, n, 'generator:notemotel').settings.write({ stepSource: 1 })
  assert.equal(on(project, n, 'px').bypassed, false)
  assert.equal(on(project, n, 'px').canBypass, false)

  const back = on(project, n, 'generator:notemotel').remove()
  assert.deepEqual(keys(project, n), ['px'])
  back()
  assert.deepEqual(keys(project, n), ['px', 'generator:notemotel'])
  assert.equal(on(project, n, 'generator:notemotel').settings.read().stepSource, 1)
})

test('a chain lists the order the signal takes, and a move never changes the sound by itself', t => {
  const { project } = desk(t)
  const { sequence } = project
  const n = project.addMidiTrack()
  notes(sequence, n)
  // In the order of a song from before the picker.
  for (const id of ['spectraveil', 'pitch', 'amp', 'pulseforge', 'timing', 'cabinet', 'length'])
    sequence.editChain(n, { add: id })
  addDevice(project, n, 'wf33')
  addDevice(project, n, 'sampler')
  addDevice(project, n, 'constellation:cascade8')
  addDevice(project, n, 'studio:bells')
  addDevice(project, n, 'constellation:tinharp')
  const order = [
    'px',
    'chain:pitch', // Notes first, whatever stands before them.
    'chain:spectraveil',
    'wf33', // Both join the chain before its first effect.
    'sampler',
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
  assert.deepEqual(movable.map(d => d.index), [0, 1, 2, 3, 4, 5, 6])

  // Writing the shown order into the song changes no note.
  const played = JSON.stringify(sequence.messages())
  sequence.setChain(n, { ...sequence.chain(n), order: movable.map(d => d.entry.key.slice(6)) })
  assert.equal(JSON.stringify(sequence.messages()), played)
  assert.deepEqual(keys(project, n), order)

  const amp = on(project, n, 'chain:amp')
  const pitch = on(project, n, 'chain:pitch')
  assert.equal(pitch.canMoveTo(1), false, 'Behind an instrument is the same place')
  assert.equal(amp.canMoveTo(6), true)
  assert.equal(amp.canMoveTo(amp.index), false)
  amp.moveTo(6)
  assert.equal(keys(project, n).at(-4), 'chain:amp')
  assert.ok(keys(project, n).indexOf('wf33') > keys(project, n).indexOf('chain:spectraveil'))
})

test('every device that fits a track goes there, is heard, comes off without a trace and comes back', t => {
  const fits = catalog().filter(row => !row.offTrack && row.key !== 'px')
  assert.equal(fits.length, 16 + deviceBank.size + 32 + 2 + 6 + 13 + 17 + 3 + 30 + effects.length + 15)
  for (const { key, kind, scope } of fits) {
    const { project, docs } = desk(t)
    const n = project.addMidiTrack()
    const other = project.addMidiTrack()
    const uid = addDevice(project, n, key)
    const device = trackDevices(project, n).find(d => d.uid === uid)
    const effect = key.startsWith('strip:')
    // A circuit goes into EQ+, so that is the device on the strip.
    assert.equal(device?.entry.key, effect ? key.split(':', 2).join(':') : key)
    assert.throws(() => addDevice(project, n, key), /already on this/, key)
    assert.equal(project.audioTo(n) !== 'off', kind === 'instrument' || effect, key)
    if (kind === 'instrument') {
      assert.ok(project.tracks.audio.includes(project.audioTo(n)), key)
      assert.ok(project.audioInputs().get(project.audioTo(n))?.length, key + ' feeds its strip')
      assert.equal(project.canUndoInput, true)
    }
    const audio = project.tracks.audio
    const before = docs.save()
    const undo = device.remove()
    assert.ok(!trackDevices(project, n).some(d => d.uid === uid), key)
    assert.deepEqual(project.tracks.audio, audio, key + ' leaves the audio track')
    assert.equal(project.audioInputs().size, 0, key + ' leaves no route')
    assert.ok(!songDevices(project).some(d => d.on), key + ' stops')
    assert.equal(typeof undo, 'function')
    undo()
    assert.equal(docs.save(), before, key)
    if (scope === 'song') {
      addDevice(project, other, key)
      assert.ok(!keys(project, n).includes(key), key + ' moves')
      assert.ok(keys(project, other).includes(key), key)
      if (kind === 'instrument') assert.notEqual(project.audioTo(other), 'off', key)
    }
    project.removeMidiTrack(n)
    undo()
    assert.deepEqual(trackDevices(project, n), [], key + ' stays with its track')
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
  assert.equal(project.audioTo(4), id(4) === project.audioTo(three) ? id(4) : 'off')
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
  for (const key of ['wf33', 'sampler', 'studio:choir', 'generator:rill']) {
    addDevice(project, n, key)
    assert.equal(on(project, n, key).canBypass, false)
    assert.throws(() => on(project, n, key).setBypassed(true), /no bypass/)
    on(project, n, key).setBypassed(false)
  }
  // A track that goes takes its bypassed devices along, and brings them back.
  project.removeMidiTrack(n)
  assert.equal(project.addMidiTrack(), n)
  assert.deepEqual(keys(project, n), ['px'])
})

test('songDevices names everything that cannot live on a track, and why', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  const off = catalog().filter(row => row.offTrack)
  const count = kind => off.filter(row => row.key.startsWith('constellation:') && row.kind === kind).length
  assert.deepEqual([count('instrument'), count('effect'), count('modulator')], [0, 19, 0])
  assert.equal(off.length, 19)
  const rows = songDevices(project)
  assert.deepEqual(rows.map(d => d.entry.key).sort(), off.map(row => row.key).sort())
  for (const { entry, reason, on, settings, setOn } of rows) {
    assert.match(reason, /^[A-Z].*\.$/, entry.key)
    assert.equal(on, false, entry.key)
    const before = JSON.stringify(project.describe())
    assert.throws(() => addDevice(project, n, entry.key), new RegExp('cannot go on a track'), entry.key)
    assert.equal(JSON.stringify(project.describe()), before)
    if (entry.key.startsWith('constellation:')) {
      assert.ok(settings && setOn, entry.key)
      setOn(true)
      assert.equal(songDevices(project).find(d => d.uid === entry.key).on, true)
      setOn(false)
    }
  }
  const lfo = () => songDevices(project).find(d => d.entry.key === 'studio:lfo')
  project.connect('audioBells', 1, true)
  assert.equal(lfo().on, true)

  // One that could be on a track but plays by itself is in sight too.
  for (const id of [...listening, 'cascade8']) {
    project.setConstellation({ [id]: { ...fresh(id), on: true } })
    const free = songDevices(project).find(d => d.entry.key === 'constellation:' + id)
    assert.match(free.reason, /until you add it to a track/)
    addDevice(project, n, free.entry.key)
    assert.ok(!songDevices(project).some(d => d.uid === free.uid), id)
    assert.ok(keys(project, n).includes(free.entry.key), id)
  }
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
    if (row.offTrack) continue
    const uid = row.key === 'px' ? n + ':px' : addDevice(project, n, row.key)
    const device = trackDevices(project, n).find(d => d.uid === uid)
    check(device.entry, device.settings)
    programs += device.settings.factory.length
    const undo = row.key === 'px' ? undefined : device.remove()
    assert.ok(undo || row.key === 'px')
  }
  for (const { entry, settings } of songDevices(project)) check(entry, settings)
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
  sequence.editChain(1, { bypass: 'pitch', off: true })
  sequence.setTrack(16, { channel: 9 })
  project.receive('Wf33', 2)
  project.sampler.route({ channel: 3 })
  mixerBuses.forEach(({ id, sources }, i) => {
    if (id === 'Wf33') return
    project.receive(id, (i % 16) + 1)
    project.tune({ [sources[0]]: 20 + i })
  })
  const rack = {}
  Object.entries(constellation).forEach(([id, { midi, kind }], i) => {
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
  for (const id of ['lfo', 'sensor', 'octopus']) addDevice(project, 2, 'studio:' + id)
  Object.entries(constellation).forEach(([id, { midi, kind }], i) => {
    if (!midi && kind !== 'effect') addDevice(project, (i % 16) + 1, 'constellation:' + id)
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
    for (const d of songDevices(target)) d.settings?.read()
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
    if (!row.offTrack && !/^generator:|^strip:EQ\+:/.test(row.key)) assert.ok(shown.has(row.key), row.key)
})

test('undoRemoveTrack restores every device of every track', t => {
  const { project, docs } = desk(t)
  everything(project)
  project.sequence.setTrack(16, { channel: 16 })
  for (const n of project.tracks.midi.slice()) {
    project.sequence.selectChannel(n)
    const before = docs.save()
    const listed = trackDevices(project, n).map(d => [d.uid, d.bypassed])
    project.removeMidiTrack(n)
    assert.deepEqual(trackDevices(project, n), [])
    assert.ok(!Object.values(project.constellation).some(slot => slot.channel === n), 'Nothing waits for the number')
    project.undoRemoveTrack()
    assert.deepEqual(trackDevices(project, n).map(d => [d.uid, d.bypassed]), listed)
    assert.deepEqual(JSON.parse(docs.save()), JSON.parse(before))
  }
})

test('in a song from before the gates, a sound that leaves its track goes quiet', t => {
  const { project, docs } = desk(t)
  const song = JSON.parse(docs.save())
  song.legacySources = true
  song.clipOutputs = ['Field', 'Grains']
  song.trackLayout = { midi: [1, 2], audio: mixerBuses.map(b => b.id) }
  song.settings.audioBells = 33
  docs.load(JSON.stringify(song))
  const free = () => songDevices(project).find(d => d.entry.key === 'studio:bells')
  assert.equal(free().reason, 'This older song plays it without a track.')
  addDevice(project, 1, 'studio:bells')
  assert.equal(free(), undefined)
  assert.equal(project.settings.audioBells, 33)
  const undo = on(project, 1, 'studio:bells').remove()
  assert.equal(free(), undefined, 'It does not start to play by itself')
  undo()
  assert.equal(project.settings.audioBells, 33)
  assert.equal(on(project, 1, 'studio:bells').entry.title, 'Belfry')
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
    const { rows, near } = findDevices(devices, look, { favorites: new Set(), recent: [] })
    assert.ok(rows.length && !near, query)
  }
})

test('a picker is offered exactly what a track or a strip takes', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  const offered = addableDevices('track')
  assert.equal(offered.length + songDevices(project).length, catalog().length)
  assert.ok(offered.every(e => !e.offTrack))
  for (const { key, offTrack } of catalog())
    if (offTrack) assert.throws(() => addDevice(project, n, key), { message: new RegExp(offTrack) }, key)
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
  const menu = readFileSync('src/ui/rack-add.ts', 'utf8')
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
  assert.deepEqual(keys(project, one), ['px', 'studio:bells', ...strip, 'constellation:cascade8'])
  assert.deepEqual(stripDevices(project, bus).map(d => [d.uid, d.channel, d.bus]), [
    ['strip:' + bus + ':Reverb', 0, bus], ['strip:' + bus + ':Gate', 0, bus], ['strip:' + bus + ':EQ', 0, bus],
  ])
  assert.equal(uid, 'strip:' + bus + ':Reverb')
  assert.deepEqual(keys(project, two), ['px'])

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

  // Out and back in, also when the rack changed in between.
  const before = docs.save()
  let undo = reverb().remove()
  assert.ok(!keys(project, one).includes('strip:Reverb'))
  undo()
  assert.equal(docs.save(), before)
  undo = on(project, one, 'strip:Gate').remove()
  addDevice(project, one, 'strip:Tape')
  undo()
  undo()
  assert.deepEqual(project.settings.effectChains[bus], ['Gate', 'EQ', 'Reverb', 'Tape'])
  undo = reverb().remove()
  on(project, one, 'strip:Tape').remove()
  undo()
  assert.equal(reverb().bypassed, true)
  assert.equal(reverb().settings.read().audioRoom, 9)
})

test('an effect gives a silent track a strip, and a refused one leaves no route', t => {
  const { project } = desk(t)
  const [one, two] = [project.addMidiTrack(), project.addMidiTrack()]
  addDevice(project, one, 'strip:BLKH0LE')
  assert.equal(project.audioTo(one), mixerBuses[0].id)
  assert.throws(() => addDevice(project, one, 'strip:BLKH0LE'), /BLKH0LE is already on this audio strip/)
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
      assert.throws(() => addStripDevice(project, bus, 'strip:' + id), /already on this audio strip/)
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

test('each older circuit goes into EQ+ and keeps its own knobs', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  addDevice(project, n, 'strip:EQ+:classic')
  const eq = () => on(project, n, 'strip:EQ+')
  const bus = project.audioTo(n)
  assert.equal(eq().settings.read().model, 'classic')
  assert.equal(eq().bypassed, false)
  assert.throws(() => addDevice(project, n, 'strip:EQ+:bells'), /EQ\+ is already .* Switch it to Pinpoint there/)
  eq().settings.write({ a: 4, lift: 9 })
  assert.equal(project.settings.vintageFX[bus]['EQ+'].values.a, 4)
  assert.ok(!('lift' in eq().settings.read()), 'That knob belongs to another circuit')
  eq().setBypassed(true)
  eq().settings.write({ model: 'program', lift: 9 })
  assert.deepEqual([eq().settings.read().model, eq().settings.read().lift, eq().bypassed], ['program', 9, true])
  assert.throws(() => eq().settings.write({ model: 'nothing' }), RangeError)
  eq().remove()()
  assert.deepEqual([eq().settings.read().lift, eq().bypassed], [9, true])
})

test('a rack from an older song stays as it is until somebody edits it', t => {
  const { project, docs } = desk(t)
  const n = project.addMidiTrack()
  const bus = project.addAudioTrack()
  project.routeAudio(n, bus)
  // No saved rack: a filter that is up and an EQ+ in its first place.
  const values = Object.fromEntries(vintageUnits[4].dials.map(d => [d.key, d.start]))
  project.tune({ ['audioMix' + bus + 'Bass']: 4, vintageEQ: { [bus]: { id: vintageUnits[4].id, on: true, values } } })
  assert.equal(project.settings.effectChains[bus], undefined)
  const before = docs.save()
  assert.deepEqual(keys(project, n), ['px', 'strip:EQ+', 'strip:EQ'])
  assert.equal(docs.save(), before)
  const undo = on(project, n, 'strip:EQ+').remove()
  assert.deepEqual(keys(project, n), ['px', 'strip:EQ'])
  undo()
  assert.equal(docs.save(), before)
  // A flat EQ would drop out of an unsaved rack.
  const eq = on(project, n, 'strip:EQ')
  eq.settings.write(eq.settings.factory.find(p => p.name === 'Default').patch)
  assert.deepEqual(keys(project, n), ['px', 'strip:EQ+', 'strip:EQ'])
  on(project, n, 'strip:EQ+').setBypassed(true)
  assert.equal(on(project, n, 'strip:EQ+').bypassed, true)
  on(project, n, 'strip:EQ+').moveTo(1)
  assert.deepEqual(keys(project, n), ['px', 'strip:EQ', 'strip:EQ+'])
  assert.equal(on(project, n, 'strip:EQ+').bypassed, true)
})

test('LFO Studio, Octopus, TEKHER and SCRIPTURE keep their shapes, lists and words', t => {
  const { project } = desk(t)
  const n = project.addMidiTrack()
  for (const id of ['lfo', 'sensor', 'octopus']) addDevice(project, n, 'studio:' + id)
  const song = id => on(project, n, 'studio:' + id).settings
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
    'beatdevil', // Shane took both of these out of Music.
    'puremoods',
    'input', // Chooses what the sensor hears.
    'mixer', // Its strips are the audio tracks, its effects are in the catalog.
    'px24', // PX-24XXL is its larger version.
    'scrubz', // Rewinds the speakers. No sound of its own.
    'spectra', // Only looks at the sound.
  ].sort())
})

// Audio 01 to 16, and one of the strips that only older songs use.
const blank = new MusicProject()
const slots = Array.from({ length: 16 }, (_, i) => blank.audioTo(i + 1))
const older = Object.keys(blank.settings).map(key => /^audioMix(\w+)Mute$/.exec(key)?.[1])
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
  addDevice(p, 2, 'chain:glassfin')
  assert.deepEqual(outputs(p, 2), [slots[1], [slots[1]]], 'MIDI 02 belongs to Audio 02')
  assert.equal(events, 1)
  assert.equal(p.destination(2, 'Synth'), slots[1])
  p.undoInput()
  assert.deepEqual(outputs(p, 2), ['off', []])
  assert.equal(p.canUndoInput, false)
  assert.ok(p.sequence.chain(2).order.includes('glassfin'), 'Undo takes the connection, not the device')
  addDevice(p, 2, 'chain:driftbank')
  assert.deepEqual(outputs(p, 2), ['off', []], 'The next instrument ignored the undo')
})

test('every kind of instrument connects a new channel, from every menu', t => {
  for (const [name, attach] of Object.entries({
    picker: p => addDevice(p, 1, 'chain:glassfin'),
    'strip menu': p => p.sequence.editChain(1, { add: 'glassfin' }),
    'WF-33': p => p.receive('Wf33', 1),
    Sampler: p => p.sampler.route({ channel: 1 }),
    Constellation: p => p.receiveConstellation('tinharp', 1),
    Studio: p => p.receive('Bells', 1),
  })) {
    const p = empty(t)
    p.sequence.setStep(1, 1, { note: 60, velocity: 90 })
    assert.deepEqual(outputs(p), ['off', []], name + ': notes alone need no output')
    attach(p)
    assert.deepEqual(outputs(p), [slots[0], [slots[0]]], name)
    p.undoInput()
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
  addDevice(p, 2, 'chain:glassfin')
  assert.deepEqual(outputs(p, 2), [slots[1], slots.slice(0, 2)])
  p.undoInput()
  assert.deepEqual(outputs(p, 2), ['off', slots.slice(0, 2)])
})

test('a new channel gets an audio channel of its own when another one plays into the matching one', t => {
  const p = empty(t, 2)
  p.routeAudio(2, slots[0])
  p.sequence.editChain(1, { add: 'glassfin' })
  assert.deepEqual(outputs(p), [slots[1], slots.slice(0, 2)])
  assert.equal(p.audioTo(2), slots[0])
  p.undoInput()
  assert.deepEqual(outputs(p), ['off', slots.slice(0, 1)])
})

test('undo keeps an added audio channel that somebody has used since', t => {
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
    addDevice(p, 1, 'chain:glassfin')
    use(p)
    p.undoInput()
    assert.equal(p.audioTo(1), 'off')
    assert.ok(p.tracks.audio.includes(slots[0]), String(use))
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
  refused.removeMidiTrack(1)
  refused.undoRemoveTrack()
  assert.deepEqual(add(refused), ['off', []])
  const back = empty(t)
  back.removeMidiTrack(1)
  back.undoRemoveTrack()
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

test('no song grows past 16 audio channels by itself', t => {
  const p = empty(t)
  // An older song can hold others in place of the matching one.
  for (const id of [...slots.slice(1), older]) p.routeStrip(id, 'sends')
  assert.equal(p.tracks.audio.length, 16)
  p.sequence.editChain(1, { add: 'glassfin' })
  assert.equal(p.audioTo(1), 'off')
  assert.equal(p.tracks.audio.length, 16)
  // Making room is no reason to connect something later.
  p.removeAudioTrack(older)
  assert.equal(p.audioTo(1), 'off')
  assert.equal(p.tracks.audio.length, 15)
})

test('with all 16 audio channels in use, a new instrument shares one instead of staying silent', t => {
  for (const [attach, to] of [
    [p => p.sequence.editChain(1, { add: 'glassfin' }), bus => bus === slots[0]],
    // The picker looks for one that nothing else plays on.
    [p => addDevice(p, 1, 'chain:glassfin'), bus => bus !== slots[0] && slots.includes(bus)],
  ]) {
    const p = empty(t, 2)
    for (const id of slots) p.routeStrip(id, 'sends')
    p.routeAudio(2, slots[0])
    attach(p)
    assert.ok(to(p.audioTo(1)), p.audioTo(1))
    assert.equal(p.tracks.audio.length, 16)
    p.undoInput()
    assert.equal(p.audioTo(1), 'off')
    assert.equal(p.audioTo(2), slots[0])
    assert.equal(p.tracks.audio.length, 16, 'Undo leaves the shared audio channel')
  }
})
