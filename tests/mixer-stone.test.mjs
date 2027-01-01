import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceForAudit } from './gpu-commands.mjs'

// What the first start gets from the browser and the network.
const swaps = {
  '@waterfallsim/studio/graphics/first-device': `export * from './packages/waterfall-core/src/gpu/first-device'
    export const takeGraphics = async () => ({ adapter: {}, device: globalThis.mixer.device })
    export const takePipelines = async () => {}
    export const handheldScreen = () => false
    export const softwareAdapter = () => false`,
  '@waterfallsim/studio/graphics/materials': `export * from './packages/waterfall-core/src/gpu/materials'
    export const loadRock = async () => globalThis.mixer.maps`,
  '@waterfallsim/studio/graphics/field': `export * from './packages/waterfall-core/src/gpu/field'
    export const loadScans = async () => {}`,
}
// The app itself, with its real stage and renderer on a device that only keeps a list.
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
      export { CascadeLab } from './packages/waterfall-core/src/launch'
      export { landscapes } from './packages/waterfall-core/src/gpu/cache'
      export { Renderer } from './packages/waterfall-core/src/gpu/renderer'
      export { preset, presets } from './packages/waterfall-core/src/sim/settings'
    `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.bin': 'binary', '.css': 'empty', '.wgsl': 'text', '.webp': 'empty' },
  banner: {
    js: `
      const window = Object.assign(new EventTarget(), { devicePixelRatio: 1, innerWidth: 640, innerHeight: 360, setTimeout: () => 1 })
      const requestAnimationFrame = () => 1
      const ResizeObserver = class { observe() {} }
      const GPUTextureUsage = {}
      const navigator = { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } }
      const matchMedia = () => ({ matches: false, addEventListener() {} })
      const document = Object.assign(new EventTarget(), { hidden: false, querySelector: () => null })
      const customElements = { define() {} }
      const location = { protocol: 'file:', href: 'file:///index.html' }
    `,
  },
})
const { CascadeLab, landscapes, Renderer, preset, presets } = await import(
  'data:text/javascript;base64,' + Buffer.from(`${outputFiles[0].text}\n//# sourceURL=mixer-app.mjs`).toString('base64')
)
const scene = (name) => {
  const index = presets.findIndex((item) => item.name === name)
  assert.ok(index >= 0, name)
  return index
}
const [station, cliff, slide, plain, snow] = ['Overtime at the Outfall', 'Spray Falls', 'Bridalveil Falls', 'Golden Hour', 'First Snow'].map(scene)
const zoned = scene('We Interrupt This River')

/** The app with a plain scene. Nothing compiles beside the frames until `finish`. */
function opened(patch = {}) {
  const device = deviceForAudit(), late = [], jobs = []
  let inside = false, now = performance.now()
  const make = device.createRenderPipeline
  device.createRenderPipeline = (spec) => {
    if (inside) late.push(spec.fragment?.entryPoint)
    return make(spec)
  }
  device.createRenderPipelineAsync = (spec) => new Promise((done) => jobs.push(() => done(make(spec))))
  device.limits = { maxTextureDimension2D: 16384 }
  device.features = new Set()
  device.lost = new Promise(() => {})
  device.addEventListener = () => {}
  device.queue.onSubmittedWorkDone = async () => {}
  const output = device.createTexture({ size: [640, 360], format: 'bgra8unorm' })
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const shell = new CascadeLab(), { lab } = shell
  shell.renderRoot = { querySelector: () => ({ focus() {} }), querySelectorAll: () => [] }
  shell.style = { setProperty() {}, getPropertyValue() {} }
  const context = { configure() {}, getCurrentTexture: () => output }
  shell.canvas = { width: 640, height: 360, clientWidth: 640, clientHeight: 360, style: {}, getContext: () => context }
  Object.assign(lab, { beforeRender: shell.advanceTour, onError: assert.fail })
  lab.pacer.allow = () => true
  lab.index = plain
  lab.settings = { ...preset(plain), quality: 'Low', ...patch }
  lab.camera.frame(lab.settings)
  return {
    shell, lab, late,
    /** As if the first frame were on screen. */
    begin() {
      Object.assign(lab, { device, context, canvas: shell.canvas, ready: true })
      lab.stage.attach(Renderer.begin(device, 'bgra8unorm')(maps, lab.settings))
      landscapes.shaders = (s) => lab.renderer?.prepareLand(lab.budget.render(s))
    },
    /** The start itself, up to its first frame. */
    async start() {
      globalThis.mixer = { device, maps }
      void lab.start(shell.canvas)
      while (!lab.renderer) await this.finish()
      await this.finish()
    },
    get mix() { return lab.crossfader },
    frames(count = 3) {
      inside = true
      try {
        for (let i = 0; i < count; i++) {
          now += 17
          lab.advance(now)
        }
      } finally {
        inside = false
      }
    },
    /** One effect after the other, with a frame after each. */
    async trickle() {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        job()
        await new Promise(setImmediate)
        this.frames(1)
      }
    },
    async finish() {
      for (let i = 0; i < 6; i++) {
        for (const job of jobs.splice(0)) job()
        await new Promise(setImmediate)
      }
    },
    choose(side, index) {
      shell.mixPicker = side
      shell.choosePreset(index)
    },
    /** As a click on an end of the fader, or a key. */
    fader(to) {
      lab.crossfader.seek(to)
      shell.mixChanged({ detail: undefined })
    },
    /** The stone and the water that were compiled while a frame waited for them. */
    held: () => late.filter((entry) => entry === 'rockFS' || entry === 'poolFS'),
    end() {
      landscapes.shaders = () => undefined
      lab.stage.destroy()
    },
  }
}
/** The Mixer with two plain scenes. */
async function mixing(position, patch) {
  const made = opened(patch)
  made.begin()
  made.shell.openMix(snow)
  made.frames(1)
  await made.finish()
  made.fader(position)
  made.frames()
  await made.finish()
  made.late.length = 0
  return made
}

