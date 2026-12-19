import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'

// Exercise a fresh browser profile. This never connects to an existing tab.
export async function smokeTest(url) {
  const tour = process.argv.includes('--tour')
  const controlsOnly = process.argv.includes('--controls')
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
    const page = await browser.newPage({
      reducedMotion: tour ? 'no-preference' : 'reduce',
      viewport: tour ? { width: 820, height: 556 } : { width: 1440, height: 900 },
    })
    // SwiftShader may spend tens of seconds finishing a single frame on CI.
    page.setDefaultTimeout(120000)
    const errors = []
    page.on('pageerror', (error) => {
      errors.push(error.message)
      console.error(error.message)
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        errors.push(msg.text())
        console.error(msg.text())
      }
    })
    page.on('crash', () => console.error('Browser renderer crashed'))
    page.on('requestfailed', (r) => console.log(r.url(), r.failure()))
    await page.goto(url, { timeout: 10000 })
    const library = process.argv.includes('--library')
    const compact = library || tour || process.argv.includes('--compact')
    if (compact) {
      // Keep the full desktop UI while limiting raster cost on the software adapter.
      await page.locator('cascade-lab').evaluate((root) => {
        const surface = root.shadowRoot.querySelector('canvas')
        surface.style.cssText = 'width:25vw;height:25vh;transform:scale(4);transform-origin:top left'
        root.shadowRoot.querySelector('[aria-label="Pause"]').click()
      })
    }
    await mkdir('.cache', { recursive: true })
    const button = (name) => page.getByRole('button', { name, exact: true })
    await page
      .locator('.stats')
      .getByText(/WebGPU|Preview/)
      .waitFor()
    assert.match(await page.locator('.stats').innerText(), /WebGPU/, await page.locator('body').innerText())
    console.log('First frame', await page.locator('.stats').innerText())
    if (tour) {
      const toggle = button('Slideshow')
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
      await button('Slideshow settings').click()
      await page.getByLabel('Time per scene', { exact: true }).press('Home')
      await button('Cascade morph').click()
      await button('Close slideshow settings').click()
      await toggle.press('Enter')
      assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
      console.log('Slideshow enabled')
      await page.getByText('Golden Hour', { exact: true }).waitFor()
      console.log('Slideshow selected Golden Hour')
      await toggle.press('Enter')
      assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
      assert.deepEqual(errors, [])
      console.log('Live slideshow advanced and stopped')
      await button('Pause').click()
      await button('Render').click()
      for (const [title, look] of [
        ['Kiln Run', 'PlayStation'],
        ['Tithe of Gold', 'Elden Ring'],
      ]) {
        await page.locator('.scene').press('Enter')
        const search = page.getByLabel('Search presets')
        await search.fill(title)
        await search.press('Enter')
        await page.locator('preset-browser').waitFor({ state: 'detached', timeout: 5000 })
        await page.locator('.scene').getByText(title, { exact: true }).waitFor()
        assert.equal(await page.getByLabel('Texture mode', { exact: true }).inputValue(), look)
      }
      for (const width of [320, 375, 390, 570, 571, 811, 900, 1024, 1440]) {
        await page.setViewportSize({ width, height: 800 })
        const chooser = await page.locator('.chooser').boundingBox()
        const utilities = await page.locator('.utilities').boundingBox()
        assert.ok(chooser.x + chooser.width <= utilities.x, 'Chooser overlaps utilities at ' + width)
      }
      assert.deepEqual(errors, [])
      console.log('Game worlds, keyboard search and compact header spacing passed')
      return
    }
    if (!compact) await button('Pause').click()
    const studio = page.locator('scene-studio')
    if (!controlsOnly) {
      await page.screenshot({ path: '.cache/start.png' })
      await button('Live math').click()
      await page.getByText('Live equations').waitFor()
      const time = page.locator('live-math header b')
      const frozen = await time.textContent()
      assert.equal(await page.locator('live-math dt').count(), 6)
      await page.getByRole('tab', { name: 'Heat & ice', exact: true }).click()
      await page.getByText('Base vent rate').waitFor()
      await page.getByRole('tab', { name: 'Waves', exact: true }).click()
      await page.locator('live-math summary').click()
      await button('LFO A · Flow rate').click()
      await button('LFO B · Flow rate').click()
      await button('LFO').click()
      assert.equal(await page.locator('.maplist button').count(), 2)
      await button('Clear all mappings').click()
      await button('Fluid').click()
      assert.equal(await button('Slideshow').getAttribute('aria-pressed'), 'false')
      await page.locator('.scene').click()
      await page.getByLabel('Preset category').selectOption('Space')
      const preview = page.locator('preset-browser canvas')
      await page.locator('preset-browser .card').filter({ hasText: 'Lunar Falls' }).hover()
      await page.locator('preset-browser canvas[data-time]').waitFor()
      const start = await preview.getAttribute('data-time')
      await page.locator(`preset-browser canvas[data-time="${start}"]`).waitFor({ state: 'detached' })
      assert.equal(await time.textContent(), frozen)
      await page.screenshot({ path: '.cache/gallery-live.png' })
      await page.keyboard.press('Escape')
      await button('Slideshow settings').click()
      const settings = page.locator('slide-settings')
      await settings.getByText('Cascade morph', { exact: true }).hover()
      await settings.locator('canvas[data-time]').waitFor()
      const startPreview = await settings.locator('canvas').getAttribute('data-time')
      await settings.locator(`canvas[data-time="${startPreview}"]`).waitFor({ state: 'detached' })
      await page.screenshot({ path: '.cache/slide-live.png' })
      assert.equal(await time.textContent(), frozen)
      await button('Close slideshow settings').click()
      console.log('Math, dual LFO and animated hover preview passed')
      await button('Advance one step (.)').click()
      await page.getByText(frozen, { exact: true }).waitFor({ state: 'hidden' })
      assert.ok(Math.abs(parseFloat(await time.textContent()) - parseFloat(frozen) - 1 / 120) < 0.001)
      if (library) {
        assert.deepEqual(errors, [])
        console.log('Library, transition preview, paused simulation and single step passed')
        return
      }
      const shot = page.waitForEvent('download')
      await button('Save PNG (C)').click()
      const capture = await shot
      assert.match(capture.suggestedFilename(), /^Cascade-.*png$/)
      await capture.saveAs('.cache/snapshot.png')
      await button('Turn world upside down (I)').click()
      await button('View / copy scene JSON (J)').click()
      assert.equal(JSON.parse(await studio.locator('textarea').inputValue()).settings.inverted, true)
      await studio.locator('input[type=file]').setInputFiles('.cache/snapshot.png')
      await studio.getByText(/Loaded snapshot/).waitFor()
      const embedded = JSON.parse(await studio.locator('textarea').inputValue())
      assert.equal(embedded.settings.inverted, false)
      assert.equal(embedded.preset, 'Hidden Sanctuary')
      assert.ok(embedded.physics.paused)
      await button('Apply').click()
      await page.locator('live-math input').first().press('ArrowRight')
      await button('Randomize (X)').click()
      await button('All random').click()
      await button('Randomize scene').click()
      await page.keyboard.press('j')
      await studio.locator('textarea').fill(JSON.stringify(embedded))
      await button('Apply').click()
      console.log('PNG, scene editing and randomization passed')
      await button('Live math').click()
    }
    console.log('Testing splash and orbit')
    await button('Splash').click()
    await page.mouse.click(560, 710)
    await page.keyboard.press('b')
    await page.getByText(/Frozen orbit · B/).waitFor()
    await button('Resume').click()
    await button('Pause').click()
    await button('Reset camera (R)').click()
    console.log('Splash and orbit passed')
    await button('Next preset').click()
    await page.getByText('Golden Hour', { exact: true }).waitFor()
    assert.equal(await page.locator('flow-select select').first().inputValue(), 'Water')
    await button('Render').click()
    await button('Anti-aliasing · FXAA').click()
    await page.getByLabel('Filter', { exact: true }).selectOption('BBS ANSI')
    await page.getByLabel('Filter', { exact: true }).selectOption('None')
    await button('Interface glass').click()
    await page.getByLabel('Window theme').selectOption('Aero glass')
    await button('Interface glass').click()
    assert.equal(await page.locator('flow-select select').first().inputValue(), 'Ultra photorealistic')
    console.log('Display filters and UI theme passed')
    await button('Camera & motion').click()
    await page.getByLabel('Camera path', { exact: true }).selectOption('Drift')
    await button('Reset camera (R)').click()
    await button('World').click()
    await page.locator('flow-select select').nth(1).selectOption({ label: 'Glacial ice' })
    await button('Weather & storms').click()
    await page.locator('flow-select select').last().selectOption('Snow')
    await button('Vegetation & hemp').click()
    await page.getByText('Hemp height').waitFor()
    await button('Fluid').click()
    await page.locator('flow-select select').first().selectOption({ label: 'Plasma' })
    await button('Advanced physics').click()
    await page.getByText('Wave travel').waitFor()
    await button('Stones & balls').click()
    await page.locator('flow-select select').last().selectOption('Rubber')
    await button('Minimize controls').click()
    await button('Next preset').click()
    await page.getByText('Ember Grotto', { exact: true }).waitFor()
    console.log('Switched landscapes and applied advanced controls')
    await button('Stick').click()
    await button('Toss into fire').click()
    await page.keyboard.press('j')
    const heated = JSON.parse(await studio.locator('textarea').inputValue())
    assert.equal(heated.physics.hearth.state, 'Airborne')
    assert.equal(heated.settings.fire, true)
    await button('Close').click()
    await button('Pick up').click()
    await button('Toss into pool').click()
    await button('Orbit').click()
    await button('Previous preset').click()
    await button('Previous preset').click()
    await button('Stick').click()
    assert.equal(await button('Toss into fire').count(), 0)
    await page.keyboard.press('j')
    const untouched = JSON.parse(await studio.locator('textarea').inputValue())
    assert.equal(untouched.settings.fire, false)
    assert.equal(untouched.physics.hearth.state, 'Ready')
    await button('Close').click()
    await page.mouse.click(640, 680)
    await page.keyboard.press('j')
    const tossed = JSON.parse(await studio.locator('textarea').inputValue())
    assert.equal(tossed.settings.fire, false)
    assert.equal(tossed.physics.hearth.destination, 'Pool')
    assert.equal(tossed.physics.hearth.state, 'Airborne')
    await button('Close').click()
    await button('Orbit').click()
    console.log('Stick controls passed')
    await page.setViewportSize({ width: 390, height: 844 })
    await button('Simulation').click()
    await page.screenshot({ path: '.cache/mobile.png' })
    await button('Minimize controls').click()
    await button('Skip').click()
    await page.mouse.click(182, 570)
    await page.keyboard.press('h')
    await button('Show controls').click()
    assert.deepEqual(await page.locator('.loading').allTextContents(), [])
    assert.deepEqual(errors, [])
    console.log('Browser smoke test passed')
  } finally {
    await browser.close()
  }
}
