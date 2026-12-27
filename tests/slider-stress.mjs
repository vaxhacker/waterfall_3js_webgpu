// npm run build, then node tests/slider-stress.mjs [--against ../old/dist/offline.html]
// No synthetic tune events. Explorer reveals a control and Chrome delivers
// real mouse input while the simulation runs. Each build has a fresh profile.
import assert from 'node:assert/strict'
import { realpath } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { launchChrome } from './launch-chrome.mjs'
import { checkReplay, dragPath, drawIntervals, sliders, slideSliders, timings } from './slider-path.mjs'

const { values } = parseArgs({
  options: {
    html: { type: 'string', default: 'dist/offline.html' },
    against: { type: 'string' },
    'after-first': { type: 'boolean' },
    'both-orders': { type: 'boolean' },
    only: { type: 'string' },
    slides: { type: 'boolean' },
    scaled: { type: 'boolean' },
    rounds: { type: 'string', default: '1' },
    hardware: { type: 'boolean' },
  },
})
if (values['after-first'] || values['both-orders']) assert.ok(values.against, 'An order needs --against')
assert.ok(!(values['after-first'] && values['both-orders']), 'Choose one order option')
const rounds = Number(values.rounds)
assert.ok(Number.isSafeInteger(rounds) && rounds > 0, 'Expected a positive number of rounds')
assert.ok(
  !(values.slides && values.only),
  'Use --slides to extend the full run, or --only to select controls',
)
const all = [...sliders, ...slideSliders]
const keys = values.only?.split(',') ?? (values.slides ? all : sliders)
for (const key of keys) assert.ok(all.includes(key), `Unknown slider ${key}`)

function observe(app, scaled) {
  const { lab } = app
  const { device } = lab
  if (scaled) lab.budget.limits = { ...lab.budget.limits, renderScale: 67 }
  const state = { frame: 0, reconstructed: 0, errors: [] }
  window.dragStudy = state
  device.addEventListener('uncapturederror', event => state.errors.push(event.error.message))
  device.lost.then(info => state.errors.push(`Device lost ${info.message}`))
  app.addEventListener(
    'tune',
    event => {
      const gesture = state.drag
      if (gesture && Object.hasOwn(event.detail, gesture.key)) gesture.tunes.push(event.detail[gesture.key])
    },
    true,
  )
  // Copy two small patches after release, outside the timed gesture. A
  // changing clock or command count alone cannot detect a frozen picture.
  async function sample(output) {
    if (!(output.usage & GPUTextureUsage.COPY_SRC)) throw Error('The presentation texture cannot be read')
    const size = 64 * 32 * (output.format === 'rgba16float' ? 8 : 4)
    const buffer = device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ })
    try {
      const cmd = device.createCommandEncoder()
      const origin = [Math.floor(output.width / 2) - 32, Math.floor(output.height / 2) - 16]
      cmd.copyTextureToBuffer({ texture: output, origin }, { buffer, bytesPerRow: size / 32 }, [64, 32])
      device.queue.submit([cmd.finish()])
      await buffer.mapAsync(GPUMapMode.READ)
      return new Uint32Array(buffer.getMappedRange()).slice()
    } finally {
      buffer.destroy()
    }
  }
  let first
  // Watch the active camera. Exclude the small renderers drawing previews.
  const prototype = Object.getPrototypeOf(lab.stage.renderer)
  const terrain = prototype.syncTerrain
  prototype.syncTerrain = function (...args) {
    const gesture = state.drag
    if (!gesture?.pressed || gesture.settled || this !== lab.stage.renderer) return terrain.apply(this, args)
    const before = performance.now()
    const result = terrain.apply(this, args)
    gesture.maxTerrainMs = Math.max(gesture.maxTerrainMs, performance.now() - before)
    return result
  }
  const render = prototype.render
  prototype.render = function (...args) {
    const before = performance.now()
    const result = render.apply(this, args)
    if (this === lab.stage.renderer) {
      state.frame++
      const gesture = state.drag
      if (gesture) {
        gesture.seen = args[3][gesture.key]
        if (gesture.pressed && !gesture.settled)
          gesture.maxRenderMs = Math.max(gesture.maxRenderMs, performance.now() - before)
      }
    }
    return result
  }
  // At reduced scale the renderer draws into a private texture. Only
  // Stage.draw receives the final, copyable image at presentation size.
  const draw = lab.stage.draw
  lab.stage.draw = function (output, ...args) {
    const frame = state.frame
    const result = draw.call(this, output, ...args)
    const gesture = state.drag
    if (state.frame === frame || !gesture?.pressed) return result
    if (args[5]?.image) state.reconstructed++
    const now = performance.now()
    if (!gesture.settled) {
      // SlideDrag deliberately paces rebuilds. Count the frames drawn
      // with the old mesh while waiting for the final edit to arrive.
      gesture.times.push(now)
      if (!gesture.released) gesture.values.push(gesture.seen)
    }
    if (!gesture.released || gesture.seen !== gesture.tunes.at(-1)) return result
    gesture.settled++
    const failed = error => state.errors.push(error.message)
    if (gesture.settled === 1) {
      gesture.first = now
      device.queue.onSubmittedWorkDone().then(() => {
        gesture.done = performance.now()
      }, failed)
      first = sample(output).catch(failed)
    }
    if (gesture.settled === 5)
      Promise.all([first, sample(output)]).then(([a, b]) => {
        if (a) gesture.moved = a.length === b.length && a.some((word, i) => word !== b[i])
      }, failed)
    return result
  }
  return {
    adapter: device.adapterInfo?.vendor,
    architecture: device.adapterInfo?.architecture,
    fallback: device.adapterInfo?.isFallbackAdapter,
    scene: lab.index,
    time: lab.sim.time,
  }
}

