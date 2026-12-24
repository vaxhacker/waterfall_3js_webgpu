import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

const off = { contactShade: 0, localContrast: 0, bloomReach: 0 }
const passes = ['gatherFS', 'gatherZonesFS', 'spreadFS', 'contactFS', 'reliefFS']

test('contact shade, local contrast and bloom reach draw only what they need', () => {
  const { renderer, rig, sim, s, device, maps, output } = setup({ ...m.defaults, ...off, bloom: 33, filmBypass: false, filmWet: 100 })
  const drawn = (patch) => {
    renderer.releaseTargets()
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return passes.filter(name => device.log.draws.some(([, fs]) => fs === name))
  }
  try {
    assert.deepEqual(drawn({}), [])
    assert.deepEqual(drawn({ contactShade: 50 }), ['contactFS', 'reliefFS'])
    assert.deepEqual(drawn({ localContrast: 50 }), ['gatherFS', 'spreadFS', 'reliefFS'])
    assert.deepEqual(drawn({ bloomReach: 50 }), ['gatherFS', 'spreadFS', 'reliefFS'])
    // Reach spreads bloom, so it has nothing to spread without it.
    assert.deepEqual(drawn({ bloomReach: 50, bloom: 0 }), [])
    // One material with its own level of Bloom needs the maps. Without reach they don't matter.
    assert.deepEqual(drawn({ bloomReach: 50, sendBloomPool: 5 }), ['gatherFS', 'gatherZonesFS', 'spreadFS', 'reliefFS'])
    assert.deepEqual(drawn({ localContrast: 50, sendBloomPool: 5 }), ['gatherFS', 'spreadFS', 'reliefFS'])
    // Local contrast is part of the print and goes with the film.
    assert.deepEqual(drawn({ localContrast: 50, filmBypass: true }), [])
    assert.deepEqual(drawn({ localContrast: 50, filmWet: 0 }), [])
    assert.deepEqual(drawn({}), [])
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('a scene built on The Sunken Forum keeps its own light', () => {
  const at = name => m.preset(m.presets.findIndex(scene => scene.name === name))
  assert.equal(at('The Sunken Forum').contactShade, 100)
  const { contactShade, sunRelief, localContrast, bloomReach, vibrance } = at('The Silent Bell')
  assert.deepEqual([contactShade, sunRelief, localContrast, bloomReach, vibrance], [0, 0, 0, 0, 96])
})
