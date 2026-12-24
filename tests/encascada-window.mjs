import assert from 'node:assert/strict'

async function sizeBook(page, app, width, height) {
  // Keep the production window and keyboard handler, with a small main
  // framebuffer for the software adapter. The preview is a real GPU canvas.
  await app.evaluate(el => {
    el.shadowRoot.querySelector('canvas').style.cssText = 'width:25vw;height:25vh;transform:scale(4);transform-origin:top left'
  })
  await page.setViewportSize({ width, height })
}

/** Exercise the complete route through the same window and controller used by
 * the Apps menu. The simulated waterfall stays paused during the checks. */
export async function checkBookWindow(page) {
  const app = page.locator('cascade-lab')
  const box = app.locator('studio-window#encascada')
  const book = box.locator('encascada-book')
  const open = async () => {
    await app.evaluate(el => el.jumps.toApp('encascada'))
    await book.getByRole('navigation', { name: 'Encyclopedia' }).waitFor()
  }
  const nav = name => book.getByRole('navigation', { name: 'Encyclopedia' }).getByRole('button', { name, exact: true })
  const article = async (query, name) => {
    await nav('Contents').click()
    const field = book.getByRole('searchbox', { name: 'Search articles' })
    await field.fill(query)
    await book.locator('article-index').getByRole('link', { name, exact: true }).waitFor()
    await field.press('Enter')
    await book.getByRole('heading', { level: 2, name }).waitFor()
  }
  const scene = () => app.evaluate(el => JSON.stringify([el.lab.index, el.editable]))
  const origin = () => app.evaluate(el => JSON.stringify([el.lab.index, el.loadedScene]))
  await sizeBook(page, app, 1100, 760)
  await app.evaluate(el => el.change(new CustomEvent('tune', { detail: { flow: 9.5 } })))
  const initial = await scene()
  await open()
  // Contents uses a real still. Only an explicit Play should borrow the GPU stage.
  const cover = book.locator('featured-fall')
  await cover.locator('scene-thumb img').waitFor({ timeout: 90000 })
  assert.equal(await cover.locator('live-scene canvas').count(), 0)
  await page.mouse.move(0, 0)
  await box.screenshot({ path: '.cache/encascada-contents.png', timeout: 90000 })
  assert.equal(await scene(), initial)
  const reopenAt = async (position) => {
    await book.evaluate((el, top) => {
      el.page.place = top
      return new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    }, position)
    assert.equal(await book.evaluate(el => el.page.place), position)
    await box.getByRole('button', { name: 'Close Encascada' }).click()
    await box.waitFor({ state: 'detached' })
    await open()
    await page.waitForFunction(({ el, top }) => Math.abs(el.page?.place - top) < 2,
      { el: await book.elementHandle(), top: position })
  }
  await reopenAt(2048)
  await article('kaieteur', 'Kaieteur Falls')
  await reopenAt(701)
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
    if (popup === 'presets') {
      // The book stops after the library has begun, and must not take the
      // stage away from it when its own preview expires.
      await page.waitForFunction(() => document.querySelector('cascade-lab').lab.previewStage, null, { timeout: 60000 })
      await page.waitForTimeout(1900)
      assert.ok(await app.evaluate(el => !!el.lab.previewStage), 'the library keeps its live preview')
    }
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
  const beforeEdit = await scene()
  await box.getByRole('button', { name: 'Close Encascada' }).click()
  if (!await app.evaluate(el => el.windows.isOpen('explorer'))) await page.keyboard.press('y')
  const explorer = app.locator('#explorer settings-explorer')
  const query = explorer.getByLabel('Search settings')
  await query.fill('Height of the sun')
  await explorer.locator('setting-row flow-slider input[type=range]').first().press('ArrowRight')
  assert.equal(await app.evaluate(el => el.editable.elevation), elevation + 1)
  await query.fill('')
  await explorer.locator('[data-id="~changed"] > .row').click()
  await explorer.getByRole('button', { name: 'Reset all' }).click()
  assert.equal(await scene(), beforeEdit, 'reset restores the angle chosen in the diagram')
  console.log('Article focus, animation, fold, scene load, search and Explorer reset passed')
}

/** The downloaded edition must reach the same articles and diagram code
 * without the hosted module or a populated browser cache. */
export async function checkBookOffline(browser, url) {
  const page = await browser.newPage({ viewport: { width: 384, height: 216 }, offline: true })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(120000)
  try {
    await page.goto(url)
    const app = page.locator('cascade-lab')
    await app.evaluate(el => { el.lab.sim.paused = true })
    await page.waitForFunction(() => {
      const el = document.querySelector('cascade-lab')
      return el?.error || el?.lab.ready
    })
    assert.ok(!await app.evaluate(el => el.error))
    await sizeBook(page, app, 1280, 800)
    await app.evaluate(el => el.jumps.toApp('orrery'))
    await app.locator('#orrery instrument-view orrery-studio').waitFor()
    await app.evaluate(el => el.jumps.toApp('encascada'))
    const box = app.locator('studio-window#encascada')
    const book = box.locator('encascada-book')
    const index = book.locator('article-index')
    await index.getByRole('link').first().waitFor()
    // The page says how many articles it holds. Each needs its line in the list.
    const count = Number((await book.locator('catalog-page').getByRole('status').textContent()).split(' ')[0])
    assert.ok(count > 130, `${count} articles`)
    assert.equal(await index.getByRole('link').count(), count)
    await book.locator('featured-fall scene-thumb img').waitFor()
    await page.mouse.move(0, 0)
    await box.screenshot({ path: '.cache/encascada-offline.png' })
    await book.getByRole('searchbox', { name: 'Search articles' }).fill('Mosi-oa-Tunya')
    await index.getByRole('link', { name: 'Victoria Falls', exact: true }).click()
    await book.getByRole('heading', { level: 2, name: 'Victoria Falls' }).waitFor()
    await page.keyboard.press('Alt+ArrowLeft')
    await index.getByRole('link', { name: 'Victoria Falls', exact: true }).waitFor()
    await book.getByRole('button', { name: 'Diagrams', exact: true }).click()
    await book.locator('diagrams-page').getByText('The bow in the spray', { exact: true }).click()
    await book.locator('bow-model').waitFor()
    assert.deepEqual(errors, [])
    console.log('Offline Contents, Victoria Falls by local name, history and rainbow diagram passed')
  } finally {
    await page.close()
  }
}
