import assert from 'node:assert/strict'
import {
  MusicHistory, MusicProject, MusicTransport, MusicDocuments, trackDevices, stripDevices, addDevice, addStripDevice, programSource, programsFor, stepProgram, forgetPrograms, takeOff, undoOf, DevicePrograms, holdPattern, prefix, useStorage, storage, device, now, names, test,
} from './midi/programs.mjs'

const stepDefault = d => d.source().load('factory:Default')

test('an edit keeps the name, stepping goes around and going back clears the edit', () => {
  const d = device('chain:timing')
  assert.deepEqual(now(d), ['Default', false])
  d.write({ offsetMs: 13 })
  assert.deepEqual(now(d), ['Default', true])
  d.source().save('Late')
  d.write({ offsetMs: -13 })
  d.source().save('Early')
  assert.deepEqual(now(d), ['Early', false])
  const order = d.source().list().map(p => p.name)
  const visited = order.map(() => { stepProgram(d.source(), 1); return now(d)[0] })
  assert.deepEqual(new Set(visited), new Set(order))
  assert.equal(now(d)[0], 'Early')
  stepProgram(d.source(), 1)
  stepProgram(d.source(), -1)
  assert.deepEqual(now(d), ['Early', false])
  d.write({ offsetMs: 3 })
  assert.deepEqual(now(d), ['Early', true])
  d.write({ offsetMs: -13 })
  assert.deepEqual(now(d), ['Early', false])
})

test('two programs with the same settings stay apart, and looking at a page is not an edit', () => {
  const d = device('chain:pitch')
  d.source().save('Same as Default')
  assert.deepEqual(now(d), ['Same as Default', false])
  d.source().load(d.source().list()[0].id)
  assert.deepEqual(now(d), ['Default', false])
  const deep = device('chain:abyssal')
  const { lane } = deep.read()
  deep.write({ lane: lane + 1 })
  assert.deepEqual(now(deep), ['Default', false])
})

test('a Tape preset keeps its name and its mix on a return, whose tape has no mix', () => {
  const project = new MusicProject()
  const strip = project.addAudioTrack()
  addStripDevice(project, strip, 'strip:Tape')
  const tape = bus => stripDevices(project, bus).find(d => d.entry.key === 'strip:Tape')
  const source = bus => programSource(tape(bus))
  const named = bus => {
    const { id, edited } = source(bus).current()
    return [id, edited]
  }
  tape(strip).settings.write({ audioTapeMix: 60 })
  source(strip).save('Mine')
  source('TapeA').load('user:Mine')
  assert.deepEqual(named('TapeA'), ['user:Mine', false])
  // Only Wow belongs to the return. Replacing the preset there leaves the mix of the track in it.
  tape('TapeA').settings.write({ audioTapeWow: 41 })
  assert.deepEqual(named('TapeA'), ['user:Mine', true])
  source('TapeA').save('Mine')
  assert.deepEqual(named('TapeA'), ['user:Mine', false])
  source(strip).load('user:Mine')
  const { audioTapeMix, audioTapeWow } = tape(strip).settings.read()
  assert.deepEqual([audioTapeMix, audioTapeWow], [60, 41])
  // A new one made on the return plays on a track as it does there, fully wet.
  source('TapeA').save('Wet')
  source(strip).load('user:Wet')
  assert.equal(tape(strip).settings.read().audioTapeMix, 100)
  assert.deepEqual(named(strip), ['user:Wet', false])
  project.close()
})

test('Default gives a Studio sound the level it came in with, in every song that is open', () => {
  for (const key of ['bells', 'grains', 'fire', 'falls', 'agate'].map(id => 'studio:' + id)) {
    const full = new MusicProject()
    full.addMidiTrack()
    for (const other of ['studio:noisemachine', 'studio:steel', 'studio:didgeridoo']) addDevice(full, 1, other)
    const alone = device(key), among = device(key, full)
    const starts = [alone.read(), among.read()]
    assert.notDeepEqual(starts[0], starts[1], key + ' fits what plays in its song')
    // Going back and forth between two songs must not carry the level of one into the other.
    for (const { id } of alone.source().list().slice(1)) {
      for (const d of [alone, among]) d.source().load(id)
      for (const [i, d] of [alone, among].entries()) {
        stepDefault(d)
        assert.deepEqual(d.read(), starts[i], key + ' after ' + id)
        assert.deepEqual(now(d), ['Default', false])
      }
    }
    alone.project.close()
    full.close()
  }
})

test('every Grains preset plays the recorded water, at a level near Default', () => {
  const d = device('studio:grains')
  const { audioGrains } = d.read()
  for (const { id, name } of d.source().list()) {
    d.source().load(id)
    const s = d.read()
    // At 100 only the live waterfall is heard, and a song has none until Falls plays in it.
    assert.equal(s.audioGrainLive, 0, name)
    assert.ok(s.audioGrains >= audioGrains && s.audioGrains <= 2 * audioGrains, name + ' ' + s.audioGrains)
    assert.deepEqual(d.source().current(), { id, edited: false })
  }
  d.project.close()
})

test('the live Grains presets use Falls while another track has it', () => {
  const d = device('studio:grains'), { project } = d
  const live = { 'Silt choir': 74, Switchback: 78, 'Flood bells': 88, 'Frost tape': 81 }
  const load = name => {
    d.source().load('factory:' + name)
    const { audioGrainLive, audioGrains } = d.read()
    return [audioGrainLive, audioGrains]
  }
  const n = project.addMidiTrack()
  addDevice(project, n, 'studio:falls')
  const falls = trackDevices(project, n).find(({ entry }) => entry.key === 'studio:falls')
  for (const [name, level] of Object.entries(live)) assert.deepEqual(load(name), [100, level], name)
  // Falls turned down to nothing feeds no grains either.
  const { audioRoar, audioSpray, audioDrops } = project.settings
  project.tune({ audioRoar: 0, audioSpray: 0, audioDrops: 0 })
  assert.deepEqual(load('Silt choir'), [0, 37])
  // What plays already stays as it is, and so does its name.
  project.tune({ audioRoar, audioSpray, audioDrops })
  assert.deepEqual([d.read().audioGrainLive, d.read().audioGrains], [0, 37])
  assert.deepEqual(d.source().current(), { id: 'factory:Silt choir', edited: false })
  assert.deepEqual(load('Silt choir'), [100, 74])
  falls.remove()
  assert.deepEqual(d.source().current(), { id: 'factory:Silt choir', edited: false })
  assert.deepEqual(load('Silt choir'), [0, 37])
  d.write({ audioGrains: 38 })
  assert.deepEqual(d.source().current(), { id: 'factory:Silt choir', edited: true })
  project.close()
})

