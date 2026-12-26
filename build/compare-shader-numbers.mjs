/**
 * Says whether the shaders get the same numbers as in another checkout, byte
 * for byte and field by field, for every scene in every state that packs them
 * differently. The states are listed below.
 *   node build/compare-shader-numbers.mjs ../other-checkout [PART/PARTS | SETTING,…]
 * With names of settings it plays the scenes of the library that use one of them.
 */
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { checkoutPath } from './checkout-paths.mjs'

const [, , other, slice = '0/1'] = process.argv
if (!other) throw Error('Pass the path of the checkout to compare with')
const [part, parts] = slice.includes('/') ? slice.split('/').map(Number) : []
const wanted = parts ? [] : slice.split(',')

const canvasFormat = 'bgra8unorm'

// Both checkouts run in this process, so both have to see the same constants,
// clock and dice.
for (const name of ['GPUBufferUsage', 'GPUTextureUsage', 'GPUShaderStage', 'GPUMapMode']) {
  const bits = {}
  const constants = new Proxy(bits, {
    get: (_, key) => (bits[key] ??= 1 << Object.keys(bits).length),
  })
  Object.defineProperty(globalThis, name, { get: () => constants, set() {} })
}
Object.defineProperty(globalThis, 'navigator', {
  configurable: true,
  value: { gpu: { getPreferredCanvasFormat: () => canvasFormat } },
})
let clock = 0
let dice = 1
performance.now = () => {
  clock += 0.01
  return clock
}
Math.random = () => {
  dice = (dice * 48271) % 2147483647
  return dice / 2147483647
}

/** What the harness of the tests leaves out. Old checkouts lack some of it. */
const extraModules = {
  PoppyMonitor: 'src/renderer/plants/poppies/poppy-monitor',
  PalmMonitor: 'src/renderer/plants/palms/palm-monitor',
  MossMonitor: 'src/renderer/plants/moss/moss-monitor',
  RedwoodMonitor: 'src/renderer/plants/redwoods/redwood-monitor',
  randomScene: 'src/simulation/scenes/sharing/config',
  shuffleDefaults: 'src/simulation/scenes/random',
  writeDeer: 'src/simulation/objects/deer/placed-deer',
}

/** Reads the struct, which is a table in new checkouts and WGSL in old ones. */
function fieldsOf({ globalsCode }) {
  const code =
    globalsCode ??
    readFileSync(checkoutPath(process.cwd(), 'src/renderer/core/common.wgsl'), 'utf8')
  const struct = code.split('struct Globals {')[1].split('}')[0]
  const field = /(\w+)\s*:\s*(mat4x4f|vec4f|array<vec4f,\s*(\d+)>)/g
  const fields = new Map()
  let length = 0
  for (const [, name, type, count] of struct.replace(/\/\/[^\n]*/g, '').matchAll(field)) {
    const size = type === 'mat4x4f' ? 16 : 4 * Number(count ?? 1)
    fields.set(name, { at: length, size })
    length += size
  }
  return { fields, length }
}

async function open(dir) {
  process.chdir(dir)
  const harness = await import(pathToFileURL(resolve(dir, 'tests/gpu-commands.mjs')))
  const { build } = await import(pathToFileURL(resolve(dir, 'node_modules/esbuild/lib/main.js')))
  const contents = Object.entries(extraModules)
    .map(([name, file]) => [name, checkoutPath(dir, file)])
    .filter(([, file]) => existsSync(`${file}.ts`))
    .map(([name, file]) => `export { ${name} } from './${file}'`)
    .join('\n')
  const { outputFiles } = await build({
    stdin: { resolveDir: dir, contents },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    target: 'es2022',
    loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
  })
  const code = Buffer.from(outputFiles[0].contents).toString('base64')
  const extra = await import(`data:text/javascript;base64,${code}`)
  // Bytes in each buffer that holds the numbers. Older checkouts call the room
  // frameRoom, or give it no name.
  const { globalsRoom, frameRoom } = harness.m
  const room = 4 * (globalsRoom ?? frameRoom ?? 4096)
  return { ...harness, extra, room, ...fieldsOf(harness.m) }
}

