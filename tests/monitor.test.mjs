import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, readGlobal, setup } from './gpu-commands.mjs'

const close = (x, y, t = 1e-5) => assert.ok(Math.abs(x - y) <= t, `${x} should equal ${y} ± ${t}`)

test('CRT bank geometry and screen dials are available outside Idle Time and pack independently', () => {
  const { device, sim, rig, output, renderer, maps, s } = setup({
    crtCount: 3,
    crtStagger: -0.65,
    crtWidth: 2.1,
    crtCurve: 20,
    crtScope: 100,
    quality: 'High',
    reflection: 100,
  })
  try {
    renderer.render(output, rig, sim, s, 0)
    const frames = device.log.uniforms.filter((u) => u.length === globalsLength)
    assert.equal(frames.length, 2)
    for (const frame of frames) {
      assert.deepEqual(readGlobal(frame, 'crt'), [3, 2.1, s.crtX, s.crtZ].map(Math.fround))
      close(readGlobal(frame, 'crtStand')[3], 0.2)
      close(readGlobal(frame, 'crtVideo')[1], -0.65)
      close(readGlobal(frame, 'crtScope')[0], 1)
    }
    assert.equal(device.log.draws.filter(([v]) => v === 'monitorVS').length, 2)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})
