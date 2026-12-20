import assert from 'node:assert/strict'

// The red/yellow desktop used by Acid Test exposed white hover text and
// playback controls that moved when a preview had fewer than four cues.
export async function checkTourAppearance(page) {
  const old = page.viewportSize()
  const slide = page.locator('slide-settings#tour-appearance')
  await page.evaluate(() => {
    const { presets, preset, updateWindowStyle } = window.model
    const index = presets.findIndex((p) => p.name === 'Acid Test No. 5')
    if (index < 0) throw Error('Missing Acid Test No. 5')
    const el = document.createElement('slide-settings')
    el.id = 'tour-appearance'
    el.editor = true
    el.settings = preset(index)
    updateWindowStyle(el.style, el.settings)
    document.body.append(el)
  })
  try {
    const picker = slide.locator('tour-picker')
    const preview = picker.locator('tour-preview')
    const main = slide.locator('section.glass')
    const play = slide.getByRole('button', { name: 'Play tour', exact: true })
    const choice = picker.getByRole('option', { name: 'In One Breath', exact: true })
    const selected = picker.locator('[aria-selected="true"]')
    const initial = await selected.getAttribute('aria-label')
    for (const [width, height] of [
      [1320, 850],
      [820, 690],
      [681, 620],
      [390, 844],
      [320, 640],
    ]) {
      await page.setViewportSize({ width, height })
      await page.mouse.move(0, 0)
      await page.evaluate(() => document.fonts.ready)
      const start = await play.boundingBox()
      assert.ok(start.width > 45 && start.height >= 32, 'Usable launch control at ' + width)
      await choice.hover()
      assert.equal(await selected.getAttribute('aria-label'), initial)
      await preview.getByText('In One Breath', { exact: true }).waitFor()
      assert.match(await preview.locator('header span').innerText(), /Preview/)
      assert.notEqual(await choice.evaluate((el) => getComputedStyle(el).color), 'rgb(255, 255, 255)')
      // Include saved single-shot and two-shot tours, and a long name.
      for (const size of [1, 2, 3, 4]) {
        await preview.evaluate(async (el, n) => {
          el.sourceTour ??= el.tour
          const original = el.sourceTour
          el.tour = {
            ...original,
            name: 'A much longer name for a saved tour',
            cues: original.cues.slice(0, n),
          }
          await el.updateComplete
        }, size)
        assert.equal(await preview.locator('figure').count(), size)
        assert.deepEqual(await play.boundingBox(), start, 'Play shifted at ' + width + ' / ' + size)
      }
      assert.ok(
        await main.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        'Horizontal overflow at ' + width,
      )
      assert.ok(
        await preview.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        'Preview overflow at ' + width,
      )
      await page.mouse.move(0, 0)
      if (width === 1320 || width === 390)
        await main.screenshot({ path: '.cache/tour-acid-' + width + '.png' })
    }
  } finally {
    await slide.evaluate((el) => el.remove())
    await page.setViewportSize(old)
  }
}
