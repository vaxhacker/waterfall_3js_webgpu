import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup, readGlobal, globalsLength } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'
import { withParts } from './wgsl-parts.mjs'
import { shaderProof } from './shader-proof.mjs'

const waterline = {
  quality: 'High', diveEnabled: true, diveEase: 0, diveHeight: -.88, diveBubbles: 80,
  path: 'Manual', frameRadius: 6, frameYaw: 0, framePitch: 0, frameZ: .1, frameY: 1.5,
  ripple: 0, whirlSpeed: 0, floodEnabled: true, floodPulse: 0,
  spray: 0, jetSpray: 0, foliage: false, leafFall: 0, fire: false, weather: 'Clear',
}

test('Flood and tide lift a submerged camera, preserving true depth and the active listener', () => {
  const { sim, rig, s, renderer, maps, output } = setup({ ...waterline, diveHeight: -.31 })
  try {
    for (const floodBase of [0, .51, 1.4]) {
      for (const orreryEnabled of [false, true]) {
        const scene = { ...s, floodBase, orreryEnabled, orreryTide: .28 }
        sim.time = 13.5
        rig.update(16/9, s.fov, 0, scene, sim.terrain, sim)
        const eye = rig.camera.position
        assert.ok(Math.abs(rig.dive.depth + scene.diveHeight) < 1e-6)
        assert.ok(Math.abs(rig.dive.surface - sim.poolLevel(scene, eye.x, eye.z)) < 1e-6)
        assert.ok(Math.abs(rig.dive.surface - eye.y - rig.dive.depth) < 1e-6)
        assert.equal(rig.dive.immersion, 1)
        const current = eye.y
        rig.update(16/9, s.fov, 0, { ...scene, orreryEnabled: false }, sim.terrain)
        assert.ok(Math.abs(eye.y - floodBase - scene.diveHeight) < 1e-6)
        if (orreryEnabled) assert.notEqual(eye.y, current)
      }
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('Air reuses the sprite pass only underwater with nonzero density, even when all above-water spray is off', () => {
  const { sim, rig, s, device, renderer, maps, output } = setup(waterline)
  try {
    assert.ok(globalsLength <= m.frameRoom)
    function inspect(patch) {
      const scene = { ...s, ...patch }
      rig.update(16/9, s.fov, 0, scene, sim.terrain, sim)
      device.log.draws.length = device.log.uniforms.length = 0
      renderer.render(output, rig, sim, scene, 0)
      const uniforms = device.log.uniforms.filter(u => u.length === globalsLength)
      assert.ok(uniforms.length)
      for (const frame of uniforms) {
        assert.deepEqual(readGlobal(frame, 'dive'), [
          +scene.diveEnabled, rig.dive.surface, rig.dive.depth, rig.dive.immersion,
        ].map(Math.fround))
        assert.deepEqual(readGlobal(frame, 'diveGlass'), [
          rig.dive.wet, rig.dive.age, scene.diveBubbles * .01, scene.diveDry,
        ].map(Math.fround))
      }
      return device.log.draws.filter(([entry, , , , , , first]) => entry === 'sprayVS' && first === 131072)
        .map(row => row[3])
    }
    assert.deepEqual(inspect({ diveEnabled: false }), [])
    assert.deepEqual(inspect({ diveBubbles: 0 }), [])
    assert.deepEqual(inspect({ diveBubbles: 25 }), [1050])
    assert.deepEqual(inspect({ diveBubbles: 100 }), [4200])
    assert.deepEqual(inspect({ diveHeight: .9 }), [])
    assert.ok(rig.dive.wet > 0)
    assert.deepEqual(inspect({ freeze: 100 }), [])
    assert.deepEqual(inspect({ liquid: 'Oil' }), [])
    assert.deepEqual(inspect({ diveEnabled: false }), [])
    assert.equal(rig.dive.wet, 0)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

if (process.env.CASCADE_DAWN) test('WGSL interface matches Fresnel including the critical cone and bounds the submerged distance', async () => {
  const { gpu, globals } = nativeGpu()
  const adapter = await gpu.requestAdapter()
  const device = await adapter.requestDevice()
  const B = globals.GPUBufferUsage
  const materials = [1, 1.1, 1.333, 1.485, 1.67, 2.417]
  const count = materials.length * 1025, size = count * 16
  const output = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
  const read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
  try {
    device.pushErrorScope('validation')
    const code = await withParts(`
      @group(0) @binding(0) var<storage, read_write> out:array<vec4f>;
      @compute @workgroup_size(64)
      fn test(@builtin(global_invocation_id) id:vec3u){
        let i=id.x;
        if (i>=${count}u){return;}
        let eta=array<f32,6>(${materials.join(',')})[i/1025u];
        let c=f32(i%1025u)/1024.;
        let ray=2.*c-1.;
        out[i]=vec4f(internalInterface(c,eta),waterPath(.75,ray,12.),waterPath(-.1,ray,12.));
      }`, 'dive-surface', 'dive-optics')
    const module = device.createShaderModule({ code })
    const pipeline = await device.createComputePipelineAsync({ layout:'auto', compute:{module,entryPoint:'test'} })
    const group = device.createBindGroup({ layout:pipeline.getBindGroupLayout(0), entries:[{binding:0,resource:{buffer:output}}] })
    const cmd = device.createCommandEncoder()
    const pass = cmd.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(Math.ceil(count/64))
    pass.end()
    cmd.copyBufferToBuffer(output, 0, read, 0, size)
    device.queue.submit([cmd.finish()])
    await read.mapAsync(globals.GPUMapMode.READ)
    const data = new Float32Array(read.getMappedRange())
    for (let i = 0; i < count; i++) {
      const c = (i % 1025) / 1024
      const eta = Math.fround(materials[Math.floor(i / 1025)])
      const exit = Math.sqrt(Math.max(0, 1 - eta ** 2 * (1 - c ** 2)))
      const rs = (eta * c - exit) / (eta * c + exit)
      const rp = (c - eta * exit) / (c + eta * exit)
      const expected = eta === 1 ? 0 : exit === 0 ? 1 : (rs**2 + rp**2)/2
      assert.ok(Math.abs(data[i*4] - expected) < 8e-5, 'reflection at ' + i)
      assert.ok(Math.abs(data[i*4+1] - exit) < 8e-6, 'Snell at ' + i)
      assert.ok(Math.abs(data[i*4+2] - (c > .5 ? Math.min(12, .75/(2*c-1)) : 12)) < .00001)
      assert.equal(data[i*4+3], 0)
    }
    assert.equal(await device.popErrorScope(), null)
  } finally {
    if (read.mapState === 'mapped') read.unmap()
    read.destroy()
    output.destroy()
    await device.queue.onSubmittedWorkDone()
    const lost = device.lost
    device.destroy()
    await lost
  }
})

if (process.env.CASCADE_DAWN) test('Leaf edges count as in front of the pool only on the side of the eye', async () => {
  const { gpu, globals } = nativeGpu()
  const device = await (await gpu.requestAdapter()).requestDevice()
  const B = globals.GPUBufferUsage
  // Eye height, then the leaf, then whether the water lies beyond it. The
  // eye is at z 10, the level at 1.4 and the local water .2 above it.
  const cases = [
    [3, 0, 2, 0, 1],      // over the water
    [3, 0, 1.5, 0, 0],    // above the level but under the local water
    [3, 0, .5, 0, 0],     // under water
    [3, 0, 3.5, 0, 0],    // higher than the eye, against the bank or sky
    [3, 0, 2.9, 0, 0],    // the line meets the water past the far shore
    [.5, 0, 1, 0, 1],     // both under water, looking up
    [.5, 0, 3, 0, 0],     // seen from below through the surface
  ]
  const size = cases.length * 16
  const output = device.createBuffer({ size, usage: B.STORAGE | B.COPY_SRC })
  const read = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
  try {
    const code = await withParts(`
      struct Frame{eye:vec4f,pool:vec4f}
      var<private> g:Frame;
      fn poolStage()->f32{return 1.4;}
      fn isleWater(p:vec2f)->f32{return 1.6;}
      @group(0) @binding(0) var<storage, read_write> out:array<vec4f>;
      @compute @workgroup_size(1)
      fn test(@builtin(global_invocation_id) id:vec3u){
        let row=array<vec4f,${cases.length}>(${cases.map((c) => `vec4f(${c.slice(0, 4)})`)})[id.x];
        g.eye=vec4f(0.,row.x,10.,0.);
        g.pool=vec4f(24.,2.,0.,0.);
        out[id.x]=vec4f(f32(poolBehind(row.yzw)));
      }`, 'scene')
    const module = device.createShaderModule({ code })
    const pipeline = await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: 'test' } })
    const group = device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: output } }] })
    const cmd = device.createCommandEncoder()
    const pass = cmd.beginComputePass()
    pass.setPipeline(pipeline)
    pass.setBindGroup(0, group)
    pass.dispatchWorkgroups(cases.length)
    pass.end()
    cmd.copyBufferToBuffer(output, 0, read, 0, size)
    device.queue.submit([cmd.finish()])
    await read.mapAsync(globals.GPUMapMode.READ)
    const data = new Float32Array(read.getMappedRange())
    for (const [i, c] of cases.entries()) assert.equal(data[i * 4], c[4], 'case ' + i)
  } finally {
    if (read.mapState === 'mapped') read.unmap()
    read.destroy()
    output.destroy()
    await device.queue.onSubmittedWorkDone()
    const lost = device.lost
    device.destroy()
    await lost
  }
})

