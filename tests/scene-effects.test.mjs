// The whole app on a device that only keeps a list. A pipeline that is made inside a frame stops every picture
// until it has compiled, which takes seconds for some. So each way to another scene has to compile all of its
// effects beside the pictures of the scene on screen, including those that only a blend of the two draws.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceForAudit } from './gpu-commands.mjs'

const swaps = {
  '@waterfallsim/studio/graphics/first-device': `export * from './src/gpu/first-device'
    export const takeGraphics = async () => ({ adapter: {}, device: globalThis.effects.device })
    export const takePipelines = async () => {}
    export const handheldScreen = () => false
    export const softwareAdapter = () => false`,
  '@waterfallsim/studio/graphics/materials': `export * from './src/gpu/materials'
    export const loadRock = async () => globalThis.effects.maps`,
  '@waterfallsim/studio/graphics/field': `export * from './src/gpu/field'
    export const loadScans = async () => {}`,
}
const { outputFiles } = await build({
  plugins: [{
    name: 'start',
    setup(app) {
      app.onResolve({ filter: /^@waterfallsim\/studio\/graphics\// }, ({ path, importer }) => importer.endsWith('/src/lab.ts') && swaps[path] ? { path, namespace: 'start' } : undefined)
      app.onLoad({ filter: /./, namespace: 'start' }, ({ path }) => ({ contents: swaps[path], resolveDir: process.cwd(), loader: 'ts' }))
    },
  }],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { CascadeLab } from './src/main'
      export { landscapes } from './src/gpu/cache'
      export { prepare } from './src/gpu/preparation'
      export { preset, presets } from './src/sim/settings'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'binary', '.css': 'empty', '.wgsl': 'text', '.webp': 'empty' },
  banner: {
    js: `
      const window = Object.assign(new EventTarget(), { devicePixelRatio: 1, innerWidth: 640, innerHeight: 360, setTimeout: () => 1 })
      const requestAnimationFrame = () => 1, cancelAnimationFrame = () => {}
      const ResizeObserver = class { observe() {} disconnect() {} }
      const GPUTextureUsage = {}
      const navigator = { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } }
      const matchMedia = () => ({ matches: false, addEventListener() {} })
      const document = Object.assign(new EventTarget(), { hidden: false, querySelector: () => null })
      const customElements = { define() {} }
      const Worker = class {}
      const location = { protocol: 'file:', href: 'file:///index.html', hash: '' }
    `,
  },
})
const { CascadeLab, landscapes, prepare, preset, presets } = await import(
  'data:text/javascript;base64,' + Buffer.from(`${outputFiles[0].text}\n//# sourceURL=effects-app.mjs`).toString('base64')
)
const scene = (name) => {
  const index = presets.findIndex((item) => item.name === name)
  assert.ok(index >= 0, name)
  return index
}
const plain = scene('Golden Hour'), beat = () => new Promise(setImmediate)
landscapes.worker.build = async (settings) => prepare(settings, false, undefined, false)

/** The app after its start with a plain scene. Each effect then takes `rounds` pictures. One in `broken` never compiles. */
async function started(from = plain) {
  const device = deviceForAudit(), late = [], ahead = [], jobs = [], broken = new Set()
  let inside = false, now = performance.now()
  const name = (spec) => spec.label ?? spec.fragment?.entryPoint ?? spec.vertex?.entryPoint ?? spec.compute?.entryPoint
  for (const [sync, async] of [['createRenderPipeline', 'createRenderPipelineAsync'], ['createComputePipeline', 'createComputePipelineAsync']]) {
    const make = device[sync]
    device[sync] = (spec) => {
      if (inside) late.push(name(spec))
      return make(spec)
    }
    device[async] = (spec) => {
      ahead.push(name(spec))
      return new Promise((done, fail) => jobs.push(() => broken.has(name(spec)) ? fail(Error(name(spec))) : done(make(spec))))
    }
  }
  Object.assign(device, { limits: { maxTextureDimension2D: 16384 }, features: new Set(), lost: new Promise(() => {}), addEventListener() {} })
  device.queue.onSubmittedWorkDone = async () => {}
  const output = device.createTexture({ size: [640, 360], format: 'bgra8unorm' }), maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const shell = new CascadeLab(), { lab } = shell, said = []
  Object.assign(shell, { requestUpdate() {}, renderRoot: { querySelector: () => ({ focus() {} }), querySelectorAll: () => [] }, style: { setProperty() {}, getPropertyValue() {} } })
  shell.hint = (text, kind) => { if (kind) said.push(text) }
  shell.canvas = { width: 640, height: 360, clientWidth: 640, clientHeight: 360, style: {}, focus() {}, getContext: () => ({ configure() {}, getCurrentTexture: () => output }) }
  Object.assign(lab, { beforeRender: shell.advanceTour, onError: assert.fail, index: from, settings: { ...preset(from), quality: 'Low' } })
  lab.pacer.allow = () => true
  lab.lookAhead = lab.suggestedScene = () => undefined
  lab.camera.frame(lab.settings)
  globalThis.effects = { device, maps }
  landscapes.cache.clear()
  void lab.start(shell.canvas)
  while (!lab.renderer) { for (const job of jobs.splice(0)) job(); await beat() }
  const app = {
    shell, lab, device, late, ahead, jobs, broken, said,
    /** One picture, and some of the effects that wait. */
    async frame(done = Infinity) {
      now += 17
      inside = true
      try { lab.advance(now) } finally { inside = false }
      for (const job of jobs.splice(0, done)) job()
      await beat()
    },
    async until(done, about, frames = 900) {
      for (let i = 0; i < frames; i++) { if (done()) return i; await app.frame() }
      assert.fail(`${about} never came`)
    },
    end() { lab.stage.destroy(); landscapes.shaders = () => undefined; delete globalThis.effects },
  }
  for (let i = 0; i < 6; i++) await app.frame()
  assert.ok(lab.ready)
  late.length = 0
  return app
}
const soft = { mode: 'Soft morph', hold: 0, out: 0.3, in: 0.3 }
test('the first moving frame defers speculation but a planned cue can start immediately', async t => {
  const app = await started()
  t.after(app.end)
  const { lab } = app
  lab.fit = undefined
  const guesses = [], compiles = []
  let planned = false
  lab.suggestedScene = () => { guesses.push(planned); return lab.settings }
  t.mock.method(landscapes, 'prefetch', () => {})
  t.mock.method(lab.renderer, 'compileScene', () => { compiles.push(planned) })
  lab.hasNextCue = () => planned
  const report = (calm) => {
    lab.governor.calm = calm
    lab.advance(lab.report + 410)
  }
  lab.lastPrefetch = ''
  report(0)
  report(1)
  assert.deepEqual(guesses, [])
  planned = true
  report(0)
  assert.deepEqual(guesses, [true])
  planned = false
  report(2)
  report(3)
  assert.deepEqual(guesses, [true, false])
  assert.deepEqual(compiles, [true])
  await beat()
})

test('previous and next prepare the wrapped destination without switching or preempting a selected cut', async t => {
  const app = await started(0)
  t.after(app.end)
  const { lab } = app
  const meshes = [], passes = []
  t.mock.method(landscapes, 'prefetch', s => { meshes.push(s) })
  t.mock.method(lab.renderer, 'prefetch', (_, mode) => { passes.push(mode) })
  const current = lab.settings
  const last = lab.prepareStep(-1)
  assert.deepEqual(last, preset(presets.length - 1, current))
  lab.waitingForScene = () => true
  assert.equal(lab.prepareStep(1), undefined)
  lab.waitingForScene = undefined
  lab.handheld = true
  assert.equal(lab.prepareStep(1), undefined)
  lab.handheld = false
  const next = lab.prepareStep(1)
  assert.deepEqual(next, preset(1, current))
  assert.equal(lab.index, 0)
  assert.equal(lab.settings, current)
  assert.deepEqual(meshes, [last, next])
  assert.deepEqual(passes, ['cut', 'cut'])
})

test('a cut reports how long a cached landscape waits for its own effects', async t => {
  const app = await started()
  t.after(app.end)
  const { lab } = app
  const entry = { start: performance.now() - 1200 }
  lab.sceneLoad = entry
  let compiling = true
  t.mock.method(landscapes, 'lookup', () => () => true)
  t.mock.method(landscapes, 'request', () => () => compiling)
  const waiting = lab.sceneWait({ matches: () => false, prefetch() {} }, lab.settings, true)
  assert.equal(waiting(), true)
  assert.equal(entry.terrainReadyMs, 0)
  assert.equal(entry.effectsReadyMs, 0)
  assert.equal(entry.terrainEffectsReadyMs, undefined)
  compiling = false
  assert.equal(waiting(), false)
  assert.ok(entry.terrainEffectsReadyMs >= 1200)
})

test('a single picker result prepares the full cut before selection and logs a slow frame once', async t => {
  const app = await started(), { lab, shell, jobs, ahead, late } = app
  t.after(app.end)
  const name = 'Through the Spokes', to = scene(name)
  lab.obscured = () => false
  assert.equal(lab.preparePick(to), undefined)
  lab.obscured = () => true
  const destination = lab.preparePick(to)
  assert.ok(destination)
  assert.ok(jobs.length > 0)
  await beat()
  assert.ok(landscapes.terrain(destination))
  await app.frame()
  const timings = []
  const pending = []
  t.mock.method(console, 'info', (label, report) => {
    if (label === 'Scene load') timings.push(report)
    if (label === 'Scene load pending') pending.push(report)
  })
  lab.obscured = () => false
  ahead.length = 0
  shell.popup = 'presets'
  shell.choosePreset(to)
  lab.awaitingCamera = () => true
  // Let the cached land's shader promises settle before simulating a
  // second spent waiting on the camera alone.
  await beat()
  await app.frame()
  const terrainEffects = lab.sceneLoad.terrainEffectsReadyMs
  assert.ok(terrainEffects >= 0)
  lab.sceneLoad.start -= 1100
  await app.frame()
  await app.frame()
  assert.deepEqual(pending, [{ scene:name, source:'picker', terrain:'cached', pending:['camera path'] }])
  lab.awaitingCamera = () => false
  await app.until(() => !lab.switching, name)
  await app.frame()
  await app.frame()
  assert.deepEqual(late, [])
  assert.deepEqual(ahead, [])
  assert.equal(timings.length, 1)
  const [entry] = timings
  assert.equal(entry.scene, name)
  assert.equal(entry.source, 'picker')
  assert.equal(entry.terrain, 'cached')
  assert.equal(entry.terrainReadyMs, 0)
  assert.equal(entry.terrainEffectsReadyMs, terrainEffects)
  assert.ok(entry.firstFrameMs >= entry.submittedMs && entry.submittedMs >= entry.preparedMs && entry.preparedMs >= 500)
})
const tour = (mode, ...scenes) => ({ name: 'Trial', loop: false, cues: scenes.map((i) => ({ scene: presets[i].name, mode, hold: 1, out: 0.3, in: 0.3 })) })
const ways = {
  'a pick': (app, to) => app.shell.load(to),
  'a morph': (app, to) => app.shell.morphTo(to, soft),
  'a cascade morph': (app, to) => app.shell.morphTo(to, { ...soft, mode: 'Cascade morph' }),
  'the die': (app, to) => { app.shell.randomScenes.take = () => to; app.shell.randomScene() },
  'a tour that starts': (app, to) => app.shell.playTour(tour('Soft morph', to, plain)),
  'a hold that ends': (app, to) => { app.shell.openTour(tour('Soft morph', plain, to)) },
  'Next with a fade': (app, to) => { app.shell.openTour(tour('Fade', plain, to)); app.shell.stepCue(1) },
  'Next with a cut': (app, to) => { app.shell.openTour(tour('Cut', plain, to)); app.shell.stepCue(1) },
  'Next with a match cut': (app, to) => { app.shell.openTour(tour('Match', plain, to)); app.shell.stepCue(1) },
}
// Fire, ice, glue, blood, flowers, deer, the station, a lake cliff, a slide and dye.
const has = (test) => presets.findIndex((_, i) => i !== plain && test(preset(i)))
const scenes = [
  scene('Ember Grotto'), scene('First Snow'), has((s) => s.liquid === 'Elmer’s Glue'), has((s) => s.liquid === 'Blood' && s.fire), has((s) => s.poppies > 0),
  has((s) => s.deer), scene('Overtime at the Outfall'), scene('Spray Falls'), scene('Bridalveil Falls'), has((s) => s.dyeEnabled && s.riverEnabled),
]
assert.ok(!scenes.includes(-1), `${scenes}`)
for (const [name, go] of Object.entries(ways)) test(`${name} compiles nothing inside a picture`, async () => {
  const names = Object.keys(ways), first = names.indexOf(name)
  // Each way meets its own scenes, so all of them are met without waiting for every pair.
  for (const to of new Set([scenes[first % scenes.length], scenes[(first * 2 + 5) % scenes.length]])) {
    const app = await started(), { shell, lab } = app
    go(app, to)
    await app.until(() => lab.index === to && !shell.track.active && !lab.switching, `${name} to ${presets[to].name}`)
    for (let i = 0; i < 4; i++) await app.frame()
    assert.deepEqual(app.late, [], presets[to].name)
    app.end()
  }
})

test('picking a scene with skipping stones prepares the first throw and splash before drawing', async () => {
  const app = await started()
  const { shell, lab, ahead, late } = app
  const to = scene('The Ferryman’s Toll')
  try {
    ahead.length = 0
    shell.load(to)
    await app.until(() => lab.index === to && !lab.switching, 'the cut to automatic skips')
    // The opening can be empty. Keep drawing through the first landing.
    let moving = false
    for (let i = 0; i < 46; i++) {
      await app.frame()
      moving ||= lab.sim.bodies.length > 0
    }
    assert.ok(moving, 'the scene never threw a stone')
    assert.deepEqual(late, [])
    for (const name of ['solidFS', 'crownFS', 'lensFS']) assert.ok(ahead.includes(name), name)
  } finally {
    app.end()
  }
})

test('preparing the first sphere shares its passes and leaves the live picture alone', async () => {
  const app = await started(0)
  const { lab, ahead, late } = app
  try {
    const before = lab.settings
    assert.equal(before.orbCount, 0)
    ahead.length = 0
    lab.prepareSpheres()
    const requested = [...ahead]
    for (const key of ['sphereFS', 'dripFS', 'probePoolFS', 'recordFace', 'filterFace'])
      assert.ok(requested.includes(key), key)
    lab.prepareSpheres()
    assert.deepEqual(ahead, requested)
    await app.frame()
    assert.equal(lab.settings, before)
    assert.equal(lab.live.orbCount, 0)

    lab.settings = { ...before, orbCount: 3 }
    lab.follow(before)
    await app.frame()
    assert.equal(lab.live.orbCount, 3)
    assert.deepEqual(late, [])
  } finally {
    app.end()
  }
})

test('sphere hints skip captures and leave unused reflection passes cold', async () => {
  const app = await started(0)
  const { lab, ahead } = app
  try {
    lab.settings = { ...lab.settings, orbLocal: 0 }
    await app.frame()
    ahead.length = 0
    const blocked = { ready: false, disposed: true, photoOpen: true, capture: {}, recordSize: { width: 640, height: 360 } }
    for (const [key, value] of Object.entries(blocked)) {
      const saved = lab[key]
      lab[key] = value
      lab.prepareSpheres()
      lab[key] = saved
      assert.deepEqual(ahead, [], key)
    }
    lab.prepareSpheres()
    assert.ok(ahead.includes('sphereFS'))
    for (const name of ['probePoolFS', 'recordFace', 'filterFace']) assert.ok(!ahead.includes(name), name)
    await app.frame()
  } finally {
    app.end()
  }
})

test('the patterns that water leaves on stone, and stones that skip by themselves, are compiled beside the pictures too', async () => {
  const app = await started(), { shell, lab } = app
  const settings = { ...preset(plain), patternMix: 80, wetness: 1, patternStone: 100, dyeEnabled: true, riverEnabled: true, dyeOpacity: 1, dyeMask: true, autoSkip: true }
  shell.morphInto({ index: 5, settings, loaded: settings, shared: false, edited: false, given: undefined }, soft)
  await app.until(() => lab.index === 5 && !shell.track.active, 'the scene')
  for (let i = 0; i < 20; i++) { lab.sim.touchPool(0, 2, lab.live); await app.frame() }
  assert.deepEqual(app.late, [])
  for (const one of ['Dye deposition', 'plant', 'grow', 'survey', 'solidFS', 'lensFS']) assert.ok(app.ahead.includes(one), one)
  app.end()
})

test('effects for a scene beside another begin one after the other, and all at once for a pick', async () => {
  const to = scene('Ember Grotto')
  const pick = await started()
  pick.ahead.length = 0
  pick.shell.load(to)
  assert.ok(pick.ahead.length > 1, `a pick begins them in the click: ${pick.ahead}`)
  pick.end()
  // Here the device has read each shader only after a picture. A picture then holds up for no more than one.
  const app = await started()
  const read = []
  app.device.queue.onSubmittedWorkDone = () => new Promise((done) => read.push(done))
  app.ahead.length = 0
  app.shell.morphTo(to, soft)
  await beat()
  const counts = [app.ahead.length]
  for (let i = 0; i < 40 && app.lab.index !== to; i++) {
    const { length } = app.ahead
    await app.frame()
    for (const done of read.splice(0)) done()
    await beat()
    counts.push(app.ahead.length - length)
  }
  assert.ok(Math.max(...counts) <= 1 && counts.filter(Boolean).length >= 5, `${counts}`)
  app.end()
})

test('the pointer shows that a press was heard, and nothing shows at a hold that ends by itself', async () => {
  const to = scene('Ember Grotto')
  for (const [way, waits] of [['a pick', true], ['a morph', true], ['the die', true], ['a tour that starts', true], ['Next with a fade', true], ['a hold that ends', false]]) {
    const app = await started(), { shell, lab } = app, told = []
    Object.assign(lab, { onWait: (waiting) => told.push(waiting), awaitsChoice: shell.awaitsChoice })
    ways[way](app, to)
    // Nothing compiles to its end, so it waits for as long as this lasts.
    for (let i = 0; i < 9; i++) await app.frame(0)
    assert.deepEqual(told, [], `${way}: a short wait shows nothing`)
    for (let i = 0; i < 100; i++) await app.frame(0)
    assert.deepEqual([told, lab.index === plain || way === 'a pick'], [waits ? [true] : [], true], way)
    await app.until(() => lab.index === to && !shell.track.active && !lab.switching, way)
    assert.deepEqual(told, waits ? [true, false] : [], way)
    app.end()
  }
})

test('nothing shows when the tour that follows begins by itself', async () => {
  const app = await started(), { shell, lab } = app, told = []
  Object.assign(lab, { onWait: (waiting) => told.push(waiting), awaitsChoice: shell.awaitsChoice })
  shell.openTour(tour('Soft morph', plain))
  shell.playNext(tour('Soft morph', scene('Ember Grotto'), plain))
  for (let i = 0; i < 150; i++) await app.frame(0)
  assert.deepEqual([shell.tour.entering, !!shell.waitingForMorph, told], [true, true, []])
  app.end()
})

test('a hold looks at each later stop of a tour until it is ready, and then no more', async () => {
  const app = await started(), { shell, lab } = app
  lab.comingScenes = shell.comingStops
  delete lab.lookAhead
  // The first measurements of the device are over.
  lab.fit = undefined
  const cues = [plain, ...['Ember Grotto', 'First Snow', 'Spray Falls', 'Bridalveil Falls'].map(scene)]
  shell.openTour({ ...tour('Soft morph', ...cues), loop: true })
  const { renderer } = lab, { compileAhead } = renderer, looks = [], begun = []
  renderer.compileAhead = function (settings) {
    const job = compileAhead.call(this, settings)
    looks.push(settings.flow)
    if (job) begun.push(settings.flow)
    return job
  }
  const flows = [scene('First Snow'), scene('Spray Falls'), scene('Bridalveil Falls')].map((i) => preset(i).flow)
  // A report comes every 400 ms. The hold itself does not go on here.
  const report = async () => {
    lab.lookAhead(true)
    for (const job of app.jobs.splice(0)) job()
    await beat()
  }
  for (let i = 0; i < 60; i++) await report()
  assert.deepEqual([...new Set(looks)], flows, 'the three stops after the next one, in turn')
  assert.ok(begun.length > 0)
  looks.length = 0
  const [first] = lab.comingScenes()
  for (let i = 0; i < 20; i++) await report()
  assert.deepEqual([looks, lab.comingScenes()[0] === first], [[], true])
  app.end()
})

test('a jump in the Timeline to a stop that is not ready shows no other blend meanwhile', async () => {
  const [next, after] = ['Ember Grotto', 'First Snow'].map(scene)
  for (const mode of ['Soft morph', 'Fade']) {
    const app = await started(), { shell, lab } = app
    shell.openTour({ name: 'Trial', loop: false, cues: [next, after, plain].map((i) => ({ scene: presets[i].name, mode, hold: 2, out: 1, in: 1 })) })
    const { prototype } = lab.stage.renderer.constructor, { render } = prototype, drawn = []
    prototype.render = function (output, camera, sim, settings, steps, mix, format, effect) {
      drawn.push([settings.flow, !!mix, !!effect])
      return render.apply(this, arguments)
    }
    try {
      // Into the way from the first stop to the second.
      shell.jumpToCue(0, 2.5)
      assert.ok(lab.switching, 'its effects are missing')
      for (let i = 0; i < 6; i++) await app.frame(0)
      assert.ok(lab.switching)
      // The picture stands, or it is the scene that was on screen.
      for (const picture of drawn) assert.deepEqual(picture, [preset(plain).flow, false, false], mode)
    } finally { prototype.render = render }
    app.end()
  }
})

function delayedMarker(app) {
  const show = tour('Soft morph', 0, scene('Please Do Not Pull the Thread'))
  Object.assign(show.cues[0], { hold: 4, out: 2, in: 2 })
  const seek = (offset) => app.shell.playFromMarker({ detail: { tour: show, index: 0, offset, paused: true } })
  seek(7)
  assert.ok(app.jobs.length)
  assert.equal(app.shell.track.active, false)
  return seek
}

test('a cold marker samples the requested blend and both clocks while paused', async () => {
  const app = await started(0), { lab, shell } = app
  try {
    delayedMarker(app)
    for (let i = 0; i < 4; i++) await app.frame(0)
    assert.equal(shell.track.active, false)
    await app.until(() => !lab.switching && !app.jobs.length, 'the marker')
    for (let i = 0; i < 4; i++) await app.frame()
    assert.equal(lab.sim.paused, true)
    assert.equal(lab.stage.blend?.progress, 0.75)
    assert.equal(lab.sim.signalTime, 7)
    assert.equal(lab.stage.arriving?.sim.signalTime, 3)
    shell.pause()
    for (let i = 0; i < 6; i++) await app.frame()
    assert.ok(lab.stage.arriving.sim.signalTime > 3)
    assert.ok(lab.stage.blend.progress > 0.75)
  } finally { app.end() }
})

test('a cold marker keeps the arriving clock if playback resumes before the shaders finish', async () => {
  const app = await started(0), { lab, shell } = app
  try {
    delayedMarker(app)
    shell.pause()
    await app.until(() => !!lab.stage.blend, 'the blend')
    assert.ok(lab.stage.arriving.sim.signalTime >= 3)
  } finally { app.end() }
})

test('a cold marker cannot overwrite a second seek', async () => {
  const app = await started(0), { lab, shell } = app
  try {
    const seek = delayedMarker(app)
    await app.frame(0)
    seek(1)
    await app.until(() => !lab.switching && !app.jobs.length, 'the second seek')
    for (let i = 0; i < 4; i++) await app.frame()
    assert.equal(shell.track.active, false)
    assert.equal(lab.sim.signalTime, 1)
    assert.equal(lab.sim.paused, true)
  } finally { app.end() }
})

test('until a pick has its scene, the hand and the patterns belong to the one on screen', async () => {
  const app = await started(), { shell, lab } = app
  lab.sim.patterns.measure(lab.sim.patterns.revision, 0.37, 1, 0)
  const { revision, coverage } = lab.sim.patterns
  assert.equal(coverage, 0.37)
  shell.load(scene('Ember Grotto'))
  for (let i = 0; i < 5; i++) await app.frame(0)
  const { last, camera } = lab
  assert.ok(last && lab.switching)
  assert.deepEqual([last.sim.patterns.revision, last.sim.patterns.coverage], [revision, coverage], 'the water keeps what it drew')
  Object.assign(lab.canvas, { setPointerCapture() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 640, height: 360 }) })
  const hand = (x, y) => ({ type: 'pointermove', pointerId: 1, clientX: x, clientY: y, button: 0, preventDefault() {} })
  const place = ({ yaw, radius }) => [yaw, radius], shown = place(last.camera), next = place(camera)
  lab.tool = 'Orbit'
  lab.down(hand(300, 180))
  for (let x = 320; x <= 500; x += 20) { lab.move(hand(x, 180)); await app.frame(0) }
  lab.up(hand(500, 180))
  assert.notEqual(last.camera.yaw, shown[0], 'a drag turns the picture')
  lab.wheel({ deltaY: 100, ctrlKey: false, preventDefault() {} })
  for (let i = 0; i < 8; i++) await app.frame(0)
  assert.notEqual(last.camera.radius, shown[1], 'the wheel moves it')
  lab.tool = 'Splash'
  lab.down(hand(330, 300))
  lab.up(hand(330, 300))
  assert.equal(lab.sim.impacts.length, 0, 'no splash waits in the scene that comes')
  assert.deepEqual(place(camera), next)
  app.end()
})

