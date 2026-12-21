import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { defaults, controls, horizons, skies } from './src/sim/settings'
      export { exactValue, applyPatch } from './src/sim/recipe'
      export * from './src/sim/skybox-programs'
      export { terminal, codeRecipes } from './src/sim/night-effects'
      export { suns, sunRecipes } from './src/sim/suns'
      export { searchSettings, settingLabel } from './src/ui/catalog'
      export { searchPaths } from './src/ui/paths'
      export { instruments, instrumentEntry } from './src/ui/instrument-catalog'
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

const imageKeys = [
  'backdrop', 'skyYaw', 'skyRise', 'skyPower', 'skyContrast', 'skySaturation', 'skyBlur', 'skyDrift',
]
const sunKeys = ['sky', 'sun', 'elevation', 'sunlight', 'sunHalo', 'sunRadius']
const airKeys = ['aerialHaze', 'hazeHue', 'hazeAltitude', 'hazeClouds']
const iceKeys = ['halo', 'sundogs', 'haloRadius', 'haloWidth', 'dispersion', 'pillar', 'outerArc', 'parhelion']
const galaxyKeys = ['galaxyGain', 'galaxyTilt', 'nebula', 'eclipse', 'stars']
const digitalKeys = Object.keys(m.terminal.controls)
const companionKeys = Object.keys(m.suns.controls)
const skyKeys = [...imageKeys, ...airKeys]

test('Sky programs reproduce exactly, keeping worlds, audio, orbits, mappings and unrelated sky banks', () => {
  const base = {
    ...m.defaults, gravity: 1.62, planet: 0.87, skyDrift: 1.21, routes: { skyDrift: 5 }, sunBPower: 1.5,
    audioLevel: 0.52, orreryEnabled: true, orreryDay: 36.7, galaxyTilt: 12, halo: 0.9, aerialHaze: 0.81,
  }
  for (const [recipes, expected, initial] of [
    [m.skyboxPrograms, [...skyKeys, ...galaxyKeys, ...digitalKeys], {}],
    [m.sunlightPrograms, sunKeys, {}],
    [m.icePrograms, iceKeys, {}],
    [m.airPrograms, airKeys, {}],
    [m.sunRecipes, companionKeys, m.suns.defaults],
    [m.codeRecipes, ['backdrop', ...digitalKeys], m.terminal.defaults],
  ]) {
    for (const [name, recipe] of Object.entries(recipes)) {
      const patch = { ...initial, ...recipe }
      assert.ok(Object.keys(patch).length, name)
      if (recipes === m.skyboxPrograms) {
        assert.ok(skyKeys.every(key => Object.hasOwn(patch, key)), name)
        assert.ok(m.horizons.includes(patch.backdrop), name)
        assert.ok(m.skies.includes(m.sunlightPrograms[name].sky), name)
        assert.ok(sunKeys.every(key => !(key in patch)), name)
      }
      let manual = base
      for (const [key, value] of Object.entries(patch)) {
        assert.ok(expected.includes(key), `${name} edited ${key}`)
        if (typeof value === 'number') assert.equal(m.exactValue(key, String(value)), value, `${name} ${key}`)
        manual = m.applyPatch(manual, { [key]: value })
      }
      const applied = m.applyPatch(base, patch)
      assert.deepEqual(manual, applied, name)
      assert.deepEqual(applied, { ...base, ...patch }, name)
    }
  }
})

test('Skybox search has one owner per control and preserves existing World keywords', () => {
  const app = 'Apps › SKYYB0X1000'
  const keys = [...imageKeys, ...airKeys, ...galaxyKeys, ...digitalKeys]
  for (const key of [...sunKeys, ...iceKeys, ...companionKeys])
    assert.deepEqual(Object.keys(m.instruments).filter(id=>m.instruments[id].keys.includes(key)),['orrery'], key)
  assert.deepEqual([...m.skyboxKeys].sort(), keys.sort())
  for (const key of m.skyboxKeys) {
    const owners = Object.values(m.instruments).filter((spec) => spec.keys.includes(key))
    assert.deepEqual(owners.map((spec) => spec.title), ['SKYYB0X1000'], key)
    assert.deepEqual(m.searchPaths(key), [app], key)
    const label = m.settingLabel(key)
    assert.equal(m.searchSettings(`${app} › ${label}`)[0], key)
    if (imageKeys.includes(key))
      assert.ok(m.searchSettings(`World ${key === 'backdrop' ? '' : 'Horizon '}${label}`).includes(key))
  }
  for (const query of ['SKYYB0X1000', 'skybox 1000', 'stadium sky'])
    assert.equal(m.searchSettings(query)[0], 'backdrop')
})

test('Search focuses live prerequisites without activating the effect or replacing the manual sky', () => {
  const initial = Object.freeze({ ...m.defaults, sky: 'Moonlight' })
  assert.equal(m.skyboxEntry('gravity', initial), undefined)
  for (const [key, fallback, options] of [
    ['codeArc', 'backdrop'], ['codeTrail', 'backdrop', { backdrop: 'ASCII sky' }],
    ['codeSpeed', 'codeGlow', { backdrop: 'Matrix rain', codeGlow: 0 }],
    ['galaxyTilt', 'backdrop'], ['stars', 'backdrop', { sky: 'Sunlight' }],
    ['eclipse', 'backdrop', { backdrop: 'Red eclipse', orreryEnabled: true }],
    ['skyBlur', 'backdrop', { backdrop: 'Aurora' }], ['skyRise', 'backdrop'], ['skyYaw', 'backdrop'],
    ['hazeAltitude', 'aerialHaze'], ['hazeClouds', 'aerialHaze', { aerialHaze: 0.01 }],
    ['parhelion', 'sundogs'], ['dispersion', 'halo'], ['sunBHalo', 'sunBPower'],
    ['sunCTrack', 'sunCPower', { sunCPower: 1 }], ['sunCHue', 'sunCTint', { sunCPower: 1, sunCTint: 0 }],
    ['sunHalo', 'sunlight', { sunlight: 0 }], ['sundogs', 'sunlight', { sunlight: 0 }],
    ['sun', 'orreryBearing', { orreryEnabled: true }], ['elevation', 'orreryHour', { orreryEnabled: true }],
    ['sunRadius', 'orrerySun', { orreryEnabled: true }],
  ]) {
    const settings = Object.freeze({ ...initial, ...options })
    const { focus, hint } = m.instrumentEntry(key, settings)
    assert.equal(focus, fallback, key)
    assert.ok(hint?.length, key)
  }
  const active = new Set()
  for (const backdrop of m.horizons) {
    for (const orreryEnabled of [false, true]) {
      const settings = { ...initial, backdrop, orreryEnabled, aerialHaze: 1, hazeClouds: 1,
        sundogs: 1, halo: 1, sunBPower: 1, sunCPower: 1 }
      for (const key of m.skyboxKeys) {
        const { focus } = m.instrumentEntry(key, settings)
        if (focus === key) active.add(key)
      }
    }
  }
  assert.deepEqual(active, new Set(m.skyboxKeys))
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