test('All 45 scanned cobbles are planted in the pool floor after rotation and scaling', () => {
  const { vertices, meshes } = m.fieldScans()
  const rock = meshes[2]
  const xz = []
  for (const [depth, rockWidth, rockHeight, rockTilt] of [
    [2.9, 1, 1, 0], [.8, .6, .4, -1], [.8, 1.45, 2, 1], [7, 1.2, 1.7, -.55],
  ]) {
    const s = m.validateSettings({ ...m.preset(0), depth, rockWidth, rockHeight, rockTilt, fire: false })
    const bed = new m.Terrain(new Float32Array(), 0, s.basin, depth)
    const { draws, values } = m.populate(s, bed)
    const batch = draws.find(d => d.start === rock.start)
    // The last eight copies carry the fixed fern ledges along both banks.
    assert.ok(batch?.instances >= 53)
    const end = batch.instances - 8
    const sites = []
    for (let i = end - 45; i < end; i++) {
      const k = (batch.first + i) * 16
      let low = Infinity
      let high = -Infinity
      for (let j = 0; j < rock.count; j++) {
        const v = (rock.base + j) * 8
        const y = values[k+4]*vertices[v] + values[k+5]*vertices[v+1] + values[k+6]*vertices[v+2] + values[k+7]
        low = Math.min(y, low)
        high = Math.max(y, high)
      }
      assert.ok(low < -depth && high > -depth && high < 0, JSON.stringify({ depth, i, low, high }))
      sites.push(values[k+3], values[k+11])
    }
    if (xz.length) assert.deepEqual(sites, xz)
    else xz.push(...sites)
  }
})

