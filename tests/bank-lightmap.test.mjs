import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

test('a level bank sees open sky, a wall shades its foot and cannot wrap across the map', () => {
  const side = 33, heights = new Float32Array(side * side)
  const bake = (spacing = .125) => m.bakeBankLight({ heights, spacing })
  const at = (x, z) => 2 * (z * side + x)
  const open = bake()
  assert.equal(open.length, heights.length * 2)
  assert.ok(open.every((v, i) => v === (i % 2 ? 64 : 0)))
  for (let i = 0; i < side; i++) heights[i * side] = 2
  const original = heights.slice(), wall = bake()
  assert.deepEqual(heights, original)
  assert.equal(wall[at(0, 16)], 0)
  assert.ok(wall[at(1, 16)] > wall[at(8, 16)])
  assert.ok(wall[at(8, 16)] > bake(.25)[at(8, 16)])
  assert.equal(wall[at(32, 16)], 0)
  heights.fill(2)
  heights[16 * side + 16] = 0
  assert.ok(bake()[at(16, 16)] > 250)
})

test('older files preserve open sky and an edited lightmap survives a scene patch', () => {
  const legacy = { ...m.preset(0) }
  delete legacy.bankLightmap
  assert.equal(m.validateSettings(legacy).bankLightmap, 0)
  const patch = m.presetPatch(0, { ...legacy, bankLightmap: 64 })
  assert.equal(m.restorePatch(0, patch, () => Error('invalid')).bankLightmap, 64)
  assert.equal(m.instrumentFor('bankLightmap'), 'suno')
})

test('banks bake on demand and follow placed rocks independently of the camera and sky', () => {
  const { s, device, renderer, output, maps, rig, sim } = setup(m.preset(m.sceneIndex('Milkweed at Noon')))
  const uploads = []
  device.queue.writeTexture = ({ texture }, data, layout, size) => {
    if (texture.format !== 'rg8unorm') return
    assert.deepEqual(size, [256, 256])
    assert.equal(layout.bytesPerRow, 512)
    assert.equal(data.byteLength, 131072)
    uploads.push(data)
  }
  const draw = (bankLightmap, patch = {}) => {
    renderer.render(output, rig, sim, { ...s, ambient: 1, bankLightmap, ...patch }, 0)
    const frame = device.log.uniforms.findLast(data => data.length === globalsLength)
    return readGlobal(frame, 'bankLight')
  }
  try {
    assert.equal(draw(0)[0], 0)
    assert.equal(draw(100, { ambient: 0 })[0], 0)
    assert.equal(uploads.length, 0)
    assert.deepEqual(draw(50), [.5, s.basin / 256, .5 / 256, 3 / 256])
    rig.camera.position.x += 1
    draw(100, { sun: 31, sunlight: 0, shadows: false })
    draw(0)
    draw(25)
    assert.equal(uploads.length, 1)
    const rocks = m.writeRocks([{ shape: 'Round', turn: 0, material: 'Slate' }, ...Array(7).fill(null)])
    draw(100, { rocks })
    assert.equal(uploads.length, 2)
    assert.notDeepEqual(uploads[0], uploads[1])
    draw(0)
    assert.equal(uploads.length, 2)
    draw(100)
    assert.equal(uploads.length, 3)
    assert.deepEqual(uploads[2], uploads[0])
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
    assert.equal(device.log.live, 0)
  }
})
