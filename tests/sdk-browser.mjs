import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { checkInstalledEQ } from './sdk-audio-browser.mjs'

async function controls(page, mobile) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(pathToFileURL(resolve('.cache/sdk/controls.html')).href)
  const css = page.locator('#css')
  const initial = await css.innerText()
  assert.match(initial, /135deg, #ff482e, 46%, #ffea83/)
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  const start = page.locator('#start')
  await start.selectOption({ label: 'Cobalt' })
  await page.locator('#end').selectOption({ label: 'Mint' })
  assert.equal(await start.inputValue(), '5')
  await page.getByLabel('Angle', { exact: true }).fill('90')
  const midpoint = page.getByLabel('Midpoint', { exact: true })
  await midpoint.fill('69')
  await midpoint.press('ArrowRight')
  const edited = 'background: linear-gradient(90deg, #2843ef, 70%, #84efd0);'
  assert.equal(await css.innerText(), edited)
  const motion = page.getByRole('button', { name: 'Animate preview' })
  if (mobile) await motion.tap()
  else await motion.click()
  assert.equal(await motion.getAttribute('aria-pressed'), 'true')
  const seconds = page.getByRole('spinbutton')
  await seconds.fill('90')
  await seconds.press('Tab')
  assert.equal(await seconds.inputValue(), '60')
  assert.equal(await page.locator('#preview').evaluate(el => el.style.animationDuration), '60s')
  assert.equal(await css.innerText(), edited)
  await page.locator('#reset').click()
  assert.equal(await css.innerText(), initial)
  assert.equal(await motion.getAttribute('aria-pressed'), 'false')
  assert.deepEqual(errors, [])
  if (process.env.SDK_PICTURES) {
    await page.screenshot({ path: resolve(process.env.SDK_PICTURES, mobile ? 'phone.png' : 'desktop.png'), fullPage: true })
  }
}

async function notes(page, mobile) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(pathToFileURL(resolve('.cache/sdk/notes.html')).href)
  const editor = page.locator('#editor')
  const timeline = page.locator('#timeline')
  const ideas = page.locator('[data-note="ideas"]')
  const journal = page.locator('[data-note="field"]')
  const status = page.locator('#status')
  const text = 'Low tide at sunrise'
  assert.ok(await page.locator('#undo').isDisabled())
  await editor.pressSequentially(text)
  assert.equal(await timeline.inputValue(), '1')
  await editor.press('Control+z')
  assert.equal(await editor.inputValue(), '')
  await editor.press('Control+Shift+z')
  assert.equal(await editor.inputValue(), text)
  if (mobile) await ideas.tap()
  else await ideas.click()
  await editor.fill('Develop the film')
  await journal.click()
  assert.equal(await editor.inputValue(), text)
  await editor.fill('Low tide at sunrise. The herons are back.')
  await timeline.fill('1')
  assert.equal(await editor.inputValue(), text)
  await page.reload()
  assert.equal(await editor.inputValue(), text)
  assert.ok(await page.locator('#redo').isEnabled())
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  if (process.env.SDK_PICTURES) {
    const file = mobile ? 'notes-phone.png' : 'notes-desktop.png'
    await page.screenshot({ path: resolve(process.env.SDK_PICTURES, file), fullPage: true })
  }
  const saving = page.waitForEvent('download')
  await page.locator('#save').click()
  const saved = await saving
  assert.equal(saved.suggestedFilename(), 'daybook.json')
  const path = await saved.path()
  const parsed = JSON.parse(await readFile(path, 'utf8'))
  assert.deepEqual(parsed.notes.ideas.values, ['', 'Develop the film'])
  parsed.notes.field.values[1] = 'Should never appear'
  parsed.notes.list.values.push(3)
  const input = page.locator('#file')
  await input.setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(parsed)) })
  await status.getByText(/Cannot open/).waitFor()
  assert.equal(await editor.inputValue(), text)
  await page.locator('#redo').click()
  assert.match(await editor.inputValue(), /herons/)
  await page.locator('#undo').click()
  await editor.fill('A new draft')
  assert.ok(await page.locator('#redo').isDisabled())
  await input.setInputFiles(path)
  await status.getByText('Opened notebook').waitFor()
  assert.equal(await editor.inputValue(), text)
  assert.ok(await page.locator('#redo').isEnabled())
  await page.locator('#search').fill('film')
  assert.ok(await journal.isHidden())
  await ideas.click()
  assert.equal(await editor.inputValue(), 'Develop the film')
  assert.deepEqual(errors, [])
}

export async function checkBrowser(installedSource) {
  const reference = await build({
    entryPoints: ['src/sim/equalizer.ts'], bundle: true, write: false, format: 'esm',
  })
  const browser = await launchChrome({
    channel: 'chrome', headless: true, args: ['--mute-audio', '--disable-gpu', '--disable-webgl'],
  })
  try {
    for (const mobile of [false, true]) {
      const page = await browser.newPage({
        viewport: mobile ? { width: 360, height: 780 } : { width: 1152, height: 768 },
        hasTouch: mobile, offline: true,
      })
      page.setDefaultTimeout(5000)
      await controls(page, mobile)
      console.log('Passed installed controls on', mobile ? 'phone' : 'desktop')
      await notes(page, mobile)
      console.log('Passed installed history on', mobile ? 'phone' : 'desktop')
      await page.close()
    }
    const page = await browser.newPage({ offline: true })
    console.log('Offline audio comparison', await checkInstalledEQ(page, installedSource, reference.outputFiles[0].text))
  } finally {
    await browser.close()
  }
}
