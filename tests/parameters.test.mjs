import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { legacyControlKey } from './packages/waterfall-core/src/sim/legacy-controls'
      export { defaults } from './packages/waterfall-core/src/sim/settings'
      export { advice } from './packages/waterfall-core/src/ui/advice'
      export { searchSettings, settingLabel } from './packages/waterfall-core/src/ui/catalog'
      export { searchPaths, inspectorPath, inspectorGroup } from './packages/waterfall-core/src/ui/paths'
      export { presetHint, sectionHint } from './packages/waterfall-core/src/ui/parameter-help'
    `,
    resolveDir: process.cwd(),
  },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const { legacyControlKey, defaults, advice, searchSettings, settingLabel, searchPaths, inspectorPath, inspectorGroup, presetHint, sectionHint } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

test('every control has a useful hint and can be found by its visible name and section', () => {
  const destinations = new Map()
  for (const [key, value] of Object.entries(defaults)) {
    // A structured setting starts as an object, or unset.
    if (typeof value === 'object' || value === undefined) continue
    const label = settingLabel(key)
    if (legacyControlKey(key)) {
      assert.ok(!searchSettings(label).includes(key), key)
      assert.ok(!searchSettings(key).includes(key), key)
      continue
    }
    const hint = advice[key]
    assert.ok(label?.trim(), key)
    assert.ok(hint?.trim() && hint !== label, key)
    assert.doesNotMatch(hint, /\b(?:undefined|NaN)\b|\[object Object\]/, key)
    assert.ok(searchSettings(label).slice(0, 20).includes(key), label)
    for (const path of searchPaths(key)) {
      assert.notEqual(path, 'Explorer', `Missing location for ${key}. Regenerate with --interface --write-paths.`)
      const name = path + ' › ' + label
      assert.ok(!destinations.has(name), `${name} labels both ${destinations.get(name)} and ${key}`)
      destinations.set(name, key)
      assert.equal(searchSettings(name)[0], key, name)
    }
  }
})

test('regional weather and its former section names resolve to Local Forecast', () => {
  for (const [query, key] of [
    ['Weather & storms', 'weather'], ['Hail', 'weather'], ['Weather preset', 'weather'],
    ['Wind & gusts', 'wind'], ['Side drift', 'slant'], ['Weather intensity', 'rain'],
    ['Weather mist drift', 'mistDrift'], ['Gust period', 'gustPeriod'], ['Lightning', 'lightning'],
    ['Wetness', 'wetness'], ['Snow fluffiness', 'fluff'],
  ]) {
    assert.equal(searchSettings(query)[0], key, query)
    assert.deepEqual(searchPaths(key), ['Apps › Local Forecast'])
  }
  assert.deepEqual(searchPaths('boltType'), ['World › Lightning'])
  assert.deepEqual(searchPaths('veil'), ['Apps › Textures'])
})

test('ALT4R owns the existing altar and glow along with the engraving controls', () => {
  for (const [query,key] of [
    ['ALT4R','altar'], ['altar','altar'], ['shrine','altar'], ['Altar & bats','altar'],
    ['Altar glow','sigil'], ['sigil','altarMark'], ['upright star','altarMark'],
    ['Solar wheel','altarMark'], ['Shrine finish','altarStone'], ['Shrine form','altarForm'],
    ['Edge light','altarTrim'], ['Gold leaf','altarGilt'],
  ]) {
    assert.equal(searchSettings(query)[0],key,query)
    assert.deepEqual(searchPaths(key),['Apps › ALT4R'])
  }
})

test('Explorer finds the same solar controls by their Encascada and Orrery labels', () => {
  for (const name of ['Height of the sun', 'Sun height', 'Sun elevation'])
    assert.equal(searchSettings(name)[0], 'elevation', name)
  assert.equal(searchSettings('Sun bearing')[0], 'sun')
})

test('Beamz keeps the old inspector names, lamp prefixes and new direct labels searchable', () => {
  for (const [name, key] of [
    ['Beamz', 'keyPower'], ['World Key light Beam & aim Beam half-angle', 'keyCone'],
    ['World Fill light Strip light Visible tube', 'fillHousing'], ['Rim light Color temperature', 'rimKelvin'],
    ['Key light Circuit mix', 'keyBallast'], ['Rim light Fluorescent response', 'rimBallast'],
    ['World Fluorescent circuits Outage & restart Restart period', 'tubeFaultTime'],
    ['Fluorescent circuits Timing by row Shared phase', 'tubeSync'],
    ['Light in mist Moving haze', 'lampTexture'],
    ['Fluid Whitewater Backlit water Forward light bias', 'beamFocus'],
    ['Render Lens flare Lamp flare', 'lampFlare'],
  ]) {
    assert.equal(searchSettings(name)[0], key, name)
    assert.deepEqual(searchPaths(key), ['Apps › Beamz'])
  }
  for (const [name, key] of [
    ['Celestial light Shadow lift', 'shadowFloor'], ['Render Light & texture Light shafts', 'shafts'],
    ['Sun beams', 'shafts'], ['SunO)))', 'sunlight'], ['Sunlight', 'sunlight'],
    ['Render Sun shadows', 'shadows'], ['Sundogs', 'sundogs'], ['Ice halo', 'halo'],
  ]) {
    assert.equal(searchSettings(name)[0], key, name)
    assert.deepEqual(searchPaths(key), ['Apps › SunO)))'])
  }
  for (const [name, key] of [
    ['Moon shafts', 'moonShafts'], ['Moon beams', 'moonShafts'], ['Moonbow', 'bowMoon'], ['Moonlight', 'moonLight'],
  ]) {
    assert.equal(searchSettings(name)[0], key, name)
    assert.deepEqual(searchPaths(key), ['Apps › Moonbeamz'])
  }
  for (const [name, key] of [['Sun azimuth', 'sun']]) {
    assert.equal(searchSettings(name)[0], key, name)
    assert.deepEqual(searchPaths(key), ['Apps › Orrery'])
  }
})

test('Waterline camera controls resolve to GR1PH4ND and underwater sound controls to Sens0R', () => {
  for (const [query,key] of [
    ['underwater camera','diveEnabled'], ['dive','diveEnabled'], ['scrub height','diveHeight'],
    ['dive duration','diveEase'], ['repeat dive','diveLoop'], ['surface travel','diveTravel'],
    ['dive period','divePeriod'], ['underwater bubbles','diveBubbles'], ['wet lens','diveWet'],
    ['drip drying','diveDry'], ['underwater muffle','diveMuffle'], ['underwater lowpass','diveCutoff'],
  ]) {
    assert.equal(searchSettings(query)[0],key,query)
    assert.deepEqual(searchPaths(key),[key === 'diveMuffle' || key === 'diveCutoff' ? 'Apps › Sens0R' : 'Apps › GR1PH4ND'])
  }
})

test('camera and focus searches resolve to LENS', () => {
  for (const [query, key] of [['camera lens', 'lensMm'], ['autofocus', 'followFocus'],
    ['manual focus', 'focus'], ['pick once', 'focus'], ['depth of field', 'aperture'], ['iris blades', 'blades']]) {
    assert.equal(searchSettings(query)[0], key, query)
    assert.deepEqual(searchPaths(key), ['Apps › LENS'])
  }
})

test('the local hemp appearance and its material controls resolve through Growroom', () => {
  for (const [query, key] of [
    ['Growroom', 'foliage'],
    ['Vegetation & hemp', 'foliage'],
    ['greenhouse', 'foliage'],
    ['Planting pattern', 'plantLayout'],
    ['low screen of green', 'hempForm'],
    ['Northern Lights', 'hempForm'],
    ['cannabis buds', 'hempFlower'],
    ['trichomes', 'hempResin'],
    ['hemp fibers', 'hempFiber'],
    ['leaflet width', 'hempWidth'],
    ['hemp tint', 'hempTint'],
  ]) {
    assert.ok(searchSettings(query).slice(0, 3).includes(key), query)
    assert.deepEqual(searchPaths(key), ['Apps › Growroom'])
  }
})

test('search distinguishes duplicate names by location and preserves audio aliases', () => {
  const firstFive = (text, key) => assert.ok(searchSettings(text).slice(0, 5).includes(key), text)
  firstFive('audio visualizer', 'chainDepth')
  firstFive('mic', 'chainGain')
  firstFive('field mics', 'audioFieldRigEnable')
  firstFive('quad recording', 'audioFieldRigEnable')
  firstFive('field reverb', 'audioFieldRigSpace')
  firstFive('360 mic', 'audioFieldMic1Model')
  firstFive('tab audio', 'chainGain')
  firstFive('water impacts', 'senseContacts')
  firstFive('audio input trim', 'chainGain')
  firstFive('sky sunlight azimuth', 'sun')
  firstFive('lens flare sun azimuth', 'sun')
  firstFive('spray rainbows sun azimuth', 'sun')
  firstFive('Mixer falls dry gain', 'audioMixFallsDry')
  firstFive('Input EQ bass gain', 'chainEqAGain')
  firstFive('Output EQ bass gain', 'audioEqAGain')
  firstFive('upstream river channel width', 'riverWidth')
  firstFive('lightning channel width', 'boltWidth')
})

test('section names and music terms lead to controls in the intended studios', () => {
  for (const [query, key] of [
    ['print curve', 'toneMix'],
    ['crayons', 'zoneSheetCrayon'],
    ['palette', 'paletteAmount'],
    ['scene macros', 'macro1'],
    ['mixer', 'audioLevel'],
    ['grain links', 'audioGrains'],
    ['music tempo', 'audioTempo'],
    ['branches', 'branchCover'],
    ['wet patterns', 'patternMix'],
    ['dye and flow prints', 'dyeEnabled'],
    ['LFO', 'shapeA'],
  ]) assert.equal(searchSettings(query, defaults)[0], key, query)
  assert.ok(searchSettings('branches').includes('branchRoots'))
  assert.ok(searchSettings('dye and flow prints').includes('dyeDose'))
  assert.ok(!searchSettings('color mask').some((key) => key.startsWith('tone')))
})

test('search explains the river link when a control is hidden by the current mode', () => {
  for (const [key, linked] of [['riverVelocity', true], ['riverSpeed', false]]) {
    const path = inspectorPath(key, linked)
    assert.match(path, /Link to waterfall/)
    assert.equal(inspectorGroup(path), undefined)
    assert.equal(inspectorPath(key, !linked), 'Apps › Upstream River')
  }
})

test('sections preview controls and presets identify settings, units and scope', () => {
  assert.match(sectionHint('Input EQ', 'details'), /Playback/)
  assert.match(sectionHint('Plant movement', 'group'), /Wind sway|Hemp bend/)
  const hint = presetHint({ chainCompress: true, chainCompRatio: 8, chainCompThreshold: -32 })
  assert.match(hint, /Compress external input on/)
  assert.match(hint, /Compression ratio 8:1/)
  assert.match(hint, /1 more setting/)
  assert.equal(presetHint({ customField: 25 }), undefined)
})

test('former Demoscene, Julia set and Fractal detail searches open the correct app', () => {
  for (const [term, key, name] of [
    ['SCENE.EXE', 'demo', 'SCENE.EXE'], ['Demoscene', 'demo', 'SCENE.EXE'],
    ['Kaleidoscope', 'demo', 'SCENE.EXE'], ['Liquid glass', 'demo', 'SCENE.EXE'],
    ['Julia set', 'julia', 'JUL1A FRACTER'], ['JUL1A FRACTER', 'julia', 'JUL1A FRACTER'],
    ['Mandelbrot', 'orbitPlane', 'JUL1A FRACTER'], ['Burning ship', 'orbitFold', 'JUL1A FRACTER'],
    ['Fractal detail', 'detailGain', 'JUL1A FRACTER'],
  ]) {
    assert.equal(searchSettings(term)[0], key, term)
    assert.deepEqual(searchPaths(key), ['Apps › ' + name])
  }
})
