import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { searchSettings, eqEngines, eqOversampling } from './packages/waterfall-core/src/ui/catalog'
      export { numberEditor } from './packages/waterfall-core/src/ui/number-editors'
      export { displayValue, literalValue } from './packages/waterfall-core/src/ui/parameter-help'
      export { pathFor } from './packages/waterfall-core/src/ui/paths'
      export { channelIds, deviceKeys, trackName } from './packages/waterfall-core/src/sim/insert-design'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const { searchSettings, eqEngines, eqOversampling, numberEditor, displayValue, literalValue, pathFor, channelIds, deviceKeys, trackName } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('Tideglass search leads to Master and finds the same controls on every mixer strip', () => {
  for (const query of ['TIDEGLASS', 'mastering EQ', 'linear phase', 'minimum phase EQ'])
    assert.equal(searchSettings(query)[0], 'audioEqEngine', query)
  assert.equal(searchSettings('Tideglass oversampling')[0], 'audioEqOversample')
  assert.equal(searchSettings('Falls Tideglass linear phase')[0], 'audioFxFallsEqEngine')
  const found = new Set(searchSettings('tideglass'))
  for (const track of ['Master', ...channelIds]) {
    const { audioEqEngine, audioEqOversample } = deviceKeys(track)
    for (const key of [audioEqEngine, audioEqOversample]) {
      assert.ok(found.has(key), key)
      assert.equal(pathFor(key), 'Mixer › ' + trackName(track) + ' › EQ')
    }
    for (const [key, labels] of [[audioEqEngine, eqEngines], [audioEqOversample, eqOversampling]]) {
      const editor = numberEditor(key)
      assert.equal(editor.key, key)
      assert.equal(editor.kind, 'indexed')
      assert.equal(editor.options.length, labels.length)
      labels.forEach((label, code) => {
        assert.equal(editor.options[code], code + ' · ' + label)
        assert.equal(displayValue(key, code), editor.options[code])
        assert.equal(literalValue(key, code), String(code))
      })
    }
    assert.equal(displayValue(audioEqEngine, 4), '4 · Linear · Max')
    assert.equal(displayValue(audioEqOversample, '1'), '1 · 2×')
    assert.equal(literalValue(audioEqEngine, 4), '4')
    assert.equal(literalValue(audioEqOversample, 1), '1')
  }
  assert.deepEqual([0, 1, 2].map(n => displayValue('audioEqMode', n)), ['Stereo', 'Mid/Side', 'Left/Right'])
  assert.deepEqual([0, 1, 2].map(n => literalValue('audioEqMode', n)), ['0', '1', '2'])
})
