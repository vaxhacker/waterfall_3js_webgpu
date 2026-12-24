import assert from 'node:assert/strict'
import { explorerRows } from './explorer-rows.mjs'
import { checkStudioDiscovery } from './studio-discovery.mjs'

// Exercise keyboard and pointer delivery through the nested Lit roots.
export async function checkParameterHints(page) {
  const { el: panel, search: find, open: folder, button } = explorerRows(page)
  const tooltip = page.getByRole('tooltip')
  const open = button('Open audio input & sidechain')
  await folder('Input')
  // The folder comes to the top, which can bring the button under the pointer.
  await page.mouse.move(900, 20)
  await open.hover()
  await tooltip.waitFor()
  assert.match(await tooltip.innerText(), /microphone/)
  await open.press('Escape')
  await tooltip.waitFor({ state: 'hidden' })

  await folder('~favorites')
  for (const text of ['mic', 'Tab audio', 'Audio visualizer']) {
    await find.fill(text)
    await open.waitFor()
  }
  await panel.evaluate(el=>el.addEventListener('open-input',e=>{window.inputRequest = e.detail},{once:true}))
  await open.press('Enter')
  assert.equal(await page.evaluate(()=>window.inputRequest), null)
  assert.equal(await find.inputValue(), 'Audio visualizer')
  assert.ok(await open.evaluate(el=>el.matches(':focus')))

  await find.fill('Input trim')
  const gain = panel.getByRole('slider', { name: 'Input trim', exact: true })
  await page.mouse.move(900, 20)
  await gain.focus()
  await tooltip.waitFor()
  assert.equal(await page.locator('tip-surface strong').innerText(), 'Input trim')
  assert.equal(await tooltip.innerText(), await gain.getAttribute('aria-description'))
  await gain.press('Escape')
  await tooltip.waitFor({ state: 'hidden' })
  const previous = page.viewportSize()
  const settings = page.locator('control-tip')
  try {
    await page.setViewportSize({ width: 568, height: 320 })
    // The window has a title bar above this.
    await panel.evaluate((el) => (el.style.marginTop = '50px'))
    await settings.evaluate((el) => {
      el.settings = { ...window.model.defaults, tipDelay: 50, tipSize: 19, tipWidth: 180 }
    })
    await find.fill('Macro magnification')
    const zoom = panel.getByRole('slider', { name: 'Macro magnification', exact: true })
    await zoom.scrollIntoViewIfNeeded()
    await zoom.focus()
    await tooltip.waitFor()
    const box = await page.locator('tip-surface').boundingBox()
    const target = await zoom.boundingBox()
    assert.ok(box.y >= 0 && box.y + box.height <= 320)
    assert.ok(box.x >= 0 && box.x + box.width <= 568)
    assert.ok(box.y + box.height <= target.y || box.y >= target.y + target.height)
    await zoom.press('Escape')
    await tooltip.waitFor({ state: 'hidden' })
  } finally {
    await settings.evaluate((el) => (el.settings = undefined))
    await panel.evaluate((el) => (el.style.marginTop = ''))
    await page.setViewportSize(previous)
  }
  await folder('~scene')
  await checkStudioDiscovery(page)
}
