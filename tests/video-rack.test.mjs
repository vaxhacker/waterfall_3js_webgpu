import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setup, m, globalSpan, globalsLength, readGlobal } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

test('VideoRack performances and studio wiring travel with the scene', () => {
  const camera = new m.CameraRig(),
    sim = new m.Simulation()
  assert.equal(m.rackActive(m.defaults), false)
  assert.equal(m.bashActive(m.defaults), false)
  assert.equal(m.rackVoices.length, 13)
  assert.equal(m.rackWires.length, 8)
  for (const key of m.rackKeys) assert.equal(m.instrumentFor(key), 'videorack', key)
  for (const i of m.rackVoices.keys()) {
    const scene = {
      ...m.defaults,
      ...m.rackProgram(i),
      rackSeed: 920,
      rackMix: 42,
      rackAirOff: true,
      bashMosh: 0.71,
      bashPlane: 5,
      routes: { rackFold: 17, bashMosh: 28 },
      routeAmounts: { rackFold: { 1: -0.25 } },
    }
    const saved = m.sceneJSON(scene, camera, sim, 0)
    const { settings } = m.restoreScene(saved, camera, sim)
    for (const key of [...m.rackKeys, 'bashMosh', 'bashPlane', 'routes', 'routeAmounts'])
      assert.deepEqual(settings[key], scene[key], key)
  }
})

test('Changing video rates after a day preserves the current frame phase', () => {
  const sim = new m.Simulation()
  const t = 86400.07
  const patch = { ...m.defaults, rackRoll: 37, scramble: 5 }
  sim.videoPaces.follow(patch, t)
  const sample = (s, time) => m.videoUniforms(s, false, false, sim, time).slice(10, 12)
  const slow = { ...patch, rackRoll: -20, scramble: 2 }
  const [field, packets] = sample(patch, t)
  const [sameField, samePackets] = sample(slow, t)
  assert.ok(Math.abs(field - sameField) < 1e-8)
  assert.ok(Math.abs(packets - samePackets) < 1e-8)
  const [nextField, nextPackets] = sample(slow, t + 0.01)
  assert.ok(Math.abs(nextField - field + 0.0011) < 1e-8)
  assert.ok(Math.abs(nextPackets - packets - 0.02) < 1e-8)
})

test('changing video rates after restoring a paused scene leaves both clocks in place', () => {
  const sim = new m.Simulation(), rig = new m.CameraRig()
  sim.time = 100
  sim.paused = true
  const json = m.sceneJSON({ ...m.defaults, rackRoll: 8, scramble: 1 }, rig, sim, 0)
  const { settings } = m.restoreScene(json, rig, sim)
  const sample = s => m.videoUniforms(s, false, false, sim, sim.time).slice(10, 12)
  const [field, packets] = sample(settings)
  const [after, count] = sample({ ...settings, rackRoll: 9, scramble: 2 })
  assert.ok(Math.abs(field - .4) < 1e-8)
  assert.equal(packets, 100)
  assert.ok(Math.abs(after - field) < 1e-8)
  assert.equal(count, packets)
})

