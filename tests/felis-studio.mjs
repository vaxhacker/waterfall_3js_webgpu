// Run after felis-plates. This checks only the standalone Lit component.
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { launchChrome } from './launch-chrome.mjs'

const folder = resolve(process.argv[2] ?? '.cache/felis')
const output = resolve(folder, 'proof')
await mkdir(output, { recursive: true })
const browser = await launchChrome({
  ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
  headless: true,
  args: ['--disable-gpu', '--disable-webgl', '--mute-audio', '--disable-background-networking'],
})
try {
  const page = await browser.newPage({
    offline: true,
    viewport: { width: 1210, height: 928 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => {
    console.log(e.message)
    errors.push(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.setDefaultTimeout(15000)
  const load = async (name) => {
    await page.goto(pathToFileURL(resolve(name)).href)
    await page.waitForFunction(
      () => document.querySelector('felis-studio').shadowRoot?.querySelector('canvas')?.width === 960,
    )
  }
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const click = async (name) => {
    await btn(name).first().click()
  }
  const choose = async (name, value) => page.getByRole('combobox', { name, exact: true }).selectOption({ label: value })
  const slide = async (name, value) =>
    page.getByRole('slider', { name, exact: true }).evaluate((el, v) => {
      el.value = v
      el.dispatchEvent(new Event('input'))
    }, value)
  const sig = () =>
    page.locator('#main').evaluate((c) => {
      const p = c.getContext('2d').getImageData(0, 0, c.width, c.height).data
      let v = 0
      for (let i = 0; i < p.length; i += 16) v = (Math.imul(v, 31) + p[i]) | 0
      return v
    })
  const shot = async (name, full = true) => {
    await page.evaluate(() => window.scrollTo(0, 0))
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
    const w = await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth])
    assert.equal(w[0], w[1], name)
    await page.screenshot({
      path: resolve(output, name + '.jpg'),
      quality: 92,
      type: 'jpeg',
      fullPage: full,
    })
    console.log(name)
  }
  const size = async (w, h) => page.setViewportSize({ width: w, height: h })
  const apply = async (query) => {
    await click('Edit coat')
    await click('Browse all 288 coats')
    await page.getByRole('searchbox').fill(query)
    await page.locator('button.pick').first().click()
  }
  const frames = async (seq) => {
    for (const [label, name] of seq) {
      await click(label)
      await shot(name)
    }
  }
  const checkPanelRow = async () => {
    const row = await page.locator('felis-studio aside nav button').evaluateAll(buttons => buttons.map(button => {
      const { top, height } = button.getBoundingClientRect()
      return [top, height]
    }))
    assert.equal(row.length, 4)
    assert.ok(row.every(([top, height]) => top === row[0][0] && height === row[0][1]), JSON.stringify(row))
  }
  const phone = async () => {
    await size(390, 844)
    await shot('phone', false)
    await shot('phone-full')
    await click('Browse all 288 coats')
    await shot('phone-library', false)
    await click('Close')
    await size(320, 650)
    await shot('small', false)
    await checkPanelRow()
    await size(1210, 928)
  }
  if (process.argv[3]) {
    await load(process.argv[3])
    await shot('before', false)
    await size(390, 844)
    await shot('before-phone', false)
    await size(1210, 928)
  }
  await load(resolve(folder, 'FELIS.html'))
  await shot('bank', false)
  await checkPanelRow()
  await size(390, 844)
  await shot('bank-phone', false)
  await size(1210, 928)
  await click('Browse all 288 coats')
  await shot('library', false)
  const search = page.getByRole('searchbox')
  await search.fill('none')
  assert.equal(await page.locator('.pick').count(), 0)
  await click('Show all coats')
  const names = new Set()
  for (let i = 0; i < 24; i++) {
    const pageNames = await page.locator('.pick').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')))
    assert.equal(pageNames.length, 12)
    for (const entry of pageNames) names.add(entry)
    if (i < 23) await click('Next ›')
  }
  assert.equal(names.size, 288)
  assert.equal(await btn('Next ›').isDisabled(), true)
  console.log('Verified all 24 catalogue pages')
  await page.getByRole('searchbox').fill('smoke marble')
  await shot('filter', false)
  await click('Save Smoke-Marble-Piebald')
  await click('Coat 108 Smoke-Marble-Piebald')
  await load(resolve(folder, 'FELIS.html'))
  await click('Browse all 288 coats')
  await click('★ 1 saved')
  assert.equal(await page.locator('.pick').count(), 1)
  await click('Coat 108 Smoke-Marble-Piebald')
  await click('Body')
  await click('Compare bodies')
  await shot('bodies')
  await click('Compare bodies')
  await choose('Body type', 'Manx')
  await shot('manx')
  await click('Face')
  await click('Muzzle')
  await shot('whiskers')
  const saved = await sig()
  for (const [name, value] of [
    ['Whisker length', 1.23],
    ['Fan spread', 1.4],
    ['Forward angle', 15],
    ['Bend', 0.6],
    ['Thickness', 1.6],
  ]) {
    const a = await sig()
    await slide(name, value)
    assert.notEqual(await sig(), a, name)
  }
  await shot('fan')
  await click('Reset fan')
  assert.equal(await sig(), saved)
  await click('First lap')
  await click('Data')
  await shot('contacts')
  for (let i = 1; i <= 7; i++) {
    await click('Lap ' + i)
    assert.ok((await page.locator('dl').last().innerText()).includes('0.00 mm'))
  }
  await click('Edit coat')
  await phone()
  await click('Reset')
  await frames([
    ['Arrive', 'approach'],
    ['Paw up', 'pause'],
    ['Plant', 'plant'],
    ['Lean', 'lean'],
    ['First lap', 'lap'],
    ['Lift', 'water'],
    ['Swallow', 'swallow'],
  ])
  await click('Paw up')
  await click('Data')
  await click('Rulers')
  await shot('rulers')
  await click('Rulers')
  await choose('View', 'Rig')
  await shot('skeleton')
  await choose('Study', 'Stand')
  await choose('View', 'Coat')
  await click('Body')
  await choose('Motion', 'Upright')
  await shot('upright')
  await choose('Motion', 'Low trail')
  await shot('low')
  await choose('Motion', 'Tip flick')
  await click('Data')
  await click('Side view')
  await click('Rulers')
  await click('Body')
  await frames([
    ['Hook', 'hook'],
    ['Drop', 'drop'],
    ['Lift', 'raised'],
    ['Ease', 'ease'],
  ])
  await click('Data')
  await click('Rulers')
  await click('Body')
  await click('Reset camera')
  await slide('Time', 0.28)
  await shot('flick')
  await choose('Motion', 'Natural')
  await apply('005')
  await click('Body')
  await choose('Body type', 'Manx')
  await click('Compare bodies')
  await shot('compare')
  await choose('View', 'Clay')
  await shot('clay')
  const match = page.getByRole('checkbox', { name: 'Match tail types' })
  await match.check()
  await click('Data')
  await click('Side view')
  await slide('Zoom', 1.05)
  await shot('matched')
  await click('Reset camera')
  await click('Body')
  await match.uncheck()
  await choose('View', 'Rig')
  await shot('bone-match')
  await choose('View', 'Coat')
  await click('Compare bodies')
  for (const tail of ['Rumpy', 'Riser', 'Stumpy', 'Full']) {
    await choose('Tail type', tail)
    await shot(tail.toLowerCase())
  }
  await click('Reset')
  await choose('Study', 'Walk')
  await slide('Time', 0.12)
  for (const [query, id] of [
    ['chestnut tortie bib', 'tortie'],
    ['wheat mackerel socks', 'tabby'],
    ['slate marble plain', 'marble'],
    ['ivory spotted bib', 'ivory'],
  ]) {
    await apply(query)
    await shot(id)
  }
  await apply('silver solid plain')
  await slide('Hair length', 1.5)
  await shot('silver')
  await click('Inspect fur')
  await shot('fur')
  await choose('Focus', 'Portrait')
  await shot('portrait')
  await choose('Focus', 'Right eye')
  await shot('eye')
  await choose('Focus', 'Body')
  await click('8-bit')
  await shot('pixel')
  await click('8-bit')
  await apply('seal point socks')
  await shot('seal')
  await choose('Study', 'Stand')
  await choose('Focus', 'Sole')
  await shot('sole')
  await choose('Focus', 'Forepaw')
  await click('Body')
  await slide('Claws', 0.8)
  await shot('paw')
  await choose('Focus', 'Body')
  await choose('View', 'Wire')
  await shot('wire')
  await choose('View', 'Depth')
  await shot('depth')
  await choose('View', 'RGB bands')
  await shot('rgb')
  await choose('View', 'Coat')
  for (const act of ['Cradle', 'Reach', 'Fold', 'Sniff', 'Stalk']) {
    await choose('Study', act)
    await shot(act.toLowerCase())
  }
  await click('Reset')
  await click('Play')
  await page.waitForFunction(
    () => document.querySelector('felis-studio').shadowRoot.querySelector('input[aria-label="Time"]').value > 4.1,
  )
  await click('Pause')
  const capture = async (runner, name) => {
    const download = page.waitForEvent('download')
    await runner()
    const f = await download
    await f.saveAs(resolve(folder, name))
    console.log(f.suggestedFilename())
  }
  await capture(() => click('Save PNG'), 'test.png')
  await click('Film')
  await click('Render film')
  await page.locator('felis-film progress').waitFor()
  await click('Cancel')
  await choose('Study', 'Stand')
  await click('Body')
  await choose('Body type', 'Manx')
  await choose('Tail type', 'Full')
  await choose('Motion', 'Tip flick')
  await click('Film')
  await page.getByRole('combobox', { name: 'Film width' }).selectOption('320')
  await click('Render film')
  await page.waitForSelector('video', { timeout: 120000 })
  await page.waitForFunction(
    () =>
      document.querySelector('felis-studio').shadowRoot.querySelector('felis-film').shadowRoot.querySelector('video')
        .readyState >= 2,
  )
  assert.ok(Math.abs(await page.locator('video').evaluate((v) => v.duration) - 2.75) < .002)
  await shot('film', false)
  await capture(() => page.getByRole('link', { name: 'Save film' }).click(), 'test.webm')
  await click('Close')
  assert.deepEqual(errors, [])
  console.log('ALL OK')
} finally {
  await browser.close()
}
