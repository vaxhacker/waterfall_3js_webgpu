import assert from 'node:assert/strict'

/** Achievements in the app: what counts, the notice and the window it opens.
 * tests/achievements-device.mjs covers what is inside. */
export async function checkAchievementsWindow(page) {
  const app = page.locator('cascade-lab')
  const w = page.locator('studio-window#achievements')
  const unlocked = (id) => app.evaluate((el, key) => key in el.achievements.progress.saved.unlocked, id)
  const scene = () => app.evaluate((el) => JSON.stringify([el.lab.index, el.lab.settings]))
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.ready)
  await app.evaluate((el) => {
    el.achievements.progress.startOver()
    el.achievements.progress.quiet = false
    // Notices last as long as this test needs on a slow renderer.
    el.renderRoot.querySelector('toast-stack').style.setProperty('--toast-time', '600s')
  })

  // A splash by hand counts. One that the scene makes does not.
  await app.evaluate((el) => el.testSplash())
  assert.equal(await unlocked('first-splash'), false)
  await page.keyboard.press('3')
  const box = await app.locator('canvas').first().boundingBox()
  await page.mouse.click(box.x + box.width * 0.48, box.y + box.height * 0.55)
  assert.equal(await unlocked('first-splash'), true)
  const notice = app.locator('toast-stack section', { hasText: 'Getting Your Feet Wet' })
  await notice.waitFor()

  // Hiding the controls holds the notice, and it comes back with them.
  await page.keyboard.press('h')
  await notice.waitFor({ state: 'detached' })
  await page.keyboard.press('h')
  await notice.waitFor()

  const before = await scene()
  await notice.locator('.open').click()
  await w.locator('achievements-browser').waitFor()
  const card = w.locator('achievement-card[data-id="first-splash"]')
  await page.waitForFunction(() => {
    let focused = document.activeElement
    while (focused?.shadowRoot?.activeElement) focused = focused.shadowRoot.activeElement
    return focused?.getAttribute('aria-label') === 'Getting Your Feet Wet'
  })
  assert.equal(await card.isVisible(), true)
  assert.equal(await unlocked('toast'), true)
  await page.keyboard.press('ArrowRight')
  assert.equal(await scene(), before, 'reading achievements never changes the scene')

  await app.evaluate((el) => {
    el.achievements.progress.quiet = true
    el.renderRoot.querySelector('toast-stack').clear()
  })
  await w.getByRole('button', { name: 'Close ACHIEV~1.EXE' }).click()
  await w.waitFor({ state: 'detached' })
  await page.keyboard.press('1')
}
