import assert from 'node:assert/strict'
import { test } from 'node:test'
import { deviceForAudit, m } from './gpu-commands.mjs'

test('Apple touch devices use the phone startup budget, even with an iPad desktop UA', () => {
  for (const [userAgent, platform, maxTouchPoints, expected] of [
    ['Mobile/iPhone', 'iPhone', 5, true],
    ['Mobile/iPad', 'iPad', 0, true],
    ['Macintosh; Intel Mac OS X', 'MacIntel', 5, true],
    ['Macintosh; Intel Mac OS X', '', 5, true],
    ['Macintosh; Intel Mac OS X', 'MacIntel', 0, false],
    ['Mobile/Android', 'Linux armv8l', 5, false],
    ['Windows NT', 'Win32', 10, false],
  ]) assert.equal(m.appleMobile({ userAgent, platform, maxTouchPoints }), expected, userAgent)
})

test('only the most recent interrupted opening in this tab gets a temporary retry', () => {
  const items = new Map()
  const store = {
    getItem: key => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: key => items.delete(key),
  }
  const first = new m.MobileStart(store)
  assert.equal(first.begin(100), false)
  const retry = new m.MobileStart(store)
  assert.equal(retry.begin(110), true)
  first.complete()
  assert.equal(items.size, 1)
  retry.complete()
  assert.equal(items.size, 0)
  assert.equal(first.begin(120), false)
  assert.equal(first.begin(300120), false)
  assert.equal(first.begin(100), false)
  first.complete()
  first.mark(500)
  assert.equal(retry.begin(501), true)
  const denied = () => { throw Error('Storage unavailable') }
  const restricted = new m.MobileStart({ getItem: denied, setItem: denied, removeItem: denied })
  assert.equal(restricted.begin(), false)
  restricted.mark()
  restricted.complete()
})

test('mobile auto fit starts within budget, earns a larger frame and bounds work in flight', () => {
  const fit = new m.AutoFit(false, 7, true, 'Apple', true)
  assert.equal(fit.level, 1)
  assert.equal(fit.limits.edge, 960)
  for (let frame = 0; frame < 7200; frame++) fit.sample(frame * 1000 / 120, 3)
  assert.equal(fit.level, 2)
  assert.equal(new m.AutoFit(false, 0, true, 'Apple', true).level, 0)
  assert.equal(new m.AutoFit(false, 7, false, 'GeForce RTX 4090').level, 7)
  const pacer = new m.FramePacer()
  assert.equal(pacer.capacity(false), 2)
  pacer.compact = true
  assert.equal(pacer.capacity(false), 1)
  assert.equal(pacer.capacity(true), 2)
  const id = pacer.submit(1)
  assert.equal(pacer.allow(16, false), false)
  assert.equal(pacer.allow(17, true), true)
  pacer.complete(id, 30)
  assert.equal(pacer.allow(34, false), true)
})

test('Apple mobile compiles the same render passes sequentially and identifies shader failures', async () => {
  async function record(serial) {
    const device = deviceForAudit()
    const compile = device.createRenderPipelineAsync
    const specs = []
    let pending = 0
    let peak = 0
    device.createRenderPipelineAsync = async spec => {
      specs.push([spec.label, spec.vertex.entryPoint, spec.fragment?.entryPoint])
      peak = Math.max(peak, ++pending)
      const result = await compile(spec)
      pending--
      return result
    }
    await m.Renderer.prepare(device, 'bgra8unorm', serial)
    return { peak, specs }
  }
  const normal = await record(false)
  const compact = await record(true)
  assert.ok(normal.peak > 1)
  assert.equal(compact.peak, 1)
  assert.deepEqual(compact.specs, normal.specs)
  const device = deviceForAudit()
  device.createRenderPipelineAsync = async () => {
    throw Object.assign(Error('Bad pipeline'), { reason: 'validation' })
  }
  await assert.rejects(m.Renderer.prepare(device, 'bgra8unorm', true), /could not compile .+Bad pipeline/)
})

