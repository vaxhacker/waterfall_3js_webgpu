import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { m } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { poppies, poppyChoices } from './src/sim/poppies'
      export { assignable } from './src/sim/destinations'
      export { lockGroups, shuffleDefaults } from './src/sim/random'
      export { randomScene } from './src/sim/config'
      export { poppyBank } from './src/ui/poppies'
      export { searchSettings } from './src/ui/catalog'
      export { settingLocations } from './src/ui/setting-locations'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { poppies, poppyChoices, assignable, lockGroups, shuffleDefaults, randomScene, poppyBank, searchSettings, settingLocations } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const off = { ...poppies.defaults, ...poppyChoices }
const keys = Object.keys(off)

test('every scene starts without poppies', () => {
  for (let i = 0; i < m.presets.length; i++) {
    const s = m.preset(i)
    for (const key of keys) assert.equal(s[key], off[key], m.presets[i].name + ' ' + key)
  }
})

test('saved scenes keep their bytes, and older ones open without poppies', () => {
  for (const index of [0, 45, 130]) {
    const s = m.preset(index), rig = new m.CameraRig()
    rig.frame(s)
    const save = (settings) => m.sceneJSON(settings, rig, new m.Simulation(), index)
    const text = save(s)
    for (const key of keys) assert.ok(!text.includes(`"${key}"`), key)
    assert.deepEqual(m.validateSettings(JSON.parse(text).settings), s)
    const grown = { ...s, poppies: 64, poppyKind: 'Corn poppy', poppyStage: 88, poppyCuts: 3 }
    assert.deepEqual(m.validateSettings(JSON.parse(save(grown)).settings), grown)
    assert.deepEqual(m.presetPatch(index, grown),
      { ...m.presetPatch(index, s), poppies: 64, poppyKind: 'Corn poppy', poppyStage: 88, poppyCuts: 3 })
  }
  assert.throws(() => m.validateSettings({ ...m.preset(0), poppyKind: 'Rose' }))
})

test('the folder holds every poppy setting once, and search finds them', () => {
  const shown = [...poppyBank.fields, ...poppyBank.groups.flatMap((group) => group.fields)]
  assert.deepEqual([...shown].sort(), [...keys].sort())
  const placed = settingLocations['World › Poppies']?.split(' ')
  assert.deepEqual([...(placed ?? [])].sort(), [...keys].sort())
  assert.equal(searchSettings('poppy')[0], 'poppies')
  assert.equal(searchSettings('opium')[0], 'poppies')
  assert.ok(searchSettings('seed pod').includes('poppyWax'))
})

test('Plants locks them, and random scenes leave them out', () => {
  assert.ok(keys.every((key) => lockGroups.Plants.includes(key)))
  for (const wild of [true, false]) {
    const { settings } = randomScene(m.preset(3), { ...shuffleDefaults, seed: 'waterfall', wild })
    for (const key of keys) assert.equal(settings[key], off[key], key)
  }
})

test('every dial can be automated', () => {
  assert.ok(Object.keys(poppies.controls).every(assignable))
})
