import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './packages/waterfall-core/src/sim/mushikago'
      export { wildlife, songPhrase, cricketPhrase } from './packages/waterfall-core/src/sim/wildlife'`,
    resolveDir: process.cwd(),
  },
  platform: 'node', format: 'esm', bundle: true, write: false, target: 'es2022',
})
const { wildlife, songPhrase, cricketPhrase, mushikagoKeys, mushikagoPresets } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)
const patches = Object.values(mushikagoPresets)

test('the seven Mushikago presets change only editable cricket voicing, never power, level or other wildlife', () => {
  const keys = Object.keys(wildlife.controls).filter(key => key.startsWith('audioCricket'))
  assert.deepEqual(mushikagoKeys.toSorted(), keys.toSorted())
  const voicing = keys.filter(key => !['audioCrickets', 'audioCricketDistance', 'audioCricketSeed'].includes(key))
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

test('each preset fits its pulses between calls and respects Spread across colony seeds', () => {
  for (const patch of patches) {
    for (const audioCricketSeed of [1, 271, 9999]) {
      const s = { ...wildlife.defaults, ...patch, audioCricketSeed }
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

test('Aviary and Mushikago keep independent patterns', () => {
  const s = { ...wildlife.defaults, audioSongReply: 82, audioCricketCount: 4 }
  const colony = { ...s, audioCricketSeed: 193, audioCricketDistance: 80 }
  const perches = { ...s, audioNatureSeed: 740, audioNatureDistance: 90 }
  assert.deepEqual(songPhrase(s, 2), songPhrase(colony, 2))
  assert.notDeepEqual(songPhrase(s, 2), songPhrase(perches, 2))
  assert.deepEqual(cricketPhrase(s, 1, 7), cricketPhrase(perches, 1, 7))
  assert.notDeepEqual(cricketPhrase(s, 1, 7), cricketPhrase(colony, 1, 7))
})
