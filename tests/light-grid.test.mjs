import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup, globalsLength, globalSpan, readGlobal } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

test('Auto, fixed captures and mirror resizing never reuse a different reflection sample pattern', async () => {
  const { renderer, s, sim, device, output, rig, maps } = setup({
    quality: 'Ultra', model: 'Physical', reflection: 1, trace: true,
  })
  const stage = new m.Stage()
  stage.camera = rig
  stage.sim = sim
  stage.attach(renderer)
  const draw = (advance = true) => {
    device.log.uniforms.length = 0
    if (advance) sim.tick(s)
    stage.draw(output, s, +advance, advance ? m.STEP : 0, 0)
    const frame = device.log.uniforms.find(u => u.length === globalsLength && !readGlobal(u, 'detail')[2])
    return [readGlobal(frame, 'paths')[0], readGlobal(frame, 'transport')[2], renderer.images.mirror.width]
  }
  try {
    sim.paused = false
    const width = output.width
    assert.deepEqual(draw(), [1, 1, width])
    await renderer.looks.pending
    assert.deepEqual(draw(), [2, 1, width])
    // Auto starts at High with a full mirror, but takes fewer samples at the edges.
    stage.fixedRays = true
    assert.deepEqual(draw(), [1, 0, width])
    assert.deepEqual(draw(), [2, 0, width])
    stage.fixedRays = false
    assert.deepEqual(draw(false), [1, 1, width])
    assert.deepEqual(draw(), [2, 1, width])
    stage.budget.rays.mode = 'High'
    assert.deepEqual(draw(), [1, 0, width])
    assert.deepEqual(draw(), [2, 0, width])
    renderer.halfReflections = true
    assert.deepEqual(draw(), [1, 0, width / 2])
    assert.deepEqual(draw(), [2, 0, width / 2])
    renderer.halfReflections = false
    assert.deepEqual(draw(), [1, 0, width])
  } finally {
    stage.destroy()
    output.destroy()
    maps.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('pool lighting follows ray quality, camera cuts and the mist shadow switch', async () => {
  const { renderer, s, sim, device, output, rig, maps } = setup({
    quality: 'High', model: 'Physical', reflection: 1, trace: true, shadows: true, realPlume: 1, rayFocus: 1,
  })
  const { log } = device
  const draw = (level, shadows = true, advance = true) => {
    renderer.rayLevel = level
    log.uniforms.length = log.dispatches.length = 0
    if (advance) sim.tick(s)
    renderer.render(output, rig, sim, { ...s, shadows }, 1)
    const frame = log.uniforms.find(u => u.length === globalsLength && !readGlobal(u, 'detail')[2])
    return [readGlobal(frame, 'paths'), readGlobal(frame, 'transport')[0]]
  }
  try {
    sim.paused = false
    draw(2)
    await renderer.looks.pending
    assert.deepEqual(draw(2), [[2, 2, 0, 1], 1])
    assert.ok(renderer.waterHistory.buffer.size <= 64 * 1024 ** 2)
    // A reveal can redraw the first frame without advancing the simulation.
    assert.deepEqual(draw(2, true, false), [[2, 2, 0, 1], 1])
    assert.deepEqual(draw(2), [[3, 2, 0, 1], 1])
    rig.vp.elements[12] += .1
    assert.deepEqual(draw(2, true, false), [[1, 2, 0, 1], 1])
    assert.deepEqual(draw(2), [[2, 2, 0, 1], 1])
    rig.vp.elements[12] += 3
    assert.deepEqual(draw(2), [[1, 2, 0, 1], 1])
    assert.deepEqual(draw(2, false), [[1, 2, 0, 1], 0])
    assert.deepEqual(draw(3), [[1, 2, 128, 1], 1])
    assert.ok(log.dispatches.some(([step]) => step === 'fillLightGrid'))
    assert.deepEqual(draw(3), [[2, 2, 128, 1], 1])
    assert.ok(!log.dispatches.some(([step]) => step === 'fillLightGrid'))
    assert.deepEqual(draw(1), [[0, 1, 0, 1], 0])
    assert.equal(renderer.waterHistory, undefined)
    assert.equal(renderer.lightGrid, undefined)
    draw(3)
    renderer.releaseTargets()
    assert.equal(renderer.waterHistory, undefined)
    assert.equal(renderer.lightGrid, undefined)
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(log.live, 0)
})

test('a world ray hits a translated indexed wall with no camera depth bound', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { gpu, globals } = nativeGpu()
  const device = await (await gpu.requestAdapter()).requestDevice()
  const { GPUBufferUsage: B, GPUMapMode: MapMode } = globals
  const audit = setup()
  const previous = globalThis.GPUBufferUsage
  globalThis.GPUBufferUsage = B
  const buffer = (data, usage) => {
    const result = device.createBuffer({ size: data.byteLength, usage, mappedAtCreation: true })
    new Uint8Array(result.getMappedRange()).set(new Uint8Array(data.buffer))
    result.unmap()
    return result
  }
  try {
    const grid = new m.LightGrid(device, 64)
    const vertices = buffer(new Float32Array([
      0, -2, -2, 1, 0, 0, 0, 0,
      0,  2, -2, 1, 0, 0, 0, 0,
      0,  0,  2, 1, 0, 0, 0, 0,
    ]), B.STORAGE)
    const indices = { buffer: buffer(new Uint16Array([0, 1, 2, 0]), B.STORAGE), format: 'uint16' }
    const u = new Float32Array(globalsLength)
    globalSpan(u, 'pool')[0] = 24
    globalSpan(u, 'paths')[2] = grid.side
    const frame = buffer(u, B.UNIFORM)
    const result = device.createBuffer({ size: 16, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size: 16, usage: B.MAP_READ | B.COPY_DST })
    const code = `${audit.renderer.p.poolWater(false, false).fragment.module.code}
      @group(1) @binding(11) var<storage,read_write> answer:vec4f;
      @compute @workgroup_size(1) fn checkRay() {
        let ray=findStone(vec3f(0.),vec3f(1.,0.,0.));
        let miss=findStone(vec3f(0.),vec3f(-1.,0.,0.));
        answer=vec4f(ray.p.x,ray.n.x,ray.material,miss.material);
      }`
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'checkRay' },
    })
    for (const x of [3, 6]) {
      const cmd = device.createCommandEncoder()
      grid.build(cmd, String(x), 24, () => [{
        vertices, indices, triangles: 1, place: [1, 0, 0, x, 0, 1, 0, 0, 0, 0, 1, 0],
      }])
      const pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: frame } }],
      }))
      pass.setBindGroup(1, device.createBindGroup({
        layout: pipeline.getBindGroupLayout(1), entries: [
          { binding: 7, resource: { buffer: grid.cells } }, { binding: 11, resource: { buffer: result } },
        ],
      }))
      pass.dispatchWorkgroups(1)
      pass.end()
      cmd.copyBufferToBuffer(result, 0, read, 0, 16)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(MapMode.READ)
      const [distance, normal, material, miss] = new Float32Array(read.getMappedRange())
      read.unmap()
      assert.ok(Math.abs(distance - x) < .001 && normal < -.99 && material > 0)
      assert.equal(miss, 0)
    }
    grid.destroy()
  } finally {
    globalThis.GPUBufferUsage = previous
    audit.renderer.destroy()
    audit.output.destroy()
    audit.maps.destroy()
    device.destroy()
  }
})

