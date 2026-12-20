import assert from 'node:assert/strict'

export async function checkDeviceLimits(page) {
  const app = page.locator('cascade-lab')
  const launch = page.getByRole('button', { name: 'Device limits', exact: true })
  const meter = page.locator('score-panel')
  const limits = meter.locator('device-limits')
  const profile = (name) => limits.getByRole('button', { name, exact: true })
  const option = (name) => limits.getByLabel(name, { exact: true })
  const check = async (limits, label) => {
    await page.waitForFunction(
      ([edge, quality]) => {
        const { lab } = document.querySelector('cascade-lab')
        return (
          lab.ready &&
          lab.budget.limits.edge === edge &&
          lab.budget.limits.quality === quality &&
          Math.max(lab.canvas.width, lab.canvas.height) <= edge &&
          lab.renderer.quality <= ['Low', 'High', 'Ultra'].indexOf(quality)
        )
      },
      limits,
      { timeout: 60000 },
    )
    console.log(
      label,
      await app.evaluate(({ lab }) => [lab.dimensions, lab.budget.limits.quality, lab.budget.limits.fps]),
    )
  }
  const open = async () => {
    await launch.click()
    await limits.waitFor()
  }
  const close = async () => meter.getByRole('button', { name: 'Close performance' }).click()
  await open()
  assert.equal(await profile('Recheck').getAttribute('aria-pressed'), 'true')
  assert.equal(await profile('Unrestricted').getAttribute('aria-pressed'), 'false')
  assert.equal(await app.evaluate(({ lab }) => lab.fit.software), true)
  assert.equal(await option('Resolution cap').inputValue(), '960')
  await profile('Laptop').click()
  await check([1280, 'Low'], 'Laptop')
  assert.equal(await option('Frame cap').inputValue(), '30')
  assert.equal(await meter.getByLabel('Test resolution').inputValue(), 'Quick check')
  assert.equal(await meter.getByLabel('Test resolution').locator('option:disabled').count(), 2)
  await option('Resolution cap').selectOption('640')
  await option('Frame cap').selectOption('24')
  assert.equal(await option('Quality lock').inputValue(), '24')
  assert.equal(await option('Render scale').inputValue(), '100')
  const sharpness = option('Reconstruction sharpness')
  assert.equal(await sharpness.isEnabled(), false)
  await option('Render scale').selectOption('67')
  assert.equal(await sharpness.isEnabled(), true)
  await sharpness.press('End')
  assert.equal(await sharpness.inputValue(), '100')
  await limits.locator('details summary').click()
  await limits.getByLabel('Shadows').uncheck()
  await meter.locator('dialog').screenshot({ path: '.cache/device-budget.png' })
  await close()
  await app.evaluate((el) => {
    const { lab } = el
    lab.settings = {
      ...lab.settings,
      size: '16K',
      quality: 'Ultra',
      hdr: true,
      trace: true,
      shadows: true,
      ao: true,
    }
    lab.invalidate()
  })
  await page.waitForFunction(
    () => {
      const { lab } = document.querySelector('cascade-lab')
      return lab.canvas.width === 640 && !lab.dirty
    },
    undefined,
    { timeout: 60000 },
  )
  await check([640, 'Low'], '16K request')
  await page.waitForFunction(() => {
    const { lab } = document.querySelector('cascade-lab')
    return lab.spatial?.size?.width === 429 && lab.spatial.size.height === 268 && lab.renderer.width===429
  },undefined,{timeout:30000})
  assert.equal(await app.evaluate(({lab})=>lab.budget.limits.sharpness),100)
  assert.deepEqual(
    await app.evaluate(({ lab }) => [
      lab.canvas.height,
      lab.hdrActive,
      lab.settings.quality,
      lab.settings.hdr,
      lab.settings.size,
      lab.json().includes('cascade.device.v1'),
    ]),
    [400, false, 'Ultra', true, '16K', false],
  )
  await app.evaluate(({ lab }) => {
    lab.settings = { ...lab.settings, size: 'Auto', hdr: false }
    lab.invalidate()
  })
  await open()
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 665 })
    const bad = await limits.evaluate((el) =>
      Array.from(el.shadowRoot.querySelectorAll('label,fieldset,button,select'))
        .filter((node) => node.offsetWidth && node.scrollWidth > node.clientWidth + 2)
        .map((n) => n.outerHTML.slice(0, 55)),
    )
    assert.deepEqual(bad, [], String(width))
    if (width === 390) await page.screenshot({ path: '.cache/device-budget-mobile.png' })
  }
  await page.setViewportSize({ width: 1024, height: 660 })
  const loaded = async (url) => {
    await page.goto(url)
    await app.evaluate((el) => {
      const surface = el.shadowRoot.querySelector('canvas')
      surface.style.cssText = 'width:25vw;height:25vh;transform:scale(4);transform-origin:top left'
      if (!el.lab.sim.paused) el.shadowRoot.querySelector('[aria-label="Pause"]').click()
    })
    await check([640, 'Low'], 'Saved device limits')
  }
  await loaded(page.url())
  await open()
  assert.equal(await option('Frame cap').inputValue(), '24')
  assert.equal(await option('Render scale').inputValue(), '67')
  assert.equal(await sharpness.inputValue(), '100')
  await loaded(page.url().split('?')[0] + '?lite=1')
  await open()
  assert.equal(await option('Frame cap').inputValue(), '24')
  await profile('Unrestricted').click()
  assert.ok(!page.url().includes('lite'))
  assert.equal(await option('Render scale').inputValue(), '100')
  assert.equal(await meter.getByLabel('Test resolution').locator('option:disabled').count(), 0)
  await profile('Auto fit').click()
  assert.equal(await profile('Recheck').getAttribute('aria-pressed'), 'true')
  assert.equal(await app.evaluate(() => localStorage.getItem('cascade.device.v1')), null)
  await profile('Recheck').click()
  await check([960, 'Low'], 'Auto fit')
  await profile('Balanced').click()
  assert.equal(await option('Resolution cap').inputValue(), '1920')
  await profile('Unrestricted').click()
  await close()
  console.log(
    'Device caps, requested scene isolation, persistence, lightweight start and narrow layouts passed',
  )
}
