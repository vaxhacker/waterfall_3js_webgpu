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
  const state = () =>
    root.evaluate((el) => ({
      settings: JSON.stringify(el.lab.settings),
      sound: el.lab.audio.enabled,
      paused: el.lab.sim.paused,
      time: el.lab.sim.time,
    }))
  const initial = await state()
  await open()
  await app.locator('orrery-dial svg').first().waitFor()
  assert.deepEqual(await state(), initial)
  await shell.screenshot({ path: '.cache/orrery-window.png' })
  assert.equal(await shell.getAttribute('front'), '')
  const inspector = root.locator('flow-inspector')
  const press = (part) => app.locator(part).first().click()
  await app.locator('scene-glass').waitFor({ state: 'attached' })
  for (const view of ['observatory', 'clock', 'orbit']) {
    await press(`.nav button[data-id="${view}"]`)
    if (view !== 'clock') for (const id of ['moon', 'planet', 'B', 'C', 'lunar', 'sun']) {
      await press('.title button')
      await press(`.bodies button[data-id="${id}"]`)
    }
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
  await press('.preset button')
  while (!await app.locator('.presets button[data-id="Ring of fire"]').count()) await press('.presets [aria-label="Next page"]')
  await press('.presets button[data-id="Ring of fire"]')
  await press('.nav button[data-id="clock"]')
  await app.getByText('Solar · 71.4% covered').waitFor()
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
