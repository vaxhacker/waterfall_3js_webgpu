/** WF-33 in Chrome: its buttons, its stick and its paths. */
import assert from 'node:assert/strict'

export async function checkWf33(page) {
  await page.evaluate(() => {
    const view = document.createElement('instrument-view')
    view.id = 'wf33-test'
    view.style.cssText = 'position:fixed;left:0;top:0;width:820px;z-index:900'
    view.tuned = []
    view.woken = []
    view.addEventListener('wake-voice', (e) => view.woken.push(e.detail))
    view.addEventListener('tune', (e) => {
      view.tuned.push(e.detail)
      view.settings = { ...view.settings, ...e.detail }
    })
    Object.assign(view, { app: 'wf33', settings: window.model.defaults, playing: true, audible: true })
    document.body.append(view)
  })
  const view = page.locator('#wf33-test')
  const synth = view.locator('wf33-studio')
  const key = (name) => synth.getByRole('button', { name, exact: true })
  const tuned = () => view.evaluate((el) => el.tuned.splice(0))
  try {
    const [chimes, engine] = await view.evaluate((el) =>
      ['Chimes', 'Engine'].map((name) => window.model.arrival(el.settings, 'audioWf33', name)))
    // A press plays, another sound takes over, and the lit one stops.
    await key('Chimes').click()
    assert.deepEqual(await tuned(), [{ audioWf33Sound: 1, audioWf33: chimes }])
    assert.equal(await key('Chimes').getAttribute('aria-pressed'), 'true')
    assert.match(await synth.locator('.display').textContent(), /02\s+Chimes/)
    await key('Engine').click()
    assert.deepEqual(await tuned(), [{ audioWf33Sound: 2, ...(chimes === engine ? {} : { audioWf33: engine }) }])
    await page.waitForTimeout(700)
    // The browser can deliver the second click after a long paint.
    await key('Engine').dispatchEvent('click', { detail: 2 })
    assert.deepEqual(await tuned(), [], 'a delayed second click still belongs to the first press')
    await key('Engine').click()
    assert.deepEqual(await tuned(), [{ audioWf33: 0, audioMixWf33Solo: 0 }])
    assert.equal(await key('Engine').getAttribute('aria-pressed'), 'false')

    // The physical grip is above its pivot. Touching it cannot jump the
    // authored position, and a full throw keeps the grip inside the well.
    const grip = synth.locator('vector-field .cap')
    await grip.click()
    assert.deepEqual(await tuned(), [])
    const start = await grip.boundingBox()
    const well = await synth.locator('vector-field').boundingBox()
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
    await page.mouse.down()
    await page.mouse.move(well.x + well.width, well.y, { steps: 5 })
    await page.mouse.up()
    const end = await grip.boundingBox()
    assert.ok(end.x > start.x && end.y < start.y && end.x + end.width < well.x + well.width && end.y > well.y)
    assert.deepEqual(await view.evaluate(el => [el.settings.audioWf33X, el.settings.audioWf33Y]), [100, 100])
    await tuned()
    await grip.dblclick()
    assert.deepEqual(await tuned(), [{ audioWf33X: 0, audioWf33Y: 0 }])
    await grip.dblclick()
    assert.deepEqual(await tuned(), [], 'centering twice makes no extra edit')
    await page.mouse.click(well.x + well.width * .1, well.y + well.height * .9, { clickCount: 2 })
    assert.deepEqual(await tuned(), [{ audioWf33X: -80, audioWf33Y: -80 }], 'pad taps still set the blend')
    await grip.dblclick()
    await tuned()
    await key('Eight').click()
    assert.deepEqual(await tuned(), [{ audioWf33Path: 2 }])

    // The stick follows the hand and stops at the edge.
    assert.equal(await synth.locator('h1').innerText(), 'WF-33')
    assert.match(await synth.locator('.display').textContent(), /03\s+Engine\s+Off/)
    const field = await synth.locator('vector-field').boundingBox()
    await page.mouse.move(field.x + field.width / 2, field.y + field.height / 2)
    await page.mouse.down()
    await page.mouse.move(field.x + field.width * 2, field.y + field.height / 4, { steps: 6 })
    await page.mouse.up()
    const { audioWf33X, audioWf33Y } = await view.evaluate((el) => el.settings)
    assert.equal(audioWf33X, 100)
    assert.ok(audioWf33Y > 40 && audioWf33Y < 60, String(audioWf33Y))
    await tuned()

    await grip.dblclick()
    assert.deepEqual(await tuned(), [{ audioWf33X: 0, audioWf33Y: 0 }])
    assert.equal(await view.evaluate(el => el.settings.audioWf33Path), 2, 'reset keeps the Eight path')

    // An LFO holds the stick to the right. A drag straight up keeps the scene's own value.
    await view.evaluate((el) => {
      el.base = { ...el.settings, audioWf33X: 0, audioWf33Y: 0 }
      el.settings = { ...el.base, audioWf33X: 60 }
      el.tuned.length = 0
    })
    await page.mouse.move(field.x + field.width / 2, field.y + field.height / 2)
    await page.mouse.down()
    await page.mouse.move(field.x + field.width / 2, field.y + field.height / 4, { steps: 3 })
    await page.mouse.up()
    const moves = await tuned()
    assert.ok(moves.length && moves.every((patch) => !('audioWf33X' in patch)), JSON.stringify(moves))
    await view.evaluate((el) => { el.base = undefined })

    // With the app's sound off, a press asks for it once.
    await view.evaluate((el) => { el.audible = false })
    await key('Vapor').click()
    assert.deepEqual(await view.evaluate((el) => el.woken), ['Wf33'])

    await key('Brine').click()
    assert.match(await synth.locator('.display').textContent(), /04\s+Brine/)
    assert.deepEqual(await synth.locator('vector-field figcaption').allTextContents(), ['Bird', 'Gong', 'Pond', 'Pulse'])

    const issues = await synth.evaluate(async (el) => {
      const problems = []
      const pad = el.shadowRoot.querySelector('vector-field')
      for (const width of [260, 288, 320, 390, 599, 600, 640, 680, 768, 900]) {
        el.style.width = width + 'px'
        await el.updateComplete
        await pad.updateComplete
        if (el.scrollWidth > el.clientWidth + 1) problems.push([width, 'overflow'])
        const box = pad.getBoundingClientRect()
        for (const label of pad.shadowRoot.querySelectorAll('figcaption')) {
          const r = label.getBoundingClientRect()
          if (r.left < box.left || r.right > box.right || r.top < box.top || r.bottom > box.bottom)
            problems.push([width, label.textContent])
        }
      }
      return problems
    })
    assert.deepEqual(issues, [])
    assert.equal(await synth.locator('input[type="file"]').count(), 0, 'the instrument uses its built-in sounds')
    assert.equal(await synth.getByText('Detune', { exact: true }).count(), 0)
    assert.equal(await synth.locator('[data-setting="audioWf33Detune"]').count(), 0)
  } finally {
    await view.evaluate((el) => el.remove())
  }
  console.log('WF-33 sounds, paths and stick passed')
}
