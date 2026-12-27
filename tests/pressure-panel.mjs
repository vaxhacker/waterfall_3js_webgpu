import assert from 'node:assert/strict'

export async function checkFlightPressure(page) {
  const panel = page.locator('flight-pressure#pressure-check')
  await page.evaluate(() => {
    const el = document.createElement('flight-pressure')
    el.id = 'pressure-check'
    el.style.cssText = 'width:258px;position:fixed;inset:40px auto auto 10px;z-index:200;height:auto'
    el.pins = []
    el.settings = { ...window.model.defaults, wind: 2, gravity: 5.6 }
    el.changes = []
    el.addEventListener('tune', (event) => {
      el.changes.push(event.detail)
      el.settings = window.model.applyPatch(el.settings, event.detail)
    })
    document.body.append(el)
  })
  try {
    const picker = panel.getByLabel('Flight pressure preset')
    const summary = panel.locator('small')
    await picker.waitFor()
    // Air pressure, and the three of the falls that boil in mid-air.
    const readOrder = () => panel.locator('flow-slider').evaluateAll(sliders => sliders.map(el => el.param))
    const boiling = ['boilAway', 'boilLevel', 'boilBank']
    assert.deepEqual(await readOrder(), ['gasPressure', ...boiling])
    assert.match(await summary.innerText(), /air drag/)
    assert.equal(await panel.locator('preset-picker button').count(), 0)
    await picker.selectOption({ label: 'Lunar spray' })
    await panel.getByRole('slider', { name: 'Water at the lip' }).waitFor()
    assert.deepEqual(await readOrder(), ['gasPressure', 'jetTemp', 'skinDepth', 'escapeRate', ...boiling])
    assert.match(await summary.innerText(), /ice/)
    const read = () => panel.evaluate((el) => ({ s: el.settings, edits: el.changes.length }))
    const { s, edits } = await read()
    assert.equal(edits, 1)
    assert.equal(s.gasPressure, 0.01)
    assert.equal(s.gravity, 5.6)
    assert.equal(s.wind, 2)
    const level = panel.getByRole('slider', { name: 'Exposed film' })
    const before = await summary.innerText()
    await level.press('End')
    assert.equal((await read()).s.skinDepth, 20)
    assert.notEqual(await summary.innerText(), before)
    await panel.getByRole('slider', { name: 'Vapour escape' }).press('Home')
    assert.match(await summary.innerText(), /escape is off/)
    await picker.selectOption({ label: 'Sea level' })
    assert.equal((await read()).s.gasPressure, 101325)
    assert.deepEqual(await readOrder(), ['gasPressure', ...boiling])
    assert.ok(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth + 1))
    await panel.evaluate((el) => {
      el.settings = { ...el.settings, liquid: 'Methane' }
    })
    await picker.selectOption({ label: 'Freezing mist' })
    assert.match(await summary.innerText(), /needs unfrozen Water/)
    assert.deepEqual(await readOrder(), ['gasPressure', ...boiling])
  } finally {
    await panel.evaluate((el) => el.remove())
  }
}
