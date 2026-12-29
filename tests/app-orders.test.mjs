// The Apps menu can light one family of apps and list them in three orders.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from './src/ui/app-directory'
      export { instruments } from './src/ui/instrument-catalog'
      export { appTitles } from './src/app-titles'
      export { searchEntry } from './src/sim/library-search'
      import { libraries, AppPresetLibrary, MenuPresets } from './src/ui/app-presets'
      export * from './src/ui/app-collections'
      export { appBanks, banksFor } from './src/ui/app-banks'
      export { insertPatch, deviceKeys, eqFields } from './src/sim/insert-design'
      export { libraryFor } from './src/ui/app-presets'
      export { asList, prepareRecipe, preservedKeys, recallRecipe } from './src/ui/recipes'
      export { levelsTaken } from './src/sim/arrival'
      export { readAppPatch } from './src/sim/config'
      export { initialPattern } from './src/sim/px24'
      export { px24Presets, loadProgram } from './src/sim/px24-presets'
      export { rackPerformance, rackVoices } from './src/sim/video-rack'
      export { forecastAt, forecastPatterns } from './src/sim/forecast-cycle'
      export { shroomSnapshot } from './src/ui/shroomz-play'
      export { libraries, AppPresetLibrary, MenuPresets }
      export const appPresets = new MenuPresets()
      export { defaults } from './src/sim/settings'`,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty', '.svg': 'empty' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const all = m.findApps().ids
const listed = ({ groups }) => groups.flat().flatMap(({ ids }) => ids)

test('every order lists every app once, in at most four columns', () => {
  for (const order of m.appOrders) {
    const found = m.findApps('', undefined, order, new Set(['lens', 'agate']))
    assert.deepEqual([...found.ids].sort(), [...all].sort(), order)
    assert.deepEqual(listed(found), found.ids, order)
    assert.ok(found.groups.length <= 4, order)
  }
})

test('A–Z goes by the name on screen, and Орбита by its sound', () => {
  const { ids } = m.findApps('', undefined, 'A–Z')
  const at = (id) => ids.indexOf(id)
  assert.ok(at('agate') < at('boulder') && at('boulder') < at('color') && at('color') < at('wrlds'))
  assert.ok(at('opium') < at('orbita') && at('orbita') < at('panford'))
})

test('Recent first starts with the latest apps and goes on from A to Z', () => {
  const sorted = m.findApps('', undefined, 'A–Z').ids
  const { ids } = m.findApps('', undefined, 'Recent first', new Set(['lens', 'agate']))
  assert.deepEqual(ids, ['lens', 'agate', ...sorted.filter((id) => id !== 'lens' && id !== 'agate')])
})

test('search and favorites narrow every order', () => {
  for (const order of m.appOrders) {
    assert.deepEqual(m.findApps('euclidean', undefined, order, new Set(['lens'])).ids, ['agate'], order)
    assert.deepEqual([...m.findApps('', new Set(['skip', 'agate']), order).ids].sort(), ['agate', 'skip'], order)
    assert.deepEqual(m.findApps('no app here', undefined, order), { groups: [], ids: [] }, order)
  }
})

test('every family has apps, and a group is never split between two', () => {
  assert.deepEqual([...new Set(all.map(m.familyOf))].sort(), Object.keys(m.families).sort())
  for (const { label, ids } of m.findApps().groups.flat())
    assert.equal(new Set(ids.map(m.familyOf)).size, 1, label)
})

test('rated apps come best first, each number of stars in a group of its own', () => {
  const stars = { agate: 4, boulder: 5, lens: 4, skip: 1 }
  const found = m.rankApps(m.findApps('', undefined, 'A–Z'), (id) => stars[id] ?? 0)
  assert.deepEqual(found.groups, [
    [{ label: '5 stars', ids: ['boulder'] }], [{ label: '4 stars', ids: ['agate', 'lens'] }], [{ label: '1 star', ids: ['skip'] }],
  ])
  assert.deepEqual(found.ids, ['boulder', 'agate', 'lens', 'skip'])
  assert.deepEqual(m.rankApps(m.findApps(), () => 0), { groups: [], ids: [] })
})

test('every published title finds its own app and cannot shadow another app ID', () => {
  assert.deepEqual(Object.keys(m.appTitles).sort(), [...all].sort())
  const spelling = text => m.searchEntry(text, []).title
  const owners = new Map(all.map(id => [spelling(id), id]))
  for (const { id, name } of m.appCatalog) {
    const key = spelling(name)
    assert.equal(name, m.appTitles[id], id)
    assert.equal(name, name.trim(), id)
    assert.ok(key && !/[#›]/u.test(name), id)
    assert.equal(owners.get(key) ?? id, id, name)
    owners.set(key, id)
    assert.deepEqual(m.findApps(name).ids, [id], name)
  }
})

test('the catalog for the export names every app once, with its group', () => {
  assert.deepEqual(m.appCatalog.map(({ id }) => id).sort(), [...all].sort())
  assert.deepEqual(m.appCatalog.find(({ id }) => id === 'infinity'), { id: 'infinity', name: '∞', group: 'Rhythm' })
})

test('Apps reads each requested preset list once per opening and leaves other apps alone', t => {
  const agate = t.mock.method(m.libraries.get('agate'), 'list')
  const lens = t.mock.method(m.libraries.get('lens'), 'list')
  const banks = new m.MenuPresets()
  assert.equal(agate.mock.callCount(), 0)
  assert.ok(banks.get('agate').some(item => item.name === 'Four floor'))
  assert.equal(banks.get('agate'), banks.get('agate'))
  assert.equal(agate.mock.callCount(), 1)
  assert.notEqual(new m.MenuPresets().get('agate'), banks.get('agate'))
  assert.equal(agate.mock.callCount(), 2)
  assert.equal(lens.mock.callCount(), 0)
})

test('starter folder pins need no saved programs and saved pins refresh on reopen', t => {
  const pins = m.collections(null).flatMap(folder => folder.links).filter(link => link.preset)
  assert.ok(pins.length)
  const reads = new Map(pins.map(({ app }) => [app, t.mock.method(m.libraries.get(app), 'saved', () => [])]))
  const banks = new m.MenuPresets()
  for (const link of pins) {
    assert.equal(banks.pin(link).name, link.preset)
    assert.equal(reads.get(link.app).mock.callCount(), 0)
  }
  const link = { ...pins[0], saved: true }
  assert.equal(banks.pin(link), undefined, 'a missing saved pin cannot use a factory namesake')
  const saved = { ...banks.pin(pins[0]), saved: link.preset }
  const read = reads.get(link.app)
  read.mock.mockImplementation(() => [saved])
  assert.equal(banks.pin(link), undefined)
  assert.equal(read.mock.callCount(), 1)
  assert.equal(new m.MenuPresets().pin(link), saved)
  assert.equal(read.mock.callCount(), 2)
})

test('app preset banks recall named patches without touching the input scene', () => {
  const before = structuredClone(m.defaults)
  for (const app of m.libraries.keys()) {
    const presets = m.appPresets.get(app)
    assert.ok(all.includes(app), app)
    assert.equal(new Set(presets.map(preset => preset.name)).size, presets.length, app)
    for (const preset of presets) {
      assert.equal(preset.app, app)
      assert.ok(preset.name.trim() && preset.name !== 'Custom', app)
      const patch = preset.recall(m.defaults)
      assert.ok(Object.keys(patch).length, preset.name)
      assert.doesNotThrow(() => m.readAppPatch(patch, new Set(Object.keys(patch))), `${app} · ${preset.name}`)
      for (const [key, value] of Object.entries(patch)) {
        assert.ok(Object.hasOwn(m.defaults, key), `${app} ${preset.name} ${key}`)
        if (typeof value === 'number') assert.ok(Number.isFinite(value), key)
      }
    }
  }
  assert.deepEqual(m.defaults, before)
  const pour = m.appPresets.get('pour')[0].recall(m.defaults)
  assert.ok(!('pourX' in pour || 'pourZ' in pour || 'pourLocked' in pour))
  assert.equal(m.appPresets.get('synth')[0].recall({ ...m.defaults, audioSynth: 13 }).audioSynth, undefined)
})

test('the launcher and the picker apply the same programs, including settings-dependent rules', () => {
  const edited = { ...m.defaults, audioChoir: 21, audioCalls: 26, orreryEnabled: true, eclipse: .67, rackMix: 22 }
  for (const [id, primary] of Object.entries(m.appBanks)) {
    const library = m.libraries.get(id)
    assert.ok(library, id)
    assert.equal(m.libraryFor(primary), library)
    let index = 0
    for (const bank of m.banksFor(id)) {
      if (bank !== primary) assert.equal(m.libraryFor(bank), undefined, id)
      for (const recipe of m.asList(bank.recipes)) {
        const choice = m.prepareRecipe(recipe, bank.base, m.preservedKeys(bank, edited))
        const item = library.factory[index++]
        const expected = m.recallRecipe(choice, edited, bank, {}, 31)
        assert.deepEqual(item.recall(edited, {}, 31), expected, `${id} · ${recipe.name}`)
      }
    }
    assert.equal(index, library.factory.length)
  }
  assert.equal(m.appPresets.get('birds')[0].recall(edited).audioBirdsong, undefined)
  const strata = m.appPresets.get('drone')[0]
  const pad = strata.recall({ ...edited, audioPad: 0, audioChoir: 75 })
  assert.ok(pad.audioPad > 0)
  assert.deepEqual(pad, strata.recall({ ...edited, audioPad: 0, audioChoir: 0 }))
  assert.ok(!Object.keys(pad).some(key => key.startsWith('audioChoir')))
  for (const item of m.appPresets.get('skybox').filter(p => p.name.startsWith('Sky · ')))
    assert.ok(!('eclipse' in item.recall(edited)))
})

test('automatic sound levels belong to a single visit and yield to manual edits', () => {
  const [first, next] = m.appPresets.get('synth')
  const owner = {}, silent = { ...m.defaults, audioSynth: 0 }
  const patch = first.recall(silent, owner)
  m.levelsTaken(patch, owner)
  const active = { ...silent, ...patch }
  assert.ok(active.audioSynth > 0)
  assert.ok(!('audioSynth' in next.recall(active, {})), 'same level on another deck is authored')
  const auto = next.recall(active, owner)
  assert.ok(auto.audioSynth > 0)
  m.levelsTaken(auto, owner)
  m.levelsTaken({ audioSynth: patch.audioSynth }, owner)
  assert.ok(!('audioSynth' in next.recall(active, owner)))
})

test('app-owned controls survive a save even when another app owns the search result', () => {
  for (const [app, fields] of Object.entries({
    underwater: ['clearWater', 'caustics', 'diveBubbles', 'diveHeight'], debris: ['debrisRate'],
    pour: ['discharge'], stacks: ['surgeKind', 'surgeSize', 'surgeRate', 'surgePattern'],
    sensor: ['chainAttack', 'chainRelease', 'chainAdsr'],
    forecast: ['airTemp'], philter: ['rasterLines'], headworks: ['flow'],
  })) {
    const { patch } = m.libraries.get(app).capture(m.defaults)
    for (const field of fields) assert.ok(Object.hasOwn(patch, field), `${app} · ${field}`)
  }
})

test('Input snapshots recall only EQ and compression, including pre-split files', () => {
  const settings = { ...m.defaults, chainGain: 15, chainDepth: -7, chainCompress: true, chainEqCGain: 6 }
  const device = m.libraries.get('input').capture(settings).patch
  assert.ok(Object.keys(device).every(k => /^chain(Eq|Comp)/.test(k)))
  assert.equal(device.chainCompress, true)
  assert.equal(device.chainEqCGain, 6)
  const response = m.libraries.get('sensor').capture(settings).patch
  assert.equal(response.chainGain, 15)
  assert.equal(response.chainDepth, -7)
  assert.ok(!Object.keys(response).some(k => /^chain(Eq|Comp)/.test(k)))
  const patch = { ...device, chainGain: 15, sceneDepth: 12, senseRain: 1 }
  let file = JSON.stringify([{ name: 'Legacy', data: { patch } }])
  const library = new m.AppPresetLibrary('input', () => ({ getItem: () => file, setItem: (_, data) => { file = data } }))
  assert.deepEqual(library.saved()[0].recall(m.defaults), device)
  library.save('Current', library.capture(m.defaults))
  assert.deepEqual(JSON.parse(file).find(row => row.name === 'Legacy').data.patch, patch)
})

test('saved materials follow the visible dial between primary and secondary inlets', () => {
  for (const [app, liquid, key, doseKey, value] of [
    ['gallium', 'Liquid metal', 'tension', 'metalTension', 485],
    ['caldera', 'Magma', 'viscosity', 'magmaViscosity', 9100],
  ]) {
    let file = null
    const library = new m.AppPresetLibrary(app, () => ({ getItem: () => file, setItem: (_, data) => { file = data } }))
    const blend = { ...m.defaults, liquid: 'Water', liquidB: liquid, liquidMix: 50, [doseKey]: value }
    const primary = { ...m.defaults, liquid, liquidMix: 0 }
    library.save('Blend', library.capture(blend))
    const saved = library.saved()[0]
    assert.equal(saved.recall(primary)[key], value)
    assert.ok(!(doseKey in saved.recall(primary)))
    const patch = saved.recall(blend)
    assert.equal(patch[doseKey], value)
    assert.ok(!(key in patch || 'liquid' in patch || 'liquidMix' in patch))
    file = JSON.stringify([{ name: 'Legacy', data: { patch: { [doseKey]: value } } }])
    assert.equal(library.saved()[0].recall(blend)[doseKey], value)
  }
})

test('Designer can reopen and rename pre-Entrances presets without changing the entrance', () => {
  const key = 'waterfallsim.app-presets.v1.designer'
  const data = new Map()
  const storage = () => ({ getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) })
  const library = new m.AppPresetLibrary('designer', storage)
  const current = library.capture({ ...m.defaults, slideRun: 4, slideSteps: 5 })
  assert.ok(!('waterwayEntry' in current.patch))
  const legacy = { patch: { ...current.patch, waterwayEntry: 'Roman arch' } }
  const original = JSON.stringify([{ name: 'Steps', data: legacy }])
  data.set(key, original)
  const [saved] = library.saved()
  assert.equal(saved?.name, 'Steps')
  assert.deepEqual(saved.patch, current.patch)
  assert.deepEqual(saved.recall({ ...m.defaults, waterwayEntry: 'Open air' }), current.patch)
  assert.equal(data.get(key), original)

  library.save('New', library.capture(m.defaults))
  library.rename('Steps', 'Old')
  const reopened = new m.AppPresetLibrary('designer', storage)
  assert.deepEqual(reopened.saved().map(item => item.name), ['New', 'Old'])
  assert.deepEqual(JSON.parse(data.get(key))[1].data, legacy)
  assert.throws(() => library.save('Wrong app', legacy))
  for (const patch of [{ ...legacy.patch, waterwayEntry: 'Invalid' }, { ...legacy.patch, waterwaySource: 'Aqueduct' }]) {
    const invalid = JSON.stringify([{ name: 'Bad', data: { patch } }])
    data.set(key, invalid)
    assert.deepEqual(library.saved(), [])
    assert.throws(() => library.save('Another', current))
    assert.equal(data.get(key), invalid)
  }
})

test('PX-24 applies patterns without moving the transport, overwriting mutes or rewriting old layouts', () => {
  const legacy = 'waterfallsim.app-presets.v1.px24'
  const positions = JSON.stringify([{ name: 'Old', data: { position: { x: .3, y: .4 } } }])
  const data = new Map([[legacy, positions]])
  const library = new m.AppPresetLibrary('px24', () => ({
    getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
  }))
  const pattern = { ...m.initialPattern(), on: true, sync: true, start: 6, offset: 3 }
  pattern.lanes[0].muted = true
  const state = { ...m.defaults, px24: pattern }
  assert.deepEqual(library.factory.map(item => item.name), m.px24Presets.map(item => item.name))
  for (const [i, item] of library.factory.entries())
    assert.deepEqual(item.recall(state).px24, m.loadProgram(pattern, m.px24Presets[i]))
  const patch = library.factory[2].recall(m.defaults)
  library.save('Mine', library.capture({ ...m.defaults, ...patch }))
  assert.deepEqual(library.saved()[0].recall(state).px24, m.loadProgram(pattern, patch.px24))
  assert.equal(data.get(legacy), positions)
})

test('VideoRack keeps the current mix and weather cycles start at the chosen phase', () => {
  for (const rackMix of [0, 17]) {
    const settings = { ...m.defaults, rackMix }
    const items = m.appPresets.get('videorack')
    assert.equal(items.length, m.rackVoices.length)
    for (const [i, item] of items.entries()) assert.deepEqual(item.recall(settings), m.rackPerformance(i, settings))
  }
  const now = 18
  const shower = m.appPresets.get('forecast').find(item => item.name === 'Passing shower')
  const { period } = m.forecastAt(m.forecastPatterns[shower.name], 0)
  assert.equal(shower.recall(m.defaults, {}, now).stormPhase, (100 + m.forecastPatterns[shower.name].stormPhase - now * 100 / period) % 100)
})

test('only apps with preset data have libraries, with no synthetic presets for utilities', () => {
  for (const id of all) {
    const library = new m.AppPresetLibrary(id)
    assert.equal(m.libraries.has(id), id === 'loupe' || library.keys.size > 0, id)
    assert.ok(library.factory.every(item => !('position' in item) && item.name !== 'Default settings'), id)
  }
  for (const id of ['widget', 'history', 'timeline', 'events', 'achievements']) assert.equal(m.appPresets.get(id), undefined)
})

test('each library can round-trip a named preset without editing a factory entry', () => {
  const data = new Map()
  const storage = () => ({ getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) })
  for (const id of m.libraries.keys()) {
    const library = new m.AppPresetLibrary(id, storage)
    const first = library.factory[0]
    const snapshot = library.kind === 'settings' ? library.capture(m.defaults)
      : { loupe: { zoom: 4, size: 248, mode: 'Split', pinned: false, square: false, pixels: false, crosshair: true } }
    library.save('Rain', snapshot)
    const fresh = new m.AppPresetLibrary(id, storage)
    const row = fresh.list()[0]
    assert.equal(row.saved, 'Rain', id)
    assert.throws(() => fresh.save(' RAIN ', snapshot))
    if (first) {
      assert.throws(() => fresh.save(first.name, snapshot))
      assert.throws(() => fresh.remove(first.name))
    }
    fresh.rename('Rain', 'Sun')
    library.save('Sun', snapshot, 'Sun')
    const saved = library.list()[0]
    if ('patch' in snapshot) {
      const liquid = { gallium: 'Liquid metal', caldera: 'Magma' }[id]
      const current = liquid ? { ...m.defaults, liquid, liquidMix: 0 } : m.defaults
      assert.deepEqual(saved.recall(current), snapshot.patch, id)
    } else assert.deepEqual(saved.loupe, snapshot.loupe)
    fresh.remove('Sun')
    assert.equal(library.list().length, library.factory.length)
  }
  assert.equal(data.size, m.libraries.size)
})

test('personal EQs travel between inserts without touching the mixer bank or faders', () => {
  const data = new Map()
  const storage = () => ({ getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) })
  const mixer = new m.AppPresetLibrary('mixer', storage)
  mixer.save('Mist', mixer.capture(m.defaults))
  const original = data.get(mixer.storageKey)
  const eq = () => new m.AppPresetLibrary('mixer', storage, { id: 'EQ', keys: m.eqFields })
  const settings = {
    ...m.defaults, audioMixFallsDry: -12, audioMixFallsBass: 7.04, audioFxFallsEqMode: 1,
    audioFxFallsEqEngine: 4, audioFxFallsEqSideCGain: -2.04, audioFxFallsEqOversample: 1,
  }
  const patch = m.insertPatch(m.eqFields, 'Falls', 'Master', settings)
  assert.equal(Object.keys(patch).length, m.eqFields.length)
  assert.equal(patch.audioEqAGain, 7.04)
  eq().save('Mist', { patch })
  assert.throws(() => eq().save('Fader', { patch: { audioMixFallsDry: -12 } }))
  const saved = eq().saved()[0].recall(m.defaults)
  for (const track of ['TapeA', 'Drone', 'Master']) {
    const next = m.insertPatch(m.eqFields, 'Master', track, saved)
    const keys = m.deviceKeys(track)
    assert.equal(next[keys.audioEqAGain], 7.04)
    assert.equal(next[keys.audioEqSideCGain], -2.04)
    assert.equal(next[keys.audioEqEngine], 4)
    assert.equal(next[keys.audioEqOversample], 1)
    assert.deepEqual(m.insertPatch(m.eqFields, track, 'Master', next), patch)
  }
  eq().remove('Mist')
  assert.equal(data.get(mixer.storageKey), original)
})

test('EQ banks merge once, respect existing names and reject a bad patch anywhere', () => {
  let raw = null, writes = 0, full = false
  const storage = () => ({
    getItem: () => raw,
    setItem: (_, value) => {
      if (full) throw Error('Quota')
      raw = value
      writes++
    },
  })
  const eq = new m.AppPresetLibrary('mixer', storage, { id: 'EQ', keys: m.eqFields })
  assert.throws(() => eq.exportDeviceBank())
  const settings = { ...m.defaults, audioEqEngine: 4, audioEqSideCGain: 7.04, audioEqOversample: 1 }
  eq.save('Mist', eq.capture(settings))
  eq.save('Fog', { patch: { audioEqAGain: 8 } })
  const file = eq.exportDeviceBank()
  const bank = JSON.parse(file)
  assert.deepEqual(Object.keys(bank.presets[1].patch).sort(), [...m.eqFields].sort())
  raw = null
  eq.save('FOG', { patch: { audioEqAGain: -9 } })
  writes = 0
  assert.deepEqual(eq.importDeviceBank(file), { added: 1, skipped: 1 })
  const [mist, fog] = eq.saved()
  assert.equal(mist.name, 'Mist')
  assert.deepEqual(mist.recall(m.defaults), eq.capture(settings).patch)
  assert.equal(fog.recall(m.defaults).audioEqAGain, -9)
  assert.deepEqual(eq.importDeviceBank(file), { added: 0, skipped: 2 })
  assert.equal(writes, 1)

  const original = raw
  const first = { name: 'Snow', patch: { audioEqAGain: 2 } }
  for (const bad of [
    { format: 'unknown' }, { device: 'Tape' }, { presets: [] }, { presets: [first, null] },
    { presets: [first, { ...first, name: ' snow ' }] },
    { presets: [first, { name: 'FOG', patch: { audioEqAGain: 25 } }] },
    { presets: [first, { name: 'Dry', patch: { audioMixFallsDry: -12 } }] },
  ]) assert.throws(() => eq.importDeviceBank(JSON.stringify({ ...bank, ...bad })))
  assert.throws(() => eq.importDeviceBank('{'))
  assert.throws(() => new m.AppPresetLibrary('mixer', storage).importDeviceBank(file))
  full = true
  assert.throws(() => eq.importDeviceBank(JSON.stringify({ ...bank, presets: [first] })), /Quota/)
  assert.equal(raw, original)
  assert.equal(writes, 1)
  full = false
  raw = '[null]'
  assert.throws(() => eq.importDeviceBank(file))
  assert.equal(raw, '[null]')
})

test('preset storage rejects unrelated fields, corrupt data and failed writes', () => {
  let raw = null
  const store = new m.AppPresetLibrary('speed', () => ({
    getItem: () => raw, setItem: (_, value) => { raw = value },
  }))
  assert.deepEqual(store.capture({ ...m.defaults, timeScale: .5 }), { patch: { timeScale: .5 } })
  for (const patch of [{}, { flow: 1 }, { timeScale: Infinity }, { timeScale: -1 }])
    assert.throws(() => store.save('test', { patch }))
  raw = '[{"name":"invalid","data":{"patch":{"flow":1}}}]'
  const before = raw
  assert.deepEqual(store.list(), store.factory)
  assert.throws(() => store.save('legit', { patch: { timeScale: .5 } }))
  assert.equal(raw, before)
  const blocked = new m.AppPresetLibrary('speed', () => { throw Error('Storage unavailable') })
  assert.deepEqual(blocked.list(), blocked.factory)
  assert.throws(() => blocked.save('test', { patch: { timeScale: .5 } }))
})

test('Shroomz My looks and the app manager share the same names and file format', () => {
  const look = m.shroomSnapshot(m.defaults)
  let raw = JSON.stringify([{ name: 'My old look', look }])
  const library = new m.AppPresetLibrary('shroomz', () => ({
    getItem: key => key === 'cascade.shroomz.looks.v1' ? raw : null,
    setItem: (_, value) => { raw = value },
  }))
  assert.deepEqual(library.list()[0].recall(m.defaults), look)
  library.rename('My old look', 'Forest')
  assert.deepEqual(JSON.parse(raw), [{ name: 'Forest', look }])
  assert.throws(() => library.rename('Forest', 'a'.repeat(33)))
  assert.throws(() => library.save('Incomplete', { patch: { mushroom: look.mushroom } }))
  assert.deepEqual(JSON.parse(raw), [{ name: 'Forest', look }])
})

test('every instrument preset changes only its own sound, including Agate and Grains', () => {
  for (const [id, spec] of Object.entries(m.instruments)) {
    if (!spec.bus) continue
    const library = m.libraries.get(id)
    for (const preset of library?.factory ?? []) {
      const edited = { ...m.defaults, audioBeat: 49, audioField: 62, audioTempo: 139, audioSwing: 23, audioRoar: 0 }
      for (const patch of [preset.patch, preset.recall(m.defaults), preset.recall(edited)])
        for (const key of Object.keys(patch)) assert.ok(library.keys.has(key), `${id} · ${preset.name} changed ${key}`)
    }
  }
  const agate = m.libraries.get('agate')
  const beat = agate.factory.find(item => item.name === 'Four floor').recall(m.defaults)
  const { patch } = agate.capture({ ...m.defaults, ...beat })
  assert.ok(beat.audioEuclid > 0)
  assert.equal(patch.audioEuclid, beat.audioEuclid)
  assert.ok(!('audioTempo' in patch || 'audioSwing' in patch))
  assert.equal(m.libraries.get('grains').factory[0].recall(m.defaults).audioGrainLive, 100)
})

test('saved Field Recorder presets keep their loops and mic settings when the old bank is removed', () => {
  const patch = { audioFieldIn: 14, audioFieldMic1Model: 5, audioNightGlass: 80, audioNightBank: 1 }
  let raw = JSON.stringify([{ name: 'Rain', data: { patch } }])
  const library = new m.AppPresetLibrary('field', () => ({
    getItem: () => raw, setItem: (_, value) => { raw = value },
  }))
  const kept = { audioFieldIn: 14, audioFieldMic1Model: 5 }
  assert.deepEqual(library.saved()[0].recall(m.defaults), kept)
  library.rename('Rain', 'Rainy night')
  assert.deepEqual(JSON.parse(raw)[0].data.patch, kept)
  assert.throws(() => library.save('Typo', { patch: { ...kept, audioNightBanq: 1 } }))
})

test('the music starter keeps its shortcuts and respects saved folder edits', () => {
  const music = m.collections(null).find(row => row.name === 'Electronigentsia')
  assert.deepEqual(music.links.filter(row => row.preset), [{ app: 'agate', preset: 'Lunar dub' }])
  const personal = [
    { name: 'Night studio', links: music.links },
    { name: 'Electronigentsia', links: [{ app: 'mixer' }] },
  ]
  const data = new Map([[m.collectionKey, JSON.stringify(personal)]])
  const read = () => m.collections(m.readCollections({ getItem: key => data.get(key) ?? null }))
  assert.deepEqual(read(), personal)
  data.set(m.collectionKey, JSON.stringify(personal.slice(0, 1)))
  assert.deepEqual(read(), personal.slice(0, 1))
})

test('personal folders resolve current presets and follow a rename or delete without copying settings', () => {
  const rows = m.collections(null)
  assert.deepEqual(rows.map(row => row.name), ['Newbies', 'Electronigentsia', 'Glitchnerds', 'Waterfallheadz'])
  for (const folder of rows) for (const link of folder.links) {
    assert.ok(all.includes(link.app))
    if (link.preset) assert.ok(m.target(link, m.appPresets.get(link.app)))
  }
  assert.deepEqual(m.collections('[]'), [])
  const data = new Map()
  const library = new m.AppPresetLibrary('speed', () => ({
    getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value),
  }))
  library.save('Slow', { patch: { timeScale: .5 } })
  for (const row of rows) row.links.unshift({ app: 'speed', preset: 'Slow', saved: true })
  data.set(m.collectionKey, JSON.stringify(rows))
  library.rename('Slow', 'Slower')
  library.save('Slower', { patch: { timeScale: .25 } }, 'Slower')
  for (const row of m.collections(data.get(m.collectionKey))) {
    assert.equal(row.links[0].preset, 'Slower')
    assert.equal(m.target(row.links[0], library.list()).recall(m.defaults).timeScale, .25)
  }
  library.remove('Slower')
  assert.deepEqual(m.collections(data.get(m.collectionKey)), m.collections(null))
})


test('starter folders never get inserted into an existing or upgraded list', () => {
  const old = [{ name: 'My tools', links: [{ app: 'pour' }] }, { name: 'GlitchNerds', links: [{ app: 'lfo' }] }]
  const data = new Map([['waterfallsim.app-folders.v1', JSON.stringify(old)]])
  const storage = { getItem: key => data.get(key) ?? null }
  const read = () => m.collections(m.readCollections(storage))
  assert.deepEqual(read(), old)
  assert.equal(data.has(m.collectionKey), false)
  data.set('waterfallsim.app-folders.v1', '[]')
  assert.deepEqual(read(), [])
  data.clear()
  assert.deepEqual(read().map(row => row.name), ['Newbies', 'Electronigentsia', 'Glitchnerds', 'Waterfallheadz'])
  data.set('waterfallsim.app-folders.v1', JSON.stringify(old))
  data.set(m.collectionKey, JSON.stringify([old[1]]))
  assert.deepEqual(read(), [old[1]])
  data.set(m.collectionKey, '[]')
  assert.deepEqual(read(), [])
})
