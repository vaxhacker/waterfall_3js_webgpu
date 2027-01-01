import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { deviceForAudit, globalsLength, m, readGlobal } from './gpu-commands.mjs'

test('an actual touch screen gets a smaller atlas without penalizing a narrow desktop window', () => {
  for (const [w, h, coarse, hover, expected] of [
    [390, 844, true, false, true],
    [844, 390, true, true, true],
    [820, 1180, true, false, true],
    [1024, 1366, true, false, true],
    [1920, 1080, true, false, false],
    [820, 1180, true, true, false],
    [390, 844, false, false, false],
    [0, 768, true, false, false],
  ]) {
    assert.equal(m.touchScreen(w, h, coarse, hover), expected)
  }
  for (const phone of [true, false]) {
    assert.equal(m.materialSide(phone), phone ? 1024 : 2048)
    assert.equal(m.materialSide(phone, m.deviceProfiles.Unrestricted), 2048)
    assert.equal(m.materialSide(phone, m.deviceProfiles['Ultra light']), 512)
    assert.equal(m.materialSide(phone, m.deviceProfiles.Battery), 512)
    assert.equal(m.materialSide(phone, m.deviceProfiles.Laptop), 1024)
    assert.equal(m.materialSide(phone, m.deviceProfiles['Detail 30']), phone ? 1024 : 2048)
  }
})
test('software uses a bounded texture set while transient hardware hints leave room to recover', () => {
  for (const fallback of [true, false]) {
    for (const touch of [false, true]) {
      const fit = new m.AutoFit(fallback, 0, touch)
      assert.equal(m.materialSide(touch, fit.limits, !fit.software), fallback ? 512 : touch ? 1024 : 2048)
      assert.equal(m.materialSide(touch, m.deviceProfiles.Unrestricted), 2048)
    }
  }
})
test('Auto fit still starts High, respects measured downshifts, and stops at HD on handhelds', () => {
  const fast = (fit) => {
    for (let i = 0; i <= 60 * 120; i++) fit.sample((1000 * i) / 120, 3)
  }
  for (const phone of [true, false]) {
    const fit = new m.AutoFit(false, undefined, phone)
    assert.equal(fit.limits.quality, 'High')
    fast(fit)
    assert.equal(fit.limits.edge, phone ? 1920 : 3840)
    for (let i = 1; i <= 20 * 15; i++) fit.sample(60000 + (1000 * i) / 15, 63)
    assert.ok(fit.limits.edge < 1920)
  }
  const low = new m.AutoFit(true, undefined, true)
  fast(low)
  assert.equal(low.limits.edge, 960)
})
test('a failed atlas is released and every allocation scope is paired, even on a thrown exception', async () => {
  const calls = []
  let active = 0,
    available = 512
  const gpu = {
    pushErrorScope(type) {
      assert.equal(type, 'out-of-memory')
      assert.equal(++active, 1)
    },
    createTexture({ size: [w, h, n], mipLevelCount }) {
      assert.equal(w, h)
      assert.equal(n, 24)
      assert.equal(mipLevelCount, Math.log2(w) + 1)
      calls.push(w)
      return {
        width: w,
        destroy() {
          calls.push(-w)
        },
      }
    },
    async popErrorScope() {
      assert.equal(--active, 0)
      return calls.at(-1) > available ? { message: 'test allocation failure' } : null
    },
  }
  assert.equal((await m.allocateAtlas(gpu, 2048)).width, 512)
  assert.deepEqual(calls, [2048, -2048, 1024, -1024, 512])
  available = 0
  calls.length = 0
  await assert.rejects(m.allocateAtlas(gpu, 1024), /smallest texture set/)
  assert.deepEqual(calls, [1024, -1024, 512, -512])
  await assert.rejects(
    m.allocateAtlas(
      {
        ...gpu,
        createTexture() {
          throw Error('device unavailable')
        },
      },
      1024,
    ),
    /device unavailable/,
  )
  assert.equal(active, 0)
})

