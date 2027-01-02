import assert from 'node:assert/strict'
import { parseArgs } from 'node:util'
import { launchFirefox } from './firefox-driver.mjs'
import { serveFirefox } from './firefox-server.mjs'
import { playerMetrics } from './player-metrics.mjs'

const { values } = parseArgs({
  options: {
    opera: { type: 'boolean' },
    copy: { type: 'boolean' },
    native: { type: 'boolean' },
    wide: { type: 'boolean' },
    root: { type: 'string', default: 'dist' },
    chrome: { type: 'boolean' },
    viewport: { type: 'string', multiple: true },
    mbps: { type: 'string', default: '0' },
    'max-motion-ms': { type: 'string' },
    'max-interactive-ms': { type: 'string' },
    'enable-webgpu': { type: 'boolean' },
    headed: { type: 'boolean' },
    readback: { type: 'boolean' },
  },
})
const mbps = Number(values.mbps)
const maxMotion = Number(values['max-motion-ms'] ?? Infinity)
const maxInteractive = Number(values['max-interactive-ms'] ?? Infinity)
assert.ok(Number.isFinite(mbps) && mbps >= 0, 'Expected nonnegative --mbps')
assert.ok(maxMotion > 0 && maxInteractive > 0, 'Expected positive startup limits')
assert.ok(!(values.opera && values.chrome), 'Use a separate run for each browser')
const engine = values.opera ? 'opera' : values.chrome ? 'chrome' : 'firefox'
if (engine !== 'firefox' && values.readback) throw Error('--readback is specific to Firefox')
const launch =
  engine === 'firefox'
    ? launchFirefox
    : (await import('./opera-driver.mjs'))[values.opera ? 'launchOpera' : 'launchChrome']
const options = {
  executable: process.env[engine.toUpperCase() + '_BIN'],
  enableWebGPU: !!values['enable-webgpu'],
  headless: !values.headed,
  readback: !!values.readback,
}

// Inspect the adapter that actually supplied the device. Requesting another
// one during the timed visit can select a different GPU on a laptop.
function observeDevice() {
  const gpu = { devices: 0 }
  window.playerGpu = gpu
  if (!navigator.gpu) return
  const request = GPUAdapter.prototype.requestDevice
  GPUAdapter.prototype.requestDevice = function (...args) {
    const pending = request.apply(this, args)
    pending.then(
      device => {
        gpu.devices++
        const { vendor, architecture, device: id, description, isFallbackAdapter } = this.info ?? {}
        const software =
          !!isFallbackAdapter ||
          /llvmpipe|swiftshader|software rasterizer/i.test([vendor, architecture, description].join(' '))
        gpu.adapter = {
          vendor,
          architecture,
          device: id,
          description,
          isFallbackAdapter,
          software,
        }
        device.addEventListener('uncapturederror', e => {
          gpu.error ??= e.error.message || 'WebGPU error'
        })
        device.lost.then(info => {
          if (info.reason !== 'destroyed') gpu.error ??= info.message || 'WebGPU device lost'
        })
      },
      () => {},
    )
    return pending
  }
}

const failures = []
async function pair(url, viewport) {
  assert.match(viewport, /^[1-9]\d{1,4}x[1-9]\d{1,4}$/, 'Use --viewport 3440x1280')
  const [width, height] = viewport.split('x').map(Number)
  const browser = await launch({ ...options, width, height })
  try {
    await browser.addInitScript(`(${observeDevice})()`)
    let cold
    for (const visit of ['cold', 'repeat']) {
      const report = {
        [engine]: browser.version,
        headless: options.headless,
        enableWebGPU: options.enableWebGPU,
        readback: options.readback,
        viewport,
        mbps,
        visit,
        profile: 'player',
        copy: !!values.copy,
        native: !!values.native,
      }
      try {
        await browser.goto(url)
        Object.assign(report, await browser.evaluate(`(${playerMetrics})()`))
        report.gpu = await browser.evaluate('window.playerGpu')
        report.adapter = report.gpu.adapter
        if (report.error || report.gpu.error) throw Error(report.error || report.gpu.error)
        assert.ok(report.ready && report.canvasWidth && report.canvasHeight, 'Player did not finish')
        assert.deepEqual([report.width, report.height], [width, height], 'Browser viewport mismatch')
        if (values.native)
          assert.deepEqual(
            [report.canvasWidth, report.canvasHeight],
            [width, height],
            'Native pixels required',
          )
        else assert.ok(Math.max(report.canvasWidth, report.canvasHeight) <= 1280, 'Expected capped rendering')
        assert.equal(report.gpu.devices, 1, 'Expected one WebGPU device')
        assert.equal(report.adapter.software, false, 'Unexpected software adapter')
        assert.ok(report.motionMs > 0 && report.interactiveMs >= report.motionMs, 'Missing player timings')
        if (visit === 'cold') cold = report
        else if (cold)
          assert.ok(report.transferBytes < cold.transferBytes, 'Expected cached assets on repeat')
        assert.ok(report.motionMs <= maxMotion, `Motion took ${report.motionMs} ms (limit ${maxMotion} ms)`)
        assert.ok(
          report.interactiveMs <= maxInteractive,
          `Interaction took ${report.interactiveMs} ms (limit ${maxInteractive} ms)`,
        )
      } catch (error) {
        report.error ||= error.message
        failures.push(new Error(`${viewport} ${visit}`, { cause: error }))
      }
      console.log(JSON.stringify(report))
    }
  } finally {
    await browser.close()
  }
}

const server = await serveFirefox(values.root, { mbps })
try {
  const url = new URL('player.html', server.url)
  if (values.copy) url.searchParams.set('present', 'copy')
  if (values.native) url.searchParams.set('pixels', 'native')
  const sizes = values.wide
    ? ['3440x1280', '5120x1440', '1920x1080', '3440x1440', '2560x1440', '3840x2160']
    : ['3440x1280', '1920x1080']
  for (const viewport of values.viewport ?? sizes) {
    try {
      await pair(url.href, viewport)
    } catch (error) {
      failures.push(new Error(viewport, { cause: error }))
    }
  }
} finally {
  await server.close()
}
if (failures.length) throw new AggregateError(failures, 'Player checks failed')