async function track(explorer, key) {
  if (!(await explorer.reveal(key))) throw Error(`Explorer could not reveal ${key}`)
  await new Promise(requestAnimationFrame)
  let input = document.activeElement
  while (input?.shadowRoot?.activeElement) input = input.shadowRoot.activeElement
  if (!input?.matches('input[type=range]:enabled') || input.getRootNode().host.param !== key)
    throw Error(`Expected the active range for ${key}, got ${input?.outerHTML.slice(0, 120)}`)
  input.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
  await new Promise(requestAnimationFrame)
  const gesture = {
    key,
    times: [],
    values: [],
    tunes: [],
    inputs: [],
    settled: 0,
    maxRenderMs: 0,
    maxTerrainMs: 0,
    start: window.dragStudy.frame,
    min: +input.min,
    max: +input.max,
  }
  window.dragStudy.drag = gesture
  const tracking = new AbortController()
  input.addEventListener(
    'pointerdown',
    () => {
      gesture.pressed = performance.now()
    },
    { once: true },
  )
  input.addEventListener(
    'input',
    e => {
      if (e.isTrusted) gesture.inputs.push(input.valueAsNumber)
    },
    { signal: tracking.signal },
  )
  window.addEventListener(
    'pointerup',
    () => {
      gesture.released = performance.now()
      tracking.abort()
    },
    { capture: true, once: true },
  )
  const { x, y, width, height } = input.getBoundingClientRect()
  return { x, y: y + height / 2, width }
}

async function drag(page, explorer, key, round) {
  const { x, y, width } = await explorer.evaluate(track, key)
  assert.ok(width > 20, 'Range is hidden')
  await page.mouse.move(x + width / 2, y)
  await page.mouse.down()
  try {
    for (const t of dragPath(round)) {
      const offset = t === 0 ? -8 : t === 1 ? width + 8 : t * width
      await page.mouse.move(x + offset, y)
    }
  } finally {
    await page.mouse.up()
  }
  const input = await page.evaluate(() => window.dragStudy.drag)
  assert.ok(input.released > input.pressed, 'The range lost the gesture')
  assert.ok(input.inputs.length > 8, 'Too few trusted changes')
  assert.equal(input.tunes.length, input.inputs.length, 'Expected a tune for each trusted change')
  assert.equal(Math.min(...input.inputs), input.min, 'Did not reach the minimum')
  assert.equal(Math.max(...input.inputs), input.max, 'Did not reach the maximum')
  await page.waitForFunction(
    () => {
      const { errors, drag } = window.dragStudy
      return errors.length || (drag.moved !== undefined && drag.done !== undefined)
    },
    null,
    { timeout: 20000 },
  )
  const {
    drag: gesture,
    errors,
    actual,
  } = await page.locator('cascade-lab').evaluate(async app => {
    const { drag, errors } = window.dragStudy
    if (!errors.length) await app.lab.device.queue.onSubmittedWorkDone()
    window.dragStudy.drag = undefined
    return { drag, errors, actual: app.lab.settings[drag.key] }
  })
  assert.deepEqual(errors, [])
  assert.ok(gesture.moved, 'The picture stayed frozen after release')
  const drawn = new Set(gesture.values).size
  assert.ok(drawn >= 2, 'Slider did not change the rendering inputs during the drag')
  assert.equal(actual, gesture.tunes.at(-1), 'The last edit did not stick')
  assert.equal(gesture.seen, actual, 'Renderer still drawing the previous value')
  return {
    key,
    round,
    frame: gesture.start,
    changes: gesture.inputs.length,
    inputs: gesture.inputs,
    tunes: gesture.tunes,
    value: actual,
    ...drawIntervals(gesture),
    distinct: drawn,
    maxRenderMs: Math.round(gesture.maxRenderMs),
    maxTerrainMs: Math.round(gesture.maxTerrainMs),
    releaseMs: Math.round(gesture.first - gesture.released),
    gpuDoneMs: Math.round(gesture.done - gesture.released),
  }
}