// Read only the headers. Lossy layers with alpha have VP8X canvas metadata.
function dimensions(bytes) {
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  switch (bytes.toString('ascii', 12, 16)) {
    case 'VP8X':
      return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)]
    case 'VP8L': {
      const dimensions = bytes.readUInt32LE(21)
      return [(dimensions & 16383) + 1, ((dimensions >>> 14) & 16383) + 1]
    }
    case 'VP8 ':
      return [bytes.readUInt16LE(26) & 16383, bytes.readUInt16LE(28) & 16383]
    default:
      throw Error('Unknown map format')
  }
}
test('every shipped full atlas and galaxy layer has a correctly sized compact counterpart', async () => {
  const folder = new URL('../packages/waterfall-core/src/materials/', import.meta.url)
  const originals = (await readdir(folder))
    .filter((name) => name.endsWith('.webp') && name !== 'start.webp' && name !== 'multnomah.webp')
    .sort()
  const files = (await readdir(new URL('compact/', folder))).filter((name) => name.endsWith('.webp')).sort()
  assert.equal(originals.length, 25)
  assert.deepEqual(
    files,
    originals.map((name) => 'compact-' + name),
  )
  let compact = 0,
    full = 0
  for (const name of originals) {
    const image = await readFile(new URL('compact/compact-' + name, folder))
    assert.deepEqual(dimensions(image), name === 'galaxy.webp' ? [2048, 1024] : [1024, 1024], name)
    compact += image.length
    full += (await readFile(new URL(name, folder))).length
  }
  assert.ok(compact < full / 3)
  console.log('All material downloads (bytes)', { compact, full })
})

test('rectangular panoramas fill the final 1 × 1 mip even when one axis reaches one first', () => {
  const gpu = deviceForAudit()
  const texture = m.atlas(gpu, 512)
  const stream = new m.MaterialStream(gpu, texture, () => {})
  for (const size of [[2048, 1024], [1024, 512], [512, 512], [1, 16]]) {
    const mipLevelCount = Math.log2(Math.max(...size)) + 1
    const panorama = gpu.createTexture({ size, mipLevelCount })
    panorama.mipLevelCount = mipLevelCount
    gpu.log.dispatches.length = 0
    stream.mipmaps(0, 1, 0, panorama)
    assert.equal(gpu.log.dispatches.length, mipLevelCount - 1)
    assert.ok(gpu.log.dispatches.every(([, x, y]) => x > 0 && y > 0))
    assert.deepEqual(gpu.log.dispatches.at(-1).slice(1), [1, 1, 1])
    panorama.destroy()
  }
  stream.stop()
  texture.destroy()
  assert.equal(gpu.log.live, 0)
})

test('the 512 atlas shares one completion fence and stays on the starter mips until it resolves', async t => {
  const gpu = deviceForAudit()
  const texture = m.atlas(gpu, 512)
  const redraw = []
  const stream = new m.MaterialStream(gpu, texture, () => redraw.push(stream.mask))
  const starter = stream.view
  const uploaded = []
  const gate = {}
  let count = 0
  const submitted = new Promise(resolve => {
    gpu.queue.onSubmittedWorkDone = () => {
      count++
      resolve()
      return new Promise(done => { gate.release = done })
    }
  })
  gpu.queue.copyExternalImageToTexture = (_source, dest) => uploaded.push(dest.origin[2])
  const browser = {
    window: { setTimeout },
    fetch: async () => ({ blob: async () => ({}) }),
    createImageBitmap: async (_file, options) => ({
      width: options.resizeWidth ?? 1536, height: options.resizeHeight ?? 1024, close() {},
    }),
  }
  for (const [name, value] of Object.entries(browser)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else delete globalThis[name]
    })
    Object.defineProperty(globalThis, name, { value, configurable: true })
  }
  const controller = new AbortController()
  try {
    await stream.prepare()
    uploaded.length = 0
    const settled = stream.settle(controller.signal)
    try {
      await submitted
      assert.deepEqual(uploaded, Array.from({ length: 12 }, (_, i) => i))
      assert.equal(stream.detailed, false)
      assert.equal(stream.view, starter)
      assert.deepEqual(redraw, [])
    } finally {
      gate.release()
    }
    await settled
    assert.equal(count, 1)
    assert.equal(stream.detailed, true)
    assert.notEqual(stream.view, starter)
    assert.deepEqual(redraw, [4095])
  } finally {
    stream.stop()
    texture.destroy()
  }
})

