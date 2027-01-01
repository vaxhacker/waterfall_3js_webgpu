import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { launchFirefox } from './firefox-driver.mjs'
import { checkQuickEffects, checkTransport, firefoxInit, firefoxReport, motionTime, progressiveInit, watchSimulation } from './firefox-metrics.mjs'
import { checkReveal, checkSwitch, observeReveal } from './reveal-probe.mjs'
import { serveFirefox } from './firefox-server.mjs'

const { values } = parseArgs({
  options: {
    opera: { type: 'boolean' },
    chrome: { type: 'boolean' },
    viewport: { type: 'string', multiple: true },
    mbps: { type: 'string', default: '0' },
    'max-motion-ms': { type: 'string' },
    'max-reveal-ms': { type: 'string' },
    'enable-webgpu': { type: 'boolean' },
    headed: { type: 'boolean' },
    readback: { type: 'boolean' },
    unrestricted: { type: 'boolean' },
    shaders: { type: 'boolean' },
    quick: { type: 'boolean' },
    'quick-effects': { type: 'boolean' },
    'split-effects': { type: 'boolean' },
    'edit-effects': { type: 'boolean' },
    interact: { type: 'boolean' },
    'max-repeat-ms': { type: 'string' },
    laptop: { type: 'boolean' },
    progressive: { type: 'boolean' },
    reveal: { type: 'string' },
    'max-progressive-ms': { type: 'string' },
    'ultra-light': { type: 'boolean' },
    detail: { type: 'boolean' },
    'watch-ms': { type: 'string', default: '0' },
    'max-gap-ms': { type: 'string' },
    'expect-software': { type: 'boolean' },
  },
})
const profiles = { quick: 'quick', laptop: '1', 'ultra-light': 'ultra', detail: 'detail' }
const selected = Object.keys(profiles).filter(key => values[key])
assert.ok(selected.length + Number(!!values.unrestricted) <= 1, 'Use separate runs for each device profile')
const profile = selected[0]
const lightweight = !!profile && profile !== 'detail'
const query = profile ? `?lite=${profiles[profile]}` : ''
const effectModes = ['quick-effects', 'split-effects', 'edit-effects'].filter(mode => values[mode])
assert.ok(!effectModes.length || lightweight, 'Use a Quick shader profile when testing effects')
assert.ok(effectModes.length <= 1, 'Run each effects test separately')
if (values.reveal !== undefined) {
  assert.ok(['auto', 'light', 'full', 'reduced', 'missing', 'switch'].includes(values.reveal), 'Invalid --reveal mode')
  assert.ok(!values.progressive || values.reveal === 'auto', 'Use --progressive with --reveal auto')
}
const maxProgressive = Number(values['max-progressive-ms'] ?? Infinity)
assert.ok(maxProgressive > 0 && (values.progressive || values['max-progressive-ms'] === undefined),
  'Set --progressive to use a positive --max-progressive-ms')
const watch = Number(values['watch-ms'])
const maxGap = Number(values['max-gap-ms'] ?? Infinity)
assert.ok(Number.isInteger(watch) && watch >= 0 && watch <= 60_000, 'Expected 0–60000 for --watch-ms')
assert.ok(maxGap > 0 && (!values['max-gap-ms'] || watch > 0), 'Set --watch-ms to use --max-gap-ms')
const mbps = Number(values.mbps)
const maxMotion = Number(values['max-motion-ms'] ?? Infinity)
assert.ok(maxMotion > 0, 'Expected positive --max-motion-ms')
const maxReveal = Number(values['max-reveal-ms'] ?? Infinity)
assert.ok(Number.isFinite(mbps) && mbps >= 0, 'Expected nonnegative --mbps')
const maxRepeat = Number(values['max-repeat-ms'] ?? Infinity)
assert.ok(maxRepeat > 0, 'Expected positive --max-repeat-ms')
assert.ok(maxReveal > 0, 'Expected positive --max-reveal-ms')
assert.ok(!(values.opera && values.chrome), 'Use a separate run for each browser')
const engine = values.opera ? 'opera' : values.chrome ? 'chrome' : 'firefox'
if (engine !== 'firefox' && values.readback) throw Error('--readback is specific to Firefox')
const launch = engine === 'firefox' ? launchFirefox
  : (await import('./opera-driver.mjs'))[values.opera ? 'launchOpera' : 'launchChrome']