test('Undo gives Default back the level of the Belfry that was there', t => {
  const d = device('studio:bells'), { project } = d
  const h = historyOf(t, d)
  const first = d.read()
  const steps = [
    () => d.source().load('factory:Rest'),
    () => d.find().remove(),
    ...['studio:noisemachine', 'studio:steel', 'studio:didgeridoo'].map(key => () => addDevice(project, 1, key)),
    () => addDevice(project, 1, 'studio:bells'),
  ]
  for (const step of steps) { step(); assert.ok(h.look()) }
  const second = d.read()
  assert.notEqual(second.audioBells, first.audioBells)
  const later = steps.slice(1)
  for (const _ of later) assert.ok(h.undo())
  for (const _ of later) assert.ok(h.redo())
  steps[0]()
  assert.ok(h.look())
  stepDefault(d)
  assert.deepEqual(d.read(), second)
  for (const _ of steps) assert.ok(h.undo())
  assert.ok(h.undo())
  assert.equal(d.read().audioBells, 0)
  stepDefault(d)
  assert.deepEqual(d.read(), first)
})

test('Default gives a level back that fits the song it came into, also after saving', () => {
  const song = () => {
    const project = new MusicProject(), transport = new MusicTransport(project)
    const docs = new MusicDocuments(project, transport)
    return { project, transport, docs, close() { transport.close(); project.close() } }
  }
  for (const key of ['studio:bells', 'studio:grains', 'studio:fire', 'studio:falls', 'studio:agate']) {
    const first = song(), second = song()
    const d = device(key, first.project)
    const start = d.read()
    // Later sounds ask for another balance. They do not change where this one started.
    for (const other of ['studio:noisemachine', 'studio:steel', 'studio:didgeridoo'])
      addDevice(first.project, 1, other)
    d.source().load(d.source().list()[1].id)
    const file = first.docs.save()
    second.docs.load(file)
    assert.equal(second.docs.save(), file, key)
    const opened = device(key, second.project)
    for (const row of [d, opened]) {
      stepDefault(row)
      assert.deepEqual(row.read(), start, key)
    }
    first.close()
    second.close()
  }
  const studio = song(), steel = device('studio:steel', studio.project)
  // A file can hold only the levels of Studio sounds.
  const text = JSON.parse(studio.docs.save())
  assert.deepEqual(text.arrivals, { Steel: { audioSteel: steel.read().audioSteel } })
  for (const arrivals of [{}, [], { Nothing: {} }, { Steel: {} }, { Steel: { audioSteel: 400 } }, { Steel: { audioSteel: 20, audioBells: 3 } }, { Bells: { audioBells: 20 } }])
    assert.throws(() => studio.docs.load(JSON.stringify({ ...text, arrivals })), JSON.stringify(arrivals))
  steel.write({ audioSteel: 33 })
  steel.source().load(steel.source().list()[2].id)
  stepDefault(steel)
  assert.equal(steel.read().audioSteel, 33)
  studio.close()
})

test('User programs save, replace, rename and delete. Factory programs are locked', () => {
  const d = device('chain:orbitloom')
  const factory = d.source().list()
  d.source().load(factory[2].id)
  const kept = d.read()
  const mine = d.source().save('  Mine ')
  assert.deepEqual([mine.id, mine.name, mine.bank], ['user:Mine', 'Mine', 'User'])
  assert.deepEqual(names(d, 'User'), ['Mine'])
  d.source().load(factory[0].id)
  d.source().load(mine.id)
  assert.deepEqual(d.read(), kept)
  // The same name again keeps the newer settings.
  d.source().load(factory[1].id)
  d.source().save('MINE')
  assert.deepEqual(names(d, 'User'), ['MINE'])
  assert.deepEqual(now(d), ['MINE', false])
  // A rename follows the program on the device, with its edit.
  const [dial] = Object.keys(d.read()).filter(k => d.read()[k] === 0)
  d.write({ [dial]: 1 })
  assert.deepEqual(now(d), ['MINE', true])
  assert.equal(d.source().rename('user:MINE', 'Ours').id, 'user:Ours')
  assert.deepEqual(now(d), ['Ours', true])
  for (const change of [
    () => d.source().save(factory[1].name.toUpperCase()),
    () => d.source().rename('user:Ours', 'default'),
    () => d.source().rename(factory[1].id, 'Better'),
    () => d.source().remove(factory[1].id),
    () => d.source().rename('user:MINE', 'Again'),
    () => d.source().save('   '),
    () => d.source().save('x'.repeat(61)),
    () => d.source().load('user:MINE'),
  ]) assert.throws(change, error => error instanceof Error && /name|locked|gone/.test(error.message))
  assert.deepEqual(names(d, 'User'), ['Ours'])
  d.source().remove('user:Ours')
  assert.deepEqual(names(d, 'User'), [])
  // The settings stay. They only lost their name.
  assert.deepEqual(d.source().current(), { edited: false })
  stepProgram(d.source(), -1)
  assert.equal(now(d)[0], factory.at(-1).name)
})

test('one bank serves every track with that device, but each track knows its own program', () => {
  const project = new MusicProject()
  const d = device('chain:velocity', project)
  while (!project.tracks.midi.includes(2)) project.addMidiTrack()
  addDevice(project, 2, 'chain:velocity')
  const other = () => trackDevices(project, 2).find(d => d.entry.key === 'chain:velocity')
  d.write({ curve: 40 })
  d.source().save('Firm')
  assert.ok(programSource(other()).list().some(p => p.name === 'Firm'))
  assert.equal(programSource(other()).current().id, 'factory:Default')
  assert.equal(other().settings.read().curve, 0)
})

function historyOf(t, { project }) {
  const transport = new MusicTransport(project)
  const history = new MusicHistory(new MusicDocuments(project, transport))
  t.after(() => { history.close(); transport.close(); project.close() })
  return history
}

