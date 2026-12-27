import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

test('a level bank sees open sky, a wall shades its foot and cannot wrap across the map', () => {
  const side = 33, heights = new Float32Array(side * side)
  const bake = (spacing = .125) => m.bakeBankLight({ heights, spacing })
  const at = (x, z) => 4 * (z * side + x)
  const open = bake()
  assert.equal(open.length, heights.length * 4)
  assert.ok(open.every((v, i) => v === [0, 64, 128, 128][i % 4]))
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

test('the sky obstruction rotates with the wall and opposing walls cancel', () => {
  const side = 33, middle = 16, offset = 4 * (middle * side + middle)
  const sample = (...walls) => {
    const heights = new Float32Array(side * side)
    for (const [dx, dz] of walls) heights[(middle + dz) * side + middle + dx] = 2
    const map = m.bakeBankLight({ heights, spacing: .125 })
    return Array.from(map.slice(offset, offset + 4))
  }
  const east = sample([1, 0])
  const south = sample([0, 1])
  assert.deepEqual(east, [32, 64, 160, 128])
  assert.deepEqual(south, [32, 64, 128, 160])
  assert.deepEqual(sample([-1, 0]), [32, 64, 96, 128])
  assert.deepEqual(sample([0, -1]), [32, 64, 128, 96])
  assert.deepEqual(sample([1, 1]).slice(2), [150, 150])
  assert.deepEqual(sample([1, -1]).slice(2), [150, 106])
  assert.deepEqual(sample([1, 0], [-1, 0]), [63, 64, 128, 128])
})

test('the bank cache separates a rebake from a changed texture binding', () => {
  const { device, renderer, maps, output } = setup()
  const cache = new m.BankLightmap()
  const bank = { heights: new Float32Array(64), spacing: .5 }
  const rows = []
  device.queue.writeTexture = (_, data, layout) => rows.push([data.length, layout.bytesPerRow])
  try {
    assert.equal(cache.update(device, bank), true)
    const first = cache.texture
    assert.equal(cache.update(device, bank), false)
    assert.equal(cache.update(device, { ...bank, spacing: 1 }), false)
    assert.equal(cache.texture, first)
    assert.equal(cache.update(device, { ...bank, heights: new Float32Array(256) }), true)
    assert.ok(first.disposed)
    assert.deepEqual(rows, [[256, 32], [256, 32], [1024, 64]])
  } finally {
    cache.destroy()
    renderer.destroy()
    maps.destroy()
    output.destroy()
    assert.equal(device.log.live, 0)
  }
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
    if (texture !== renderer.bankLight.texture) return
    assert.equal(texture.format, 'rgba8unorm')
    assert.deepEqual(size, [256, 256])
    assert.equal(layout.bytesPerRow, 1024)
    assert.equal(data.byteLength, 262144)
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
