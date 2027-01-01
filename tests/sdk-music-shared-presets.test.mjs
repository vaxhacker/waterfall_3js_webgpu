import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { policy } from '../build/sdk-check.mjs'
import { browserTest, ownElements } from './midi/shared-process.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/waterfall-core/sdk'), manifest('packages/waterfall-core/src'))
const { outputFiles } = await build({
  stdin: {
    contents: [
      "export * from '@waterfallmusic/sdk/programs'",
      // WaterfallSim's side of the banks that both apps use.
      "export { AppPresetLibrary, libraries } from '@waterfallsim/studio/ui/app-presets'",
      "export { availableEffects } from '@waterfallsim/studio/scene/effect-chains'",
      "export { bindingDefault, deviceKeys, eqFields, insertOwners, insertPatch } from '@waterfallsim/studio/scene/insert-design'",
      "export { instruments, instrumentIds } from '@waterfallsim/studio/ui/instrument-catalog'",
      "export { defaults } from '@waterfallsim/studio/scene/settings'",
    ].join('\n'),
    resolveDir: resolve('packages/waterfall-core/music'),
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true, write: false, platform: 'node', format: 'esm', banner: ownElements, loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'empty' },
})
const {
  programSource, DevicePrograms,
  AppPresetLibrary, libraries, availableEffects, bindingDefault, deviceKeys, eqFields, insertOwners, insertPatch, instruments, instrumentIds, defaults,
} = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const prefix = 'waterfallmusic.presets.v1.'
let storage
const test = browserTest(fresh => {
  storage = fresh
})

const now = ({ source }) => {
  const list = source().list(), { id, edited } = source().current()
  return [list.find(p => p.id === id)?.name, edited]
}
const names = ({ source }, bank) => source().list().filter(p => p.bank === bank).map(p => p.name)

// Stand-ins for the effects and sounds of WaterfallSim, over plain objects.
const recipes = {
  'strip:EQ+': [{ name: 'Empty', patch: { board: null } }],
  'strip:AUDIOWARMER': [
    { name: 'Bath', patch: { audioWarmDrive: 3, audioWarmBypass: 0 } },
    { name: 'Boiler', patch: { audioWarmDrive: 9 } },
  ],
}
/** A device in the shape of the contract, over a plain object. */
function fake(key, state) {
  // The factory list of a device is the same on every track.
  const factory = recipes[key] ?? []
  const settings = {
    factory,
    read: () => ({ ...state }),
    write(patch) {
      for (const field of Object.keys(patch)) if (!Object.hasOwn(state, field)) throw RangeError('No ' + field)
      Object.assign(state, patch)
    },
  }
  const device = { uid: '3:' + key, entry: { key, title: key }, channel: 3, bypassed: false, project: { scene: {} }, settings }
  return { state, find: () => device, source: () => programSource(device), read: settings.read, write: settings.write }
}
/** The dials of an effect on an audio strip, by the names every strip shares. */
function dialsOf(effect) {
  const strip = deviceKeys('Falls')
  const fields = [...insertOwners.values()].filter(owner => owner.id === 'Falls' && owner.device === effect).map(owner => owner.key)
  return Object.fromEntries(fields.map(field => [field, bindingDefault(strip[field])]))
}
const board = { id: 'tone-board', on: true, values: { boost: 4, air: null }, label: 'Bright', stages: [1, { trim: -2 }] }

test('every effect of an audio strip has the same presets, also when it holds more than numbers', () => {
  const effects = availableEffects('Falls')
  assert.equal(effects.length, 23)
  for (const effect of effects) {
    const dials = dialsOf(effect)
    const [dial] = Object.keys(dials).filter(key => !/Bypass$/.test(key))
    const d = fake('strip:' + effect, { ...dials, board: null })
    const start = d.read()
    const [first] = d.source().list()
    assert.equal(first.name, dial ? 'Default' : 'Empty', effect)
    assert.deepEqual(d.source().current(), { id: first.id, edited: false }, effect)
    d.write({ board: structuredClone(board) })
    const mine = d.source().save('Mine')
    d.source().load(first.id)
    if (dial) d.write({ board: null })
    assert.deepEqual(d.read(), start, effect)
    d.source().load(mine.id)
    assert.deepEqual(d.read(), { ...start, board }, effect)
    // The device owns what it was given. Playing with it cannot reach the bank.
    d.state.board.stages[1].trim = 5
    assert.deepEqual(d.source().current(), { id: mine.id, edited: true }, effect)
    d.source().load(mine.id)
    assert.deepEqual([d.source().current(), d.state.board.stages[1].trim], [{ id: mine.id, edited: false }, -2], effect)
    d.write({ board: { ...structuredClone(board), label: 'Dark' } })
    assert.equal(d.source().current().edited, true, effect)
    // The same board with its fields in another order is the same board.
    d.write({ board: Object.fromEntries(Object.entries(structuredClone(board)).reverse()) })
    assert.equal(d.source().current().edited, false, effect)
  }
})