// Stand in for the browser while one stream loads. Every bitmap must be closed.
function pictures(t, size, load = async () => {}) {
  const open = new Set(), sources = []
  const browser = {
    window: { setTimeout, clearTimeout },
    Image: class { async decode() {} },
    fetch: async (src, options) => {
      await load(src, options)
      return { blob: async () => new Blob([src]) }
    },
    createImageBitmap: async (source, ...args) => {
      const options = args.at(-1)
      sources.push(source)
      const image = { width: options.resizeWidth ?? size[0], height: options.resizeHeight ?? size[1], close: () => open.delete(image) }
      open.add(image)
      return image
    },
  }
  for (const [name, value] of Object.entries(browser)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else delete globalThis[name]
    })
    Object.defineProperty(globalThis, name, { value, configurable: true })
  }
  return { open, sources }
}

test('every texture is decoded from its file, never from an <img> on the page thread', async t => {
  const { open, sources } = pictures(t, [1536, 1536])
  const gpu = deviceForAudit()
  gpu.queue.onSubmittedWorkDone = async () => {}
  gpu.queue.copyExternalImageToTexture = () => {}
  const texture = m.atlas(gpu, 1024)
  const stream = new m.MaterialStream(gpu, texture, () => {})
  try {
    await stream.prepare()
    stream.request({ ...m.defaults, backdrop: m.horizons[9] })
    await stream.settle(new AbortController().signal)
    assert.equal(stream.detailed, true)
    assert.ok(stream.galaxyView)
    assert.ok(sources.length > 13)
    assert.ok(sources.every((source) => source instanceof Blob))
    assert.equal(open.size, 0)
  } finally {
    stream.stop()
    texture.destroy()
  }
})

test('the Milky Way is copied in strips and appears only when all of it has arrived', async t => {
  const { open } = pictures(t, [8192, 4096])
  const gpu = deviceForAudit()
  const strips = []
  gpu.queue.copyExternalImageToTexture = (source, dest, size) => {
    if (size[0] === 8192) strips.push([source.origin?.[1] ?? 0, dest.origin?.[1] ?? 0, size[1]])
  }
  const texture = m.atlas(gpu, 512)
  const stream = new m.MaterialStream(gpu, texture, () => {})
  gpu.queue.onSubmittedWorkDone = async () => {
    if (strips.length) assert.equal(stream.galaxyView, undefined)
  }
  try {
    stream.request({ ...m.defaults, backdrop: m.horizons[9] })
    await stream.settle(new AbortController().signal)
    assert.equal(strips.length, 16)
    let row = 0
    for (const [from, to, rows] of strips) {
      assert.deepEqual([from, to], [row, row])
      row += rows
    }
    assert.equal(row, 4096)
    assert.ok(stream.galaxyView)
    assert.equal(open.size, 0)
  } finally {
    stream.stop()
    texture.destroy()
  }
})

test('a texture that takes fifteen seconds is tried once more, then given up', async t => {
  const warnings = t.mock.method(console, 'warn', () => {})
  const loads = []
  pictures(t, [512, 512], async (src, { signal }) => {
    loads.push(src)
    signal.throwIfAborted()
  })
  const gpu = deviceForAudit()
  gpu.queue.onSubmittedWorkDone = async () => {}
  gpu.queue.copyExternalImageToTexture = () => {}
  const texture = m.atlas(gpu, 512)
  const stream = new m.MaterialStream(gpu, texture, () => {})
  try {
    await stream.prepare()
    loads.length = 0
    const limits = t.mock.method(AbortSignal, 'timeout', () => AbortSignal.abort(new DOMException('Too slow', 'TimeoutError')))
    await stream.settle(new AbortController().signal)
    assert.equal(loads.length, 24, 'twelve layers, twice each')
    assert.deepEqual(new Set(limits.mock.calls.map((call) => call.arguments[0])), new Set([15_000]))
    assert.equal(warnings.mock.callCount(), 24)
    assert.equal(stream.mask, 0)
  } finally {
    stream.stop()
    texture.destroy()
  }
})

