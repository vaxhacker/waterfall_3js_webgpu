import assert from 'node:assert/strict'
import { copyFile, mkdtemp, readFile, rename, rm } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

// Exercise the shipped page while the script and WebGPU adapter are
// independently pending. tests/startup.mjs covers real GPU completion.
export async function checkLaunch(browser) {
  await checkOfflineLaunch(browser)
  const origin = 'https://waterfallsim.test/'
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  const app = page.locator('cascade-lab')
  const cover = app.locator('launch-status')
  const retry = cover.getByRole('button', { name: 'Try again' })
  const html = await readFile('dist/index.html', 'utf8')
  const main = html.match(/<script type="module" src="([^"]+)"/)?.[1]
  assert.ok(main, 'The hosted page needs a main script')
  let resume
  let offline = false
  const slow = new Promise((resolve) => { resume = resolve })
  await page.route(`${origin}**`, async (route) => {
    const file = new URL(route.request().url()).pathname.slice(1)
    if (file === main) {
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
    // Chrome may have only just started, so the page asks once more before it gives up.
    await page.waitForFunction(() => window.requests === 2)
    await page.evaluate(() => window.noAdapter())
    await retry.waitFor()
    assert.match(await cover.getByRole('alert').innerText(), /WebGPU is unavailable/)
    assert.equal(await cover.locator('.lost-drop').isVisible(), false, 'A failure after startup keeps the recovery screen')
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
  await checkRetry(browser, origin)
}

// Try again brings an edited scene back. A scene that stops again right away
// gives way to the default one, so nobody is held in a loop.
async function checkRetry(browser, origin) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route(`${origin}**`, route => {
    const file = new URL(route.request().url()).pathname.slice(1)
    return route.fulfill({ path: `dist/${file || 'index.html'}` })
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: () => new Promise(() => {}) } })
    const now = performance.now.bind(performance)
    window.later = 0
    performance.now = () => now() + window.later
  })
  const app = page.locator('cascade-lab')
  const opened = async () => {
    // By then the history of this tab has brought its scene back, or not.
    await page.waitForFunction(() => document.querySelector('cascade-lab')?.edits.store)
    return app.evaluate(({ lab, macrosOpen, message }) => ({
      index: lab.index, flow: lab.settings.flow, macros: macrosOpen, message, address: location.href,
    }))
  }
  // Draw the first frame, and keep the picture going for a number of seconds.
  const run = seconds => app.evaluate(({ lab }, seconds) => {
    Object.defineProperty(lab, 'hasDevice', { value: true })
    lab.ready = true
    lab.onStats()
    window.later = seconds * 1000
  }, seconds)
  const edit = () => app.evaluate(el => {
    el.lab.settings = { ...el.lab.settings, flow: 6.3 }
    el.macrosOpen = true
    el.requestUpdate()
  })
  const tryAgain = async () => {
    await app.evaluate(({ lab }) => lab.onError('Graphics device lost.'))
    const retry = app.getByRole('button', { name: 'Try again' })
    // Keyboard navigation on the error screen must leave the pending scene alone.
    const index = await app.evaluate(el => el.lab.index)
    await retry.press('ArrowRight')
    assert.equal(await app.evaluate(el => el.lab.index), index)
    // No window may take the click.
    await retry.click({ trial: true })
    await Promise.all([page.waitForEvent('domcontentloaded'), retry.click()])
    return opened()
  }
  try {
    await page.goto(origin)
    const start = await opened()
    // A link to another scene stays in the address while its scene is edited.
    const address = `${origin}#p=1aqcxaa`
    await page.goto('about:blank')
    await page.goto(address)
    await page.waitForFunction(index => document.querySelector('cascade-lab')?.lab.index !== index, start.index)
    const { index } = await opened()
    const kept = { index, flow: 6.3, macros: true, message: 'Scene restored', address }
    await run(5)
    await edit()
    await app.locator('#macros').waitFor()
    assert.deepEqual(await tryAgain(), kept)
    // A slow first frame can take longer than the 3.2 second notice.
    await page.waitForTimeout(3400)
    assert.equal((await opened()).message, kept.message, 'the launch artwork must not use up the notice')
    await run(60)
    await page.waitForFunction(() => document.querySelector('cascade-lab').message === '')
    assert.deepEqual(await tryAgain(), kept, 'A scene that ran for a minute comes back again')
    assert.deepEqual(await tryAgain(), kept, 'A scene that never got its graphics is not at fault')
    await run(5)
    assert.deepEqual(await tryAgain(), start, 'A second failure right away opens the default scene')
    await run(5)
    assert.deepEqual(await app.evaluate(({ edits, lab }) => {
      const scenes = []
      for (const move of ['undo', 'redo']) {
        edits[move]()
        scenes.push([lab.index, lab.settings.flow])
      }
      return scenes
    }), [[index, 6.3], [start.index, start.flow]], 'The scene that failed is one Undo away')

    // An update brings the scene back its own way. Its first failure is not a second one.
    await edit()
    await Promise.all([page.waitForEvent('domcontentloaded'), app.evaluate(el => {
      const notice = el.shadowRoot.querySelector('release-notice')
      notice.next = '1234567890abcdef'
      notice.seconds = 1
      notice.tick()
    })])
    const updated = { ...start, flow: 6.3, macros: true, message: 'Updated · Scene restored', address: `${origin}index.html` }
    assert.deepEqual(await opened(), updated)
    assert.deepEqual(await tryAgain(), { ...updated, message: 'Scene restored' })
    await run(5)
    assert.deepEqual(await tryAgain(), { ...start, address: `${origin}index.html` })

    // With no room to store the scene, the page reloads as it is. The history of this tab still has the scene.
    await run(60)
    await edit()
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') } })
    assert.deepEqual(await tryAgain(), { ...start, flow: 6.3, address: `${origin}index.html` })

    // A linked scene can fail after obtaining a device but before its first
    // frame. The second Try again must get out of that same failing link.
    await page.goto('about:blank')
    await page.goto(address)
    assert.equal((await opened()).index, index)
    for (const expected of [index, start.index]) {
      await app.evaluate(({ lab }) => { Object.defineProperty(lab, 'hasDevice', { value: true }) })
      assert.equal((await tryAgain()).index, expected)
    }
    assert.equal(page.url(), origin)
    assert.deepEqual(errors, [])
    console.log('Try again kept the scene, gave way after a second failure and survived full storage')
  } finally {
    await page.close()
  }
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
      assert.match(await alert.innerText(), /Sorry, the falls can’t start/)
      assert.match(await alert.innerText(), /WebGPU couldn’t find a graphics device/)
      assert.ok(await status.locator('.lost-drop').isVisible())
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

