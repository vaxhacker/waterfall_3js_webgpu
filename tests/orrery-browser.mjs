import { launcher } from './app-launcher.mjs'
import assert from 'node:assert/strict'

// Follow the real Apps → Orrery → World → search return trip through the
// offline build. Full renderer tests run separately on this same page.
export async function checkOrreryBrowser(page) {
  const root = page.locator('cascade-lab')
  const menu = launcher(root)
  const open = () => menu.choose('orrery')
  const shell = root.locator('studio-window#orrery')
  const app = shell.locator('orrery-studio')
  const button = (name) => app.getByRole('button', { name, exact: true })
  const state = () =>
    root.evaluate((el) => ({
      settings: JSON.stringify(el.lab.settings),
      sound: el.lab.audio.enabled,
      paused: el.lab.sim.paused,
      time: el.lab.sim.time,
    }))
  const initial = await state()
  await open()
  await app.locator('orrery-dial svg').waitFor()
  assert.deepEqual(await state(), initial)
  await shell.screenshot({ path: '.cache/orrery-window.png' })
  assert.equal(await shell.getAttribute('front'), '')
  const inspector = root.locator('flow-inspector')
  for (const view of ['Observatory', 'Clock', 'Orbit']) {
    await app.getByRole('tab', { name: view, exact: true }).click()
    for (const id of ['moon', 'planet', 'B', 'C', 'lunar', 'sun']) {
      await app.locator(`sky-table button[data-body="${id}"]`).click()
      if (view === 'Orbit') await app.locator(`section[data-body="${id}"]`).waitFor({ state: 'visible' })
    }
    // The window reads the real camera, so the frame is drawn on the sky.
    if (view === 'Observatory') await app.locator('orrery-horizon scene-glass').waitFor({ state: 'attached' })
  }
  assert.deepEqual(await state(), initial)
  if (!await inspector.isVisible()) await root.getByRole('button',{name:'Simulation',exact:true}).click()
  if (await inspector.getByLabel('Search settings',{exact:true}).isHidden()) await inspector.locator('header').first().dblclick()
  const search = inspector.getByLabel('Search settings', { exact: true })
  await search.fill('antikythera')
  const path = inspector.getByRole('button', { name: 'Apps › Orrery · Orrery', exact: true })
  await path.click()
  assert.equal(await shell.count(), 1)
  await page.waitForFunction(() => {
    let node = document.activeElement
    while (node.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
    return node.dataset.setting === 'orreryEnabled'
  })
  assert.deepEqual(await state(), initial)
  await app.getByLabel('Orbit preset', { exact: true }).selectOption('Ring of fire')
  assert.equal(await button('Apply Orbit preset').count(), 0)
  await app.getByRole('tab', { name: 'Clock', exact: true }).click()
  await app.getByText('Solar eclipse, 71.4% covered').waitFor()
  const changed = await state()
  assert.equal(changed.sound, initial.sound)
  assert.equal(changed.paused, initial.paused)
  assert.equal(changed.time, initial.time)
  const settings = JSON.parse(changed.settings)
  assert.equal(settings.orreryEnabled, true)
  assert.equal(settings.orreryMoonRadius, 2.62)
  assert.equal(settings.gravity, JSON.parse(initial.settings).gravity)
  await shell.getByRole('button', { name: 'Close Orrery' }).click()
  await shell.waitFor({ state: 'detached' })
  assert.deepEqual(await state(), changed)
  console.log('Orrery navigation, celestial views, search focus, instant program and close passed')
}