test('a streamed panorama replaces the sky already on screen gradually, then stays cached', () => {
  for (const backdrop of ['Milky Way', 'Red eclipse', 'Blood firmament']) {
    const live = new m.GalaxyArrival()
    const sample = (time, ready = true) => live.fallback(backdrop, ready, true, time)
    assert.equal(sample(0), 0, 'a preloaded map needs no transition')
    sample(100, false)
    assert.equal(sample(600), 1, 'the first uploaded frame still matches the previous sky')
    const frames = Array.from({ length: 61 }, (_, i) => sample(600 + i * 1000 / 60))
    for (let i = 1; i < frames.length; i++) {
      const change = frames[i - 1] - frames[i]
      assert.ok(change >= 0 && change < .05, `${backdrop}, frame ${i} changed by ${change}`)
    }
    assert.equal(frames.at(-1), 0)
    assert.equal(sample(5_000), 0)
    sample(6_000, false)
    assert.equal(live.fallback(backdrop, true, false, 6_500), 0, 'a paused view gets the finished image')
    assert.equal(sample(6_550), 0, 'resuming cannot bring the fallback back')
    sample(7_000, false)
    assert.equal(live.fallback('Open fields', true, true, 7_100), 0)
    assert.equal(sample(7_200), 0, 'a sky that finished offscreen opens immediately')
  }
})

test('Cinematic scans are native 4K and only the current choice owns a texture', async t => {
  const folder = new URL('../packages/waterfall-core/src/materials/geology/', import.meta.url)
  const files = (await readdir(folder)).filter(name => name !== 'README.md')
  assert.equal(files.length, m.geology.length - 1)
  for (const name of files) assert.deepEqual(dimensions(await readFile(new URL(name, folder))), [4096, 4096])
  let decodes = 0, closed = 0, fail = false
  const original = globalThis.createImageBitmap
  t.after(() => {
    if (original) globalThis.createImageBitmap = original
    else delete globalThis.createImageBitmap
  })
  t.mock.method(globalThis, 'fetch', async () => ({ blob: async () => ({}) }))
  globalThis.createImageBitmap = async (_, options) => {
    decodes++
    const width = options.resizeWidth ?? 4096
    return { width, height: width, close() { closed++ } }
  }
  const device = deviceForAudit()
  device.queue.copyExternalImageToTexture = () => {}
  device.pushErrorScope = () => {}
  device.popErrorScope = async () => fail ? { message: 'out of memory' } : null
  const compact = m.atlas(device, 512), full = m.atlas(device)
  const light = new m.MaterialStream(device, compact, () => {})
  const stream = new m.MaterialStream(device, full, () => {})
  const settle = () => stream.settle(new AbortController().signal)
  const choice = m.cinematicDefaults
  light.surface(choice)
  assert.equal(decodes, 0)
  stream.surface(choice)
  stream.surface({ ...choice, surface: 'Red cliff' })
  await settle()
  assert.equal(stream.surfaceView.texture.label, 'Red cliff')
  assert.equal(stream.surfaceView.texture.width, 4096)
  assert.match(stream.surfaceStatus, /4K loaded/)
  const first = stream.surfaceView.texture
  stream.surface({ ...choice, resolution: 2048 })
  assert.ok(first.disposed)
  await settle()
  assert.equal(stream.surfaceView.texture.width, 2048)
  assert.match(stream.surfaceStatus, /2K loaded/)
  assert.equal(device.log.live, 3)
  // Inspect the expected allocation failure here. Printing its stack
  // writes the entire bundled renderer data URL into the test log.
  const warning = t.mock.method(console, 'warn', () => {})
  fail = true
  stream.surface(choice)
  await settle()
  assert.equal(stream.surfaceView, undefined)
  assert.match(stream.surfaceStatus, /unavailable/)
  assert.equal(warning.mock.callCount(), 1)
  assert.equal(warning.mock.calls[0].arguments[0], stream.surfaceStatus)
  assert.equal(warning.mock.calls[0].arguments[1].message, 'out of memory')
  warning.mock.restore()
  assert.equal(device.log.live, 2)
  stream.surface({ ...choice, surface: 'Mossy outcrop' })
  stream.stop()
  await settle()
  await new Promise(resolve => setTimeout(resolve, 0))
  assert.equal(decodes, closed)
  light.stop()
  compact.destroy()
  full.destroy()
  assert.equal(device.log.live, 0)
})

