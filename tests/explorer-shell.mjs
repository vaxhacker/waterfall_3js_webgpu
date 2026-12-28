// Run the actual app's scene owner, event handlers and window cache. The
// sharing fixture replaces GPU startup and keeps all requests in Chrome.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { launchChrome } from './launch-chrome.mjs'

export async function checkExplorerShell({ page, app }) {
  await app.evaluate(async el => {
    el.change({ detail: { spray: 68 } })
    el.devices.explorer.assign('panel', 'F6')
    el.devices.explorer.assign('cancel', 'F8')
    el.toggleStudio('explorer', false)
    await el.updateComplete
  })
  assert.equal(await page.evaluate(() => localStorage.getItem('cascade.recentSettings.v1')), null)
  const explorer = page.locator('settings-explorer')
  const button = name => explorer.getByRole('button', { name, exact: true })
  await explorer.locator('[data-id="~shared"] > .row').click()
  await button('New folder').click()
  const edit = explorer.getByLabel('Name', { exact: true })
  await edit.fill('Water study')
  await edit.press('Enter')
  await button('Add settings').click()
  await explorer.getByLabel('Find settings to add').fill('Flow rate')
  await explorer.locator('.folder-picker button').filter({ hasText: 'Flow rate' }).first().click()
  await button('Done').click()
  assert.equal(await explorer.locator('tree-view:not([fields]) setting-row[inline], tree-view:not([fields]) setting-brief').count(), 0)
  assert.equal(await explorer.getByRole('slider', { name: 'Flow rate', exact: true }).count(), 1)
  // The enclosing row can be dragged to another folder. Its range still
  // owns every part of a pointer drag that starts on the track.
  const slider = explorer.getByRole('slider', { name: 'Flow rate', exact: true })
  const box = await slider.boundingBox()
  assert.ok(box.width >= 100)
  const map = await explorer.getByRole('button', { name: 'Map LFO · Flow rate', exact: true }).boundingBox()
  assert.ok(map && map.width > 0 && map.height > 0)
  assert.ok(box.x + box.width <= map.x || map.y + map.height <= box.y, 'the Map button leaves the slider track clear')
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + box.width / 4, y)
  await page.mouse.down()
  const low = await app.evaluate(el => el.editable.flow)
  await page.mouse.move(box.x + box.width * 0.75, y, { steps: 6 })
  await page.mouse.up()
  assert.ok((await app.evaluate(el => el.editable.flow)) > low, 'drag writes through to the scene')
  assert.equal(await explorer.getByRole('textbox', { name: /Flow rate/ }).count(), 0)
  await button('Folder actions').click()
  await explorer.getByRole('menuitem', { name: 'Close', exact: true }).click()
  assert.equal(await app.evaluate(el => el.explorerOpen), true, 'dismissing the menu must leave its window open')
  await button('Open as compact panel').click()
  const panel = page.locator('studio-window.folder-window')
  await panel.waitFor()
  await explorer.waitFor({ state: 'hidden' })
  const readout = panel.getByRole('button', { name: 'Edit value · Flow rate' })
  const flow = panel.getByRole('textbox', { name: 'Exact value · Flow rate', exact: true })
  await panel.getByRole('slider', { name: 'Flow rate', exact: true }).waitFor()
  assert.equal(await panel.getByRole('textbox').count(), 0)
  await readout.click()
  const rate = () => app.evaluate(el => el.editable.flow)
  const before = await rate()
  await flow.fill('7.25')
  await app.evaluate(async el => {
    el.controlScene.load({})
    await el.updateComplete
  })
  assert.equal(await rate(), before, 'retiring a scene cannot commit the previous draft')
  assert.equal(await flow.count(), 0)
  await readout.click()
  await flow.fill('13.75')
  await flow.press('F8')
  assert.equal(await panel.evaluate(el => el.matches(':focus-within')), true)
  assert.equal(await rate(), before)
  assert.ok(await panel.isVisible())
  await readout.click()
  await flow.fill('13.75')
  await flow.press('Enter')
  assert.equal(await rate(), 13.75)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('cascade.recentSettings.v1')).keys[0]), 'flow')
  // Drag the panel, then make sure reopening restores the local layout.
  const handle = await panel.locator('.handle').boundingBox()
  const dragX = handle.x + handle.width / 2, dragY = handle.y + handle.height / 2
  await page.mouse.move(dragX, dragY)
  await page.mouse.down()
  await page.mouse.move(dragX + (dragX > page.viewportSize().width / 2 ? -120 : 120), dragY + 40, { steps: 6 })
  await page.mouse.up()
  assert.equal(await panel.evaluate(el => el.hasAttribute('floating')), true)
  const placed = await panel.boundingBox()
  await panel.getByRole('button', { name: 'Back to Explorer' }).click()
  await explorer.waitFor()
  const path = '~shared › ' + await app.evaluate(el => el.editable.explorerFolders[0].id)
  assert.equal(await explorer.evaluate(el => el.current), path)
  await explorer.locator('[data-id="' + path + '"]').press('F6')
  await panel.waitFor()
  await page.locator('studio-window.folder-window[floating]').waitFor()
  const reopened = await panel.boundingBox()
  assert.ok(Math.abs(placed.x - reopened.x) < 2 && Math.abs(placed.y - reopened.y) < 2, 'restore the folder panel position')
  await panel.locator('.handle').press('F8')
  await panel.waitFor({ state: 'detached' })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try {
    const { sharingFixture, openSharing } = await import('./sharing-window.mjs')
    const fixture = await openSharing(browser, await sharingFixture(), { viewport: { width: 1280, height: 860 } })
    await checkExplorerShell(fixture)
    assert.deepEqual(fixture.errors, [])
    console.log('Explorer in CascadeLab passed')
  } finally { await browser.close() }
}