/** Lets passes that are being compiled arrive. */
async function settle() {
  for (let i = 0; i < 4; i++) await new Promise((done) => setImmediate(done))
}

/** One scene on a stage, in a checkout, with a list of all it sends. */
function perform({ m, extra, setup, length, room }, scene) {
  const { s, device, maps, output, rig, sim, renderer } = setup(scene)
  const sent = []
  const { queue, createCommandEncoder } = device
  const { writeBuffer } = queue
  queue.writeBuffer = (buffer, start, data, ...part) => {
    const [from = 0, count = data.length - from] = part
    if (buffer.size === room && buffer.usage & GPUBufferUsage.UNIFORM)
      sent.push(data.slice(from, from + Math.min(count, length)))
    // A window sends the whole buffer, which the harness does not expect.
    if (4 * count !== room) writeBuffer(buffer, start, data, ...part)
  }
  // Nor does it know the viewport of a window.
  device.createCommandEncoder = (spec) => {
    const encoder = createCommandEncoder(spec)
    const { beginRenderPass } = encoder
    return {
      ...encoder,
      beginRenderPass: (pass) => ({ setViewport() {}, ...beginRenderPass(pass) }),
    }
  }

  const stage = new m.Stage()
  stage.sim = sim
  stage.camera = rig
  stage.attach(renderer)
  const image = (size, format) => device.createTexture({ size, format })
  const small = image([640, 360], canvasFormat)

  return {
    m,
    extra,
    s,
    stage,
    renderer,
    sent,
    small,
    image,
    /** One frame, as the app draws it. */
    step(settings = s, target = output) {
      const { camera } = stage
      const steps = m.advanceLive(
        stage.sim,
        1 / 60,
        settings,
        m.renderSettings(settings, stage.sim),
      )
      const live = m.renderSettings(settings, stage.sim)
      const { terrain } = stage.sim
      camera.update(target.width / target.height, live.fov, 0, live, terrain, stage.sim)
      stage.draw(target, live, steps, 1 / 60, 0)
    },
    /** Exposures of one photo. */
    expose(options, detail, offsets) {
      const plan = m.photoPlan(320, 180, { edge: 0, samples: 4, budget: 'Small', ...options })
      const film = image([plan.passWidth, plan.passHeight], 'rgba16float')
      const settings = m.liveSettings(s, stage.sim)
      for (const offset of offsets(plan))
        stage.draw(film, settings, 0, 0, 0, 1, undefined, { plan, offset, detail })
      stage.releasePhoto()
    },
    /** A moment on the way to another scene. */
    toward(mode, progress, coverage) {
      const shape = {
        ...m.transitionDefaults,
        feather: 30,
        warp: 20,
        swirl: 40,
        prism: 50,
        edgeLight: 60,
        fadeBlur: 7,
      }
      const target = { ...s, ...m.preset(12), quality: s.quality }
      const state = { swap: false, complete: false, incoming: false, visibility: 1 - progress }
      return { mode, progress, coverage, shape, target, settings: s, index: 12, ...state }
    },
    end() {
      stage.destroy()
      maps.destroy()
      output.destroy()
      small.destroy()
    },
  }
}