test('paused local reflections refresh all six faces when the rock scan arrives, changes or leaves', async t => {
  pictures(t, [1536, 1536])
  const device = deviceForAudit()
  device.queue.onSubmittedWorkDone = async () => {}
  device.queue.copyExternalImageToTexture = () => {}
  device.pushErrorScope = () => {}
  device.popErrorScope = async () => null
  const maps = await m.loadRock(device, () => {})
  const stream = m.streamedMaps(maps)
  const output = device.createTexture({ size: [1280, 720], format: 'bgra8unorm' })
  const s = { ...m.preset(m.sceneIndex('Nickel Orchard')), sheetLocal: 0, rockScan: 100 }
  const rig = new m.CameraRig(), sim = new m.Simulation()
  sim.paused = true
  rig.frame(s)
  rig.update(output.width / output.height, s.fov, 0, s)
  const renderer = new m.Renderer(device, output.format, maps, s)
  sim.terrain = renderer.terrain
  const draw = faces => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, s, 0)
    assert.equal(device.log.draws.filter(row => row[1] === 'recordFace').length, faces)
  }
  try {
    draw(6)
    await stream.settle(new AbortController().signal)
    for (const surface of ['Red cliff', 'Mossy outcrop', 'Original']) {
      const cinematic = { ...m.cinematicDefaults, surface, resolution: 2048 }
      renderer.geometryScale = { projected: 0, micro: 0, cinematic }
      stream.surface(cinematic)
      await stream.settle(new AbortController().signal)
      assert.equal(!!stream.surfaceView, surface !== 'Original')
      draw(6)
      draw(1)
    }
  } finally {
    stream.stop()
    renderer.destroy()
    maps.destroy()
    output.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('rock scan, reflection, sun columns and video controls reach separate GPU fields', async t => {
  pictures(t, [1536, 1536])
  const device = deviceForAudit()
  device.queue.onSubmittedWorkDone = async () => {}
  device.queue.copyExternalImageToTexture = () => {}
  device.pushErrorScope = () => {}
  device.popErrorScope = async () => null
  const maps = await m.loadRock(device, () => {})
  const stream = m.streamedMaps(maps)
  const output = device.createTexture({ size: [1280, 720], format: 'bgra8unorm' })
  const s = m.validateSettings({ ...m.preset(0), trace: true, quality: 'High', reflection: 100 })
  const rig = new m.CameraRig(), sim = new m.Simulation()
  rig.frame(s)
  rig.update(output.width / output.height, s.fov, 0, s)
  const renderer = new m.Renderer(device, output.format, maps, s)
  sim.terrain = renderer.terrain
  const draw = (strength, focus, scale, expected, sunColumns = 0, bashPlane = 0) => {
    device.log.uniforms.length = 0
    renderer.focusRays = focus
    renderer.rayScale = scale
    renderer.render(output, rig, sim, { ...s, rockScan: strength, sunColumns, elevation: 48, sunlight: 1, bashPlane }, 0)
    const main = device.log.uniforms.find(u => u.length === globalsLength && !readGlobal(u, 'detail')[2])
    assert.deepEqual(readGlobal(main, 'transport').slice(2), [Number(focus), Math.fround(scale)])
    assert.equal(readGlobal(main, 'cinemaSurface')[0], Math.fround(expected / 100))
    assert.equal(readGlobal(main, 'geometry')[3] > 0, expected > 0)
    assert.equal(readGlobal(main, 'dataBus')[2], bashPlane)
    const reflected = device.log.uniforms.find(u => u.length === globalsLength && readGlobal(u, 'detail')[2])
    assert.ok(reflected, 'the reflected camera gets a separate uniform buffer')
    assert.equal(readGlobal(reflected, 'cinemaSurface')[2], renderer.images.mirror.height)
    assert.deepEqual(readGlobal(reflected, 'transport'), readGlobal(main, 'transport'))
    assert.deepEqual(readGlobal(reflected, 'subTravel'), readGlobal(main, 'subTravel'))
    const light = readGlobal(main, 'cinemaSurface')[1]
    assert.equal(light > 0, sunColumns > 0)
    return light
  }
  try {
    draw(100, true, .75, 0)
    const cinematic = { ...m.cinematicDefaults, surface: 'Red cliff', resolution: 2048 }
    stream.surface(cinematic)
    await stream.settle(new AbortController().signal)
    assert.ok(stream.surfaceView)
    renderer.geometryScale = { projected: 0, micro: 0, cinematic }
    for (const strength of [0, 42, 100]) {
      draw(strength, false, 1, strength)
      draw(strength, true, .6, strength)
    }
    const half = draw(42, true, .6, 42, 50, 5)
    assert.equal(draw(42, false, 1, 42, 100, 0), 2 * half)
    draw(0, true, .6, 0, 0, 7)
    renderer.geometryScale = m.originalScale
    draw(100, true, .75, 0)
  } finally {
    stream.stop()
    renderer.destroy()
    maps.destroy()
    output.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('only selected minerals load, and each one keeps both photos through a dissolve', async t => {
  const files = []
  const { open } = pictures(t, [1024, 1024], async src => files.push(src))
  const gpu = deviceForAudit()
  gpu.pushErrorScope = () => {}
  gpu.popErrorScope = async () => null
  gpu.queue.onSubmittedWorkDone = async () => {}
  const copies = []
  gpu.queue.copyExternalImageToTexture = (src, dest, size) =>
    copies.push([src.source.height, dest.origin[2], ...size])
  const atlas = m.atlas(gpu, 512)
  const stream = new m.MaterialStream(gpu, atlas, () => {})
  const load = async (...beds) => {
    for (const bed of beds)
      stream.request({ ...m.defaults, bed, backdrop: m.horizons[0], planet: 0, moon: 0, hemp: 0, orreryEnabled: false })
    await stream.settle(new AbortController().signal)
  }
  try {
    await load('Cast iron', 'Slate')
    assert.equal(files.length, 0)
    await load('Malachite')
    const green = stream.mineralView('Malachite')
    assert.deepEqual(green.texture.size, [512, 512, 5])
    assert.deepEqual(copies, [0, 1, 2, 3, 4].map(z => [512, z, 512, 512]))
    assert.deepEqual(files.slice(0, 2), ['minerals/star-of-the-congo.jpg', 'minerals/raw-malachite.jpg'])
    await load('Travertine', 'Rose granite', 'Blue agate', 'Malachite')
    assert.equal(new Set(['Malachite', 'Travertine', 'Rose granite', 'Blue agate'].map(bed => stream.mineralView(bed))).size, 4)
    assert.equal(stream.mineralView('Malachite'), green)
    assert.equal(copies.length, 20)
    assert.equal(new Set(files).size, 17)
    await load('Rippled sand', 'Sand', 'Malachite')
    assert.equal(stream.mineralView('Sand'), undefined)
    assert.equal(stream.mineralView('Malachite'), green)
    assert.deepEqual(stream.mineralView('Rippled sand').texture.size, [512, 512, 5])
    assert.equal(copies.length, 25)
    assert.equal(new Set(files).size, 22)
    assert.ok(files.includes('minerals/bruneau-sand.jpg'))
    assert.equal(stream.mask, 0)
    assert.equal(open.size, 0)
  } finally {
    stream.stop()
    atlas.destroy()
  }
  assert.equal(gpu.log.live, 0)
})

test('mineral layers have safe photo crops, credited sources and bounded downloads', async () => {
  const root = new URL('../packages/waterfall-core/public/', import.meta.url)
  const credits = await readFile(new URL('THIRD-PARTY-NOTICES.txt', root), 'utf8')
  for (const layers of m.mineralFiles) {
    assert.equal(layers.length, 5)
    let bytes = 0
    for (const [i, { file, patch }] of layers.entries()) {
      const data = await readFile(new URL(file, root))
      bytes += data.length
      assert.equal(data.readUInt16BE(0), 0xffd8)
      let pos = 2
      while (![0xc0, 0xc1, 0xc2].includes(data[pos + 1])) {
        assert.equal(data[pos], 0xff, file)
        pos += 2 + data.readUInt16BE(pos + 2)
      }
      const height = data.readUInt16BE(pos + 5), width = data.readUInt16BE(pos + 7)
      if (i < 2) {
        assert.ok(patch.x >= 0 && patch.x + patch.side <= width, file)
        assert.ok(patch.y >= 0 && patch.y + patch.side <= height, file)
        assert.ok(credits.includes(file.split('/')[1]), file)
      } else assert.deepEqual([width, height], [1024, 1024], file)
    }
    assert.ok(bytes < 3 * 1024 * 1024)
  }
})

test('a partial stone upload is discarded before retry, then the complete view becomes visible', async t => {
  let attempts = 0
  const { open } = pictures(t, [1024, 1024], async src => {
    if (src.endsWith('_arm_1k.jpg') && !attempts++) throw Error('Interrupted transfer')
  })
  t.mock.method(console, 'warn', () => {})
  const gpu = deviceForAudit()
  gpu.pushErrorScope = () => {}
  gpu.popErrorScope = async () => null
  gpu.queue.onSubmittedWorkDone = async () => {}
  const atlas = m.atlas(gpu, 2048)
  const stream = new m.MaterialStream(gpu, atlas, () => {})
  gpu.queue.copyExternalImageToTexture = () => assert.equal(stream.mineralView('Travertine'), undefined)
  try {
    stream.request({ ...m.defaults, bed: 'Travertine', backdrop: m.horizons[0], planet: 0, moon: 0, hemp: 0, orreryEnabled: false })
    await stream.settle(new AbortController().signal)
    assert.equal(attempts, 2)
    assert.deepEqual(stream.mineralView('Travertine').texture.size, [1024, 1024, 5])
    assert.equal(stream.missing.size, 0)
    assert.equal(open.size, 0)
  } finally {
    stream.stop()
    atlas.destroy()
  }
  assert.equal(gpu.log.live, 0)
})

test('when a mineral allocation fails, both attempts release their texture before decoding', async t => {
  const { open, sources } = pictures(t, [1024, 1024])
  const warnings = t.mock.method(console, 'warn', () => {})
  const gpu = deviceForAudit()
  gpu.pushErrorScope = () => {}
  gpu.popErrorScope = async () => ({ message: 'No room for mineral maps' })
  const atlas = m.atlas(gpu, 1024)
  const stream = new m.MaterialStream(gpu, atlas, () => {})
  try {
    stream.request({ ...m.defaults, bed: 'Travertine', backdrop: m.horizons[0], planet: 0, moon: 0, hemp: 0, orreryEnabled: false })
    await stream.settle(new AbortController().signal)
    assert.equal(warnings.mock.callCount(), 2)
    assert.equal(warnings.mock.calls[1].arguments[2].message, 'No room for mineral maps')
    assert.equal(stream.missing.size, 1)
    assert.equal(sources.length, 0)
    assert.equal(stream.mineralView('Travertine'), undefined)
    assert.equal(open.size, 0)
  } finally {
    stream.stop()
    atlas.destroy()
  }
  assert.equal(gpu.log.live, 0)
})

test('mineral scans and detailed ice never load the unused cliff weathering map', async t => {
  pictures(t, [1024, 1024], async () => {})
  const gpu = deviceForAudit()
  gpu.pushErrorScope = () => {}
  gpu.popErrorScope = async () => null
  gpu.queue.onSubmittedWorkDone = async () => {}
  gpu.queue.copyExternalImageToTexture = () => {}
  const atlas = m.atlas(gpu, 512)
  const stream = new m.MaterialStream(gpu, atlas, () => {})
  const lake = { ...m.defaults, region: 'Lake cliff', bed: 'Glacial ice', cliffGrain: 100, cliffLichen: 100,
    backdrop: m.horizons[0], planet: 0, moon: 0, hemp: 0, orreryEnabled: false }
  try {
    const signal = AbortSignal.timeout(5000)
    stream.request({ ...lake, bed: 'Travertine' })
    await stream.settle(signal)
    assert.ok(stream.mineralView('Travertine'))
    assert.equal(stream.cliffView, undefined)
    for (const look of ['Photorealistic', 'Ultra photorealistic']) {
      stream.request({ ...lake, look })
      await stream.settle(signal)
      assert.equal(stream.cliffView, undefined, look)
    }
    stream.request({ ...lake, look: 'Film' })
    await stream.settle(signal)
    assert.ok(stream.cliffView)
  } finally {
    stream.stop()
    atlas.destroy()
  }
})

test('the gorge and cliff each stream one map on demand, including on a compact device', async t => {
  const bytes = await readFile(new URL('../packages/waterfall-core/src/materials/multnomah.webp', import.meta.url))
  assert.deepEqual(dimensions(bytes), [1024, 1024])
  const wall = await readFile(new URL('../packages/waterfall-core/src/materials/shore/weathering.webp', import.meta.url))
  assert.deepEqual(dimensions(wall), [1024, 1024])
  assert.ok(wall.length < 256 * 1024)
  const requests = []
  for (const [name, value] of Object.entries({
    fetch: async url => {
      requests.push(url)
      return { blob: async () => ({}) }
    },
    createImageBitmap: async (_file, options) => ({
      width: options.resizeWidth ?? 1024, height: options.resizeHeight ?? 1024, close() {},
    }),
  })) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name)
    t.after(() => {
      if (previous) Object.defineProperty(globalThis, name, previous)
      else delete globalThis[name]
    })
    Object.defineProperty(globalThis, name, { value, configurable: true })
  }
  for (const side of [512, 2048]) {
    requests.length = 0
    const gpu = deviceForAudit()
    const atlas = m.atlas(gpu, side), stream = new m.MaterialStream(gpu, atlas, () => {})
    const uploads = []
    gpu.queue.copyExternalImageToTexture = (_, { texture }) => uploads.push(texture)
    gpu.queue.onSubmittedWorkDone = async () => {}
    const signal = AbortSignal.timeout(5000)
    const settings = { ...m.preset(0), region: 'Lake cliff', backdrop: 'None', planet: 0, moon: 0, hemp: 0, bed: 'Basalt' }
    stream.request({ ...settings, cliffGrain: 0, cliffLichen: 0 })
    await stream.settle(signal)
    assert.equal(requests.length, 0)
    assert.equal(stream.gorgeView, undefined)
    assert.equal(stream.cliffView, undefined)
    stream.request({ ...settings, region: 'Basalt gorge' })
    stream.request({ ...settings, region: 'Basalt gorge' })
    await stream.settle(signal)
    assert.equal(requests.length, 1)
    assert.equal(uploads.length, 1)
    const [map] = uploads
    assert.equal(map.width, Math.min(1024, side))
    assert.equal(map.width >> (map.mipLevelCount - 1), 8)
    assert.ok(stream.gorgeView)
    assert.equal(stream.cliffView, undefined)
    stream.request({ ...settings, cliffGrain: 80, cliffLichen: 0 })
    stream.request({ ...settings, cliffGrain: 0, cliffLichen: 45 })
    await stream.settle(signal)
    assert.equal(requests.length, 2)
    assert.equal(uploads.length, 2)
    assert.equal(uploads[1].width, Math.min(1024, side))
    assert.equal(uploads[1].width >> (uploads[1].mipLevelCount - 1), 1)
    assert.ok(stream.cliffView)
    assert.notEqual(stream.cliffView, stream.gorgeView)
    assert.equal(stream.mask, 0)
    assert.equal(stream.missing.size, 0)
    stream.stop()
    atlas.destroy()
  }
})

test('Quick decodes a single starter while waiting for the atlas and never uploads to a failed allocation', async t => {
  const { open, sources } = pictures(t, [1536, 1536])
  const gpu = deviceForAudit()
  let copies = 0
  gpu.queue.copyExternalImageToTexture = () => { copies++ }
  gpu.pushErrorScope = () => {}
  for (const fail of [false, true]) {
    const pending = Promise.withResolvers()
    gpu.popErrorScope = () => pending.promise
    const atlas = m.loadRock(gpu, () => {}, 1024, true)
    await new Promise(resolve => setImmediate(resolve))
    assert.equal(open.size, 1)
    assert.equal(copies, 0)
    gpu.popErrorScope = async () => fail ? { message: 'No space' } : null
    pending.resolve({ message: 'No space' })
    if (fail) {
      await assert.rejects(atlas, /smallest texture set/)
      assert.equal(copies, 0)
    } else {
      const texture = await atlas
      assert.equal(texture.width, 512)
      assert.equal(copies, 24)
      m.streamedMaps(texture).stop()
      texture.destroy()
      copies = 0
    }
    assert.equal(open.size, 0)
    assert.equal(gpu.log.live, 0)
  }
  assert.equal(sources.length, 2)
})