test('Apple mobile keeps compiling one shader at a time when a tour adds effects', async () => {
  const { cues } = m.tours.find(({ name }) => name === 'Please Stand By')
  const busy = m.cueSettings(cues.find(({ scene }) => scene === 'We Interrupt This River'), m.preset(0))
  async function record(serial) {
    const device = deviceForAudit()
    const create = await m.Renderer.prepare(device, 'bgra8unorm', serial)
    const renderer = create(m.atlas(device, 512), m.preset(0))
    const compile = device.createRenderPipelineAsync
    const labels = []
    let pending = 0
    let peak = 0
    device.createRenderPipelineAsync = async spec => {
      labels.push(spec.label)
      peak = Math.max(peak, ++pending)
      const result = await compile(spec)
      pending--
      return result
    }
    renderer.prefetch(busy)
    await renderer.p.settled()
    await new Promise(resolve => setTimeout(resolve))
    assert.equal(pending, 0)
    return { peak, labels: labels.sort() }
  }
  const desktop = await record(false)
  const phone = await record(true)
  assert.ok(desktop.peak > 3)
  assert.equal(phone.peak, 1)
  assert.deepEqual(phone.labels, desktop.labels)
})

function textureBytes({ size: [x, y, layers = 1], format, mipLevelCount = 1, sampleCount = 1 }) {
  const bpp = { rgba8unorm: 4, bgra8unorm: 4, depth32float: 4, rgba16float: 8 }[format]
  assert.ok(bpp, format)
  let bytes = 0
  for (let i = 0; i < mipLevelCount; i++) bytes += Math.max(1, x >> i) * Math.max(1, y >> i) * layers * bpp * sampleCount
  return bytes
}

/** Requested bytes that have not been destroyed, and the most at any moment. */
function trackMemory(device) {
  const memory = { live: 0, peak: 0 }
  const track = (bytes, item) => {
    memory.live += bytes
    memory.peak = Math.max(memory.peak, memory.live)
    const { destroy } = item
    item.destroy = function () {
      if (!this.disposed) memory.live -= bytes
      destroy.call(this)
    }
    return item
  }
  const { createBuffer, createTexture } = device
  device.createBuffer = spec => track(spec.size, createBuffer.call(device, spec))
  device.createTexture = spec => track(textureBytes(spec), createTexture.call(device, spec))
  return memory
}

for (const mode of ['Soft morph', 'Fade']) {
  test(`a phone gets the next stop of a tour ready during the hold, within the memory of a ${mode}`, async () => {
    // The page picks the rules of its terrain cache when it loads.
    const cache = m.landscapes
    const { compact, limit } = cache
    const { Worker } = globalThis
    Object.assign(cache, { compact: true, limit: 48 * 1024 ** 2 })
    cache.worker.build = async (s, miniature, small) => m.prepare(s, miniature, undefined, small)
    globalThis.Worker = class {}
    const device = deviceForAudit()
    const memory = trackMemory(device)
    const stage = new m.Stage()
    const maps = m.atlas(device, 512)
    const target = device.createTexture({ size: [444, 960], format: 'bgra8unorm' })
    try {
      const { limits } = new m.AutoFit(false, undefined, true, 'Apple', true)
      stage.budget.limits = limits
      const [from, to] = m.tours[0].cues.map(cue => m.cueSettings(cue, m.preset(0)))
      const create = await m.Renderer.prepare(device, target.format, true)
      stage.attach(create(maps, stage.budget.render(from)))
      stage.camera.frame(from)
      const draw = settings => {
        stage.camera.update(444 / 960, settings.fov, 0, settings)
        stage.draw(target, settings, 0, 1 / 60, 0)
      }
      draw(from)
      const alone = memory.live
      memory.peak = alone
      for (let i = 0; i < 12; i++) {
        stage.prepare(to, m.isBlend(mode), 6, 1 / 60, from)
        await new Promise(resolve => setTimeout(resolve))
      }
      draw(from)
      // Nothing is left to build when the transition begins. A morph has its
      // second world. A fade has the terrain, and still only one world.
      assert.equal(!!stage.arriving, m.isBlend(mode))
      const held = memory.peak
      if (!m.isBlend(mode)) {
        assert.ok(cache.has(to))
        assert.equal(held, alone)
      }
      memory.peak = memory.live
      const track = new m.SlideTrack()
      let frame
      do {
        frame = track.advance(0.25, 0, from, { ...m.defaultSlides, mode, hold: 0, out: 1, in: 1 }, 1, to)
        stage.transition(frame)
        draw(frame.settings)
      } while (!frame.complete)
      assert.ok(held <= memory.peak, `${held} in the hold, ${memory.peak} in the transition`)
    } finally {
      stage.destroy()
      maps.destroy()
      target.destroy()
      delete cache.worker.build
      cache.cache.clear()
      Object.assign(cache, { compact, limit, bytes: 0 })
      if (Worker === undefined) delete globalThis.Worker
      else globalThis.Worker = Worker
    }
    assert.equal(memory.live, 0)
  })
}

