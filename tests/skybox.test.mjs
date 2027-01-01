import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { presets, preset, defaults, controls, horizons, skies } from './packages/waterfall-core/src/sim/settings'
      export { exactValue, applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export * from './packages/waterfall-core/src/sim/skybox-programs'
      export { terminal, codeRecipes } from './packages/waterfall-core/src/sim/night-effects'
      export { suns, sunRecipes } from './packages/waterfall-core/src/sim/suns'
      export { searchSettings, settingLabel } from './packages/waterfall-core/src/ui/catalog'
      export { searchPaths } from './packages/waterfall-core/src/ui/paths'
      export { validateSettings, presetPatch, restorePatch } from './packages/waterfall-core/src/sim/config'
      export { findApps } from './packages/waterfall-core/src/ui/app-directory'
      export { instruments } from './packages/waterfall-core/src/ui/instrument-catalog'
      export { instrumentEntry } from './packages/waterfall-core/src/ui/instrument-entry'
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
const positions = ['sun', 'elevation', 'sunRadius']
const lightKeys = ['sky', 'sunlight', 'sunHalo']
const airKeys = ['aerialHaze', 'hazeHue', 'hazeAltitude', 'hazeClouds']
const iceKeys = ['halo', 'sundogs', 'haloRadius', 'haloWidth', 'dispersion', 'pillar', 'outerArc', 'parhelion']
const galaxyKeys = ['galaxyGain', 'galaxyTilt', 'nebula', 'eclipse', 'stars']
const digitalKeys = Object.keys(m.terminal.controls)
const companionKeys = Object.keys(m.suns.controls)
const skyKeys = [...imageKeys, ...airKeys]

test('sun columns are off in older scenes and keep their strength in edited links', () => {
  const old = { ...m.preset(0) }
  delete old.sunColumns
  assert.equal(m.validateSettings(old).sunColumns, 0)
  for (const sunColumns of [0, 145, 200]) {
    const s = m.validateSettings({ ...old, sunColumns })
    const patch = m.presetPatch(0, s)
    assert.equal(patch.sunColumns, sunColumns || undefined)
    assert.deepEqual(m.restorePatch(0, patch, assert.fail), s)
  }
})

test('Sky programs reproduce exactly, keeping worlds, audio, orbits, mappings and unrelated sky banks', () => {
  const base = {
    ...m.defaults, gravity: 1.62, planet: 0.87, skyDrift: 1.21, routes: { skyDrift: 5 }, sunBPower: 1.5,
    audioLevel: 0.52, orreryEnabled: true, orreryDay: 36.7, galaxyTilt: 12, halo: 0.9, aerialHaze: 0.81,
  }
  for (const [recipes, expected, initial] of [
    [m.skyboxPrograms, [...skyKeys, ...galaxyKeys, ...digitalKeys], {}],
    [m.sunlightPrograms, lightKeys, {}],
    [m.placementPrograms, positions, {}],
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
        assert.ok([...lightKeys, ...positions].every(key => !(key in patch)), name)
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
  for (const key of [...positions, ...companionKeys])
    assert.deepEqual(Object.keys(m.instruments).filter(id=>m.instruments[id].keys.includes(key)),['orrery'], key)
  assert.equal(m.instruments.suno.title, 'SunO)))')
  assert.equal(m.instruments.suno.group, 'Sky')
  assert.equal(m.instruments.suno.bus, undefined)
  assert.deepEqual(m.findApps('SunO)))').ids, ['suno'])
  for (const query of ['sunlight', 'sundogs', 'ice crystals', 'lightmap']) assert.deepEqual(m.findApps(query).ids, ['suno'])
  assert.deepEqual([...m.sunoKeys].sort(), [...lightKeys, ...iceKeys, 'shafts', 'ambient', 'bankLightmap', 'starlight', 'shadows', 'shadowFloor', 'penumbra', 'sunRelief', 'contactShade', 'sunColumns'].sort())
  for (const key of m.sunoKeys) {
    assert.deepEqual(Object.keys(m.instruments).filter(id=>m.instruments[id].keys.includes(key)), ['suno'], key)
    assert.deepEqual(m.searchPaths(key), ['Apps › SunO)))'], key)
    assert.equal(m.searchSettings('Apps › SunO))) › ' + m.settingLabel(key))[0], key)
  }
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
  for (const sunCPower of [0, 1]) {
    const lit = { ...initial, sunlight: 1, sunCPower }
    assert.equal(m.instrumentEntry('sunColumns', lit).focus, 'sunColumns')
  }
  for (const [key, fallback, options] of [
    ['codeArc', 'backdrop'], ['codeTrail', 'backdrop', { backdrop: 'ASCII sky' }],
    ['codeSpeed', 'codeGlow', { backdrop: 'Matrix rain', codeGlow: 0 }],
    ['galaxyTilt', 'backdrop'], ['stars', 'backdrop', { sky: 'Sunlight' }],
    ['eclipse', 'backdrop', { backdrop: 'Red eclipse', orreryEnabled: true }],
    ['skyBlur', 'backdrop', { backdrop: 'Aurora' }], ['skyRise', 'backdrop'], ['skyYaw', 'backdrop'],
    ['hazeAltitude', 'aerialHaze'], ['hazeClouds', 'aerialHaze', { aerialHaze: 0.01 }],
    ['parhelion', 'sundogs'], ['dispersion', 'halo'], ['sunBHalo', 'sunBPower'],
    ['sunCTrack', 'sunCPower', { sunCPower: 1 }], ['sunCHue', 'sunCTint', { sunCPower: 1, sunCTint: 0 }],
    ['sun', 'sun', { sunlight: 0 }], ['shafts', 'sunlight', { sunlight: 0 }], ['sunColumns', 'sunlight', { sunlight: 0 }],
    ['bankLightmap', 'ambient', { ambient: 0 }],
    ['shadowFloor', 'shadows', { shadows: false }], ['penumbra', 'shadows', { shadows: false }],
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

test('Lighting, ice and placement patches commute in either motion mode and survive old settings and sparse links', () => {
  const index = m.presets.findIndex(scene => scene.name === 'Lunar Falls')
  for (const orreryEnabled of [false, true]) {
    const base = {
      ...m.preset(index), orreryEnabled, orreryRate: -.004, orreryDay: 33.4,
      sun: 133, elevation: 62, sunRadius: 1.74, ambient: 1.23, shadowFloor: .88, shadows: false,
      shafts: 157, penumbra: .43, starlight: .047, routes: { sunlight: 17, sundogs: 5, sun: 8 },
    }
    for (const [name, light] of Object.entries(m.sunlightPrograms)) {
      assert.deepEqual(Object.keys(light).sort(), [...lightKeys].sort())
      const placement = m.placementPrograms[name]
      assert.deepEqual(Object.keys(placement).sort(), [...positions].sort())
      const crystals = m.icePrograms['Diamond dust']
      const illuminated = m.applyPatch(m.applyPatch(base, light), crystals)
      const placed = m.applyPatch(illuminated, placement)
      assert.deepEqual(placed, m.applyPatch(m.applyPatch(m.applyPatch(base, placement), crystals), light))
      assert.deepEqual(illuminated, { ...base, ...light, ...crystals })
    }
    const state = m.applyPatch(base, { ...m.sunlightPrograms['Last rays'], ...m.icePrograms['Diamond dust'] })
    assert.deepEqual(m.validateSettings(JSON.parse(JSON.stringify(state))), state)
    const patch = m.presetPatch(index, state)
    assert.deepEqual(m.restorePatch(index, patch, assert.fail), state)
  }
})
