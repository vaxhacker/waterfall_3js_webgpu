import assert from 'node:assert/strict'
import { programBar } from './program-bar.mjs'

export async function checkSessions(page) {
  page.setDefaultTimeout(30000)
  const app = page.locator('cascade-lab')
  const rack = app.locator('studio-window#macros')
  const button = (name, root = page) => root.getByRole('button', { name, exact: true })
  const fader = (name) => rack.getByRole('slider', { name, exact: true })
  const now = () =>
    app.evaluate((el) => [
      el.lab.live.macro1,
      el.lab.live.macro2,
      el.lab.settings.routes.macro1 ?? 0,
      el.lab.settings.routes.macro2 ?? 0,
      el.tour?.tour.name,
    ])
  await page.waitForFunction(() => document.querySelector('cascade-lab').lab.ready)
  await button('Choose a tour').click()
  const picker = page.locator('tour-picker')
  await picker.getByRole('searchbox').fill('faders')
  const choice = picker.getByRole('option', { name: 'Macro Sessions', exact: true })
  await choice.click()
  await button('Edit tour').click()
  const show = page.getByLabel('Open Macros on play')
  assert.ok(await show.isChecked())
  await show.uncheck()
  await show.check()
  await button('Play tour').click()
  await rack.waitFor()
  await page.waitForFunction(() => {
    const state = document.querySelector('cascade-lab').lab.live
    return Math.abs(state.macro1 - 50) > 1 && Math.abs(state.macro2 - 50) > 0.1
  })
  assert.deepEqual((await now()).slice(2), [4, 8, 'Macro Sessions'])
  // Capture a paused frame. On a software adapter, Playwright may need
  // longer to copy out the pixels than the entire first cue runs.
  await button('Pause').click()
  const bounds = await rack.boundingBox()
  assert.ok(bounds && bounds.width > 250 && bounds.height > 130)
  await page.screenshot({ path: '.cache/macro-sessions.png',clip: bounds,timeout:90000 })
  await button('Resume').click()
  await fader('Discharge').press('End')
  const [lead, reply, ...other] = await now()
  assert.equal(lead, 100)
  assert.deepEqual(other, [0, 8, 'Macro Sessions'])
  await page.waitForFunction(
    (value) => Math.abs(document.querySelector('cascade-lab').lab.live.macro2 - value) > 0.2,
    reply,
  )
  assert.equal((await now())[0], 100)
  await page.getByLabel('Go to cue').selectOption({ index: 4 })
  await fader('Slow pour').waitFor()
  assert.equal(await app.evaluate((el) => el.tour.position), 4)
  const bar = programBar(rack, 'Macro preset'), { list: presets, rows } = bar
  assert.match(await presets.innerText(), /Macro Sessions/)
  await button('Stop tour').click()
  assert.ok(!await bar.offers('Play tour'))
  const stopped = await now()
  assert.deepEqual(stopped.slice(2), [0, 0, undefined])
  await presets.click()
  assert.equal(await rows.count(), 9)
  await rows.nth(1).hover()
  assert.deepEqual(await now(), stopped)
  await presets.press('Escape')
  assert.deepEqual(await now(), stopped)
  await presets.click()
  await rows.nth(1).click()
  assert.notDeepEqual((await now()).slice(0,2), stopped.slice(0,2))
  assert.deepEqual((await now()).slice(2), stopped.slice(2))
  await app.evaluate((shell) => shell.tours.start({ detail: { name: 'Macro Sessions' } }))
  await fader('Discharge').waitFor()
  assert.deepEqual((await now()).slice(2), [4, 8, 'Macro Sessions'])
  await button('Close Scene macros').click()
  assert.equal((await now())[4], 'Macro Sessions')
  await button('Stop tour').click()
  await button('Pause').click()
  // A scrub from a stopped editor previews the cue. Only actual playback
  // should open Macros, and seeking must respect a manually closed panel.
  const editor = app.locator('tour-editor')
  const ruler = editor.getByLabel('Tour playhead', { exact: true })
  await ruler.scrollIntoViewIfNeeded()
  const box = await ruler.boundingBox()
  await page.mouse.move(box.x + 28, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + 8, box.y + box.height / 2, { steps: 4 })
  await page.mouse.up()
  await button('Resume tour', editor).waitFor()
  assert.equal(await rack.count(), 0, 'A paused preview opened Macros')
  await button('Resume tour', editor).click()
  await rack.waitFor()
  await button('Close Scene macros').click()
  await ruler.press('Home')
  await ruler.press('Enter')
  assert.equal(await app.evaluate((el) => el.tour.position), 0)
  assert.equal(await rack.count(), 0, 'Seeking reopened Macros')
  await button('Stop tour').click()
  await button('Pause').click()
  console.log('Macro Sessions search, editable auto-open, fader takeover, jump, stop and replay passed')
}
