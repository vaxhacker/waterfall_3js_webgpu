// Compare two trusted local source trees on the same WebGPU device. No
// browser, network, persistent readbacks or production telemetry required.
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { build } from 'esbuild'
import { frameStudy, medianTimes } from './render-pass-study.mjs'
import { nativeGpu } from './native-gpu.mjs'

const photo = process.env.PHOTO === '1'
const timed = process.env.TIMESTAMPS === '1'
const historical = process.env.HISTORY === '1'
const reportPixels = process.env.REPORT_PIXELS === '1'
const {
  CASCADE_DAWN, CASCADE_MAPS, WIDTH = 512, PATCH = '{}',
  FRAMES = photo ? 7 : 9, WARMUP = photo ? 0 : 2, STEP = photo ? 0 : 2,
} = process.env
const [base, ...scenes] = process.argv.slice(2)
if (!base || !CASCADE_DAWN) throw Error('Set CASCADE_DAWN and pass the baseline source directory, then optional scene numbers')
// An array repeats the same camera path for each patch on both builds.
// Keep pipelines and decoded materials warm across the effects sweep.
const overrides = JSON.parse(PATCH)
const variants = Array.isArray(overrides) ? overrides : [overrides]
assert.ok(variants.length && variants.every(s => s && typeof s === 'object' && !Array.isArray(s)))
if (reportPixels) assert.ok(!historical && !photo, 'REPORT_PIXELS needs two comparable live outputs')
if (photo) assert.ok(+STEP === 0 && +FRAMES + +WARMUP < 8, 'Photo takes eight frozen samples')
const width = Number(WIDTH), height = Math.round(width * 9 / 16)
const frames = Number(FRAMES), warmup = Number(WARMUP), steps = Number(STEP)
assert.ok(Number.isInteger(warmup) && warmup >= 0)
assert.ok(Number.isInteger(frames) && frames > 0 && Number.isInteger(steps) && steps >= 0 && steps <= 8)
if (!scenes.length) scenes.push('0', '390', '370')

