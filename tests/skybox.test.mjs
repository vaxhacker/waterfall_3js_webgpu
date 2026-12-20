import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { defaults, controls, horizons, skies } from './src/sim/settings'
      export { exactValue, applyPatch } from './src/sim/recipe'
      export { skyboxKeys, skyboxPrograms, hasPanorama } from './src/sim/skybox-programs'
      export { searchSettings, settingLabel } from './src/ui/catalog'
      export { searchPaths } from './src/ui/paths'
      export { instruments } from './src/ui/instrument-catalog'
    `,
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const m = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

test('Sky presets can be rebuilt from the same visible controls, with no camera, sound or orbit changes', () => {
  const keys = [
    ...m.skyboxKeys,
    'sky',
    'sun',
    'elevation',
    'sunlight',
    'aerialHaze',
    'hazeHue',
    'hazeAltitude',
    'hazeClouds',
  ]
  const base = { ...m.defaults, gravity: 1.62, planet: 0.87, skyDrift: 1.21, routes: { skyDrift: 5 } }
  for (const [name, patch] of Object.entries(m.skyboxPrograms)) {
    assert.deepEqual(Object.keys(patch).sort(), keys.slice().sort(), name)
    assert.ok(m.horizons.includes(patch.backdrop) && m.skies.includes(patch.sky), name)
    let manual = base
    for (const [key, value] of Object.entries(patch)) {
      if (typeof value === 'number') assert.equal(m.exactValue(key, String(value)), value, `${name} ${key}`)
      manual = m.applyPatch(manual, { [key]: value })
    }
    const applied = m.applyPatch(base, patch)
    assert.deepEqual(manual, applied, name)
    assert.deepEqual(applied, { ...base, ...patch }, name)
  }
})

test('Skybox search has one owner per control and preserves existing World keywords', () => {
  const app = 'Apps › SKYYB0X1000'
  for (const key of m.skyboxKeys) {
    const owners = Object.values(m.instruments).filter((spec) => spec.keys.includes(key))
    assert.deepEqual(
      owners.map((spec) => spec.title),
      ['SKYYB0X1000'],
    )
    assert.deepEqual(m.searchPaths(key), [app])
    const label = m.settingLabel(key)
    assert.equal(m.searchSettings(`${app} › ${label}`)[0], key)
    assert.ok(m.searchSettings(`World ${key === 'backdrop' ? '' : 'Horizon '}${label}`).includes(key))
  }
  for (const query of ['SKYYB0X1000', 'skybox 1000', 'stadium sky'])
    assert.equal(m.searchSettings(query)[0], 'backdrop')
  for (const key of ['sun', 'elevation', 'sky']) assert.ok(m.searchPaths(key)[0].startsWith('World'))
})

test('A daylit woodland and all explicit skyboxes can be positioned', () => {
  for (const backdrop of m.horizons) {
    const photo = backdrop !== 'Landscape'
    const sky = { ...m.defaults, backdrop }
    assert.equal(m.hasPanorama(sky), true)
    for (const patch of [
      { foliage: false },
      { space: 'Orbit' },
      { region: 'Outer space' },
      { sky: 'Moonlight' },
    ])
      assert.equal(m.hasPanorama({ ...sky, ...patch }), photo)
  }
})
