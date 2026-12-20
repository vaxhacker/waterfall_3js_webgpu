import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { context } from 'esbuild'

export async function startupTest() {
  const server = await context({ stdin: { contents: '' }, write: false, logLevel: 'silent' })
  const { port } = await server.serve({ host: '127.0.0.1', servedir: 'dist' })
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: [
      '--enable-unsafe-webgpu',
      '--use-angle=swiftshader',
      '--use-vulkan=swiftshader',
      '--enable-features=Vulkan',
    ],
  })
  try {
    console.log('Chrome', browser.version(), 'WebGPU SwiftShader, 384 × 216')
    const page = await browser.newPage({ viewport: { width: 384, height: 216 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text().slice(0, 120))
    })
    await page.addInitScript(() => {
      window.boot = { longest: 0, frames: [], uploads: 0, readbacks: 0 }
      const profile = window.boot
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries())
          profile.longest = Math.max(profile.longest, Math.round(entry.duration))
      }).observe({ type: 'longtask' })
      const ctx = CanvasRenderingContext2D.prototype
      const read = ctx.getImageData
      ctx.getImageData = function (...args) {
        profile.readbacks++
        return read.apply(this, args)
      }
      const queue = GPUQueue.prototype
      const write = queue.writeTexture
      queue.writeTexture = function (...args) {
        profile.uploads++
        return write.apply(this, args)
      }
      const canvas = GPUCanvasContext.prototype
      const acquire = canvas.getCurrentTexture
      let presenting = false
      canvas.getCurrentTexture = function () {
        presenting = true
        return acquire.call(this)
      }
      const submit = queue.submit
      queue.submit = function (...args) {
        const now = Math.round(performance.now())
        submit.apply(this, args)
        if (presenting && profile.frames.length < 5) {
          presenting = false
          const frame = { submit: now, clock: document.querySelector('cascade-lab').lab.sim.time }
          profile.frames.push(frame)
          this.onSubmittedWorkDone().then(() => (frame.done = Math.round(performance.now())))
        }
      }
    })
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded', timeout: 90000 })
    const firstOnly = process.argv.includes('--first-frame')
    await page.waitForFunction(
      (first) =>
        (first ? window.boot.frames[0]?.done : window.boot.frames[3]?.done &&
          performance.getEntriesByName('cascade:materials').length &&
          performance.getEntriesByName('landscape-ready').length) ||
        document.querySelector('cascade-lab')?.error,
      firstOnly,
      { timeout: 240000 },
    )
    const profile = await page.evaluate(() => {
      const el = document.querySelector('cascade-lab')
      const time = (name) => Math.round(performance.getEntriesByName(name)[0]?.startTime ?? 0)
      const bytes = ['navigation', 'resource']
        .flatMap((type) => performance.getEntriesByType(type))
        .filter((r) => r.startTime <= window.boot.frames[0]?.submit)
        .reduce((sum, r) => sum + r.encodedBodySize, 0)
      return {
        ...window.boot,
        bytes,
        maps: time('cascade:materials'),
        firstTerrain: time('landscape-opening'),
        terrain: time('landscape-ready'),
        meshRequests: performance.getEntriesByType('resource').filter((r) => r.name.endsWith('.bin')).length,
        mask: performance.getEntriesByName('cascade:materials')[0]?.detail,
        paint: time('first-contentful-paint'),
        ready: el.lab.ready,
        paused: el.lab.sim.paused,
        opening: el.tour?.tour.name,
        loop: el.tour?.tour.loop,
        audio: el.lab.audio.enabled,
        sidechain: !!el.lab.chain.mode,
        error: el.error,
      }
    })
    console.log('Cold start', JSON.stringify(profile))
    assert.ok(!profile.error, profile.error)
    if (firstOnly) {
      assert.deepEqual(errors, [])
      assert.ok(profile.frames[0]?.done)
      return
    }
    assert.equal(profile.paused, false)
    assert.ok(profile.ready)
    assert.equal(profile.opening, 'In One Breath')
    assert.equal(profile.loop, false)
    assert.equal(profile.audio, false)
    assert.equal(profile.sidechain, false)
    assert.equal(profile.mask & 4095, 4095)
    assert.equal(profile.readbacks, 0)
    assert.equal(profile.meshRequests, 1, 'Preload and app should share the packed geometry request')
    assert.ok(profile.terrain, 'Worker should prepare the next landscape using the shared scans')
    // The startup profile above requires a running simulation. The release
    // fixture below is paused. Drain the measured live queue before asking
    // the software compositor for its diagnostic screenshot.
    await page.evaluate(async () => {
      const { lab } = document.querySelector('cascade-lab')
      lab.sim.paused = true
      lab.camera.reducedMotion = true
      await lab.device.queue.onSubmittedWorkDone()
    })
    await page.screenshot({ path: '.cache/startup.png', timeout: 120000 })
    assert.ok(profile.frames[3].clock > profile.frames[0].clock)
    assert.deepEqual(errors, [])
    // Mimic a Pages rollout. A different marker in both HTML and the version
    // file must prompt a reload and preserve edits in the new document.
    const published = '1234567890abcdef'
    await page.route('**/version.json*', (route) => route.fulfill({ json: published }))
    await page.route('**/index.html?cascade-update=*', async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          /name="cascade-version" content="[^"]+"/,
          'name="cascade-version" content="' + published + '"',
        ),
      })
    })
    await page.evaluate(() => {
      const el = document.querySelector('cascade-lab')
      el.lab.settings = { ...el.lab.settings, flow: 6.3 }
      el.lab.sim.paused = true
      const notice = el.shadowRoot.querySelector('release-notice')
      notice.lastCheck = 0
      notice.tick()
    })
    const reload = page.getByRole('button', { name: 'Reload now' })
    await reload.waitFor({ timeout: 15000 })
    await page.getByRole('button', { name: 'Later' }).click()
    await reload.waitFor({ state: 'hidden' })
    await page.evaluate(() => {
      const notice = document.querySelector('cascade-lab').shadowRoot.querySelector('release-notice')
      notice.postponed = notice.lastCheck = 0
      notice.tick()
    })
    await reload.waitFor()
    await page.evaluate(() => {
      const notice = document.querySelector('cascade-lab').shadowRoot.querySelector('release-notice')
      notice.seconds = 1
    })
    await page.waitForSelector('meta[name="cascade-version"][content="1234567890abcdef"]', {
      state: 'attached',
      timeout: 30000,
    })
    await page.waitForFunction(() => document.querySelector('cascade-lab')?.lab?.settings.flow === 6.3)
    assert.equal(await page.evaluate(() => document.querySelector('cascade-lab').lab.sim.paused), true)
    assert.deepEqual(await page.evaluate(() => {
      const root = document.querySelector('cascade-lab')
      return [root.welcoming, root.tour?.tour.name, root.tour?.tour.loop]
    }), [true, 'In One Breath', false])
    await page.keyboard.press('Escape')
    assert.equal(await page.evaluate(() => document.querySelector('cascade-lab').tour), null)
    assert.deepEqual(errors, [])
    console.log('New release notification, deferral, reload and recovery passed')
  } finally {
    await browser.close()
    await server.dispose()
  }
}