test('a scene chosen in the Mixer comes once its stone is compiled, and its deck plays on until then', async () => {
  for (const [side, position] of [['A', 0], ['A', .5], ['B', .5]]) for (const index of [station, cliff]) {
    const made = await mixing(position), { lab, mix } = made, name = `${presets[index].name} on ${side} at ${position}`
    const { index: before } = mix.slot(side), { time } = lab.sim
    made.choose(side, index)
    made.frames()
    assert.deepEqual([mix.shown(side).index, mix.slot(side).index], [before, index], name)
    assert.ok(lab.sim.time > time, name)
    await made.finish()
    made.frames()
    assert.equal(mix.slot(side).index, index, name)
    assert.equal(mix.position, position)
    assert.deepEqual(made.held(), [], name)
    made.end()
  }
})

test('the newest choice counts, and the fader keeps the place it was moved to meanwhile', async () => {
  const made = await mixing(.5), { mix } = made
  made.choose('B', station)
  made.frames(1)
  made.choose('B', cliff)
  made.frames(1)
  made.fader(.8)
  made.frames(1)
  await made.finish()
  made.frames()
  assert.deepEqual([mix.slot('B').index, mix.position], [cliff, .8])
  // One that is ready comes at once, and what was on its way stays away.
  made.choose('B', slide)
  assert.deepEqual([mix.shown('B').index, mix.slot('B').index], [cliff, slide])
  made.choose('B', snow)
  assert.equal(mix.slot('B').index, snow)
  await made.finish()
  made.frames()
  assert.equal(mix.slot('B').index, snow)
  assert.deepEqual(made.held(), [])
  made.end()
})

test('the fader goes to a deck out of sight once its new scene can be shown', async () => {
  for (const to of [.5, 1]) {
    const made = await mixing(0), { mix, lab } = made
    made.choose('B', station)
    made.fader(to)
    made.frames()
    assert.deepEqual([mix.slot('B').index, mix.dial, mix.position], [station, to, 0])
    // Another choice does not call the fader back.
    if (to === 1) made.choose('B', cliff)
    await made.finish()
    made.frames()
    assert.deepEqual([mix.dial, mix.position], [to, to])
    assert.equal(lab.stage.renderer.own.join(), to === 1 ? 'lake' : '')
    assert.deepEqual(made.held(), [])
    made.end()
  }
})

