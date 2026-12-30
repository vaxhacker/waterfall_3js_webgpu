// node tests/load-profile.mjs dist [other/dist ...] [--phone] [--offline] [--cuts] [--cadence] [--sustain] [--survey] [--browse] [--resume] [--pipelines] [--materials]
// One clean Chrome profile per directory. Alternate the order between runs.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { launchChrome } from './launch-chrome.mjs'
import { observeStartupFrames, startupRequests } from './startup-requests.mjs'
import { measure, serveBuild, throttle, waitForStartup } from './startup-transfer.mjs'

const args = process.argv.slice(2)
const phone = args.includes('--phone')
const offline = args.includes('--offline')
const survey = args.includes('--survey')
const trace = survey || args.includes('--pipelines')
const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 720 }

// Diagnostic only. Overlapping pipeline requests include queue time and
// callbacks on the page thread. Never sum these durations as GPU work.
function tracePipelines() {
  const records = []
  window.tracePipelines = records
  for (const method of ['createRenderPipelineAsync', 'createComputePipelineAsync', 'createRenderPipeline', 'createComputePipeline']) {
    const original = GPUDevice.prototype[method]
    if (!original) continue
    GPUDevice.prototype[method] = function (spec) {
      const row = {
        pass: spec.label, entry: spec.fragment?.entryPoint ?? spec.vertex?.entryPoint ?? spec.compute?.entryPoint,
        start: Math.round(performance.now()),
      }
      records.push(row)
      const result = original.call(this, spec)
      if (!method.endsWith('Async')) {
        row.sync = true
        row.end = Math.round(performance.now())
        return result
      }
      result.then(() => { row.end = Math.round(performance.now()) }, () => { row.failed = true })
      return result
    }
  }
}

// Observe the same fence as the Scene load diagnostic, including cuts
// faster than its 250 ms logging threshold. A preview is not the final frame.
async function switches(indices) {
  const app = document.querySelector('cascade-lab')
  const { lab } = app
  const original = lab.submitted
  const rows = []
  try {
    for (const index of indices) {
      const frame = new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(Error('Scene timeout at ' + index)), 180000)
        lab.submitted = function (device, now, sample, loading, load) {
          original.call(this, device, now, sample, loading, load)
          if (!load) return
          lab.submitted = original
          device.queue.onSubmittedWorkDone().then(() => {
            clearTimeout(timer)
            const { start, ...stages } = load
            resolve({ ...stages, startedMs: Math.round(start), firstFrameMs: Math.round(performance.now() - start) })
          }, reject)
        }
      })
      app.load(index)
      rows.push(await frame)
      if (app.error || lab.index !== index) throw Error(app.error || 'Wrong scene')
      await new Promise(requestAnimationFrame)
    }
    return rows
  } finally {
    lab.submitted = original
  }
}

// Sample actual simulator submissions, not browser animation callbacks.
// Retain the output size so a drop in automatic quality is visible.
async function cadence(sustain = false) {
  const { lab } = document.querySelector('cascade-lab')
  const original = lab.submitted
  const submissions = []
  const size = () => [lab.canvas.width, lab.canvas.height]
  let initial
  const start = window.tracePipelines?.length
  const tasks = [], sizes = [], rayLevels = []
  const observer = sustain && start !== undefined ? new PerformanceObserver(list => {
    for (const task of list.getEntries()) tasks.push([Math.round(task.startTime), Math.round(task.duration)])
  }) : undefined
  observer?.observe({ type: 'longtask' })
  // A gap between GPU submissions may also be a gap in browser callbacks.
  const frameGaps = [], fullQueue = []
  let animation, last = performance.now()
  const tick = () => {
    const now = performance.now()
    if (now - last > 50) frameGaps.push([Math.round(now), Math.round(now - last)])
    // Track consecutive display ticks with the maximum work in flight.
    const { pacer } = lab
    if (pacer.pending >= pacer.capacity(true)) {
      const previous = fullQueue.at(-1)
      if (previous && previous[1] === Math.round(last)) previous[1] = Math.round(now)
      else fullQueue.push([Math.round(now), Math.round(now), pacer.pending])
    }
    last = now
    animation = requestAnimationFrame(tick)
  }
  if (observer) animation = requestAnimationFrame(tick)
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Frame timeout')), 60000)
      lab.submitted = function (...args) {
        original.apply(this, args)
        submissions.push(performance.now())
        if (observer) {
          const level = lab.budget.rays.level
          if (rayLevels.at(-1)?.[1] !== level) rayLevels.push([Math.round(submissions.at(-1)), level])
          const previous = sizes.at(-1)
          if (!previous || previous[1] !== lab.canvas.width || previous[2] !== lab.canvas.height)
            sizes.push([Math.round(submissions.at(-1)), ...size()])
        }
        if (submissions.length === 151) initial = size()
        if (submissions.length === (sustain ? 631 : 151)) {
          clearTimeout(timer)
          resolve()
        }
      }
    })
    const gaps = submissions.slice(31).map((t, i) => t - submissions[i + 30])
    const stats = (sample, dimensions) => {
      sample.sort((a, b) => a - b)
      return {
        count: sample.length, median: sample[sample.length / 2 - 1], p95: sample[sample.length * 0.95 - 1],
        max: sample.at(-1), over50: sample.filter(ms => ms > 50).length, size: dimensions,
      }
    }
    const result = stats(gaps.slice(0, 120), initial)
    if (sustain) {
      result.later = stats(gaps.slice(120), size())
      if (start !== undefined) {
        result.background = window.tracePipelines.slice(start)
        result.frameGaps = frameGaps
        result.fullQueue = fullQueue.filter(([from, to]) => to - from > 50)
        result.tasks = tasks
        result.sizes = sizes
        result.rayLevels = rayLevels
        result.marks = performance.getEntriesByType('mark').filter(m => m.startTime >= submissions[0])
          .map(m => [Math.round(m.startTime), m.name])
        result.stalls = submissions.slice(31).flatMap((end, i) =>
          end - submissions[i + 30] > 50 ? [[Math.round(end), Math.round(end - submissions[i + 30])]] : [])
      }
    }
    return result
  } finally {
    if (observer) cancelAnimationFrame(animation)
    observer?.disconnect()
    lab.submitted = original
  }
}

