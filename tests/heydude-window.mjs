import assert from 'node:assert/strict'

/** The select and the drawing must both follow the new view, even after a
 * manual selection dirties the native select in the previous view. */
export async function checkRanch(panel) {
  const views = panel.getByRole('radio')
  assert.equal(await views.count(), 15)
  await views.nth(2).click()
  await panel.getByRole('button', { name: 'Measure' }).click()
  const guide = panel.getByRole('combobox', { name: 'Measurement' })
  await guide.selectOption({ label: 'Cheek' })
  await views.nth(2).press('ArrowRight')
  await panel.locator('study-frame canvas[aria-label*="Chest & stance"]').waitFor()
  assert.equal(await views.nth(3).getAttribute('aria-checked'), 'true')
  assert.equal(await guide.inputValue(), '0')
  assert.match(await panel.locator('output').innerText(), /°.*Arc/)
  await panel.getByRole('button', { name: 'Measure' }).click()
  await views.nth(3).press('Home')
  await panel.getByRole('button', { name: 'Drink', exact: true }).waitFor()
  await views.first().press('End')
  assert.equal(await views.last().getAttribute('aria-checked'), 'true')
}
