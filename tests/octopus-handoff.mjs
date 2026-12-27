import assert from 'node:assert/strict'

// Use the real window, chain and history boundary. The app-menu checks
// deliberately isolate their own copy so opening a window is read-only.
export async function checkOctopusHandoff(app, page) {
  const restore = await app.evaluateHandle(el => {
    const { lab, inputScene } = el
    const original = lab.settings
    el.inputScene = {}
    lab.settings = {
      ...original, mist: 40, wind: 0, octopusInput: 50,
      octopus: { source: 'octopusInput', targets: [] },
      routes: { octopusInput: 1 }, depthA: 55, routeRanges: {}, routeAmounts: {},
    }
    el.requestUpdate()
    return async () => {
      if (el.apps.has('octopus')) el.toggleStudio('octopus')
      el.inputScene = inputScene
      lab.settings = original
      el.requestUpdate()
      await el.updateComplete
    }
  })
  try {
    await app.evaluate(el => el.openInstrument('octopus'))
    const studio = app.locator('#octopus octopus-studio')
    const pick = name => studio.locator('.destinations').getByRole('button', { name, exact: true }).click()
    await pick('Mist density')
    await pick('Crosswind')
    await studio.getByRole('button', { name: 'Edit arm 2 · Crosswind' }).click()
    await studio.getByRole('button', { name: 'Reverse', exact: true }).click()
    const input = studio.locator('.source flow-slider input#v')
    const state = () => app.evaluate(async el => {
      await el.updateComplete
      const light = el.shadowRoot.querySelector('manual-indicator')
      await light.updateComplete
      const { lab } = el, s = lab.settings
      return {
        reading: [s.octopusInput, s.mist, s.wind],
        mapped: s.routes.octopusInput,
        held: !!lab.chain.held(s)?.has('octopusInput'),
        lamp: light.shadowRoot.querySelector('output').textContent.trim(),
      }
    })
    assert.deepEqual((await state()).reading, [50, 40, 0])
    await input.focus()
    await page.keyboard.down('End')
    try {
      await page.keyboard.press('Shift')
      const { reading, mapped, held, lamp } = await state()
      assert.equal(reading[0], 100)
      assert.ok(reading[1] > 40 && reading[2] < 0, JSON.stringify(reading))
      assert.ok(held && mapped === 1)
      assert.match(lamp, /Manual hold.*Octopus input/is)
    } finally { await page.keyboard.up('End') }
    const released = await state()
    assert.equal(released.held, false)
    assert.equal(released.lamp, '')
    assert.equal(released.mapped, 1)
    // Apply the same scene edit from outside the closed window.
    await app.evaluate(async el => {
      el.toggleStudio('octopus')
      await el.updateComplete
      el.change({ detail: { octopusInput: 0 } })
    })
    assert.equal(await studio.count(), 0)
    const { reading, mapped } = await state()
    assert.equal(reading[0], 0)
    assert.ok(reading[1] < 40 && reading[2] > 0, JSON.stringify(reading))
    assert.equal(mapped, 1)
  } finally {
    await restore.evaluate(done => done())
    await restore.dispose()
  }
}
