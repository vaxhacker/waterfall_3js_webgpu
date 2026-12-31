import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MusicProject, trackDevices, stripDevices, addDevice, addStripDevice, programSource, stepProgram, forgetPrograms, DevicePrograms, prefix, useStorage, storage, device, now, names,
} from './midi/programs.mjs'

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

test('another song brings its own settings, so the old program is not called edited', () => {
  const d = device('chain:timing')
  d.write({ offsetMs: 20 })
  d.source().save('Late')
  d.write({ offsetMs: 21 })
  assert.deepEqual(now(d), ['Late', true])
  forgetPrograms('1:chain:pitch')
  assert.deepEqual(now(d), ['Late', true])
  forgetPrograms(d.find().uid)
  assert.deepEqual(d.source().current(), { edited: false })
  d.write({ offsetMs: 20 })
  assert.deepEqual(now(d), ['Late', false])
  forgetPrograms()
  d.write({ offsetMs: 21 })
  assert.deepEqual(d.source().current(), { edited: false })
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

test('a guitar program keeps the mix, and one switch turns the device on', () => {
  const d = device('chain:amp')
  d.write({ audioAmpMix: 37, audioAmpMono: 1 })
  const list = d.source().list()
  for (const { id, name } of list.slice(1)) {
    d.source().load(id)
    assert.deepEqual([d.read().audioAmpMix, d.read().audioAmpMono], [37, 1], name)
    assert.deepEqual(now(d), [name, false])
  }
  // A song from before the titlebar can have the amp's own switch off.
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

test('a Millrace program leaves the other take alone and can be undone', () => {
  const d = device('generator:millrace')
  const stored = () => d.project.sequence.generator(1).patches.millrace
  assert.equal(Object.keys(d.read()).some(key => /^(undo|other)\.|canUndo|hasCopy|side/.test(key)), false)
  d.write({ key: 7 })
  const before = d.read()
  const [, , program] = d.source().list()
  d.source().load(program.id)
  assert.deepEqual(now(d), [program.name, false])
  const patch = stored()
  assert.equal(patch.canUndo, 1)
  for (const [key, value] of Object.entries(before)) assert.equal(patch['undo.' + key], value, key)
  assert.equal(patch.hasCopy, 0)
})
