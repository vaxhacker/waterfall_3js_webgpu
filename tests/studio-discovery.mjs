import assert from 'node:assert/strict'
import { confirmSidechain } from './sidechain-controls.mjs'
import { explorerRows } from './explorer-rows.mjs'

const focused = (target) => target.evaluate((el) => el.matches(':focus'))

export async function checkStudioDiscovery(page) {
  const { el: panel, search: find, row, open, button } = explorerRows(page)
  for (const [query, place, role, name] of [
    ['branches', 'World', 'slider', 'Branching density'],
    ['wet patterns', 'World', 'slider', 'Wet patterns'],
  ]) {
    await find.fill(query)
    await panel.locator('control-path button.path').first().press('Enter')
    assert.equal(await find.inputValue(), '')
    const chosen = await panel.locator('[role=treeitem][aria-selected=true]').getAttribute('data-id')
    assert.ok(chosen.startsWith(place), chosen)
    const target = panel.getByRole(role, { name, exact: true })
    await target.waitFor()
    assert.ok(await focused(target), query)
    if (query === 'branches') await target.press('End')
  }
  for (const [query, app, label, field] of [
    ['flow prints', 'Chroma Flow', 'Dye tracers', 'dyeEnabled'],
    ['camera travel', 'GR1PH4ND', 'Camera path', 'path'],
  ]) {
    await panel.evaluate(el => el.addEventListener('open-apps', e => { el.opened = e.detail }, { once: true }))
    await find.fill(query)
    await button(`Apps › ${app} · ${label}`).press('Enter')
    assert.equal(await panel.evaluate(el => el.opened), field)
  }
  await find.fill('branches')
  assert.equal(await panel.getByRole('slider', { name: 'Branching density' }).inputValue(), '1')

  // Opening a file search result must leave capture and the file picker idle.
  await panel.evaluate((el) => {
    const chain = new window.model.Sidechain(() => undefined, () => el.settings)
    const input = document.createElement('side-chain')
    input.addEventListener('get-chain', e => e.detail(chain))
    input.addEventListener('open-apps', async e => {
      const sensor = document.createElement('sensor-studio')
      sensor.settings = el.settings
      sensor.paused = true
      sensor.addEventListener('get-chain', ev => ev.detail(chain))
      document.body.append(sensor)
      await sensor.reveal(e.detail)
    }, { once: true })
    input.settings = el.settings
    input.paused = true
    el.addEventListener('open-input', async e => {
      document.body.append(input)
      await input.reveal(e.detail)
    }, { once: true })
  })
  await find.fill('audio file')
  await button('Open audio input & sidechain').press('Enter')
  const input = page.locator('side-chain')
  const source = input.getByLabel('Choose source',{exact:true})
  await source.waitFor()
  assert.ok(await focused(source))
  const paused = input.locator('[data-input-paused][role=status]')
  assert.equal(await paused.count(), 0)
  assert.equal(await source.locator('option[value=Water]').count(), 0)
  await input.getByRole('button',{name:'Water pickup · Sens0R ↗'}).click()
  const sensor = page.locator('sensor-studio')
  assert.equal(await sensor.getByRole('tab',{name:'Water pickup'}).getAttribute('aria-selected'), 'true')
  assert.equal(await paused.count(), 0)
  await sensor.getByRole('button',{name:'Connect Water'}).click()
  await sensor.evaluate(el => el.remove())
  await paused.waitFor()
  await input.evaluate((el) => (el.paused = false))
  await paused.waitFor({ state: 'detached' })
  await input.getByRole('button',{name:'Disconnect input'}).click()
  await input.evaluate(el=>el.remove())

  await panel.evaluate((el) => {
    window.model.show(el, { ...window.model.defaults, routes: { flow: 1 }, routeAmounts: { flow: { 1: -0.34 } } })
  })
  await panel.evaluate(el => el.addEventListener('open-apps', e => { el.opened = e.detail }, { once: true }))
  await find.fill('LFO B · Depth')
  await button('Apps › LFO Studio · LFO B · Depth').click()
  assert.equal(await panel.evaluate(el => el.opened), 'depthB')
  assert.deepEqual(await panel.evaluate(el => el.settings.routeAmounts), { flow: { 1: -0.34 } })
  await find.fill('')
  await panel.evaluate((el) => void window.model.show(el, { ...window.model.defaults }))
  await open('~scene')
  await checkLandscapeSearch(page, panel, find)
  await checkCompactRouting(page)
}

