import assert from 'node:assert/strict'

/** Exercise the complete route through the same window and controller used by
 * the Apps menu. The simulated waterfall stays paused during the checks. */
export async function checkBookWindow(page) {
  const app = page.locator('cascade-lab')
  const box = app.locator('studio-window#encascada')
  const book = box.locator('encascada-book')
  const open = async () => {
    await app.evaluate(el => el.openInstrument('encascada'))
    await book.getByRole('navigation', { name: 'Encyclopedia' }).waitFor()
  }
  const nav = name => book.getByRole('navigation', { name: 'Encyclopedia' }).getByRole('button', { name, exact: true })
  const article = async (query, name) => {
    await nav('Find').click()
    const field = book.getByRole('textbox', { name: 'Word or name' })
    await field.fill(query)
    await book.getByRole('option', { name, selected: true }).waitFor()
    await field.press('Enter')
    await book.getByRole('heading', { level: 2, name }).waitFor()
  }
  const scene = () => app.evaluate(el => JSON.stringify([el.lab.index, el.editable]))
  const origin = () => app.evaluate(el => JSON.stringify([el.lab.index, el.loadedScene]))
  // Keep the production window and keyboard handler, with a small main
  // framebuffer for the software adapter. The preview is a real GPU canvas.
  await app.evaluate(el => {
    el.shadowRoot.querySelector('canvas').style.cssText = 'width:25vw;height:25vh;transform:scale(4);transform-origin:top left'
  })
  await page.setViewportSize({ width: 1100, height: 760 })
  await app.evaluate(el => el.change(new CustomEvent('tune', { detail: { flow: 9.5 } })))
  const initial = await scene()
  await open()
  await article('kaieteur', 'Kaieteur Falls')
  await book.locator('article-page article > p').first().click()
  await page.keyboard.press('ArrowRight')
  assert.equal(await scene(), initial, 'reading must keep the current edits')
  await box.getByRole('button', { name: 'Close Encascada' }).press('ArrowLeft')
  assert.equal(await scene(), initial, 'window controls must not switch scenes')
  await book.getByRole('button', { name: 'Play', exact: true }).first().click()
  const picture = book.locator('live-scene canvas[data-time]')
  await picture.waitFor({ timeout: 60000 })
  const first = await picture.getAttribute('data-time')
  await book.locator(`live-scene canvas[data-time]:not([data-time="${first}"])`).waitFor({ timeout: 60000 })
  assert.equal(await scene(), initial, 'watching a live picture must leave the simulation alone')
  // The book and both libraries have to take turns on one preview stage.
  const pageBefore = await book.locator('article-page').elementHandle()
  for (const [popup, selector] of [['presets', 'preset-browser'], ['tours', 'tour-library']]) {
    const frame = await book.locator('live-scene canvas').elementHandle()
    const released = await app.evaluate((el, { popup, frame }) => {
      el.menu(popup)
      return new Promise(resolve => requestAnimationFrame(() => resolve(!frame.isConnected)))
    }, { popup, frame })
    assert.ok(released, `release the preview before ${popup} paints`)
    await app.locator(selector).waitFor()
    await app.evaluate(el => el.menu(null))
    await app.locator(selector).waitFor({ state: 'detached' })
    assert.ok(await pageBefore.evaluate(el => el.isConnected), 'keep the same article and reading position')
    await book.getByRole('button', { name: 'Play', exact: true }).first().click()
    await book.locator('live-scene canvas').waitFor({ state: 'attached' })
  }
  assert.equal(await scene(), initial, 'the libraries must leave the scene alone')
  await box.getByRole('button', { name: 'Fold Encascada' }).click()
  await book.locator('live-scene canvas').waitFor({ state: 'detached' })
  await open()
  await book.getByRole('button', { name: 'Load scene', exact: true }).click()
  assert.notEqual(await scene(), initial)
  assert.equal(await scene(), await origin(), 'Explorer resets to the article scene')
  assert.equal(await box.evaluate(el => el.subtitle), 'Kaieteur Falls')
  await article('bow in the spray', 'The bow in the spray')
  const bow = book.locator('bow-model')
  const before = await scene()
  const sun = bow.locator('track-bar').getByRole('slider', { name: 'Height of the sun' })
  const angle = await sun.inputValue()
  await sun.press('ArrowRight')
  const elevation = Number(await sun.inputValue())
  assert.equal(elevation, Number(angle) + 1)
  assert.equal(await scene(), before, 'adjusting a diagram leaves the scene alone')
  await bow.getByRole('button', { name: 'The Sun at Your Back', exact: true }).click()
  assert.equal(await box.evaluate(el => el.subtitle), 'The Sun at Your Back')
  assert.equal(await app.evaluate(el => el.editable.elevation), elevation)
  assert.equal(await scene(), await origin(), 'reset must include the selected sun height')
  await box.getByRole('button', { name: 'Close Encascada' }).click()
  console.log('Article focus, animation, fold, scene load and adjusted sun height passed')
}