/** Everything that reaches the shaders by another way, in the order played. */
const states = {
  async running({ m, s, stage, renderer, step }) {
    for (let i = 0; i < 40; i++) m.advanceLive(stage.sim, 0.05, s)
    for (let i = 0; i < 3; i++) step()
    // Trees and animals arrive one by one over the next frames.
    for (let i = 0; i < 90 && renderer.growing; i++) {
      await settle()
      step()
    }
  },
  paused({ stage, step }) {
    stage.sim.paused = true
    stage.camera.camera.position.x += 0.4
    step()
    stage.sim.paused = false
  },
  frozen({ s, step }) {
    for (const freeze of [100, 35]) step({ ...s, freeze })
  },
  'small and Low'({ s, small, step }) {
    step({ ...s, quality: 'Low' }, small)
    step({ ...s, quality: 'Low', orbCount: 4, model: 'Physical', reflection: 60 }, small)
  },
  inspected({ m, renderer, step }) {
    for (const preview of [
      { kind: 'mask' },
      { kind: 'zone', zone: m.zones[2] },
      { kind: 'original' },
    ]) {
      renderer.gradePreview = preview
      step()
    }
    renderer.gradePreview = undefined
  },
  'on film'({ m, expose }) {
    const batch = Symbol('one print')
    expose({}, 'Ultra', (plan) =>
      [0, plan.stride ** 2 - 1].map((layer) => ({ ...m.photoSample(plan, layer, 1), batch })),
    )
  },
  'with an open shutter'({ m, expose }) {
    const shutter = Object.keys(m.photoShutters)[2]
    expose({ shutter }, 'Current', (plan) =>
      [0, 1].map((sample) => ({ ...m.photoSample(plan, 0, sample), batch: Symbol('moving') })),
    )
  },
  async 'in windows'({ extra, renderer, image, step }) {
    const canvas = {
      getContext: () => ({
        configure() {},
        unconfigure() {},
        getCurrentTexture: () => image([904, 280], canvasFormat),
      }),
    }
    const shot = {
      size: () => ({ across: 904, down: 280, density: 1, inset: 0 }),
      failed() {
        throw Error('A window stopped')
      },
    }
    const { PoppyMonitor, PalmMonitor, MossMonitor, RedwoodMonitor } = extra
    const poppies = new PoppyMonitor(canvas, { ...shot, poppies: 'example' })
    const palms = new PalmMonitor(canvas, { ...shot, palms: 'example' })
    const moss = MossMonitor && new MossMonitor(canvas, { ...shot, moss: { across: 0, up: 0 } })
    const tall = { across: 280, down: 904, density: 1, metres: 118, left: 0.3, room: Infinity }
    const trunk = { ...shot, redwood: 'foot', size: () => tall, shown() {} }
    const redwood = RedwoodMonitor && new RedwoodMonitor(canvas, trunk)
    const windows = [poppies, palms, moss, redwood].filter(Boolean)
    for (let i = 0; i < 5; i++) {
      step()
      for (const window of windows) window.last = -Infinity
      renderer.paintPoppies(poppies, true)
      renderer.paintPalms(palms, true)
      if (moss) renderer.paintMoss(moss, true)
      if (redwood) renderer.paintRedwood(redwood, true)
      await settle()
    }
    for (const window of windows) window.close()
  },
  'in a thumbnail'({ m, s, stage, renderer, small }) {
    const tile = renderer.preview(canvasFormat, s)
    tile.render(small, stage.camera, stage.sim, m.renderSettings(s, stage.sim), 0)
    tile.destroy()
  },
  changing({ stage, step, toward }) {
    for (const mode of ['Cut', 'Fade', 'Bitshift', 'Ring mod']) {
      stage.transition(toward(mode, 0.3))
      step()
    }
  },
  blended({ s, stage, step, toward }) {
    for (const mode of ['Soft morph', 'Cascade morph', 'Match']) {
      stage.transition(toward(mode, 0.4))
      step()
    }
    stage.cancel()
    for (const coverage of ['through', 'zones']) {
      stage.scrub(toward('Soft morph', 0.4, coverage))
      step({ ...s, revealLevel: 80, revealWaterfall: 90, revealPool: 50 })
      stage.cancel()
    }
  },
  // The shaders get long clocks in two parts, the second of which starts at 0.
  'a week later'({ stage: { sim }, step }) {
    const week = 7 * 86400
    sim.time += week
    sim.transit.seconds += week
    sim.transit.cycles += week
    for (let i = 0; i < 2; i++) step()
  },
}

/** All uploads of a scene, each with the state it was in. */
async function play(checkout, scene) {
  process.chdir(home)
  clock = 0
  const show = perform(checkout, scene)
  const uploads = []
  for (const [state, run] of Object.entries(states)) {
    dice = 1
    await run(show)
    await settle()
    uploads.push(...show.sent.splice(0).map((numbers) => ({ state, numbers })))
  }
  show.end()
  return uploads
}