test('The cliff behind the fall meets the submerged bed without a view through the ledge', () => {
  // Slice through every solid triangle upstream, then cast a row of
  // horizontal rays at the bottom and halfway to the free surface.
  for (const preview of [true, false]) for (const depth of [.8, 2.9, 7]) {
    const s = { ...m.preset(0), depth, foliage: false }
    const { vertices: v, solidCount } = m.landscapes.read(s, preview)
    for (const level of [.51, .93]) {
      const y = -depth * level
      const hits = new Uint8Array(101)
      for (let i = 0; i < solidCount * 8; i += 24) {
        if (v[i+2] > -1.5 || v[i+2] < -9) continue
        let left = Infinity, right = -Infinity
        for (let j = 0; j < 3; j++) {
          const a = i + 8 * j, b = i + 8 * ((j + 1) % 3)
          if ((v[a+1] > y) === (v[b+1] > y)) continue
          const x = v[a] + (v[b] - v[a]) * (y - v[a+1]) / (v[b+1] - v[a+1])
          left = Math.min(left, x)
          right = Math.max(right, x)
        }
        if (left <= right)
          hits.fill(1, Math.max(0, Math.ceil((left + 3) * 20)), Math.max(0, Math.floor((right + 3) * 20) + 1))
      }
      assert.ok(hits.every(Boolean), JSON.stringify({ preview, depth, y, firstMiss: hits.indexOf(0) / 20 - 3,
        count: hits.filter(v => !v).length }))
    }
  }
})

