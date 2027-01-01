import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { basename } from 'node:path'
import { test } from 'node:test'
import { checkConfig, checkOwners } from '../build/check-config.mjs'

const folder = 'packages/waterfall-core/src/sim/config'
const original = await checkConfig()

test('a fixed field and a sound bus each have one owner before indexing', () => {
  const app = { id: 'flowers', keys: ['poppyKind'], bus: 'Bells' }
  const check = (...others) => checkOwners([app, ...others], original.defaults)
  assert.throws(() => check({ id: 'other', keys: ['poppyKind'] }), /poppyKind: flowers and other/)
  assert.throws(() => check({ id: 'other', keys: [], bus: 'Bells' }), /Bells: flowers and other/)
  assert.throws(() => check({ id: 'other', keys: ['poppyKin'] }), /other: poppyKin/)
  assert.throws(() => checkOwners([{ ...app, keys: ['poppyKind', 'poppyKind'] }], original.defaults), /flowers and flowers/)
})

function edited(change) {
  return checkConfig([{
    name: 'edit configuration',
    setup(context) {
      context.onLoad({ filter: /\/(?:sim|ui)\/config\/.*\.json$/ }, async ({ path }) => {
        const data = JSON.parse(await readFile(path, 'utf8'))
        change(basename(path), data)
        return { loader: 'json', contents: JSON.stringify(Object.fromEntries(Object.entries(data).reverse())) }
      })
    },
  }])
}

test('each dial in the JSON files supplies one slider, initial value and hint', async () => {
  const seen = new Set()
  for (const file of await readdir(folder)) {
    if (!file.endsWith('.json') || file === 'startup.json' || file === 'scenes.json') continue
    const specs = JSON.parse(await readFile(`${folder}/${file}`, 'utf8'))
    for (const [key, spec] of Object.entries(specs)) {
      assert.ok(!seen.has(key), key)
      seen.add(key)
      const { label, min, max, step, unit, help } = spec
      assert.deepEqual(original.controls[key], [label, min, max, step, unit], key)
      assert.equal(original.coreAdvice[key], help, key)
      if ('default' in spec) assert.equal(original.defaults[key], spec.default, key)
      assert.ok(original.defaults[key] >= min && original.defaults[key] <= max, key)
    }
  }
  assert.deepEqual(seen, new Set(Object.keys(original.coreAdvice)))
})

test('JSON edits change the scene and controls without renumbering fields or presets', async () => {
  const m = await edited((file, data) => {
    if (file === 'water.json')
      Object.assign(data.flow, { default: 7.2, label: 'Discharge', max: 30, help: 'Control discharge.' })
    if (file === 'startup.json') Object.assign(data, { quality: 'Low', aa: false, rateA: 0.3 })
    if (file === 'scenes.json') {
      data['Hidden Sanctuary'].options.flow = 8.8
      // An explicit density before a liquid must survive loading the liquid.
      data['Golden Hour'].options = { ...data['Golden Hour'].options, density: 999, liquid: 'Honey' }
    }
  })
  assert.deepEqual(m.settingNames, original.settingNames)
  assert.deepEqual(Object.keys(m.controls), Object.keys(original.controls))
  assert.deepEqual(m.presets.map(p => p.name), original.presets.map(p => p.name))
  assert.equal(m.defaults.flow, 7.2)
  const [, min, , step, unit] = original.controls.flow
  assert.deepEqual(m.controls.flow, ['Discharge', min, 30, step, unit])
  assert.equal(m.coreAdvice.flow, 'Control discharge.')
  assert.equal(m.defaults.rateA, 0.3)
  assert.equal(m.defaults.aa, false)
  assert.equal(m.preset(0).quality, 'Low')
  assert.equal(m.preset(0).flow, 8.8)
  assert.equal(m.preset(1).density, 999)
  assert.equal(m.preset(1).viscosity, 8500)
})

test('configuration errors name the offending setting before packaging', async () => {
  await assert.rejects(edited((file, data) => {
    if (file === 'water.json') data.flow.step = 0
  }), /configuration.*flow/)
  await assert.rejects(edited((file, data) => {
    if (file === 'startup.json') data.quality = 'Impossible'
  }), /startup choice.*quality/)
  await assert.rejects(edited((file, data) => {
    if (file === 'scenes.json') data['Hidden Sanctuary'].options.foamm = 5
  }), /Hidden Sanctuary.*foamm/)
})

