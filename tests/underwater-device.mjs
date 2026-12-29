import assert from 'node:assert/strict'
import { waterPanel } from './water-panel.mjs'

export async function checkUnderwater(page) {
  await waterPanel(page, 'underwater', async ({ host, panel, button, input, read }) => {
    const path = await read('path')
    // A keyboard dive belongs to the live camera. Exiting it must not
    // select the programmed shot or change any of the scene controls.
    await host.evaluate(el => {
      const rig = new window.model.CameraRig()
      el.rig = rig
      rig.frame(el.base)
      rig.advance(2, el.base, new Set(['q']))
      rig.update(1, el.base.fov, 0, el.base)
      el.addEventListener('surface-camera', () => { rig.descent = 0 }, { once: true })
    })
    const preview = panel.locator('scene-glass')
    await preview.dispatchEvent('scene-frame')
    const depth = await host.evaluate(el => el.rig.dive.depth)
    const reading = panel.locator('output[aria-label="Camera depth"]')
    assert.equal(await reading.textContent(), `${Math.abs(depth).toFixed(2)} m ${depth > 0 ? 'below' : 'above'}`)
    await button('Exit dive').click()
    assert.equal(await host.evaluate(el => el.rig.descent), 0)
    assert.equal(await read('diveEnabled'), false)
    await preview.dispatchEvent('scene-frame')
    await button('Dive in').click()
    assert.equal(await read('diveEnabled'), true)
    await button('Tropical Lagoon').click()
    assert.equal(await read('diveShafts'), 190)
    await input('diveShafts').press('Home')
    assert.equal(await read('diveShafts'), -1)
    await input('diveShafts').press('ArrowRight')
    assert.equal(await read('diveShafts'), 0)
    assert.equal(await read('caustics'), 2.25)
    await input('diveParticles').press('End')
    assert.equal(await read('diveParticles'), 100)
    assert.equal(await read('diveBubbles'), 33)
    await button('Follow bubbles').click()
    assert.equal(await read('diveParticles'), -1)
    await button('Original').click()
    assert.equal(await read('diveShafts'), -1)
    await host.evaluate(view => { view.settings = { ...view.base, caustics: 1.23 } })
    await button('Follow caustics · 123%').click()
    assert.equal(await read('diveShafts'), 123)
    await button('Exit dive').click()
    assert.equal(await read('path'), path)
    assert.equal(await read('diveEnabled'), false)
    await host.evaluate(view => { view.settings = { ...view.base, diveShaftWidth: 2.75 } })
    await host.locator('[data-param=diveShaftWidth] precise-value output').filter({ hasText: '2.75' }).waitFor()
  })
}
