import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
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
const { Lab, CascadeLab, GraphicsWatch, Crossfader, TourPlayer, preset, presets, page } = await import(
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

async function running(t, lab = new Lab()) {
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
  await lab.start(canvas)
  assert.equal(page.timers.size, 0, 'the graphics acquisition deadline ends before drawing')
  await frame()
  assert.ok(lab.ready, errors.join())
  return { lab, devices, pictures, changes, errors, frame, timer }
}

test('capture keeps recording behind the library and fits replay to its initial aspect', async t => {
  const { lab, devices, frame, errors } = await running(t)
  const device = devices[0]
  const output = device.createTexture({ size: [640, 360], format: 'bgra8unorm' })
  let presented = 0
  const context = {
    configure() {}, unconfigure() { output.destroy() },
    getCurrentTexture() { presented++; return output },
  }
  page.document.createElement = () => ({ getContext: () => context })
  const feed = lab.recordPicture(lab.canvas)
  delete page.document.createElement
  lab.sim.paused = false
  lab.obscured = () => true
  lab.recordSize = { width: 640, height: 360 }
  const start = lab.sim.time
  await frame()
  assert.ok(lab.sim.time > start)
  assert.equal(presented, 1)
  // Unlike fixed-size video export, replay lets the live surface rotate.
  lab.recordSize = undefined
  Object.assign(lab.canvas, { clientWidth: 360, clientHeight: 640 })
  device.output.destroy()
  device.output = device.createTexture({ size: [360, 640], format: 'bgra8unorm' })
  lab.invalidate()
  await frame()
  assert.deepEqual(errors, [])
  assert.equal(presented, 2)
  assert.deepEqual([lab.canvas.width, lab.canvas.height], [360, 640])
  assert.deepEqual([feed.canvas.width, feed.canvas.height], [640, 360])
  const { pipeline } = lab.recordingFeed.display.connection
  assert.equal(pipeline.fragment.constants.targetAspect, 640 / 360)
  feed.close()
  const last = lab.sim.time
  await frame()
  assert.equal(lab.sim.time, last)
})

test('capture from Photo saves the held frame before the next running cue or orbit', async t => {
  const { lab, frame, errors } = await running(t)
  lab.sim.paused = false
  lab.camera.auto = true
  await frame()
  assert.equal(lab.beginPhoto(), undefined)
  const frozen = lab.photoFrame
  const held = JSON.parse(lab.json())
  await frame(150)
  lab.endPhoto()
  const result = lab.snapshot(false, frozen)
  const capture = lab.capture
  let saved, cues = 0
  lab.beforeRender = () => { cues++ }
  capture.encode = (_, scene) => {
    saved = JSON.parse(scene())
    capture.cancel('Inspected PNG metadata')
  }
  await frame(50)
  assert.deepEqual(errors, [])
  assert.ok(saved)
  assert.equal(await result, 'Inspected PNG metadata')
  assert.deepEqual(saved.camera, held.camera)
  assert.equal(saved.physics.time, held.physics.time)
  assert.equal(saved.physics.signalTime, held.physics.signalTime)
  assert.equal(cues, 0)
  await frame()
  assert.equal(cues, 1)
  assert.ok(lab.sim.time > held.physics.time)
})

test('a held photo is saved with its own scene or not at all once the scene changes', async t => {
  const { lab, frame, errors } = await running(t)
  lab.settings = { ...lab.settings, flow: 4.3 }
  lab.sim.paused = false
  await frame()
  const other = JSON.parse(lab.json())
  other.settings.flow = 9.1
  other.physics.time = other.physics.signalTime = 0
  const changes = {
    load: () => lab.applyScene(JSON.stringify(other)),
    clear: () => lab.clear(),
    // While paused, none of these moves a clock.
    drop: () => lab.sim.skip(new Vector3(0, 1, 0), new Vector3(1, 0, 0), lab.settings),
    fire: () => { lab.sim.hearth.wet = lab.sim.hearth.wet ? 0 : .5 },
    orbit: () => { lab.camera.yaw += .2 },
    mix: () => lab.fade(new Crossfader({ index: 0, settings: lab.settings }, 4).frame()),
    edit: () => { lab.settings = { ...lab.settings, flow: 7 } },
  }
  for (const [name, change] of Object.entries(changes)) for (const held of [true, false]) {
    lab.sim.paused = false
    lab.controlFrame.update(new Map([['flow', .25]]))
    await frame()
    await frame()
    lab.sim.paused = true
    assert.equal(lab.beginPhoto(), undefined, name)
    const frozen = lab.photoFrame, { flow } = lab.live, authored = lab.settings.flow
    assert.notEqual(flow, authored)
    // The dialog lets go of the held control.
    lab.controlFrame.update(new Map())
    if (held) change()
    lab.endPhoto()
    let shown
    const render = lab.stage.draw
    lab.stage.draw = function(...args) { shown ??= args[1].flow; return render.apply(this, args) }
    const result = lab.snapshot(false, frozen), { capture } = lab
    if (!held) change()
    let saved, drawn
    capture.encode = (_, scene) => {
      saved = JSON.parse(scene())
      drawn = lab.sim.time
      capture.cancel('Inspected PNG metadata')
    }
    await frame()
    const message = await result
    if (name === 'edit') {
      assert.equal(message, 'Inspected PNG metadata')
      assert.equal(shown, flow, 'the picture is from before the edit and has the held control')
      assert.equal(saved.settings.flow, authored, 'its scene is from before the edit')
      assert.equal(saved.physics.time, drawn)
    } else {
      assert.match(message, /scene changed/, name)
      assert.equal(saved, undefined)
    }
    assert.equal(lab.capture, undefined)
    lab.stage.draw = render
  }
  assert.deepEqual(errors, [])
})

test('Print keeps its picture and scene together when the scene changes behind the dialog', async t => {
  const { lab, devices, frame, errors } = await running(t)
  Object.assign(devices[0].limits, { maxTextureDimension2D: 8192, maxStorageBufferBindingSize: 1 << 27, maxBufferSize: 1 << 28 })
  lab.settings = { ...lab.settings, flow: 4.3 }
  lab.sim.paused = true
  await frame()
  const other = JSON.parse(lab.json())
  other.settings.flow = 9.1
  const shot = [{ edge: 0, samples: 2, budget: 'Normal' }, 'Current', () => {}]
  assert.equal(lab.beginPhoto(), undefined)
  // Stop at the first progress report. Which scene goes with the file is known by then.
  const asked = []
  lab.photoFrame = new Proxy(lab.photoFrame, { get: (from, key) => { asked.push(key); return from[key] } })
  lab.settings = { ...lab.settings, flow: 7 }
  const edited = lab.expose(shot[0], shot[1], () => lab.cancelPhoto())
  await assert.rejects(edited, { name: 'AbortError' })
  assert.ok(asked.includes('json') && asked.includes('settings'), 'both come from the held frame')
  lab.applyScene(JSON.stringify(other))
  await assert.rejects(lab.expose(...shot), /scene changed/)
  assert.equal(lab.exposure, undefined)
  lab.endPhoto()
  assert.deepEqual(errors, [])
})

test('the runtime still takes a picture with held controls, as before Photo froze its own', async t => {
  const { lab, frame, errors } = await running(t)
  lab.sim.paused = true
  const authored = lab.settings.flow
  lab.controlFrame.update(new Map([['flow', .25]]))
  lab.invalidate()
  await frame()
  const { flow } = lab.live
  assert.notEqual(flow, authored)
  assert.equal(lab.beginPhoto(), undefined)
  const controls = lab.photoControls
  lab.controlFrame.update(new Map())
  lab.endPhoto()
  assert.equal(lab.photoControls, undefined)
  const result = lab.snapshot(false, controls), { capture } = lab
  let drawn
  const render = lab.stage.draw
  lab.stage.draw = function(...args) { drawn ??= args.find(value => value?.flow !== undefined)?.flow; return render.apply(this, args) }
  capture.encode = () => capture.cancel('Inspected controls')
  await frame()
  assert.equal(await result, 'Inspected controls')
  assert.equal(drawn, flow)
  assert.deepEqual(errors, [])
  await frame()
  assert.equal(lab.beginPhoto(), undefined)
  assert.equal(lab.photoControls, undefined)
  lab.endPhoto()
})

test('capture from Photo keeps both solved cameras of a visible Match blend', async t => {
  const { lab, frame, errors } = await running(t)
  const mix = new Crossfader({ index: 0, settings: lab.settings }, 4)
  Object.assign(mix.shape, { matchStrength: 50, matchX: 72, matchY: 35 })
  mix.mode = 'Match'
  lab.crossfader = mix
  mix.seek(.5)
  lab.fade(mix.frame())
  lab.sim.paused = true
  lab.invalidate()
  await frame()
  await frame()
  const { stage } = lab
  assert.equal(stage.blend.mode, 'Match')
  const view = () => [lab.camera.vp.toArray(), stage.arriving.camera.vp.toArray(), stage.matchLevel]
  assert.equal(lab.beginPhoto(), undefined)
  const frozen = lab.photoFrame, before = view()
  lab.endPhoto()
  const result = lab.snapshot(false, frozen)
  const { capture } = lab
  let saved
  capture.encode = () => {
    saved = view()
    capture.cancel('Inspected cameras')
  }
  await frame(50)
  assert.deepEqual(errors, [])
  assert.equal(await result, 'Inspected cameras')
  assert.deepEqual(saved, before)
  assert.equal(stage.held, false)
})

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

test('a stalled first graphics request offers a retry and retires a late device', async t => {
  const lab = new Lab(), errors = [], loading = []
  const request = page.request
  t.after(() => {
    page.request = request
    lab.dispose()
  })
  let finish
  page.request = () => new Promise(resolve => { finish = resolve })
  lab.onLoading = step => loading.push(step)
  lab.onError = message => errors.push(message)
  const start = lab.start({ getContext: () => assert.fail('a late device must never reach the canvas') })
  await settle()
  assert.deepEqual(loading, [2])
  assert.equal(page.timers.size, 1)
  const [[id, timer]] = page.timers
  assert.equal(timer.ms, 30_000)
  page.timers.delete(id)
  timer.run()
  await start
  assert.match(errors[0], /WebGPU did not respond/)
  const late = device()
  finish(late)
  await settle()
  assert.ok(late.destroyed)
  assert.deepEqual([lab.ready, lab.hasDevice, errors.length, page.frames.size, page.timers.size], [false, false, 1, 0, 0])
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