test('Undo and Redo name the Glassfin preset that was edited on each branch', t => {
  const d = device('chain:glassfin')
  d.source().load('factory:Shell light')
  const h = historyOf(t, d)
  d.write({ bloom: 65 })
  h.look()
  assert.deepEqual(now(d), ['Shell light', true])
  d.source().load('factory:Woven cane')
  assert.ok(h.look())
  d.write({ bloom: 66 })
  h.look()
  const woven = h.line.at
  assert.ok(h.undo())
  assert.deepEqual(now(d), ['Woven cane', false])
  assert.ok(h.undo())
  assert.equal(d.read().bloom, 65)
  assert.deepEqual(now(d), ['Shell light', true])
  assert.ok(h.redo())
  assert.deepEqual(now(d), ['Woven cane', false])
  assert.ok(h.undo())
  d.write({ bloom: 67 })
  h.look()
  assert.ok(h.go(woven))
  assert.deepEqual([d.read().bloom, ...now(d)], [66, 'Woven cane', true])
})

test('a preset choice alone adds no step and Undo leaves the User bank alone', t => {
  const d = device('chain:pitch')
  const h = historyOf(t, d)
  d.source().save('Unison')
  assert.equal(h.look(), false)
  assert.equal(h.size, 0)
  d.write({ semitones: 3 })
  h.look()
  d.source().load('factory:Fifth up')
  h.look()
  d.source().save('Fifth')
  const bank = names(d, 'User')
  assert.equal(h.look(), false)
  assert.equal(h.size, 2)
  assert.ok(h.undo())
  assert.deepEqual(now(d), ['Unison', true])
  assert.ok(h.undo())
  assert.deepEqual(now(d), ['Unison', false])
  assert.deepEqual(names(d, 'User'), bank)
})

test('branches can edit different presets that started with the same sound', t => {
  const d = device('chain:pitch')
  const h = historyOf(t, d)
  d.source().save('Unison')
  assert.equal(h.look(), false)
  d.write({ semitones: 3 })
  h.look()
  const first = h.line.at
  assert.ok(h.undo())
  d.source().load('factory:Default')
  assert.equal(h.look(), false)
  d.write({ semitones: 4 })
  h.look()
  const second = h.line.at
  assert.equal(h.size, 2)
  assert.ok(h.go(first))
  assert.deepEqual(now(d), ['Unison', true])
  assert.ok(h.go(second))
  assert.deepEqual(now(d), ['Default', true])
})

test('Undo of Open finds the edited presets on both a placement and a chain device', t => {
  const a = device('constellation:foreverfalls')
  const b = device('chain:glassfin', a.project)
  const transport = new MusicTransport(a.project)
  const docs = new MusicDocuments(a.project, transport)
  const h = new MusicHistory(docs)
  t.after(() => { h.close(); transport.close(); a.project.close() })
  for (const d of [a, b]) {
    d.source().load(d.source().list()[1].id)
    const [dial] = Object.entries(d.read()).find(([, value]) => typeof value === 'number' && value > 0)
    d.write({ [dial]: 0 })
  }
  const edited = [now(a), now(b)]
  assert.ok(edited.every(([name, changed]) => name && changed))
  docs.load(JSON.stringify({ ...JSON.parse(docs.save()), tempo: 134 }))
  assert.deepEqual([now(a), now(b)], [[undefined, false], [undefined, false]])
  assert.ok(h.undo())
  assert.deepEqual([now(a), now(b)], edited)
  assert.ok(h.redo())
  assert.deepEqual([now(a), now(b)], [[undefined, false], [undefined, false]])
})

test('the next device in the same place is not called an edit of the last one', () => {
  const d = device('chain:timing')
  d.write({ offsetMs: 20 })
  d.source().save('Late')
  d.write({ offsetMs: 21 })
  assert.deepEqual(now(d), ['Late', true])
  forgetPrograms(device('chain:pitch', d.project).find())
  assert.deepEqual(now(d), ['Late', true])
  forgetPrograms(d.find())
  assert.deepEqual(d.source().current(), { edited: false })
  d.write({ offsetMs: 20 })
  assert.deepEqual(now(d), ['Late', false])
})

test('Undo brings a placed device back with its edited preset, and a new one starts anew', t => {
  const key = 'constellation:foreverfalls'
  const d = device(key)
  assert.ok(d.find().programKey)
  const [, preset] = d.source().list()
  d.source().load(preset.id)
  const [dial] = Object.entries(d.read()).find(([, value]) => typeof value === 'number' && value > 0)
  d.write({ [dial]: 0 })
  assert.deepEqual(now(d), [preset.name, true])
  const transport = new MusicTransport(d.project)
  t.after(() => transport.close())
  undoOf(t, new MusicDocuments(d.project, transport), () => takeOff(d.find()))()
  assert.deepEqual(now(d), [preset.name, true])
  d.find().remove()
  assert.notDeepEqual(now(device(key, d.project)), [preset.name, true])
})

test('renaming a preset leaves another kind of device with a preset of that name alone', () => {
  const late = device('chain:timing')
  const high = device('chain:pitch', late.project)
  late.write({ offsetMs: 20 })
  high.write({ semitones: 5 })
  for (const d of [late, high]) d.source().save('Mine')
  high.write({ semitones: 6 })
  late.source().rename('user:Mine', 'Late')
  assert.deepEqual(now(late), ['Late', false])
  assert.deepEqual(now(high), ['Mine', true])
})

test('broken, blocked or full storage leaves the device playable and says what went wrong', () => {
  const d = device('chain:timing')
  const key = prefix + 'chain:timing'
  const good = JSON.stringify([{ name: 'Late', data: { offsetMs: 12 } }])
  const factory = names(d, 'Factory')
  for (const text of ['{', 'null', '{}', '[null]', good.replace('12', '"12"'), good.replace('12', '900'), good.replace('offsetMs', 'constructor'), good.replace('{"offsetMs":12}', '[]')]) {
    storage.items.set(key, text)
    assert.deepEqual(d.source().list().map(p => p.name), factory, text)
    assert.doesNotThrow(() => d.source().current())
    stepProgram(d.source(), 1)
    assert.throws(() => d.source().save('New'), /cannot be read/)
    assert.equal(storage.items.get(key), text)
  }
  storage.items.set(key, good)
  assert.deepEqual(names(d, 'User'), ['Late'])
  storage.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
  assert.throws(() => d.source().save('New'), /No room/)
  assert.throws(() => d.source().remove('user:Late'), /No room/)
  assert.deepEqual(names(d, 'User'), ['Late'])
  useStorage(undefined)
  assert.deepEqual(d.source().list().map(p => p.name), factory)
  d.source().load('factory:Default')
  assert.throws(() => d.source().save('New'), /cannot be read/)
})

