import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { chromium } from 'playwright-core'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import './src/ui/px24-studio'
    import { defaults } from './src/sim/settings'
    import { modulate, retune } from './src/sim/modulation'
    const panel = document.createElement('px24-studio')
    panel.settings = { ...defaults, audioTempo: 120 }
    window.time = 12
    panel.readTime = () => window.time
    panel.running = true
    panel.addEventListener('tune', ({ detail }) => {
      panel.settings = retune(panel.settings, { ...panel.settings, ...detail }, window.time)
    })
    window.frame = () => modulate(panel.settings, window.time)
    document.body.append(panel)
  ` },
  bundle: true, write: false, format: 'iife', target: 'es2022', plugins: [litStyles],
  loader: { '.bin': 'binary', '.svg': 'dataurl', '.webp': 'dataurl', '.wgsl': 'text' },
})
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 840, height: 720 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(8000)
  await page.setContent('<!doctype html><body style="margin:0">')
  await page.addScriptTag({ content: outputFiles[0].text })
  const face = page.locator('px24-studio')
  const button = name => face.getByRole('button', { name, exact: typeof name === 'string' })
  const pattern = () => face.evaluate(el => el.settings.px24)
  assert.equal(await pattern(), null)
  await button(/Run/).click()
  assert.equal(await page.evaluate(() => window.frame().audioSpray), 14)
  await page.evaluate(() => { window.time += 1 / 8 })
  await face.locator('.bars').first().locator('[data-head]:nth-child(2)').waitFor()
  assert.equal(await page.evaluate(() => window.frame().audioSpray), 21)
  for (const width of [840, 540, 375, 300]) {
    await page.setViewportSize({ width, height: 900 })
    await face.screenshot({ path: `.cache/px24-${width}.png` })
    assert.ok(await face.evaluate(el => el.scrollWidth <= el.clientWidth), `${width} wide`)
  }
  const grid = face.locator('.bars').first()
  const { x, y, width, height } = await grid.boundingBox()
  await page.mouse.move(x + 2, y + height - 1)
  await page.mouse.down()
  await page.mouse.move(x + width - 2, y + 1)
  await page.mouse.up()
  const values = (await pattern()).lanes[0].values
  assert.ok(values.every((v, j) => !j || v > values[j - 1]), 'drag fills skipped steps')
  await face.getByRole('slider', { name: 'A step 1', exact: true }).press('End')
  assert.equal((await pattern()).lanes[0].values[0], 100)
  await face.getByLabel('Length').fill('7')
  await face.getByLabel('Length').press('Enter')
  assert.equal((await pattern()).lanes[0].length, 7)
  await button('Mute lane A').click()
  assert.equal((await pattern()).lanes[0].muted, true)
  await button(/Map lane D/).click()
  await face.getByRole('searchbox').fill('Exposure')
  await button(/VIS Exposure exposure$/).click()
  assert.equal((await pattern()).lanes[3].key, 'exposure')
  await button(/Stop/).click()
  assert.equal((await pattern()).on, false)
  assert.deepEqual(errors, [])
  console.log('PX-24 playback, layouts, painting, keyboard, routing and stop passed')
} finally {
  await browser.close()
}
