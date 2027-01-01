// Optional offscreen review with the shipped render code and all materials.
// See docs/GALLERY-REVIEW.md. A fresh local binding must be selected explicitly.
import assert from 'node:assert/strict'
import { nativeGpu } from './native-gpu.mjs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile, readFile, unlink } from 'node:fs/promises'
import { deflateSync } from 'node:zlib'
import { build } from 'esbuild'
import { crestIndices, crestStudy, crestView } from './crest-motion.mjs'
import { fallBox, fallProfile, fallScene } from './fall-profile.mjs'

const opt = (key, fallback) =>
  process.argv.find((x) => x.startsWith('--' + key + '='))?.slice(key.length + 3) ?? fallback
const checkCrest = process.argv.includes('--check-crest')
const scanCurtains = process.argv.includes('--scan-curtains')
const width = Number(opt('width', checkCrest ? '960' : scanCurtains ? '512' : '640'))
assert.ok(width % 64 === 0 && width >= 128 && width <= 4096, 'Use a width divisible by 64 in [128,4096]')
const watchFall = checkCrest || scanCurtains || process.argv.includes('--fall-motion')
const sceneName = opt('scene')
if (sceneName !== undefined) {
  assert.ok(watchFall && !process.argv.includes('--showcase') && opt('indices') === undefined,
    'Use --scene=Title with --fall-motion instead of --indices')
}
const landscape = (width * 9) / 16
const height = watchFall ? Number(opt('height', landscape)) : landscape
assert.ok(Number.isInteger(height) && height >= 72 && height <= 4096, 'Use a height in [72,4096]')
const lean = Number(opt('lean', '0').trim() || NaN)
const tilt = Number(opt('tilt', '0').trim() || NaN)
const box = opt('box', '.38,.32,.59,.63').split(',').map((v) => v.trim() ? Number(v) : NaN)
const showcase = process.argv.includes('--showcase')
const cinematic = showcase || process.argv.includes('--cinematic')
const light = Number(opt('light', '100'))
assert.ok(!cinematic || (Number.isFinite(light) && light >= 0 && light <= 100))
const quality = opt('quality', showcase ? 'Ultra' : 'High')
const tag = opt('tag', scanCurtains ? 'curtains-' + width + 'x' + height : checkCrest ? 'crest-' + crestView(width, height) : showcase ? 'showcase' : 'opening')
const cameraMargin = Number(opt('panel', '0'))
const lowStudy = process.argv.includes('--low-study')
const frames = Number(opt('frames', watchFall ? '36' : lowStudy ? '15' : '1'))
assert.ok(Number.isSafeInteger(frames) && frames > 0 && frames <= 1800)
if (scanCurtains) {
  const flags = new Set()
  for (const arg of process.argv.slice(2)) {
    const [flag] = arg.split('=')
    assert.ok(!flags.has(flag), 'Duplicate curtain scan option ' + flag)
    flags.add(flag)
    assert.ok(arg === '--scan-curtains' || arg === '--list' || /^--(width|height|tag|indices|scene|frames|quality)=/.test(arg),
      'Use --scan-curtains on its own. Unexpected ' + arg)
  }
  assert.ok(frames >= 9, 'Curtain detection needs three time windows of at least three frames')
}
if (checkCrest) {
  for (const arg of process.argv.slice(2)) {
    assert.ok(arg === '--check-crest' || arg === '--list' || /^--(width|height|tag)=/.test(arg),
      'Use --check-crest with only --width, --height, --tag or --list. Unexpected ' + arg)
  }
}
if (watchFall) {
  assert.ok(frames >= 3, 'Use at least three frames for a motion study')
  assert.ok(!process.argv.some((v) => v === '--low-study' || v.startsWith('--compare-') || /^--[a-z]+-samples$/.test(v)),
    'Run --fall-motion on its own with --indices and --variations')
  fallBox(width, height, box, lean, tilt) // Reject a bad crop before starting the GPU.
}
assert.ok(['Low', 'High', 'Ultra'].includes(quality))
assert.ok(cameraMargin >= 0 && cameraMargin <= 0.24)
assert.match(tag, /^[a-z0-9_-]+$/i)
const listOnly = process.argv.includes('--list')
const dir = join('.cache', 'review-' + tag)
await mkdir(dir, { recursive: true })
const survey = scanCurtains && !listOnly ? await import('./curtain-survey.mjs') : undefined