/** Seeded scenes switch on what few scenes of the library use. */
function wildScenes({ m, extra: { randomScene, shuffleDefaults } }) {
  return Array.from({ length: 24 }, (_, seed) => {
    const options = { ...shuffleDefaults, seed, wild: true, includeDisplay: true }
    return [`wild ${seed}`, randomScene(m.defaults, options, Math.random).settings]
  })
}

/** Things that hardly a scene of the library has, in some that lack them. */
function dressedScenes({ m, extra: { writeDeer } }) {
  // As many as may stand there. Some of them wade.
  const herd = [1.5, 3, 5].flatMap((z) =>
    [-5, -3.5, -2].map((x) => ({ role: 'female', stance: 'Standing', x, z, heading: 90 })),
  )
  // Every slider stands away from its default, for the numbers that no scene moves.
  const sliders = Object.entries(m.controls).map(([key, [, low, high, step]]) => [
    key,
    low + step * Math.round((0.37 * (high - low)) / step),
  ])
  const switches = { altar: true, resortEnabled: true, opticalFilter: 'Graduated ND' }
  const styles = { surgeKind: 'Rockets', paletteWeave: 'Hatch' }
  const dressings = [
    { ...Object.fromEntries(sliders), ...switches, ...styles },
    { redwoods: 12, redwoodFog: 0.6, haze: 1 },
    { redwoods: 9, redwoodKind: 'Giant sequoia', redwoodLog: 'In the pool', shafts: 60 },
    { stainTannin: 0.7, stainSilt: 0.4, stainStreaks: 0.5, mossKind: 'Cushion', lichenKind: 'Map' },
    { region: 'Bamboo grove', foliage: true, foliageFilter: 1 },
    ...(writeDeer ? [{ deer: writeDeer(herd) }] : []),
  ]
  const base = m.presets.findIndex(({ name }) => name === 'Golden Hour')
  return dressings.map((dressing, i) => {
    const known = Object.entries(dressing).filter(([key]) => key in m.defaults)
    return [`dressed ${i}`, { ...m.preset(base), ...Object.fromEntries(known) }]
  })
}

const home = process.cwd()
const there = await open(resolve(home, other))
const here = await open(home)
const library = there.m.presets.map(({ name }, i) => [name, there.m.preset(i)])
const uses = ([, scene]) => wanted.some((key) => scene[key] !== there.m.defaults[key])
const all = [...library, ...wildScenes(there), ...dressedScenes(there)]
const scenes = all.filter(parts ? (_, i) => i % parts === part : uses)
if (!scenes.length) throw Error(`No scene uses ${slice}`)
const shared = [...here.fields.keys()].filter((name) => there.fields.has(name))

const values = new Map(shared.map((name) => [name, new Set()]))
const different = new Map()
let count = 0
for (const [name, scene] of scenes) {
  const before = await play(there, scene)
  const after = await play(here, scene)
  if (before.length !== after.length)
    throw Error(`${name}: ${before.length} uploads became ${after.length}`)
  count += before.length
  for (const [i, { state, numbers }] of before.entries())
    for (const field of shared) {
      const { at, size } = there.fields.get(field)
      const start = here.fields.get(field).at
      const old = numbers.slice(at, at + size)
      const now = after[i].numbers.slice(start, start + size)
      const [was, is] = [old, now].map(({ buffer }) => Buffer.from(buffer))
      values.get(field).add(was.toString('latin1'))
      if (!was.equals(is) && !different.has(field))
        different.set(field, `${field} of ${name}, ${state}: was ${old}, is ${now}`)
    }
}

const inPlace =
  there.length === here.length &&
  shared.every((name) => there.fields.get(name).at === here.fields.get(name).at)
const constant = shared.filter((name) => values.get(name).size < 2)
console.log(`${scenes.length} scenes, ${count} uploads, ${shared.length} fields in both`)
console.log(inPlace ? 'Every field is at the same place' : 'Fields moved, so they go by name')
if (constant.length) console.log(`The same in all of these scenes: ${constant.join(', ')}`)
console.log(different.size ? [...different.values()].join('\n') : 'All numbers are the same')
process.exitCode = different.size ? 1 : 0