test('a view follows its settings and its bank, in this tab and another, and lets go when it leaves', async () => {
  const d = device('chain:timing')
  const { sequence } = d.project
  let draws = 0
  const host = { addController(c) { this.controller = c }, requestUpdate() { draws++ } }
  const programs = new DevicePrograms(host, () => sequence)
  const drawn = () => { const seen = draws; draws = 0; return seen > 0 }
  const draw = () => { host.controller.hostUpdate(); const view = programs.view(d.find()); drawn(); return view }
  host.controller.hostConnected()
  assert.ok(drawn())
  let view = draw()
  assert.deepEqual(view.program, { id: 'factory:Default', name: 'Default', edited: false, notice: undefined })
  assert.deepEqual(view.actions.map(a => a.id), ['save'])
  assert.equal(view.programs, draw().programs, 'an unchanged bank keeps its identity')

  d.write({ offsetMs: 7 })
  assert.ok(drawn())
  assert.equal(draw().program.edited, true)
  let request
  await draw().act('save', { askProgram: async asked => { request = asked; return 'Seven' } })
  assert.ok(drawn())
  assert.equal(request.check('default').problem, 'A factory preset has this name.')
  assert.deepEqual(request.check('Other'), { action: 'Save', problem: undefined })
  assert.equal(request.check('seven').action, 'Replace')
  view = draw()
  assert.deepEqual([view.program.name, view.program.edited], ['Seven', false])
  assert.deepEqual(view.actions.map(a => a.id), ['save', 'rename', 'delete'])

  // Another tab writes the bank. Only its storage event arrives here.
  storage.items.set(prefix + 'chain:timing', JSON.stringify([{ name: 'Seven', data: { offsetMs: 7 } }, { name: 'Elsewhere', data: { offsetMs: 1 } }]))
  const { StorageEvent } = globalThis
  window.dispatchEvent(new StorageEvent('storage', { key: prefix + 'chain:pitch' }))
  assert.equal(drawn(), false)
  window.dispatchEvent(new StorageEvent('storage', { key: prefix + 'chain:timing' }))
  assert.ok(drawn())
  assert.deepEqual(draw().programs.map(p => p.name), [...names(d, 'Factory'), 'Seven', 'Elsewhere'])

  d.write({ offsetMs: 8 })
  view = draw()
  assert.deepEqual(view.actions.map(a => a.label), ['Save preset as…', 'Replace “Seven”', 'Rename “Seven”…', 'Delete “Seven”'])
  await view.act('replace')
  await draw().act('rename', { askProgram: async ({ value, check }) => {
    assert.equal(value, 'Seven')
    assert.equal(check('seven').problem, undefined)
    assert.ok(check('elsewhere').problem)
    return 'Eight'
  } })
  assert.deepEqual([draw().program.name, draw().program.edited], ['Eight', false])
  await draw().act('rename', { askProgram: async () => undefined })
  draw().step(1)
  assert.equal(draw().program.name, 'Elsewhere')
  draw().load('user:Eight')
  await draw().act('delete')
  assert.equal(draw().program.name, 'Custom')

  // A failure shows in the bar and never reaches the desk.
  storage.items.set(prefix + 'chain:timing', '{')
  await draw().act('save', { askProgram: async () => 'Lost' })
  assert.equal(draw().program.notice, 'Saved presets cannot be read.')
  draw().step(1)
  assert.equal(draw().program.notice, undefined)

  host.controller.hostDisconnected()
  d.write({ offsetMs: 9 })
  window.dispatchEvent(new StorageEvent('storage', { key: null }))
  assert.equal(drawn(), false)
  host.controller.hostConnected()
  draw()
  window.dispatchEvent(new StorageEvent('storage', { key: null }))
  assert.ok(drawn())
  host.controller.hostDisconnected()
})

test('the Equalizer goes back to the bands of its own strip', () => {
  const project = new MusicProject()
  const strip = project.addAudioTrack()
  const eq = bus => {
    const uid = stripDevices(project, bus).find(d => d.entry.key === 'strip:EQ')?.uid ?? addStripDevice(project, bus, 'strip:EQ')
    const find = () => stripDevices(project, bus).find(d => d.uid === uid)
    return { find, source: () => programSource(find()), read: () => find().settings.read(), write: patch => find().settings.write(patch) }
  }
  const [master, other] = ['Master', strip].map(eq)
  for (const [d, hz] of [[master, 740], [other, 900], [master, 740]]) {
    const start = d.read()
    assert.equal(start.audioEqCHz, hz)
    assert.deepEqual(now(d), ['Default', false])
    d.write({ audioEqCHz: 2000 })
    assert.deepEqual(now(d), ['Default', true])
    d.source().load('factory:Default')
    assert.deepEqual(d.read(), start)
  }
  // One bank for both, as "My EQs" in the mixer.
  master.source().save('Air')
  assert.deepEqual(names(other, 'User'), ['Air'])
})

test('the picker limits EQ+ presets to the selected circuit, including user settings', t => {
  const d = device('strip:EQ+:programEx')
  t.after(() => d.project.close())
  const source = d.source()
  const original = d.read()
  const key = 'strip:EQ+:programEx'
  const namesFor = model => programsFor(1, model, 'picker').map(p => p.name)
  assert.equal(original.lift, 0)
  assert.deepEqual(namesFor(key), ['Spillway EX'])
  source.load('factory:Spillway EX')
  assert.equal(d.read().lift, 7)
  source.save('My bass')
  source.load('factory:Albion EX')
  source.save('My desk')
  assert.deepEqual(namesFor(key), ['Spillway EX', 'My bass'])
  assert.deepEqual(namesFor('strip:EQ+:classicEx'), ['Albion EX', 'My desk'])
  assert.deepEqual(namesFor('strip:EQ+:master'), ['Cutting Room', 'Chest voice', 'Floorboard'])
  assert.deepEqual(programsFor(1, key), source.list())
  assert.deepEqual(programsFor(1, 'strip:EQ+', 'picker'), source.list())
  source.rename('user:My bass', 'New bass')
  assert.deepEqual(namesFor(key), ['Spillway EX', 'New bass'])
  source.load('user:New bass')
  assert.equal(d.read().model, 'programEx')
  assert.equal(d.read().lift, 7)
  d.write({ lift: 4 })
  assert.equal(source.current().id, 'user:New bass')
  d.write({ model: 'console', b: 2 })
  assert.equal(source.current().id, undefined, "a new circuit should not claim the previous circuit's preset")
})