test('a strip program leaves the power and the dials it does not list alone', () => {
  const d = fake('strip:AUDIOWARMER', dialsOf('AUDIOWARMER'))
  assert.deepEqual(names(d, 'Factory'), ['Default', 'Bath', 'Boiler'])
  assert.deepEqual(now(d), ['Default', false])
  d.write({ audioWarmMix: 40, audioWarmBypass: 1 })
  assert.deepEqual(now(d), ['Default', true])
  d.source().load('factory:Bath')
  assert.deepEqual([d.state.audioWarmDrive, d.state.audioWarmMix, d.state.audioWarmBypass], [3, 40, 1])
  assert.deepEqual(now(d), ['Bath', false])
  d.write({ audioWarmBypass: 0 })
  assert.deepEqual(now(d), ['Bath', false])
  // One dial of another program is not enough to change the name.
  d.write({ audioWarmDrive: 9 })
  assert.deepEqual(now(d), ['Bath', true])
  d.source().save('Mine')
  const [{ data }] = JSON.parse(storage.items.get(prefix + 'strip:AUDIOWARMER'))
  assert.equal(data.audioWarmMix, 40)
  assert.ok(!('audioWarmBypass' in data))
  // A dial out of range means a damaged bank, not a loud surprise.
  storage.items.set(prefix + 'strip:AUDIOWARMER', JSON.stringify([{ name: 'Loud', data: { ...data, audioWarmDrive: 1e6 } }]))
  assert.deepEqual(names(d, 'User'), [])
})

test('the Equalizer shares "My EQs" with WaterfallSim, both ways', () => {
  const eqs = new AppPresetLibrary('mixer', undefined, { id: 'EQ', keys: eqFields })
  const falls = { ...defaults, audioMixFallsBass: 7.04, audioFxFallsEqEngine: 4, audioMixFallsBypass: 1 }
  eqs.save('Mist', { patch: insertPatch(eqFields, 'Falls', 'Master', falls) })
  const d = fake('strip:EQ', { ...dialsOf('EQ'), board: null })
  assert.deepEqual(names(d, 'User'), ['Mist'])
  d.source().load('user:Mist')
  assert.deepEqual([d.state.audioEqAGain, d.state.audioEqEngine, d.state.audioEqBypass], [7.04, 4, 0])
  assert.deepEqual(now(d), ['Mist', false])

  let here = 0, there = 0
  const host = { addController() {}, requestUpdate() { here++ } }
  const programs = new DevicePrograms(host)
  programs.hostConnected()
  programs.view(d.find())
  const stop = eqs.watch(() => { there++ })
  here = there = 0
  d.write({ audioEqAGain: -3, board: structuredClone(board) })
  d.source().save('Fog')
  assert.ok(here && there, 'both apps hear about it')
  assert.deepEqual([...storage.items.keys()], [eqs.storageKey])
  assert.deepEqual(eqs.saved().map(row => row.name), ['Fog', 'Mist'])
  const drone = insertPatch(eqFields, 'Master', 'Drone', eqs.saved()[0].recall(defaults))
  assert.equal(drone[deviceKeys('Drone').audioEqAGain], -3)
  assert.ok(!('board' in eqs.saved()[0].patch))
  assert.equal(JSON.parse(eqs.exportDeviceBank()).presets.length, 2)

  // WaterfallSim edits the bank. The board it does not know stays with its preset.
  here = 0
  eqs.rename('Fog', 'Low fog')
  eqs.save('Rain', { patch: { audioEqAGain: 2 } })
  assert.ok(here)
  assert.deepEqual(names(d, 'User'), ['Rain', 'Low fog', 'Mist'])
  d.write({ board: null })
  d.source().load('user:Low fog')
  assert.deepEqual([d.state.audioEqAGain, d.state.board], [-3, board])
  // A preset with one dial sets that dial.
  d.source().load('user:Rain')
  assert.deepEqual([d.state.audioEqAGain, d.state.audioEqEngine, d.state.board], [2, 4, board])
  // Replacing Mist from here keeps the power that WaterfallSim saved with it.
  d.source().save('Mist')
  const mist = eqs.saved().find(row => row.name === 'Mist').patch
  assert.deepEqual([mist.audioEqAGain, mist.audioEqBypass], [2, 1])
  d.source().remove('user:Mist')
  assert.deepEqual(eqs.saved().map(row => row.name), ['Rain', 'Low fog'])
  stop()
  programs.hostDisconnected()

  const broken = JSON.stringify([{ name: 'Fader', data: { patch: { audioMixFallsDry: -12 } } }])
  storage.items.set(eqs.storageKey, broken)
  assert.deepEqual(names(d, 'User'), [])
  assert.throws(() => d.source().save('New'), /cannot be read/)
  assert.equal(storage.items.get(eqs.storageKey), broken)
})