test('sunlight attenuates through spray and a crest focuses below while a trough focuses above', {
  skip: !process.env.CASCADE_DAWN,
}, async () => {
  const { gpu, globals } = nativeGpu()
  const device = await (await gpu.requestAdapter()).requestDevice()
  const { GPUBufferUsage: B, GPUMapMode: MapMode } = globals
  const audit = setup()
  try {
    const u = new Float32Array(globalsLength)
    globalSpan(u, 'pool')[0] = 8
    globalSpan(u, 'detail')[0] = 8
    globalSpan(u, 'sun')[1] = 1
    globalSpan(u, 'transport')[0] = 1
    globalSpan(u, 'focusRays')[0] = 1
    globalSpan(u, 'waves')[0] = 1
    globalSpan(u, 'fluid')[3] = 1.33
    globalSpan(u, 'fx')[3] = 2
    const mist = new Float32Array(16)
    mist.set([-1, -1, -1, 0, 1, 1, 1, 0])
    const dims = new Uint32Array(mist.buffer)
    dims[3] = dims[7] = 2
    mist.fill(Math.LN2, 8)
    const waves = new Float32Array(8 * 8 * 4)
    const code = `${audit.renderer.p.rocks.fragment.module.code}
      @group(0) @binding(16) var<storage,read_write> measured:vec4f;
      @compute @workgroup_size(1) fn checkSun() {
        let up=vec3f(0.,1.,0.);
        measured=vec4f(sprayTransmission(-2.*up),sprayTransmission(vec3f(2.,0.,0.)),
          bankCaustic(-up,up),bankCaustic(up,-up));
      }`
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'checkSun' },
    })
    const entries = [u, waves, mist].map((values, i) => {
      const buffer = device.createBuffer({ size: values.byteLength, usage: B.COPY_DST | (i ? B.STORAGE : B.UNIFORM) })
      device.queue.writeBuffer(buffer, 0, values)
      return { binding: [0, 6, 15][i], resource: { buffer } }
    })
    const result = device.createBuffer({ size: 16, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size: 16, usage: B.COPY_DST | B.MAP_READ })
    entries.push({ binding: 16, resource: { buffer: result } })
    const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries })
    // Probe the same receiver through a volume of optical depth ln(2).
    // Economy needs an active rising plume, ordinary water and shadows.
    for (const [rays, quality, shadows, plume, ordinary, expected] of [
      [2, 1, 1, 1, 1, .5], [1, 1, 1, 1, 1, .5], [1, 2, 1, 1, 1, .5],
      [0, 1, 1, 1, 1, 1], [1, 0, 1, 1, 1, 1], [1, 1, 0, 1, 1, 1],
      [1, 1, 1, 0, 1, 1], [1, 1, 1, 1, 0, 1],
    ]) {
      globalSpan(u, 'fx')[3] = rays
      globalSpan(u, 'post')[3] = quality
      globalSpan(u, 'detail')[3] = shadows
      globalSpan(u, 'realLand')[3] = plume
      globalSpan(u, 'transport').set([+(rays >= 2), ordinary])
      device.queue.writeBuffer(entries[0].resource.buffer, 0, u)
      for (const height of rays === 2 ? [0, .1, -.1] : [0]) {
        waves[4 * (4 * 8 + 4)] = height
        device.queue.writeBuffer(entries[1].resource.buffer, 0, waves)
        const cmd = device.createCommandEncoder()
        const pass = cmd.beginComputePass()
        pass.setPipeline(pipeline)
        pass.setBindGroup(0, group)
        pass.dispatchWorkgroups(1)
        pass.end()
        cmd.copyBufferToBuffer(result, 0, read, 0, 16)
        device.queue.submit([cmd.finish()])
        await read.mapAsync(MapMode.READ)
        const [attenuated, clear, below, above] = new Float32Array(read.getMappedRange())
        read.unmap()
        assert.ok(Math.abs(attenuated - expected) < 1e-5)
        assert.equal(clear, 1)
        assert.equal(below > 0, height > 0)
        assert.equal(above > 0, height < 0)
      }
    }
  } finally {
    audit.renderer.destroy()
    audit.output.destroy()
    audit.maps.destroy()
    device.destroy()
  }
})

