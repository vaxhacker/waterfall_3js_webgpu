import assert from 'node:assert/strict'

// Only run on Chromium's isolated Linux headless platform. Never request
// clipboard-read permission or use the desktop's clipboard.
export async function pasteTest(page) {
  const receiver = await page.context().browser().newPage()
  await receiver.setContent('<textarea aria-label="Compose"></textarea>')
  const receive = async () => {
    await receiver.bringToFront()
    await receiver.evaluate(() => {
      window.pasted = undefined
      document.addEventListener(
        'paste',
        async (event) => {
          event.preventDefault()
          const files = [...event.clipboardData.files]
          const file = files[0]
          const report = { files: files.length, types: [...event.clipboardData.types] }
          if (file) {
            const image = await createImageBitmap(file)
            const frame = new OffscreenCanvas(12, 8).getContext('2d')
            frame.drawImage(image, 0, 0, 12, 8)
            const pixels = frame.getImageData(0, 0, 12, 8).data
            Object.assign(report, {
              type: file.type,
              size: file.size,
              width: image.width,
              height: image.height,
              varied: new Set(pixels.filter((_, i) => i % 4 !== 3)).size,
            })
            image.close()
          }
          window.pasted = report
        },
        { once: true },
      )
    })
    await receiver.locator('textarea').focus()
    await receiver.keyboard.press('Control+v')
    await receiver.waitForFunction(() => window.pasted, undefined, { timeout: 8000 })
    const report = await receiver.evaluate(() => window.pasted)
    assert.equal(report.files, 1)
    assert.equal(report.type, 'image/png')
    assert.ok(report.size > 1000)
    assert.ok(report.width > 0 && report.height > 0)
    assert.ok(report.varied > 16)
    assert.ok(!report.types.includes('text/plain'))
    await page.bringToFront()
    return report
  }
  await page.bringToFront()
  const button = (name) => page.getByRole('button', { name, exact: true })
  const studio = page.locator('scene-studio')
  page.setDefaultTimeout(35000)
  const closeStudio = async () => {
    await studio.getByRole('button', { name: 'Close', exact: true }).click()
    await studio.locator('dialog').waitFor({ state: 'hidden' })
    await page.getByLabel('Interactive waterfall.', { exact: false }).focus()
  }
  const seedURL = async () => {
    await button('View / copy scene JSON (J)').click()
    await studio.getByRole('button', { name: 'Copy URL' }).click()
    await studio.getByText('Scene URL copied.').waitFor()
  }
  await seedURL()
  await studio.getByRole('button', { name: 'Copy PNG', exact: true }).click()
  await studio.getByText(/PNG copied/).waitFor()
  const initial = await receive()
  console.log('Image replaces scene link in second tab', initial)
  await closeStudio()
  for (const shortcut of ['Shift+KeyC', 'Control+KeyC', 'button']) {
    await seedURL()
    await closeStudio()
    if (shortcut === 'button') await button('Copy PNG (Shift+C)').click()
    else await page.keyboard.press(shortcut)
    await page
      .locator('.dock')
      .getByText(/PNG copied/)
      .waitFor()
    const pasted = await receive()
    assert.equal(pasted.width, initial.width)
    console.log('PNG paste after', shortcut, pasted.size)
  }
  await seedURL()
  const input = studio.getByRole('textbox', { name: 'Scene JSON' })
  await input.focus()
  await input.evaluate((el) => el.setSelectionRange(0, 8))
  await page.keyboard.press('Control+c')
  await receiver.bringToFront()
  await receiver.locator('textarea').focus()
  await receiver.keyboard.press('Control+v')
  await receiver.waitForFunction(() => document.querySelector('textarea').value !== '')
  assert.equal(await receiver.locator('textarea').inputValue(), (await input.inputValue()).slice(0, 8))
  await page.bringToFront()
  await closeStudio()
  await page.evaluate(
    () =>
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          write: async () => {
            throw new DOMException('Denied', 'NotAllowedError')
          },
        },
      }) && true,
  )
  await page.keyboard.press('Shift+KeyC')
  const preview = page.locator('image-preview')
  const img = preview.locator('img')
  await img.waitFor()
  await img.evaluate((el) => el.decode())
  assert.equal(await img.evaluate((el) => el.naturalWidth), initial.width)
  const blobURL = await img.getAttribute('src')
  await page.evaluate(() => delete navigator.clipboard)
  await button('Try copying again').click()
  await preview.getByText(/PNG copied/).waitFor()
  assert.equal((await receive()).width, initial.width)
  await button('Close image preview').click()
  await img.waitFor({ state: 'detached' })
  assert.ok(blobURL.startsWith('blob:'))
  const version = await page.locator('meta[name="app-version"]').getAttribute('content')
  assert.match(version, /^\d+\.\d+\.\d+/)
  await button('Keyboard shortcuts (?)').click()
  const controls = page.getByRole('dialog', { name: 'Controls' })
  const copy = controls.getByRole('button', { name: 'Copy version number' })
  await copy.click()
  await controls.getByRole('status').filter({ hasText: 'Copied' }).waitFor()
  await receiver.bringToFront()
  const compose = receiver.locator('textarea')
  await compose.fill('')
  await receiver.keyboard.press('Control+v')
  await receiver.waitForFunction((v) => document.querySelector('textarea').value === v, version)
  assert.equal(await compose.inputValue(), version)
  await page.bringToFront()
  await controls.getByRole('button', { name: 'Close', exact: true }).click()
  console.log('Help copied version', version)
  await receiver.close()
  console.log('Native text editing and denied-copy fallback passed')
}