test('a lake cliff also waits for the stain and the zones that it takes from the other deck', async () => {
  for (const patch of [{ stainTannin: .6 }, { bloom: 10, sendBloomSky: 0 }]) for (const position of [0, .5]) {
    const made = await mixing(position, patch)
    made.choose('B', cliff)
    if (!position) made.fader(.5)
    made.frames()
    await made.finish()
    made.frames()
    assert.deepEqual([made.mix.slot('B').index, made.mix.position], [cliff, .5])
    assert.deepEqual(made.held(), [], JSON.stringify([patch, position]))
    made.end()
  }
})

test('a deck out of sight comes in only with the zones of the other one, whatever is compiled first', async () => {
  for (const index of [station, cliff]) {
    const made = await mixing(0, { bloom: 10, sendBloomSky: 0 }), { mix } = made
    made.choose('B', index)
    // The worker has built the land before the first effect is there.
    landscapes.read(mix.slot('B').settings)
    made.frames(1)
    made.fader(.5)
    await made.trickle()
    made.frames()
    assert.deepEqual([mix.slot('B').index, mix.position], [index, .5])
    assert.deepEqual(made.held(), [], presets[index].name)
    made.end()
  }
})

test('Apply takes the scene that was chosen, also while it is still on its way', async () => {
  for (const [side, position, to] of [['A', 0, 0], ['B', 1, 1], ['B', 0, 1]]) {
    const made = await mixing(position), { lab } = made
    made.choose(side, station)
    if (to !== position) made.fader(to)
    made.frames(1)
    made.shell.finishMix('apply')
    assert.deepEqual([lab.index, lab.settings.region, lab.crossfader], [station, 'Power station', undefined])
    made.frames()
    await made.finish()
    made.frames()
    assert.equal(lab.stage.renderer.own.join(), 'objects')
    assert.deepEqual(made.held(), [])
    made.end()
  }
})

test('Altar shows its new state at once in the Mixer, and the picture plays on until its stone is there', async () => {
  for (const [position, to] of [[.5, .5], [.3, .9], [0, 1]]) {
    const made = await mixing(position), { shell, lab, mix } = made, { time } = lab.sim, name = `from ${position} to ${to}`
    shell.change({ detail: { altar: true } })
    assert.equal(shell.editable.altar, true)
    made.frames()
    if (to !== position) made.fader(to)
    made.frames()
    assert.deepEqual([lab.renderer.own.join(), mix.dial, mix.position], ['', to, position], name)
    assert.ok(lab.sim.time > time, name)
    await made.finish()
    made.frames()
    await made.finish()
    made.frames()
    const near = lab.stage.renderer, far = lab.stage.arriving.renderer
    assert.deepEqual([mix.position, (mix.side === 'A' ? near : far).own.join(), mix.slot('A').settings.altar], [to, 'objects', true], name)
    assert.deepEqual(made.held(), [], name)
    made.end()
  }
})

/** A mix with this scene on deck B, as a link or a file has it. */
async function saved(index) {
  const made = await mixing(.5)
  made.choose('B', index)
  await made.finish()
  made.frames()
  const text = made.lab.json()
  made.end()
  return text
}

test('a saved mix comes once both decks can be shown, also as the first scene of all', async () => {
  for (const index of [station, cliff]) {
    const text = await saved(index), { name } = presets[index]
    const made = await mixing(0), { lab } = made
    made.shell.applyText(text, false)
    const { time } = lab.sim
    made.frames()
    assert.deepEqual([lab.switching, lab.sim.time], [true, time], name)
    await made.finish()
    made.frames()
    assert.deepEqual([lab.switching, made.mix.position, made.mix.slot('B').index, !!lab.stage.arriving], [false, .5, index, true], name)
    assert.deepEqual(made.held(), [], name)
    made.end()

    const first = opened()
    first.shell.applyText(text, true)
    await first.start()
    first.frames(1)
    assert.equal(first.lab.switching, true, name)
    await first.finish()
    first.frames()
    assert.deepEqual([first.lab.switching, first.mix.position, !!first.lab.stage.arriving], [false, .5, true], name)
    assert.deepEqual(first.held(), [], name)
    first.end()
  }
})

test('the fader can move while the picture waits for a saved mix', async () => {
  const text = await saved(station), made = await mixing(0), { lab } = made
  made.shell.applyText(text, false)
  made.fader(.8)
  assert.deepEqual([lab.switching, lab.stage.arriving], [true, null])
  made.frames(1)
  assert.equal(lab.switching, true)
  await made.finish()
  made.frames()
  assert.deepEqual([lab.switching, made.mix.position, lab.settings.region], [false, .8, 'Power station'])
  assert.deepEqual(made.held(), [])
  made.end()
})