test('an EQ preset from before bands could move brings none of the last movement along', () => {
  const eqs = new AppPresetLibrary('mixer', undefined, { id: 'EQ', keys: eqFields })
  const old = Object.fromEntries(eqFields.filter(key => !/(Range|Threshold|Attack|Release|Spectral|Firm)$/.test(key)).map(key => [key, defaults[key]]))
  eqs.save('Old', { patch: { ...old, audioEqCGain: 5 } })
  const moving = Object.fromEntries(eqFields.filter(key => !key.endsWith('Firm')).map(key => [key, defaults[key]]))
  eqs.save('Moving', { patch: { ...moving, audioEqCRange: -8, audioEqCThreshold: -22 } })
  eqs.save('Trim', { patch: { audioEqTrim: -3 } })
  const d = fake('strip:EQ', { ...dialsOf('EQ'), board: null })
  d.write({ audioEqCRange: -12, audioEqCSpectral: 1, audioEqCAttack: 2, audioEqCFirm: 1 })
  // One dial leaves the band alone.
  d.source().load('user:Trim')
  assert.deepEqual([d.state.audioEqCRange, d.state.audioEqCSpectral], [-12, 1])
  assert.equal(d.state.audioEqCFirm, 1)
  d.source().load('user:Moving')
  assert.deepEqual([d.state.audioEqCRange, d.state.audioEqCThreshold, d.state.audioEqCFirm], [-8, -22, 0])
  d.write({ audioEqCFirm: 1, audioEqCSpectral: 1, audioEqCAttack: 2 })
  d.source().load('user:Old')
  assert.equal(d.state.audioEqCFirm, 0)
  assert.deepEqual([d.state.audioEqCGain, d.state.audioEqCRange, d.state.audioEqCSpectral, d.state.audioEqCAttack], [5, 0, 0, defaults.audioEqCAttack])
  assert.deepEqual(now(d), ['Old', false])
  // A band that moves again is an edit.
  d.write({ audioEqCRange: -6 })
  assert.deepEqual(now(d), ['Old', true])
})

test('every Studio sound keeps using the bank of its WaterfallSim app', () => {
  const sounds = instrumentIds.filter(id => instruments[id].group === 'Sound' && !['puremoods', 'beatdevil', 'spectra', 'scrubz', 'avenue'].includes(id))
  assert.ok(sounds.length >= 30, sounds.join(' '))
  for (const id of sounds) {
    const app = libraries.get(id)
    // A track device has numbers only, and the song owns the clocks.
    const fields = instruments[id].keys.filter(key => typeof defaults[key] === 'number' && !/[tT]empo$/.test(key))
    const d = fake(id === 'wf33' ? id : 'studio:' + id, Object.fromEntries(fields.map(key => [key, defaults[key]])))
    app.save('From the app', app.capture(defaults))
    const before = app.saved()[0].patch
    assert.deepEqual(names(d, 'User'), ['From the app'], id)
    d.source().load('user:From the app')
    assert.deepEqual(now(d), ['From the app', false], id)
    d.source().save('From the track')
    d.source().save('From the app')
    assert.deepEqual(app.saved().find(row => row.name === 'From the app').patch, before, id + ' lost a setting')
    assert.equal(app.saved().length, 2, id)
    d.source().remove('user:From the track')
    assert.deepEqual([...storage.items.keys()].filter(key => key.startsWith(prefix)), [], id)
  }
})

test('Compare goes back to Off when the return it listens to is removed', async t => {
  const { panel } = await import('./midi/device-panel.mjs')
  const { project, chain, rack, window } = await panel(t, 1, 'strip:EQ')
  const eq = rack.querySelector('eq-studio')
  const compare = async () => {
    await chain.updateComplete
    await eq.updateComplete
    const element = eq.shadowRoot.querySelector('channel-compare')
    await element.updateComplete
    return { root: element.shadowRoot, names: [...element.shadowRoot.querySelectorAll('option')].map(option => option.textContent.trim()) }
  }
  const id = project.addReturn(), before = await compare(), select = before.root.querySelector('select')
  select.selectedIndex = before.names.findIndex(name => name.startsWith('Return C'))
  select.dispatchEvent(new window.Event('change', { bubbles: true }))
  assert.ok((await compare()).root.querySelector('button'), 'Match shows for Return C')
  project.removeReturn(id)
  const after = await compare()
  assert.equal(after.names.some(name => name.startsWith('Return C')), false)
  assert.equal(after.root.querySelector('button'), null, 'Match left with it')
  // Another Return C is another channel. Nobody chose it.
  project.addReturn()
  assert.equal((await compare()).root.querySelector('button'), null)
})
