import assert from 'node:assert/strict'

export async function checkStudioWindows(page) {
  const app = page.locator('cascade-lab')
  const panel = page.locator('flow-inspector')
  const button = (name) => page.getByRole('button', { name, exact: true })
  const trigger = button('Macros')
  const rack = page.locator('studio-window#macros')
  const region = rack.getByRole('region', { name: 'Scene macros' })
  const current = (name) => app.evaluate((el, key) => el.lab.settings[key], name)
  const handle = rack.getByRole('group', { name: 'Move Scene macros' })
  // Exercise every breakpoint with actual shadow styles, fonts and tour controls.
  for (const width of [320, 360, 365, 390, 570, 675, 676, 810, 811, 965, 966, 1024, 1161, 1280, 1440]) {
    await page.setViewportSize({ width, height: width < 640 ? 760 : 900 })
    const layout = await app.evaluate((root) => {
      const rect = (name) => root.shadowRoot.querySelector(name).getBoundingClientRect()
      const chooser = rect('.chooser'),
        utilities = rect('.utilities'),
        scene = rect('.scene')
      const right = Math.max(rect('.tour-actions').right, rect('macro-launch').right)
      return [chooser.left, scene.width, chooser.right, right, utilities.left, utilities.right].map(
        Math.round,
      )
    })
    const [start, nameWidth, end, last, next, edge] = layout
    assert.ok(
      start >= 0 && nameWidth >= 32 && last <= end + 1 && end <= next && edge <= width,
      'Toolbar at ' + width + 'px ' + layout,
    )
  }
  const startFlow = await current('flow')
  await trigger.click()
  await region.waitFor()
  assert.equal(await rack.locator('flow-slider').count(), 8)
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  const overflow = (box) => box.evaluate((el) => el.scrollWidth > el.clientWidth + 1)
  assert.ok(!(await overflow(rack)))
  await page.screenshot({ path: '.cache/macros-open.png' })
  await rack.screenshot({ path: '.cache/macros-window.png' })
  const fader = rack.getByRole('slider', { name: 'Discharge', exact: true })
  await fader.press('End')
  assert.equal(await current('macro1'), 100)
  assert.ok((await current('flow')) > startFlow)
  const before = await rack.boundingBox()
  await handle.press('ArrowRight')
  assert.equal((await rack.boundingBox()).x, before.x + 8)
  const handleAt = await handle.boundingBox()
  await page.mouse.move(handleAt.x + 45, handleAt.y + 10)
  await page.mouse.down()
  await page.mouse.move(1418, 876, { steps: 3 })
  await page.mouse.up()
  const moved = await rack.boundingBox()
  assert.ok(moved.x > before.x + 30)
  assert.ok(moved.x + moved.width <= 1440 && moved.y + moved.height <= 900)
  await button('Fold Scene macros').click()
  assert.equal(await fader.isVisible(), false)
  await button('Expand Scene macros').click()
  await page.setViewportSize({ width: 390, height: 760 })
  await page.waitForFunction(() => {
    const rack = document.querySelector('cascade-lab').shadowRoot.querySelector('#macros')
    const rect = rack.getBoundingClientRect()
    return rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight
  })
  assert.ok(!(await overflow(rack)))
  await button('Edit macro 1 · Discharge').click()
  await page.screenshot({ path: '.cache/macros-mobile.png' })
  await button('Done').click()
  await button('Close Scene macros').click()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.keyboard.press('k')
  await region.waitFor()
  assert.equal(await fader.inputValue(), '100')
  await button('Center all').click()
  assert.equal(await current('flow'), startFlow)
  await page.keyboard.press('Escape')
  await region.waitFor({ state: 'detached' })
  assert.equal(await panel.locator('scene-macros').count(), 0)
  assert.equal(await trigger.getAttribute('aria-expanded'), 'false')
  assert.equal(await app.locator('.chooser macro-launch').count(), 1)
  assert.equal(await trigger.evaluate((button) => button.matches(':focus')), true)
  await trigger.click()
  assert.equal(await fader.inputValue(), '50')
  await trigger.click()
  await region.waitFor({ state: 'detached' })
  await button('Minimize controls').click()
  await page.keyboard.press('k')
  await region.waitFor()
  await page.keyboard.press('h')
  assert.equal(await region.isVisible(), false)
  await page.keyboard.press('h')
  await region.waitFor()
  await page.keyboard.press('k')
  await region.waitFor({ state: 'detached' })
  console.log(
    'Scene macros, floating controls, keyboard, visibility, viewport clamping and shared state passed',
  )
}
