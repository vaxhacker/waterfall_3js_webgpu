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
  async function shot(name) {
    await page.mouse.move(1, 1)
    await face.screenshot({ path: '.cache/px24-' + name + '.png' })
  }
  async function setField(name, value) {
    const field = face.getByLabel(name, { exact: true })
    await field.fill(String(value))
    await field.press('Enter')
  }
  assert.equal(await pattern(), null)
  assert.equal(await face.locator('step-values').count(), 4)
  await shot('ready')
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
  assert.equal(await face.locator('step-values[dials]').count(), 4)
  assert.equal(await face.locator('panel-dial').count(), 8)
  const grid = face.locator('.bars').first()
  const { x, y, width, height } = await grid.boundingBox()
  await page.mouse.move(x + 2, y + height - 1)
  await page.mouse.down()
  await page.mouse.move(x + width - 2, y + 1)
  await page.mouse.up()
  const values = (await pattern()).lanes[0].values
  assert.ok(values.every((v, j) => !j || v > values[j - 1]), 'drag fills skipped steps')
  await page.setViewportSize({ width: 840, height: 960 })
  const drawn = await pattern()
  await button('Bars').click()
  assert.equal(await face.locator('step-values[dials]').count(), 0)
  assert.deepEqual(await pattern(), drawn)
  await shot('draw')
  await button('Dials').click()
  const second = face.getByRole('slider', { name: 'A step 2', exact: true })
  const box = await second.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  assert.deepEqual(await pattern(), drawn, 'selecting a dial does not overwrite it')
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 4)
  await page.mouse.up()
  const turned = (await pattern()).lanes[0].values
  assert.ok(turned[1] > values[1] && turned[1] < values[1] + 30)
  assert.deepEqual(turned.slice(2), values.slice(2))
  const lengthDial = face.getByRole('slider', { name: 'Length dial' })
  await lengthDial.press('ArrowLeft')
  assert.equal((await pattern()).lanes[0].length, 23)
  await face.getByRole('slider', { name: 'A step 1', exact: true }).press('End')
  assert.equal((await pattern()).lanes[0].values[0], 100)
  await setField('Length', 7)
  assert.equal(await lengthDial.inputValue(), '7')
  await shot('seven')
  assert.equal((await pattern()).lanes[0].length, 7)
  await button('Mute lane A').click()
  assert.equal((await pattern()).lanes[0].muted, true)
  await shot('mute')
  await button(/Map lane D/).click()
  const search = face.getByRole('searchbox')
  await shot('destinations')
  await button('Audio').click()
  await shot('audio')
  await search.fill('audioSteelNote')
  await shot('blocked')
  assert.equal(await face.locator('.matches button').count(), 0)
  await search.press('Escape')
  await button('Visual').click()
  await shot('visual')
  await page.setViewportSize({ width: 375, height: 960 })
  await shot('phone-picker')
  await search.fill('Exposure')
  await shot('exposure')
  await button(/VIS Exposure exposure$/).click()
  assert.equal((await pattern()).lanes[3].key, 'exposure')
  await setField('Length', 12)
  await setField('Glide %', 80)
  await shot('phone-edit')
  await page.setViewportSize({ width: 840, height: 960 })
  await button('Mute lane A').click()
  await button('Edit lane C').click()
  await button('Copy').click()
  await button('Edit lane D').click()
  await button('Paste').click()
  await button('Invert').click()
  const lanes = (await pattern()).lanes
  assert.deepEqual(lanes[3].values, lanes[2].values.map((v, i) => i < 12 ? 100 - v : v),
    'invert changes only the active steps')
  await shot('invert')
  await button(/Map lane B/).click()
  await button('Audio').click()
  await face.locator('.matches button').filter({ hasText: 'audioCutoff' }).click()
  assert.equal((await pattern()).lanes[1].key, 'audioCutoff')
  await setField('Length', 15)
  await setField('Glide %', 55)
  await face.getByRole('combobox').selectOption('3')
  await setField('Swing %', 32)
  await button('Sync').click()
  await page.evaluate(() => { window.time += 2 })
  await shot('sync')
  await button(/Map lane C/).click()
  await button('Visual').click()
  await face.locator('.matches button').filter({ hasText: 'vtMosaic' }).click()
  await setField('Length', 18)
  await button('Rotate right').click()
  assert.equal((await pattern()).lanes[2].key, 'vtMosaic')
  await shot('mosaic')
  await page.setViewportSize({ width: 375, height: 960 })
  await shot('phone-sync')
  await page.setViewportSize({ width: 840, height: 960 })
  await face.evaluate(el => { el.running = false })
  await shot('pause')
  await button(/Stop/).click()
  await shot('stop')
  assert.equal((await pattern()).on, false)
  assert.deepEqual(errors, [])
  console.log('PX-24 playback, layouts, painting, keyboard, routing and stop passed')
} finally {
  await browser.close()
}