test('preview framing follows the card data through a rename and never leaks into an edited scene', async t => {
  const app = await started()
  const { lab } = app
  const canvas = { hasAttribute: () => true, getContext: () => ({ configure() {}, unconfigure() {} }) }
  // Inspect the actual preview clock before the first asynchronous mesh arrives.
  t.mock.method(lab.previewPacer, 'open', () => {})
  const start = (index, opening) => {
    const stop = lab.preview(canvas, index, undefined, undefined, opening)
    try { return lab.previewStage.sim.time } finally { stop() }
  }
  const index = scene('Scarlet in Profile')
  const card = presets[index]
  const copy = presets.length
  presets.push({ ...card, name:'Renamed portrait' })
  try {
    assert.equal(start(index), .05)
    assert.equal(start(copy), .05)
    presets[index] = { ...presets[plain], name:card.name }
    assert.equal(start(index), start(plain))
    assert.equal(start(copy, { ...preset(plain), lightning:0 }), 3.17)
    assert.equal(start(copy, { ...preset(plain), lightning:1 }), .032)
  } finally {
    presets[index] = card
    presets.pop()
    lab.previewStage?.destroy()
    app.end()
  }
})

test('closing a slide preview stops new shader work after either asynchronous wait', async t => {
  const app = await started(), { lab } = app
  const canvas = { style: {}, hasAttribute: () => true, getContext: () => ({ configure() {}, unconfigure() {} }) }
  const calls = []
  let release
  const hold = () => new Promise(resolve => { release = resolve })
  const card = {
    clear() {}, syncTerrain() {}, destroy() {},
    compileScene() { calls.push('scene') },
  }
  t.mock.method(lab.renderer, 'preview', () => card)
  t.mock.method(lab.miniatures, 'build', async () => {
    calls.push('mesh')
    if (calls.includes('scene')) await hold()
  })
  t.mock.method(landscapes, 'shaders', () => {
    calls.push('shaders')
    if (calls.length === 2) return hold()
  })
  const open = () => lab.preview(canvas, plain, () => soft, plain + 1)
  try {
    const stopFirst = open()
    await beat()
    assert.deepEqual(calls, ['mesh', 'shaders'])
    stopFirst()
    release()
    await beat()
    assert.deepEqual(calls, ['mesh', 'shaders'])
    const stopSecond = open()
    await beat()
    assert.deepEqual(calls.slice(2), ['mesh', 'shaders', 'scene', 'mesh'])
    stopSecond()
    release()
    await beat()
    assert.equal(calls.at(-1), 'mesh')
  } finally {
    lab.stopPreview?.()
    lab.previewStage?.destroy()
    app.end()
  }
})

test('an effect that fails twice leaves the scene and the graphics alone', async () => {
  for (const way of ['a morph', 'the die', 'a tour that starts']) {
    const app = await started(), { shell, lab } = app, to = scene('Ember Grotto')
    app.broken.add('flameFS')
    ways[way](app, to)
    await app.until(() => app.said.length, `${way}: a word about it`)
    for (let i = 0; i < 30; i++) await app.frame()
    assert.deepEqual([lab.index, shell.track.active, shell.destination, shell.tour, app.late], [plain, false, null, null, []], way)
    assert.equal(app.ahead.filter((n) => n === 'flameFS').length, 2)
    app.end()
  }
})
