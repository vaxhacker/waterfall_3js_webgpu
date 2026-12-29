import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { explorerRows } from './explorer-rows.mjs'

const focused = (target) => target.evaluate((el) => el.matches(':focus'))

export async function checkStudioDiscovery(page) {
  const { el: panel, search: find, open, button } = explorerRows(page)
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
    await panel.evaluate(el => el.addEventListener('open-apps', e => { el.openedApp = e.detail }, { once: true }))
    await find.fill(query)
    await button(`Apps › ${app} · ${label}`).press('Enter')
    assert.equal(await panel.evaluate(el => el.openedApp), field)
  }
  await find.fill('branches')
  assert.equal(await panel.getByRole('slider', { name: 'Branching density' }).inputValue(), '1')

  // Opening a file search result must leave capture and the file picker idle.
  await panel.evaluate((el) => {
    const chain = new window.model.Sidechain(() => undefined, () => el.settings)
    const input = document.createElement('side-chain')
    input.addEventListener('get-chain', e => e.detail(chain))
    el.addEventListener('open-apps', async e => {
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
  await find.fill('Compressor threshold')
  await button('Input › Input chain · Compressor threshold').press('Enter')
  const input = page.locator('side-chain')
  const threshold = input.getByRole('slider', { name: 'Threshold', exact: true })
  await threshold.waitFor()
  assert.ok(await focused(threshold))
  await input.getByRole('tab', { name: 'Source' }).click()
  const source = input.getByLabel('Choose source',{exact:true})
  await source.waitFor()
  assert.equal(await source.inputValue(), 'File')
  const paused = input.locator('[data-input-paused][role=status]')
  assert.equal(await paused.count(), 0)
  assert.equal(await source.locator('option[value=Water]').count(), 0)
  assert.equal(await input.getByRole('button',{name:/Sens0R/i}).count(),0)
  await find.fill('Waterfall pickup')
  await button('Apps › Sens0R · Waterfall pickup').press('Enter')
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
  await panel.evaluate(el => el.addEventListener('open-apps', e => { el.openedApp = e.detail }, { once: true }))
  await find.fill('LFO B · Depth')
  await button('Apps › LFO Studio · LFO B · Depth').click()
  assert.equal(await panel.evaluate(el => el.openedApp), 'depthB')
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
    // Open the details the way a user does, then search with them still open.
    await find.fill('LFO B · Depth')
    const depth = panel.locator('.settings setting-row').filter({
      has: page.getByRole('button', { name: 'Apps › LFO Studio · LFO B · Depth' }),
    })
    await depth.locator('flow-slider label').first().click()
    await panel.locator('aside setting-about').waitFor()
    await page.setViewportSize({ width: 568, height: 320 })
    await panel.evaluate((el) => (el.style.cssText = 'width:300px;height:157px'))
    await find.fill('no-such-setting')
    await find.fill('grain size')
    // The resize observer replaces the old two-column results. Measure the new list.
    await panel.locator('.panes[data-shape="one"]').waitFor()
    const path = panel.locator('control-path button.path').first()
    const row = await path.boundingBox()
    const box = await panel.boundingBox()
    const list = await panel.locator('.settings').boundingBox()
    const search = await find.boundingBox()
    assert.ok(row && box && search && list)
    assert.ok(search.y >= box.y && row.y >= search.y + search.height)
    assert.ok(row.y + row.height <= box.y + box.height)
    assert.ok(row.y >= list.y && row.y + row.height <= list.y + list.height)
    // A locator click could scroll the result into view and conceal an overlap.
    await path.evaluate(el => el.addEventListener('click', () => { el.reached = true }, { once: true }))
    await page.mouse.click(row.x + row.width / 2, row.y + row.height / 2)
    assert.ok(await path.evaluate(el => el.reached))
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
    await checkSidechain(dot, 'macro1', 'ArrowDown')
    assert.equal(await dot.getAttribute('aria-pressed'), 'false')
    assert.ok(await focused(dot))
    const letter = macro.getByRole('button', { name: /^LFO A ·/ })
    await letter.press('ArrowDown')
    const toggle = macro.getByRole('checkbox')
    await toggle.check()
    await macro.locator('route-range summary').click()
    const min = macro.getByLabel('Min', { exact: true })
    await min.fill('5')
    await min.press('Enter')
    assert.ok(await rack.locator('scene-macros').evaluate(({ settings }) =>
      settings.routeRanges.macro1[1].scale === 100 / settings.depthA))
    await macro.getByRole('slider', { name: /LFO A amount/ }).press('Escape')
    assert.ok(await focused(letter))
  } finally {
    await rack.evaluate((el) => el.remove())
    await page.setViewportSize(previous)
  }
}