// Use the real toolbar. A pointer crossing a button should do no work.
// A sustained hover prepares a cut without advancing the scene.
async function browse(page) {
  const app = page.locator('cascade-lab')
  const previous = app.getByRole('button', { name: 'Previous preset', exact: true })
  const next = app.getByRole('button', { name: 'Next preset', exact: true })
  const from = await app.evaluate(({ lab }) => {
    const prepare = lab.prepareStep
    window.browseHints = []
    lab.prepareStep = function (direction) {
      const at = performance.now()
      const result = prepare.call(this, direction)
      if (result) window.browseHints.push({ direction, at })
      return result
    }
    window.restoreStep = () => { lab.prepareStep = prepare }
    return lab.index
  })
  try {
    await previous.evaluate(async button => {
      for (const type of ['pointerenter', 'pointerleave']) button.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse' }))
      button.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'touch' }))
      // Let the full dwell period elapse before another button can
      // cancel an incorrectly armed timer.
      await new Promise(resolve => setTimeout(resolve, 200))
    })
    assert.deepEqual(await page.evaluate(() => window.browseHints), [])
    await next.hover()
    await page.waitForFunction(() => window.browseHints.length)
    assert.equal(await app.evaluate(el => el.lab.index), from)
    const hints = await page.evaluate(() => window.browseHints)
    assert.deepEqual(hints.map(h => h.direction), [1])
    await next.click()
    await page.waitForFunction(index => {
      const { lab } = document.querySelector('cascade-lab')
      return lab.index === index + 1 && !lab.switching && !lab.loadingView
    }, from, { timeout: 180000 })
    await previous.hover()
    await page.waitForFunction(() => window.browseHints.length === 2)
    assert.deepEqual(await page.evaluate(() => window.browseHints.map(h => h.direction)), [1, -1])
    await previous.click()
    await page.waitForFunction(index => {
      const { lab } = document.querySelector('cascade-lab')
      return lab.index === index && !lab.switching && !lab.loadingView
    }, from, { timeout: 180000 })
    return await page.evaluate(() => window.browseHints)
  } finally {
    await page.evaluate(() => window.restoreStep())
  }
}

function snapshot() {
  const app = document.querySelector('cascade-lab')
  const { boot, performance: perf } = window
  const at = name => Math.round(perf.getEntriesByName(name)[0]?.startTime ?? 0)
  const selected = ['navigation', 'resource'].flatMap(kind => perf.getEntriesByType(kind))
    .filter(r => r.startTime <= boot.frames[0].submit && r.responseEnd <= boot.reveal)
  const resources = selected.map(r =>
    [r.name.split('/').at(-1), Math.round(r.startTime), Math.round(r.responseEnd), r.encodedBodySize, r.transferSize])
  return {
    ...boot, pipelines: window.tracePipelines, paint: at('first-contentful-paint'), terrain: at('landscape-opening'),
    ready: app.lab.ready, scene: app.agentHost.scene, adapter: app.lab.adapterLabel,
    software: app.lab.pacer.software, error: app.error, resources,
    networkBytes: selected.reduce((n, r) => n + (r.transferSize ? r.encodedBodySize : 0), 0),
  }
}

