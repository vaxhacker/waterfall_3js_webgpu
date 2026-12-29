import assert from 'node:assert/strict'
import { checkWindowSize } from './window-size-device.mjs'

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
    // A busy computer can bring a stall in between, which would be the newest.
    const { add } = viewer.log
    viewer.log.add = (event) => { if (event.message !== 'The page stood still') add.call(viewer.log, event) }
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
    const shape = await viewer.evaluate(async el => {
      const preview = document.createElement('event-viewer')
      preview.preview = true
      preview.style.width = '646px'
      el.after(preview)
      await preview.updateComplete
      const ratio = preview.offsetWidth / preview.offsetHeight
      const fits = preview.scrollHeight <= preview.clientHeight + 1
      preview.remove()
      return { ratio, fits }
    })
    assert.ok(shape.ratio > 1.7 && shape.fits, 'the Apps preview stays landscape even with hundreds of events')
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
    // Every category is there before anything was logged in it, and Achievements knows earlier visits.
    const choices = await viewer.getByRole('combobox', { name: 'Source' }).locator('option').allInnerTexts()
    assert.ok(['Achievements', 'Capture', 'ON AIR', 'Tour'].every((name) => choices.includes(name)), choices.join())
    await viewer.getByRole('combobox', { name: 'Source' }).selectOption('Achievements')
    await viewer.getByRole('button', { name: /^Information/ }).click()
    const known = await viewer.evaluate((el) => el.achieved.progress.events().length)
    if (!known) assert.equal(await viewer.getByRole('status').innerText(), 'No achievements unlocked yet.')
    await viewer.evaluate((el) => {
      const { progress } = el.achieved
      progress.events = () => [{ id: -1, level: 'Information', source: 'Achievements', message: 'Unlocked First light', detail: 'Open a scene', at: 1e12, since: 1e12, count: 1 }]
      el.requestUpdate()
    })
    assert.match(await first(), /Achievements[\s\S]*Unlocked First light/)
    assert.equal(await rows.count(), 1)
    await viewer.evaluate((el) => { delete el.achieved.progress.events })
    await viewer.getByRole('button', { name: /^Information/ }).click()
    await viewer.getByRole('combobox', { name: 'Source' }).selectOption('')
    await viewer.getByRole('searchbox').fill('console')
    assert.equal(await rows.count(), 1)
    await viewer.getByRole('searchbox').fill('nothing like this')
    assert.equal(await viewer.getByRole('status').innerText(), 'No events match.')
    await viewer.getByRole('searchbox').fill('')

    await viewer.getByRole('columnheader', { name: 'Level' }).getByRole('button').click()
    assert.match(await first(), /Error/)

    for (const width of [640, 340, 304]) {
      await page.locator('#event-check').evaluate((el, w) => { el.style.width = `${w}px` }, width)
      const source = await viewer.getByRole('combobox', { name: 'Source' }).boundingBox()
      assert.ok(source.width >= 105, 'All sources fits alongside severity counts')
      assert.equal(await viewer.evaluate((el) => el.scrollWidth <= el.clientWidth + 1), true, `fits in ${width} px`)
    }
    await viewer.getByRole('button', { name: 'Clear', exact: true }).click()
    assert.equal(await viewer.getByRole('status').innerText(), 'Nothing has happened yet.')
  } finally {
    await page.evaluate(() => {
      const { log } = document.querySelector('#event-check event-viewer')
      delete log.add
      log.clear()
      log.restore(JSON.stringify(window.eventsBefore))
      delete window.eventsBefore
      document.querySelector('#event-check').remove()
    })
  }
  console.log('Event Viewer · capture, keys, filters, sorting and 304 px width passed')
}

/** Its window at the smallest size, with an event open: the list, its details
 * and the corner all keep their place. */
export const checkEventWindow = (page) => checkWindowSize(page, { app: 'events', heading: 'Event Viewer', element: 'event-viewer' }, async (pane) => {
  await pane.locator('tbody tr').first().click()
  assert.deepEqual(await pane.locator('event-viewer').evaluate((el) => {
    const [table, article, footer] = ['.table', 'article', 'footer'].map((part) => el.renderRoot.querySelector(part).getBoundingClientRect())
    return [table.height >= 70, table.bottom <= article.top, article.bottom <= footer.top, footer.bottom <= el.getBoundingClientRect().bottom]
  }), [true, true, true, true])
})
