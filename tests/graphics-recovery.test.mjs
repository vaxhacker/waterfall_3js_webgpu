import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceForAudit } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

// Exercise the actual Lab, stage, renderer, fences and device acquisition.
// The browser supplies the clock, canvas and images. Never sleep for a timeout.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { Lab } from './src/lab'
      export { startPlan, openingEffects } from './src/gpu/pipelines'
      export { CascadeLab } from './src/main'
      export { GraphicsWatch } from './src/gpu/graphics-watch'
      export { Crossfader } from './src/sim/crossfader'
      export { TourPlayer } from './src/sim/tours'
      export { preset, presets } from './src/sim/settings'
      export const page = window
    `,
  },
  banner: {
    js: `
      const frameCalls = new Map(), timers = new Map()
      let fakeClockId = 0
      const window = Object.assign(new EventTarget(), {
        frames: frameCalls, timers, now: 1000, devicePixelRatio: 1,
        setTimeout: (run, ms) => { timers.set(++fakeClockId, { run, ms }); return fakeClockId },
      })
      const addEventListener = window.addEventListener.bind(window)
      const customElements = { define() {} }
      const clearTimeout = id => timers.delete(id)
      const requestAnimationFrame = run => { frameCalls.set(++fakeClockId, run); return fakeClockId }
      const cancelAnimationFrame = id => frameCalls.delete(id)
      const performance = { now: () => window.now, mark() {}, clearMarks() {} }
      const document = window.document = Object.assign(new EventTarget(), { hidden: false, querySelector: () => null })
      const navigator = { gpu: {
        requestAdapter: async () => ({
          features: new Set(), limits: { maxTextureDimension2D: 8192 },
          info: window.adapterInfo,
          requestDevice: () => window.request(),
        }),
        getPreferredCanvasFormat: () => 'bgra8unorm',
      } }
      const screen = { width: 1280, height: 720 }
      const matchMedia = () => new EventTarget()
      class ResizeObserver { observe() {} disconnect() {} }
      const location = { href: 'https://waterfall.test/', protocol: 'https:' }
      const localStorage = { getItem: () => null, setItem: () => { window.stored = true } }
    `,
  },
  plugins: [{
    name: 'local-atlas',
    setup(app) {
      app.onResolve({ filter: /^@waterfallsim\/studio\/graphics\/materials$/ }, ({ path }) => ({ path, namespace: 'images' }))
      app.onLoad({ filter: /./, namespace: 'images' }, () => ({
        resolveDir: process.cwd(),
        contents: `
          import { atlas } from './src/gpu/materials'
          export { needsCliffMap, streamedMaps } from './src/gpu/materials'
          export const loadRock = async (device, redraw, side) => atlas(device, side)
        `,
      }))
    },
  }],
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'binary', '.css': 'empty', '.wgsl': 'text', '.webp': 'empty' },
})
const { Lab, startPlan, openingEffects, CascadeLab, GraphicsWatch, Crossfader, TourPlayer, preset, presets, page } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].text + '\n//# sourceURL=graphics-recovery.mjs').toString('base64')
)
const settle = () => new Promise(setImmediate)

function device() {
  const gpu = deviceForAudit()
  gpu.limits = { maxTextureDimension2D: 8192 }
  gpu.lost = new Promise(resolve => { gpu.lose = () => resolve({ message: 'Device reset' }) })
  gpu.addEventListener = (type, callback) => { gpu[type] = callback }
  gpu.destroy = () => {
    gpu.output?.destroy()
    gpu.destroyed = true
    gpu.lose()
  }
  return gpu
}

async function running(t, lab = new Lab(), beforeStart) {
  const devices = [], errors = [], changes = [], pictures = []
  let active
  const context = {
    configure({ device }) {
      active = device
      active.output = active.createTexture({ format: 'bgra8unorm', size: [640, 360] })
    },
    getCurrentTexture: () => active.output,
  }
  const canvas = { width: 640, height: 360, clientWidth: 640, clientHeight: 360, style: {}, getContext: () => context }
  page.document.hidden = false
  page.request = () => {
    const gpu = device()
    devices.push(gpu)
    return gpu
  }
  lab.settings = { ...preset(0), flow: 4.25 }
  lab.onRecovery = attempt => changes.push(attempt)
  lab.onError = error => errors.push(error)
  lab.onDrawn = () => pictures.push(active)
  const frame = async (ms = 40) => {
    assert.equal(page.frames.size, 1)
    const [[id, draw]] = page.frames
    page.frames.delete(id)
    page.now += ms
    draw(page.now)
    await settle()
  }
  const timer = async ms => {
    assert.equal(page.timers.size, 1)
    const [[id, job]] = page.timers
    assert.equal(job.ms, ms)
    page.timers.delete(id)
    page.now += ms
    job.run()
    await settle()
  }
  t.after(async () => {
    if (!lab.disposed) lab.dispose()
    await settle()
    assert.deepEqual([page.frames.size, page.timers.size, !!page.stored], [0, 0, false])
    for (const gpu of devices) assert.equal(gpu.log.live, 0)
  })
  beforeStart?.(context)
  await lab.start(canvas)
  await frame()
  assert.ok(lab.ready, errors.join())
  return { lab, devices, pictures, changes, errors, frame, timer }
}

for (const firefox of [true, false]) {
  test(`the hosted editor configures its canvas ${firefox ? 'after' : 'before'} terrain on ${firefox ? 'Firefox' : 'Chrome'}`, async t => {
    const lab = new Lab()
    const order = []
    lab.onLoading = step => { if (step === 5) order.push('terrain') }
    const { pictures, devices } = await running(t, lab, context => {
      const gpu = page.request()
      const early = {
        graphics: Promise.resolve({ device: gpu, adapter: { info: {} } }),
        pipelines: Promise.resolve(startPlan(gpu, 'bgra8unorm', openingEffects)),
      }
      for (const [name, value] of Object.entries({
        waterfallOpening: early, navigator: { userAgent: firefox ? 'Firefox/162.0' : 'Chrome/145.0' },
      })) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, name)
        Object.defineProperty(globalThis, name, { value, configurable: true })
        t.after(() => {
          if (previous) Object.defineProperty(globalThis, name, previous)
          else delete globalThis[name]
        })
      }
      const configure = context.configure
      context.configure = spec => {
        order.push('configure')
        configure(spec)
      }
      context.getConfiguration = () => ({ toneMapping: { mode: 'standard' } })
    })
    assert.deepEqual(order, firefox ? ['terrain', 'configure'] : ['configure', 'terrain'])
    assert.equal(lab.canExtend, true)
    assert.deepEqual(pictures, [devices[0]])
  })
}

test('lost graphics in a hidden stream keep both sides of a mix and ignore the old device', async t => {
  const { lab, devices, changes, pictures, frame, timer, errors } = await running(t)
  const first = devices[0]
  const mix = new Crossfader({ index: 0, settings: lab.settings }, 4)
  lab.crossfader = mix
  mix.seek(.42)
  lab.fade(mix.frame())
  lab.sim.paused = true
  lab.invalidate()
  await frame()
  const { sim, camera, audio, settings } = lab, other = lab.stage.arriving.sim
  // The two stages can survive while their private histories are lost.
  // Use different values on each side so a swap would also show up.
  const coat = { ...settings, mossKind: 'Cushion', mossSpeed: 2, mossSpread: 22 }
  const decks = [sim, other]
  for (const [index, deck] of decks.entries()) {
    deck.mossGrowth.restore(8 + index, coat)
    deck.floodMemory.restore(Float32Array.from(deck.floodMemory.bands, (_, i) => (i + index + 1) / 100))
  }
  const histories = () => decks.map(deck => [deck.mossGrowth.snapshot(coat, deck.time), deck.floodMemory.snapshot()])
  const expected = histories()
  assert.deepEqual(expected.map(([growth]) => growth), [8, 9])
  assert.notDeepEqual(expected[0][1], expected[1][1])
  const time = sim.time, before = pictures.length
  let reject
  first.queue.onSubmittedWorkDone = () => new Promise((_, fail) => { reject = fail })
  lab.submitted(first, page.now)
  page.document.hidden = true
  first.lose()
  await settle()
  first.uncapturederror({ error: Error('From the same loss') })
  lab.drawHidden()
  assert.deepEqual([lab.ready, lab.recovering, page.frames.size, changes], [false, true, 0, [1]])
  assert.equal(first.log.live, 0)
  await timer(250)
  // The second deck may still be compiling. Only the stream clock ticks.
  for (let i = 0; i < 10 && lab.recovering; i++) {
    page.now += 50
    lab.drawHidden()
    await settle()
  }
  assert.deepEqual([lab.ready, lab.recovering, changes, errors], [true, false, [1, 0], []])
  assert.equal(pictures.length, before, 'the replacement must finish a frame before it goes on air')
  assert.deepEqual(histories(), expected)
  reject(Error('Old frame failed'))
  first.uncapturederror({ error: Error('Old pipeline failed') })
  page.now += 50
  lab.drawHidden()
  await settle()
  assert.equal(pictures.at(-1), devices[1])
  assert.equal(lab.sim, sim)
  assert.equal(lab.camera, camera)
  assert.equal(lab.sim.time, time)
  assert.equal(lab.settings, settings)
  assert.equal(lab.audio, audio)
  assert.equal(lab.stage.arriving.sim, other)
  assert.equal(lab.stage.progress, .42)
  assert.deepEqual(histories(), expected)
  assert.deepEqual([lab.pacer.pending, changes, errors, devices.length], [0, [1, 0], [], 2])
})

test('a paused video wipe rebuilds both pictures and its switcher on the replacement device', async t => {
  const { lab, devices, frame, timer, errors, changes, pictures } = await running(t)
  const mix = new Crossfader({ index: 0, settings: lab.settings }, 4)
  lab.crossfader = mix
  mix.switchTo({ name: 'Page peel' })
  mix.seek(.42)
  lab.fade(mix.frame())
  lab.sim.paused = true
  lab.stage.liveBlackout = .36
  lab.invalidate()
  await frame()
  const { sim, stage } = lab, other = stage.arriving.sim
  const switched = gpu => gpu.log.draws.some(([vertex, fragment]) => vertex === 'deskVS' && fragment === 'deskFS')
  const first = devices[0]
  assert.ok(switched(first))
  first.lose()
  await settle()
  assert.equal(first.log.live, 0)
  await timer(250)
  for (let i = 0; i < 10 && lab.recovering; i++) await frame()
  await frame()
  assert.deepEqual([changes, errors], [[1, 0], []])
  assert.equal(pictures.at(-1), devices[1])
  assert.equal(lab.sim, sim)
  assert.equal(stage.arriving.sim, other)
  assert.equal(stage.progress, .42)
  assert.equal(stage.liveBlackout, .36)
  assert.ok(switched(devices[1]))
})

test('a hidden tour keeps its transition, both simulations and its clock across a device reset', async t => {
  const shell = new CascadeLab()
  shell.renderRoot = { querySelector: () => ({ focus() {} }), querySelectorAll: () => [] }
  const { lab, devices, changes, frame, timer, errors } = await running(t, shell.lab)
  shell.canvas = lab.canvas
  shell.broadcast.state = 'live'
  const cues = [0, 4].map(index => ({ scene: presets[index].name, mode: 'Soft morph', hold: 1, out: .5, in: .5 }))
  const tour = new TourPlayer({ name: 'On the air', loop: true, cues })
  shell.tour = tour
  lab.beforeRender = shell.advanceTour
  for (let i = 0; i < 30 && !(lab.stage.progress > .2); i++) await frame(100)
  assert.ok(lab.stage.blending)
  const { progress } = lab.stage, { sim } = lab, other = lab.stage.arriving.sim, remaining = tour.remaining
  page.document.hidden = true
  devices[0].lose()
  await settle()
  page.now += 20_000
  await timer(250)
  assert.equal(lab.sim, sim)
  assert.equal(lab.stage.arriving.sim, other)
  assert.equal(lab.stage.progress, progress)
  assert.equal(tour.remaining, remaining)
  for (let i = 0; i < 30 && tour.position === 0; i++) {
    page.now += 50
    lab.drawHidden()
    await settle()
  }
  assert.deepEqual([changes, errors, tour.position, lab.index], [[1, 0], [], 1, 4])
  assert.equal(lab.sim, other)
  assert.equal(shell.tour, tour)
})

test('a stalled queue triggers one restart, a hung replacement times out and a late device is retired', async t => {
  const { lab, devices, changes, errors, frame, timer } = await running(t)
  const first = devices[0]
  first.queue.onSubmittedWorkDone = () => new Promise(() => {})
  await frame()
  await frame(60_000)
  assert.deepEqual(changes, [], 'one long sleep is not a hung device')
  for (let i = 0; i < 14; i++) await frame(1000)
  assert.deepEqual(changes, [1])
  const request = page.request
  let late
  page.request = () => new Promise(resolve => { late = resolve })
  await timer(250)
  await timer(30_000)
  page.request = request
  await timer(1500)
  const replacement = lab.device
  const old = request()
  late(old)
  await settle()
  assert.ok(old.destroyed)
  assert.equal(lab.device, replacement)
  assert.equal(lab.budget.limits.edge, 640)
  assert.equal(lab.maps.width, 512)
  assert.ok(lab.ready)
  replacement.lose()
  await settle()
  assert.deepEqual(changes, [1, 2, 0])
  assert.deepEqual(errors, ['Graphics device lost. Device reset'])
  assert.deepEqual([lab.ready, lab.recovering, lab.hasDevice], [false, false, true])
  assert.deepEqual([page.frames.size, page.timers.size], [0, 0])
})

test('a thrown frame recovers, and closing the lab during a second restart cancels it', async t => {
  const { lab, errors, changes, frame, timer, devices } = await running(t)
  lab.beforeRender = () => { throw Error('Frame failed') }
  await frame()
  lab.beforeRender = () => {}
  await timer(250)
  devices[1].uncapturederror({ error: Error('Broken shader') })
  lab.dispose()
  await settle()
  assert.deepEqual([devices.length, changes, errors], [2, [1, 0, 2], []])
})

test('a Vulkan import error followed by device loss costs one restart even hours into playback', async t => {
  const { lab, devices, changes, errors, frame, timer, pictures } = await running(t)
  const { sim, camera, canvas } = lab
  lab.recordSize = { width: 1280, height: 720 }
  for (let pass = 1; pass <= 5; pass++) {
    await frame(4_109_934)
    const old = devices.at(-1), before = pictures.length
    old.uncapturederror({ error: Error('Importing a semaphore with an invalid handle.\n    at ImportSemaphore') })
    old.lose()
    await settle()
    assert.equal(old.log.live, 0)
    await timer(250)
    assert.deepEqual(errors, [])
    assert.equal(devices.length, pass + 1)
    assert.deepEqual(changes.slice(-2), [1, 0])
    assert.equal(pictures.length, before)
    await frame()
    assert.equal(pictures.at(-1), devices.at(-1))
    assert.equal(lab.sim, sim)
    assert.equal(lab.camera, camera)
    assert.equal(lab.canvas, canvas)
    assert.deepEqual([canvas.width, canvas.height], [1280, 720])
  }
  assert.equal(changes.length, 10)
})

test('the second request waits for a new GPU process', async t => {
  const { lab, devices, changes, errors, frame, timer, pictures } = await running(t)
  const request = page.request, start = page.now, attempts = []
  // Chrome needed 2.88 seconds to restart the GPU process.
  page.request = () => {
    attempts.push(page.now - start)
    if (page.now - start < 3000) throw Error('GPU service restarting')
    return request()
  }
  devices[0].uncapturederror({ error: Error('Importing memory with an invalid handle.') })
  devices[0].lose()
  await settle()
  await timer(250)
  assert.deepEqual(changes, [1, 2])
  const [{ ms }] = page.timers.values()
  await timer(ms)
  assert.deepEqual(errors, [])
  assert.deepEqual(changes, [1, 2, 0])
  assert.equal(lab.ready, true)
  assert.deepEqual(attempts, [250, 5000])
  await frame()
  assert.equal(pictures.at(-1), devices[1])
})

test('a software replacement recalculates Auto fit before allocating textures', async t => {
  const { lab, devices, timer, errors } = await running(t)
  assert.equal(lab.fit.software, false)
  t.after(() => { page.adapterInfo = undefined })
  page.adapterInfo = { isFallbackAdapter: true, description: 'llvmpipe' }
  devices[0].lose()
  await settle()
  await timer(250)
  assert.deepEqual(errors, [])
  assert.ok(lab.ready && lab.pacer.software)
  assert.ok(lab.fit.software && lab.fit.level <= 1)
  assert.deepEqual(lab.budget.limits, lab.fit.limits)
  assert.ok(lab.maps.width <= 1024)
})

test('a minute of working graphics earns a new restart budget, an idle queue never stalls', () => {
  const watch = new GraphicsWatch()
  assert.equal(watch.retry(), 1)
  for (let t = 0; t < 120_000; t += 500) assert.equal(watch.stalled(t, false), false)
  watch.completed(120_000)
  watch.completed(179_999)
  assert.equal(watch.retry(), 2)
  watch.completed(180_000)
  watch.completed(240_000)
  assert.equal(watch.retry(), 1)
  for (let i = 1; i < 180; i++) assert.equal(watch.stalled(240_000 + i * 1000, true, true), false)
  assert.equal(watch.stalled(420_000, true, true), true)
})

if (process.env.CASCADE_DAWN) test('a destroyed WebGPU device is replaced and the new one renders pixels', async t => {
  const { gpu, globals } = nativeGpu(process.platform === 'linux' ? ['backend=vulkan'] : [])
  page.adapterInfo = (await gpu.requestAdapter()).info
  const previous = {}
  for (const key of ['GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage', 'GPUMapMode']) {
    previous[key] = globalThis[key]
    globalThis[key] = globals[key]
  }
  const lab = new Lab(), errors = [], changes = []
  const width = 256, height = 144
  let output
  const context = {
    configure({ device, format, usage }) { output = device.createTexture({ size: [width, height], format, usage }) },
    getCurrentTexture: () => output,
  }
  t.after(async () => {
    const lost = lab.device?.lost
    lab.dispose()
    await lost
    Object.assign(globalThis, previous)
  })
  page.request = async () => {
    const adapter = await gpu.requestAdapter()
    const device = await adapter.requestDevice()
    device.addEventListener('uncapturederror', event => errors.push(event.error.message))
    return device
  }
  page.document.hidden = true
  lab.onError = message => errors.push(message)
  lab.onRecovery = attempt => changes.push(attempt)
  lab.settings = { ...preset(0), quality: 'Low', shadows: false }
  await lab.start({ width, height, clientWidth: width, clientHeight: height, getContext: () => context })
  assert.deepEqual(errors, [])
  page.now += 40
  lab.advance(page.now)
  const first = lab.device, sim = lab.sim
  await first.queue.onSubmittedWorkDone()
  assert.ok(lab.ready)
  first.destroy()
  await first.lost
  await settle()
  assert.deepEqual(changes, [1])
  const [[id, job]] = page.timers
  page.timers.delete(id)
  job.run()
  // The browser clock above is manual. A software Vulkan implementation
  // may spend several minutes compiling and running its first real frame.
  const start = performance.now()
  while (!lab.ready && !errors.length && changes.length === 1 && performance.now() - start < 600_000)
    await new Promise(resolve => setTimeout(resolve, 50))
  assert.deepEqual(errors, [])
  assert.deepEqual(changes, [1, 0])
  assert.notEqual(lab.device, first)
  assert.equal(lab.sim, sim)
  const device = lab.device
  page.now += 50
  lab.drawHidden()
  const buffer = device.createBuffer({ size: width * height * 4, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
  const encoder = device.createCommandEncoder()
  encoder.copyTextureToBuffer({ texture: output }, { buffer, bytesPerRow: width * 4 }, [width, height])
  device.queue.submit([encoder.finish()])
  await buffer.mapAsync(GPUMapMode.READ)
  const pixels = new Uint32Array(buffer.getMappedRange())
  assert.ok(new Set(pixels).size > 100, 'the restored picture has detail')
  buffer.unmap()
  buffer.destroy()
  assert.deepEqual(errors, [])
})
