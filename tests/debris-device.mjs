import assert from 'node:assert/strict'
import { waterPanel } from './water-panel.mjs'

export async function checkDebris(page) {
  await waterPanel(page, 'debris', async ({ host, panel, button, input, read }) => {
    await host.evaluate(view => {
      const sim = new window.model.Simulation()
      view.readDebris = () => sim.bodies.map(b => ({ x: b.p.x, z: b.p.z, form: b.debris }))
      view.addEventListener('debris-action', ({ detail }) => {
        if (detail === 'clear') sim.clearDebris()
        else if (detail === 'release') sim.dropDebris(view.settings)
      })
    })
    const source = label => panel.getByRole('button', { name: new RegExp('^Outlet ' + label) })
    const start = await read('debrisAX')
    await source('A').press('Shift+ArrowRight')
    assert.equal(await read('debrisOutlet'), 'A')
    assert.ok(Math.abs(await read('debrisAX') - start - .1) < 1e-8)
    const b = source('B')
    await b.scrollIntoViewIfNeeded()
    const before = await read('debrisBZ')
    const { x, y, width, height } = await b.boundingBox()
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(x + width / 2 + 18, y + height / 2 + 36, { steps: 5 })
    await page.mouse.up()
    assert.equal(await read('debrisOutlet'), 'A + B')
    assert.ok(await read('debrisBZ') > before)
    await button('Storm surge').click()
    assert.equal(await read('debrisCycle'), 'Storm surge')
    assert.equal(await read('debrisOutlet'), 'A + B')
    await button('Stop feed').click()
    assert.equal(await read('debrisRate'), 0)
    await button('Release one').click()
    assert.equal(await panel.locator('debris-map i').count(), 1)
    await button('Clear all debris').click()
    assert.equal(await panel.locator('debris-map i').count(), 0)
    await input('debrisCatch').press('End')
    assert.equal(await read('debrisCatch'), 100)
    await button('Autumn drift').click()
    assert.equal(await read('debrisKind'), 'Leaves')
    assert.equal(await read('debrisCycle'), 'Seasonal')
  })
}