test('Undo in the Mixer keeps the picture until the scene it goes back to can be shown', async () => {
  for (const position of [0, .5]) {
    const made = await mixing(position), { lab } = made, settings = preset(station)
    made.shell.arrive({ index: station, settings, loaded: settings, shared: false, edited: false })
    made.frames()
    assert.equal(lab.switching, true)
    await made.finish()
    made.frames()
    assert.deepEqual([lab.switching, lab.stage.renderer.own.join(), made.mix.position], [false, 'objects', position])
    assert.deepEqual(made.held(), [])
    made.end()
  }
})

test('an edit made while the picture waits for a scene waits with it', async () => {
  for (const inMixer of [true, false]) {
    const made = inMixer ? await mixing(0) : opened(), { shell, lab } = made, settings = preset(cliff)
    if (!inMixer) made.begin()
    shell.arrive({ index: cliff, settings, loaded: settings, shared: false, edited: false })
    made.frames(1)
    shell.change({ detail: { altar: true } })
    await made.finish()
    made.frames()
    assert.equal(lab.stage.renderer.own.join(), 'lake,objects')
    assert.deepEqual(made.held(), [])
    made.end()
  }
})

test('a mix that ends during the wait goes on with the scene that plays, and with its marks', async () => {
  const made = await mixing(0), { shell, lab, mix } = made
  mix.slot('A').shared = true
  made.choose('A', station)
  made.frames(1)
  shell.resetTrack()
  assert.deepEqual([lab.index, lab.settings.region, shell.sceneOwner.shared], [plain, preset(plain).region, true])
  made.end()
})

test('what is turned while a chosen scene is on its way belongs to that scene', async () => {
  for (const [side, position] of [['A', 0], ['A', .5], ['B', 1]]) {
    const made = await mixing(position), { shell, lab, mix } = made, name = `${side} at ${position}`
    made.choose(side, cliff)
    made.frames(1)
    assert.equal(shell.editable.region, 'Lake cliff', name)
    const { radius } = lab.camera
    shell.change({ detail: { fogOpacity: .77, frameRadius: 31 } })
    shell.change({ detail: { altar: true } })
    assert.equal(lab.camera.radius, radius, 'the camera stays with the picture')
    made.frames(1)
    assert.notEqual(lab.settings.region, 'Lake cliff')
    assert.notEqual(lab.settings.fogOpacity, .77)
    await made.finish()
    made.frames()
    const { index, settings, edited } = mix.slot(side)
    assert.deepEqual([index, settings.fogOpacity, settings.altar, edited, mix.position], [cliff, .77, true, true, position], name)
    assert.deepEqual([lab.settings.region, lab.stage.renderer.own.join()], ['Lake cliff', 'lake,objects'], name)
    assert.equal(lab.camera.radius, 31, name)
    assert.deepEqual(made.held(), [], name)
    made.end()
  }
})

test('what is saved while a chosen scene is on its way opens like one saved after it came', async () => {
  for (const [side, position] of [['A', 0], ['A', .5], ['B', 1]]) for (const index of [station, cliff]) {
    const made = await mixing(position), { lab } = made, name = `${presets[index].name} on ${side} at ${position}`
    const framing = () => {
      const { camera: { target, yaw, pitch, radius }, crossfader, preset, settings } = JSON.parse(lab.json())
      return { target, yaw, pitch, radius, position: crossfader.position, preset, region: settings.region }
    }
    made.choose(side, index)
    const { radius } = lab.camera, early = framing()
    assert.equal(lab.camera.radius, radius, 'the picture keeps its own camera')
    await made.finish()
    made.frames(1)
    assert.deepEqual(early, framing(), name)
    made.end()
  }
})

test('what is saved while the fader waits for a deck has the place it was moved to', async () => {
  const made = await mixing(0), { lab, mix } = made
  made.choose('B', station)
  made.fader(.8)
  assert.deepEqual([mix.position, JSON.parse(lab.json()).crossfader.position], [0, .8])
  await made.finish()
  made.frames()
  assert.deepEqual([mix.position, JSON.parse(lab.json()).crossfader.position], [.8, .8])
  made.end()
})