test('invalid circuit dials cannot enter an EQ+ bank or overwrite it', t => {
  const d = device('strip:EQ+:programEx')
  t.after(() => d.project.close())
  const source = d.source()
  const key = prefix + 'strip:EQ+'
  const original = d.read()
  for (const invalid of [{ model: 'unknown' }, { bass: 61 }, { lift: 11 }, { bQ: 1 }]) {
    const text = JSON.stringify([{ name: 'Broken', data: { ...original, ...invalid } }])
    storage.items.set(key, text)
    assert.deepEqual(names(d, 'User'), [])
    assert.throws(() => source.save('New'), /cannot be read/)
    assert.equal(storage.items.get(key), text)
    assert.deepEqual(d.read(), original)
  }
  const legacy = { ...original }
  delete legacy.calibration
  storage.items.set(key, JSON.stringify([{ name: 'Old', data: legacy }]))
  source.load('user:Old')
  assert.equal(d.read().calibration, 0)
  assert.deepEqual(now(d), ['Old', false])
})

test('a guitar program keeps the mix, and one switch turns the device on', () => {
  const d = device('chain:amp')
  d.write({ audioAmpMix: 37, audioAmpMono: 1 })
  const list = d.source().list()
  for (const { id, name } of list.slice(1)) {
    d.source().load(id)
    assert.deepEqual([d.read().audioAmpMix, d.read().audioAmpMono], [37, 1], name)
    assert.deepEqual(now(d), [name, false])
  }
  // The amp also has a switch among its settings. The titlebar speaks for both.
  d.write({ audioAmpBypass: 1 })
  assert.equal(d.find().bypassed, true)
  d.source().load(list[0].id)
  assert.equal(d.find().bypassed, true, 'a program turned the amp on')
  assert.equal(d.read().audioAmpMix, 100)
  d.find().setBypassed(false)
  assert.equal(d.find().bypassed, false)
  assert.equal(d.read().audioAmpBypass, 0)
  d.find().setBypassed(true)
  assert.equal(d.find().bypassed, true)
  assert.equal(d.read().audioAmpBypass, 0)
})

// A factory sound and a user's sound may share a device, never its stored takes.
for (const [id, edits] of Object.entries({
  lockstep: { card1_0: 13, card8_1: 26 },
  foamreader: { Isaved: 1, IIsaved: 1 },
  onedrop: { Aroot: 6, Droot: 5 },
  forklight: { slot0_0: 18, slot31_0: 8 },
  roadbook: { card0_root: 54, card2_root: 59 },
  springheads: { stored1: 0, s4_a4: 39 },
  catchwater: { savedLength: 7, saved_seed: 89 },
  sunbreak: { fav0: 1, fav15: 2 },
  ricochet: { pos1_0: 8, vel2_0: 10 },
})) test(id + ' presets leave the memory slots alone', () => {
  const d = device('generator:' + id)
  const s = d.project.sequence
  d.source().save('My sound')
  const state = s.generator(1)
  const patch = { ...d.read(), ...state.patches[id], ...edits }
  s.setGenerator(1, { ...state, patches: { ...state.patches, [id]: patch } })
  for (const program of d.source().list()) {
    d.source().load(program.id)
    const after = s.generator(1).patches[id]
    for (const [key, value] of Object.entries(edits)) assert.equal(after[key], value, key + ' on ' + program.name)
  }
})

test('a Millrace program leaves the other take alone', () => {
  const d = device('generator:millrace')
  const { sequence } = d.project
  assert.equal(Object.keys(d.read()).some(key => /^other\.|hasCopy|side/.test(key)), false)
  const state = sequence.generator(1)
  const millrace = { ...state.patches.millrace, hasCopy: 1, 'other.key': 7 }
  sequence.setGenerator(1, { ...state, patches: { millrace } })
  const [, , program] = d.source().list()
  d.source().load(program.id)
  assert.deepEqual(now(d), [program.name, false])
  const patch = sequence.generator(1).patches.millrace
  assert.deepEqual([patch.hasCopy, patch['other.key']], [1, 7])
})

test('each project remembers its own programs, and the User bank is for all of them', () => {
  const a = device('chain:pitch'), b = device('chain:pitch')
  a.write({ semitones: 3 })
  a.source().save('Third')
  b.write({ semitones: 5 })
  assert.equal(now(b)[0], undefined, 'the other project says what is loaded here')
  assert.deepEqual(now(a), ['Third', false])
  b.source().load('user:Third')
  assert.deepEqual([b.read().semitones, ...now(b)], [3, 'Third', false])
  a.write({ semitones: 4 })
  assert.deepEqual([now(a), now(b)], [['Third', true], ['Third', false]])
  // A device that leaves one project says nothing about the other.
  forgetPrograms(a.find())
  b.write({ semitones: 6 })
  assert.deepEqual([now(a)[0], now(b)[0]], [undefined, 'Third'])
})

test('a song that is loaded or swapped back starts without the programs of the last one', t => {
  const { project, ...d } = device('chain:pitch')
  const transport = new MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  const songs = new MusicDocuments(project, transport)
  d.write({ semitones: 9 })
  const other = songs.save()
  d.source().load('factory:Fifth up')
  // Somebody can keep the presets of a device while the song changes.
  const kept = d.source()
  assert.equal(kept.current().id, 'factory:Fifth up')
  const { scene } = project
  songs.load(other)
  assert.notEqual(project.scene, scene)
  assert.equal(d.read().semitones, 9)
  assert.deepEqual(kept.current(), { edited: false })
  assert.deepEqual(d.source().current(), { edited: false })
  songs.revert()
  assert.deepEqual(now(d), ['Fifth up', false])
})

function legacyPX() {
  const project = new MusicProject()
  project.addMidiTrack()
  project.sequence.setGenerator(1, { active: null, patches: {}, px: true })
  return device('px', project)
}