// Opening dist/offline.html beside the website can hide missing assets.
// Give the download a new name in an otherwise empty directory.
export async function checkOfflineLaunch(browser) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, offline: true })
  const dir = await mkdtemp('.cache/offline-launch-')
  try {
    const file = dir + '/WaterfallSim.html'
    await copyFile('dist/offline.html', file)
    const url = pathToFileURL(file).href
    const external = []
    page.on('request', request => {
      if (request.url() !== url && /^(file|https?):/.test(request.url())) external.push(request.url())
    })
    // Hold the first frame so the cover remains visible on a fast GPU.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: () => new Promise(() => {}) } })
    })
    await page.goto(url, { timeout: 60000 })
    const cover = page.locator('launch-status')
    const video = cover.locator('video')
    await video.waitFor({ state: 'attached' })
    assert.deepEqual(external, [])
    await cover.locator('video.playing').waitFor()
    assert.ok(await video.evaluate(v => v.videoWidth > 0 && v.muted && !v.paused))
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await video.waitFor({ state: 'detached' })
    const decoded = await cover.evaluate(async el => {
      const poster = getComputedStyle(el, '::before').backgroundImage.match(/url\("([^"]+)"\)/)?.[1]
      const icons = ['icon', 'apple-touch-icon'].map(rel => document.querySelector('link[rel="' + rel + '"]')?.href)
      return Promise.all([poster, ...icons].map(async src => {
        if (!src?.startsWith('data:image/')) return false
        const image = new Image()
        image.src = src
        await image.decode()
        return image.naturalWidth > 0
      }))
    })
    assert.deepEqual(decoded, [true, true, true], 'poster, favicon and touch icon')
    const texts = await page.evaluate(async () => {
      const credits = document.createElement('company-credits')
      document.body.append(credits)
      await credits.updateComplete
      const links = credits.shadowRoot.querySelectorAll('aside a[href^="blob:"]')
      return Promise.all([...links].map(async link => (await fetch(link.href)).text()))
    })
    assert.deepEqual(texts, await Promise.all(['LICENSE', 'public/THIRD-PARTY-NOTICES.txt'].map(path => readFile(path, 'utf8'))))
    assert.deepEqual(external, [])
    // The local launcher must keep an explicit startup profile and scene.
    await page.goto('about:blank')
    await rename(file, dir + '/offline.html')
    await copyFile('dist/index.html', dir + '/index.html')
    const suffix = '?lite=ultra#p=ocj9xr'
    await page.goto(pathToFileURL(dir + '/index.html').href + suffix, { waitUntil: 'commit' })
    await page.waitForURL(pathToFileURL(dir + '/offline.html').href + suffix, { timeout: 60000 })
    await page.waitForFunction(() => document.querySelector('cascade-lab')?.lab?.liteStart)
    assert.equal(await page.evaluate(() => JSON.parse(document.querySelector('cascade-lab').lab.json()).preset), 'Niagara · Horseshoe Falls')
    console.log('Standalone launch, poster, icons, Credits and local scene redirect passed')
  } finally {
    await page.close()
    await rm(dir, { recursive: true, force: true })
  }
}