test('one JSON edit reaches the gate in every strip, return and master without moving a saved key', async () => {
  const m = await edited((file, data) => {
    if (file === 'gate.json')
      Object.assign(data.audioGateAttack, { default: 2, label: 'Opening', max: 120, help: 'Time to open.' })
  })
  assert.deepEqual(m.settingNames, original.settingNames)
  assert.deepEqual(Object.keys(m.controls), Object.keys(original.controls))
  assert.deepEqual(m.insertOwners, original.insertOwners)
  const tracks = new Set()
  for (const [key, owner] of m.insertOwners) {
    if (owner.key !== 'audioGateAttack') {
      assert.deepEqual(m.controls[key], original.controls[key], key)
      assert.equal(m.defaults[key], original.defaults[key], key)
      continue
    }
    tracks.add(owner.id)
    assert.equal(m.defaults[key], 2, key)
    const [label, ...range] = m.controls[key]
    assert.match(label, /Gate · Opening$/)
    assert.deepEqual(range, [0.1, 120, 0.1, 'ms'])
    assert.match(m.insertAdvice[key], /Time to open\.$/)
  }
  assert.deepEqual(tracks, new Set([...m.insertOwners.values()].map(owner => owner.id)))
  assert.ok(tracks.has('Master') && tracks.has('TapeA') && tracks.has('TapeB'))
})

test('menu edits, names, search and guide text leave editor ownership intact', async () => {
  const m = await edited((file, data) => {
    if (file === 'titles.json') data.opium = 'Poppy field'
    if (file === 'apps.json') Object.assign(data.opium, {
      words: 'testpoppy', glyph: 'M1 1h2', tags: ['petals', 'testflower', 'pods'],
      use: 'Plant flowers.', lore: 'A secretword.',
    })
    if (file === 'menu.json') {
      const groups = data.columns.flat()
      const source = groups.find(g => g.ids.includes('opium'))
      source.ids.splice(source.ids.indexOf('opium'), 1)
      groups.find(g => g.heading === 'Image').ids.unshift('opium')
      data.families.Picture = '#123456'
    }
  })
  assert.deepEqual(Object.keys(m.appDirectory), Object.keys(original.appDirectory))
  assert.deepEqual(m.appDirectory.opium.keys, original.appDirectory.opium.keys)
  assert.equal(m.appDirectory.opium.title, 'Poppy field')
  assert.equal(m.appGlyph('opium'), 'M1 1h2')
  assert.equal(m.appNotes.opium.use, 'Plant flowers.')
  assert.equal(m.appNotes.opium.lore, 'A secretword.')
  assert.deepEqual(m.findApps('testpoppy').ids, ['opium'])
  assert.deepEqual(m.findApps('#testflower').ids, ['opium'])
  assert.deepEqual(m.findApps('secretword').ids, [])
  assert.equal(m.findApps().groups.flat().find(group => group.label === 'Image').ids[0], 'opium')
  assert.equal(m.familyOf('opium'), 'Picture')
  assert.equal(m.families.Picture, '#123456')
})

test('reject conflicting titles, repeated IDs, unrecognized fields and invalid mixer templates', async () => {
  for (const [file, edit, error] of [
    ['titles.json', data => { data.opium = 'Mixer' }, /ambiguous app title.*opium/],
    ['menu.json', data => { data.columns[0][0].ids.push('opium') }, /repeated.*opium/],
    ['apps.json', data => { data.opium.keys = [] }, /configuration.*opium/],
    ['tools.json', data => { data.orbit.tags.pop() }, /configuration.*orbit/],
    ['gate.json', data => { data.audioGateAttack.step = -1 }, /configuration.*audioGateAttack/],
    ['blkhole.json', data => { data.audioHoleModel.max = 50 }, /maximum.*audioHoleModel/],
  ]) {
    await assert.rejects(edited((name, data) => { if (name === file) edit(data) }), error)
  }
})

test('moving a slider changes its panel without moving a setting or claiming another editor’s keys', async () => {
  const m = await edited((file, data) => {
    if (file === 'sliders.json') data.campfire.heat.unshift(data.campfire.bed.pop())
  })
  assert.deepEqual(m.appDirectory.campfire.keys, original.appDirectory.campfire.keys)
  assert.deepEqual(m.settingNames, original.settingNames)
  assert.deepEqual(m.fireGroups.bed, original.fireGroups.bed.slice(0, -1))
  assert.deepEqual(m.fireGroups.heat, [original.fireGroups.bed.at(-1), ...original.fireGroups.heat])
  await assert.rejects(edited((file, data) => {
    if (file === 'sliders.json') data.hush.coat.push('poppySway')
  }), /hush.coat.poppySway/)
  await assert.rejects(edited((file, data) => {
    if (file === 'sliders.json') data.opium.stems.pop()
  }), /Missing sliders in opium/)
})
