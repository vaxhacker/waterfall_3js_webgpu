import assert from 'node:assert/strict'
import { launcher } from './app-launcher.mjs'

/** A window taller than the screen keeps its scroll bar while a number in it
 * changes, and every other window leaves the bar to the browser. */
export async function checkSteadyBar(page) {
  const app = page.locator('cascade-lab'), size = page.viewportSize()
  const frame = page.locator('studio-window#scripture'), body = frame.locator('#content')
  // Read after the paint, so a bar shown for a single frame counts.
  const bar = () => body.evaluate(e => new Promise(done => requestAnimationFrame(() => setTimeout(() =>
    done({ held: e.style.overflowY === 'scroll', shows: e.offsetWidth > e.clientWidth, needed: e.scrollHeight > e.clientHeight })))))
  await page.setViewportSize({ width: 1280, height: 720 })
  await launcher(app).choose('scripture')
  await frame.locator('scripture-studio .time').waitFor()
  await page.waitForFunction(() => document.querySelector('cascade-lab').shadowRoot
    .querySelector('#scripture').shadowRoot.querySelector('#content').style.overflowY === 'scroll')

  const [held, own, sameWidth] = await frame.evaluate(e => {
    const body = e.shadowRoot.querySelector('#content')
    const text = e.querySelector('instrument-view').shadowRoot.querySelector('scripture-studio').shadowRoot.querySelector('.time')
    const cost = () => {
      const start = performance.now()
      for (let i = 0; i < 10; i++) { text.textContent = `1.${i} / 3.4 s`; void body.offsetHeight }
      return performance.now() - start
    }
    void body.offsetHeight
    const held = cost(), width = body.clientWidth
    body.style.overflowY = ''
    const same = body.clientWidth === width, own = cost()
    body.style.overflowY = 'scroll'
    return [held, own, same]
  })
  assert.ok(sameWidth, 'The held bar takes the room the browser gives its own')
  assert.ok(held * 4 < own, `Ten changed numbers take ${held.toFixed(1)} ms with the bar held and ${own.toFixed(1)} ms without`)

  // The two echo strips put the full panel just beyond an 1800px viewport.
  await page.setViewportSize({ width: 1280, height: 2048 })
  assert.deepEqual(await bar(), { held: false, shows: false, needed: false }, 'No bar once everything fits')
  // An open list hangs out of a panel that fits. Its bar goes when the list does,
  // even if the panel changed size in between.
  const list = open => frame.evaluate((e, open) => {
    const view = e.querySelector('instrument-view')
    if (!open) return view.shadowRoot.querySelector('.hanging').remove()
    const box = view.shadowRoot.appendChild(document.createElement('div'))
    box.className = 'hanging'
    box.style.height = '0'
    box.innerHTML = '<div style="height:2400px"></div>'
    view.style.minHeight = view.offsetHeight + 8 + 'px'
  }, open)
  await list(true)
  assert.deepEqual(await bar(), { held: false, shows: true, needed: true }, 'The browser shows a bar for an open list')
  await list(false)
  assert.deepEqual(await bar(), { held: false, shows: false, needed: false }, 'No bar is left behind')
  await page.setViewportSize({ width: 1280, height: 720 })
  assert.deepEqual(await bar(), { held: true, shows: true, needed: true })
  await frame.getByRole('button', { name: /^Close / }).first().click()
  await frame.waitFor({ state: 'detached' })
  await page.setViewportSize(size)
  console.log(`Scroll bar held only while a window needs it: ${own.toFixed(1)} to ${held.toFixed(1)} ms for ten changed numbers`)
}
