import assert from 'node:assert/strict'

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
  await button('Stop', rack).click()
  await button('Tour', rack).waitFor()
  const stopped = await now()
  assert.deepEqual(stopped.slice(2), [0, 0, undefined])
  const pads = rack.locator('performance-pad')
  assert.equal(await pads.count(), 8)
  const preview = pads.nth(0).getByRole('button')
  const state = await app.evaluateHandle(el => el.lab.settings)
  await preview.focus()
  await page.keyboard.down('Space')
  await page.waitForFunction(() => {
    const lab = document.querySelector('cascade-lab').lab
    return lab.effective !== lab.settings
  })
  const previewed = await pads.first().evaluate(pad => pad.levels)
  assert.deepEqual((await now()).slice(0,2), previewed.slice(0,2))
  await page.keyboard.up('Space')
  assert.ok(await app.evaluate((el, saved) => el.lab.settings===saved && el.lab.effective===saved, state))
  await preview.click()
  assert.deepEqual((await now()).slice(0,2), previewed.slice(0,2))
  const saved = await app.evaluateHandle(el => el.lab.settings)
  const secondPad = pads.nth(1).getByRole('button')
  await secondPad.hover()
  await page.mouse.down()
  await page.waitForFunction(() => {
    const lab = document.querySelector('cascade-lab').lab
    return lab.effective !== lab.settings
  })
  await page.mouse.up()
  assert.ok(await app.evaluate((el, s) => el.lab.settings===s && el.lab.effective===s, saved))
  const stale = await app.evaluate(el => {
    const old = el.lab.settings
    const done = el.lab.audition({...old, macro1:0})
    const done2 = el.lab.audition({...old, macro1:1})
    done()
    const retained = el.lab.live.macro1
    el.lab.settings={...old,macro1:33}
    const interrupted = el.lab.live.macro1
    done2()
    const final = el.lab.live.macro1
    el.lab.settings=old
    return [retained, interrupted, final]
  })
  assert.deepEqual(stale, [1,33,33])
  await state.dispose()
  await saved.dispose()
  await button('Tour', rack).click()
  await fader('Discharge').waitFor()
  assert.deepEqual((await now()).slice(2), [4, 8, 'Macro Sessions'])
  await button('Close Scene macros').click()
  assert.equal((await now())[4], 'Macro Sessions')
  await button('Stop tour').click()
  await button('Pause').click()
  console.log('Macro Sessions search, editable auto-open, fader takeover, jump, stop and replay passed')
}