// Count descriptor bytes, including mip chains and layers. The test excludes
// driver allocations, shader compilation, CPU scratch and compositor memory.
test('first-frame renderer requests stay under 85 MiB on iPhone and iPad', () => {
  const limits = new m.AutoFit(false, undefined, true, 'Apple', true).limits
  const budget = new m.DeviceBudget()
  budget.limits = limits
  const settings = budget.render(m.preset(0))
  const terrain = m.prepare(settings, false, undefined, true)
  assert.ok(terrain.solidCount > 0)
  assert.ok(terrain.vertices.length > terrain.solidCount * 8)
  assert.ok(terrain.terrain.face)
  assert.ok(terrain.field)
  for (const [w, h, dpr] of [[390, 844, 3], [1366, 1024, 2]]) {
    const device = deviceForAudit()
    let bytes = 0
    const buffer = device.createBuffer
    device.createBuffer = spec => {
      bytes += spec.size
      return buffer.call(device, spec)
    }
    const texture = device.createTexture
    device.createTexture = spec => {
      bytes += textureBytes(spec)
      return texture.call(device, spec)
    }
    const maps = m.atlas(device, 512)
    const frame = m.frameSize(settings, w, h, dpr, 8192, 1, limits.edge)
    const { width, height } = m.sceneSize(frame.width, frame.height, limits.renderScale)
    const target = device.createTexture({ size: [width, height], format: 'bgra8unorm' })
    const rig = new m.CameraRig()
    rig.frame(settings)
    rig.update(width / height, settings.fov, 0, settings)
    const sim = new m.Simulation()
    const renderer = new m.Renderer(device, target.format, maps, settings, undefined, false, false, terrain)
    sim.terrain = renderer.terrain
    renderer.render(target, rig, sim, settings, 0)
    assert.ok(bytes > 0 && bytes < 85 * 1024 ** 2, String(bytes))
    renderer.destroy()
    maps.destroy()
    target.destroy()
    assert.equal(device.log.live, 0)
  }
})

test('an oversized mobile worker result reaches the renderer once without regenerating it', async () => {
  const original = globalThis.Worker
  globalThis.Worker = class {}
  const cache = new m.LandscapeCache(16, true)
  const s = m.preset(0)
  const mesh = {
    vertices: new Float32Array(12), field: { values: new Float32Array(0) },
    architecture: { bounds: new Float32Array(0) }, terrain: { heights: new Float32Array(0) },
  }
  let built = 0
  cache.worker.build = async (_settings, miniature, compact) => {
    assert.equal(miniature, false)
    assert.equal(compact, true)
    built++
    return mesh
  }
  try {
    cache.prefetch(s)
    assert.equal(built, 0)
    await cache.opening(s)
    assert.ok(cache.has(s))
    assert.equal(cache.read(s), mesh)
    assert.equal(cache.has(s), false)
    assert.equal(cache.bytes, 0)
    assert.equal(built, 1)
  } finally {
    cache.dispose()
    if (original === undefined) delete globalThis.Worker
    else globalThis.Worker = original
  }
})

