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
      const [x, y, layers = 1] = spec.size
      const bpp = { rgba8unorm: 4, bgra8unorm: 4, depth32float: 4, rgba16float: 8 }[spec.format]
      assert.ok(bpp, spec.format)
      for (let i = 0; i < (spec.mipLevelCount ?? 1); i++) {
        bytes += Math.max(1, x >> i) * Math.max(1, y >> i) * layers * bpp * (spec.sampleCount ?? 1)
      }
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
