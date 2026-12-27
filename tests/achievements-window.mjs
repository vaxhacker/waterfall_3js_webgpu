import assert from 'node:assert/strict'

/** Achievements in the app: what counts, and the window that shows it.
 * tests/achievements-device.mjs covers what is inside. */
export async function checkAchievementsWindow(page) {
  const app = page.locator('cascade-lab')
  const w = page.locator('studio-window#achievements')
  const unlocked = (id) => app.evaluate((el, key) => key in el.achievements.progress.saved.unlocked, id)
  const scene = () => app.evaluate((el) => JSON.stringify([el.lab.index, el.lab.settings]))
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.ready)
  await app.evaluate((el) => el.achievements.progress.startOver())

  // A splash by hand counts. One that the scene makes does not.
  await app.evaluate((el) => el.testSplash())
  assert.equal(await unlocked('first-splash'), false)
  await page.keyboard.press('3')
  const box = await app.locator('canvas').first().boundingBox()
  await page.mouse.click(box.x + box.width * 0.48, box.y + box.height * 0.55)
  assert.equal(await unlocked('first-splash'), true)

  // A picture counts once it is saved.
  assert.equal(await unlocked('picture'), false)
  const [download] = await Promise.all([page.waitForEvent('download'), app.evaluate((el) => el.lab.snapshot())])
  assert.match(download.suggestedFilename(), /\.png$/)
  assert.equal(await unlocked('picture'), true)

  // Credit the fractions after dosing via the same edits as Liquid Love.
  // Restore the original controls for the next window test.
  const mix = await app.evaluate(el => {
    const [liquidB, liquidC, liquidD] = ['Water', 'Honey', 'Oil', 'Maple syrup'].filter(name => name !== el.lab.settings.liquid)
    const patch = { liquidB, liquidC, liquidD, mixBias: 0, liquidMix: 66.7, mixDoseC: 100, mixDoseD: 133.3 }
    const original = Object.fromEntries(Object.keys(patch).map(key => [key, el.lab.settings[key]]))
    for (const [key, value] of Object.entries(patch)) el.change({ detail: { [key]: value } })
    return original
  })
  await page.waitForFunction(() => 'ten-parts' in document.querySelector('cascade-lab').achievements.progress.saved.unlocked)
  await app.evaluate((el, detail) => el.change({ detail }), mix)

  const before = await scene()
  await app.evaluate((el) => el.openInstrument('achievements'))
  await w.getByRole('option', { name: /^Ten Parts, unlocked/ }).click()
  await w.locator('achievement-card[data-id="ten-parts"] blockquote').waitFor()
  const row = w.getByRole('option', { name: /^Getting Your Feet Wet, unlocked/ })
  await row.click()
  await w.locator('achievement-card[data-id="first-splash"] blockquote').waitFor()
  await page.keyboard.press('ArrowRight')
  assert.equal(await scene(), before, 'reading achievements never changes the scene')

  // Tracking is independent of unlocks and the notification preference.
  const note = app.locator('achievement-sticky')
  const show = w.getByRole('checkbox', { name: 'Show Sticky Notes' })
  const filter = w.getByRole('button', { name: 'Starred achievements only' })
  const clear = w.getByRole('button', { name: 'Unstar All', exact: true })
  const checkbox = w.getByRole('checkbox', { name: 'Show toasts' })
  assert.equal(await note.locator('.goal').count(), 0)
  await row.getByRole('button', { name: 'Star Getting Your Feet Wet' }).click()
  await w.getByRole('button', { name: 'Star Day Tripper', exact: true }).click()
  await filter.click()
  assert.equal(await w.locator('record-list').getByRole('option').count(), 2)
  assert.equal(await note.locator('.goal').count(), 2)
  assert.equal(await note.locator('clip-art-checkbox .mark').count(), 1)
  assert.ok(await note.locator('.goal b').evaluateAll(titles =>
    titles.every(title => getComputedStyle(title).textDecorationLine === 'none')))
  await show.uncheck()
  assert.equal(await note.locator('.sheet').count(), 0)
  assert.equal(await w.locator('record-list').getByRole('option').count(), 2)
  await show.check()
  await checkbox.check()
  await w.getByRole('searchbox').fill('zzz')
  await app.evaluate(el => el.achievements.progress.did('skip'))
  await app.locator('achievement-toasts .open').first().click()
  await w.locator('achievement-card[data-id="first-skip"] blockquote').waitFor()
  assert.equal(await w.getByRole('searchbox').inputValue(), '')
  assert.equal(await scene(), before)
  assert.equal(await filter.getAttribute('aria-pressed'), 'false')
  const close = w.getByRole('button', { name: 'Close ACHIEV~1.EXE' })
  await close.click()
  const size = page.viewportSize()
  try {
    await page.setViewportSize({ width: 320, height: 568 })
    await note.getByRole('button', { name: /Day Tripper/ }).click()
    await w.locator('achievement-card[data-id="scenes-10"]').waitFor()
    assert.equal(await note.isVisible(), false)
    assert.ok(await show.evaluate(input => {
      const footer = input.closest('footer')
      return footer.scrollWidth <= footer.clientWidth + 1
    }))
  } finally {
    if (size) await page.setViewportSize(size)
  }
  await clear.click()
  assert.equal(await note.locator('.goal').count(), 0)
  assert.ok(await unlocked('first-splash'))
  assert.ok(await checkbox.isChecked())
  await w.getByRole('button', { name: 'Undo Unstar All' }).click()
  assert.equal(await note.locator('.goal').count(), 2)
  await clear.click()
  await checkbox.uncheck()
  await close.click()
  await w.waitFor({ state: 'detached' })
  await page.keyboard.press('1')
}
