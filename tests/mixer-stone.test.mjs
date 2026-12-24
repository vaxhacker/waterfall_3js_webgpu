import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceForAudit } from './gpu-commands.mjs'

// The app itself, with its real stage and renderer on a device that only keeps a list.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { CascadeLab } from './src/main'
      export { landscapes } from './src/gpu/cache'
      export { Renderer } from './src/gpu/renderer'
      export { preset, presets } from './src/sim/settings'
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
      const matchMedia = () => ({ matches: false })
      const document = Object.assign(new EventTarget(), { hidden: false, querySelector: () => null })
      const customElements = { define() {} }
      const location = { protocol: 'file:' }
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

/** The Mixer with two plain scenes. Nothing compiles beside the frames until `finish`. */
async function mixing(position, patch = {}) {
  const device = deviceForAudit(), late = [], jobs = []
  let inside = false, now = performance.now()
  const make = device.createRenderPipeline
  device.createRenderPipeline = (spec) => {
    if (inside) late.push(spec.fragment?.entryPoint)
    return make(spec)
  }
  device.createRenderPipelineAsync = (spec) => new Promise((done) => jobs.push(() => done(make(spec))))
  device.limits = { maxTextureDimension2D: 16384 }
  device.queue.onSubmittedWorkDone = async () => {}
  const output = device.createTexture({ size: [640, 360], format: 'bgra8unorm' })
  const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
  const shell = new CascadeLab(), { lab } = shell
  shell.renderRoot = { querySelector: () => ({ focus() {} }), querySelectorAll: () => [] }
  shell.style = { setProperty() {}, getPropertyValue() {} }
  shell.canvas = lab.canvas = { width: 640, height: 360, clientWidth: 640, clientHeight: 360, style: {} }
  Object.assign(lab, { device, context: { getCurrentTexture: () => output }, beforeRender: shell.tours.advance, onError: assert.fail })
  lab.pacer.allow = () => true
  lab.index = plain
  lab.settings = { ...preset(plain), quality: 'Low', ...patch }
  lab.camera.frame(lab.settings)
  lab.stage.attach(Renderer.begin(device, 'bgra8unorm')(maps, lab.settings))
  landscapes.shaders = (s) => lab.renderer?.prepareLand(lab.budget.render(s))
  lab.ready = true
  const made = {
    shell, lab,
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
      shell.mix.picking = side
      shell.choosePreset(index)
    },
    /** As a click on an end of the fader, or a key. */
    fader(to) {
      lab.crossfader.seek(to)
      shell.mix.changed({ detail: undefined })
    },
    /** The stone and the water that were compiled while a frame waited for them. */
    held: () => late.filter((entry) => entry === 'rockFS' || entry === 'poolFS'),
    end() {
      landscapes.shaders = () => undefined
      lab.stage.destroy()
    },
  }
  shell.mix.open(snow)
  made.frames(1)
  await made.finish()
  made.fader(position)
  made.frames()
  await made.finish()
  late.length = 0
  return made
}

test('a scene chosen in the Mixer comes once its stone is compiled, and its deck plays on until then', async () => {
  for (const [side, position] of [['A', 0], ['A', .5], ['B', .5]]) for (const index of [station, cliff]) {
    const made = await mixing(position), { lab, mix } = made, name = `${presets[index].name} on ${side} at ${position}`
    const { index: before } = mix.slot(side), { time } = lab.sim
    made.choose(side, index)
    made.frames()
    assert.deepEqual([mix.slot(side).index, mix.chosen(side)], [before, index], name)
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
  assert.deepEqual([mix.slot('B').index, mix.chosen('B')], [cliff, slide])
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
    made.shell.mix.finish('apply')
    assert.deepEqual([lab.index, lab.settings.region, lab.crossfader], [station, 'Power station', undefined])
    made.frames()
    await made.finish()
    made.frames()
    assert.equal(lab.stage.renderer.own.join(), 'objects')
    assert.deepEqual(made.held(), [])
    made.end()
  }
})