test('Legacy PX factory patterns have distinct parts on a 16-step bar and fill all 24 steps', t => {
  const d = legacyPX()
  t.after(() => d.project.close())
  const s = d.project.sequence
  const bank = d.source()
  const empty = d.read()
  const [initial, ...presets] = bank.list()
  assert.equal(initial.id, 'factory:Default')
  assert.deepEqual(programsFor(1, 'px').map(row => row.id), ['factory:Default'])
  s.clock(120, 16)
  const families = new Map()
  const parts = new Set()
  for (const { id, name, tags, family, velocities } of presets) {
    assert.ok(name.startsWith(family + ' · '), name)
    families.set(family, (families.get(family) ?? 0) + 1)
    bank.load(id)
    assert.deepEqual(bank.current(), { id, edited: false })
    const { steps, baseNote, durationMs } = s.notePattern(1)
    assert.equal(steps.length, 24)
    assert.deepEqual(velocities, steps.map(step => step.velocity), name)
    assert.equal(durationMs, 0)
    const hits = steps.slice(0, 16).filter(step => step.velocity)
    const attacks = s.messages().filter(event => event.bytes[0] === 144)
    const expected = steps.slice(0, 16).flatMap((step, i) => step.velocity
      ? [[i * 125 + (step.delayMs ?? 0), baseNote + step.note - 60, step.velocity]] : [])
    assert.deepEqual(attacks.map(({ seconds, bytes }) => [Math.round(seconds * 1000), ...bytes.slice(1)]), expected, name)
    assert.ok(new Set(hits.map(step => step.velocity)).size > 1, name)
    assert.ok(steps.slice(0, 4).some(step => step.velocity), name)
    if (tags.includes('sparse')) assert.ok(hits.length <= 10, name)
    if (tags.includes('busy')) assert.ok(hits.length >= 15, name)
    for (const step of steps.filter(step => step.velocity)) {
      const pitch = baseNote + step.note - 60
      assert.ok(pitch >= 0 && pitch <= 127, name)
      if (family === 'Beats' || family === 'Percussion') assert.ok(pitch >= 36 && pitch <= 51, name)
    }
    // Transposition, velocity or gate alone cannot make a new part.
    const shape = steps.slice(0, 16).map(step => step.velocity ? step.note - hits[0].note : '.').join(' ')
    assert.ok(!parts.has(shape), name)
    parts.add(shape)
  }
  assert.deepEqual(Object.fromEntries(families), { Beats: 40, Bass: 40, Arps: 40, Lead: 40, Percussion: 40, Ambient: 40 })
  bank.load(initial.id)
  assert.deepEqual(d.read(), empty)
})

test('Legacy PX recalls only the edited slot and keeps the running part through save and reload', t => {
  const d = legacyPX()
  const { project } = d
  const s = project.sequence
  const transport = new MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  const docs = new MusicDocuments(project, transport)
  project.addMidiTrack()
  project.tune({ audioSwing: 20 })
  s.clock(100, 12)
  s.setStep(1, 1, { note: 63, velocity: 76, gate: 80 })
  s.setStep(2, 5, { note: 67, velocity: 98 })
  s.setTrack(1, { transpose: 3, velocityScale: 80 })
  s.setTrackDelay(1, 12)
  const before = docs.save()
  const running = s.messages()
  const other = s.notePattern(2)
  const automation = s.pattern(1)
  const route = s.track(1)
  holdPattern(s, 1, 16)
  d.source().load('factory:Bass · Keel weight')
  const bass = s.notePattern(1, 16)
  assert.equal(bass.baseNote, 36)
  assert.deepEqual(bass.steps[0], { note: 60, velocity: 112, gate: 91, time: 5 })
  assert.deepEqual(bass.steps[16], bass.steps[0])
  assert.equal(s.playingSlot(1), 1)
  assert.deepEqual(s.messages(), running)
  assert.deepEqual(s.notePattern(2), other)
  assert.deepEqual(s.pattern(1), automation)
  assert.deepEqual(s.track(1), route)
  assert.deepEqual([s.tempo, s.length, project.settings.audioSwing, s.trackDelay(1)], [100, 12, 20, 12])
  assert.equal(transport.playing, false)
  const saved = docs.save()
  s.launch(1, 16)
  const first = s.messages().find(event => event.bytes[0] === 144)
  assert.deepEqual(first.bytes, [144, 39, 90])
  assert.equal(first.seconds, .012)
  docs.load(before)
  assert.equal(s.occupied(1, 16), false)
  assert.deepEqual(s.messages(), running)
  docs.load(saved)
  assert.deepEqual(s.messages(), running)
  assert.deepEqual(s.notePattern(1, 16), bass)
  holdPattern(s, 1, 16)
  assert.deepEqual(now(d), ['Bass · Keel weight', false])
  d.write({ velocity1: 57 })
  assert.deepEqual(now(d), ['Bass · Keel weight', true])
  d.source().save('My bass')
  d.source().load('factory:Bass · Keel weight')
  assert.deepEqual(s.notePattern(1, 16), bass)
  d.source().load('user:My bass')
  assert.equal(d.read().velocity1, 57)
})

test('saving a PX preset keeps the pattern being named when another one launches', async () => {
  const d = legacyPX()
  const { sequence } = d.project
  const host = { addController(controller) { this.controller = controller }, requestUpdate() {} }
  const programs = new DevicePrograms(host)
  sequence.setStep(1, 1, { note: 63, velocity: 90 }, 1)
  sequence.setStep(1, 1, { note: 71, velocity: 90 }, 2)
  const first = d.read()
  await programs.view(d.find()).act('save', {
    askProgram: async () => { sequence.launch(1, 2); return 'First' },
  })
  assert.equal(sequence.playingSlot(1), 2)
  assert.notEqual(now(d)[0], 'First')
  d.source().load(d.source().list().find(row => row.name === 'First').id)
  assert.deepEqual(d.read(), first)
})

test('a bank that leaves the view stops redrawing the host', () => {
  const d = device('chain:timing')
  let draws = 0
  const host = { addController(controller) { this.controller = controller }, requestUpdate() { draws++ } }
  const programs = new DevicePrograms(host)
  host.controller.hostConnected()
  host.controller.hostUpdate()
  programs.view(d.find())
  host.controller.hostUpdated?.()
  host.controller.hostUpdate()
  host.controller.hostUpdated?.()
  draws = 0
  d.source().save('Gone')
  host.controller.hostDisconnected()
  assert.equal(draws, 0)
})

test('a replacement track never shows the old track’s preset error', async () => {
  const d = device('chain:pitch')
  const programs = new DevicePrograms({ addController() {}, requestUpdate() {} })
  programs.hostConnected()
  storage.items.set(prefix + 'chain:pitch', '{')
  await programs.view(d.find()).act('save', { askProgram: async () => 'Lost' })
  assert.ok(programs.view(d.find()).program.notice)
  storage.items.clear()
  d.project.removeMidiTrack(1)
  d.project.addMidiTrack()
  const next = device('chain:pitch', d.project)
  programs.hostUpdate()
  const view = programs.view(next.find())
  programs.hostUpdated()
  programs.hostDisconnected()
  assert.equal(view.program.notice, undefined)
})