async function run(root) {
  const build = JSON.parse(await readFile(resolve(root, 'version.json'), 'utf8'))
  const host = offline ? undefined : await serveBuild(root, () => false)
  const url = host?.url ?? pathToFileURL(resolve(root, 'offline.html')).href
  let browser
  try {
    browser = await launchChrome({
      channel: 'chrome', headless: true, ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
      args: ['--mute-audio', '--disable-background-networking', '--disable-dev-shm-usage',
        '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
        '--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=vulkan', '--use-vulkan=native',
        '--enable-features=Vulkan', '--disable-vulkan-surface', '--disable-software-rasterizer'],
    })
    const page = await browser.newPage({ viewport, isMobile: phone, hasTouch: phone })
    const errors = []
    const issues = startupRequests(page, url)
    page.on('pageerror', e => errors.push(e.message))
    await page.addInitScript(measure)
    if (trace) await page.addInitScript(tracePipelines)
    await page.addInitScript(observeStartupFrames)
    if (!offline) await throttle(page, 24)
    for (const visit of offline ? ['offline'] : ['cold', 'repeat']) {
      issues.reset()
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 })
      await waitForStartup(page, issues, visit)
      const data = await page.evaluate(snapshot)
      if (args.includes('--materials')) {
        await page.waitForFunction(() => performance.getEntriesByName('cascade:materials').length,
          null, { timeout: 90000 })
        const { startTime, detail } = await page.evaluate(() => {
          const [mark] = performance.getEntriesByName('cascade:materials')
          return { startTime: mark.startTime, detail: mark.detail }
        })
        // The loader also reports completion after exhausting its retries.
        // Require actual uploads for all twelve base layers.
        assert.equal(detail & 0xfff, 0xfff)
        data.materials = Math.round(startTime)
      }
      assert.ok(data.ready && !data.software && !data.error)
      assert.ok(data.frames[3].clock > data.frames[0].clock)
      assert.deepEqual(errors, [])
      console.log(JSON.stringify({ build, chrome: browser.version(), viewport, visit, ...data }))
    }
    if (survey || args.includes('--cadence') || args.includes('--cuts') || args.includes('--sustain')) {
      // Exercise the automatic High to Ultra transition even on a busy host.
      // Hold the opening size and profile so a resize cannot reset the
      // ray streak or turn off tracing. Measure the actual frames.
      if (survey) await page.evaluate(() => {
        const { lab } = document.querySelector('cascade-lab')
        const { fit, governor, budget } = lab
        if (!budget.render(lab.settings).trace) throw Error('Survey requires water tracing')
        const { rays } = budget, sample = rays.sample
        lab.fit = undefined
        governor.sample = () => governor.scale
        rays.reset()
        rays.sample = () => sample.call(rays, 60, 4, 60, true)
        window.restoreSurvey = () => {
          delete rays.sample
          delete governor.sample
          lab.fit = fit
        }
      })
      const steady = await page.evaluate(cadence, survey || args.includes('--sustain'))
      const report = { build, viewport, steady }
      if (survey) {
        await page.evaluate(() => window.restoreSurvey())
        report.controlledSurvey = true
        assert.deepEqual(steady.rayLevels.map(([, level]) => level), [2, 3])
      }
      if (args.includes('--cuts')) {
        report.cuts = await page.evaluate(switches, [86, 283, 278, 283, 142, 333, 0, 445])
        report.cliff = await page.evaluate(cadence)
        if (trace) report.pipelines = await page.evaluate(() => window.tracePipelines)
      }
      assert.deepEqual(errors, [])
      console.log(JSON.stringify(report))
    }
    if (args.includes('--browse')) {
      const hints = await browse(page)
      assert.deepEqual(errors, [])
      console.log(JSON.stringify({ build, viewport, hints }))
    }
    if (!offline && args.includes('--resume')) {
      await page.evaluate(switches, [86])
      await page.evaluate(async () => {
        const app = document.querySelector('cascade-lab')
        app.edits.gesture.serial++
        app.change({ detail: { flow: 6.3 } })
        app.edits.look()
        app.lab.sim.paused = true
        app.lab.invalidate()
        await app.updateComplete
        sessionStorage.setItem('cascade:resume', app.session())
      })
      issues.reset()
      await page.goto(url + 'index.html?cascade-update=' + build, { waitUntil: 'domcontentloaded', timeout: 90000 })
      await page.waitForFunction(() => window.boot.frames[0]?.done && window.boot.reveal ||
        document.querySelector('cascade-lab')?.error, null, { timeout: 120000 })
      const data = await page.evaluate(snapshot)
      issues.check('resume', data.error)
      assert.deepEqual(await page.evaluate(() => {
        const { lab } = document.querySelector('cascade-lab')
        return [lab.sim.paused, lab.index, lab.settings.flow, lab.settings.region]
      }), [true, 86, 6.3, 'Basalt gorge'])
      assert.deepEqual(errors, [])
      console.log(JSON.stringify({ build, viewport, visit: 'resume', ...data }))
    }
  } finally {
    await browser?.close()
    host?.server.close()
  }
}

const roots = args.filter(arg => !arg.startsWith('--'))
for (const root of roots.length ? roots : ['dist']) await run(root)
