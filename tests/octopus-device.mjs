import assert from 'node:assert/strict'

/** Exercise the registered controls in a private copy. The menu suite checks
 * opening and closing every window leaves the actual scene unchanged. */
export async function checkOctopus(studio, page) {
  await studio.evaluate((editor) => {
    const panel = document.createElement('octopus-studio')
    const settings = { ...editor.settings, octopusInput: 50, octopus: { source: 'octopusInput', targets: [] } }
    Object.assign(panel, { settings, scene: {}, id: 'octopus-test' })
    panel.style.cssText = 'position:fixed;left:0;top:0;width:min(880px,100%);z-index:99999;max-height:100dvh;overflow:auto'
    panel.addEventListener('tune', e => {
      e.stopPropagation()
      panel.settings = { ...panel.settings, ...e.detail }
    })
    document.body.append(panel)
  })
  const panel = page.locator('#octopus-test')
  const routing = () => panel.evaluate(el => el.settings.octopus)
  const button = name => panel.getByRole('button', { name, exact: true })
  try {
    await panel.locator('.tank img').evaluate(el => el.decode())
    assert.equal(await panel.locator('.port').count(), 8)
    await button('Mist density').click()
    await button('Crosswind').click()
    assert.deepEqual((await routing()).targets.map(t => t.key), ['mist', 'wind'])
    await button('Change input').click()
    const source = panel.locator('.source parameter-picker')
    assert.equal(await source.getByRole('button', { name: 'Mist density' }).count(), 0)
    await source.getByRole('button', { name: 'Flow rate', exact: true }).click()
    assert.equal((await routing()).source, 'flow')
    await button('Edit arm 1 · Mist density').click()
    const { low, high } = (await routing()).targets[0]
    await button('Reverse').click()
    const reversed = (await routing()).targets[0]
    assert.deepEqual([reversed.low, reversed.high], [high, low])
    for (const width of [880, 320]) {
      await panel.evaluate((element, size) => { element.style.width = size + 'px' }, width)
      assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'Octopus at ' + width)
      await panel.screenshot({ path: '.cache/octopus-' + width + '.png' })
    }
    // Delayed commit after a same-value scene handoff must be harmless.
    const before = await routing()
    await panel.evaluate(async el => {
      const row = el.shadowRoot.querySelector('macro-assignment')
      el.scene = {}
      await el.updateComplete
      row.dispatchEvent(new CustomEvent('edit-assignment', { detail: null }))
    })
    assert.deepEqual(await routing(), before)
    await button('Use the Octopus dial').click()
    assert.equal((await routing()).source, 'octopusInput')
  } finally {
    await panel.evaluate(el => el.remove())
  }
}
