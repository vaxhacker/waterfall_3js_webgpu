import { strict as assert } from 'node:assert'
import { readFile } from 'node:fs/promises'
import { inflateSync } from 'node:zlib'

export async function checkPhoto(page) {
  page.setDefaultTimeout(30000)
  const app = page.locator('cascade-lab')
  const dialog = page.getByRole('dialog', { name: 'Photo', exact: true })
  const action = (name) => page.getByRole('button', { name, exact: true })
  const select = (name) => dialog.getByLabel(name, { exact: true })
  const status = () =>
    app.evaluate(({ lab }) => ({
      limits: lab.budget.limits,
      width: lab.canvas.width,
      height: lab.canvas.height,
      time: lab.sim.time,
      signalTime: lab.sim.signalTime,
      paused: lab.sim.paused,
      view: lab.camera.vp.toArray(),
      held: lab.photoOpen,
    }))
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.ready)
  const before = await status()
  assert.equal(before.paused, true)
  await action('Photo (Shift+P)').click()
  await dialog.waitFor()
  assert.deepEqual(await status(), { ...before, held: true })
  await action('16K').click()
  await select('Samples per pixel').selectOption('32')
  await select('Shutter').selectOption('2 s')
  await select('Shutter curve').selectOption('Strobe')
  await dialog.getByText(/64 instants per pixel/).waitFor()
  await select('Water lighting').selectOption('Path tracing')
  assert.equal(await select('Shutter').count(), 0)
  assert.equal(await select('Indirect bounces').inputValue(), '3')
  await select('Indirect bounces').selectOption('6')
  assert.equal(await select('Samples per pixel').inputValue(), '32')
  await select('Water lighting').selectOption('Live')
  assert.equal(await select('Indirect bounces').count(), 0)
  assert.equal(await select('Shutter').inputValue(), '2 s')
  await select('Output').selectOption('Offline video')
  await select('Movie size').selectOption('7680')
  await select('Camera move').selectOption('Arc left')
  await select('Seconds').selectOption('1')
  await select('Frames per second').selectOption('60')
  await dialog.getByText(/60 frames ·/).waitFor()
  assert.match(await dialog.locator('.dimensions').innerText(), /7,?680.+4,?320/)
  assert.equal(await action('Render video').count(), 1)
  // Exercise the real encoder separately on WebCodecs-capable GPU hosts.
  if (process.argv.includes('--movie')) {
    await select('Movie size').selectOption('1920')
    await select('Samples per pixel').selectOption('1')
    await action('Render video').click()
    await dialog.getByRole('link', { name: 'Save WebM' }).waitFor({ timeout: 180000 })
    const video = dialog.locator('video')
    const dimensions = await video.evaluate(async (v) => {
      if (!v.readyState) await new Promise(resolve => v.onloadedmetadata = resolve)
      return [v.videoWidth, v.videoHeight, v.duration]
    })
    assert.deepEqual(dimensions, [1920, 1080, 1])
    assert.deepEqual(await status(), { ...before, held: true })
    await action('Change settings').click()
    await select('Samples per pixel').selectOption('32')
  }
  await select('Output').selectOption('Photo')
  await select('GPU budget').selectOption('Small')
  await select('Detail').selectOption('Ultra')
  assert.match(await dialog.locator('strong').innerText(), /15.?360/)
  await page.screenshot({ path: '.cache/large-photo.png' })
  await action('Render photo').click()
  await dialog.getByRole('progressbar').waitFor()
  await page.keyboard.press('Escape')
  await dialog.getByText(/Cancelled/).waitFor()
  assert.deepEqual(await status(), { ...before, held: true })
  assert.equal(await dialog.getByRole('link').count(), 0)

  await action('Screen').click()
  await select('Samples per pixel').selectOption('2')
  await select('Shutter').selectOption('1/30 s')
  await select('Shutter curve').selectOption('Even')
  await select('Detail').selectOption('Current')
  await action('Render photo').click()
  const save = dialog.getByRole('link', { name: 'Save PNG' })
  await save.waitFor()
  const view = dialog.locator('photo-viewer')
  const print = dialog.getByRole('img', { name: 'Finished print' })
  await view.waitFor()
  await page.waitForFunction(() => {
    const lab = document.querySelector('cascade-lab')
    const studio = lab.shadowRoot.querySelector('photo-studio')
    return !!studio.shadowRoot.querySelector('photo-viewer')?.area
  })
  assert.deepEqual(await view.evaluate((el) => [el.area.width, el.area.height]), [
    before.width,
    before.height,
  ])
  await page.screenshot({ path: '.cache/small-photo.png' })
  await print.click()
  await action('100%').waitFor()
  assert.equal(await action('100%').getAttribute('aria-pressed'), 'true')
  await print.press('4')
  await print.press('ArrowRight')
  await print.press('ArrowDown')
  assert.equal(await action('400%').getAttribute('aria-pressed'), 'true')
  await page.waitForFunction(() => {
    const lab = document.querySelector('cascade-lab')
    const el = lab.shadowRoot.querySelector('photo-studio').shadowRoot.querySelector('photo-viewer')
    return !el.queued && !el.running && el.zoom === 4
  })
  const crop = await view.evaluate((el) => {
    const canvas = el.shadowRoot.querySelector('canvas')
    const color = canvas.getContext('2d').getImageData(0, 0, 1, 1).data
    return { ...el.area, color: [...color] }
  })
  await print.press('Home')
  assert.equal(await action('Fit').getAttribute('aria-pressed'), 'true')
  const canCopy = dialog.getByRole('button', { name: 'Copy PNG', exact: true })
  if (await canCopy.count()) {
    // Never overwrite the desktop clipboard during a test.
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          write: async ([item]) => {
            if (window.failNextCopy) throw new DOMException('Clipboard denied', 'NotAllowedError')
            const png = await item.getType('image/png')
            const h = new DataView(await png.slice(0, 24).arrayBuffer())
            window.clip = [...item.types, h.getUint32(16), h.getUint32(20)]
          },
        },
      })
    })
    await canCopy.click()
    await dialog.getByText('Copied PNG to the clipboard.').waitFor()
    assert.deepEqual(await page.evaluate(() => window.clip), ['image/png', before.width, before.height])
    await view.evaluate((el) => {
      const file = el.getRootNode().querySelector('file-transfer')
      file.compact = el.proof.overview
    })
    await action('Copy for chat').click()
    await dialog.getByText(/PNG for chat/).waitFor()
    assert.deepEqual(
      await page.evaluate(() => window.clip),
      await view.evaluate((el) => ['image/png', el.proof.overview.width, el.proof.overview.height]),
    )
    await page.evaluate(() => {
      window.failNextCopy = true
    })
    await canCopy.click()
    await dialog.getByText(/Could not copy/).waitFor()
    await page.evaluate(() => {
      delete navigator.clipboard
      delete window.failNextCopy
      delete window.clip
    })
  }
  assert.deepEqual(await status(), { ...before, held: true })
  const event = page.waitForEvent('download')
  await save.click()
  const capture = await event
  assert.match(capture.suggestedFilename(), new RegExp(`^WaterfallSim-${before.width}x${before.height}-.*png$`))
  await capture.saveAs('.cache/photo.png')
  const bytes = await readFile('.cache/photo.png')
  const data = []
  for (let i = 8; i < bytes.length; i += bytes.readUInt32BE(i) + 12) {
    if (bytes.toString('ascii', i + 4, i + 8) === 'IDAT')
      data.push(bytes.subarray(i + 8, i + 8 + bytes.readUInt32BE(i)))
  }
  const rgb = inflateSync(Buffer.concat(data))
  assert.equal(rgb.length, (before.width * 3 + 1) * before.height)
  const line = crop.top * (before.width * 3 + 1) + 1
  const decoded = [0, 0, 0, 255]
  for (let x = 0; x <= crop.left; x++)
    for (let i = 0; i < 3; i++) decoded[i] = (decoded[i] + rgb[line + x * 3 + i]) & 255
  assert.deepEqual(crop.color, decoded)
  assert.ok(new Set(rgb).size > 64, 'visible color differences in the frozen picture')
  await page.setViewportSize({ width: 320, height: 530 })
  assert.ok(
    await dialog.evaluate(
      (el) => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth,
    ),
  )
  await action('Change settings').click()
  await page.screenshot({ path: '.cache/mobile-photo.png' })
  assert.ok(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.equal((await status()).held, false)
  await action('View / copy scene JSON (J)').click()
  const studio = page.locator('scene-studio')
  await studio.locator('input[type=file]').setInputFiles('.cache/photo.png')
  await studio.getByText(/Loaded photo\.png/).waitFor()
  const recovered = JSON.parse(await studio.locator('textarea').inputValue())
  assert.equal(recovered.physics.time, before.time)
  assert.equal(recovered.physics.paused, before.paused)
  await action('Apply').click()
  // Restoring the embedded scene may still be preparing its first frame.
  await page.waitForFunction(() => {
    const { lab } = document.querySelector('cascade-lab')
    return lab.ready && !lab.switching && !lab.following && !lab.stage.waitingForPartner
  })
  await page.keyboard.press('Shift+p')
  await dialog.waitFor()
  const quick = page.waitForEvent('download')
  await action('Save PNG (C)').click()
  await dialog.waitFor({ state: 'hidden' })
  assert.match((await quick).suggestedFilename(), /^WaterfallSim-.*png$/)
  await action('Resume').click()
  await page.waitForFunction(
    (start) => document.querySelector('cascade-lab').lab.sim.time > start,
    before.time,
  )
  await action('Photo (Shift+P)').click()
  const hold = await status()
  assert.ok(hold.held && !hold.paused)
  await action('8K').click()
  await page.keyboard.press('Space')
  assert.deepEqual(await status(), hold)
  await action('Close photo').click()
  await page.waitForFunction((start) => document.querySelector('cascade-lab').lab.sim.time > start, hold.time)
  assert.deepEqual((await status()).limits, before.limits)
  console.log(
    'Photo mode, Escape cancellation, PNG metadata, limits, Quick PNG, mobile layout and clock recovery passed',
  )
}
