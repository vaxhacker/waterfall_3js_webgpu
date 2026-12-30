import assert from 'node:assert/strict'
import { checkMovedLevels } from './moved-levels.mjs'

export async function checkTreez(page) {
  const original = page.viewportSize()
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle } = window.model
    const shell = Object.assign(document.createElement('studio-window'), { id: 'treez', className: 'instrument', heading: 'Treez' })
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'treez'
    view.standalone = true
    view.settings = view.base = view.origin = { ...defaults, foliage: true, pines: 0, palms: 0, pineSeed: 3 }
    view.writes = []
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('#treez'), host = shell.locator('instrument-view'), panel = host.locator('treez-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const writes = () => host.evaluate(el => el.writes.splice(0))
  try {
    await panel.waitFor()
    assert.equal(await panel.getByRole('slider').count(), 11)
    const site = panel.getByRole('textbox', { name: 'First site', exact: true })
    assert.equal(await site.inputValue(), '3')
    for (const width of [1240, 390]) {
      await page.setViewportSize({ width, height: 844 })
      await button('Crown').click()
      await button('Turn right').click()
      const picture = panel.locator('pine-glass')
      assert.deepEqual(await picture.evaluate(el => [el.angle, el.focusOn]), [30, 'Crown'])
      await button('Bark').click()
      await button('Tree').click()
      await button('Turn left').click()
      assert.deepEqual(await writes(), [], 'opening and inspecting leave the scene alone')
      assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'the controls fit')
      await button('Plant pines').click()
      assert.deepEqual(await writes(), [{ pines: 5 }])
      for (const [name, count] of [['High ridge', 5], ['Tall timber', 8], ['Deep forest', 10], ['First snow', 6]]) {
        await button(name).click()
        const changes = await writes()
        assert.equal(changes.length, 1)
        assert.equal(changes[0].pines, count)
        assert.ok(Object.keys(changes[0]).every(key => key.startsWith('pine') && key !== 'pineSeed'))
        assert.equal(await button(name).getAttribute('aria-pressed'), 'true')
      }
      const lost = await host.evaluate(async el => {
        const missing = []
        for (const key of window.model.instruments.treez.keys)
          if (!await window.model.revealSetting(el, key)) missing.push(key)
        return missing
      })
      assert.deepEqual(lost, [])
      await button('Clear pines').click()
      assert.deepEqual(await writes(), [{ pines: 0 }])
    }
    await site.fill('7')
    await site.press('Enter')
    assert.deepEqual(await writes(), [{ pineSeed: 7 }])
    await checkMovedLevels(page, shell, panel, { pines: 6 })
    assert.deepEqual(await writes(), [])
    await host.evaluate(el => { el.settings = el.base = { ...el.base, foliage: false, pines: 2, palms: 15 } })
    await button('Enable vegetation').click()
    assert.deepEqual(await writes(), [{ foliage: true }])
    await panel.getByText('Palms leave 1 of 16 sites').waitFor()
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
