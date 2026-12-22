import assert from 'node:assert/strict'

/** The generic parts of a faceplate, away from any instrument. */
export async function checkFaceplateParts(page) {
  await page.evaluate(() => {
    const bay = document.createElement('knob-bay')
    bay.id = 'bay-test'
    bay.heading = 'Colour'
    bay.style.cssText = 'position:fixed;inset:0 auto auto 0;width:260px;z-index:500;background:#333'
    const rail = document.createElement('choice-rail')
    rail.slot = 'tools'
    rail.label = 'Finish'
    rail.hint = 'Choose a finish.'
    rail.options = ['Matte', 'Satin', 'Gloss']
    rail.value = 1
    rail.chosen = []
    rail.addEventListener('choose', event => rail.chosen.push(event.detail))
    bay.append(rail, Object.assign(document.createElement('p'), { textContent: 'A control' }))
    document.body.append(bay)
  })
  const bay = page.locator('#bay-test'), rail = bay.locator('choice-rail')
  try {
    await bay.getByRole('region', { name: 'Colour' }).waitFor()
    await bay.getByText('A control').waitFor()
    const group = bay.getByRole('group', { name: 'Finish' })
    const option = name => group.getByRole('button', { name, exact: true })
    const pressed = () => group.getByRole('button').evaluateAll(all => all.map(el => el.getAttribute('aria-pressed')))
    assert.deepEqual(await pressed(), ['false', 'true', 'false'])
    await option('Satin').click()
    await option('Gloss').click()
    await option('Matte').press('Enter')
    // It reports a wish. The owner holds the value.
    assert.deepEqual(await rail.evaluate(el => el.chosen), [2, 0])
    assert.deepEqual(await pressed(), ['false', 'true', 'false'])
    await rail.evaluate(el => { el.value = 2; return el.updateComplete })
    assert.deepEqual(await pressed(), ['false', 'false', 'true'])
    assert.ok(await bay.evaluate(el => el.scrollWidth <= el.clientWidth))
  } finally {
    await bay.evaluate(el => el.remove())
  }
}
