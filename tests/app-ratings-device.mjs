import assert from 'node:assert/strict'

/** Rate apps in the open Apps menu, then leave it as it was. */
export async function checkAppRatings({ host, dialog, search, trigger }, page) {
  const key = 'waterfallsim.app-ratings.v1'
  const scenes = 'cascade.scene-ratings.v1'
  const saved = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), key)
  const row = (id) => dialog.locator(`.directory [data-app="${id}"]`)
  const shown = () => dialog.locator('app-caption').evaluate((el) => el.app)
  const stars = dialog.locator('rating-rows')
  const star = (label, count) => stars.getByRole('group', { name: label, exact: true }).getByRole('radio').nth(count - 1)
  const rated = dialog.getByRole('button', { name: /^Rated · / })
  const exporter = dialog.locator('ratings-export')
  const middle = async (target) => {
    const { x, y, width, height } = await target.boundingBox()
    return [x + width / 2, y + height / 2]
  }
  const until = async (id) => {
    for (const end = Date.now() + 20000; await shown() !== id;) {
      assert.ok(Date.now() < end, `${id} is not in the preview`)
      await page.waitForTimeout(30)
    }
  }
  const places = () => dialog.evaluate((el) => ['.find', '.directory', 'app-shortcuts', 'app-caption', 'rating-rows', 'app-preview']
    .map((name) => { const { x, y, height } = el.querySelector(name).getBoundingClientRect(); return [name, x, y, height] }))

  assert.equal(await rated.count() + await exporter.count(), 0, 'nothing to list or export yet')
  const order = await dialog.getByRole('option').evaluateAll((els) => els.map((el) => el.dataset.app))
  await page.setViewportSize({ width: 1440, height: 900 })

  // Every app has its stars and its picture in the same place.
  await row('designer').hover()
  await until('designer')
  const before = await places()
  await row('ripplez').hover()
  await until('ripplez')
  assert.deepEqual(await places(), before)

  // Slowly across three columns of other apps, and on to the stars.
  const [fromX, y] = await middle(row('designer'))
  const [toX, toY] = await middle(star('Overall', 4))
  for (let left = 5; left; left--) {
    await row('designer').hover()
    await until('designer')
    let slowest = 0
    for (let x = fromX, last = Date.now(); x < toX; x += 12) {
      await page.mouse.move(x, y)
      await page.waitForTimeout(12)
      slowest = Math.max(slowest, Date.now() - last)
      last = Date.now()
    }
    await page.mouse.move(toX, toY)
    await page.waitForTimeout(350)
    // On a busy computer the pointer can stand still on the way, which counts as a stop.
    if (slowest < 100) break
  }
  assert.equal(await shown(), 'designer', 'the apps in between do not take over')
  await star('Overall', 4).click()
  await star('Fun', 5).click()
  assert.deepEqual(await saved(), { designer: { overall: 4, fun: 5 } })
  assert.ok(await search.evaluate((el) => el.matches(':focus')), 'the arrow keys still go through the apps')
  assert.deepEqual(await places(), before, 'nothing moves when the first app is rated')
  await star('Fun', 5).click()
  assert.deepEqual(await saved(), { designer: { overall: 4 } }, 'the same star takes the rating away')
  assert.match(await row('designer').getAttribute('aria-description'), /Rated 4 of 5\./)
  // An app the pointer rests on takes over, also at the right.
  await row('agate').hover()
  await until('agate')

  // The keyboard moves within the stars, and not through the apps.
  await star('Speed', 1).focus()
  await page.keyboard.press('Space')
  const active = await search.getAttribute('aria-activedescendant')
  for (const press of ['ArrowRight', 'ArrowDown']) await page.keyboard.press(press)
  assert.deepEqual((await saved()).agate, { speed: 3 })
  await page.keyboard.press('ArrowLeft')
  assert.deepEqual((await saved()).agate, { speed: 2 })
  assert.equal(await search.getAttribute('aria-activedescendant'), active)
  assert.equal(await shown(), 'agate')
  assert.ok(await star('Speed', 2).evaluate((el) => el.matches(':focus')))

  // Best first, and sorted again at once. The app being rated stays in view.
  await search.press('ArrowDown')
  await rated.click()
  const listed = () => dialog.getByRole('option').evaluateAll((els) => els.map((el) => el.dataset.app))
  const headings = () => dialog.locator('.directory [role=group]').evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')))
  assert.deepEqual([await listed(), await headings()], [['designer', 'agate'], ['4 stars', '2 stars']])
  assert.equal(await dialog.locator('choice-keys[name=Order] [aria-pressed=true]').count(), 0)
  await row('agate').hover()
  await until('agate')
  await star('Overall', 5).click()
  assert.deepEqual([await listed(), await headings()], [['agate', 'designer'], ['5 stars', '4 stars']])
  await star('Overall', 5).click()
  await star('Speed', 2).click()
  assert.deepEqual(await listed(), ['designer'])
  await page.waitForTimeout(250)
  assert.equal(await shown(), 'agate', 'it can be rated again')
  await star('Overall', 3).click()
  assert.deepEqual(await listed(), ['designer', 'agate'])
  await search.press('Escape')
  assert.deepEqual(await listed(), order, 'Escape shows every app again')
  await rated.click()
  await dialog.locator('choice-keys').getByRole('button', { name: 'Groups', exact: true }).click()
  assert.deepEqual(await listed(), order, 'and so does an order')

  // One text for scenes and apps, or shown if the browser refuses.
  const kept = await page.evaluate(([key, value]) => {
    const kept = localStorage.getItem(key)
    localStorage.setItem(key, value)
    return kept
  }, [scenes, JSON.stringify({ 'Hidden Sanctuary': { overall: 5, water: 4 } })])
  const write = (refuse) => page.evaluate((refuse) => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async (text) => {
        if (refuse) throw Error('refused')
        window.copiedRatings = text
      },
    } })
  }, refuse)
  await write(false)
  await exporter.getByRole('button', { name: 'Export ratings' }).click()
  await exporter.getByText('Copied', { exact: true }).waitFor()
  const data = JSON.parse(await page.evaluate(() => window.copiedRatings))
  assert.deepEqual(data.scenes.map(({ name, overall, water }) => [name, overall, water]), [['Hidden Sanctuary', 5, 4]])
  assert.deepEqual(data.apps, [
    { name: 'Waterfall Designer', id: 'designer', group: 'Water', overall: 4 }, { name: 'Agate', id: 'agate', group: 'Rhythm', overall: 3 }])
  await write(true)
  await exporter.locator('button').first().click()
  assert.deepEqual(JSON.parse(await exporter.locator('textarea').inputValue()).apps, data.apps)
  await exporter.getByRole('button', { name: 'Close' }).click()
  await page.evaluate(() => delete navigator.clipboard)
  assert.ok(await dialog.isVisible(), 'the menu stays open behind the text')
  await page.evaluate(([key, kept]) => kept === null ? localStorage.removeItem(key) : localStorage.setItem(key, kept), [scenes, kept])

  // A new menu, and one that hears of stars given in another tab.
  assert.deepEqual(await host.evaluate((el) => [...document.createElement(el.localName).ratings.keys()]), ['designer', 'agate'])
  await page.evaluate((key) => {
    localStorage.setItem(key, JSON.stringify({ agate: { overall: 3 }, gone: { overall: 1 } }))
    window.dispatchEvent(new StorageEvent('storage', { key }))
  }, key)
  await dialog.getByRole('button', { name: 'Rated · 1', exact: true }).waitFor()

  // Room for everything, also in smaller windows.
  for (const [width, height] of [[1440, 900], [1280, 720], [1100, 800], [820, 700], [600, 800]]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const { off, picture } = await dialog.evaluate((el) => {
      const menu = el.getBoundingClientRect()
      const boxes = ['.rated', 'ratings-export', 'rating-rows', 'app-preview'].map((name) => [name, el.querySelector(name).getBoundingClientRect()])
      const rows = el.querySelector('rating-rows')
      const beside = el.querySelector('app-shortcuts').shadowRoot.querySelector('.names').getBoundingClientRect()
      return {
        off: [...boxes.filter(([, box]) => box.left < menu.left || box.right > menu.right || box.bottom > menu.bottom).map(([name]) => name),
          ...boxes.slice(0, 2).filter(([, box]) => box.left < beside.left || box.bottom > beside.bottom).map(([name]) => name + ' beside the favorites'),
          ...rows.scrollWidth > rows.clientWidth ? ['stars'] : []],
        picture: el.querySelector('app-preview').clientHeight,
      }
    })
    assert.deepEqual(off, [], `${width} wide`)
    assert.ok(picture > 150, `${picture} pixels for the picture at ${width} by ${height}`)
  }

  await page.setViewportSize({ width: 1420, height: 810 })
  await row('agate').hover()
  await until('agate')
  await star('Overall', 3).click()
  assert.deepEqual(Object.keys(await saved()), ['gone'])
  assert.equal(await rated.count() + await exporter.count(), 0)
  await page.evaluate((key) => localStorage.removeItem(key), key)
  await search.focus()
  assert.equal(await trigger.getAttribute('aria-expanded'), 'true')
  console.log('App ratings · stars, crossing, keys, best first, one export, other tabs and small windows passed')
}
