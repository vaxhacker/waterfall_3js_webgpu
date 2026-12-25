import assert from 'node:assert/strict'

/** Rate scenes in an open library that shows every scene, then leave it as it was. */
export async function checkRatings(page, library) {
  const tile = (index) => library.locator(`article .tile[data-scene="${index}"]`)
  const details = library.locator('aside')
  const shown = () => details.locator('.detail-name h4').textContent()
  const star = (row, stars) => details.locator('star-rating').nth(row).locator('input').nth(stars - 1)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('cascade.scene-ratings.v1') ?? '{}'))
  const rated = library.locator('.rated')
  const exporter = library.locator('ratings-export')
  const [first, second, third] = await library.evaluate((el) =>
    [...el.shadowRoot.querySelectorAll('article .tile')].slice(0, 3).map((t) => ({
      index: Number(t.dataset.scene), name: t.querySelector('strong').textContent,
    })))
  assert.equal(await rated.count() + await exporter.count(), 0, 'nothing to list or export yet')

  // On the way to the details, the cards in between do not take over.
  await tile(first.index).hover()
  await page.waitForFunction((name) =>
    document.querySelector('preset-browser').shadowRoot.querySelector('.detail-name h4').textContent === name, first.name)
  // Both moves at once: on a busy machine the pointer would rest in between.
  const [over, there] = await Promise.all([tile(second.index), details.locator('.detail-name')].map((part) => part.evaluate((el) => {
    const { x, y, width, height } = el.getBoundingClientRect()
    return [x + width / 2, y + height / 2]
  })))
  await Promise.all([page.mouse.move(...over), page.mouse.move(...there)])
  await page.waitForTimeout(400)
  assert.equal(await shown(), first.name)
  await star(0, 5).click()
  await star(2, 4).click()
  assert.deepEqual(await saved(), { [first.name]: { overall: 5, water: 4 } })
  assert.equal(await tile(first.index).locator('.stars [data-on]').count(), 5)
  await star(2, 4).click()
  assert.deepEqual(await saved(), { [first.name]: { overall: 5 } }, 'the same star takes the rating away')

  // Resting on a card shows it. Its keys rate the whole scene.
  await tile(second.index).hover()
  await page.waitForFunction((name) =>
    document.querySelector('preset-browser').shadowRoot.querySelector('.detail-name h4').textContent === name, second.name)
  await tile(second.index).locator('.card').focus()
  await page.keyboard.press('3')
  await tile(third.index).locator('.card').focus()
  await page.keyboard.press('4')
  assert.deepEqual(await saved(), { [first.name]: { overall: 5 }, [second.name]: { overall: 3 }, [third.name]: { overall: 4 } })

  // The best come first. A new order leaves the details with their scene.
  await details.locator('.detail-name').hover()
  await rated.focus()
  await rated.press('Enter')
  const names = () => library.locator('article .tile strong').allTextContents()
  assert.deepEqual(await names(), [first.name, third.name, second.name])
  const before = await shown()
  await star(0, 1).click()
  assert.equal(await shown(), before)
  await star(1, 2).click()
  assert.deepEqual((await saved())[before], { overall: 1, picture: 2 })
  assert.deepEqual(await names(), [third.name, second.name, first.name])
  await tile(second.index).locator('.card').focus()
  await page.keyboard.press('5')
  assert.deepEqual(await names(), [second.name, third.name, first.name])
  assert.ok(await tile(second.index).locator('.card').evaluate((card) => card.matches(':focus')), 'the keyboard stays on the scene')

  // Copies everything, or shows it if the browser refuses.
  const write = (refuse) => page.evaluate((refuse) => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async (text) => {
        if (refuse) throw Error('refused')
        window.copiedRatings = text
      },
    } })
  }, refuse)
  await write(false)
  await exporter.locator('button').first().click()
  await exporter.getByText('Copied', { exact: true }).waitFor()
  const { scenes, apps } = JSON.parse(await page.evaluate(() => window.copiedRatings))
  assert.deepEqual(scenes.map(({ name, overall }) => [name, overall]), [[first.name, 1], [second.name, 5], [third.name, 4]])
  assert.deepEqual(apps, [], 'apps have a part of their own')
  await write(true)
  await exporter.locator('button').first().click()
  assert.equal(JSON.parse(await exporter.locator('textarea').inputValue()).scenes.length, 3)
  await exporter.getByRole('button', { name: 'Close' }).click()

  // A scene that was taken out keeps its stars, but is not counted.
  const store = (change) => page.evaluate((change) => {
    const key = 'cascade.scene-ratings.v1'
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), ...change }))
    window.dispatchEvent(new StorageEvent('storage', { key }))
  }, change)
  const { [first.name]: kept } = await saved()
  await store({ 'A scene that left': { overall: 5 } })
  await page.waitForTimeout(100)
  assert.equal(await rated.textContent(), 'Rated · 3')
  await tile(first.index).locator('.card').focus()
  await page.keyboard.press('4')
  assert.deepEqual((await saved())['A scene that left'], { overall: 5 })
  await store({ 'A scene that left': undefined, [first.name]: kept })

  // A browser that does not save says so, and saves later without losing anything.
  await page.evaluate(() => {
    window.keepRating = Storage.prototype.setItem
    Storage.prototype.setItem = () => { throw new DOMException('Test quota', 'QuotaExceededError') }
  })
  await page.keyboard.press('Escape')
  await tile(second.index).locator('.card').focus()
  await page.keyboard.press('2')
  await details.getByText('can’t save ratings').waitFor()
  await page.evaluate((name) => {
    Storage.prototype.setItem = window.keepRating
    const key = 'cascade.scene-ratings.v1'
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), [name]: { sound: 5 } }))
  }, third.name)
  await tile(first.index).locator('.card').focus()
  await page.keyboard.press('0')
  assert.deepEqual(await saved(), { [first.name]: { picture: 2 }, [second.name]: { overall: 2 }, [third.name]: { sound: 5 } })
  assert.equal(await details.getByText('can’t save ratings').count(), 0)

  for (const { index } of [first, second, third]) {
    await tile(index).hover()
    await page.waitForTimeout(350)
    for (const on of await details.locator('star-rating input:checked').all()) await on.click()
  }
  assert.deepEqual(await saved(), {})
  await library.getByText('Show all scenes').click()
  assert.equal(await rated.count(), 0)
  console.log('Scene ratings · stars, keys, order, export and refused storage passed')
}