const options = {
  executable: process.env[engine.toUpperCase() + '_BIN'],
  enableWebGPU: !!values['enable-webgpu'],
  headless: !values.headed,
  readback: !!values.readback,
}

async function waitForReport(browser) {
  const deadline = performance.now() + 120_000
  // Poll just the completion flags during startup, keeping resource collection
  // and serialization out of the interval we are measuring.
  while (performance.now() < deadline) {
    if (await browser.evaluate('!window.boot || !!(boot.error || boot.outcome()?.error || (boot.visibleFrame?.done && boot.outcome()))')) break
    await delay(100)
  }
  return browser.evaluate(`(${firefoxReport})()`)
}

async function pair(url, viewport, unrestricted) {
  assert.match(viewport, /^[1-9]\d{1,4}x[1-9]\d{1,4}$/, 'Use --viewport 3440x1280')
  const [width, height] = viewport.split('x').map(Number)
  const browser = await launch({ ...options, width, height })
  try {
    // A new profile for each pair clears the HTTP cache and remembered fit.
    // Keep the URL identical. A query string changes the eager shader plan.
    if (unrestricted) {
      await browser.addInitScript(`localStorage.setItem('cascade.device.v1',
        JSON.stringify({ edge: 0, quality: 'Ultra', fps: 0 }))`)
    }
    await browser.addInitScript(values.reveal
      ? progressiveInit + ';(' + observeReveal + ')(' + JSON.stringify(values.reveal) + ')'
      : values.progressive ? progressiveInit : firefoxInit)
    let cold
    for (const visit of ['cold', 'repeat']) {
      await browser.goto(url + query)
      const report = await waitForReport(browser)
      report.motionMs = motionTime(report)
      if (report.ready && watch) report.motion = await browser.evaluate(`(${watchSimulation})(${watch})`)
      if (report.ready && (values.interact || values.progressive)) report.transport = await browser.evaluate(`(${checkTransport})()`)
      console.log(JSON.stringify({
        [engine]: browser.version, headless: options.headless, enableWebGPU: options.enableWebGPU,
        readback: options.readback, viewport, profile, unrestricted, mbps, visit, ...report,
      }))
      if (report.error) throw Error(report.error)
      assert.ok(report.ready, 'Timed out waiting for four main frames and a hidden launch screen')
      assert.deepEqual([report.width, report.height], [width, height], 'Browser viewport mismatch')
      assert.ok(report.active && report.frames[3].clock > report.frames[0].clock, 'Simulation did not advance')
      assert.ok(report.motionMs, 'Missing completed moving frame after reveal')
      assert.ok(report.motionMs <= maxMotion, `${visit} motion took ${report.motionMs} ms (limit ${maxMotion} ms)`)
      assert.ok(report.canvasWidth && report.canvasHeight && report.terrain, 'Missing scene or terrain')
      assert.equal(!!(report.adapter.software || report.adapter.isFallbackAdapter),
        !!values['expect-software'], 'Unexpected hardware or software adapter')
      if (watch) {
        assert.ok(!report.motion.error && report.motion.changes, report.motion.error || 'No simulation motion')
        assert.ok(report.motion.longestGap <= maxGap, `Simulation paused for ${report.motion.longestGap} ms`)
      }
      assert.equal(report.quick, lightweight && !report.handheld, 'Wrong shader library')
      if (lightweight) {
        if (report.quick) assert.ok(report.gpu.quickModules.length >= 5, 'Missing quick shaders')
        assert.ok(report.atlasSide > 0 && report.atlasSide <= 1024, 'Unexpected quick material allocation')
        assert.ok(report.limits.edge <= 1280 && report.limits.edge > 0 && report.limits.quality === 'Low')
        if (profile === 'ultra-light') {
          assert.ok(report.limits.edge <= 640 && report.atlasSide <= 512 && !report.limits.shadows)
          assert.ok(report.limits.fps > 0 && report.limits.fps <= 24)
        }
        assert.ok(report.frames.every(f => Math.max(f.width, f.height) <= report.limits.edge))
      }
      assert.equal(report.gpu.devices, 1, 'Expected one WebGPU device')
      if (values.reveal) checkReveal(report, !query)
      if (values.progressive) {
        const opening = report.progressive
        assert.equal(opening.documents, cold ? 2 : 1, 'Unexpected navigation during editor handoff')
        assert.ok(opening.ravineResponse != null, 'Missing opening transfer')
        assert.ok(!opening.present, 'Opening canvas did not retire')
        if (opening.first != null) {
          assert.ok(opening.removed >= opening.first && opening.first <= report.reveal, 'Missing handoff')
        }
        // Never hold back a fast editor just to collect more preview frames.
        // Keep the first-frame, preview-only and full editor times separate.
        const moving = opening.motion ?? report.motionMs
        assert.ok(moving > 0 && moving <= maxProgressive,
          `${visit} first moving scene took ${moving} ms (limit ${maxProgressive} ms)`)
      }
      if (unrestricted) {
        assert.equal(report.limits.edge, 0, 'Saved limits did not apply')
        const first = report.frames[0]
        assert.deepEqual([first.width, first.height],
          [Math.round(width * report.dpr), Math.round(height * report.dpr)], 'First frame resolution mismatch')
      }
      if (cold) {
        assert.ok(report.reveal <= maxRepeat, `Repeat reveal took ${report.reveal} ms (limit ${maxRepeat} ms)`)
        assert.equal(report.build, cold.build, 'The build changed between visits')
        assert.ok(report.transferBytes < cold.transferBytes, 'Repeat visit did not reuse cached assets')
      } else cold = report
      assert.ok(report.reveal <= maxReveal, `${visit} reveal took ${report.reveal} ms (limit ${maxReveal} ms)`)
    }
    if (values.reveal === 'switch') {
      const transition = await browser.evaluate(`(${checkSwitch})()`)
      console.log(JSON.stringify({ viewport, transition }))
    }
    if (effectModes.length) {
      const mode = effectModes[0]
      const effects = await browser.evaluate(`(${checkQuickEffects})(${JSON.stringify(mode)})`)
      console.log(JSON.stringify({ viewport, mode, effects }))
    }
  } finally {
    await browser.close()
  }
}

