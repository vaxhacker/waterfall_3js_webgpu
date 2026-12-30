// node tests/load-profile.mjs dist [other/dist ...] [--phone] [--offline] [--cuts] [--cadence] [--resume] [--pipelines] [--materials]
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
const viewport = phone ? { width: 390, height: 844 } : { width: 1280, height: 720 }

// Diagnostic only. Overlapping pipeline requests include queue time and
// callbacks on the page thread. Never sum these durations as GPU work.
function tracePipelines() {
  const records = []
  window.tracePipelines = records
  for (const method of ['createRenderPipelineAsync', 'createComputePipelineAsync']) {
    const original = GPUDevice.prototype[method]
    if (!original) continue
    GPUDevice.prototype[method] = function (spec) {
      const row = {
        pass: spec.label, entry: spec.fragment?.entryPoint ?? spec.vertex?.entryPoint ?? spec.compute?.entryPoint,
        start: Math.round(performance.now()),
      }
      records.push(row)
      const result = original.call(this, spec)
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
async function cadence() {
  const { lab } = document.querySelector('cascade-lab')
  const original = lab.submitted
  const submissions = []
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Frame timeout')), 60000)
      lab.submitted = function (...args) {
        original.apply(this, args)
        submissions.push(performance.now())
        if (submissions.length === 151) {
          clearTimeout(timer)
          resolve()
        }
      }
    })
    const gaps = submissions.slice(31).map((t, i) => t - submissions[i + 30]).sort((a, b) => a - b)
    return {
      count: gaps.length, median: gaps[59], p95: gaps[113], max: gaps.at(-1),
      over50: gaps.filter(ms => ms > 50).length, size: [lab.canvas.width, lab.canvas.height],
    }
  } finally {
    lab.submitted = original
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
    if (args.includes('--pipelines')) await page.addInitScript(tracePipelines)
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
    if (args.includes('--cadence') || args.includes('--cuts')) {
      const steady = await page.evaluate(cadence)
      const report = { build, viewport, steady }
      if (args.includes('--cuts')) {
        report.cuts = await page.evaluate(switches, [86, 283, 278, 283, 142, 333, 0, 445])
        report.cliff = await page.evaluate(cadence)
        if (args.includes('--pipelines')) report.pipelines = await page.evaluate(() => window.tracePipelines)
      }
      assert.deepEqual(errors, [])
      console.log(JSON.stringify(report))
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