// Expose the atlas order to the test so material additions stay in sync.
// The Node process only supplies decoded pixels. Mipmaps, meshes, the
// simulation, material selection, drawing and effects use the app modules.
async function bundle() {
  const file = resolve(dir, 'scene-' + process.pid + '.mjs')
  await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      export { atlas, layers, streams, galaxy, MaterialStream, reliefFiles, hempMap, gorgeMap, cliffMap, mineralIndex, mineralFiles } from './packages/waterfall-core/src/gpu/materials'
      export { beds } from './packages/waterfall-core/src/sim/setting-options'
      export { texturePrograms } from './packages/waterfall-core/src/sim/texture-programs'
      export { reliefZoom } from './packages/waterfall-core/src/sim/reliefs'
      export { presetIndex, formerScene, restorePatch } from './packages/waterfall-core/src/sim/config'
      export { cinematicShots } from './packages/waterfall-core/src/sim/cinematic-shots'
      export { GeometryBudget, standardGeometry, cinematicDefaults } from './packages/waterfall-core/src/sim/geometry-detail'
      export { stocks, demos } from './packages/waterfall-core/src/sim/settings'
      export { rackProgram } from './packages/waterfall-core/src/sim/video-rack'
      export { bashPrograms } from './packages/waterfall-core/src/sim/bash-programs'
      export { demoPrograms, juliaPrograms } from './packages/waterfall-core/src/sim/post-programs'
      export { blends, syrups } from './packages/waterfall-core/src/ui/liquid-programs'
      export { darkroomPrograms } from './packages/waterfall-core/src/sim/darkroom-programs'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { landscapes } from './packages/waterfall-core/src/gpu/cache'
      export { Renderer } from './packages/waterfall-core/src/gpu/renderer'
      export { Stage } from './packages/waterfall-core/src/gpu/stage'
      export { SpatialDisplay } from './packages/waterfall-core/src/gpu/reconstruction'
      export { DeviceBudget, deviceProfiles, frameSize } from './packages/waterfall-core/src/sim/device-budget'
      export { materialSide } from './packages/waterfall-core/src/sim/texture-budget'
      export { compactLayers, compactGalaxy } from './packages/waterfall-core/src/gpu/material-files'
      export { preset, presets, controls, filters, looks } from './packages/waterfall-core/src/sim/settings'
      export { pngChunk, pngSignature } from './packages/waterfall-core/src/sim/png'
      export { liveSettings, advanceLive } from './packages/waterfall-core/src/sim/modulation'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { macroKeys } from './packages/waterfall-core/src/sim/macro-dials'
      export { macroPresets } from './packages/waterfall-core/src/sim/macro-presets'
      export { Sidechain } from './packages/waterfall-core/src/sim/sidechain'
      export { surgeKinds } from './packages/waterfall-core/src/sim/surge-kinds'
      export { realFallsBank, tallAndHeavy } from './packages/waterfall-core/src/ui/real-falls'
    `,
    },
    bundle: true,
    target: 'es2022',
    platform: 'node',
    format: 'esm',
    outfile: file,
    loader: { '.wgsl': 'text', '.bin': 'binary' },
    plugins: [
      {
        name: 'review-materials',
        setup(b) {
          b.onLoad({ filter: /[.]webp$/ }, ({ path }) => ({ contents: path, loader: 'text' }))
          b.onLoad({ filter: /[/]gpu[/]materials[.]ts$/ }, async ({ path }) => ({
            contents: (await readFile(path, 'utf8')) + '\nexport {layers,streams,galaxy}',
            loader: 'ts',
          }))
        },
      },
    ],
  })
  try {
    return await import(pathToFileURL(file).href)
  } finally {
    await unlink(file)
  }
}

async function pixels(path, w, h, patch) {
  const file = join(dir, 'surface-' + process.pid + '.rgba')
  try {
    const crop = patch ? ['-crop', `${patch.side}x${patch.side}+${patch.x}+${patch.y}`, '+repage'] : []
    execFileSync('convert', [path, ...crop, '-resize', w + 'x' + h + '!', '-depth', '8', 'rgba:' + file], {
      stdio: 'inherit',
    })
    const raw = await readFile(file)
    assert.equal(raw.length, w * h * 4, path)
    return raw
  } finally {
    await unlink(file).catch(() => {})
  }
}

async function materials(m, device, side = 2048) {
  const atlas = m.atlas(device, side)
  const layers = side === 2048 ? m.layers : m.compactLayers
  const panorama = side === 2048 ? 8192 : 2048
  const source = new m.MaterialStream(device, atlas, () => {})
  for (const [i, path] of layers.entries()) {
    device.queue.writeTexture(
      { texture: atlas, origin: [0, 0, i] },
      await pixels(path, side, side),
      { bytesPerRow: side * 4 },
      [side, side],
    )
  }
  source.mipmaps(0, layers.length, 0)
  for (const shore of ['gorge', 'cliff']) {
    const texture = source.shoreTarget(shore)
    const { width, height } = texture
    device.queue.writeTexture(
      { texture }, await pixels(m[shore + 'Map'], width, height), { bytesPerRow: width * 4 }, [width, height],
    )
    source.mipmaps(0, 1, 0, texture)
    source[shore + 'View'] = texture.createView()
  }
  const fan = source.hempTarget()
  device.queue.writeTexture(
    { texture: fan },
    await pixels(m.hempMap, fan.width, fan.height * 2),
    { bytesPerRow: fan.width * 4, rowsPerImage: fan.height },
    [fan.width, fan.height, 2],
  )
  source.mipmaps(0, 2, 0, fan)
  source.hempView = fan.createView()
  const reliefs = source.reliefTarget()
  const tile = source.reliefSide
  for (const [i, path] of m.reliefFiles.entries()) {
    const extent = tile * m.reliefZoom(i)
    const offset = (extent - tile) / 2
    device.queue.writeTexture(
      { texture: reliefs, origin: [0, 0, i] },
      await pixels(join('packages/waterfall-core/public', path), extent, extent),
      { bytesPerRow: extent * 4, offset: 4 * offset * (extent + 1) },
      [tile, tile],
    )
  }
  source.mipmaps(0, m.reliefFiles.length, 0, reliefs)
  source.reliefReady = 2 ** m.reliefFiles.length - 1
  // The browser updates this bitset when each full layer finishes. This
  // fixture uploads all layers directly and bypasses the network callbacks.
  source.mask = 2 ** layers.length - 1
  source.view = atlas.createView()
  source.request = () => {}
  // Native captures decode on demand too, before the first draw of this bed.
  source.prepareBed = async bed => {
    const index = m.mineralIndex(bed)
    if (index < 0 || source.mineralView(bed)) return
    await source.installMineral(index, async texture => {
      const n = texture.width
      for (const [z, { file, patch }] of m.mineralFiles[index].entries()) {
        const data = await pixels(join('packages/waterfall-core/public', file), n, n, patch)
        device.queue.writeTexture({ texture, origin: [0, 0, z] }, data, { bytesPerRow: n * 4 }, [n, n])
      }
    })
  }
  const sky = device.createTexture({
    size: [panorama, panorama / 2],
    format: 'rgba8unorm',
    mipLevelCount: side === 2048 ? 13 : Math.log2(panorama) + 1,
    usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING,
  })
  device.queue.writeTexture(
    { texture: sky },
    await pixels(side === 2048 ? m.galaxy : m.compactGalaxy, panorama, panorama / 2),
    { bytesPerRow: panorama * 4 },
    [panorama, panorama / 2],
  )
  source.mipmaps(0, 1, 0, sky)
  source.galaxyView = sky.createView()
  m.streams.set(atlas, source)
  await device.queue.onSubmittedWorkDone()
  return { atlas, sky }
}

function range(value, count) {
  if (value === 'all') return Array.from({ length: count }, (_, i) => i)
  return value.split(',').flatMap((part) => {
    assert.match(part, /^\d+(-\d+)?$/)
    const [lo, hi = lo] = part.split('-').map(Number)
    assert.ok(hi >= lo && hi < count, part)
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i)
  })
}

function png(m, rgba, w = width, h = height) {
  const stride = 4 * w
  const bytes = Buffer.alloc((1 + stride) * h)
  for (let y = 0; y < h; y++) {
    const at = y * stride
    bytes.set(rgba.subarray(at, at + stride), at + y + 1)
    // Save the RGB image as displayed on an opaque surface.
    for (let i = at + y + 4; i < at + y + stride + 1; i += 4) bytes[i] = 255
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(w, 0)
  head.writeUInt32BE(h, 4)
  head.set([8, 6], 8)
  return Buffer.concat([
    m.pngSignature,
    m.pngChunk('IHDR', head),
    m.pngChunk('IDAT', deflateSync(bytes, { level: 2 })),
    m.pngChunk('IEND', new Uint8Array()),
  ])
}

function bank(m, base, variation) {
  if (variation === 'base') return base
  if (variation.startsWith('rack:')) return { ...base, ...m.rackProgram(Number(variation.slice(5))) }
  if (variation.startsWith('bash:')) {
    const program = m.bashPrograms[variation.slice(5).replaceAll('-', ' ')]
    assert.ok(program, 'Unknown Glitch & Bash program')
    return { ...base, ...program, bashBypass: false }
  }
  if (variation.startsWith('bed:')) {
    const bed = m.beds.find(name => name.replaceAll(' ', '-') === variation.slice(4))
    assert.ok(bed, 'Unknown surface ' + variation)
    return { ...base, bed }
  }
  if (variation.startsWith('texture:')) {
    const program = m.texturePrograms.find(item => item.name.replaceAll(' ', '-') === variation.slice(8))
    assert.ok(program, 'Unknown texture preset ' + variation)
    return m.applyPatch(base, program.patch)
  }
  if (variation.startsWith('filter:')) {
    const name = variation.slice('filter:'.length)
    const filter = m.filters.find(format => format.replaceAll(' ', '-') === name)
    assert.ok(filter, 'Unknown filter ' + name)
    return { ...base, filter, filterMix: 1 }
  }
  const edit = /^([a-zA-Z][a-zA-Z0-9]*):(-?\d+(?:\.\d+)?)$/.exec(variation)
  if (edit) {
    const [, key, n] = edit
    const value = Number(n)
    assert.ok(Object.hasOwn(m.controls, key), key)
    const [, min, max] = m.controls[key]
    assert.ok(value >= min && value <= max, variation)
    return m.applyPatch(base, { [key]: value })
  }
  const pads = m.macroPresets(base)
  assert.match(variation, /^(v[0-7]|0|50|100)$/)
  const positions = variation.startsWith('v')
    ? pads[Number(variation.slice(1))]?.positions
    : m.macroKeys.map(() => Number(variation))
  assert.ok(positions, variation + ' unavailable')
  return m.applyPatch(base, Object.fromEntries(positions.map((value, i) => [m.macroKeys[i], value])))
}

// Small image statistics flag dark, washed out or unresponsive variants
// for visual inspection. These measurements are never aesthetic scores.
function measure(pixels, reference) {
  let black = 0,
    white = 0,
    mean = 0,
    changed = 0,
    error = 0
  const count = pixels.length / 4
  for (let p = 0; p < pixels.length; p += 4) {
    const y = 0.2126 * pixels[p] + 0.7152 * pixels[p + 1] + 0.0722 * pixels[p + 2]
    mean += y
    if (y < 8) black++
    if (y > 247) white++
    if (reference) {
      const distance =
        Math.abs(pixels[p] - reference[p]) +
        Math.abs(pixels[p + 1] - reference[p + 1]) +
        Math.abs(pixels[p + 2] - reference[p + 2])
      error += distance
      if (distance > 3) changed++
    }
  }
  const delta = reference
    ? { meanAbsoluteDifference: error / (3 * count), pixelsAboveOne: changed }
    : undefined
  return { black: black / count, white: white / count, mean: mean / count, delta }
}

async function readFrame(device, output, readback, visit) {
  const cmd = device.createCommandEncoder()
  cmd.copyTextureToBuffer({ texture: output }, { buffer: readback, bytesPerRow: width * 4 }, [width, height])
  device.queue.submit([cmd.finish()])
  await readback.mapAsync(GPUMapMode.READ)
  try {
    visit(new Uint8Array(readback.getMappedRange()))
  } finally {
    readback.unmap()
  }
}

async function expose(m, device, renderer, output, readback, base, label, comparison) {
  await m.streams.get(renderer.maps).prepareBed(base.bed)
  const stage = new m.Stage()
  stage.attach(renderer)
  const { sim, camera } = stage
  const detector = new m.Sidechain(() => undefined)
  const keys = new Set()
  const dt = 1 / 30
  const motion = watchFall ? fallProfile(width, height, box, lean, tilt) : undefined
  // For a catalogue scan keep the actual preset, including its grain.
  const curtains = survey?.observeCurtains(width, height, frames)
  const scene = motion && !curtains ? { ...base, grain: 0 } : base
  camera.frame(scene)
  if (motion) {
    camera.reducedMotion = true
    camera.arrival = scene.settle
  }
  if (comparison.cameraLead) camera.advance(comparison.cameraLead, scene, keys)
  renderer.clear()
  let picture
  try {
    // Let history buffers settle for five draws before measuring motion.
    for (let i = motion ? -5 : 0; i < frames; i++) {
      const s = m.liveSettings(scene, sim, detector)
      detector.syncWater(sim, s)
      renderer.syncTerrain(s, sim)
      if (!motion) camera.advance(dt, s, keys)
      detector.observeArea(s, sim, camera.camera)
      const steps = m.advanceLive(sim, dt, scene, s, detector)
      if (i === frames - 1 && comparison.dive) camera.dive.restore(comparison.dive)
      camera.update(width / height, s.fov, cameraMargin, s, sim.terrain, sim)
      if (i === frames - 1) comparison.beforeDraw?.(sim, s)
      stage.draw(output, s, steps, dt, cameraMargin)
      const last = i === frames - 1
      if (!last && (!motion || i < 0)) {
        await device.queue.onSubmittedWorkDone()
        continue
      }
      let still
      await readFrame(device, output, readback, (data) => {
        motion?.sample(data)
        comparison.crest?.sample(data)
        curtains?.sample(data, s, camera, sim)
        if (last) {
          picture = measure(data, comparison.reference)
          comparison.reference ??= data.slice()
        }
        if (last || i === 0 || i === Math.floor(frames / 2)) still = png(m, data)
      })
      if (still) {
        const suffix = last ? '' : i === 0 ? '-first' : '-middle'
        await writeFile(join(dir, label + suffix + '.png'), still)
      }
    }
  } finally {
    detector.disconnect()
  }
  if (motion) picture.bands = motion.report()
  if (comparison.crest) picture.crest = comparison.crest.report()
  if (curtains) picture.curtains = curtains.report()
  return {
    picture,
    time: sim.time,
    eye: camera.camera.position.toArray(),
    look: camera.camera.getWorldDirection(camera.camera.position.clone()).toArray(),
    ...(comparison.crest && {
      up: camera.camera.matrixWorld.elements.slice(4, 7),
      projection: [0, 5, 8, 9].map(i => camera.camera.projectionMatrix.elements[i]),
    }),
  }
}

async function review(m, device, indices, variations) {
  const { atlas, sky } = await materials(m, device)
  const renderer = new m.Renderer(device, 'rgba8unorm', atlas, m.preset(0))
  // Use the same complete effects as a recording. In a sequence of scenes
  // a cold pipeline can otherwise leave out fire for the whole measurement.
  if (watchFall) renderer.finishTrees = true
  let mineral
  if (cinematic) {
    const options = { ...m.cinematicDefaults, light }
    renderer.geometryScale = new m.GeometryBudget({ ...m.standardGeometry, enabled: true, cinematic: options }).scale(true)
    const source = m.streams.get(atlas)
    const side = options.resolution
    assert.equal(options.surface, 'Fractured slabs')
    mineral = device.createTexture({
      size: [side, side], format: 'rgba8unorm', mipLevelCount: Math.log2(side) + 1,
      usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING,
    })
    device.queue.writeTexture({ texture: mineral }, await pixels('packages/waterfall-core/src/materials/geology/rock_face_04.webp', side, side),
      { bytesPerRow: side * 4 }, [side, side])
    source.mipmaps(0, 1, 0, mineral)
    source.surfaceView = mineral.createView()
  }
  const output = device.createTexture({
    size: [width, height],
    format: 'rgba8unorm',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
  })
  const readback = device.createBuffer({
    size: width * height * 4,
    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
  })
  try {
    if (showcase) {
      for (const { name, scene, patch } of m.cinematicShots) {
        const index = m.presets.findIndex(p => p.name === scene)
        assert.ok(index >= 0, scene)
        const label = name.toLowerCase().replaceAll(' ', '-')
        const s = m.applyPatch({ ...m.preset(index), quality }, patch)
        const capture = await expose(m, device, renderer, output, readback, s, label, {})
        console.log(label, scene, capture.time)
        await writeFile(join(dir, `${label}.json`), JSON.stringify({
          index, name, scene, width, height, frames, quality, cameraMargin, light, ...capture,
        }))
      }
      return
    }
    if (process.argv.includes('--liquid-samples')) {
      const pairs = await import('./liquid-frames.mjs')
      const scene = { ...m.preset(0), quality, routes: {} }
      const report = await pairs.compareLiquids(m, (label, patch, reference) =>
        expose(m, device, renderer, output, readback, m.applyPatch(scene, patch), label, reference),
      )
      await writeFile(join(dir, 'liquids.json'), JSON.stringify(report, null, 2))
      return
    }
    if (process.argv.includes('--post-samples')) {
      const { postSamples } = await import('./post-samples.mjs')
      await postSamples(m, dir, width, height, { ...m.preset(0), quality, routes: {} },
        (settings, name, reference) => expose(m, device, renderer, output, readback, settings, name, reference))
      return
    }
    if (process.argv.includes('--surge-samples')) {
      const { surgeSamples } = await import('./surge-samples.mjs')
      await surgeSamples(m, dir, width, height, quality,
        (...args) => expose(m, device, renderer, output, readback, ...args))
      return
    }
    if (process.argv.includes('--dive-samples')) {
      const { diveSamples } = await import('./dive-samples.mjs')
      for (const i of indices) {
        await diveSamples(dir, i, { ...m.preset(i), quality },
          (...args) => expose(m, device, renderer, output, readback, ...args),
          { title: m.presets[i].name, width, height, frames })
      }
      return
    }
    if (process.argv.includes('--flood-samples')) {
      const { floodSamples } = await import('./flood-samples.mjs')
      return await floodSamples(dir, { ...m.preset(indices[0] ?? 0), quality },
        (...args) => expose(m, device, renderer, output, readback, ...args))
    }
    if (process.argv.includes('--film-samples')) {
      const scene = { ...m.preset(indices[0] ?? 0), quality }
      for (const [i, stock] of m.stocks.entries()) {
        const print = { ...scene, ...m.darkroomPrograms['Clear base'], stock }
        const capture = {}
        await expose(m, device, renderer, output, readback, print, 'stock-' + i, capture)
        console.log('Stock', i, stock)
      }
      for (const [i, [name, patch]] of Object.entries(m.darkroomPrograms).entries()) {
        await expose(m, device, renderer, output, readback, { ...scene, ...patch }, 'roll-' + i, {})
        console.log('Roll', i, name)
      }
      const print = { ...scene, ...m.darkroomPrograms['White orchard'] }
      const dry = {}
      await expose(m, device, renderer, output, readback, { ...print, filmBypass: true }, 'bypass', dry)
      for (const amount of [0, 25, 50, 75, 100]) {
        const wet = {}
        await expose(m, device, renderer, output, readback, { ...print, filmWet: amount }, 'wet-' + amount, wet)
        assert.equal(Buffer.compare(wet.reference, dry.reference) === 0, amount === 0)
      }
      return
    }
    if (process.argv.includes('--mode-samples')) {
      const base = { ...m.preset(0), quality }
      for (const [key, modes] of [['filter', m.filters], ['look', m.looks]]) {
        for (const [i, mode] of modes.entries()) {
          const label = key + '-' + i
          const style = key === 'filter' ? { filterMix: 1, pixel: 8, rasterLines: 120 } : {}
          await expose(m, device, renderer, output, readback, { ...base, ...style, [key]: mode }, label, {})
          console.log(label, mode)
        }
      }
      return
    }
    if (process.argv.includes('--compare-station')) {
      const { compareStation } = await import('./station-motion.mjs')
      const results = await compareStation(m, async (settings, label) => {
        const capture = {}
        await expose(m, device, renderer, output, readback, settings, label, capture)
        return capture.reference
      }, width, height, cameraMargin)
      await writeFile(join(dir, 'station.json'), JSON.stringify({ width, height, results }, null, 2))
      return
    }
    if (process.argv.includes('--compare-altar')) {
      const { compareAltar } = await import('./altar-pixels.mjs')
      const results = await compareAltar(m, async (settings, label) => {
        const capture = {}
        await expose(m, device, renderer, output, readback, { ...settings, quality }, label, capture)
        return capture.reference
      }, width, height)
      await writeFile(join(dir, 'altar.json'), JSON.stringify({ width, height, quality, results }, null, 2))
      return
    }
    if (process.argv.includes('--compare-alpine')) {
      const { compareAlpine } = await import('./alpine-light.mjs')
      assert.ok(!cameraMargin && frames === 1, 'Alpine comparisons use the full frame and a fixed water phase')
      const results = await compareAlpine(m, width, height, async (settings, label, cameraLead) => {
        const capture = { cameraLead }
        await expose(m, device, renderer, output, readback, { ...settings, quality }, label, capture)
        return capture.reference
      })
      await writeFile(join(dir, 'alpine.json'), JSON.stringify({ width, height, quality, results }, null, 2))
      return
    }
    if (process.argv.includes('--compare-ice')) {
      const { compareIce } = await import('./glacier-light.mjs')
      const results = await compareIce(m, async (settings, label) => {
        const capture = {}
        await expose(m, device, renderer, output, readback, { ...settings, quality }, label, capture)
        return capture.reference
      })
      await writeFile(join(dir, 'ice.json'), JSON.stringify({ width, height, quality, frames, results }, null, 2))
      return
    }
    const failures = []
    const scans = []
    for (const index of indices) {
      const comparison = {}
      for (const variant of variations) {
        const title = selected?.title ?? m.presets[index].name
        if (checkCrest) comparison.crest = crestStudy(title, width, height)
        const label =
          String(index).padStart(3, '0') + (variant === 'base' ? '' : '-' + variant.replace(':', '_'))
        const s = { ...bank(m, selected?.settings ?? m.preset(index), variant), quality }
        const t = performance.now()
        const shot = await expose(m, device, renderer, output, readback, s, label, comparison)
        const elapsed = (performance.now() - t) / 1000
        console.log(label, title, elapsed.toFixed(2))
        await writeFile(
          join(dir, label + '.json'),
          JSON.stringify({ index, title, variant, width, height, frames, quality, cameraMargin, ...shot }),
        )
        if (survey) {
          const { bands, curtains } = shot.picture
          scans.push({ index, title, width, height, quality, variant, sequence: bands.sequence, ...curtains })
        }
        if (comparison.crest) failures.push(...comparison.crest.check(shot))
      }
    }
    // Save the measurements and all stills for both scenes even on a regression.
    assert.ok(!failures.length, failures.join('\n'))
    return scans
  } finally {
    readback.destroy()
    output.destroy()
    renderer.destroy()
    mineral?.destroy()
    m.streams.get(atlas).stop()
    atlas.destroy()
    sky.destroy()
  }
}

const m = await bundle()
const selected = sceneName === undefined ? undefined : fallScene(m, sceneName)
const indices = checkCrest ? crestIndices(m.presets) : selected ? [selected.index] : range(opt('indices', scanCurtains ? 'all' : lowStudy ? '0,73,28,235,297,362,33,80' : '0'), m.presets.length)
if (scanCurtains) assert.equal(new Set(indices).size, indices.length, 'Duplicate curtain scan index')
const variations = opt('variations', 'base').split(',')
if (listOnly) {
  if (showcase) {
    for (const { name, scene } of m.cinematicShots) console.log(name, scene)
  } else {
    for (const i of indices) {
      for (const v of variations) bank(m, selected?.settings ?? m.preset(i), v)
      console.log(i, selected?.title ?? m.presets[i].name, variations.length)
    }
  }
} else {
  assert.ok(process.env.CASCADE_DAWN, 'Set CASCADE_DAWN to the local WebGPU binding')
  const { gpu, globals } = nativeGpu()
  Object.assign(globalThis, globals)
  const adapter = await gpu.requestAdapter()
  assert.ok(adapter, 'No WebGPU adapter')
  const device = await adapter.requestDevice()
  const errors = []
  device.addEventListener('uncapturederror', (e) => errors.push(e.error.message))
  try {
    let scans
    if (survey) await survey.startSurvey(dir)
    if (lowStudy) {
      const { lowGpuStudy } = await import('./low-gpu-study.mjs')
      await lowGpuStudy(m, device, {
        dir, indices, frames, materials, png, profile: opt('profile', 'Laptop').replace('-', ' '),
      })
    } else if (process.argv.includes('--compare-scans')) {
      const { compareScans } = await import('./compare-scans.mjs')
      await compareScans(m, device, dir, await materials(m, device))
    } else scans = await review(m, device, indices, variations)
    await device.queue.onSubmittedWorkDone()
    assert.deepEqual(errors, [])
    if (survey) await survey.writeSurvey(dir, scans)
  } finally {
    device.destroy()
  }
}
