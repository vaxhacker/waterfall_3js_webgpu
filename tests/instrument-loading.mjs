import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'

const isStudios = (path) => path.includes('instrument-studios-')

/** Instrument editors arrive behind the loading screen. By the first click
 * they must open like any other window, even with the network gone. */
export async function checkInstrumentLoading(page) {
  const app = page.locator('cascade-lab')
  const network = page.context()
  await page.setViewportSize({ width: 1100, height: 760 })
  await page.waitForFunction(() => customElements.get('orrery-studio'))
  await network.setOffline(true)
  try {
    const waits = await app.evaluate(async (el) => {
      const times = []
      for (const id of ['orrery', 'drums', 'lens']) {
        const start = performance.now()
        await el.openInstrument(id)
        const view = el.shadowRoot.querySelector(`#${id} instrument-view`)
        await view.updateComplete
        if (view.shadowRoot.querySelector('[role=status], [role=alert]')) throw Error(id + ' did not open')
        times.push(Math.round(performance.now() - start))
        el.windows.toggle(id)
        await el.updateComplete
      }
      return times
    })
    console.log('Orrery, Breaks and Lens opened offline in', waits.join(', '), 'ms')
    // The same windows through the menu, and through a setting found by name.
    await launcher(app).choose('grains')
    await app.locator('#grains instrument-view grain-studio').waitFor()
    await app.locator('#grains').getByRole('button', { name: /^Close / }).first().click()
    await app.evaluate((el) => el.instrumentFromSearch(new CustomEvent('open-apps', { detail: 'audioDensity' })))
    await app.locator('studio-window instrument-view').first().waitFor()
  } finally {
    await network.setOffline(false)
  }
}

/** Hold back the download, then refuse it. A window opened early says what
 * it is doing, waits for its editor, and never shows an empty frame. */
export async function checkSlowInstruments(browser, url) {
  for (const refuse of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 1100, height: 760 } })
    page.setDefaultTimeout(90000)
    try {
      let release
      const held = new Promise((resolve) => {
        release = resolve
      })
      await page.route((address) => isStudios(address.pathname), async (route) => {
        await held
        await (refuse ? route.abort() : route.continue())
      })
      await page.goto(url, { waitUntil: 'domcontentloaded' })
      await page.waitForFunction(() => document.querySelector('cascade-lab')?.renderRoot)
      const app = page.locator('cascade-lab')
      await app.evaluate((el) => {
        el.lab.sim.paused = true
        el.openInstrument('orrery', 'orreryEnabled')
      })
      const view = app.locator('#orrery instrument-view')
      await view.getByRole('status').getByText('Opening').waitFor()
      release()
      if (refuse) await view.getByRole('alert').getByText('could not load').waitFor()
      else await view.locator('orrery-studio').waitFor()
      if (refuse) {
        await page.unroute(() => true).catch(() => {})
        await page.unrouteAll()
        await app.evaluate((el) => el.openInstrument('lens'))
        const lens = app.locator('#lens instrument-view')
        await lens.locator('lens-controls, [role=alert]').first().waitFor()
        console.log('After a failed download, a second window', await lens.locator('lens-controls').count() ? 'loads' : 'still asks for a reload')
      }
    } finally {
      await page.close()
    }
  }
}
