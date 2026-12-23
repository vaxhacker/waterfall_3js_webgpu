import assert from 'node:assert/strict'

// Exercise the shipped page while the script and WebGPU adapter are
// independently pending. tests/startup.mjs covers real GPU completion.
export async function checkLaunch(browser) {
  const origin = 'https://waterfallsim.test/'
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const app = page.locator('cascade-lab')
  const cover = app.locator('launch-status')
  const retry = cover.getByRole('button', { name: 'Try again' })
  let resume
  let offline = false
  const slow = new Promise((resolve) => { resume = resolve })
  await page.route(`${origin}**`, async (route) => {
    const file = new URL(route.request().url()).pathname.slice(1)
    if (file.startsWith('app-')) {
      if (offline) return route.abort()
      await slow
    }
    return route.fulfill({ path: `dist/${file || 'index.html'}` })
  })
  await page.addInitScript(() => {
    window.requests = 0
    const requestAdapter = () => new Promise((resolve) => {
      window.requests++
      window.noAdapter = () => resolve(null)
    })
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter } })
  })
  try {
    await page.goto(origin, { waitUntil: 'commit' })
    await cover.getByRole('progressbar', { name: 'Loading application' }).waitFor()
    const imprint = cover.locator('.imprint')
    const release = 'v' + await page.locator('meta[name="app-version"]').getAttribute('content')
    const version = imprint.locator('.launch-version')
    assert.match(release, /^v[0-9]+[.][0-9]+[.][0-9]+/)
    assert.equal(await version.innerText(), release)
    const before = await imprint.boundingBox()
    assert.ok(await imprint.evaluate(el => el.getAnimations({ subtree: true }).length > 0))
    await page.screenshot({ path: '.cache/launch-boot.png' })
    // Even with the main script deliberately delayed, the hosted page
    // requests its adapter. Lit must claim that request exactly once.
    await page.waitForFunction(() => window.noAdapter !== undefined)
    assert.equal(await page.evaluate(() => customElements.get('cascade-lab') === undefined), true)
    resume()
    await cover.locator('video.playing').waitFor()
    assert.equal(await version.innerText(), release)
    assert.deepEqual(await imprint.boundingBox(), before, 'The title should not jump when Lit takes over')
    assert.ok(await cover.locator('video').evaluate(v => v.muted && !v.paused))
    await app.evaluate(el => el.lab.onLoading(3, 'Loading terrain and textures'))
    const meter = cover.getByRole('progressbar', { name: 'Loading simulation' })
    assert.equal(await meter.getAttribute('aria-valuetext'), 'Step 3 of 6, Loading terrain and textures')
    assert.deepEqual(await meter.evaluate(p => [p.value, p.max]), [2, 6])
    await page.screenshot({ path: '.cache/launch-loading.png' })
    await app.getByRole('button', { name: 'Close Simulation' }).click()
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await cover.locator('video').waitFor({ state: 'detached' })
    assert.equal(await imprint.evaluate(el => el.getAnimations({ subtree: true }).length), 0)
    await page.screenshot({ path: '.cache/launch-reduced.png' })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await cover.locator('video.playing').waitFor()
    const middle = await app.evaluate(el => {
      const title = el.querySelector('launch-status')
      el.lab.onLoading(6, 'Rendering the first frame')
      el.lab.ready = true
      el.lab.onStats()
      const fade = title.getAnimations()[0]
      fade.pause()
      fade.currentTime = fade.effect.getTiming().duration / 2
      const opacity = Number(getComputedStyle(title).opacity)
      fade.finish()
      return opacity
    })
    assert.ok(middle > 0 && middle < 1, 'The live canvas should show through during handoff')
    await cover.waitFor({ state: 'hidden' })
    assert.equal(await cover.locator('video').count(), 0)
    assert.equal(await imprint.evaluate(el => el.getAnimations({ subtree: true }).length), 0)

    // A device failure can also arrive after the opening has disappeared.
    assert.equal(await page.evaluate(() => window.requests), 1)
    await page.evaluate(() => window.noAdapter())
    await retry.waitFor()
    assert.match(await cover.getByRole('alert').innerText(), /WebGPU is unavailable/)
    for (const [width, height] of [[390, 844], [320, 480], [640, 320], [384, 216]]) {
      await page.setViewportSize({ width, height })
      await retry.click({ trial: true })
      assert.ok(await cover.getByRole('alert').locator('p').evaluate(p => p.scrollHeight <= p.clientHeight + 1))
    }
    await page.screenshot({ path: '.cache/launch-retry.png' })
    offline = true
    await Promise.all([page.waitForEvent('domcontentloaded'), retry.click()])
    assert.match(await cover.getByRole('alert').innerText(), /simulator couldn’t load/)
    await retry.click({ trial: true })
    assert.deepEqual(errors, [])
    console.log('Launch artwork, stage count, controls, reduced motion, reveal and both retry paths passed')
  } finally {
    resume()
    await page.close()
  }
  await checkPhoneFailure(browser, origin)
}

// Distinguish an interrupted GPU launch from an application reload loop.
// Keep the original high profile even when replaying a failure in this tab.
async function checkPhoneFailure(browser, origin) {
  const page = await browser.newPage({
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Safari/604.1',
    viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce',
  })
  const errors = []
  const navigations = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('framenavigated', frame => {
    if (frame === page.mainFrame()) navigations.push(frame.url())
  })
  await page.route(`${origin}**`, route => {
    const file = new URL(route.request().url()).pathname.slice(1)
    return route.fulfill({ path: `dist/${file || 'index.html'}` })
  })
  const saved = JSON.stringify({ quality: 'Ultra', edge: 3840, fps: 0 })
  await page.addInitScript(profile => {
    if (!sessionStorage.getItem('initialized')) {
      localStorage.setItem('cascade.device.v1', profile)
      sessionStorage.setItem('initialized', 'true')
    }
    window.requests = []
    Object.defineProperty(navigator, 'gpu', { value: {
      requestAdapter: async (...args) => {
        window.requests.push(args)
        return null
      },
    } })
  }, saved)
  try {
    const app = page.locator('cascade-lab')
    const status = app.locator('launch-status')
    await page.goto(origin)
    for (const retry of [false, true]) {
      const alert = status.getByRole('alert')
      await alert.waitFor()
      assert.match(await alert.innerText(), /2\/6 · Starting graphics/i)
      assert.match(await alert.innerText(), /WebGPU did not provide a graphics device/i)
      const state = await app.evaluate(({ lab }) => ({
        calls: window.requests, lite: lab.liteStart, edge: lab.budget.limits.edge,
        stored: localStorage.getItem('cascade.device.v1'),
        marked: !!sessionStorage.getItem('waterfallsim.graphics-opening'),
      }))
      assert.deepEqual(state, { calls: [[]], lite: retry, edge: retry ? 640 : 3840, stored: saved, marked: true })
      if (!retry) await Promise.all([
        page.waitForEvent('domcontentloaded'),
        status.getByRole('button', { name: 'Try again' }).click(),
      ])
    }
    assert.deepEqual(navigations, [origin, origin])
    assert.deepEqual(errors, [])
    await page.screenshot({ path: '.cache/phone-retry.png' })
    console.log('Apple startup error, single adapter request, retry budget and saved profile passed')
  } finally {
    await page.close()
  }
}
