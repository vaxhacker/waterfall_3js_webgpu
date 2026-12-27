// Run the actual app's scene owner, event handlers and window cache. The
// sharing fixture replaces GPU startup and keeps all requests in Chrome.
import assert from 'node:assert/strict'
import { sharingFixture, openSharing } from './sharing-window.mjs'
import { launchChrome } from './launch-chrome.mjs'

const script = await sharingFixture()
const browser = await launchChrome({ channel: 'chrome', headless: true })
try {
  const { page, app, errors } = await openSharing(browser, script, { viewport: { width: 1280, height: 860 } })
  await app.evaluate(async el => {
    el.devices.explorer.assign('panel', 'F6')
    el.devices.explorer.assign('cancel', 'F8')
    el.toggleStudio('explorer', false)
    await el.updateComplete
  })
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
  await button('Open as compact panel').click()
  const panel = page.locator('studio-window.folder-window')
  await panel.waitFor()
  await explorer.waitFor({ state: 'hidden' })
  const flow = panel.getByRole('slider', { name: 'Flow rate', exact: true })
  const rate = () => app.evaluate(el => el.editable.flow)
  const before = await rate()
  await flow.press('ArrowRight')
  assert.ok((await rate()) > before)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('cascade.recentSettings.v1')).keys[0]), 'flow')
  await panel.getByRole('button', { name: 'Back to Explorer' }).click()
  await explorer.waitFor()
  const path = '~shared › ' + await app.evaluate(el => el.editable.explorerFolders[0].id)
  assert.equal(await explorer.evaluate(el => el.current), path)
  await explorer.locator('[data-id="' + path + '"]').press('F6')
  await panel.waitFor()
  await panel.locator('.handle').press('F8')
  await panel.waitFor({ state: 'detached' })
  assert.deepEqual(errors, [])
  console.log('Explorer in CascadeLab passed')
} finally {
  await browser.close()
}
