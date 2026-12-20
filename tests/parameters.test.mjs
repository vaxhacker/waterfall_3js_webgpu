import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { defaults } from './src/sim/settings'
      export { advice } from './src/ui/advice'
      export { searchSettings, settingLabel } from './src/ui/catalog'
      export { searchPaths } from './src/ui/paths'
      export { presetHint, sectionHint } from './src/ui/parameter-help'
    `,
    resolveDir: process.cwd(),
  },
  platform: 'node',
  bundle: true,
  format: 'esm',
  write: false,
  target: 'es2022',
})
const { defaults, advice, searchSettings, settingLabel, searchPaths, presetHint, sectionHint } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

test('every control has a useful hint and can be found by its visible name and section', () => {
  const destinations = new Map()
  for (const [key, value] of Object.entries(defaults)) {
    if (typeof value === 'object') continue
    const label = settingLabel(key)
    const hint = advice[key]
    assert.ok(label?.trim(), key)
    assert.ok(hint?.trim() && hint !== label, key)
    assert.doesNotMatch(hint, /\b(?:undefined|NaN)\b|\[object Object\]/, key)
    assert.ok(searchSettings(label).slice(0, 20).includes(key), label)
    for (const path of searchPaths(key)) {
      assert.notEqual(path, 'Simulation', `Missing location for ${key}. Regenerate with --interface --write-paths.`)
      const name = path + ' › ' + label
      assert.ok(!destinations.has(name), `${name} labels both ${destinations.get(name)} and ${key}`)
      destinations.set(name, key)
      assert.equal(searchSettings(name)[0], key, name)
    }
  }
})

test('search distinguishes duplicate names by location and preserves audio aliases', () => {
  const firstFive = (text, key) => assert.ok(searchSettings(text).slice(0, 5).includes(key), text)
  firstFive('audio visualizer', 'chainDepth')
  firstFive('mic', 'chainGain')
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

test('sections preview controls and presets identify settings, units and scope', () => {
  assert.match(sectionHint('Input EQ', 'details'), /Playback/)
  assert.match(sectionHint('Wind & gusts', 'group'), /[Ww]ind|[Gg]ust/)
  const hint = presetHint({ chainCompress: true, chainCompRatio: 8, chainCompThreshold: -32 })
  assert.match(hint, /Compress external input on/)
  assert.match(hint, /Compression ratio 8:1/)
  assert.match(hint, /1 more setting/)
  assert.equal(presetHint({ customField: 25 }), undefined)
})
