import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4 } from 'three'
import { deviceForAudit, m, setup } from './gpu-commands.mjs'

function dispose({ renderer, maps, output, device }) {
  renderer.destroy()
  maps.destroy()
  output.destroy()
  assert.equal(device.log.live, 0)
}

test('scan lists keep order and separate the sun, main view and mirror in one submission', () => {
  const device = deviceForAudit()
  let indices
  const upload = device.queue.writeBuffer
  device.queue.writeBuffer = (buffer, offset, data) => {
    if (buffer.usage & GPUBufferUsage.INDEX) indices = data
    upload(buffer, offset, data)
  }
  const scans = m.uploadScans(device)
  device.queue.writeBuffer = upload
  const original = m.fieldScans().indices
  assert.equal(scans.indexFormat, 'uint16')
  assert.ok(indices instanceof Uint16Array)
  assert.equal(indices.length, original.length)
  assert.equal(indices.findIndex((value, i) => value !== original[i]), -1)
  const field = new m.Field(device, scans)
  // The identity transform has WebGPU near plane z = 0. Small instances
  // include a submerged stone, a near-plane reject and a box on the edge.
  const subjects = [
    [0, 0.2, 0.4],
    [0.1, -0.35, 0.5],
    [0, 0.2, -0.15],
    [0, 0.3, 0.6],
    [2, 0.2, 0.7],
    [1, 0.3, 0.3],
    [0, 0.1, 0.5, 0.5],
    [0, 0.2, 0.5, 0.51],
    [0, 0.3, 0.5, -0.1],
    [0, 0.4, 0.5, -0.11],
    [1.5, 0.1, 0.5, 0.25],
  ]
  const values = new Float32Array(subjects.flatMap(([x, y, z, density = 0], id) =>
    [0.001, 0, 0, x, 0, 0.001, 0, y, 0, 0, 0.001, z, id < 6 ? 3 : 7, density, id, 0],
  ))
  const { meshes } = m.fieldScans()
  const draws = [
    { ...meshes[0], first: 0, instances: 6, plant: false },
    { ...meshes[5], first: 6, instances: 5, plant: true },
  ]
  const settings = {
    ...m.preset(0), foliage: true, sway: 0, fanPower: 0, shrubs: 50, foreground: 0.1,
    space: 'Gorge', pattern: 'None', look: 'Photorealistic',
  }
  const vp = new Matrix4()
  const memory = new Float32Array(field.instances.size / 4)
  const write = device.queue.writeBuffer
  let writes = 0
  device.queue.writeBuffer = (buffer, offset, data) => {
    assert.equal(buffer, field.instances)
    memory.set(data, offset / 4)
    writes++
    write(buffer, offset, data)
  }
  const ids = ({ draws, offset = 0 }) => draws.flatMap(({ first, instances }) =>
    Array.from({ length: instances }, (_, i) => memory[offset / 4 + (first + i) * 16 + 14]),
  )
  const visible = (options = {}, mirror = false) => ids(field.project({ ...settings, ...options }, vp, mirror))
  try {
    field.update(settings, undefined, { draws, values })
    const main = field.project(settings, vp, false)
    const mirror = field.project(settings, vp, true)
    assert.ok(main.offset >= values.byteLength && mirror.offset - main.offset >= values.byteLength)
    assert.deepEqual(ids({ draws }), subjects.map((_, i) => i))
    assert.deepEqual(ids(main), [0, 1, 3, 5, 6, 8])
    assert.deepEqual(ids(mirror), [0, 3, 5, 6, 8])
    assert.deepEqual(visible({ foliage: false }), [0, 1, 3, 5])
    assert.deepEqual(visible(), [0, 1, 3, 5, 6, 8])
    assert.equal(writes, 3, 'unchanged and shortened lists reuse their transforms')
    assert.deepEqual(visible({ space: 'Orbit' }), [0, 1, 3, 5, 6, 8])
    assert.deepEqual(visible({ fanPower: 32 }), [0, 1, 3, 5, 6, 8, 10])
    assert.deepEqual(visible({ shrubs: 100, foreground: 1 }), [0, 1, 3, 5, 6, 7, 8, 9])
    assert.deepEqual(visible(), [0, 1, 3, 5, 6, 8])
    // Warped meshes and snapped projections require a conservative fallback.
    for (const options of [
      { space: 'Saddle' }, { pattern: 'Helix' }, { look: 'SGI VRML' },
      { look: '80s CGI' }, { look: 'PlayStation' },
    ]) assert.deepEqual(visible(options, true), [0, 1, 2, 3, 4, 5, 6, 8, 10])
    vp.makeTranslation(-2, 0, 0)
    assert.deepEqual(visible(), [4, 5, 10])
    assert.deepEqual(ids({ draws }), subjects.map((_, i) => i))
  } finally {
    field.destroy()
    scans.vertices.destroy()
    scans.indices.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('offscreen scans leave the full light pass and the visible leaf edge list intact', () => {
  const state = setup({
    foliage: true, shadows: true, reflection: 100, model: 'Physical',
    quality: 'High', look: 'Photorealistic', foliageFilter: 1,
  })
  const { renderer, s, device, output, sim, rig } = state
  try {
    renderer.render(output, rig, sim, s, 0)
    const count = (list) => list.reduce((n, d) => n + d.length * d.instances, 0)
    const batch = (fs) => device.log.draws.filter(([, f]) => f === fs).map((d) => d.slice(2))
    const drawn = (fs) => batch(fs).reduce((n, [indices, instances]) => n + indices * instances, 0)
    const all = renderer.field.draws
    assert.ok(count(all) > 0)
    assert.equal(drawn('cutout'), count(all))
    assert.ok(drawn('scanFS') > 0 && drawn('scanFS') < 2 * count(all))
    const plants = new Set(all.filter((d) => d.plant).map((d) => d.start))
    const edges = batch('leafEdgesFS')
    assert.ok(edges.length > 0)
    assert.deepEqual(edges, batch('scanFS').slice(-edges.length))
    assert.ok(edges.every(([, , start]) => plants.has(start)))
  } finally {
    dispose(state)
  }
})

test('the main depth fill keeps the solid ranges and pipelines, with one material draw on Low and previews', () => {
  const state = setup({ ...m.preset(m.sceneIndex('Reservoir of Air')), model: 'Physical', reflection: 100 })
  const { renderer, s, output, rig, sim, device } = state
  const phases = []
  const encoder = device.createCommandEncoder
  device.createCommandEncoder = () => {
    const cmd = encoder()
    const begin = cmd.beginRenderPass
    cmd.beginRenderPass = (spec) => {
      const pass = begin(spec)
      const bind = pass.setBindGroup, set = pass.setPipeline, draw = pass.draw
      let pipeline, phase
      pass.setPipeline = (p) => {
        pipeline = p
        set(p)
      }
      pass.setBindGroup = (i, group) => {
        const flag = renderer.assets.bankPasses.indexOf(group)
        if (i === 1 && flag >= 0) {
          phase = { flag, calls: [] }
          phases.push(phase)
        }
        bind(i, group)
      }
      pass.draw = (...args) => {
        if (pipeline.vertex.entryPoint === 'rockVS') phase.calls.push([pipeline, ...args])
        draw(...args)
      }
      return pass
    }
    return cmd
  }
  const render = (target, quality) => {
    phases.length = 0
    target.render(output, rig, sim, { ...s, quality, foliage: false }, 0)
    return phases.map(({ flag }) => flag)
  }
  const preview = renderer.preview(output.format, s)
  try {
    assert.equal(renderer.assets.bankPasses, preview.assets.bankPasses)
    assert.deepEqual(render(preview, 'High'), [0, 0])
    assert.deepEqual(render(renderer, 'Low'), [0, 0])
    for (const quality of ['High', 'Ultra']) {
      assert.deepEqual(render(renderer, quality), [0, 1, 0])
      const [, depth, shaded] = phases
      assert.ok(depth.calls.some(([p]) => p.fragment.entryPoint === 'builtFS'))
      assert.deepEqual(depth.calls, shaded.calls)
      assert.ok(depth.calls.every(([p], i) =>
        p === shaded.calls[i][0] && p.depthStencil.depthCompare === 'less-equal'))
      assert.equal(depth.calls.reduce((n, [, size]) => n + size, 0), renderer.counts[0])
    }
  } finally {
    preview.destroy()
    dispose(state)
  }
})

const panorama = {
  backdrop: 'Milky Way', skyDrift: 0, planet: 0, moon: 0, lunarRadius: 0, aerialHaze: 0,
  veilDensity: 0, sunBPower: 0, sunCPower: 0, lightning: 0, cityClouds: 0,
  cityTowers: 0, cityWorks: 0, citySigns: 0, look: 'Photorealistic',
}

test('static skies skip six passes without dropping direct atmosphere or frame timestamps', () => {
  const state = setup(panorama)
  const { renderer, s, device, output, sim, rig } = state
  const timestamps = []
  device.features.add('timestamp-query')
  renderer.gpuSample = () => {}
  renderer.timer = {
    start: () => ({ timestampWrites: { beginningOfPassWriteIndex: 0 } }),
    end: () => ({ timestampWrites: { endOfPassWriteIndex: 1 } }),
    encode() {}, measure() {}, dispose() {},
  }
  const encoder = device.createCommandEncoder
  device.createCommandEncoder = () => {
    const cmd = encoder()
    const pass = cmd.beginRenderPass
    cmd.beginRenderPass = (descriptor) => {
      const t = descriptor.timestampWrites
      if (t) timestamps.push(t.beginningOfPassWriteIndex ?? t.endOfPassWriteIndex)
      return pass(descriptor)
    }
    return cmd
  }
  const draw = (changes = {}) => {
    device.log.draws.length = timestamps.length = 0
    sim.time += 1 / 60
    renderer.render(output, rig, sim, { ...s, ...changes }, 0)
    const calls = device.log.draws.map(([, fs]) => fs)
    assert.deepEqual(timestamps, [0, 1])
    assert.ok(calls.includes('atmosphere'))
    return calls.filter((name) => name === 'captureSky' || name === 'filterSky').length
  }
  try {
    assert.equal(draw(), 6)
    rig.yaw += 0.08
    rig.update(16 / 9, s.fov, 0, s)
    assert.equal(draw(), 0)
    assert.equal(draw({ reflection: 0 }), 0)
    for (const key of ['skyYaw', 'skyRise', 'skyBlur', 'sun', 'elevation', 'sunlight', 'sunRadius',
      'stars', 'halo', 'dispersion', 'galaxyTilt', 'nebula', 'tintSkyAmount']) {
      const change = { [key]: s[key] + 0.01 }
      assert.equal(draw(change), 6, key)
      assert.equal(draw(change), 0, key)
      assert.equal(draw(), 6, key)
    }
    for (const change of [
      { backdrop: 'Landscape' }, { backdrop: 'Aurora' }, { backdrop: 'Matrix rain' },
      { skyDrift: 1 }, { planet: 5 }, { lunarRadius: 2 }, { veilDensity: 1 }, { lightning: 100 },
      { sunCPower: 0.1 }, { cityClouds: 1 }, { look: 'SGI VRML' },
    ]) {
      assert.equal(draw(change), 6)
      assert.equal(draw(change), 6)
      assert.equal(draw(), 6, 'rebuild after leaving a moving sky')
    }
    assert.equal(draw(), 0)
    renderer.releaseTargets()
    assert.equal(draw(), 6)
  } finally {
    dispose(state)
  }
})

test('disabled shadows retain a one-texel binding and re-enabling rebuilds the depth map', () => {
  const state = setup({ shadows: false })
  const { renderer, s, output, rig, sim, device } = state
  const draw = (shadows) => {
    device.log.draws.length = 0
    const previous = renderer.shadow
    renderer.render(output, rig, sim, { ...s, shadows }, 0)
    assert.equal(renderer.shadow.width, shadows ? 3072 : 1)
    assert.equal(previous.disposed, previous !== renderer.shadow)
    return Number(device.log.draws.some(([vs]) => vs === 'shadowVS'))
  }
  try {
    assert.equal(renderer.shadow.width, 1)
    assert.equal(draw(false), 0)
    assert.equal(draw(true), 1)
    assert.equal(draw(true), 0)
    assert.equal(draw(false), 0)
    assert.equal(draw(false), 0)
    assert.equal(draw(true), 1)
  } finally {
    dispose(state)
  }
})

test('a paused plant scale or fan edit refreshes the sun map and a pulsing fan follows the shadow clock', () => {
  const state = setup({ shadows: true, foliage: true, sway: 0, fanPower: 0, quality: 'High' })
  const { renderer, s, output, rig, sim, device } = state
  const draw = (settings, time = 0) => {
    sim.time = time
    device.log.draws.length = 0
    renderer.render(output, rig, sim, settings, 0)
    return device.log.draws.some(([vs]) => vs === 'shadowVS')
  }
  try {
    const still = { ...s, plantVariation: 0.12 }
    const wind = { ...still, fanPower: 15, fanHz: 1, fanPulse: 0.8 }
    assert.ok(draw(s))
    assert.ok(!draw(s))
    assert.ok(draw(still))
    assert.ok(draw(wind))
    assert.ok(!draw(wind, 0.01))
    assert.ok(draw(wind, 0.051))
    assert.ok(draw({ ...wind, fanYaw: 45 }, 0.051))
  } finally {
    dispose(state)
  }
})

test('sheet and wave grid index widths follow their last vertex across quality changes', () => {
  const state = setup({ rayFocus: 1, reflection: 100, flow: 10.5 })
  const { renderer, s, device, output, sim, rig } = state
  const formats = new Map()
  const bytes = new Map()
  const create = device.createBuffer
  device.createBuffer = (spec) => {
    const buffer = create(spec)
    if (spec.usage & GPUBufferUsage.INDEX) {
      const data = buffer.getMappedRange()
      bytes.set(buffer, data)
      buffer.getMappedRange = () => data
    }
    return buffer
  }
  const encoder = device.createCommandEncoder
  device.createCommandEncoder = () => {
    const cmd = encoder()
    const begin = cmd.beginRenderPass
    cmd.beginRenderPass = (spec) => {
      const pass = begin(spec)
      const set = pass.setIndexBuffer
      pass.setIndexBuffer = (buffer, format) => {
        if (formats.has(buffer)) assert.equal(formats.get(buffer), format)
        formats.set(buffer, format)
        set(buffer, format)
      }
      return pass
    }
    return cmd
  }
  try {
    for (const [quality, sheetTessellation] of [['Low', 1], ['High', 1], ['Ultra', 1], ['Ultra', 2]]) {
      renderer.render(output, rig, sim, { ...s, quality, sheetTessellation }, 0)
    }
    assert.equal(formats.get(renderer.field.meshes.indices), 'uint16')
    const grids = renderer.assets.grids
    for (const n of [128, 152, 256, 304, 512]) assert.ok(grids.has(n), String(n))
    for (const [n, grid] of grids) {
      const last = (n + 1) ** 2 - 1
      const narrow = last <= 65535
      assert.equal(formats.get(grid), narrow ? 'uint16' : 'uint32')
      const Index = narrow ? Uint16Array : Uint32Array
      const list = new Index(bytes.get(grid))
      assert.equal(list.length, 6 * n * n)
      assert.deepEqual([...list.slice(-3)], [last - n - 1, last, last - 1])
    }
  } finally {
    dispose(state)
  }
})

// Optional same-device equivalence check. Like reconstruction.test.mjs,
// this uses a locally provided Dawn binary and installs nothing.
if (process.env.CASCADE_DAWN)
  test('WebGPU bank depth, scan culling, fan selection and a reused sky match full shading', async () => {
    const { createRequire } = await import('node:module')
    const { resolve } = await import('node:path')
    const { create, globals } = createRequire(import.meta.url)(resolve(process.env.CASCADE_DAWN))
    const gpu = create(process.platform === 'linux' ? ['backend=vulkan'] : [])
    const adapter = await gpu.requestAdapter()
    const device = await adapter.requestDevice()
    // Retain the native instance and adapter through the final readback.
    const owners = [gpu, adapter]
    const saved = {}
    const errors = []
    device.addEventListener('uncapturederror', (event) => errors.push(event.error.message))
    for (const key of ['GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage', 'GPUMapMode']) {
      saved[key] = globalThis[key]
      globalThis[key] = globals[key]
    }
    const { GPUTextureUsage: T, GPUBufferUsage: B, GPUMapMode: MapMode } = globals
    const width = 448, height = 252
    let renderer, maps, output, buffer
    try {
      maps = device.createTexture({
        size: [64, 64, 24], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST,
      })
      // Opaque stone, cutout leaves and partially covered leaf edges.
      const pixels = new Uint8Array(64 * 64 * 24 * 4)
      for (let i = 0; i < pixels.length; i += 4) {
        const layer = Math.floor(i / (64 * 64 * 4))
        pixels[i] = 49 + (i % 137)
        pixels[i + 1] = 100 + layer * 6
        pixels[i + 2] = 180
        pixels[i + 3] = layer >= 7 && layer < 10 ? (i % 3) * 127 : 255
      }
      device.queue.writeTexture({ texture: maps }, pixels, { bytesPerRow: 256, rowsPerImage: 64 }, [64, 64, 24])
      output = device.createTexture({
        size: [width, height], format: 'rgba8unorm', usage: T.RENDER_ATTACHMENT | T.COPY_SRC,
      })
      buffer = device.createBuffer({ size: width * height * 4, usage: B.MAP_READ | B.COPY_DST })
      const camera = new m.CameraRig()
      renderer = new m.Renderer(device, output.format, maps, m.preset(0))
      for (const [name, hemp] of [
        ['Hidden Sanctuary', 13], ['One Step from the Edge', 55], ['Rain on the Desktop', 0],
        ['Reservoir of Air', 0],
      ]) {
        const s = { ...m.preset(m.sceneIndex(name)), ...panorama, backdrop: 'Alpine valley',
          hemp, foliage: true, shutter: 0, quality: 'High' }
        const sim = new m.Simulation()
        sim.time = 3.17
        camera.frame(s)
        camera.arrival = s.settle
        camera.update(width / height, s.fov, 0, s)
        renderer.clear()
        renderer.syncTerrain(s, sim)
        const capture = async () => {
          renderer.shadowKey = ''
          renderer.render(output, camera, sim, s, 0)
          const cmd = device.createCommandEncoder()
          cmd.copyTextureToBuffer({ texture: output }, { buffer, bytesPerRow: width * 4 }, [width, height])
          device.queue.submit([cmd.finish()])
          await buffer.mapAsync(MapMode.READ)
          const data = new Uint8Array(buffer.getMappedRange()).slice()
          buffer.unmap()
          return data
        }
        const fans = renderer.hemp
        const banks = renderer.drawBanks.bind(renderer)
        renderer.drawBanks = (pass, limit, density, depthOnly) => {
          if (!depthOnly) banks(pass, limit, density, false)
        }
        renderer.hemp = []
        renderer.field.project = () => undefined
        if (renderer.bindings) renderer.bindings.skyKey = ''
        const full = await capture()
        renderer.hemp = fans
        delete renderer.drawBanks
        delete renderer.field.project
        const filtered = await capture()
        assert.equal(filtered.findIndex((byte, i) => byte !== full[i]), -1, name)
      }
      await device.queue.onSubmittedWorkDone()
      assert.deepEqual(errors, [])
    } finally {
      renderer?.destroy()
      buffer?.destroy()
      output?.destroy()
      maps?.destroy()
      device.destroy()
      owners.length = 0
      Object.assign(globalThis, saved)
    }
  })