test('underwater air receives the placed rock outlets without changing the sprite count', () => {
  const rocks = Array(8).fill(null)
  rocks[0] = { shape: 'Round', material: 'Slate', turn: 0 }
  rocks[6] = { shape: 'Tooth', material: 'Slate', turn: 0 }
  const preset = m.preset(m.presets.findIndex(p => p.name === 'Milkweed at Noon'))
  const { renderer, device, sim, s, rig, maps, output } = setup({
    ...preset, ...waterline, floodBase: 0, rocks: m.writeRocks(rocks), rockSpray: 1,
  })
  try {
    for (const rockSpray of [1, 0]) {
      const scene = { ...s, rockSpray }
      device.log.draws.length = device.log.uniforms.length = 0
      renderer.render(output, rig, sim, scene, 0)
      const frame = device.log.uniforms.find(u => u.length === globalsLength)
      const strikes = readGlobal(frame, 'strikes')
      assert.equal(strikes[3], rockSpray)
      if (rockSpray) assert.deepEqual(strikes, Array.from(renderer.rockSpray.contact.strikes))
      else assert.ok(strikes.every(v => v === 0))
      const air = device.log.draws.filter(row => row[0] === 'sprayVS' && row[6] === 131072)
      assert.deepEqual(air.map(row => row[3]), [3360])
    }
    for (const veiled of [false, true]) {
      const code = renderer.p.drops('parted', veiled).vertex.module.code
      assert.ok(code.includes('strikeOutlet(band.x'))
      assert.ok(!code.includes('fn strikePressure('))
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

if (process.env.CASCADE_DAWN) test('a split jet sends the diverted share to discrete outlets', async () => {
  const code = await withParts(`
    @group(0) @binding(0) var<storage,read_write> out:array<vec4f>;
    @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u){
      var hits:array<vec4f,8>;
      hits[0].w=f32(id.y);
      hits[3]=vec4f(-2.,3.,1.,0.);
      hits[4]=vec4f(2.,3.,.5,0.);
      let seed=(f32(id.x)+.5)/160.;
      out[id.y*160u+id.x]=vec4f(strikeOutlet(0.,seed,hits),divertedShare(0.,hits));
    }`, 'landing')
  const rows = await shaderProof(process.env.CASCADE_DAWN, code, 160, 2)
  assert.ok(rows.subarray(0, 640).every(n => n === 0))
  for (let i = 0; i < 160; i++) {
    const k = 640 + i * 4
    const hit = i < 68 ? [-2, 3, 1] : i < 102 ? [2, 3, .5] : [0, 0, 0]
    assert.deepEqual(Array.from(rows.subarray(k, k + 3)), hit)
    assert.ok(Math.abs(rows[k + 3] - 102 / 160) < 1e-6)
  }
})

test('Manual flight draws the submerged pool and bubbles and can pick the water from below', () => {
  const { sim, rig, s, device, renderer, maps, output } = setup({ ...waterline, diveEnabled: false })
  try {
    rig.advance(.8, s, new Set(['q']))
    rig.update(16/9, s.fov, 0, s, sim.terrain, sim)
    assert.ok(rig.dive.depth > .5)
    let surface
    rig.pick(.5, .5, ray => {
      surface = sim.pickWater(ray, s, rig.dive.active)
      return surface
    })
    assert.ok(surface && Math.abs(surface.y - sim.poolLevel(s, surface.x, surface.z)) < .0001)
    renderer.render(output, rig, sim, s, 0)
    const frame = device.log.uniforms.find(u => u.length === globalsLength)
    assert.deepEqual(readGlobal(frame, 'dive'), [1, rig.dive.surface, rig.dive.depth, 1].map(Math.fround))
    assert.ok(device.log.draws.some(([entry, , , , , , first]) => entry === 'sprayVS' && first === 131072))
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('The inspector finds the pool through a manual dive and clears it when the eye rises', async () => {
  const { sim, rig, s, device, renderer, maps, output } = setup({ ...waterline, diveEnabled: false })
  try {
    // The opaque pass sees sky behind the water. Keep its depth at the far plane
    // and let the camera and the simulation supply the actual surface position.
    const probe = new m.PixelProbe(device)
    renderer.probe = probe
    const pixels = new ArrayBuffer(probe.result.size)
    const sample = new Float32Array(pixels, 0, 5)
    probe.result.getMappedRange = () => pixels
    const inspect = async (key, alpha) => {
      rig.advance(.8, s, new Set([key]))
      rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
      assert.equal(s.diveEnabled, false)
      renderer.render(output, rig, sim, s, 0)
      sample.set([1, 0, 0, 0, alpha])
      return renderer.inspect({ x: .5, y: .5 }, output, rig, s, sim)
    }
    const underwater = await inspect('q', 1.125)
    assert.ok(rig.dive.active && rig.dive.depth > .5)
    assert.equal(underwater.zone, 'Pool')
    const [x, y, z] = underwater.world
    assert.ok(Math.abs(y - sim.poolLevel(s, x, z)) < .0001)
    const above = await inspect('e', 0)
    assert.equal(rig.dive.active, false)
    assert.equal(above.zone, 'Sky')
    assert.equal(above.world, undefined)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})
