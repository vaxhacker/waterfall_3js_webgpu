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
    // One material with its own level of Bloom needs the maps.
    assert.deepEqual(drawn({ bloomReach: 50, sendBloomPool: 5 }), ['gatherFS', 'gatherZonesFS', 'spreadFS', 'reliefFS'])
    // Without reach the maps change nothing, but a slider at zero must not make the images again.
    assert.deepEqual(drawn({ localContrast: 50, sendBloomPool: 5 }), ['gatherFS', 'gatherZonesFS', 'spreadFS', 'reliefFS'])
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

test('a slider back at zero draws nothing more and gives its images back', () => {
  const { renderer, rig, sim, s, device, maps, output } = setup({ ...m.defaults, ...off, bloom: 33, filmBypass: false, filmWet: 100 })
  const drawn = (patch) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return passes.filter(name => device.log.draws.some(([, fs]) => fs === name))
  }
  const all = { contactShade: 50, localContrast: 50, bloomReach: 50 }
  try {
    for (let i = 0; i < 6; i++) drawn({})
    const before = device.log.live
    drawn(all)
    const during = device.log.live
    assert.ok(during > before)
    assert.deepEqual(drawn({ contactShade: 50 }), ['contactFS', 'reliefFS'])
    assert.deepEqual(drawn({ localContrast: 50 }), ['gatherFS', 'spreadFS', 'reliefFS'])
    assert.deepEqual(drawn({}), [])
    drawn(all)
    assert.equal(device.log.live, during, 'a swing through zero keeps the images')
    for (let i = 0; i < 240; i++) drawn({})
    // Two small buffers stay for the next time.
    assert.equal(device.log.live, before + 2)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('the glow spans the same share of the picture at every size, without a jump', () => {
  assert.deepEqual(m.glowSteps(900), { count: 6, share: 1, gain: 1 })
  assert.equal(m.glowSteps(1800).count, 7)
  let last = m.glowSteps(200)
  for (let height = 201; height < 4400; height++) {
    const next = m.glowSteps(height)
    // The widest step and the one before it, as the shader weighs them.
    const width = ({ count, share }) => share * 2 ** count + (1 - share) * 2 ** (count - 1)
    assert.ok(width(next) >= width(last) && width(next) < width(last) * 1.02, `${height}`)
    assert.ok(Math.abs(next.gain - last.gain) < .01)
    assert.ok(Math.abs(width(next) / height / (64 / 900) - 1) < .07, `${height}`)
    last = next
  }
})

test('a random seed keeps the scene it made before these sliders', () => {
  for (const wild of [false, true]) for (const seed of ['one', 'two', 'three']) {
    const { settings } = m.randomScene(m.preset(0), { ...m.shuffleDefaults, wild, seed })
    assert.deepEqual(Object.keys(off).concat('sunRelief').map(key => settings[key]), [0, 0, 0, 0])
  }
})

test('a scene built on The Sunken Forum keeps its own light', () => {
  const at = name => m.preset(m.presets.findIndex(scene => scene.name === name))
  assert.equal(at('The Sunken Forum').contactShade, 100)
  const { contactShade, sunRelief, localContrast, bloomReach, vibrance } = at('The Silent Bell')
  assert.deepEqual([contactShade, sunRelief, localContrast, bloomReach, vibrance], [0, 0, 0, 0, 96])
})
