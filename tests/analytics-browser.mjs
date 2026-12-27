// Run after building. Local by default. A remote binding must be enabled separately.
import { createServer } from 'node:http'
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { launchChrome } from './launch-chrome.mjs'
import { analyticsScript } from '../build/analytics-client.mjs'
import worker from '../analytics/worker.mjs'

await mkdir('.cache', { recursive: true })
const origin = 'http://127.0.0.1:8789'
const endpoint = process.env.WATERFALL_TEST_ENDPOINT || 'http://127.0.0.1:8788/event'
assert.match(endpoint, /^http:\/\/127\.0\.0\.1:8788\/event$|^https:\/\/waterfall-analytics-test\.[a-z0-9-]+\.workers\.dev\/[a-z0-9-]+$/)
const remote = process.argv.includes('--worker')
const html = (await readFile('dist/index.html', 'utf8')).replace('</body>',
  `<script>${analyticsScript('', endpoint)}</script></body>`)
const browser = await launchChrome({channel: 'chrome', headless: true, args: [
  '--enable-unsafe-webgpu', '--use-angle=swiftshader', '--use-vulkan=swiftshader', '--enable-features=Vulkan',
]})
const server = createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html')
  res.end(html)
})
await new Promise(resolve => server.listen(8789, '127.0.0.1', resolve))
const events = []
try {
  for (const gpu of [false, true]) {
    const page = await browser.newPage({reducedMotion: 'reduce', viewport: {width: 480, height: 360}})
    page.setDefaultTimeout(240000)
    page.on('console', msg => { if (msg.type() === 'error') console.log(msg.text().slice(0,250)) })
    page.on('requestfailed', r => { if (r.url() === endpoint) console.log('Request failed',r.failure()) })
    page.on('pageerror', e => console.log('Browser error',e.message.slice(0,120)))
    if (remote) page.on('response', response => {
      if (response.url() !== endpoint) return
      const body = response.request().postData()
      console.log(response.status(), body)
      if (response.status() === 204) events.push(JSON.parse(body))
    })
    if (!gpu) await page.addInitScript(() => Object.defineProperty(navigator, 'gpu', {value: undefined}))
    await page.route('**/*', async route => {
      const request = route.request()
      const url = new URL(request.url())
      if (url.href === endpoint) {
        const body = request.postData()
        const headers = await request.allHeaders()
        assert.equal(headers.origin, origin)
        assert.equal(headers.referer, undefined)
        assert.equal(headers.cookie, undefined)
        if (remote) return route.continue()
        const response = await worker.fetch(
          new Request(endpoint, { method: 'POST', headers: {...headers, 'content-length': String(Buffer.byteLength(body))}, body }),
          { TEST_ORIGIN: origin, EVENTS: { writeDataPoint() {} } })
        const status = response.status
        assert.equal(status, 204)
        events.push(JSON.parse(body))
        console.log(status, body)
        return route.fulfill({status, headers: {'Access-Control-Allow-Origin': origin}})
      }
      if (url.origin !== origin) return route.abort()
      return url.pathname === '/' ? route.continue() : route.fulfill({path: 'dist' + url.pathname})
    })
    const start = events.length
    await page.goto(origin, {waitUntil: 'domcontentloaded'})
    const choice = name => page.getByRole('radio', {name, exact: true})
    if (gpu) {
      await page.waitForFunction(() => document.querySelector('cascade-lab')?.lab?.ready)
      await page.evaluate(() => {
        const app = document.querySelector('cascade-lab')
        app.lab.sim.paused = true
        app.menu('help')
      })
      console.log('Opened help')
      await page.getByRole('button', {name: 'Credits', exact: true}).click()
      await choice('Standard').scrollIntoViewIfNeeded()
      assert.ok(await choice('Standard').isChecked())
      console.log('Found analytics control')
      await page.screenshot({path: '.cache/analytics-credits.png'})
      await page.evaluate(() => window.waterfallAnalytics.report('play'))
      await choice('Extended').check()
      await page.evaluate(async () => {
        const app = document.querySelector('cascade-lab')
        app.menu('presets')
        await app.updateComplete
        const library = app.shadowRoot.querySelector('preset-browser')
        await library.updateComplete
        library.toggleStar(0)
        const card = library.shadowRoot.querySelector('[data-scene] .card')
        if (!card) throw Error('Missing catalog tile')
        for (const key of ['2', '5']) library.rateKey({ target: card, key, preventDefault() {} })
        app.choosePreset(0)
        app.openApp({ detail: 'mixer' })
        app.openApp({ detail: 'mixer' }) // Refocusing an existing window is not a launch.
        window.waterfallAnalytics.report('sound')
      })
      for (let i = 0; i < 100 && !events.some(row => row[0] === 'scene_rating'); i++) await page.waitForTimeout(50)
      assert.deepEqual(events.find(row => row[0] === 'scene_rating')?.slice(6), ['overall', 5])
      assert.equal(events.filter(row => row[0] === 'app_launch').length, 1)
      await page.evaluate(() => window.waterfallAnalytics.set('standard'))
      // Exercise the reporting callbacks without actually crashing the GPU.
      await page.evaluate(() => {
        const lab = document.querySelector('cascade-lab').lab
        lab.onRecovery(1)
        lab.onRecovery(0)
        lab.fail('Synthetic failure with private text')
      })
    }
    await page.getByRole('button', {name: 'Try again'}).waitFor()
    if (gpu) await page.screenshot({path: '.cache/failed-analytics.png'})
    if (!gpu) {
      const cover = page.locator('launch-status')
      assert.match(await cover.getByRole('alert').innerText(), /WebGPU is unavailable in this browser/)
      assert.ok(await cover.locator('.lost-drop').isVisible())
      for (const [width, height] of [[1440, 900], [390, 844], [320, 480], [640, 320], [384, 216]]) {
        await page.setViewportSize({width, height})
        const retry = await cover.getByRole('button', {name: 'Try again'}).boundingBox()
        assert.ok(retry && retry.y >= 0 && retry.y + retry.height <= height, 'Visible retry at ' + width)
        assert.ok(await cover.evaluate(el => el.scrollWidth === el.clientWidth))
      }
      await page.setViewportSize({width: 390, height: 844})
    }
    const expected = gpu ? ['launch', 'ready', 'gpu_restart', 'gpu_restored', 'fatal',
      'scene_favorite', 'scene_rating', 'scene_select', 'app_launch', 'sound'] : ['launch', 'no_webgpu']
    for (let i = 0; i < 100 && events.length - start < expected.length; i++) await page.waitForTimeout(50)
    assert.deepEqual(events.slice(start).map(row => row[0]).sort(), expected.sort())
    assert.ok(!JSON.stringify(events).includes('private'))
    const count = events.length
    const control = page.locator('launch-status').getByRole('radio', {name: 'Off', exact: true})
    await control.check()
    await page.evaluate(() => window.waterfallAnalytics.report('js_error'))
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.waitForFunction(() => window.waterfallAnalytics?.mode === 'off')
    await page.evaluate(() => window.waterfallAnalytics.report('js_error'))
    assert.equal(events.length, count)
    await page.close()
  }
  await writeFile('.cache/analytics-events.json', JSON.stringify(events))
  console.log('PASS — browser events, failures, opt-out and reload')
} finally { server.close(); await browser.close() }
