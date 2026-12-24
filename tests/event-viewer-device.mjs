import assert from 'node:assert/strict'

/** The Event Viewer in a browser. tests/event-log.test.mjs covers the log. */
export async function checkEventViewer(page) {
  await page.evaluate(async () => {
    // Open it as the Apps menu does, which loads it.
    const app = document.createElement('instrument-view')
    app.app = 'events'
    app.settings = window.model.defaults
    app.standalone = true
    document.body.append(app)
    await customElements.whenDefined('event-viewer')
    app.remove()
    const host = document.createElement('div')
    host.id = 'event-check'
    host.style.cssText = 'position:fixed;left:2px;top:2px;width:640px;height:420px;z-index:9999'
    const viewer = document.createElement('event-viewer')
    window.eventsBefore = viewer.log.events
    viewer.log.clear()
    for (let i = 0; i < 200; i++) viewer.log.add({ level: 'Information', source: 'Scene', message: `Opened scene ${i}`, at: 1e12 + i * 1000 })
    viewer.log.add({ level: 'Warning', source: 'Sound', message: 'Audio is unavailable', at: 1e12 + 300_000 })
    console.warn('A console warning')
    window.dispatchEvent(new ErrorEvent('error', { message: 'Test failure', error: new Error('Test failure') }))
    host.append(viewer)
    document.body.append(host)
  })
  const viewer = page.locator('#event-check event-viewer')
  const rows = viewer.locator('tbody tr')
  const first = () => rows.first().innerText()
  try {
    assert.match(await first(), /Error[\s\S]*App[\s\S]*Test failure/, 'an uncaught error is the newest event')
    assert.match(await rows.nth(1).innerText(), /Warning[\s\S]*Console[\s\S]*A console warning/)
    assert.ok(await rows.count() < 203, 'a long log is built as it scrolls')

    await rows.first().click()
    assert.match(await viewer.locator('article pre').innerText(), /Error: Test failure/)
    await page.keyboard.press('ArrowDown')
    assert.equal(await viewer.locator('article .field p').innerText(), 'A console warning')
    await page.keyboard.press('End')
    assert.equal(await viewer.locator('article .field p').innerText(), 'Opened scene 0')
    assert.equal(await viewer.locator('tr[aria-selected=true]').evaluate((row) => {
      const table = row.getRootNode().host.getBoundingClientRect(), { top, bottom } = row.getBoundingClientRect()
      return top >= table.top && bottom <= table.bottom + 1
    }), true, 'the keys keep the selected row in view')

    await viewer.getByRole('button', { name: /^Information/ }).click()
    assert.equal(await rows.count(), 3)
    await viewer.getByRole('combobox', { name: 'Source' }).selectOption('Sound')
    assert.equal(await rows.count(), 1)
    await viewer.getByRole('combobox', { name: 'Source' }).selectOption('')
    await viewer.getByRole('searchbox').fill('console')
    assert.equal(await rows.count(), 1)
    await viewer.getByRole('searchbox').fill('nothing like this')
    assert.equal(await viewer.getByRole('status').innerText(), 'No events match.')
    await viewer.getByRole('searchbox').fill('')

    await viewer.getByRole('columnheader', { name: 'Level' }).getByRole('button').click()
    assert.match(await first(), /Error/)

    for (const width of [640, 340]) {
      await page.locator('#event-check').evaluate((el, w) => { el.style.width = `${w}px` }, width)
      assert.equal(await viewer.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true, `fits in ${width} px`)
    }
    await viewer.getByRole('button', { name: 'Clear', exact: true }).click()
    assert.equal(await viewer.getByRole('status').innerText(), 'Nothing has happened yet.')
  } finally {
    await page.evaluate(() => {
      const { log } = document.querySelector('#event-check event-viewer')
      log.clear()
      log.restore(JSON.stringify(window.eventsBefore))
      delete window.eventsBefore
      document.querySelector('#event-check').remove()
    })
  }
  console.log('Event Viewer · capture, keys, filters, sorting and 340 px width passed')
}

