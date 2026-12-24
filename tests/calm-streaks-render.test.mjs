import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

test('the renderer holds the streaks back on an upright picture only, and leaves the scene as it is', () => {
  const index = m.presets.findIndex((p) => p.name === 'Blue Hour at the Spill')
  const { s, device, maps, output, rig, sim, renderer } = setup({ ...m.preset(index), quality: 'Low' })
  const tall = device.createTexture({ size: [540, 1170], format: 'bgra8unorm' })
  const before = structuredClone(s)
  const drawn = (image) => {
    device.log.uniforms.length = 0
    rig.update(image.width / image.height, s.fov, 0, s)
    renderer.render(image, rig, sim, s, 0)
    const frame = device.log.uniforms.find((u) => u.length === globalsLength)
    return [readGlobal(frame, 'breakup')[1], readGlobal(frame, 'breakup')[3], readGlobal(frame, 'breakupFlow')[1]]
  }
  const whole = [s.fallChunks, s.fallGrain, s.fallBells].map(Math.fround)
  try {
    assert.deepEqual(drawn(output), whole)
    renderer.clear()
    const held = drawn(tall)
    assert(held.every((x, i) => x < .5 * whole[i]))
    assert.deepEqual(s, before)
    renderer.clear()
    assert.deepEqual(drawn(output), whole)
  } finally {
    renderer.destroy()
    for (const t of [tall, output, maps]) t.destroy()
  }
})
