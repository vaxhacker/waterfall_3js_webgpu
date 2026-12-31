import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicDocuments, MusicProject, MusicTransport, addDevice, catalog, constellation, deviceBank, fresh, generators,
  mixerBuses, songDevices, trackDevices,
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
    ...Object.keys(constellation).map(id => 'constellation:' + id),
    ...[...studio, 'lfo', 'octopus', 'sensor'].map(id => 'studio:' + id),
  ]
  assert.deepEqual(rows.map(r => r.key).sort(), expected.sort())
  for (const row of rows) {
    assert.ok(['midi', 'instrument', 'effect', 'modulator'].includes(row.kind), row.key)
    assert.ok(row.title && row.help && row.folder, row.key)
    assert.notEqual(row.folder, 'More', row.key + ' needs a row in device-tags.ts')
    assert.ok(row.tags.length && row.tags.every(tag => /^[a-z][a-z0-9-]*$/.test(tag)), row.key)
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
  for (const id of ['spectraveil', 'pitch', 'amp', 'pulseforge', 'timing', 'cabinet', 'length'])
    addDevice(project, n, 'chain:' + id)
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
  assert.equal(fits.length, 5 + deviceBank.size + 32 + 2 + 6 + 30)
  for (const { key, kind, scope } of fits) {
    const { project, docs } = desk(t)
    const n = project.addMidiTrack()
    const other = project.addMidiTrack()
    const uid = addDevice(project, n, key)
    const device = trackDevices(project, n).find(d => d.uid === uid)
    assert.equal(device?.entry.key, key)
    assert.throws(() => addDevice(project, n, key), /already on this track/, key)
    assert.equal(project.audioTo(n) !== 'off', kind === 'instrument', key)
    if (kind === 'instrument') {
      assert.ok(project.tracks.audio.includes(project.audioTo(n)), key)
      assert.ok(project.audioInputs().get(project.audioTo(n))?.length, key + ' feeds its strip')
      assert.equal(project.canUndoInput, false)
    }
    const audio = project.tracks.audio
    const before = docs.save()
    const undo = device.remove()
    assert.ok(!keys(project, n).includes(key), key)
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
  assert.deepEqual([count('instrument'), count('effect'), count('modulator')], [24, 19, 17])
  assert.equal(off.length, 24 + 19 + 17 + 3)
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
      assert.deepEqual(Object.keys(now), known, key)
    }
  }
  const { tempo } = project.sequence
  let programs = 0
  for (const row of catalog()) {
    if (row.offTrack) continue
    if (row.key !== 'px') addDevice(project, n, row.key)
    const device = on(project, n, row.key)
    check(row, device.settings)
    programs += device.settings.factory.length
    const undo = row.key === 'px' ? undefined : device.remove()
    assert.ok(undo || row.key === 'px')
  }
  for (const { entry, settings } of songDevices(project)) if (settings) check(entry, settings)
  assert.deepEqual(
    songDevices(project).filter(d => !d.settings).map(d => d.entry.key),
    ['studio:lfo', 'studio:octopus'],
  )
  assert.ok(programs > 700, programs + ' programs')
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
}

test('a song that uses every bank opens and saves byte for byte, whatever reads it', t => {
  const { project, docs } = desk(t)
  everything(project)
  const file = docs.save()
  const played = JSON.stringify(project.sequence.messages())
  const read = target => {
    catalog()
    songDevices(target).forEach(d => d.settings?.read())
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
  const shown = new Set(listed.flat().map(uid => uid.replace(/^\d+:|@\d+$/g, '')))
  for (const row of catalog())
    if (!row.offTrack && !row.key.startsWith('generator:')) assert.ok(shown.has(row.key), row.key)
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