test('reflection history rejects old stamps, depth jumps and tilted facets', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { gpu, globals } = nativeGpu()
  const device = await (await gpu.requestAdapter()).requestDevice()
  const { GPUBufferUsage: B, GPUTextureUsage: T, GPUMapMode: MapMode } = globals
  const audit = setup()
  try {
    const code = `${audit.renderer.p.poolWater(false, false).fragment.module.code}
      @group(1) @binding(11) var<storage,read_write> historyResult:vec4f;
      @compute @workgroup_size(1) fn checkHistory() {
        let up=vec3f(0.,1.,0.);
        if(g.paths.x==1.){saveReflection(vec2f(1.5),vec3f(2.,1.,.25),up,1.);return;}
        let old=previousReflection(vec3f(0.),up);
        let turned=previousReflection(vec3f(0.),vec3f(1.,0.,0.));
        historyResult=vec4f(old.r,old.b,old.a,turned.a);
      }`
    const pipeline = await device.createComputePipelineAsync({
      layout: 'auto', compute: { module: device.createShaderModule({ code }), entryPoint: 'checkHistory' },
    })
    const u = new Float32Array(globalsLength)
    const frame = device.createBuffer({ size: u.byteLength, usage: B.UNIFORM | B.COPY_DST })
    const memory = device.createBuffer({ size: 64, usage: B.STORAGE })
    const opaque = device.createTexture({ size: [2, 2], format: 'rgba8unorm', usage: T.TEXTURE_BINDING })
    const result = device.createBuffer({ size: 16, usage: B.STORAGE | B.COPY_SRC })
    const read = device.createBuffer({ size: 16, usage: B.COPY_DST | B.MAP_READ })
    const scene = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: frame } }],
    })
    const pool = device.createBindGroup({
      layout: pipeline.getBindGroupLayout(1), entries: [
        { binding: 1, resource: opaque.createView() },
        { binding: 8, resource: { buffer: memory } },
        { binding: 11, resource: { buffer: result } },
      ],
    })
    for (const [stamp, depth] of [[1, 1], [2, 1], [2, 1.5], [4, 1]]) {
      globalSpan(u, 'previousWater')[15] = depth
      globalSpan(u, 'paths').set([stamp, 1, 0, 1])
      device.queue.writeBuffer(frame, 0, u)
      const cmd = device.createCommandEncoder()
      const pass = cmd.beginComputePass()
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, scene)
      pass.setBindGroup(1, pool)
      pass.dispatchWorkgroups(1)
      pass.end()
      cmd.copyBufferToBuffer(result, 0, read, 0, 16)
      device.queue.submit([cmd.finish()])
      await read.mapAsync(MapMode.READ)
      const [red, blue, confidence, tilted] = new Float32Array(read.getMappedRange())
      read.unmap()
      if (stamp === 1) continue
      assert.equal(tilted, 0)
      assert.equal(confidence, stamp === 2 && depth === 1 ? 1 : 0)
      if (confidence) assert.ok(Math.abs(red - 2) < .02 && Math.abs(blue - .25) < .01)
    }
  } finally {
    audit.renderer.destroy()
    audit.output.destroy()
    audit.maps.destroy()
    device.destroy()
  }
})
