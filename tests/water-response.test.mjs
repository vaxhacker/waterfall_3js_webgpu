import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
const result = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { presets, presetView } from './packages/waterfall-core/src/sim/settings'
    export { waterTone } from './packages/waterfall-core/src/sim/water-response'
    export { waterLevel, mixResponse, deckLoudness } from './packages/waterfall-core/src/sim/deck-level'
  ` },
  loader: { '.bin':'binary' }, write: false, bundle: true, platform: 'node', format: 'esm',
})
const { waterLevel, mixResponse, deckLoudness, waterTone, presets, presetView } = await import(
  'data:text/javascript;base64,' + Buffer.from(result.outputFiles[0].contents).toString('base64'))
test('every existing scene inherits the previous response for both destinations', () => {
  for (const [index, { name }] of presets.entries()) {
    const s = presetView(index)
    assert.equal(waterLevel(s), s.audioResponse / 100, name)
    assert.equal(waterTone(s), s.audioResponse / 100, name)
  }
})
test('water tone and water level bypass independently', () => {
  const old = { audioResponse: 88 }
  assert.equal(waterTone(old), .88)
  const s = { ...old, audioWaterTone: 15, audioWaterMuteLevel: 1 }
  assert.equal(waterLevel(s), 0)
  assert.equal(waterTone(s), .15)
  assert.equal(waterTone({ ...s, audioWaterMuteTone: 1 }), 0)
  assert.equal(waterLevel({ ...s, audioWaterMuteLevel: 0 }), .88)
})

test('water response stays upstream of the deck and Master', () => {
  const scene = { audioLevel: 92, audioResponse: 100 }
  const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-12)
  near(mixResponse(scene, 0), 0)
  near(deckLoudness(scene, 55), .77)
  near(mixResponse(scene, 1 / 1.33), 1 / 1.33)
  for (const flow of [0, 2, 17, 45]) for (const distance of [0, 12, 140]) {
    const bypass = { ...scene, audioWaterMuteLevel: 1 }
    near(mixResponse(bypass, flow / (45 + distance)), 1)
    near(deckLoudness(bypass, 55), .77)
    near(deckLoudness({ ...bypass, audioLevel: 0 }), 0)
    near(waterTone(bypass), 1)
  }
})
