import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, test } from 'node:test'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
const { outputFiles } = await build({
  stdin: {
    contents: ['project', 'track-devices', 'programs'].map(name => "export * from '@waterfallmusic/sdk/" + name + "'").join('\n'),
    resolveDir: resolve('examples/mixer'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'empty' },
})
const {
  MusicProject, catalog, trackDevices, addDevice, programSource, stepProgram, forgetPrograms, DevicePrograms,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const prefix = 'waterfallmusic.presets.v1.'
const memory = () => {
  const items = new Map()
  return {
    items,
    getItem: key => items.get(key) ?? null,
    setItem: (key, text) => { items.set(key, String(text)) },
  }
}
// Only the parts of a window that the preset library listens to.
globalThis.window = new EventTarget()
globalThis.StorageEvent ??= class extends Event {
  constructor(type, { key = null } = {}) { super(type); this.key = key }
}
const useStorage = storage => Object.defineProperty(globalThis, 'localStorage', {
  configurable: true, get: () => { if (storage) return storage; throw new DOMException('Blocked', 'SecurityError') },
})
let storage
beforeEach(() => {
  forgetPrograms()
  storage = memory()
  useStorage(storage)
})

function device(key, project = new MusicProject()) {
  while (!project.tracks.midi.includes(1)) project.addMidiTrack()
  const on = trackDevices(project, 1).find(d => d.entry.key === key)
  const uid = on?.uid ?? addDevice(project, 1, key)
  const find = () => trackDevices(project, 1).find(d => d.uid === uid)
  return { project, find, source: () => programSource(find()), read: () => find().settings.read(), write: patch => find().settings.write(patch) }
}
const now = ({ source }) => {
  const list = source().list(), { id, edited } = source().current()
  return [list.find(p => p.id === id)?.name, edited]
}
const names = ({ source }, bank) => source().list().filter(p => p.bank === bank).map(p => p.name)

test('every device on a track starts on Default, and each factory program loads exactly and can be found again', () => {
  let programs = 0
  for (const { key, title, offTrack } of catalog()) {
    if (offTrack) continue
    const d = device(key)
    if (!d.find().settings) {
      assert.equal(d.source(), undefined, title)
      continue
    }
    const initial = d.read()
    const list = d.source().list()
    assert.equal(list[0].name, 'Default', title)
    assert.equal(new Set(list.map(p => p.id)).size, list.length, title + ' repeats a program')
    // One device can be in the list several times, each with another model to start on.
    const { edited, id: first } = d.source().current()
    assert.equal(edited, false, title)
    if (d.find().entry.key === key) assert.equal(first, list[0].id, title)
    for (const { id, name, bank } of list.toReversed()) {
      assert.equal(bank, 'Factory')
      d.source().load(id)
      assert.deepEqual(d.source().current(), { id, edited: false }, title + ' · ' + name)
      programs++
    }
    forgetPrograms(d.find().uid)
    // Whatever was loaded before, Default goes all the way back. It may leave a mixer level alone.
    const { factory } = d.find().settings
    const start = factory.find(({ name }) => name === 'Default')?.patch ?? initial
    for (const [field, value] of Object.entries(start)) assert.deepEqual(d.read()[field], value, title + ' · ' + field)
  }
  assert.ok(programs > 300, programs + ' programs')
})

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
