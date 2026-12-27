// The Apps menu can light one family of apps and list them in three orders.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * from './src/ui/app-directory'
      export { appPresets } from './src/ui/app-presets'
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
      assert.ok(Object.keys(patch).length, preset.name)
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