test('no phone, tablet or software adapter starts compiling before the app asks', async () => {
  const saved = ['navigator', 'screen', 'matchMedia', 'waterfallOpening'].map((key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)])
  const set = (key, value) => Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  const phone = { userAgent: 'Mobile/iPhone', platform: 'iPhone', maxTouchPoints: 5 }
  const tablet = { userAgent: 'Macintosh; Intel Mac OS X', platform: 'MacIntel', maxTouchPoints: 5 }
  const android = { userAgent: 'Mobile/Android', platform: 'Linux armv8l', maxTouchPoints: 5 }
  const desktop = { userAgent: 'Windows NT', platform: 'Win32', maxTouchPoints: 0 }
  try {
    for (const [client, info, width, height, coarse, expected] of [
      [phone, {}, 390, 844, true, 0],
      [tablet, {}, 1366, 1024, false, 0],
      [android, {}, 412, 915, true, 0],
      [desktop, { description: 'SwiftShader' }, 1920, 1080, false, 0],
      [desktop, {}, 1920, 1080, false, 1],
    ]) {
      set('navigator', client)
      set('screen', { width, height })
      set('matchMedia', (query) => ({ matches: query.includes('coarse') ? coarse : !coarse }))
      set('waterfallOpening', { graphics: Promise.resolve({ adapter: { info }, device: {} }) })
      let started = 0
      m.startPipelines(() => {
        started++
      })
      await m.takePipelines()
      assert.equal(started, expected, client.userAgent + ' ' + JSON.stringify(info))
    }
  } finally {
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor)
      else delete globalThis[key]
    }
  }
})

test('only the matching atlas can claim an early download, including a failed one', async t => {
  const original = new Map()
  const set = (name, value) => {
    original.set(name, Object.getOwnPropertyDescriptor(globalThis, name))
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value })
  }
  t.after(() => {
    for (const [name, descriptor] of original) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else delete globalThis[name]
    }
  })
  const adapter = { features: new Set(), limits: { maxTextureDimension2D: 8192 }, requestDevice: async () => ({}) }
  set('navigator', { gpu: { requestAdapter: async () => adapter } })
  set('waterfallOpening', undefined)
  set('Worker', undefined)
  set('location', { protocol: 'https:' })
  set('document', { baseURI: 'https://example.test/nested/', addEventListener() {} })
  const requests = []
  set('fetch', async (url, options) => {
    requests.push([url, options.priority])
    if (requests.length === 1) throw Error('Connection lost')
    return new Response('atlas')
  })
  m.startOpening('assets/start.webp')
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(m.takeStarter('assets/other.webp'), undefined)
  await assert.rejects(m.takeStarter('./assets/start.webp'), /Connection lost/)
  assert.equal(m.takeStarter('assets/start.webp'), undefined)
  m.startOpening('assets/start.webp')
  assert.equal(await (await m.takeStarter('./assets/start.webp')).text(), 'atlas')
  assert.equal(m.takeStarter('assets/start.webp'), undefined)
  assert.deepEqual(requests, Array(2).fill(['https://example.test/nested/assets/start.webp', 'low']))
})

test('a computer asks twice for its graphics before it gives up, and a phone once', async t => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  t.after(() => { if (before) Object.defineProperty(globalThis, 'navigator', before); else delete globalThis.navigator })
  const card = { features: new Set(), limits: { maxTextureDimension2D: 8192 }, requestDevice: async () => 'device' }
  let asked = 0
  const answer = (...answers) => {
    asked = 0
    const gpu = { requestAdapter: async () => answers[asked++] ?? null }
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu } })
  }
  answer(null, card)
  assert.deepEqual(await m.requestGraphics(false), { adapter: card, device: 'device' })
  assert.equal(asked, 2)
  answer(card)
  await m.requestGraphics(false)
  assert.equal(asked, 1)
  answer()
  await assert.rejects(m.requestGraphics(false), /WebGPU is unavailable/)
  assert.equal(asked, 2)
  answer(null, card)
  await assert.rejects(m.requestGraphics(true), /did not provide a graphics device/)
  assert.equal(asked, 1)
})

