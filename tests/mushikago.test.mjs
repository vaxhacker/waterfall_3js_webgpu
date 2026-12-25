import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/simulation/instruments/mushikago/mushikago'
      export { wildlife, cricketPhrase } from './src/simulation/instruments/aviary/wildlife'`,
    resolveDir: process.cwd(),
  },
  platform: 'node', format: 'esm', bundle: true, write: false, target: 'es2022',
})
const { wildlife, cricketPhrase, mushikagoKeys, mushikagoPresets } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const patches = Object.values(mushikagoPresets)

test('the seven Mushikago presets change only editable cricket voicing, never power, level or other wildlife', () => {
  const keys = Object.keys(wildlife.controls).filter(key => key.startsWith('audioCricket'))
  assert.deepEqual(mushikagoKeys.toSorted(), keys.toSorted())
  const voicing = keys.filter(key => key !== 'audioCrickets')
  assert.equal(patches.length, 7)
  assert.equal(new Set(patches.map(patch => voicing.map(key => patch[key]).join(','))).size, patches.length)
  for (const patch of patches) {
    assert.deepEqual(Object.keys(patch).sort(), voicing.toSorted())
    for (const [key, n] of Object.entries(patch)) {
      const [, lo, hi, step] = wildlife.controls[key]
      assert.ok(n >= lo && n <= hi, key)
      const position = (n - lo) / step
      assert.ok(Math.abs(position - Math.round(position)) < 1e-6, key)
    }
  }
  assert.deepEqual({ ...wildlife.defaults, ...mushikagoPresets['Silver reeds'] }, wildlife.defaults)
})

test('each preset fits its pulses between calls and respects Spread across shared seeds', () => {
  for (const patch of patches) {
    for (const audioNatureSeed of [1, 271, 9999]) {
      const s = { ...wildlife.defaults, ...patch, audioNatureSeed }
      for (let i = 0; i < s.audioCricketCount; i++) {
        const p = cricketPhrase(s, i, 0)
        assert.equal(p.pulses, s.audioCricketPulses)
        assert.ok(p.interval >= p.length + .033)
        assert.ok(Math.abs(p.pan) <= s.audioCricketWidth / 100)
        assert.deepEqual(p, cricketPhrase({ ...s, audioCrickets: 70 }, i, 0))
      }
    }
  }
})
