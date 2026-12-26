import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'

// A fresh, isolated browser provides real ClipboardItem encoders. Intercept the
// system handoff so the test never reads or overwrites the user's clipboard.
export async function linksTest(page, showExplorer) {
  const app = page.locator('cascade-lab')
  const button = (name) => page.getByRole('button', { name, exact: true })
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        async writeText(url) {
          window.shareLink = url
        },
        async write([item]) {
          const blob = await item.getType('image/png')
          const data = await blob.arrayBuffer()
          const image = await createImageBitmap(blob)
          const decode = (start, size) => new TextDecoder().decode(new Uint8Array(data, start, size))
          window.capture = {
            type: blob.type,
            width: image.width,
            height: image.height,
            tag: decode(37, 4),
          }
          image.close()
        },
      },
    })
  })
  const follow = async (kind, tag) => {
    await button('Copy ' + kind + ' link').click()
    await page.waitForFunction(() => window.shareLink)
    const url = new URL(await page.evaluate(() => window.shareLink))
    assert.equal(url.origin, 'https://thewaterfall.co')
    assert.equal(url.search, '')
    assert.match(url.hash, new RegExp('^#' + tag + '=[a-z0-9]{1,7}$'))
    await page.evaluate((hash) => {
      window.shareLink = ''
      location.hash = hash
    }, url.hash)
  }
  await page.locator('.scene').click()
  await page.getByLabel('Search presets').fill('A Fire in the Snow')
  await page.locator('preset-browser h4').filter({ hasText: 'A Fire in the Snow' }).waitFor()
  await follow('preset', 'p')
  await page.locator('.scene').getByText('A Fire in the Snow', { exact: true }).waitFor()
  await page.locator('preset-browser').waitFor({ state: 'hidden' })
  await app.evaluate(({ lab }) => {
    lab.sim.paused = true
  })
  await page.keyboard.press('Shift+KeyC')
  await page.waitForFunction(() => window.capture)
  const snap = await page.evaluate(() => window.capture)
  assert.equal(snap.type, 'image/png')
  assert.notEqual(snap.tag, 'eXIf')
  assert.ok(snap.width > 0 && snap.height > 0)
  const original = page.waitForEvent('download')
  await page.keyboard.press('c')
  const file = await original
  const png = await (await import('node:fs/promises')).readFile(await file.path())
  assert.equal(png.toString('ascii', 37, 41), 'eXIf')
  assert.equal(JSON.parse(png.toString('utf8', 67, 40 + png.readUInt32BE(33))).preset, 'A Fire in the Snow')
  console.log('Preset URL, clean PNG copy and restorable original passed', snap.width, snap.height)
  const explorer = await showExplorer()
  await explorer.open('Fluid › Upstream river')
  const controls = explorer.el.locator('river-controls')
  const profile = () => app.evaluate(({ lab: { settings: s } }) =>
    [s.riverEnabled, s.riverLinked, s.riverLength, s.riverWidth, s.flow, s.path])
  const before = await profile()
  await controls.getByLabel('River preset', { exact: true }).selectOption({ label: 'Alpine run' })
  assert.deepEqual(await profile(), before)
  await explorer.button('Apply River preset').click()
  assert.deepEqual(await profile(), [true, true, 18, 4.4, 12.3, before[5]])
  // River recipes change the water. The camera path is a separate choice.
  await launcher(app).choose('grip')
  await page.getByLabel('Camera path', { exact: true }).selectOption('Upstream')
  await button('Close GR1PH4ND').click()
  const river = () =>
    app.evaluate(({ lab }) => [lab.settings.frameRadius, lab.settings.path, lab.camera.target.z])
  const [radius, path, z] = await river()
  assert.equal(radius, 0)
  assert.equal(path, 'Upstream')
  assert.ok(z < -3)
  await app.evaluate(({ lab }) => {
    lab.camera.target.z = 1
  })
  // The button frames the whole river, and the same way each time.
  await button('River view').click()
  const framed = await river()
  assert.equal(framed[1], 'Manual')
  assert.ok(framed[0] > 6 && framed[2] !== 1)
  await app.evaluate(({ lab }) => {
    lab.camera.target.z = 1
  })
  await button('River view').click()
  assert.ok((await river()).every((value, i) => value === framed[i] || Math.abs(value - framed[i]) < .05))
  await button('Close Explorer').press('Enter')
  console.log('River profile camera and reset passed')
  await button('Choose a tour').click()
  await page.getByRole('option', { name: 'Sugar House', exact: true }).click()
  await follow('tour', 't')
  await page.locator('.scene').getByText('First Draw', { exact: true }).waitFor()
  await button('Stop tour').click()
  await button('Choose a tour').click()
  await page.getByRole('option', { name: 'In One Breath', exact: true }).click()
  const read = () => app.evaluate(({ tour, lab }) => [tour.tour.name, tour.held, lab.sim.paused])
  assert.deepEqual((await read()).slice(0, 2), ['In One Breath', true])
  await button('Play tour').click()
  assert.deepEqual(await read(), ['In One Breath', false, false])
  await button('Stop tour').click()
  console.log('Tour URL, held opening and explicit playback passed')
}
