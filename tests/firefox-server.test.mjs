import assert from 'node:assert/strict'
import { mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { runInNewContext } from 'node:vm'
import { checkQuickEffects, checkTransport, firefoxInit, watchSimulation } from './firefox-metrics.mjs'
import { firefoxPreferences } from './firefox-driver.mjs'
import { serveFirefox } from './firefox-server.mjs'

async function fixture(t, names) {
  const root = await mkdtemp(join(tmpdir(), 'firefox-site-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  await writeFile(join(root, 'site.json'), JSON.stringify(names))
  return root
}

test('Firefox receives a fresh document and compressed cacheable scripts from the manifest', async t => {
  const pack = 'quick-abcdef0123456789.json'
  const root = await fixture(t, ['index.html', 'app.js', 'version.json', pack])
  await writeFile(join(root, pack), '[]')
  await writeFile(join(root, 'index.html'), '<title>Test</title>')
  await writeFile(join(root, 'app.js'), 'window.test = true')
  await writeFile(join(root, 'version.json'), '"123"')
  const server = await serveFirefox(root)
  t.after(() => server.close())
  const html = await fetch(`${server.url}?lite=1`)
  assert.equal(await html.text(), '<title>Test</title>')
  assert.equal(html.headers.get('cache-control'), 'no-store')
  const version = await fetch(`${server.url}version.json?123`)
  assert.equal(await version.json(), '123')
  assert.equal(version.headers.get('cache-control'), 'no-store')
  const passes = await fetch(server.url + pack)
  assert.equal(passes.headers.get('cache-control'), 'public, max-age=600')
  assert.deepEqual(await passes.json(), [])
  const script = await fetch(`${server.url}app.js`)
  assert.equal(script.headers.get('content-type'), 'text/javascript')
  assert.equal(script.headers.get('content-encoding'), 'gzip')
  assert.equal(script.headers.get('cache-control'), 'public, max-age=600')
  assert.equal(await script.text(), 'window.test = true')
})

test('terrain timing only wraps the first real bank response when requested', async t => {
  const file = 'terrain-123456abcdef.js'
  const root = await fixture(t, [file])
  const source = 'self.onmessage = ({data}) => { if (data.settings) self.postMessage({ reusedOpening: false }) }'
  await writeFile(join(root, file), source)
  for (const terrainTiming of [false, true]) {
    const server = await serveFirefox(root, { terrainTiming })
    t.after(() => server.close())
    const script = await (await fetch(server.url + file)).text()
    if (!terrainTiming) {
      assert.equal(script, source)
      continue
    }
    let clock = 0
    const replies = []
    const self = { postMessage: reply => replies.push(reply) }
    runInNewContext(script, { self, performance: { timeOrigin: 100, now: () => ++clock } })
    self.onmessage({ data: { beginOpening: true } })
    self.onmessage({ data: { settings: {} } })
    self.onmessage({ data: { settings: {} } })
    assert.equal(replies.length, 2)
    assert.equal(replies[0].reusedOpening, false)
    assert.deepEqual({ ...replies[0].terrainTiming }, { origin: 100, loaded: 1, begin: 2, beginDone: 3, request: 4, post: 5 })
    assert.equal(replies[1].terrainTiming, undefined)
  }
})

test('Firefox server refuses unlisted paths, traversal and symlinks', async t => {
  const root = await fixture(t, ['link.bin'])
  await writeFile(join(root, 'private.bin'), 'private')
  await symlink('private.bin', join(root, 'link.bin'))
  const server = await serveFirefox(root)
  t.after(() => server.close())
  for (const path of ['link.bin', 'private.bin', 'site.json', '..%2fprivate.bin']) {
    assert.equal((await fetch(server.url + path)).status, 404)
  }
  await writeFile(join(root, 'site.json'), '["../secret"]')
  await assert.rejects(serveFirefox(root), /Invalid path/)
})

test('parallel Firefox transfers share one download limit', async t => {
  const root = await fixture(t, ['mesh.bin'])
  const data = Buffer.alloc(12500, 17)
  await writeFile(join(root, 'mesh.bin'), data)
  const server = await serveFirefox(root, { mbps: 1 })
  t.after(() => server.close())
  const start = performance.now()
  await Promise.all([1, 2, 3].map(async i => {
    const response = await fetch(`${server.url}mesh.bin?${i}`)
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), data)
  }))
  // 37,500 bytes at 1 Mbps takes 300 ms. Independent caps would finish in 100 ms.
  assert.ok(performance.now() - start >= 270)
})

// The driver sends these functions as source to an isolated Firefox document.
// Give them only the globals available in that document.
function playback(steps) {
  let now = 0
  const sim = { time: 1, paused: false }
  const clicks = []
  const root = {
    lab: { sim },
    shadowRoot: {
      querySelector(selector) {
        const name = sim.paused ? 'Resume' : 'Pause'
        assert.equal(selector, `button[aria-label="${name}"]`)
        return { click() { clicks.push(name); sim.paused = !sim.paused } }
      },
    },
  }
  const context = {
    window: { boot: { gpu: { refinements: [] } } },
    document: { querySelector: () => root },
    performance: { now: () => now },
    requestAnimationFrame(callback) {
      const [elapsed, advance] = steps.shift()
      now += elapsed
      if (advance) sim.time++
      callback(now)
    },
    setTimeout(callback, ms) { now += ms; callback() },
  }
  return { clicks, run: (fn, ms) => runInNewContext(`(${fn})(${ms})`, context) }
}

test('Firefox motion counts changes to the water and includes a trailing freeze', async () => {
  const page = playback([[12, true], [48, false], [20, true], [90, false], [80, false]])
  const report = await page.run(watchSimulation, 250)
  assert.equal(report.changes, 2)
  assert.equal(report.longestGap, 170)
  assert.equal(report.elapsed, 250)
  const frozen = await playback([[1500, false]]).run(watchSimulation, 1000)
  assert.equal(frozen.longestGap, 1500)
  assert.equal(frozen.changes, 0)
})

test('Firefox clicks both transport buttons and waits for actual simulation progress', async () => {
  const page = playback([[16, false], [30, false], [15, true]])
  const report = await page.run(checkTransport)
  assert.deepEqual(page.clicks, ['Pause', 'Resume'])
  assert.equal(report.resumeMs, 45)
  const stalled = playback([[16, false], [5100, false]])
  await assert.rejects(stalled.run(checkTransport), /did not advance/)
})

test('Firefox readback is opt-in and independent of WebGPU enablement', () => {
  const key = 'dom.webgpu.allow-present-without-readback'
  const normal = firefoxPreferences()
  assert.equal(key in normal, false)
  assert.equal('dom.webgpu.enabled' in normal, false)
  const enabled = firefoxPreferences({ enableWebGPU: true })
  assert.equal(enabled['dom.webgpu.enabled'], true)
  assert.equal(key in enabled, false)
  assert.deepEqual(firefoxPreferences({ readback: true }), { ...normal, [key]: false })
  assert.deepEqual(firefoxPreferences({ enableWebGPU: true, readback: true }), { ...enabled, [key]: false })
})

test('Firefox reports the first device error even if a restart follows', async () => {
  let time = 10, error
  const { promise: lost, resolve } = Promise.withResolvers()
  class GPUAdapter {
    async requestDevice() {
      return {
        lost,
        addEventListener(name, handler) {
          if (name === 'uncapturederror') error = handler
        },
      }
    }
  }
  const scope = {
    performance: { now: () => time },
    addEventListener() {},
    document: { addEventListener() {} },
    customElements: { whenDefined: () => new Promise(() => {}) },
    navigator: { gpu: {} },
    GPUAdapter, GPU: class {}, GPUDevice: class {}, GPUCanvasContext: class {}, GPUQueue: class {}, Worker: class {},
  }
  scope.window = scope
  runInNewContext(firefoxInit, scope)
  await new GPUAdapter().requestDevice()
  class GPUOutOfMemoryError extends Error {}
  time = 42
  error({ error: new GPUOutOfMemoryError('allocation failed') })
  time = 44
  resolve({ reason: 'unknown', message: 'Device lost' })
  await lost
  time = 50
  error({ error: new Error('subsequent error') })
  assert.equal(scope.boot.errorAt, 42)
  assert.equal(scope.boot.error, 'allocation failed')
  assert.equal(scope.boot.gpu.firstError.name, 'GPUOutOfMemoryError')
  assert.equal(scope.boot.gpu.firstLoss.at, 44)
  assert.equal(scope.boot.gpu.firstLoss.reason, 'unknown')
})

test('Quick measures effect pipelines and detects an ignored control even with advancing water', async () => {
  class GPURenderPassEncoder { setPipeline() {} }
  const set = GPURenderPassEncoder.prototype.setPipeline
  const pass = new GPURenderPassEncoder()
  const original = { weather: 'Clear', rain: 0, flare: 0, jetSpray: 0 }
  const lab = {
    settings: original, sim: { time: 0 }, device: { queue: { onSubmittedWorkDone() {} } },
    prepareSwitch() {}, invalidate() {},
  }
  const finishes = [{ label: 'finish' }, { label: 'finish' }]
  const weather = [{ label: 'weatherFS' }, { label: 'weatherFS' }]
  let now = 0, waiting = 0, contact = true, sticky = false, wasLit = false
  const edits = []
  const agentHost = { change(patch) {
    edits.push(Object.keys(patch))
    lab.settings = { ...lab.settings, ...patch }
  } }
  const scope = {
    performance: { now: () => now }, GPURenderPassEncoder,
    document: { querySelector: () => ({ lab, agentHost }) }, window: { boot: { gpu: {} } },
    requestAnimationFrame(callback) {
      const rain = lab.settings.weather === 'Rain'
      wasLit = !!lab.settings.flare || (sticky && wasLit)
      pass.setPipeline(weather[Number(rain)])
      pass.setPipeline(finishes[Number(wasLit)])
      for (const label of ['atmosphere', 'captureSky']) pass.setPipeline({ label: label + (rain ? ' rain' : '') })
      if (rain && contact) pass.setPipeline({ label: 'rainContactFS' })
      pass.setPipeline({ label: lab.settings.jetSpray ? 'particleFS complete' : 'particleFS' })
      lab.waitingForScene = waiting > 0
      // A final old frame, then a hold while callbacks keep firing.
      if (waiting === 4 || waiting <= 0) {
        scope.window.boot.gpu.effect.submits.push(now)
        lab.sim.time++
      }
      if (waiting > 0) waiting--
      now += 16
      callback(now)
    },
  }
  const run = mode => runInNewContext(`(${checkQuickEffects})(${JSON.stringify(mode)})`, scope)
  assert.deepEqual(Object.keys(await run('quick-effects')), ['rain', 'clear'])
  waiting = 4
  const changes = await run('split-effects')
  assert.deepEqual(Object.keys(changes), ['rain', 'clear', 'flare', 'spray', 'reset'])
  assert.equal(changes.rain.ms, 128)
  assert.equal(changes.rain.maxFrameGap, 16)
  assert.equal(changes.rain.maxClockGap, 64)
  assert.equal(changes.rain.maxSubmitGap, 64)
  assert.equal(changes.spray.ms, 64)
  assert.equal(lab.settings, original)
  const live = await run('edit-effects')
  assert.equal(live.unflare.mainFrames, 4)
  assert.deepEqual(edits, [['weather', 'rain'], ['weather', 'rain'], ['flare'], ['flare'], ['jetSpray'], ['jetSpray']])
  contact = false
  await assert.rejects(run('quick-effects'), /rainContactFS/)
  contact = true
  lab.settings = original
  wasLit = false
  sticky = true
  await assert.rejects(run('split-effects'), /did not return/)
  sticky = false
  finishes[1] = finishes[0]
  await assert.rejects(run('split-effects'), /Unchanged Quick finish/)
  assert.equal(scope.window.boot.gpu.effect, undefined)
  assert.equal(GPURenderPassEncoder.prototype.setPipeline, set)
})
