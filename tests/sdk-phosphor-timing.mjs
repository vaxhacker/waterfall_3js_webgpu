// Usage: node tests/sdk-phosphor-timing.mjs after.html > timers.jsonl
// Timed apart from the throughput run. Do not include time spent reading
// back a frame in the shader queries or compare those queries to rAF fps.
import { launchChrome } from './launch-chrome.mjs'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const file = resolve(process.argv[2])
const hash = createHash('sha256').update(readFileSync(file)).digest('hex')
const browser = await launchChrome({
  channel: 'chrome',
  headless: true,
  ignoreDefaultArgs: ['--enable-unsafe-swiftshader'],
  args: [
    '--mute-audio',
    '--enable-gpu',
    '--use-gl=angle',
    '--use-angle=gl-egl',
    '--ozone-platform=headless',
    '--ignore-gpu-blocklist',
    '--disable-software-rasterizer',
    '--disable-dev-shm-usage',
    '--enable-webgl-developer-extensions',
    '--enable-webgl-draft-extensions',
    '--disable-background-networking',
  ],
})
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'no-preference',
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message.slice(0, 150)))
  page.on('console', msg => {
    if (/INVALID_|shader unavailable|CONTEXT_LOST|WebGL:/.test(msg.text()))
      errors.push(msg.text().slice(0, 150))
  })
  await page.addInitScript(() => {
    const cards = new Map()
    const orig = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...params) {
      const gl = orig.call(this, type, ...params)
      if (gl && type === 'webgl2' && !cards.has(gl)) {
        const debug = gl.getExtension('WEBGL_debug_renderer_info')
        cards.set(gl, {
          gpu: debug && gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
          timer: gl.getExtension('EXT_disjoint_timer_query_webgl2'),
        })
      }
      return gl
    }
    const proto = WebGL2RenderingContext.prototype
    let pending, frames
    for (const method of ['drawArrays', 'generateMipmap', 'copyTexSubImage2D']) {
      const fn = proto[method]
      proto[method] = function (...args) {
        if (!pending) return fn.apply(this, args)
        const timer = cards.get(this)?.timer
        if (!timer) return fn.apply(this, args)
        const query = this.createQuery()
        if (!query) return fn.apply(this, args)
        this.beginQuery(timer.TIME_ELAPSED_EXT, query)
        try {
          return fn.apply(this, args)
        } finally {
          this.endQuery(timer.TIME_ELAPSED_EXT)
          pending.push({ gl: this, query, method, frame: frames.length })
        }
      }
    }
    window.paced = async ({ name, size }) => {
      const host = document.querySelector('phosphor-studio')
      const root = host.shadowRoot
      host.desk.close('sculpt')
      const display = root.querySelector('studio-performance').display
      const c = root.querySelector('#stage')
      const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
      const look = host.picture.presets.find(x => x.name === name)
      const model = name === 'Split geode' ? 11 : 0
      host.picture.edit({ ...look.values, model, strength: 92 })
      display.select(size)
      host.player.seek(3)
      await delay(1400)
      const previous = display.submit
      const devices = Array.from(cards.values(), ({ gpu, timer }) => ({ gpu, timer: !!timer }))
      function disjoint() {
        let issue = false
        for (const [gl, { timer }] of cards)
          if (timer && gl.getParameter(timer.GPU_DISJOINT_EXT)) issue = true
        return issue
      }
      const tiny = document.createElement('canvas')
      tiny.width = 48
      tiny.height = 27
      const ctx = tiny.getContext('2d', { willReadFrequently: true })
      function sample() {
        ctx.drawImage(c, 0, 0, 48, 27)
        return ctx.getImageData(0, 0, 48, 27).data.filter((v, i) => i % 4 !== 3 && v > 100).length
      }
      sample()
      disjoint()
      frames = []
      pending = []
      display.submit = function (...args) {
        frames.push(performance.now())
        return previous.apply(this, args)
      }
      const at = Date.now(),
        t0 = performance.now()
      await delay(2650)
      const end = performance.now()
      const queries = pending
      pending = null
      display.submit = previous
      const lit = sample()
      const done = performance.now()
      await delay(120)
      const invalid = disjoint()
      const times = queries.map(({ gl, query, method, frame }) => {
        const ns =
          !invalid && gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)
            ? gl.getQueryParameter(query, gl.QUERY_RESULT)
            : null
        gl.deleteQuery(query)
        return [frame, method, ns]
      })
      return {
        at,
        model,
        devices,
        width: c.width,
        height: c.height,
        effects: display.effects,
        playing: host.player.playing,
        elapsed: end - t0,
        drain: done - end,
        frames,
        lit,
        invalid,
        times,
      }
    }
  })
  await page.goto(pathToFileURL(file).href)
  await page.locator('#play:enabled').click({ timeout: 15000 })
  for (const [size, width] of [
    ['1080p', 1920],
    ['4K', 3840],
    ['8K', 7680],
  ]) {
    for (const name of process.argv.includes('--controls')
      ? ['Flux spiral', 'Ghost signal']
      : [
          'Nova engine',
          'Glass loom',
          'Velvet rift',
          'Double helix',
          'Split geode',
          'Flux spiral',
          'Ghost signal',
        ]) {
      const row = await page.evaluate(opts => window.paced(opts), { name, size })
      assert.ok(
        row.width === width &&
          row.height * 16 === width * 9 &&
          row.playing &&
          row.frames.length > 1 &&
          row.lit > 3,
      )
      assert.ok(
        row.devices.length && row.devices.every(d => /NVIDIA/.test(d.gpu)) && row.effects.includes('WebGL 2'),
      )
      assert.deepEqual(errors, [])
      console.log(JSON.stringify({ name, size, hash, chrome: browser.version(), ...row }))
    }
  }
} finally {
  await browser.close()
}