// Even a self-comparison needs independent module caches.
async function source(directory, slot) {
  const { outputFiles } = await build({
    stdin: {
      contents: ['gpu/renderer', 'gpu/materials', 'sim/settings', 'sim/modulation', 'sim/camera',
        'sim/environment', 'sim/dynamics', 'sim/photo'].map((file) => `export * from "./src/${file}"`).join('\n'),
      resolveDir: resolve(directory),
    },
    bundle: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
    loader: { '.wgsl': 'text', '.bin': 'binary', '.webp': 'empty' },
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}#${slot}`)
}
const builds = [await source(base, 0), await source(process.env.CANDIDATE ?? '.', 1)]
const { gpu, globals } = nativeGpu(process.platform === 'linux' ? ['backend=vulkan'] : [])
Object.assign(globalThis, globals)
const adapter = await gpu.requestAdapter()
const device = await adapter.requestDevice({ requiredFeatures: timed ? ['timestamp-query'] : [] })
// Hold native binding owners through the last frame readback.
const owners = [gpu, adapter]
const errors = []
device.addEventListener('uncapturederror', (e) => errors.push(e.error.message))
console.log(adapter.info.description, { width, height, frames, warmup, steps, photo, timed, historical, overrides, fullAtlas: !!CASCADE_MAPS })
const T = GPUTextureUsage, B = GPUBufferUsage
// Add readback usage only on the test device. Compare the scene's own
// intermediate textures too, so the display curve cannot hide an error.
const allocate = device.createTexture.bind(device)
if (!historical) device.createTexture = (spec) => allocate({ ...spec, usage: spec.usage | T.COPY_SRC })

function materials(m) {
  if (!CASCADE_MAPS) {
    const maps = device.createTexture({ size: [64, 64, 24], format: 'rgba8unorm', usage: T.TEXTURE_BINDING | T.COPY_DST })
    const pixels = new Uint8Array(64 * 64 * 24 * 4)
    for (let i = 0; i < pixels.length; i += 4) {
      const layer = Math.floor(i / (64 * 64 * 4))
      pixels[i] = 49 + i % 137
      pixels[i + 1] = 100 + layer * 6
      pixels[i + 2] = 180
      pixels[i + 3] = layer >= 7 && layer < 10 ? (i % 3) * 127 : 255
    }
    device.queue.writeTexture({ texture: maps }, pixels, { bytesPerRow: 256, rowsPerImage: 64 }, [64, 64, 24])
    return maps
  }
  const maps = m.atlas(device)
  const layers = ['diff', 'nor_gl', 'arm', 'rock_face_02', 'rock_face_02-n', 'rock_moss_set_01',
    'rock_moss_set_01-n', 'fern_02', 'shrub_02', 'shrub_03', 'canopy-0', 'canopy-1', 'earth',
    'sky0', 'sky1', 'sky2', 'sky3', 'sky4', 'sky5', 'jovian-0', 'jovian-1', 'mars-map-0', 'mars-map-1', 'atmosphere']
  for (const [i, name] of layers.entries()) {
    const pixels = readFileSync(resolve(CASCADE_MAPS, `${name}.rgba`))
    device.queue.writeTexture({ texture: maps, origin: [0, 0, i] }, pixels, { bytesPerRow: 8192 }, [2048, 2048])
  }
  new m.MaterialStream(device, maps, () => {}).mipmaps(0, layers.length, 0)
  return maps
}

const maps = materials(builds[historical ? 1 : 0])
await device.queue.onSubmittedWorkDone()
const study = timed ? frameStudy(device) : undefined
const players = builds.map((m) => ({
  m, rig: new m.CameraRig(),
  output: device.createTexture({ size: [width, height], format: photo ? 'rgba16float' : 'rgba8unorm', usage: T.RENDER_ATTACHMENT }),
  renderer: new m.Renderer(device, 'rgba8unorm', maps, m.preset(+scenes[0])),
}))

function load({ m, renderer, rig, output }, index, patch) {
  const sim = new m.Simulation()
  sim.time = sim.signalTime = 3.17
  const native = m.liveSettings(m.preset(index), sim)
  // Newer releases can reframe a scene or change its spray count.
  // Compare shared controls in the new preset's framing for history.
  const standard = historical ? builds[1].liveSettings(builds[1].preset(index), sim) : native
  const common = Object.fromEntries(Object.entries(standard).filter(([key]) => key in native))
  const s = { ...native, ...common, quality: 'High', ...patch }
  const batch = Symbol()
  // Force a 2x2 interleaved grid within the small run size. This
  // exercises the exact Photo camera and shared reflection for eight rays.
  const plan = photo && m.photoPlan(width * 2, height * 2, { edge: 0, samples: 2, budget: 'Small' }, {
    maxTextureDimension2D: Math.max(width, height),
    maxStorageBufferBindingSize: width * height * 16, maxBufferSize: width * height * 16,
  })
  if (photo) {
    assert.equal(plan.stride, 2)
    s.aa = false
  }
  renderer.clear()
  renderer.syncTerrain(s, sim)
  rig.frame(s)
  rig.arrival = s.settle
  rig.update(width / height, s.fov, 0, s, sim.terrain, sim)
  sim.transit.advance(s, sim.time, m.riverFlow(s), m.fallTime(s))
  return async (frame) => {
    if (frame) {
      for (let j = 0; j < steps; j++) sim.tick(s)
      if (steps) rig.yaw += 0.025
      rig.update(width / height, s.fov, 0, s, sim.terrain, sim)
    }
    const camera = photo
      ? rig.exposure(plan, { ...m.photoSample(plan, Math.floor(frame / 2), frame % 2), batch })
      : rig
    study?.begin()
    const start = performance.now()
    renderer.render(output, camera, sim, s, frame ? steps : 0, undefined, 'rgba8unorm')
    await device.queue.onSubmittedWorkDone()
    return performance.now() - start
  }
}

let staging
async function read(texture, mipLevel) {
  const { format } = texture
  const width = Math.max(1, texture.width >> mipLevel)
  const height = Math.max(1, texture.height >> mipLevel)
  const bytes = format === 'rgba16float' ? 8 : format === 'r8unorm' ? 1 : 4
  const row = width * bytes, bytesPerRow = Math.ceil(row / 256) * 256
  const size = bytesPerRow * height
  if (!staging || staging.size < size) {
    staging?.destroy()
    staging = device.createBuffer({ size, usage: B.MAP_READ | B.COPY_DST })
  }
  const cmd = device.createCommandEncoder()
  cmd.copyTextureToBuffer({ texture, mipLevel }, { buffer: staging, bytesPerRow }, [width, height])
  device.queue.submit([cmd.finish()])
  await staging.mapAsync(GPUMapMode.READ, 0, size)
  const data = Buffer.from(staging.getMappedRange(0, size))
  const result = Buffer.alloc(row * height)
  for (let y = 0; y < height; y++) data.copy(result, y * row, y * bytesPerRow, y * bytesPerRow + row)
  staging.unmap()
  return result
}

// Report all changed RGBA pixels across a moving sequence before failing.
// This mode is useful when calibrating a reference against itself.
async function pixels(players) {
  const [before, after] = players.map(p => p.output)
  assert.equal(before.format, 'rgba8unorm')
  assert.equal(after.format, before.format)
  const a = await read(before, 0)
  const b = await read(after, 0)
  assert.equal(a.length, b.length)
  let changed = 0, max = 0
  for (let start = 0; start < a.length; start += 4) {
    let delta = 0
    for (let i = start; i < start + 4; i++) delta = Math.max(delta, Math.abs(a[i] - b[i]))
    if (delta) changed++
    max = Math.max(max, delta)
  }
  assert.deepEqual(errors, [])
  return { changed, max }
}

function images({ output, renderer }) {
  const { opaque, color, depth, radiance, mirror, glow } = renderer.images
  return {
    output, opaque, color, depth, radiance, mirror, glow, shadow: renderer.shadow,
    sun: renderer.sunMap, history: renderer.history,
    dry: renderer.masks?.dry, wet: renderer.masks?.wet, matte: renderer.masks?.matte,
    dye: renderer.dyeAtlas?.image, film: renderer.patterns?.textures[0], nextFilm: renderer.patterns?.textures[1],
  }
}
try {
  for (const id of scenes) for (const patch of variants) {
    const name = builds[0].presets[id].name
    assert.equal(builds[1].presets[id].name, name)
    const draw = players.map((player) => load(player, +id, patch))
    const ms = [[], []], startup = [[], []], timestamps = [[], []]
    const changes = []
    let readbacks = 0
    for (let frame = 0; frame <= frames + warmup; frame++) {
      for (const slot of frame % 2 ? [1, 0] : [0, 1]) {
        const elapsed = await draw[slot](frame)
        const samples = frame > warmup ? ms : startup
        samples[slot].push(+elapsed.toFixed(2))
        if (study && frame > warmup) timestamps[slot].push(await study.read())
      }
      assert.deepEqual(errors, [])
      assert.deepEqual(players[0].rig.vp.elements, players[1].rig.vp.elements, 'view projection changed')
      // Releases can have different assets and shaders. Never report
      // historical timing as a successful image equivalence check.
      if (historical) continue
      if (reportPixels) {
        changes.push(await pixels(players))
        await Promise.all(players.map(player => player.renderer.looks.pending))
        continue
      }
      const [a, b] = players.map(images)
      assert.deepEqual(Object.keys(a), Object.keys(b))
      for (const key of Object.keys(a)) {
        assert.equal(!!a[key], !!b[key], key)
        if (!a[key]) continue
        const disabled = key === 'mirror' && b[key].width === 1 && b[key].height === 1 && a[key].width > 1
        assert.equal(a[key].format, b[key].format, key)
        if (!disabled) {
          assert.equal(a[key].width, b[key].width, key)
          assert.equal(a[key].height, b[key].height, key)
        }
        assert.equal(a[key].mipLevelCount, b[key].mipLevelCount, key)
        for (let level = 0; level < a[key].mipLevelCount; level++) {
          const l = await read(a[key], level), r = await read(b[key], level)
          if (disabled) {
            // A disabled full-size target and the new single black texel.
            assert.ok(l.every((v) => !v) && r.every((v) => !v))
            readbacks++
            continue
          }
          assert.equal(l.length, r.length, key)
          if (!l.equals(r)) {
            const first = l.findIndex((v, i) => v !== r[i])
            assert.fail(`${name} frame ${frame} ${key} mip ${level} first byte ${first}: ${l[first]} vs ${r[first]}`)
          }
          readbacks++
        }
      }
      assert.deepEqual(errors, [])
    }
    if (reportPixels) {
      const changed = changes.map(delta => delta.changed)
      const total = changed.reduce((a, b) => a + b, 0)
      const max = Math.max(...changes.map(delta => delta.max))
      const samples = changes.length * width * height
      console.log(JSON.stringify({ name, patch, samples, changed, total, max }))
      if (total) process.exitCode = 1
      continue
    }
    const [before, after] = ms.map((row) => Math.round(row.reduce((total, x) => total + x, 0)))
    const gpuMedianMs = study ? timestamps.map(medianTimes) : undefined
    console.log(JSON.stringify({ name, ...(variants.length > 1 && { patch }), readbacks, before, after, ratio: +(after / before).toFixed(3), ms, startup, gpuMedianMs }))
  }
} finally {
  study?.destroy()
  staging?.destroy()
  for (const { renderer, output } of players) {
    renderer.destroy()
    output.destroy()
  }
  maps.destroy()
  device.destroy()
  owners.length = 0
}