test('a name that somebody is typing, and a message, do not move on to the next song', async t => {
  const { project, ...d } = device('chain:pitch')
  const transport = new MusicTransport(project)
  const host = { addController(controller) { this.controller = controller }, requestUpdate() {} }
  const programs = new DevicePrograms(host)
  t.after(() => { transport.close(); project.close() })
  const songs = new MusicDocuments(project, transport)
  d.write({ semitones: 9 })
  const other = songs.save()
  d.write({ semitones: 2 })
  host.controller.hostConnected()
  await programs.view(d.find()).act('save', { askProgram: async () => { songs.load(other); return 'Second' } })
  assert.deepEqual(names(d, 'User'), [])
  await programs.view(d.find()).act('save', { askProgram: async () => 'Ninth' })
  assert.deepEqual(now(d), ['Ninth', false])
  await programs.view(d.find()).act('rename', { askProgram: async () => { songs.revert(); return 'Tenth' } })
  assert.deepEqual(names(d, 'User'), ['Ninth'])

  storage.items.set(prefix + 'chain:pitch', '{')
  await programs.view(d.find()).act('save', { askProgram: async () => 'Lost' })
  assert.equal(programs.view(d.find()).program.notice, 'Saved presets cannot be read.')
  songs.revert()
  assert.equal(programs.view(d.find()).program.notice, undefined)
  host.controller.hostDisconnected()
})

test('nobody outside can change a preset', () => {
  const change = object => { try { object.semitones = 8; object.name = 'Mine' } catch { /* Frozen is fine. */ } }
  const d = device('chain:pitch')
  d.write({ semitones: 5 })
  d.source().save('Fourth')
  for (const bank of [() => d.source().list(), () => d.find().settings.factory, () => programsFor(1, 'chain:pitch')]) {
    const before = structuredClone(bank())
    for (const row of bank()) {
      for (const part of [row, row.patch ?? {}]) change(part)
      try { row.tags.push('mine') } catch { /* The same. */ }
    }
    try { bank().length = 0 } catch { /* The same. */ }
    assert.deepEqual(structuredClone(bank()), before)
  }
  const other = device('chain:pitch')
  other.source().load('factory:Default')
  assert.deepEqual(other.read(), { semitones: 0 })
  other.source().load('user:Fourth')
  assert.deepEqual(other.read(), { semitones: 5 })
  // The settings of a device can hold lists and objects as well.
  const spoil = value => {
    if (!value || typeof value !== 'object') return
    for (const key of Object.keys(value)) {
      spoil(value[key])
      try { value[key] = null } catch { /* The same. */ }
    }
  }
  for (const key of ['studio:agate', 'strip:Avenue', 'strip:EQ', 'constellation:trailglass', 'chain:legowelt', 'chain:amp']) {
    const deep = device(key)
    const { factory } = deep.find().settings
    const text = JSON.stringify(factory)
    spoil(factory)
    assert.equal(JSON.stringify(deep.find().settings.factory), text, key)
  }
})

test('preset edits follow undo but never a new track with the same number', t => {
  const d = device('chain:timing')
  d.write({ offsetMs: 20 })
  d.source().save('Late')
  d.write({ offsetMs: 21 })
  const { project } = d
  const transport = new MusicTransport(project)
  const history = new MusicHistory(new MusicDocuments(project, transport))
  t.after(() => { history.close(); transport.close() })
  project.removeMidiTrack(1)
  assert.ok(history.undo())
  assert.deepEqual(now(d), ['Late', true])
  project.removeMidiTrack(1)
  project.addMidiTrack()
  const replacement = device('chain:timing', project)
  replacement.write({ offsetMs: 22 })
  assert.deepEqual(replacement.source().current(), { edited: false })
})

test('Pitch Pool holds stay out of Save, history, the device settings and User programs', () => {
  const d = device('generator:pitchpool')
  const s = d.project.sequence
  const transport = new MusicTransport(d.project)
  const docs = new MusicDocuments(d.project, transport)
  const history = new MusicHistory(docs)
  try {
    const dry = s.score(1).notes
    const release = s.holdGenerator(1, 'pitchpool', { hush: 1, twice: 1 })
    assert.deepEqual(s.score(1).notes, [])
    const song = docs.save()
    const program = d.source().save('While held')
    history.look()
    for (const key of ['hush', 'twice']) {
      assert.equal(d.read()[key], undefined)
      assert.equal(JSON.parse(song).tracks[0].generator.patches.pitchpool[key], 0)
      assert.equal(docs.historySong().tracks[0].generator.patches.pitchpool[key], 0)
    }
    release()
    assert.deepEqual(s.score(1).notes, dry)
    d.source().load(program.id)
    assert.deepEqual(s.score(1).notes, dry)
    // Reopening an identical song is intentionally a no-op. Replace a changed song.
    s.setTrack(1, { transpose: 1 })
    const stale = s.holdGenerator(1, 'pitchpool', { hush: 1 })
    docs.load(song)
    assert.deepEqual(s.score(1).notes, dry)
    stale()
  } finally {
    history.close()
    transport.close()
    d.project.close()
  }
})

test('Two tides recalls its bass figure through the factory picker while preserving a user catch', () => {
  const d = device('generator:catchwater')
  const s = d.project.sequence
  const factory = d.source().list().find(row => row.name === 'Two tides')
  for (const savedLength of [16, 7]) {
    const current = s.generator(1)
    Object.assign(current.patches.catchwater, { savedLength, saved_seed: 89 })
    s.setGenerator(1, current)
    d.source().load(factory.id)
    const patch = s.generator(1).patches.catchwater
    assert.equal(patch.savedLength, savedLength)
    assert.equal(patch.saved_seed, 89)
    assert.equal(patch.memorySource, 1)
    const notes = s.score(1).notes
    assert.equal(notes.length, 14)
    assert.equal(notes[0].note, 45)
    assert.deepEqual(now(d), ['Two tides', false])
  }
})

test('Song summary counts the fourth Jungle Gym page and the first lap of delayed track input', () => {
  const d = device('generator:junglegym')
  const transport = new MusicTransport(d.project)
  const docs = new MusicDocuments(d.project, transport)
  const s = d.project.sequence
  try {
    const state = s.generator(1)
    const patch = state.patches.junglegym
    for (const key of Object.keys(patch)) if (key.startsWith('hit')) patch[key] = -1
    patch.hit0_48 = 100
    s.setGenerator(1, state)
    assert.equal(docs.describe().hits[0], 1)
    s.setGenerator(1, { active: 'notemotel', patches: {} })
    const next = s.generator(1)
    next.patches.notemotel.stepSource = 1
    s.setGenerator(1, next)
    s.setStep(1, 16, { note: 60, velocity: 100, delayMs: 150 })
    assert.equal(docs.describe().hits[0], 0)
  } finally {
    transport.close()
    d.project.close()
  }
})

