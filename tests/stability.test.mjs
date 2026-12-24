import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analyzePan, panTitles } from './pan-study.mjs'
import { m, setup, readGlobal, globalsLength } from './gpu-commands.mjs'

test('Motion detail recipes are public, reversible numeric settings in the saved scene', () => {
  const keys = m.stabilityBank.fields
  assert.deepEqual(keys, Object.keys(m.stability.defaults))
  for (const recipe of Object.values(m.stabilityBank.recipes)) {
    const s = m.validateSettings({ ...m.preset(0), ...recipe })
    const text = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
    const read = m.restoreScene(text, new m.CameraRig(), new m.Simulation()).settings
    for (const key of keys) {
      assert.equal(s[key], recipe[key])
      assert.equal(read[key], recipe[key])
      assert.equal(m.controls[key], m.stability.controls[key])
      assert.ok(m.stability.advice[key].length > 32)
      for (const value of [-0.1, 1.1]) assert.throws(() => m.validateSettings({ ...s, [key]: value }))
    }
  }
})

test('Only the primary photographic pass blends fern edges and retains the underlying material and depth', async () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({
    foliage: true,
    reflection: 100,
    shadows: true,
  })
  try {
    const pipe = renderer.p.leafEdges
    assert.equal(pipe.depthStencil.depthWriteEnabled, false)
    assert.deepEqual(pipe.fragment.targets[0].blend.alpha, {
      operation: 'add',
      srcFactor: 'zero',
      dstFactor: 'one',
    })
    for (const [look, quality, filter, foliage, enabled] of [
      ['Ultra photorealistic', 'High', 0.84, true, true],
      ['Ultra photorealistic', 'Low', 0.84, true, false],
      ['Photorealistic', 'Ultra', 0.1, true, true],
      ['Ultra photorealistic', 'Ultra', 0, true, false],
      ['Photorealistic', 'High', 1, false, false],
      ['Retro', 'Ultra', 1, true, false],
    ]) {
      const state = { ...s, look, quality, foliage, foliageFilter: filter }
      // A running scene waits for the pass that blends them.
      renderer.render(output, rig, sim, state, 0)
      await renderer.looks.pending
      device.log.draws.length = device.log.uniforms.length = 0
      renderer.render(output, rig, sim, state, 0)
      const calls = device.log.draws.filter(([, fs]) => fs === 'leafEdgesFS')
      const count = renderer.field.draws.filter((d) => d.plant).length
      if (enabled) assert.ok(count > 0)
      assert.equal(calls.length, enabled ? count : 0)
      // The pool must cover the edges under it, and must not cover those in front.
      const order = device.log.draws.map(([, fs]) => fs)
      assert.equal(order.filter((fs) => fs === 'poolLeavesFS').length, calls.length)
      if (enabled) {
        assert.ok(order.lastIndexOf('leafEdgesFS') < order.indexOf('poolFS'))
        assert.ok(order.indexOf('poolLeavesFS') > order.lastIndexOf('poolFS'))
      }
      for (const u of device.log.uniforms.filter((a) => a.length === globalsLength)) {
        assert.deepEqual(readGlobal(u, 'sampling'), [1, 1, +enabled, 0])
        assert.deepEqual(
          readGlobal(u, 'photoUV').map((x) => x || 0),
          [1, 1, 0, 0],
        )
        assert.deepEqual(
          readGlobal(u, 'stability'),
          m.stabilityBank.fields.map((k) => Math.fround(state[k])),
        )
      }
    }
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('Changing foliage coverage refreshes the light map once even if playback is stopped', () => {
  const { s, device, maps, output, rig, sim, renderer } = setup({ foliage: true, shadows: true })
  try {
    const draw = (filter) => {
      device.log.draws.length = 0
      renderer.render(output, rig, sim, { ...s, foliageFilter: filter }, 0)
      return device.log.draws.some(([vs]) => vs === 'scanSun')
    }
    assert.equal(draw(0.3), true)
    assert.equal(draw(0.3), false)
    assert.equal(draw(1), true)
    assert.equal(draw(1), false)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
})

test('subpixel pan study distinguishes nonlinear motion from spatial edges and a linear fade', () => {
  for (const name of panTitles) assert.equal(m.presets.filter((p) => p.name === name).length, 1, name)
  const pan = Array.from({ length: 5 }, (_, i) =>
    Float32Array.from({ length: 256 }, (_, p) => 12 + i + (p % 16) * 3 + Math.floor(p / 16) * 4),
  )
  const stats = analyzePan(pan, 16, 16)
  assert.equal(stats.rms, 0)
  assert.equal(stats.p99, 0)
  assert.equal(stats.gradient, 5)
  assert.equal(stats.texture, 5)
  pan[2].fill(0)
  assert.ok(analyzePan(pan, 16, 16).rms > 10)
  assert.throws(() => analyzePan(pan.slice(1), 16, 16))
  assert.throws(() => analyzePan(pan, 16, 16, 8))
})
