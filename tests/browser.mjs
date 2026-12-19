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
    const errors = []
    page.on('pageerror', (error) => {
      errors.push(error.message)
      console.error(error.message)
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })
    page.on('crash', () => console.error('Browser renderer crashed'))
    page.on('requestfailed', (r) => console.log(r.url(), r.failure()))
    await page.goto(url, { timeout: 10000 })
    await mkdir('.cache', { recursive: true })
    const button = (name) => page.getByRole('button', { name, exact: true })
    await page
      .locator('.stats')
      .getByText(/WebGPU|Preview/)
      .waitFor({ timeout: 60000 })
    await page.screenshot({ path: '.cache/start.png' })
    assert.match(await page.locator('.stats').innerText(), /WebGPU/, await page.locator('body').innerText())
    console.log('First frame', await page.locator('.stats').innerText())
    await button('Pause').click()
    await button('Live math').click()
    await page.getByText('Live equations').waitFor()
    const time = page.locator('live-math header b')
    const frozen = await time.textContent()
    await button('Advance one step (.)').click()
    await page.getByText(frozen, { exact: true }).waitFor({ state: 'hidden', timeout: 15000 })
    assert.ok(Math.abs(parseFloat(await time.textContent()) - parseFloat(frozen) - 1 / 120) < 0.001)
    const shot = page.waitForEvent('download')
    await button('Save PNG (C)').click()
    assert.match((await shot).suggestedFilename(), /^Cascade-.*png$/)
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
    assert.equal(await page.locator('flow-select select').first().inputValue(), 'Honey')
    await button('Render').click()
    await button('Anti-aliasing · FXAA').click()
    await button('World').click()
    await page.locator('flow-select select').first().selectOption({ label: 'Glacial ice' })
    await button('Fluid').click()
    await page.locator('flow-select select').first().selectOption({ label: 'Plasma' })
    await button('Advanced physics').click()
    await page.getByText('Wave travel').waitFor()
    await button('Minimize controls').click()
    await button('Previous preset').click()
    await page.setViewportSize({ width: 390, height: 844 })
    await button('Simulation').click()
    await page.screenshot({ path: '.cache/mobile.png' })
    await button('Minimize controls').click()
    await button('Skip').click()
    await page.mouse.click(182, 570)
    await page.keyboard.press('h')
    await button('Show controls').click()
    assert.equal(await page.locator('.loading').count(), 0)
    assert.deepEqual(errors, [])
    console.log('Browser smoke test passed')
  } finally {
    await browser.close()
  }
}