async function shaders() {
  const browser = await launch(options)
  try {
    await browser.goto(pathToFileURL(resolve('.cache/shaders.html')).href)
    const deadline = performance.now() + 180_000
    while (performance.now() < deadline) {
      const result = await browser.evaluate(`({
        status: document.querySelector('output')?.textContent,
        errors: document.querySelector('pre')?.textContent
      })`)
      if (!/^(Starting|Checking)/.test(result.status)) {
        console.log(JSON.stringify({ [engine]: browser.version, ...result }))
        assert.match(result.status, /^([1-9]\d*) of \1 shaders passed · 0 failed$/)
        return
      }
      await delay(250)
    }
    assert.fail(`${engine} shader check timed out`)
  } finally {
    await browser.close()
  }
}

// Keep an independent failure in one profile from hiding the other sizes.
const failures = []
async function check(name, run) {
  try {
    await run()
  } catch (error) {
    failures.push(new Error(name, { cause: error }))
  }
}

const server = await serveFirefox('dist', { mbps })
try {
  for (const viewport of values.viewport ?? ['3440x1280', '1920x1080']) {
    await check(`${viewport} ${profile ?? 'Auto fit'}`, () => pair(server.url, viewport, false))
    if (values.unrestricted) await check(`${viewport} Unrestricted`, () => pair(server.url, viewport, true))
  }
} finally {
  await server.close()
}
if (values.shaders) await check('Shaders', shaders)
if (failures.length) throw new AggregateError(failures, 'Browser checks failed')
