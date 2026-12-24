import assert from 'node:assert/strict'
import { explorerRows } from './explorer-rows.mjs'

export async function checkPalacePanel(page) {
  const viewport = page.viewportSize()
  const host = page.locator('#palace-panel')
  await page.evaluate(() => {
    const { defaults, explore, palette, updateWindowStyle } = window.model
    const panel = explore({ ...defaults, flow: 8.1 })
    panel.id = 'palace-panel'
    panel.style.cssText = 'position:fixed;top:0;left:0;width:560px;height:94dvh;z-index:500'
    updateWindowStyle(panel.style, { ...defaults, ...palette('Lagoon'), theme: 'Lagoon' })
    document.body.append(panel)
  })
  const button = name => host.getByRole('button', { name, exact: true })
  const bank = host.locator('parameter-bank').filter({ has: page.getByLabel('A Wizard’s Palace preset') })
  const preset = host.getByLabel('A Wizard’s Palace preset', { exact: true })
  const value = key => host.evaluate((el, k) => el.settings[k], key)
  try {
    await explorerRows(page, host).open('World › A Wizard’s Palace')
    assert.equal(await bank.locator('flow-slider').count(), 14)
    const fields = await host.evaluate(async el => {
      const keys = Object.keys(el.settings).filter(k => /^palace|^wizardHat/.test(k))
      const missing = []
      for (const key of keys) if (!await window.model.revealSetting(el, key)) missing.push(key)
      return { missing, changes: el.edits.length }
    })
    assert.deepEqual(fields, { missing: [], changes: 0 })
    await preset.selectOption('Hat alone')
    assert.equal(await value('palaceHeight'), 0)
    assert.equal(await value('wizardHat'), 1.65)
    await preset.selectOption('Star gate')
    assert.ok(await value('palaceHeight'))
    assert.equal(await value('wizardHat'), 2.37)
    for (const width of [900, 700, 560]) {
      await page.setViewportSize({ width: Math.max(width, 320), height: 820 })
      await host.evaluate((el, width) => { el.style.width = width + 'px' }, width)
      await preset.scrollIntoViewIfNeeded()
      const over = await bank.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('flow-slider,preset-picker')]
        .filter(node => node.scrollWidth > node.clientWidth + 2)
        .map(node => node.param || node.localName))
      assert.deepEqual(over, [])
      if (process.env.CASCADE_PALACE_SLATES) {
        await host.screenshot({ path: '.cache/palace-panel-' + width + '.png' })
        await host.getByRole('slider', { name: 'Hat drift', exact: true }).evaluate(el => el.scrollIntoView({ block: 'center' }))
        await host.screenshot({ path: '.cache/hat-panel-' + width + '.png' })
      }
    }
    await button('Edit value · Wizard hat').click()
    const input = host.getByLabel('Exact value · Wizard hat')
    await input.fill('2.22')
    await input.press('Enter')
    assert.equal(await value('wizardHat'), 2.22)
    await host.getByRole('slider', { name: 'Palace towers', exact: true }).press('Home')
    assert.equal(await value('palaceHeight'), 0)
    assert.equal(await value('wizardHat'), 2.22)
    await preset.selectOption('Clear')
    assert.equal(await value('wizardHat'), 0)
    assert.equal(await value('flow'), 8.1)
  } finally {
    await host.evaluate(el => el.remove())
    await page.setViewportSize(viewport)
  }
}
