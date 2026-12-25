import assert from 'node:assert/strict'
import { contrast } from './desktop-ink.mjs'

// The follow action beside Play tour, in the toolbar and in the Tour Editor, on
// a touch screen. Without a GPU the tour stands still, so every state holds.
export async function checkNextTour(browser, script) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true, isMobile: true })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.stack || error.message))
  try {
    const url = 'https://cascade.test/'
    await page.route(url, (route) => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><toolbar-fixture></toolbar-fixture>',
    }))
    await page.goto(url)
    await page.addScriptTag({ content: script })
    const app = page.locator('toolbar-fixture')
    const button = (name) => app.getByRole('button', { name, exact: true })
    const option = (name) => app.getByRole('option', { name, exact: true })
    const focused = async (target) => {
      for (let i = 0; i < 40 && !await target.evaluate((node) => node.matches(':focus')); i++) await page.waitForTimeout(25)
      return target.evaluate((node) => node.matches(':focus'))
    }
    const follows = () => app.evaluate(({ tour: { tour: { loop, after } } }) => ({ loop, after }))
    const inTours = app.locator('tour-library follow-action')
    const choice = (name, within = inTours) => within.getByRole('button', { name, exact: true })
    const pressed = (within = inTours) => within.locator('[aria-pressed=true]').innerText()
    const settings = inTours.getByText('Morph settings', { exact: true })
    await app.evaluate(async (shell) => {
      shell.full = true
      shell.windows.set('explorer', false)
      await shell.setTour('idle')
      const sheet = document.createElement('style')
      sheet.textContent = '.loading{display:none}'
      shell.shadowRoot.append(sheet)
    })

    // Three choices, and nothing more until Random leads to another tour.
    await app.evaluate((shell) => shell.setTour('tour'))
    await button('Choose a tour').click()
    assert.deepEqual(await inTours.locator('.segments button').allInnerTexts(), ['Stop', 'Loop', 'Random'])
    assert.deepEqual([await pressed(), await settings.count()], ['Loop', 0])
    await choice('Stop').click()
    assert.deepEqual(await follows(), { loop: false, after: undefined })
    await choice('Random').click()
    assert.deepEqual([await follows(), await settings.count()], [{ loop: false, after: {} }, 1])
    assert.equal(await app.locator('tour-preview footer span').first().innerText().then((words) => words.split(' · ')[1]), 'Then random')

    // The morph is the usual one until someone opens the settings and moves something.
    assert.ok(!await inTours.locator('morph-controls').isVisible())
    await settings.click()
    const kind = inTours.getByLabel('Change into the next tour')
    await kind.selectOption('Cascade morph')
    // Morpheus, as in the Tour Editor. Nothing plays here, so it has no playhead.
    const device = inTours.locator('morpheus-device')
    assert.ok(await device.isVisible())
    assert.equal(await device.getByRole('slider', { name: 'Scrub morph' }).count(), 0)
    assert.match(await device.locator('time').innerText(), /^\d+\.\d\d s$/i)
    // Only where a slider is let go is kept.
    await page.evaluate(() => {
      const { setItem } = Storage.prototype
      window.kept = 0
      Storage.prototype.setItem = function (key, text) { window.kept += key === 'cascade.tour-follow.v1'; return setItem.call(this, key, text) }
    })
    const slider = inTours.getByRole('slider', { name: 'In', exact: true })
    await slider.scrollIntoViewIfNeeded()
    const track = await slider.boundingBox()
    await page.mouse.move(track.x + 10, track.y + track.height / 2)
    await page.mouse.down()
    await page.mouse.move(track.x + track.width - 10, track.y + track.height / 2, { steps: 12 })
    assert.equal(await page.evaluate(() => window.kept), 0)
    await page.mouse.up()
    assert.equal(await page.evaluate(() => window.kept), 1)
    assert.ok((await follows()).after.morph.in > 9)
    await inTours.getByRole('slider', { name: 'Out', exact: true }).fill('3')
    await inTours.getByRole('slider', { name: 'Warp', exact: true }).fill('9')
    const { after } = await follows()
    assert.deepEqual([after.morph.mode, after.morph.out, after.morph.warp], ['Cascade morph', 3, 9])

    // Everything is inside the window and readable.
    for (const [width, height] of [[320, 640], [390, 844], [600, 900], [844, 390], [1280, 800]]) {
      await page.setViewportSize({ width, height })
      const over = await inTours.evaluate((node) => {
        const { left, right } = node.getBoundingClientRect()
        return [...node.renderRoot.querySelectorAll('button, summary, transition-fields, morph-controls')].filter((part) => {
          const box = part.getBoundingClientRect()
          return box.left < left - 1 || box.right > right + 1 || part.scrollWidth > part.clientWidth + 1
        }).map((part) => part.textContent.trim() || part.localName)
      })
      assert.deepEqual(over, [], `${width} × ${height}`)
    }
    const faint = []
    for (const theme of ['Lagoon', 'DOS ASCII', 'Windows 95', 'Windows 11', 'Amiga Workbench', 'NeXTSTEP']) {
      await app.evaluate((shell, theme) => shell.setTheme(theme), theme)
      await inTours.scrollIntoViewIfNeeded()
      const targets = [...['Stop', 'Random'].map((name) => [name, choice(name)]), ['Morph settings', settings]]
      for (const [name, count, ratio] of await contrast(page, targets))
        if (count < 10 || ratio < 4.5) faint.push(`${theme}: ${name} ${ratio}`)
    }
    assert.deepEqual(faint, [])
    await button('Close tours').click()

    // The toolbar has the same choices.
    const bar = app.locator('.tour-actions').getByRole('combobox', { name: 'Follow action' })
    assert.deepEqual(await bar.locator('option').allTextContents(), ['Stop', 'Loop', 'Random'])
    assert.equal(await bar.inputValue(), 'Random')
    await bar.selectOption('Loop')
    assert.deepEqual(await follows(), { loop: true, after: undefined })
    await bar.selectOption('Random')
    assert.deepEqual([await follows(), await bar.inputValue()], [{ loop: false, after: {} }, 'Random'])
    // A built-in tour keeps it on this device, also where someone only looks at it.
    await app.evaluate((shell) => shell.setTour('idle'))
    await button('Choose a tour').click()
    assert.equal(await pressed(), 'Random')
    // Version 1.5 could name the tour that follows. Such a tour stops now.
    await page.evaluate(() => {
      const kept = JSON.parse(localStorage.getItem('cascade.tour-follow.v1'))
      localStorage.setItem('cascade.tour-follow.v1', JSON.stringify({ ...kept, Moonfall: { loop: false, after: { tour: 'After dark' } }, 'After dark': { loop: false, after: {} } }))
    })
    await option('After dark').focus()
    await app.locator('tour-preview footer').getByText('Then random').waitFor()
    await option('Moonfall').focus()
    await app.locator('tour-preview footer').getByText('Then random').waitFor({ state: 'detached' })

    // The Tour Editor has the same control for its draft.
    await button('Edit tour').click()
    const editor = app.locator('tour-editor'), draft = editor.locator('follow-action')
    await draft.waitFor()
    assert.equal(await pressed(draft), 'Random')
    await choice('Stop', draft).click()
    assert.deepEqual(await editor.evaluate(({ draft }) => [draft.loop, draft.after]), [false, undefined])
    await editor.getByRole('button', { name: 'Undo tour edit', exact: true }).click()
    assert.equal(await pressed(draft), 'Random')

    // A tour of macros leaves them still when it stops, also halfway through
    // the fade into its first scene. Reduced motion fades into every tour.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const routed = await app.evaluate((shell) => {
      const { lab, track } = shell
      const moving = () => Object.keys(lab.settings.routes).filter((key) => /^macro\d+$/.test(key))
      shell.canvas = document.createElement('canvas')
      lab.ready = true
      shell.tours.start({ detail: { name: 'Macro Sessions' } })
      for (let i = 0; i < 200 && !track.arriving; i++) {
        shell.tours.loading = undefined
        shell.tours.advance(0.05)
      }
      const before = moving()
      shell.tours.stop()
      lab.ready = false
      return [before, moving()]
    })
    assert.deepEqual(routed, [['macro1', 'macro2'], []])
    assert.deepEqual(errors, [])
    console.log('Follow action: three choices, morph settings, five sizes, ink in six looks, toolbar and editor passed')
  } finally {
    await page.close()
  }
}
