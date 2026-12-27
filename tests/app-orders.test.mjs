// The Apps menu can light one family of apps and list them in three orders.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from './src/ui/app-directory'
      export { appTitles } from './src/app-titles'
      export { searchEntry } from './src/sim/library-search'
      import { libraries, AppPresetLibrary, listAppPresets } from './src/ui/app-presets'
      export * from './src/ui/app-collections'
      export { shroomSnapshot } from './src/ui/shroomz-play'
      export { libraries, AppPresetLibrary }
      export const appPresets = listAppPresets()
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

test('app preset banks recall named patches without touching the input scene', () => {
  const before = structuredClone(m.defaults)
  for (const [app, presets] of m.appPresets) {
    assert.ok(all.includes(app) && presets.length, app)
    assert.equal(new Set(presets.map(preset => preset.name)).size, presets.length, app)
    for (const preset of presets) {
      assert.equal(preset.app, app)
      assert.ok(preset.name.trim() && preset.name !== 'Custom', app)
      const patch = preset.recall(m.defaults)
      assert.ok(Object.keys(patch).length || preset.position || preset.loupe, preset.name)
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

test('every app has a library and can round-trip a named preset without editing a factory entry', () => {
  assert.deepEqual([...m.libraries.keys()].sort(), [...all].sort())
  const data = new Map()
  const storage = () => ({ getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) })
  for (const id of all) {
    const library = new m.AppPresetLibrary(id, storage)
    const first = library.factory[0]
    assert.ok(first, id)
    const snapshot = library.kind === 'settings' ? library.capture(m.defaults)
      : library.kind === 'window' ? { position: { x: .3, y: .5 } } : { loupe: first.loupe }
    library.save('Rain', snapshot)
    const fresh = new m.AppPresetLibrary(id, storage)
    const row = fresh.list()[0]
    assert.equal(row.saved, 'Rain', id)
    assert.throws(() => fresh.save(' RAIN ', snapshot))
    assert.throws(() => fresh.save(first.name, snapshot))
    assert.throws(() => fresh.remove(first.name))
    fresh.rename('Rain', 'Sun')
    library.save('Sun', snapshot, 'Sun')
    const saved = library.list()[0]
    if ('patch' in snapshot) assert.deepEqual(saved.recall(m.defaults), snapshot.patch, id)
    else if ('loupe' in snapshot) assert.deepEqual(saved.loupe, snapshot.loupe)
    else assert.deepEqual(saved.position, snapshot.position)
    fresh.remove('Sun')
    assert.equal(library.list().length, library.factory.length)
  }
  assert.equal(data.size, all.length)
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

test('personal Agate presets leave the shared clock alone even when a built-in sets it', () => {
  const library = m.libraries.get('agate')
  const beat = library.factory.find(item => item.name === 'Four floor').recall(m.defaults)
  assert.equal(beat.audioTempo, 118)
  const { patch } = library.capture({ ...m.defaults, ...beat })
  assert.equal(patch.audioEuclid, beat.audioEuclid)
  assert.ok(!('audioTempo' in patch || 'audioSwing' in patch))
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
    assert.ok(m.libraries.has(link.app))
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


test('new starter folders preserve existing choices and stay deleted after an edit', () => {
  const old = [{ name: 'My tools', links: [{ app: 'pour' }] }, { name: 'GlitchNerds', links: [{ app: 'lfo' }] }]
  const data = new Map([['waterfallsim.app-folders.v1', JSON.stringify(old)]])
  const storage = { getItem: key => data.get(key) ?? null }
  const read = () => m.collections(m.readCollections(storage))
  assert.deepEqual(read(), [...old, m.collections(null).find(row => row.name === 'Waterfallheadz')])
  data.set(m.collectionKey, JSON.stringify(old))
  assert.deepEqual(read(), old)
  data.set(m.collectionKey, '[]')
  assert.deepEqual(read(), [])
})