test('Music recalls each new strip sound on a muted insert without changing its power', t => {
  for (const [effect, names] of [
    ['Avenue', ['Felt hammer', 'Paper cone', 'Ribbon pair']],
    ['MISTBANK', ['Brush booth', 'Lead in marble', 'Lantern choir', 'After the bow']],
    ['SPACEDUB', ['Blue stairwell', 'Machine · Far beacon']],
    ['AUDIOWARMER', ['Round kick', 'Cello grain']],
    ['EQ+', ['Chest voice', 'Floorboard']],
  ]) {
    const project = new MusicProject()
    t.after(() => project.close())
    const uid = addStripDevice(project, 'Master', 'strip:' + effect)
    const row = () => stripDevices(project, 'Master').find(device => device.uid === uid)
    row().setBypassed(true)
    for (const name of [...names, ...names.slice().reverse()]) {
      const { patch } = row().settings.factory.find(program => program.name === name)
      programSource(row()).load('factory:' + name)
      const recalled = row().settings.read()
      for (const [key, value] of Object.entries(patch)) assert.equal(recalled[key], value, name + ' ' + key)
      assert.ok(row().bypassed, name)
    }
  }
})

test('Tape recalls cassette and reel programs on one Master insert and restores cassette edits from a song', t => {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  const docs = new MusicDocuments(project, transport)
  addStripDevice(project, 'Master', 'strip:Tape')
  const row = () => stripDevices(project, 'Master').find(d => d.entry.key === 'strip:Tape')
  assert.equal(row().entry.title, 'TAPELORD')
  const programs = programSource(row())
  const cassette = programs.list().filter(p => p.bank === 'Factory' && p.name.startsWith('Cassette · '))
  assert.equal(cassette.length, 19)
  for (const { id } of cassette) {
    programs.load(id)
    assert.ok(project.settings.audioTapeMachine >= 7)
    assert.deepEqual(programs.current(), { id, edited: false })
  }
  programs.load('factory:Cassette · Metal master')
  row().settings.write({ audioTapeShellLift: .48, audioTapeShellRate: 1 })
  const saved = docs.save()
  programs.load('factory:Valve reel')
  assert.equal(project.settings.audioTapeMachine, 0)
  docs.load(saved)
  assert.equal(row().entry.title, 'TAPELORD')
  assert.ok(project.settings.effectChains.Master.includes('Tape'))
  assert.equal(row().settings.read().audioTapeShellStock, 4)
  assert.equal(project.settings.audioTapeShellLift, .48)
  assert.equal(project.settings.audioTapeShellRate, 1)
  assert.equal(project.settings.audioTapeMachine, 7)
})

test('two Tape inserts keep their own recorder, stock and calibration when swapped and reopened', t => {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  t.after(() => { transport.close(); project.close() })
  const docs = new MusicDocuments(project, transport)
  const first = addStripDevice(project, 'Master', 'strip:Tape')
  const second = addStripDevice(project, 'Master', 'strip:Tape')
  const row = id => stripDevices(project, 'Master').find(d => d.uid === id)
  programSource(row(first)).load('factory:Cassette · Metal master')
  programSource(row(second)).load('factory:Cassette · Fast four')
  row(second).settings.write({ audioTapeShellLift: .35 })
  row(second).moveTo(0)
  const saved = docs.save()
  programSource(row(first)).load('factory:Valve reel')
  assert.equal(row(first).settings.read().audioTapeMachine, 0)
  assert.equal(row(second).settings.read().audioTapeMachine, 10)
  docs.load(saved)
  assert.deepEqual(stripDevices(project, 'Master').map(d => d.uid), [second, first])
  const read = id => {
    const s = row(id).settings.read()
    return [s.audioTapeMachine, s.audioTapeShellStock, s.audioTapeShellLift]
  }
  assert.deepEqual(read(first), [7, 4, 0])
  assert.deepEqual(read(second), [10, 3, .35])
})

test('Save as can replace a user program even when the factory later adds its name', async t => {
  const project = new MusicProject()
  t.after(() => project.close())
  const key = 'strip:Avenue'
  const uid = addStripDevice(project, 'Master', key)
  const row = stripDevices(project, 'Master').find(d => d.uid === uid)
  storage.items.set(prefix + key, JSON.stringify([{ name: 'Felt hammer', data: row.settings.read() }]))
  const host = { addController(c) { this.controller = c }, requestUpdate() {} }
  const programs = new DevicePrograms(host, () => project.sequence)
  host.controller.hostConnected()
  host.controller.hostUpdate()
  const source = programSource(row)
  source.load('factory:Paper cone')
  const changed = row.settings.read()
  await programs.view(row).act('save', { askProgram: async ({ check }) => {
    assert.equal(check('Default').problem, 'A factory preset has this name.')
    assert.deepEqual(check('Felt hammer'), { action: 'Replace', problem: undefined })
    return 'Felt hammer'
  } })
  source.load('factory:Felt hammer')
  assert.notDeepEqual(row.settings.read(), changed)
  source.load('user:Felt hammer')
  host.controller.hostDisconnected()
  assert.deepEqual(row.settings.read(), changed)
})

test('guitar user programs recall the full tube settings and factory presets keep them in place', () => {
  for (const title of ['Amp', 'Pedal']) {
    const key = `chain:${title.toLowerCase()}`
    const d = device(key)
    const quality = `audio${title}Quality`
    const recovery = `audio${title}Recovery`
    const mix = `audio${title}Mix`
    assert.equal(d.read()[quality], 0)
    const models = title === 'Amp' ? { audioAmpInput: 1, audioAmpOutputModel: 1 } : {}
    d.write({ [quality]: 2, [recovery]: 73, [mix]: 29, ...models })
    d.source().save('Driven')
    const levels = () => [d.read()[quality], d.read()[recovery], d.read()[mix]]
    const modes = value => {
      for (const field of Object.keys(models)) assert.equal(d.read()[field], value, field)
    }
    d.source().load(d.source().list()[1].id)
    assert.deepEqual(levels(), [2, 73, 29])
    modes(1)
    d.write({ [quality]: 1, [recovery]: 35, [mix]: 50 })
    assert.deepEqual(levels(), [1, 35, 50])
    d.source().load('user:Driven')
    assert.deepEqual(levels(), [2, 73, 29])
    modes(1)
    d.source().load('factory:Default')
    assert.deepEqual(levels(), [0, 0, 100])
    modes(0)
  }
})
