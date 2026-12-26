import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
const result = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { presets, presetView } from './src/sim/settings'
    export { waterLevel, waterTone } from './src/sim/water-response'
  ` },
  loader: { '.bin':'binary' }, write: false, bundle: true, platform: 'node', format: 'esm',
})
const { waterLevel, waterTone, presets, presetView } = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
test('every existing scene inherits the previous response for both destinations', () => {
  for (const [index, { name }] of presets.entries()) {
    const s = presetView(index)
    assert.equal(waterLevel(s), s.audioResponse / 100, name)
    assert.equal(waterTone(s), s.audioResponse / 100, name)
  }
})
test('water tone and mix level bypass independently', () => {
  const old = { audioResponse: 88 }
  assert.equal(waterTone(old), .88)
  const s = { ...old, audioWaterTone: 15, audioWaterMuteLevel: 1 }
  assert.equal(waterLevel(s), 0)
  assert.equal(waterTone(s), .15)
  assert.equal(waterTone({ ...s, audioWaterMuteTone: 1 }), 0)
  assert.equal(waterLevel({ ...s, audioWaterMuteLevel: 0 }), .88)
})