test('Video inserts stack before the display and release their separate return buffers', () => {
  const { device, renderer, s, rig, sim, output, maps } = setup({ ...m.defaults, filter: 'CRT', filterMix: 1 })
  const frame = (settings) => {
    device.log.draws.length = device.log.uniforms.length = 0
    renderer.render(output, rig, sim, settings, 0)
    const stages = device.log.draws
      .map(([, name]) => name)
      .filter((name) => ['dataBusFS', 'videoRackFS', 'rescanFS', 'display'].includes(name))
    const bits = readGlobal(
      device.log.uniforms.find((u) => u.length === globalsLength),
      'videoPass'
    )
    return [stages, bits]
  }
  try {
    const preset = { ...s, ...m.rackProgram(3), glitch: 0.9, bashHold: 0.7 }
    const both = ['dataBusFS', 'videoRackFS', 'display']
    assert.deepEqual(frame(s), [['display'], [0, 0, 0, 0]])
    assert.deepEqual(frame(preset), [both, [1, 1, 0, 0]])
    sim.time += 0.03
    assert.deepEqual(frame(preset), [both, [1, 1, 1, 1]])
    assert.deepEqual(frame({ ...preset, rackMix: 0 }), [
      ['dataBusFS', 'display'],
      [1, 0, 1, 0],
    ])
    assert.deepEqual(frame({ ...preset, bashBypass: true, philterBypass: true }), [
      ['videoRackFS', 'display'],
      [0, 1, 0, 0],
    ])
    const wild = { ...preset, ...m.rackProgram(12) }
    assert.deepEqual(frame(wild)[0], ['dataBusFS', 'videoRackFS', 'rescanFS', 'display'])
    assert.deepEqual(frame({ ...wild, rackRiftOff: true })[0], both)
    assert.deepEqual(frame({ ...wild, bashBypass: true })[0], ['videoRackFS', 'rescanFS', 'display'])
    assert.deepEqual(frame({ ...s, philterBypass: true }), [[], [0, 0, 0, 0]])
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('holding the return records once and resumes without advancing paused pictures', () => {
  const { device, renderer, maps, output } = setup()
  const memory = new m.VideoMemory()
  const written = []
  const cmd = { copyTextureToTexture: ({texture}) => { written.push(texture.frame) } }
  const draw = (frame, hold) => {
    const previous = memory.prepare(device, 64, 32, frame, true, hold)
    memory.capture(cmd, {width:64, height:32, frame}, frame)
    return previous
  }
  try {
    assert.equal(draw(1, true), false)
    assert.equal(draw(2, true), true)
    assert.equal(draw(3, true), true)
    assert.deepEqual(written, [1])
    assert.equal(draw(4, false), true)
    draw(4, false)
    assert.deepEqual(written, [1, 4])
    assert.equal(draw(0, true), false)
    assert.deepEqual(written, [1, 4, 0])
  } finally {
    memory.destroy()
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

// Execute the actual shaders against a moving chart. The
// other textures stand in for a previous frame and full water coverage.
if (process.env.CASCADE_DAWN)
  test('WebGPU video circuits change pixels, recover cleanly and read their return', async () => {
    const {
      gpu,
      globals: { GPUTextureUsage: T, GPUBufferUsage: B, GPUMapMode: M },
    } = nativeGpu()
    const device = await (await gpu.requestAdapter()).requestDevice()
    const { renderer, maps, output } = setup()
    const size = [64, 32],
      bytes = 64 * 32 * 4
    const pixels = new Uint8Array(bytes)
    for (let i = 0; i < bytes; i += 4) pixels.set([(i * 7) % 256, (i >> 4) % 256, ((i * 31) >> 5) % 256, (i >> 2) % 256], i)
    const input = (data) => {
      const tex = device.createTexture({ size, format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
      device.queue.writeTexture({ texture: tex }, data, { bytesPerRow: 256 }, size)
      return tex.createView()
    }
    const chart = input(pixels),
      old = input(pixels.map((x) => 255 - x)),
      black = input(new Uint8Array(bytes))
    const water = input(new Uint8Array(bytes).fill(48))
    const out = device.createTexture({ size, format: 'rgba8unorm', usage: T.RENDER_ATTACHMENT | T.COPY_SRC })
    const buf = device.createBuffer({ size: bytes, usage: B.COPY_DST | B.MAP_READ })
    const frame = new Float32Array(globalsLength)
    const uniform = device.createBuffer({ size: frame.byteLength, usage: B.UNIFORM | B.COPY_DST })
    globalSpan(frame, 'screen').set(size)
    globalSpan(frame, 'photoUV').set([1, 1, 0, 0])
    globalSpan(frame, 'eye')[3] = 0.731
    globalSpan(frame, 'bash').set([8, 1, 8, 0])
    globalSpan(frame, 'damage')[0] = 1
    const run = async (name) => {
      const { fragment: fs, vertex, primitive } = renderer.p[name]
      const module = device.createShaderModule({ code: fs.module.code })
      const pipeline = await device.createRenderPipelineAsync({
        layout: 'auto',
        vertex: { module, entryPoint: vertex.entryPoint },
        primitive,
        fragment: { module, entryPoint: fs.entryPoint, targets: [{ format: 'rgba8unorm' }] },
      })
      const group = (i, pairs) =>
        device.createBindGroup({
          layout: pipeline.getBindGroupLayout(i),
          entries: pairs.map(([binding, resource]) => ({ binding, resource })),
        })
      const globals = group(0, [
        [0, { buffer: uniform }],
        [2, device.createSampler({ magFilter: 'linear', minFilter: 'linear' })],
      ])
      const channels = group(1, [
        [0, chart],
        ...(name === 'rescan' ? [] : [[4, old]]),
        [5, black],
        [6, water],
        [7, black],
      ])
      return async (patch, valid = true) => {
        const s = { ...m.defaults, ...patch }
        frame.set(m.videoUniforms(s, valid, valid), globalSpan(frame, 'videoPass').byteOffset / 4)
        device.queue.writeBuffer(uniform, 0, frame)
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginRenderPass({
          colorAttachments: [{ view: out.createView(), loadOp: 'clear', storeOp: 'store' }],
        })
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, globals)
        pass.setBindGroup(1, channels)
        if (name === 'rescan') pass.draw(2 * (m.scanSegments + 1), Math.round(s.rackLines))
        else pass.draw(3)
        pass.end()
        cmd.copyTextureToBuffer({ texture: out }, { buffer: buf, bytesPerRow: 256 }, size)
        device.queue.submit([cmd.finish()])
        await buf.mapAsync(M.READ)
        const data = Buffer.from(buf.getMappedRange().slice(0))
        buf.unmap()
        // The A/B water reveal reads the original pixel's transition weight.
        for (let i = 3; i < data.length; i += 4) assert.equal(data[i], pixels[i], name + ' alpha')
        return data
      }
    }
    try {
      const digital = await run('dataBus'),
        rack = await run('rack')
      const same = (x, y) => Buffer.compare(x, y) === 0
      assert.ok(same(await digital({}), pixels))
      assert.ok(same(await rack({ rackMix: 0 }), pixels))
      for (const key of ['bashHold', 'bashSort', 'bashMosh', 'bashBus', 'bashDither', 'bashPlane']) {
        assert.ok(!same(await digital({ [key]: 1 }), pixels), key)
      }
      const styles = new Set()
      for (const voice of m.rackVoices.keys()) {
        const data = await rack(m.rackProgram(voice))
        assert.ok(!same(data, pixels))
        styles.add(data.toString('base64'))
      }
      assert.equal(styles.size, m.rackVoices.length)
      const patchbay = new Set()
      for (const rackWire of m.rackWires.keys()) {
        const data = await rack({ ...m.rackProgram(1), rackWire })
        patchbay.add(data.toString('base64'))
      }
      assert.equal(patchbay.size, m.rackWires.length)
      const patch = m.rackProgram(3)
      assert.ok(!same(await rack(patch), await rack(patch, false)))
      assert.ok(!same(await rack(patch), await rack({ ...patch, rackFreeze: true })))
      assert.ok(same(await digital({ bashHold: 1 }, false), pixels))
      const scan = await run('rescan')
      const wild = m.rackProgram(12)
      const contours = await scan(wild)
      assert.ok(same(await scan({ ...wild, rackLift: 0 }), pixels))
      assert.ok(!same(contours, pixels))
      assert.ok(!same(contours, await scan({ ...wild, rackLines: 16 })))
      assert.ok(!same(contours, await scan({ ...wild, rackLift: 45 })))
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
      device.destroy()
    }
  })
