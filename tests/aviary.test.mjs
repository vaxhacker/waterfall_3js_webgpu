import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: ['instruments/aviary/aviary', 'instruments/aviary/wildlife', 'settings/recipe', 'settings/settings', 'modulation/modulation', 'sound/mixer/strip-catalog']
      .map(name => `export * from './src/simulation/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022', minify: true,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

test('Birds recipes cover each phrase and preserve all levels, wildlife, flock and routing', () => {
  const { sources } = m.mixerBuses.find(strip => strip.id === 'Birds')
  assert.deepEqual(sources, ['audioCalls', 'audioBirdsong', 'audioMacaw'])
  assert.equal(new Set(m.aviaryKeys).size, 14)
  const preserved = [...sources, 'audioNatureDistance', 'audioNatureSeed']
  const sound = m.aviaryKeys.filter(key => !preserved.includes(key)).sort()
  for (const key of m.aviaryKeys) assert.ok(m.assignable(key), key)
  const phrases = new Set()
  const before = { ...m.defaults, birds: 8, audioCalls: 85, audioBirdsong: 42, audioMacaw: 37,
    audioCrickets: 18, audioNatureDistance: 63, audioNatureSeed: 1522, routes: { audioSongPitch: 3 } }
  for (const { name, patch } of m.aviaryPresets) {
    assert.deepEqual(Object.keys(patch).sort(), sound, name)
    for (const [key, value] of Object.entries(patch)) {
      const [, min, max, step] = m.controls[key]
      assert.ok(value >= min && value <= max, key)
      const ticks = (value - min) / step
      assert.ok(Math.abs(ticks - Math.round(ticks)) < 1e-6, key)
    }
    assert.deepEqual(m.applyPatch(before, patch), { ...before, ...patch }, name)
    assert.ok(sources.every(key => m.applyPatch(m.defaults, patch)[key] === 0))
    phrases.add(patch.audioSongType)
  }
  assert.deepEqual([...phrases].sort(), m.songNames.map((_, i) => i + 1))
})

test('Aviary displays the exact stereo positions used by the answering pair, including hard pan', () => {
  for (const audioSongPan of [-100, -87, -50, -1, 0, 34, 73, 100]) {
    for (const audioSongWidth of [0, 1, 50, 69, 100]) {
      const s = { ...m.wildlife.defaults, audioSongPan, audioSongWidth, audioSongReply: 100 }
      const { left, right } = m.songPerches(audioSongPan, audioSongWidth)
      assert.ok(left >= -100 && right <= 100 && left <= right)
      for (const index of [0, 1, 17, 63]) {
        const pan = m.songPhrase(s, index).map(n => n.pan * 100)
        assert.ok(Math.abs(Math.min(...pan) - left) < 1e-9)
        assert.ok(Math.abs(Math.max(...pan) - right) < 1e-9)
      }
    }
  }
})