async function run(file, label, order) {
  const url = pathToFileURL(await realpath(file)).href
  const browser = await launchChrome({
    channel: 'chrome',
    headless: true,
    args: [
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan',
      ...(values.hardware
        ? [
            '--enable-gpu',
            '--use-vulkan=native',
            '--disable-vulkan-surface',
            '--use-angle=vulkan',
            '--disable-software-rasterizer',
          ]
        : ['--use-angle=swiftshader', '--use-vulkan=swiftshader']),
    ],
    ...(values.hardware && { ignoreDefaultArgs: ['--enable-unsafe-swiftshader'] }),
  })
  const results = []
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('crash', () => errors.push('Browser crashed'))
    await page.goto(url, { timeout: 120000 })
    const app = page.locator('cascade-lab')
    await page
      .locator('.stats')
      .getByText(/WebGPU/)
      .waitFor({ timeout: 120000 })
    const start = await app.evaluate(observe, !!values.scaled)
    console.log(JSON.stringify({ label, order, ...start }))
    if (values.hardware)
      assert.equal(start.fallback, false, 'Expected a hardware adapter, check the Vulkan driver and browser')
    const explorer = app.locator('settings-explorer')
    if (!(await explorer.isVisible()))
      await app.getByRole('button', { name: 'Explorer', exact: true }).click()
    await explorer.waitFor()
    for (let round = 0; round < rounds; round++) {
      for (const key of keys) {
        try {
          const result = await drag(page, explorer, key, round)
          assert.deepEqual(errors, [])
          const { inputs, tunes, ...timing } = result
          console.log(JSON.stringify({ label, order, ...timing }))
          results.push(result)
        } catch (error) {
          const state = await page.evaluate(() => window.dragStudy).catch(() => null)
          console.error(JSON.stringify({ label, order, key, round, errors, state }))
          throw error
        }
      }
    }
    const end = await app.evaluate(app => ({
      frames: window.dragStudy.frame,
      reconstructed: window.dragStudy.reconstructed,
      time: app.lab.sim.time,
    }))
    if (values.scaled) assert.ok(end.reconstructed > 0, 'No scaled frames reached the display')
    assert.ok(end.time > start.time, 'The clock did not advance')
    assert.deepEqual(errors, [])
    console.log(
      JSON.stringify({
        label,
        order,
        ...end,
        drags: results.length,
        trustedChanges: results.reduce((sum, r) => sum + r.changes, 0),
      }),
    )
    return { start, results }
  } finally {
    await browser.close()
  }
}

function summary(results) {
  return {
    trustedChanges: results.reduce((sum, r) => sum + r.changes, 0),
    all: timings(results),
    regular: timings(results.filter(drag => sliders.includes(drag.key))),
    rock: timings(results.filter(drag => slideSliders.includes(drag.key))),
    first: timings(results.filter(drag => drag.round === 0)),
    repeat: timings(results.filter(drag => drag.round > 0)),
  }
}

const orders = values['both-orders'] ? [false, true] : [!!values['after-first']]
const totals = { before: [], after: [] }
const byOrder = {}
let reference
for (const reverse of orders) {
  const runs = [['after', values.html]]
  if (values.against) runs.unshift(['before', values.against])
  if (reverse) runs.reverse()
  const order = runs.map(([label]) => label).join('-')
  const samples = {}
  for (const [label, file] of runs) {
    const sample = await run(file, label, order)
    if (reference) checkReplay(reference, sample)
    reference ??= sample
    totals[label].push(...sample.results)
    samples[label] = summary(sample.results)
  }
  byOrder[order] = samples
}
console.log(
  JSON.stringify({
    before: values.against && summary(totals.before),
    after: summary(totals.after),
    byOrder: values['both-orders'] && byOrder,
  }),
)
