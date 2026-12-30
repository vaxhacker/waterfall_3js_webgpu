import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Matrix4 } from 'three'
import { deviceForAudit, globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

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

test('each depth fill keeps the solid ranges and pipelines, with one draw in previews and tiny Low targets', () => {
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
        const flag = renderer.assets.bank?.passes.indexOf(group) ?? -1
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
  const render = (target, quality, image = output) => {
    phases.length = 0
    target.render(image, rig, sim, { ...s, quality, foliage: false }, 0)
    return phases.map(({ flag }) => flag)
  }
  const preview = renderer.preview(output.format, s)
  const tiny = device.createTexture({ size: [128, 72], format: output.format })
  try {
    assert.equal(renderer.assets, preview.assets)
    assert.deepEqual(render(preview, 'High'), [0, 0])
    assert.deepEqual(render(renderer, 'Low', tiny), [0, 0])
    for (const quality of ['Low', 'High', 'Ultra']) {
      assert.deepEqual(render(renderer, quality), [1, 0, 1, 0])
      for (let i = phases.length - 2; i >= 0; i -= 2) {
        const depth = phases[i], shaded = phases[i + 1]
        assert.ok(depth.calls.some(([p]) => p.fragment.entryPoint === 'builtFS'))
        assert.deepEqual(depth.calls, shaded.calls)
        assert.ok(depth.calls.every(([p], j) =>
          p === shaded.calls[j][0] && p.depthStencil.depthCompare === 'less-equal'))
        assert.equal(depth.calls.reduce((n, [, size]) => n + size, 0), renderer.counts[0])
      }
    }
  } finally {
    tiny.destroy()
    preview.destroy()
    dispose(state)
  }
})

const panorama = {
  backdrop: 'Milky Way', skyDrift: 0, planet: 0, moon: 0, lunarRadius: 0, aerialHaze: 0,
  veilDensity: 0, sunBPower: 0, sunCPower: 0, lightning: 0, cityClouds: 0,
  cityTowers: 0, cityWorks: 0, citySigns: 0, look: 'Photorealistic',
}

test('static skies skip six passes without dropping direct atmosphere, mist time or frame timestamps', async () => {
  const state = setup(panorama)
  const { renderer, s, device, output, sim, rig } = state
  const timestamps = []
  device.features.add('timestamp-query')
  renderer.gpuSample = () => {}
  renderer.timer = {
    begin() {},
    pass(name, start) { return start ? this.start() : {} },
    start: () => ({ timestampWrites: { beginningOfPassWriteIndex: 0 } }),
    end: () => ({ timestampWrites: { endOfPassWriteIndex: 1 } }),
    encode() {}, measure() {}, dispose() {},
  }
  const encoder = device.createCommandEncoder
  device.createCommandEncoder = () => {
    const cmd = encoder()
    for (const name of ['beginRenderPass', 'beginComputePass']) {
      const pass = cmd[name]
      cmd[name] = (descriptor) => {
        const t = descriptor?.timestampWrites
        if (t) timestamps.push([t.beginningOfPassWriteIndex ?? t.endOfPassWriteIndex, descriptor.label])
        return pass(descriptor)
      }
    }
    return cmd
  }
  const draw = (changes = {}) => {
    device.log.draws.length = timestamps.length = 0
    sim.time += 1 / 60
    renderer.render(output, rig, sim, { ...s, ...changes }, 0)
    const calls = device.log.draws.map(([, fs]) => fs)
    assert.deepEqual(timestamps.map(([index]) => index), [0, 1])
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
    const mist = { realPlume: 1, realVeil: 1 }
    draw(mist)
    await renderer.looks.pending
    for (const reflection of [100, 0]) {
      const change = { ...mist, reflection }
      draw(change)
      assert.equal(draw(change), 0)
      assert.equal(timestamps[0][1], 'Mist')
      assert.equal(draw({ ...change, skyDrift: 1 }), 6)
      assert.equal(timestamps[0][1], 'Capture sky')
    }
  } finally {
    dispose(state)
  }
})

test('disabled shadows retain a one-texel binding and re-enabling rebuilds the depth map', () => {
  const state = setup({ shadows: false })
  const { renderer, s, output, rig, sim, device } = state
  const draw = (shadows, quality = 'High') => {
    device.log.draws.length = 0
    const previous = renderer.shadow
    renderer.render(output, rig, sim, { ...s, shadows, quality }, 0)
    assert.equal(renderer.shadow.width, !shadows ? 1 : quality === 'Low' ? 1024 : 3072)
    assert.equal(previous.disposed, previous !== renderer.shadow)
    return Number(device.log.draws.some(([vs]) => vs === 'shadowVS'))
  }
  try {
    assert.equal(renderer.shadow.width, 1)
    assert.equal(draw(false), 0)
    assert.equal(draw(true), 1)
    assert.equal(draw(true), 0)
    assert.equal(draw(true, 'Low'), 1)
    assert.equal(draw(true, 'Low'), 0)
    assert.equal(draw(true, 'Ultra'), 1)
    assert.equal(draw(true, 'High'), 0)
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

test('a paused skiff updates its shadow on a waterline edit and keeps the playback shadow rate', () => {
  const state = setup({
    ...m.defaults, quality: 'High', shadows: true, skiff: 1, foliage: false,
    floodEnabled: true, floodPulse: 0, floodBase: 0, whirlSpeed: 0, ripple: 0,
  })
  const { renderer, s, output, rig, sim, device } = state
  const draw = (patch, time = 0) => {
    sim.time = time
    device.log.draws.length = 0
    renderer.render(output, rig, sim, { ...s, ...patch }, 0)
    return device.log.draws.some(([vs]) => vs === 'shadowVS')
  }
  try {
    sim.paused = true
    assert.ok(draw({}))
    assert.ok(!draw({}))
    assert.ok(draw({ floodBase: 0.68 }))
    assert.ok(!draw({ floodBase: 0.68, floodStain: 0 }))
    assert.ok(draw({ floodBase: 0.68, whirlSpeed: 3 }))
    assert.ok(draw({ floodBase: 0.68, whirlSpeed: 3, ripple: 50 }))
    sim.paused = false
    const moving = { floodPulse: 50 }
    assert.ok(draw(moving))
    assert.ok(!draw(moving, 0.01))
    assert.ok(draw(moving, 0.051))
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

test('A water-led morph reuses coverage, only between endpoints, with no extra scene draws', () => {
  const state = setup()
  const { s, renderer, device, output, rig, sim } = state
  const image = device.createTexture({ size: [output.width, output.height], format: 'rgba16float' })
  function draw(progress, waterReveal = 0, edgeLight = 0, settings = s) {
    const { log } = device
    log.draws.length = log.uniforms.length = 0
    renderer.render(output, rig, sim, settings, 0, {
      image,
      progress,
      shape: { ...m.transitionDefaults, waterReveal, edgeLight },
    })
    const block = log.uniforms.find((u) => u.length === globalsLength)
    assert.equal(readGlobal(block, 'passage')[3], Math.fround(waterReveal / 100))
    assert.equal(readGlobal(block, 'transition')[3], Math.fround(edgeLight / 100))
    return structuredClone(log.draws)
  }
  try {
    draw(0)
    const regular = draw(0.36)
    const before = device.log.live
    assert.equal(renderer.masks, undefined)
    assert.deepEqual(draw(0.36, 0, 70), regular)
    assert.equal(device.log.live, before)
    assert.deepEqual(draw(-0.36, 61, 91), regular)
    assert.equal(device.log.live, before + 2)
    const wet = renderer.masks.wet
    draw(-0.68, 100)
    assert.equal(wet, renderer.masks.wet)
    draw(-1, 100)
    assert.equal(renderer.masks, undefined)
    assert.equal(device.log.live, before)
    draw(0, 100)
    assert.equal(renderer.masks, undefined)
    const routed = { ...s, sendBloomSky: 0, gradeSlow: 5 }
    draw(0, 0, 0, routed)
    const zones = renderer.masks
    assert.ok(zones)
    draw(0.43, 100, 90, routed)
    assert.equal(renderer.masks, zones)
    draw(1, 100, 90, routed)
    assert.equal(renderer.masks, zones)
  } finally {
    image.destroy()
    dispose(state)
  }
})

// With a black destination and no warp, out² = source² × (1 − weight).
// Recover the blend per pixel and compare it with the actual wet coverage.
async function checkWaterReveal(t, device, width, height, renderer, capture, read, settings) {
  const image = device.createTexture({
    size: [width, height], format: 'rgba8unorm',
    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  })
  const shape = { ...m.transitionDefaults, warp: 0, swirl: 0, feather: 100 }
  const shot = (progress, waterReveal, edgeLight) =>
    capture({ image, progress, shape: { ...shape, waterReveal, edgeLight } })
  try {
    const start = await capture()
    assert.ok(Buffer.from(start).equals(await shot(0, 100, 100)), 'The first frame must be unchanged')
    const keyed = await shot(0.38, 100, 0)
    const wet = await read(renderer.masks.wet)
    const lit = await shot(0.38, 100, 100)
    let falling = 0, dry = 0, sheet = 0, bank = 0, bright = 0, clips = 0
    for (let i = 0; i < wet.length; i += 4) {
      const clear = wet[i] + wet[i + 1] + wet[i + 2] === 0
      // Choosing the strongest component also works under a strong tint.
      const channel = i + (start[i] >= start[i+1] && start[i] >= start[i+2] ? 0 : start[i+1] >= start[i+2] ? 1 : 2)
      if (start[channel] >= 64) {
        const weight = 1 - (keyed[channel] / start[channel]) ** 2
        if (wet[i+1] > 128) {
          sheet += weight
          falling++
        } else if (clear) {
          bank += weight
          dry++
        }
      }
      for (let c = i; c < i+3; c++) {
        bright += Number(lit[c] > keyed[c] + 3)
        clips += Number(lit[c] === 255 && keyed[c] < 254)
      }
    }
    t.diagnostic(`Water reveal · ${falling} falling pixels at ${(sheet/falling).toFixed(3)} · ${dry} dry at ${(bank/dry).toFixed(3)} · ${bright} brighter channels · ${clips} new clips`)
    assert.ok(falling > 200 && dry > 200)
    assert.ok(sheet / falling - bank / dry > 0.22, 'Falling water should reveal the new scene first')
    assert.ok(bright > width * height / 20, 'Edge lighting should be visible')
    assert.equal(clips, 0, 'Retain highlight detail')
    const end = await shot(1, 100, 100)
    assert.equal(end.some((x, i) => i % 4 !== 3 && x !== 0), false, 'The destination is clean')
    assert.ok(Buffer.from(start).equals(await capture()), 'The old image must return exactly')
    // Coloured detail is necessary to measure the optional prism. A solid
    // destination cannot distinguish a displaced channel from the original.
    const stripes = new Uint8Array(width * height * 4)
    for (let i = 0; i < stripes.length; i += 4) {
      const value = (i / 32) & 1 ? 225 : 19
      stripes.set([value, 84, 255 - value, 255], i)
    }
    device.queue.writeTexture({ texture: image }, stripes, { bytesPerRow: width * 4 }, [width, height])
    const { filter, filterMix } = settings
    try {
      for (const mode of ['None', 'JPEG']) {
        Object.assign(settings, { filter: mode, filterMix: 0.82 })
        const prism = (amount, progress = -0.51) =>
          capture({ image, progress, shape: { ...shape, ...m.morphRecipes['Prism rush'], edgeLight: 0, prism: amount } })
        const plain = await prism(0)
        const split = await prism(100)
        const changed = split.reduce((n, x, i) => n + Number(Math.abs(plain[i]-x) > 2), 0)
        t.diagnostic(mode + ' · prism changed ' + changed + ' channel samples')
        assert.ok(changed > width * height / 20)
        assert.equal(split.some((x, i) => i % 4 === 1 && x !== plain[i]), false, 'Green stays at the centre')
        assert.ok(Buffer.from(stripes).equals(await prism(100, -1)), 'The final image is untouched')
      }
    } finally {
      Object.assign(settings, { filter, filterMix })
    }
  } finally {
    image.destroy()
  }
}

// Optional same-device equivalence check. Like reconstruction.test.mjs,
// this uses a locally provided Dawn binary and installs nothing.
if (process.env.CASCADE_DAWN)
  test('WebGPU bank depth, scan culling, fan selection and a reused sky match full shading', async (t) => {
    const { gpu, globals } = nativeGpu(process.platform === 'linux' ? ['backend=vulkan'] : [])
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
        ['Northern Lights in Bloom', 41],
        ['Reservoir of Air', 0], ['The Two Operators', 0], ['Coast Road FM', 0], ['Lunar Falls', 0],
      ]) {
        const s = { ...m.preset(m.sceneIndex(name)), shutter: 0, quality: 'High' }
        if (name !== 'Lunar Falls')
          Object.assign(s, panorama, { backdrop: 'Alpine valley', hemp, foliage: true })
        const sim = new m.Simulation()
        sim.time = 3.17
        camera.frame(s)
        camera.arrival = s.settle
        camera.update(width / height, s.fov, 0, s)
        renderer.clear()
        renderer.syncTerrain(s, sim)
        const read = async (texture) => {
          const cmd = device.createCommandEncoder()
          cmd.copyTextureToBuffer({ texture }, { buffer, bytesPerRow: width * 4 }, [width, height])
          device.queue.submit([cmd.finish()])
          await buffer.mapAsync(MapMode.READ)
          const data = new Uint8Array(buffer.getMappedRange()).slice()
          buffer.unmap()
          return data
        }
        const capture = async (mix) => {
          renderer.shadows.invalidate()
          renderer.render(output, camera, sim, s, 0, mix)
          return read(output)
        }
        if (name === 'Hidden Sanctuary') {
          await checkWaterReveal(t, device, width, height, renderer, capture, read, s)
          // Exercise the actual cube, its distance mipmaps and per-liquid
          // sampling. A uniform write alone is not evidence of a visible reflection.
          const original={...s}
          const difference=(a,b)=>a.reduce((total,v,i)=>total+Number(i%4!==3 && Math.abs(v-b[i])>1),0)
          for(const liquid of ['Water','Liquid metal']){
            Object.assign(s,m.withLiquid(liquid),{sheetLocal:0,sheetBlur:.08,sheetLuster:1.65,
              sheetRipple:.5,orbCount:0,crestGlint:1.58,crestClarity:.89})
            const sky=await capture()
            s.sheetLocal=1
            const local=await capture()
            const reflected=difference(sky,local)
            t.diagnostic(liquid+' · '+reflected+' changed RGB samples on the falling liquid')
            assert.ok(reflected>100,'Local reflection must be visible on '+liquid)
            s.sheetBlur=1
            const diffuse=await capture()
            assert.ok(difference(local,diffuse)>25,'Softness had no effect on '+liquid)
            s.sheetLocal=0
            const reset=await capture()
            assert.equal(difference(sky,reset),0,'Turning off the effect must restore the previous view')
          }
          Object.assign(s,original)
        }
        // Hold the camera and simulation fixed, compare actual SDR pixels
        // and make sure a bypass restores the original frame.
        if (name === 'Coast Road FM' || name === 'The Two Operators' || name === 'Lunar Falls') {
          const difference = (a, b) => a.reduce((n, v, i) => n + Number(i % 4 !== 3 && Math.abs(v - b[i]) > 2), 0)
          const check = async (key, threshold, alternate = 0) => {
            const on = s[key]
            assert.notEqual(on, alternate, name + ' needs ' + key)
            const original = await capture()
            s[key] = alternate
            const off = await capture()
            const delta = difference(original, off)
            t.diagnostic(name + ' · ' + key + ' changed ' + delta + ' RGB samples')
            assert.ok(delta > threshold, key + ' has too little visible effect')
            s[key] = on
            assert.equal(difference(original, await capture()), 0, key + ' did not restore the frame')
          }
          if (name === 'Lunar Falls') {
            // Isolate the exposed water layer from wind, terrain and camera motion.
            // Repeat each measurement with the original value to catch stale caches.
            assert.equal(s.wind, 0)
            await check('escapeRate', 100)
            await check('gasPressure', 100, m.seaPressure)
            await check('skinDepth', 100, 0.2)
            await check('jetTemp', 30, 49)
            await check('sunHalo', 25, 1)
          } else if (name === 'Coast Road FM') {
            for (const key of ['neonRidge','neonStone','neonSun','neonPool','neonFall','neonPalm'])
              await check(key, 100)
            s.shimmerAir = 5
            await check('shimmerAir', 100)
            s.shimmerAir = 0
          } else {
            // Do not let a rolling local reflection pass mask a missing beam.
            s.sheetLocal = 0
            await check('sheetBeam', 150)
            await check('keyPower', 120)
            await check('rimPower', 120)
          }
        }
        const fans = renderer.hemp
        const banks = renderer.drawBanks.bind(renderer)
        renderer.drawBanks = (pass, limit, density, depthOnly) => {
          if (!depthOnly) banks(pass, limit, density, false)
        }
        renderer.hemp = []
        renderer.field.project = () => undefined
        if (renderer.bindings) renderer.bindings.sky.key = ''
        const full = await capture()
        renderer.hemp = fans
        delete renderer.drawBanks
        delete renderer.field.project
        const filtered = await capture()
        assert.equal(filtered.findIndex((byte, i) => byte !== full[i]), -1, name)
        // A blank texture, a stale readback or two suppressed render passes
        // would also match byte for byte. Move the camera at the same time.
        camera.rotate(24, 0)
        camera.update(width / height, s.fov, 0, s)
        const moved = await capture()
        let changed = 0
        for (let i = 0; i < moved.length; i += 4) {
          if (Math.abs(moved[i] - full[i]) + Math.abs(moved[i + 1] - full[i + 1]) +
              Math.abs(moved[i + 2] - full[i + 2]) > 6) changed++
        }
        t.diagnostic(`${name} · ${changed}/${width * height} RGB pixels changed after orbit`)
        assert.ok(changed > width * height * 0.01, `${name} did not respond to orbit`)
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

test('lighting timestamps reuse the first mirror timestamp and omit inactive passes', async () => {
  const { RenderTimer } = m
  const values = new BigUint64Array(12)
  const device = {
    createQuerySet: () => ({ destroy() {} }),
    createBuffer: () => ({ async mapAsync() {}, getMappedRange: () => values.buffer, destroy() {} }),
  }
  const timer = new RenderTimer(device)
  timer.begin()
  const mirror = timer.pass('Reflection', true).timestampWrites
  assert.equal(mirror.beginningOfPassWriteIndex, 0)
  values[mirror.endOfPassWriteIndex] = 2_000_000n
  values[1] = 9_000_000n
  const pool = timer.pass('Pool').timestampWrites
  values[pool.beginningOfPassWriteIndex] = 3_000_000n
  values[pool.endOfPassWriteIndex] = 7_000_000n
  let total
  await timer.measure(ms => { total = ms })
  assert.equal(total, 9)
  assert.deepEqual(timer.passes, { Reflection: 2, Pool: 4 })
  timer.begin()
  await timer.measure(() => {})
  assert.deepEqual(timer.passes, {})
  timer.dispose()
})

test('Auto resizes the mirror pair together and preserves the camera and main output', () => {
  const state = setup({ trace: true, quality: 'High', reflection: 100 })
  const { output, sim, s, renderer, rig, device } = state
  const stage = new m.Stage()
  stage.camera = rig
  stage.sim = sim
  stage.attach(renderer)
  const matrix = rig.vp.toArray()
  const check = (scale, focus) => {
    device.log.uniforms.length = 0
    stage.draw(output, s, 0, 0, 0)
    for (const target of [renderer.images.mirror, renderer.images.mirrorZ]) {
      assert.equal(target.width, Math.ceil(output.width * scale / 2))
      assert.equal(target.height, Math.ceil(output.height * scale / 2))
    }
    const main = device.log.uniforms.find(u => u.length === globalsLength && !readGlobal(u, 'detail')[2])
    assert.deepEqual(readGlobal(main, 'transport').slice(2), [Number(focus), Math.fround(scale)])
    assert.equal(renderer.images.opaque.width, output.width)
    assert.deepEqual(rig.vp.toArray(), matrix)
  }
  try {
    check(1, true)
    const { rays } = stage.budget
    for (let i = 0; i < 2; i++) rays.sample(53, 18, 60, true)
    check(.75, true)
    for (let i = 0; i < 2; i++) rays.sample(35, 25, 60, true)
    check(.6, true)
    for (let i = 0; i < 2; i++) rays.sample(35, 25, 60, true)
    check(.6, false)
    stage.fixedRays = true
    check(1, false)
  } finally {
    stage.destroy()
    output.destroy()
    state.maps.destroy()
    assert.equal(device.log.live, 0)
  }
})
