import { chromium } from 'playwright-core'
import { strict as assert } from 'node:assert'
import { mkdir } from 'node:fs/promises'

// Exercise a fresh browser profile. This never connects to an existing tab.
export async function smokeTest(url) {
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
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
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
    await mkdir('.cache', { recursive: true })
    const button = (name) => page.getByRole('button', { name, exact: true })
    await page
      .locator('.stats')
      .getByText(/WebGPU|Preview/)
      .waitFor()
    assert.match(await page.locator('.stats').innerText(), /WebGPU/, await page.locator('body').innerText())
    console.log('First frame', await page.locator('.stats').innerText())
    await button('Pause').click()
    await page.screenshot({ path: '.cache/start.png' })
    await button('Live math').click()
    await page.getByText('Live equations').waitFor()
    const time = page.locator('live-math header b')
    const frozen = await time.textContent()
    await button('Advance one step (.)').click()
    await page.getByText(frozen, { exact: true }).waitFor({ state: 'hidden' })
    assert.ok(Math.abs(parseFloat(await time.textContent()) - parseFloat(frozen) - 1 / 120) < 0.001)
    const shot = page.waitForEvent('download')
    await button('Save PNG (C)').click()
    const capture = await shot
    assert.match(capture.suggestedFilename(), /^Cascade-.*png$/)
    await capture.saveAs('.cache/snapshot.png')
    const studio = page.locator('scene-studio')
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
    await button('Splash').click()
    await page.mouse.click(560, 710)
    await page.keyboard.press('b')
    await page.getByText(/Frozen orbit · B/).waitFor()
    await button('Resume').click()
    await button('Pause').click()
    await button('Reset camera (R)').click()
    await button('Live math').click()
    await button('Next preset').click()
    await page.getByText('Golden Hour', { exact: true }).waitFor()
    assert.equal(await page.locator('flow-select select').first().inputValue(), 'Water')
    await button('Render').click()
    await button('Anti-aliasing · FXAA').click()
    assert.equal(await page.locator('flow-select select').first().inputValue(), 'Ultra photorealistic')
    await button('Camera & motion').click()
    await page.locator('flow-select select').nth(3).selectOption('Drift')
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
    await button('Pull out').click()
    await button('Quench').click()
    await button('Orbit').click()
    await button('Previous preset').click()
    await button('Previous preset').click()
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