// On a short screen a result should be visible without relying on Playwright
// to scroll an off-screen path into view.
async function checkLandscapeSearch(page, panel, find) {
  const previous = page.viewportSize()
  const style = await panel.evaluate((el) => el.style.cssText)
  try {
    await page.setViewportSize({ width: 568, height: 320 })
    await panel.evaluate((el) => (el.style.cssText = 'width:300px;height:157px'))
    await find.fill('no-such-setting')
    await find.fill('grain size')
    const row = await panel.locator('control-path button.path').first().boundingBox()
    const box = await panel.boundingBox()
    assert.ok((await find.boundingBox()).y >= box.y)
    assert.ok(row.y + row.height <= box.y + box.height)
    await find.press('Escape')
  } finally {
    await panel.evaluate((el, css) => (el.style.cssText = css), style)
    await page.setViewportSize(previous)
  }
}

// Reproduce a wrapped source picker covering Map range and the next fader
// when an inline amount editor is mounted inside a floating studio grid.
async function checkCompactRouting(page) {
  const previous = page.viewportSize()
  await page.setViewportSize({ width: 320, height: 568 })
  await page.evaluate(() => {
    const win = document.createElement('studio-window')
    win.id = 'macros'
    win.heading = 'Scene macros'
    win.style.setProperty('--edge', '8px')
    const rack = document.createElement('scene-macros')
    rack.settings = rack.base = { ...window.model.defaults }
    rack.compactSliders = true
    rack.setAttribute('floating', '')
    rack.addEventListener('route-amount', ({ detail }) => {
      rack.settings = rack.base = { ...rack.settings, ...window.model.editMapping(rack.settings, detail) }
    })
    win.append(rack)
    document.body.append(win)
  })
  const rack = page.locator('studio-window#macros')
  try {
    const macro = rack.locator('flow-slider').first()
    const fader = macro.getByRole('slider')
    assert.match(await fader.getAttribute('aria-description'), /Flow rate/)
    const edit = rack.getByRole('button', { name: /Edit macro 1 ·/ })
    await edit.press('Enter')
    await rack.getByRole('button', { name: 'Done' }).press('Enter')
    assert.ok(await focused(edit))
    await macro.getByRole('button', { name: /Map LFO/ }).click()
    const dot = macro.getByRole('button', { name: /Sidechain/ })
    assert.match(await dot.getAttribute('aria-description'), /source, amount and range/)
    await dot.press('ArrowDown')
    const source = macro.getByRole('combobox')
    const toggle = macro.getByRole('checkbox')
    await toggle.check()
    assert.ok(await toggle.isChecked())
    assert.equal(await dot.getAttribute('aria-pressed'), 'false')
    await confirmSidechain(macro)
    assert.equal(await dot.getAttribute('aria-pressed'), 'true')
    await dot.press('ArrowDown')
    const picker = await source.boundingBox()
    assert.ok(picker.y + picker.height <= (await toggle.boundingBox()).y)
    const scale = macro.getByLabel('Scale ×', { exact: true })
    assert.ok((await scale.inputValue()).length <= 8)
    const min = macro.getByLabel('Min', { exact: true })
    await min.fill('5')
    await min.press('Enter')
    assert.ok(await rack.locator('scene-macros').evaluate(({ settings }) =>
      settings.routeRanges.macro1[16].scale === 100 / settings.chainDepth))
    await source.selectOption({ label: 'Grain burst' })
    await macro.getByRole('button', { name: 'Fit depth' }).click()
    assert.equal(await scale.inputValue(), '1')
    await macro.getByRole('slider', { name: /Sidechain amount/ }).press('Escape')
    assert.ok(await focused(dot))
  } finally {
    await rack.evaluate((el) => el.remove())
    await page.setViewportSize(previous)
  }
}
