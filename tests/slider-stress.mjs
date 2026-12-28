// npm run build, then node tests/slider-stress.mjs [--against ../old/dist/offline.html]
// No synthetic tune events. Explorer reveals a control and Chrome delivers
// real mouse input while the simulation runs. Each build has a fresh profile.
import assert from 'node:assert/strict'
import { realpath } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { launchChrome } from './launch-chrome.mjs'
import { observe, readResult, track } from './slider-observer.mjs'
import {
  burstOrder,
  burstSummary,
  checkedInput,
  checkReplay,
  checkScale,
  dragPath,
  drawIntervals,
  sliders,
  slideSliders,
  timings,
} from './slider-path.mjs'

const { values } = parseArgs({
  options: {
    html: { type: 'string', default: 'dist/offline.html' },
    against: { type: 'string' },
    'after-first': { type: 'boolean' },
    'both-orders': { type: 'boolean' },
    only: { type: 'string' },
    slides: { type: 'boolean' },
    scaled: { type: 'boolean' },
    'full-scale': { type: 'boolean' },
    rounds: { type: 'string' },
    burst: { type: 'boolean' },
    dwell: { type: 'string', default: '0' },
    hardware: { type: 'boolean' },
  },
})
if (values['after-first'] || values['both-orders']) assert.ok(values.against, 'An order needs --against')
assert.ok(!(values['after-first'] && values['both-orders']), 'Choose one order option')
assert.ok(!(values.scaled && values['full-scale']), 'Choose either --scaled or --full-scale')
const renderScale = values['full-scale'] ? 100 : values.scaled ? 67 : undefined
const rounds = Number(values.rounds ?? (values.burst ? 4 : 1))
const dwell = Number(values.dwell)
assert.ok(
  Number.isSafeInteger(dwell) && dwell >= 0 && dwell <= 60000,
  'Expected --dwell in ms, from 0 to 60000',
)
assert.ok(
  !(values.burst && (values.only || values.slides || dwell)),
  'A burst uses its own controls without pauses',
)
assert.ok(Number.isSafeInteger(rounds) && rounds > 0, 'Expected a positive number of rounds')
assert.ok(
  !(values.slides && values.only),
  'Use --slides to extend the full run, or --only to select controls',
)
const all = [...sliders, ...slideSliders]
const keys = values.only?.split(',') ?? (values.slides ? all : sliders)
for (const key of keys) assert.ok(all.includes(key), `Unknown slider ${key}`)

async function move(page, explorer, key, round, last) {
  const { x, y, width } = await explorer.evaluate(track, { key, round, last })
  if (dwell) await page.waitForTimeout(dwell)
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
}

async function settled(page, app) {
  await page.waitForFunction(
    () => {
      const { errors, batch, drag } = window.dragStudy
      const report = batch ?? drag
      return errors.length || (report.moved !== undefined && report.done !== undefined)
    },
    null,
    { timeout: 20000 },
  )
  const { report, errors, actual } = await app.evaluate(readResult)
  assert.deepEqual(errors, [])
  return { report, actual }
}

function dragResult({ report: gesture, actual }) {
  const input = checkedInput(gesture)
  assert.ok(gesture.moved, 'The picture stayed frozen after release')
  const drawn = new Set(gesture.values).size
  assert.ok(drawn >= 2, 'Slider did not change the rendering inputs during the drag')
  assert.equal(actual, input.value, 'The last edit did not stick')
  assert.equal(gesture.seen, actual, 'Renderer still drawing the previous value')
  return {
    ...input,
    frame: gesture.start,
    ...drawIntervals(gesture),
    distinct: drawn,
    maxRenderMs: Math.round(gesture.maxRenderMs),
    maxTerrainMs: Math.round(gesture.maxTerrainMs),
    releaseMs: Math.round(gesture.first - gesture.released),
    gpuDoneMs: Math.round(gesture.done - gesture.released),
  }
}

async function exercise(page, app, label, order, errors) {
  const explorer = app.locator('settings-explorer')
  if (!(await explorer.isVisible())) await app.getByRole('button', { name: 'Explorer', exact: true }).click()
  await explorer.waitFor()

  const results = []
  for (let round = 0; round < rounds; round++) {
    const controls = values.burst ? burstOrder(round) : keys
    for (const [i, key] of controls.entries()) {
      try {
        const last = round === rounds - 1 && i === controls.length - 1
        await move(page, explorer, key, round, last)
        assert.deepEqual(errors, [])
        if (values.burst) continue

        const result = dragResult(await settled(page, app))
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
  if (!values.burst) return { results }
  const { report, actual } = await settled(page, app)
  const batch = burstSummary(report, actual, rounds)
  return { results: batch.results, burst: batch.summary }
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
    const start = await app.evaluate(observe, {
      renderScale,
      burstKeys: values.burst ? burstOrder(0) : undefined,
    })
    console.log(JSON.stringify({ label, order, ...start }))
    if (values.hardware)
      assert.equal(start.fallback, false, 'Expected a hardware adapter, check the Vulkan driver and browser')
    const { results, burst } = await exercise(page, app, label, order, errors)
    const end = await app.evaluate(app => ({
      frames: window.dragStudy.frame,
      reconstructed: window.dragStudy.reconstructed,
      scales: window.dragStudy.scales,
      time: app.lab.sim.time,
    }))
    checkScale(end, renderScale)
    assert.ok(end.time > start.time, 'The clock did not advance')
    assert.deepEqual(errors, [])
    console.log(
      JSON.stringify({
        label,
        order,
        ...end,
        burst,
        drags: results.length,
        trustedChanges: results.reduce((sum, r) => sum + r.changes, 0),
      }),
    )
    return { start, results, burst }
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
    if (!sample.burst) totals[label].push(...sample.results)
    samples[label] = sample.burst ?? summary(sample.results)
  }
  byOrder[order] = samples
}
if (values.burst) console.log(JSON.stringify({ rounds, byOrder }))
else
  console.log(
    JSON.stringify({
      before: values.against && summary(totals.before),
      after: summary(totals.after),
      byOrder: values['both-orders'] && byOrder,
    }),
  )
