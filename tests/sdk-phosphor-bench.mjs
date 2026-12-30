// Usage: node tests/sdk-phosphor-bench.mjs before.html after.html > frames.jsonl
// Output is JSON lines, including raw intervals. Requires hardware Chrome.
// Nothing is read from the listener's profile, tab, files or audio device.
import { launchChrome } from './launch-chrome.mjs'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const files = process.argv.slice(2)
assert.equal(files.length, 2)
const emit = record => console.log(JSON.stringify(record))
const hashes = files.map(file => createHash('sha256').update(readFileSync(file)).digest('hex'))
const common = [
  '--mute-audio',
  '--enable-gpu',
  '--use-gl=angle',
  '--enable-unsafe-webgpu',
  '--ignore-gpu-blocklist',
  '--disable-gpu-watchdog',
  '--disable-software-rasterizer',
  '--disable-dev-shm-usage',
  '--disable-background-networking',
]
const monitor = () => {
  const contexts = new Set()
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    const ctx = get.call(this, type, ...rest)
    if (type === 'webgl2' && ctx) contexts.add(ctx)
    return ctx
  }
  window.cards = () =>
    [...contexts].map(gl => {
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    })
  window.syncStage = canvas => {
    // Outside the timed path. Force the last frame to reach a readable surface.
    const sample = document.createElement('canvas')
    sample.width = 96
    sample.height = 54
    const ctx = sample.getContext('2d')
    ctx.drawImage(canvas, 0, 0, 96, 54)
    const rgba = ctx.getImageData(0, 0, 96, 54).data
    let dark = 0,
      lit = 0,
      white = 0
    for (let i = 0; i < rgba.length; i += 4) {
      const r = rgba[i],
        g = rgba[i + 1],
        b = rgba[i + 2]
      if (Math.max(r, g, b) < 30) dark++
      if (Math.max(r, g, b) > 135) lit++
      if (Math.min(r, g, b) > 245) white++
    }
    return [dark, lit, white]
  }
}
const cases = ['Flux spiral', 'Nova engine', 'Glass loom', 'Velvet rift', 'Double helix', 'Ghost signal']
const sizes = { '1080p': 1920, '4K': 3840, '8K': 7680 }
async function run(browser, version, round, unlimited) {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'no-preference',
  })
  page.setDefaultTimeout(18000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message.slice(0, 150)))
  page.on('console', msg => {
    if (/INVALID_|shader unavailable|CONTEXT_LOST|WebGL:/.test(msg.text()))
      errors.push(msg.text().slice(0, 150))
  })
  await page.addInitScript(monitor)
  await page.goto(pathToFileURL(resolve(files[version])).href)
  await page.locator('#play:enabled').click()
  await page.waitForFunction(() => window.cards().length, undefined, { timeout: 10000 })
  const gpu = await page.evaluate(() => window.cards())
  assert.ok(
    gpu.length && gpu.every(s => /NVIDIA/i.test(s) && !/SwiftShader|llvmpipe|software/i.test(s)),
    JSON.stringify(gpu),
  )
  emit({ kind: 'device', gpu, version, round, unlimited, chrome: browser.version(), hash: hashes[version] })
  // Fix the backing store independent of the small headless viewport. Close
  // the panel so its animated preview isn't a hidden part of the workload.
  await page.evaluate(() => {
    const host = document.querySelector('phosphor-studio')
    const root = host.shadowRoot
    const display = root.querySelector('studio-performance').display
    const canvas = root.querySelector('#stage')
    host.desk.close('sculpt')
    const original = display.submit.bind(display)
    let report
    const calls = { upload: 0, history: 0, read: 0, blit: 0 }
    for (const [proto, method, key] of [
      [WebGL2RenderingContext.prototype, 'texImage2D', 'upload'],
      [WebGL2RenderingContext.prototype, 'copyTexSubImage2D', 'history'],
      [CanvasRenderingContext2D.prototype, 'getImageData', 'read'],
      [CanvasRenderingContext2D.prototype, 'drawImage', 'blit'],
    ]) {
      const fn = proto[method]
      proto[method] = function (...args) {
        if (!report) return fn.apply(this, args)
        const start = performance.now()
        const value = fn.apply(this, args)
        calls[key] += performance.now() - start
        return value
      }
    }
    display.submit = function (now, start, ...args) {
      const end = performance.now()
      original(now, start, ...args)
      if (report) report.push([end, end - start, calls.upload, calls.history, calls.read, calls.blit])
      calls.upload = calls.history = calls.read = calls.blit = 0
    }
    window.scenario = async ({ name, size, milliseconds }) => {
      const selected = host.picture.presets.find(x => x.name === name)
      if (!selected) throw Error('Missing look ' + name)
      host.picture.edit({ ...selected.values, model: 0, strength: 92 })
      display.select(size)
      host.player.seek(3)
      const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
      await sleep(1700)
      const before = window.syncStage(canvas)
      const at = Date.now()
      const t0 = performance.now()
      report = []
      await sleep(milliseconds)
      const events = report
      report = null
      const end = performance.now()
      const after = window.syncStage(canvas)
      const done = performance.now()
      return {
        at,
        elapsed: end - t0,
        drain: done - end,
        width: canvas.width,
        height: canvas.height,
        effects: display.effects,
        playing: host.player.playing,
        gpu: window.cards(),
        before,
        after,
        events,
      }
    }
  })
  let playlist = version ? cases : ['Flux spiral', 'Ghost signal']
  if (!unlimited) playlist = ['Nova engine', 'Flux spiral']
  if (round % 2) playlist = [...playlist].reverse()
  for (const size of round % 2 ? Object.keys(sizes).reverse() : Object.keys(sizes)) {
    for (const name of playlist) {
      const row = await page.evaluate(opts => window.scenario(opts), {
        name,
        size,
        milliseconds: unlimited ? 4800 : 5500,
      })
      const { events } = row
      assert.ok(
        events.length >= 2 && row.width === sizes[size] && row.height * 16 === row.width * 9 && row.playing,
      )
      assert.ok(row.effects.includes('WebGL 2') && row.gpu.every(s => /NVIDIA/i.test(s)))
      assert.ok(row.after[1] > 5 && row.after[2] < 5100)
      assert.deepEqual(errors, [])
      const intervals = events
        .slice(1)
        .map(([at], i) => at - events[i][0])
        .sort((a, b) => a - b)
      const q = p => intervals[Math.ceil(intervals.length * p) - 1]
      const avg = i => events.reduce((sum, e) => sum + e[i], 0) / events.length
      emit({
        kind: 'case',
        version,
        round,
        unlimited,
        name,
        size,
        ...row,
        fps: (1000 * events.length) / (row.elapsed + row.drain),
        p50: q(0.5),
        p95: q(0.95),
        p99: q(0.99),
        over33: intervals.filter(ms => ms > 1000 / 30).length,
        submit: avg(1),
        upload: avg(2),
        history: avg(3),
        read: avg(4),
        blit: avg(5),
      })
    }
  }
  await page.close()
}
const configs = [
  ['--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface'],
  ['--use-angle=vulkan', '--use-vulkan=native', '--disable-features=Vulkan'],
  [
    '--use-angle=vulkan',
    '--use-vulkan=native',
    '--enable-features=Vulkan',
    '--disable-vulkan-surface',
    '--disable-gpu-compositing',
  ],
  ['--use-angle=gl-egl', '--ozone-platform=headless'],
]
async function open(unlimited) {
  for (const flags of configs) {
    const args = [
      ...common,
      ...flags,
      ...(unlimited ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : []),
    ]
    const browser = await launchChrome({
      channel: 'chrome',
      headless: true,
      ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
      args,
    })
    try {
      const page = await browser.newPage({ offline: true })
      const check = await page.evaluate(async () => {
        const canvas = document.createElement('canvas')
        const gl = canvas.getContext('webgl2', { antialias: false, depth: false })
        if (!gl) return { error: 'WebGL 2 unavailable' }
        const ext = gl.getExtension('WEBGL_debug_renderer_info')
        const card = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
        gl.clearColor(0.3, 0.7, 0.2, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
        const pixel = new Uint8Array(4)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        await new Promise(resolve => setTimeout(resolve, 220))
        return { card, pixel: Array.from(pixel), lost: gl.isContextLost() }
      })
      console.error('probe', flags, check)
      assert.ok(/NVIDIA/i.test(check.card) && !check.lost && check.pixel[1] > 165)
      await page.close()
      emit({ kind: 'probe', args, check })
      return browser
    } catch (e) {
      console.error(String(e).slice(0, 190))
      await browser.close()
    }
  }
  throw Error('No hardware context')
}
for (const unlimited of [true, false]) {
  const browser = await open(unlimited)
  try {
    if (unlimited) {
      for (const [version, round] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ])
        await run(browser, version, round, unlimited)
    } else await run(browser, 1, 0, false)
  } finally {
    await browser.close()
  }
}
emit({ kind: 'complete', hashes })
