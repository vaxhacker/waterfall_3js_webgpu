import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import './src/ui/px24-studio'
    import { defaults } from './src/sim/settings'
    import { modulate, retune } from './src/sim/modulation'
    import { readPattern } from './src/sim/px24'
    const panel = document.createElement('px24-studio')
    panel.settings = { ...defaults, audioTempo: 120, audioSwing: 0 }
    window.time = 12
    panel.readTime = () => window.time
    panel.running = true
    panel.addEventListener('tune', ({ detail }) => {
      panel.settings = retune(panel.settings, { ...panel.settings, ...detail }, window.time)
    })
    window.savedPattern = () => readPattern(JSON.parse(JSON.stringify(panel.settings.px24)))
    window.frame = () => modulate(panel.settings, window.time)
    document.body.append(panel)
  ` },
  bundle: true, write: false, format: 'iife', target: 'es2022', plugins: [litStyles],
  loader: { '.bin': 'binary', '.svg': 'dataurl', '.webp': 'dataurl', '.wgsl': 'text' },
})
const browser = await launchChrome({ channel: 'chrome', headless: true })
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
  assert.equal(await face.locator('step-values').count(), 2)
  assert.equal(await face.locator('step-values [role=slider]').count(), 48)
  await shot('ready')
  await button(/Run/).click()
  assert.deepEqual(await page.evaluate(() => [window.frame().audioRoar, window.frame().mist]), [69, 38])
  await page.evaluate(() => { window.time += 1 / 8 })
  await face.locator('.bars').first().locator('[data-head]:nth-child(2)').waitFor()
  assert.deepEqual(await page.evaluate(() => [window.frame().audioRoar, window.frame().mist]), [80, 34])
  for (const width of [840, 720, 540, 375, 300]) {
    await page.setViewportSize({ width, height: 900 })
    await page.mouse.move(1, 1)
    await face.screenshot({ path: `.cache/px24-${width}.png` })
    assert.ok(await face.evaluate(el => el.scrollWidth <= el.clientWidth), `${width} wide`)
    const cell = await face.locator('step-values [role=slider]').first().boundingBox()
    console.log(`${width}px panel · step target ${cell.width.toFixed(1)} × ${cell.height}px`)
  }
  assert.equal(await face.locator('step-values[dials]').count(), 0)
  assert.equal(await face.locator('panel-dial').count(), 5)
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
  assert.equal(await face.locator('step-values[dials]').count(), 0)
  assert.deepEqual(await pattern(), drawn)
  await shot('draw')
  for (const label of ['Dials','Bars','Copy','Paste','Invert','Random','Clear','Sync','Cut','Smooth','Rotate right','Rotate left'])
    assert.equal(await button(label).count(), 0, label)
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
  const glide = face.getByRole('slider', { name: 'Lane B Glide' })
  assert.equal(await face.locator('.glide input').count(), 2)
  await glide.press('Home')
  assert.equal((await pattern()).lanes[1].glide, 0)
  await glide.press('End')
  assert.equal((await pattern()).lanes[1].glide, 100)
  await button('Find a destination for lane B').click()
  const search = page.getByRole('combobox', { name: 'Search settings or apps' })
  for (const key of ['audioSteelNote', 'audioRoar']) {
    await search.fill(key)
    await page.getByRole('option').first().and(page.locator('[aria-disabled=true]')).waitFor()
    assert.equal((await pattern()).lanes[1].key, 'mist')
  }
  await search.fill('exposure')
  await search.press('Enter')
  assert.equal((await pattern()).lanes[1].key, 'exposure')
  await setField('Length', 12)
  await button('Mute lane A').click()
  await button('Edit lane A').click()
  await button(/Destination A/).click()
  await search.fill('audioCutoff')
  await search.press('Enter')
  assert.equal((await pattern()).lanes[0].key, 'audioCutoff')
  const rate = face.getByRole('slider', { name: 'Rate', exact: true })
  await rate.press('End')
  assert.equal((await pattern()).division, 8)
  assert.equal(await rate.getAttribute('aria-valuetext'), '1/32')
  await face.evaluate(el => { el.settings = { ...el.settings, audioTempo: 105, audioSwing: 28 } })
  await button(/Master clock.*105 BPM.*28% swing/).waitFor()
  await face.evaluate(el => { el.running = false })
  await shot('pause')
  await button(/Stop/).click()
  await shot('stop')
  assert.equal((await pattern()).on, false)
  const saved = await pattern()
  await button('Seven Falls preset').click()
  assert.deepEqual((await pattern()).lanes.map(lane => lane.length), [7, 5])
  assert.equal((await pattern()).on, false)
  assert.equal((await pattern()).sync, true)
  await button('Long Swell preset').click()
  await button('Restore pattern').click()
  assert.deepEqual(await pattern(), saved)
  await face.evaluate(el => { el.running = true })
  await button(/Run/).click()
  await button('Edit lane B').click()
  await page.setViewportSize({ width: 1120, height: 1080 })
  const programs = ['Cascade', 'Long Swell', 'Seven Falls', 'Glass Rain', 'Prism Drift', 'Tape Bloom', 'Shale Steps', 'Night Fog']
  for (const [i, name] of programs.entries()) {
    const key = button(name + ' preset')
    await key.click()
    assert.equal(await key.getAttribute('aria-pressed'), 'true')
    const active = await pattern()
    assert.equal(active.on, true)
    assert.equal(active.lanes.length, 2)
    assert.deepEqual(await page.evaluate(() => window.savedPattern()), active)
    await page.evaluate(() => { window.time += 1.375 })
    await shot('preset-' + (i + 1))
  }
  await page.setViewportSize({ width: 390, height: 1200 })
  await button('Prism Drift preset').click()
  await shot('phone-prism')
  await shot('phone-bars')
  await page.setViewportSize({ width: 1080, height: 1080 })
  await button('Cascade preset').click()
  await shot('full-bars')
  const phone = await browser.newPage({ viewport: { width: 375, height: 850 }, hasTouch: true, isMobile: true })
  phone.setDefaultTimeout(8000)
  phone.on('pageerror', e => errors.push(e.message))
  await phone.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0">')
  await phone.addScriptTag({ content: outputFiles[0].text })
  const panel = phone.locator('px24-studio')
  await panel.getByRole('button', { name: /Run/ }).tap()
  const before = await phone.evaluate(() => window.savedPattern())
  await panel.getByRole('slider', { name: 'B step 12', exact: true }).tap()
  const painted = await phone.evaluate(() => window.savedPattern())
  assert.ok(Math.abs(painted.lanes[1].values[11] - 50) < 3)
  before.lanes[1].values[11] = painted.lanes[1].values[11]
  assert.deepEqual(painted, before, 'a tap paints a single step')
  const selection = panel.getByLabel('Step', { exact: true })
  assert.equal(await selection.inputValue(), '12')
  await selection.tap()
  await selection.fill('17')
  const value = panel.getByLabel('Value %', { exact: true })
  await value.tap()
  await value.fill('76')
  await value.press('Enter')
  before.lanes[1].values[16] = 76
  assert.deepEqual(await phone.evaluate(() => window.savedPattern()), before, 'exact entry changes only B17')
  await phone.setViewportSize({ width: 375, height: 1200 })
  await panel.screenshot({ path: '.cache/px24-touch.png' })
  assert.deepEqual(errors, [])
  console.log('WF-24 two-track playback, layouts, painting, keyboard, routing, preset round trips and stop passed')
} finally {
  await browser.close()
}
