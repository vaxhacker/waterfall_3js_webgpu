import assert from 'node:assert/strict'
import { contrast } from './desktop-ink.mjs'

// The line below the toolbar and what fills it: a tour chosen in Tours, or the
// end of a tour set to Random. On a touch screen.
// Without a GPU the tour stands still, so every state holds.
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
    const says = (words) => page.waitForFunction((words) => document.querySelector('toolbar-fixture').shadowRoot
      .querySelector('.next-tour [role=status]').textContent.trim() === words, words)
    const focused = (target) => target.evaluate((node) => node.matches(':focus'))
    await app.evaluate(async (shell) => {
      shell.full = true
      shell.panel = false
      await shell.setTour('idle')
      const sheet = document.createElement('style')
      sheet.textContent = '.loading{display:none}'
      shell.shadowRoot.append(sheet)
    })

    // Without a tour there is nothing to come after.
    await button('Choose a tour').click()
    assert.equal(await button('Play after this one').count(), 0)
    await button('Close tours').click()
    await app.evaluate((shell) => shell.setTour('tour'))
    await button('Choose a tour').click()
    assert.ok(await button('Play after this one').isDisabled(), 'that tour is on screen')
    await option('Moonfall').click()

    const faint = []
    for (const theme of ['Lagoon', 'DOS ASCII', 'Windows 95', 'Windows 11', 'Amiga Workbench', 'NeXTSTEP']) {
      await app.evaluate((shell, theme) => shell.setTheme(theme), theme)
      const targets = [...['Present', 'Play after this one'].map((name) => [name, button(name)]),
        ['Loop', app.locator('tour-library tour-ending')]]
      for (const [name, count, ratio] of await contrast(page, targets))
        if (count < 10 || ratio < 4.5) faint.push(`${theme}: ${name} ${ratio}`)
    }
    assert.deepEqual(faint, [])

    // The focus goes back to the toolbar, without a tip over the line.
    const back = async () => {
      assert.ok(await focused(button('Choose a tour')))
      await page.waitForTimeout(700)
      assert.equal(await app.locator('control-tip tip-surface').count(), 0)
    }
    await button('Play after this one').press('Enter')
    await says('Next: Moonfall')
    await back()
    await button('Choose a tour').click()
    await option('The Orchard Above the Storm').click()
    await button('Play after this one').click()
    await says('Next: The Orchard Above the Storm')

    // Close to the toolbar and clear of everything else, with room for a finger.
    // The way back from something opened stands below it.
    await app.evaluate(async ({ sharing }) => {
      sharing.opened = 'Night walk by the river'
      await sharing.updateComplete
    })
    for (const [width, height] of [[320, 640], [360, 740], [375, 667], [376, 740], [390, 844], [475, 900], [476, 900], [600, 900],
      [810, 900], [811, 760], [844, 390], [1160, 760], [1440, 900]]) {
      await page.setViewportSize({ width, height })
      const found = await app.evaluate((shell) => {
        const box = (query) => (query === 'go-back' ? shell.sharing : shell).shadowRoot.querySelector(query)?.getBoundingClientRect()
        const text = box('.next-tour span')
        const cross = box('.next-tour button')
        const area = { left: text.left, top: Math.min(text.top, cross.top), right: cross.right, bottom: cross.top + 44 }
        const over = ['.brand', '.mobile-help', '.chooser', '.utilities', '.readouts', '.dock', 'go-back'].filter((query) => {
          const other = box(query)
          return other?.width && other.left < area.right && other.right > area.left && other.top < area.bottom && other.bottom > area.top
        })
        return { over, back: box('go-back').height > 40, inside: area.left >= 0 && area.right <= innerWidth, named: text.width > 80, wide: cross.width >= 44 }
      })
      assert.deepEqual(found, { over: [], back: true, inside: true, named: true, wide: true }, `${width} × ${height}`)
    }
    await button('Keep the opened scene').click()

    // A finger just below the cross still meets it. The keyboard stays in the toolbar.
    const cross = await button('Cancel next tour').boundingBox()
    await page.touchscreen.tap(cross.x + 22, cross.y + cross.height + 6)
    await says('')
    assert.equal(await button('Cancel next tour').count(), 0)
    await back()

    // Random names what comes next at once. Its cross leaves the tour at Stop.
    const ending = app.locator('.tour-actions').getByRole('combobox', { name: 'When the tour ends' })
    const following = async () => {
      await ending.selectOption('Random')
      const name = await app.evaluate((shell) => {
        shell.advanceTour(0)
        return shell.tour.follow.tour.name
      })
      await says(`Next: ${name}`)
      return name
    }
    await following()
    await button('Stop random mode').click()
    assert.equal(await app.locator('.next-tour button').count(), 0)
    assert.equal(await ending.inputValue(), 'Stop')
    await ending.selectOption('Loop')
    assert.ok(await app.evaluate((shell) => shell.tour.tour.loop && !shell.random))
    // Tours shows the same choice, and changes it for the tour on screen.
    await button('Choose a tour').click()
    await app.locator('tour-library').getByRole('combobox', { name: 'When the tour ends' }).selectOption('Stop')
    assert.equal(await ending.inputValue(), 'Stop')
    await button('Close tours').click()

    // An open editor lets go of a tour that ends, although its player goes on.
    await app.evaluate(async (shell) => {
      await shell.setTour('tour')
      shell.timelineOpen = true
    })
    await button('Choose a tour').click()
    await option('Moonfall').click()
    await button('Play after this one').click()
    const editor = app.locator('tour-editor')
    await editor.getByRole('button', { name: 'Pause tour', exact: true }).waitFor()
    const pass = () => app.evaluate((shell) => {
      shell.tour.seek(shell.tour.tour.cues.length - 1)
      shell.tour.depart()
      shell.requestUpdate()
    })
    await pass()
    await editor.getByRole('button', { name: 'Play tour', exact: true }).waitFor()

    // Presenting, the line also names the tour that starts.
    await app.evaluate((shell) => {
      shell.randomChoices = { kind: 'Tours', hold: 60 }
      return shell.setTour('manual')
    })
    const name = await following()
    await pass()
    await says(name)
    assert.notEqual(await app.evaluate((shell) => shell.tour.follow.tour.name), name)

    // A tour of macros leaves them still when it stops, also halfway through
    // the fade into its first scene. Reduced motion fades into every tour.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const routed = await app.evaluate((shell) => {
      const { lab, track } = shell
      const moving = () => Object.keys(lab.settings.routes).filter((key) => /^macro\d+$/.test(key))
      shell.canvas = document.createElement('canvas')
      lab.ready = true
      shell.toggleMacroTour()
      for (let i = 0; i < 200 && !track.arriving; i++) {
        shell.waitingForMorph = undefined
        shell.advanceTour(0.05)
      }
      const before = moving()
      shell.stopTour()
      lab.ready = false
      return [before, moving()]
    })
    assert.deepEqual(routed, [['macro1', 'macro2'], []])
    assert.deepEqual(errors, [])
    console.log('Next tour: names, focus, ink in six looks, room at 13 sizes, editor and presenting view passed')
  } finally {
    await page.close()
  }
}
