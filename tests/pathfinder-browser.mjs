// Run after npm run build. Use --headed on machines where headless Chrome
// cannot composite a WebGPU canvas into a screenshot.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import { launcher } from './app-launcher.mjs'

const browser = await chromium.launch({
  channel: 'chrome', headless: !process.argv.includes('--headed'),
  args: ['--enable-unsafe-webgpu', '--enable-gpu', '--use-angle=vulkan', '--use-vulkan=native',
    '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--disable-vulkan-surface'],
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
const errors = []
page.on('pageerror', e => errors.push(e.message))
page.setDefaultTimeout(45000)
await mkdir('.cache', { recursive: true })
const app = page.locator('cascade-lab')
const ui = app.locator('studio-window#pathfinder pathfinder-studio')
const dialog = ui.locator('dialog')
const button = name => dialog.getByRole('button', { name, exact: true })
const shot = async name => {
  await page.screenshot({ path: `.cache/pathfinder-${name}.jpg`, quality: 94 })
  console.log(name)
}
const pad = (index, value) => page.evaluate(([i, level]) => { window.pad.buttons[i].value = level }, [index, value])
const recording = active => dialog.locator(`.rec[aria-pressed="${active}"]`).waitFor()
try {
  await page.goto(new URL('../dist/offline.html#p=cwmo43', import.meta.url).href, { timeout: 120000 })
  await page.waitForFunction(() => {
    const root = document.querySelector('cascade-lab')
    if (root?.error) throw Error(root.error)
    return root?.lab?.ready
  }, undefined, { polling: 300, timeout: 220000 })
  await page.evaluate(() => {
    window.pad = { id: 'Test pad', index: 0, mapping: 'standard', connected: true, axes: [0,0,0,0],
      buttons: Array.from({ length: 17 }, () => ({ value: 0, pressed: false })) }
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [window.pad] })
  })
  await launcher(app).choose('pathfinder')
  await ui.getByText('Fly free', { exact: true }).click()
  await recording(false)
  await page.waitForFunction(() => !!document.querySelector('cascade-lab').lab.pilot)
  await shot('1440')
  await page.keyboard.press('r')
  await recording(true)
  assert.equal(await dialog.evaluate(el => getComputedStyle(el).backgroundColor), "rgba(0, 0, 0, 0)", "Keyboard focus leaves the canopy clear")
  const start = await ui.evaluate(el => el.flight.eye.z)
  await page.keyboard.down('w')
  await page.waitForFunction(z => document.querySelector('cascade-lab').lab.pilot.eye.z < z - .7, start)
  await page.keyboard.up('w')
  await shot('record')
  await pad(8, 1)
  await recording(false)
  await pad(8, 0)
  assert.equal(await ui.evaluate(el => el.stored.length), 1)
  await button('Play or pause rail').click()
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.pilot.time > .04)
  await button('Controls').click()
  await dialog.getByText('Test pad').waitFor()
  await page.evaluate(() => { window.pad.axes[2] = .78 })
  await dialog.locator('.scope output').filter({ hasText: /7\d%/ }).waitFor()
  await shot('controls')
  await page.evaluate(() => { window.pad.axes[2] = 0 })
  await button('Back').click()
  await dialog.locator('nav select').selectOption('0')
  await button('Edit rail plan').click()
  const plot = await dialog.locator('.plot').boundingBox()
  const old = await ui.evaluate(el => JSON.stringify(el.flight.track))
  await page.mouse.move(plot.x + .5 * plot.width, plot.y + .76 * plot.height)
  await page.mouse.down()
  await page.mouse.move(plot.x + .55 * plot.width, plot.y + .83 * plot.height, { steps: 3 })
  await page.mouse.up()
  assert.notEqual(await ui.evaluate(el => JSON.stringify(el.flight.track)), old)
  await shot('track')
  await button('Save copy').click()
  await button('Ride').click()
  await button('Clean').click()
  await button('Return to cockpit').click()
  await button('Exit').click()
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(await app.evaluate(el => !!el.lab.pilot || el.hasAttribute('piloting')), false)
  const download = page.waitForEvent('download')
  await ui.getByText('Export', { exact: true }).click()
  const file = await download
  assert.match(file.suggestedFilename(), /-pathfinder-[0-9]+[.]json$/)
  page.once('dialog', async prompt => { await prompt.accept() })
  await ui.getByText('Remove', { exact: true }).click()
  await ui.getByText(/^Removed · /).waitFor()
  await ui.locator('input[type=file]').setInputFiles(await file.path())
  await ui.getByText(/^Saved · Rail/).waitFor()
  const shell = app.locator('studio-window#pathfinder')
  await shell.getByRole('button', { name: /^Close / }).first().click()
  await launcher(app).choose('pathfinder')
  await ui.getByText('Fly free', { exact: true }).click()
  await recording(false)
  assert.equal(await ui.evaluate(el => el.stored.length), 2)
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => document.querySelector('cascade-lab').shadowRoot.querySelector("canvas").width <
    document.querySelector('cascade-lab').shadowRoot.querySelector("canvas").height)
  await shot('390')
  await button('Controls').click()
  await shot('phone-controls')
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  await page.keyboard.press('Escape')
  await recording(false)
  await page.waitForFunction(el => el.pad.device.hasPad, await ui.elementHandle())
  await pad(1, 1)
  await dialog.waitFor({ state: 'hidden' })
  assert.deepEqual(errors, [])
  console.log('PATHFINDER passed')
} catch (error) {
  await shot('failure')
  throw error
} finally {
  await browser.close()
}
