import assert from 'node:assert/strict'

// A fresh, isolated browser provides real ClipboardItem encoders. Intercept the
// system handoff so the test never reads or overwrites the user's clipboard.
export async function linksTest(page) {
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
    assert.equal(url.origin, 'https://vaxhacker.github.io')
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
  await button('Fluid').click()
  await button('Upstream river').click()
  await button('Alpine run').click()
  const river = () =>
    app.evaluate(({ lab }) => [lab.settings.frameRadius, lab.settings.path, lab.camera.target.z])
  const [radius, path, z] = await river()
  assert.equal(radius, 0)
  assert.equal(path, 'Upstream')
  assert.ok(z < -3)
  await app.evaluate(({ lab }) => {
    lab.camera.target.z = 1
  })
  await button('River view').click()
  assert.deepEqual(await river(), [0, path, z])
  console.log('River profile camera and reset passed')
  await button('Choose a tour').click()
  await page.getByRole('option', { name: 'Sugar House', exact: true }).click()
  await follow('tour', 't')
  await page.locator('.scene').getByText('First Draw', { exact: true }).waitFor()
  await button('Stop tour').click()
  await button('Choose a tour').click()
  await button('Slideshow').click()
  await button('Start slideshow').click()
  await button('Stop slideshow').waitFor()
  await button('Choose a tour').click()
  await button('Random').click()
  await button('Cascade morph').click()
  const info = await app.evaluate(({ tour, lab }) => [tour.tour.name, tour.current.mode, lab.sim.paused])
  assert.deepEqual(info, ['Shuffled gallery', 'Cascade morph', false])
  await button('Close playback settings').click()
  await button('Stop slideshow').click()
  console.log('Tour URL and changing a live slideshow passed')
}
