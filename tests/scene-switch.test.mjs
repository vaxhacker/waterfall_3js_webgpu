import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

const rain = m.presets.findIndex((item) => item.name === 'Rain on the Desktop')
const MiB = 1024 * 1024

// Exercise actual command recording against the accounting device. These are
// triangle, upload and allocation counts. They cannot predict GPU durations.
test('the hidden A/B endpoint warms once while paused and both cameras survive a reversal', async () => {
  const { s, rig, sim, renderer, device, maps, output } = setup(m.preset(rain))
  const stage = new m.Stage()
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  const compile = device.createRenderPipeline
  const asynchronous = []
  const synchronous = []
  device.createRenderPipeline = (descriptor) => {
    synchronous.push(descriptor.vertex.entryPoint)
    return compile(descriptor)
  }
  device.createRenderPipelineAsync = async (descriptor) => {
    asynchronous.push(descriptor.vertex.entryPoint)
    return compile(descriptor)
  }
  const upload = device.queue.writeBuffer
  const chunks = []
  device.queue.writeBuffer = (buf, start, data, offset, count) => {
    if (buf.size > 10 * MiB && (buf.usage & GPUBufferUsage.VERTEX))
      chunks.push({ start, bytes: count * data.BYTES_PER_ELEMENT, size: buf.size })
    upload(buf, start, data, offset, count)
  }
  try {
    sim.paused = true
    const mix = new m.Crossfader({ index: rain, settings: s }, rain)
    const frame = (position) => {
      mix.seek(position)
      const shot = mix.frame()
      const side = shot.incoming ? shot.settings : shot.target
      Object.assign(side, { toasters: 2, toastSlices: 3 })
      return shot
    }
    const request = m.landscapes.request
    let pending = true
    try {
      m.landscapes.request = () => () => pending
      stage.scrub(frame(0))
      mix.follow(0.8)
      assert.ok(stage.waitingForPartner && mix.moving)
      assert.equal(mix.dial, 0.8)
      assert.equal(mix.position, 0)
      assert.equal(stage.arriving, null)
      pending = false
      assert.equal(stage.waitingForPartner, false)
    } finally {
      m.landscapes.request = request
    }
    for (let i = 0; i < 80; i++) stage.warmHidden()
    await Promise.resolve()
    const other = stage.arriving
    assert.ok(other)
    const second = other.camera
    assert.equal(sim.time, 0)
    assert.equal(other.sim.time, 0)
    assert.equal(device.log.draws.length, 0)
    assert.equal(asynchronous.filter((key) => key === 'breakfastVS').length, 1)
    assert.equal(asynchronous.includes('birdVS'), false)
    assert.ok(chunks.length > 1)
    let offset = 0
    for (const chunk of chunks) {
      assert.equal(chunk.start, offset)
      assert.ok(chunk.bytes <= Math.max(1 * MiB, 4 * Math.ceil(chunk.size / 64)))
      offset += chunk.bytes
    }
    assert.equal(offset, chunks[0].size)
    const uploads = chunks.length
    let live
    for (const position of [0.2, 0.8, 0.3, 0.5, 0.7]) {
      const shot = frame(position)
      stage.scrub(shot)
      assert.equal(stage.camera, shot.incoming ? second : rig)
      assert.equal(stage.arriving.camera, shot.incoming ? rig : second)
      stage.camera.update(output.width / output.height, shot.settings.fov, 0, shot.settings)
      stage.draw(output, shot.settings, 0, 1 / 60, 0)
      live ??= device.log.live
      assert.equal(device.log.live, live, 'crossing center must not reallocate the targets')
      assert.equal(stage.sim.time, 0)
      assert.equal(stage.arriving.sim.time, 0)
    }
    assert.ok(device.log.draws.some(([key]) => key === 'breakfastVS'))
    assert.equal(chunks.length, uploads)
    assert.equal(synchronous.includes('breakfastVS'), false)
    stage.cancel()
    assert.ok(device.log.live < live)
  } finally {
    stage.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('hemp density at zero avoids the hidden tail in every camera and restores it without rebuilding', () => {
  const { s, rig, sim, renderer, device, maps, output } = setup({
    ...m.preset(rain), shadows: true, reflection: 100, model: 'Physical',
  })
  try {
    const counts = (hemp) => {
      device.log.draws.length = 0
      renderer.render(output, rig, sim, { ...s, hemp }, 0)
      return device.log.draws.filter(([key]) => key === 'shadowVS' || key === 'rockVS').map((draw) => draw[2])
    }
    const disabled = counts(0)
    const enabled = counts(1)
    assert.equal(disabled.length, 3)
    assert.ok(disabled.every((n, i) => n < enabled[i]))
    assert.deepEqual(counts(100), enabled)
    assert.deepEqual(counts(0), disabled)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('cutting to a smaller landscape reuses storage and switching foliage preserves the collision bed', () => {
  const { s, sim, renderer, device, maps, output } = setup(m.preset(rain))
  const terrain = sim.terrain
  const stone = renderer.stone
  const writes = []
  const write = device.queue.writeBuffer
  device.queue.writeBuffer = (buffer, start, data, ...rest) => {
    if (buffer === stone) writes.push([start, data.byteLength])
    write(buffer, start, data, ...rest)
  }
  try {
    const off = { ...s, foliage: false }
    renderer.syncTerrain(off, sim)
    assert.equal(sim.terrain, terrain)
    assert.equal(renderer.stone, stone)
    assert.ok(renderer.matches(off) && renderer.matches(s))
    assert.deepEqual(writes, [])
    const smaller = { ...off, terrainSeed: s.terrainSeed + 1 }
    renderer.syncTerrain(smaller, sim)
    assert.notEqual(sim.terrain, terrain)
    assert.equal(sim.terrain, renderer.terrain)
    assert.equal(renderer.stone, stone)
    assert.ok(stone.usage & GPUBufferUsage.COPY_DST)
    assert.equal(writes.length, 1)
    assert.equal(writes[0][0], 0)
    assert.ok(writes[0][1] < stone.size)
    assert.equal(renderer.matches({ ...smaller, foliage: true }), false)
    renderer.syncTerrain(s, sim)
    assert.equal(renderer.stone, stone)
    assert.deepEqual(writes[1], [0, stone.size])
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})