/** The corner of its window. No other window has one. */
export async function checkWindowSize(page) {
  const view = page.viewportSize()
  await page.setViewportSize({ width: 1280, height: 800 })
  const open = () => page.evaluate(async () => {
    const pane = document.createElement('studio-window')
    Object.assign(pane, { id: 'events', className: 'instrument', heading: 'Event Viewer' })
    const app = Object.assign(document.createElement('instrument-view'), { app: 'events', settings: window.model.defaults, standalone: true })
    pane.append(app)
    document.body.append(pane)
    await customElements.whenDefined('event-viewer')
    await app.updateComplete
  })
  const pane = page.locator('studio-window#events'), grip = pane.locator('size-grip')
  const size = async () => {
    const { width, height } = await pane.boundingBox()
    return [Math.round(width), Math.round(height)]
  }
  const drag = async (x, y) => {
    const box = await grip.boundingBox()
    await page.mouse.move(box.x + 8, box.y + 8)
    await page.mouse.down()
    await page.mouse.move(box.x + 8 + x / 2, box.y + 8 + y / 2)
    await page.mouse.move(box.x + 8 + x, box.y + 8 + y)
    await page.mouse.up()
  }
  try {
    await open()
    await grip.waitFor()
    const usual = await size()
    await drag(120, 60)
    assert.deepEqual(await size(), [usual[0] + 120, usual[1] + 60], 'the corner follows the pointer')
    await drag(3000, 3000)
    const { x, y, width, height } = await pane.boundingBox()
    assert.ok(x + width <= 1272 && y + height <= 792, 'it stays on the screen')
    await drag(-3000, -3000)
    assert.deepEqual(await size(), [320, 320], 'and never gets too small to use')
    assert.equal(await pane.locator('event-viewer').evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true, 'its smallest size fits')
    // With an event open, the list, its details and the corner all keep their place.
    await pane.locator('tbody tr').first().click()
    assert.deepEqual(await pane.locator('event-viewer').evaluate((el) => {
      const [table, article, footer] = ['.table', 'article', 'footer'].map((part) => el.renderRoot.querySelector(part).getBoundingClientRect())
      return [table.height >= 70, table.bottom <= article.top, article.bottom <= footer.top, footer.bottom <= el.getBoundingClientRect().bottom]
    }), [true, true, true, true])
    await grip.focus()
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Shift+ArrowDown')
    assert.deepEqual(await size(), [328, 368])

    await pane.evaluate((el) => el.remove())
    await open()
    assert.deepEqual(await size(), [328, 368], 'it opens at the size it had')
    const { y: at } = await pane.boundingBox()
    await page.setViewportSize({ width: 390, height: 270 })
    assert.ok((await size())[1] <= 254, 'a smaller screen holds it')
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.waitForFunction((y) => document.querySelector('studio-window#events').getBoundingClientRect().y === y, at)
    await pane.getByRole('button', { name: 'Fold Event Viewer' }).click()
    assert.ok((await size())[1] < 60, 'folding leaves the title bar')
    await pane.getByRole('button', { name: 'Expand Event Viewer' }).click()
    await grip.dblclick()
    assert.deepEqual(await size(), usual, 'a double click goes back')
    assert.equal(await page.evaluate(() => localStorage.getItem('cascade.window-sizes.v1')), '{}')

    // A damaged size is left out, and any window with a corner can be resized.
    await pane.evaluate((el) => el.remove())
    await page.evaluate(() => localStorage.setItem('cascade.window-sizes.v1', '{"events":[1,1],"history":[500,400]}'))
    await open()
    assert.deepEqual(await size(), usual)
    assert.deepEqual(await page.evaluate(() => {
      const other = Object.assign(document.createElement('studio-window'), { id: 'history', className: 'instrument', heading: 'History' })
      document.body.append(other)
      return other.updateComplete.then(() => {
        const { width, height } = other.getBoundingClientRect()
        other.remove()
        return [width, height]
      })
    }), [500, 400])
  } finally {
    await pane.evaluate((el) => el.remove())
    await page.evaluate(() => localStorage.removeItem('cascade.window-sizes.v1'))
    await page.setViewportSize(view)
  }
}