test('a stale desktop adapter gets one fresh request with its own limits', async t => {
  const before = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'navigator', before)
    else delete globalThis.navigator
  })
  const lost = new DOMException('A valid external Instance reference no longer exists.', 'OperationError')
  const stale = {
    features: new Set(), limits: { maxTextureDimension2D: 8192 },
    requestDevice: async () => { throw lost },
  }
  const fresh = {
    features: new Set(['timestamp-query']), limits: { maxTextureDimension2D: 32768 },
    requestDevice: async options => {
      assert.deepEqual(options, { requiredFeatures: ['timestamp-query'], requiredLimits: { maxTextureDimension2D: 16384 } })
      return 'fresh device'
    },
  }
  let cards = [stale, fresh]
  const gpu = { requestAdapter: async () => cards.shift() }
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu } })
  assert.deepEqual(await m.requestGraphics(false), { adapter: fresh, device: 'fresh device' })
  cards = [stale, { ...stale }, fresh]
  await assert.rejects(m.requestGraphics(false), lost)
  assert.deepEqual(cards, [fresh])
  cards = [{ ...stale, requestDevice: async () => { throw Error('invalid descriptor') } }, fresh]
  await assert.rejects(m.requestGraphics(false), /invalid descriptor/)
  assert.deepEqual(cards, [fresh])
})

test('eager and late desktop openings request the selected sheet and pool together before scenery', async () => {
  for (const eager of [true, false]) {
    const device = deviceForAudit(), first = m.preset(0)
    const maps = m.atlas(device, 512), format = 'bgra8unorm'
    const compile = device.createRenderPipelineAsync, requests = []
    device.createRenderPipelineAsync = spec => {
      requests.push(spec)
      return compile(spec)
    }
    const plan = eager ? m.startPlan(device, format, m.openingEffects) : undefined
    const create = m.Renderer.overlap(device, format, plan, first)
    // Both are already in flight before the renderer can consume its atlas.
    assert.deepEqual(requests.slice(0, 2).map(pass => pass.label), ['fallsFS', 'poolFS'])
    assert.equal(requests[0].depthStencil.depthWriteEnabled, true)
    const renderer = await create(maps, first)
    try {
      const sheets = requests.filter(pass => pass.label === 'fallsFS' && pass.depthStencil.depthWriteEnabled)
      assert.equal(sheets.length, 1, 'the later hint reuses the pending sheet')
      assert.equal(requests.filter(pass => pass.label === 'poolFS').length, 1)
    } finally {
      renderer.destroy()
      maps.destroy()
    }
  }
})

test('a cold cut starts water materials before new stone and fire, and a repeat needs no work', async () => {
  const device = deviceForAudit(), first = m.preset(0), format = 'bgra8unorm'
  const maps = m.atlas(device, 512)
  const plan = m.startPlan(device, format, m.openingEffects)
  const renderer = await m.Renderer.overlap(device, format, plan)(maps, first)
  const compile = device.createRenderPipelineAsync, labels = []
  device.createRenderPipelineAsync = spec => {
    labels.push(spec.label)
    return compile(spec)
  }
  try {
    const next = { ...first, sunBPower: 1, fire: true }
    const waiting = renderer.prefetch(next, 'cut')
    const pool = labels.indexOf('poolFS complete'), rock = labels.indexOf('rockFS complete')
    assert.equal(labels[0], 'fallsFS complete')
    assert.ok(pool > 0 && rock > pool && labels.indexOf('flameFS') > rock, labels.join(', '))
    const count = labels.length
    await Promise.all([waiting, renderer.prefetch(next, 'cut')])
    assert.equal(renderer.prefetch(next, 'cut'), undefined)
    assert.equal(labels.length, count)
  } finally {
    renderer.destroy()
    maps.destroy()
  }
})