// The first scene is still on screen while the other deck prepares its landscape.
function waitingMix() {
  const made = opened()
  made.begin()
  made.shell.openMix(station)
  assert.ok(made.lab.stage.waitingForPartner)
  made.lab.camera.radius = 31
  made.lab.sim.paused = true
  made.lab.sim.signalTime = 7
  return made
}

for (const input of ['key', 'pointer']) {
  test(`a pending ${input} move saves the requested deck with its own camera and clock`, async () => {
    const made = waitingMix(), { lab, mix } = made
    try {
      if (input === 'key') made.fader(.8)
      else mix.follow(.8)
      const text = lab.json()
      assert.deepEqual([mix.position, mix.dial, lab.camera.radius, lab.sim.signalTime], [0, .8, 31, 7])
      await made.finish()
      made.frames(60)
      const { camera: { target, yaw, pitch, radius } } = JSON.parse(lab.json())
      assert.equal(lab.index, station)
      assert.notEqual(radius, 31)
      made.shell.applyText(text, false)
      assert.deepEqual([lab.index, made.mix.position, made.mix.active.index], [station, .8, station])
      const saved = JSON.parse(text)
      assert.deepEqual([saved.camera.target, saved.camera.yaw, saved.camera.pitch, saved.camera.radius], [target, yaw, pitch, radius])
      assert.deepEqual([lab.sim.paused, lab.sim.signalTime], [true, 0])
    } finally {
      made.end()
    }
  })
}

test('a waiting hard Match cut changes cameras at exactly halfway, even after Swap', () => {
  const made = waitingMix(), { lab, mix } = made
  try {
    mix.mode = 'Match'
    mix.shape.matchBlend = 0
    mix.swap()
    made.fader(.5)
    const saved = JSON.parse(lab.json())
    assert.equal(saved.preset, presets[station].name)
    assert.equal(saved.crossfader.a.preset, saved.preset)
    assert.notEqual(saved.camera.radius, 31)
    assert.deepEqual([lab.camera.radius, mix.position], [31, 1])
  } finally {
    made.end()
  }
})

test('Apply honors the most recent pointer destination while the other deck is waiting', () => {
  const made = waitingMix(), { shell, lab, mix } = made
  try {
    mix.follow(.2)
    mix.follow(.8)
    shell.finishMix('apply')
    assert.deepEqual([lab.index, lab.settings.region, lab.crossfader], [station, 'Power station', undefined])
    assert.notEqual(lab.camera.radius, 31)
  } finally {
    made.end()
  }
})

test('a layered save keeps the base camera and a ready glide saves its displayed position', async () => {
  const made = waitingMix(), { shell, lab, mix } = made
  try {
    mix.switchTo({ name: 'Inset' })
    shell.mixChanged({ detail: undefined })
    mix.follow(.8)
    const early = JSON.parse(lab.json())
    assert.deepEqual([early.crossfader.position, early.camera.radius, early.physics.signalTime], [.8, 31, 7])
    await made.finish()
    made.frames(2)
    assert.equal(lab.stage.waitingForPartner, false)
    mix.follow(.1)
    assert.notEqual(mix.position, mix.dial)
    assert.equal(JSON.parse(lab.json()).crossfader.position, mix.position)
  } finally {
    made.end()
  }
})

test('a zone that is being pointed at is prepared for both decks', async () => {
  for (const index of [station, cliff]) {
    const made = await mixing(.5), { shell, lab } = made
    made.choose('B', index)
    await made.finish()
    made.frames()
    lab.prepareZones('sendBloomSky')
    await made.finish()
    shell.change({ detail: { bloom: 10, sendBloomSky: 0 } })
    made.frames()
    assert.deepEqual(made.held(), [], presets[index].name)
    made.end()
  }
})

test('a morph to a scene with zones waits for the stone of both lands', async () => {
  const made = opened({ altar: true }), { shell, lab } = made
  made.begin()
  made.frames()
  await made.finish()
  made.late.length = 0
  shell.morphTo(zoned)
  for (let i = 0; i < 8; i++) {
    made.frames(8)
    await made.finish()
  }
  assert.ok(lab.index === zoned || lab.stage.arriving, 'the morph has begun')
  assert.ok(!made.held().includes('rockFS'))
  made.end()
})
