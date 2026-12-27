/** WF-33 in Chrome: its buttons, its stick and its paths. */
import assert from 'node:assert/strict'

export async function checkWf33(page) {
  await page.evaluate(() => {
    const view = document.createElement('instrument-view')
    view.id = 'wf33-test'
    view.style.cssText = 'position:fixed;left:0;top:0;width:820px;z-index:900'
    view.tuned = []
    view.woken = []
    view.holds = []
    view.addEventListener('hold-setting', ({ detail }) => view.holds.push(detail.key))
    view.addEventListener('wake-voice', (e) => view.woken.push(e.detail))
    view.addEventListener('tune', (e) => {
      view.tuned.push(e.detail)
      if (view.base) view.base = { ...view.base, ...e.detail }
      view.settings = { ...view.settings, ...e.detail }
    })
    Object.assign(view, { app: 'wf33', settings: window.model.defaults, playing: true, audible: true })
    document.body.append(view)
  })
  const view = page.locator('#wf33-test')
  const synth = view.locator('wf33-studio')
  const key = (name) => synth.getByRole('button', { name, exact: true })
  const tuned = () => view.evaluate((el) => el.tuned.splice(0))
  const holds = () => view.evaluate(el => el.holds.splice(0))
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

    // An LFO holds the stick to the right. A drag straight up keeps the scene's own value.
    await view.evaluate((el) => {
      el.base = { ...el.settings, audioWf33X: 0, audioWf33Y: 0 }
      el.settings = { ...el.base, audioWf33X: 60 }
      el.tuned.length = 0
      el.holds.length = 0
    })
    const stick = synth.getByRole('group', { name: 'Vector control' })
    const cut = async () => {
      await view.evaluate(el => { el.owner = {} })
      await page.evaluate(() => new Promise(done => requestAnimationFrame(done)))
    }
    await page.mouse.move(field.x + field.width / 2, field.y + field.height / 2)
    await page.mouse.down()
    await page.mouse.move(field.x + field.width / 2, field.y + field.height / 4, { steps: 3 })
    assert.deepEqual(await holds(), ['audioWf33Y'])
    assert.equal(await stick.getAttribute('data-manual-hold'), '')
    await page.mouse.up()
    assert.deepEqual(await holds(), ['audioWf33Y'])
    assert.equal(await stick.getAttribute('data-manual-hold'), null)
    const moves = await tuned()
    assert.ok(moves.length && moves.every((patch) => !('audioWf33X' in patch)), JSON.stringify(moves))

    await stick.focus()
    await page.keyboard.down('ArrowRight')
    try {
      assert.deepEqual(await tuned(), [{ audioWf33X: 1 }], 'step from the saved X')
      assert.deepEqual(await holds(), ['audioWf33X'])
      await cut()
      assert.deepEqual(await holds(), ['audioWf33X'])
      await page.keyboard.down('ArrowRight')
      assert.deepEqual(await tuned(), [], 'an old key repeat cannot edit this visit')
    } finally { await page.keyboard.up('ArrowRight') }

    // A tap is deferred until release. A cut must discard it even before
    // the stick has moved far enough to hold a dial.
    const center = () => page.mouse.move(field.x + field.width / 2, field.y + field.height / 2)
    const corner = () => page.mouse.move(field.x + field.width * .75, field.y + field.height * .75)
    await corner()
    await page.mouse.down()
    await cut()
    await page.mouse.up()
    assert.deepEqual(await tuned(), [])
    await page.mouse.click(field.x + field.width * .25, field.y + field.height * .75)
    const [tap] = await tuned()
    assert.ok(Math.abs(tap.audioWf33X + 50) <= 1 && Math.abs(tap.audioWf33Y + 50) <= 1)

    await center()
    await page.mouse.down()
    await corner()
    assert.deepEqual(await holds(), ['audioWf33X', 'audioWf33Y'])
    await view.evaluate(el => {
      el.base = el.settings = { ...el.base, audioWf33X: -23 }
      el.tuned.length = 0
    })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await tuned(), [{ audioWf33Y: tap.audioWf33Y }], 'Escape leaves the other editor’s X alone')
    assert.deepEqual(await holds(), ['audioWf33X', 'audioWf33Y'])

    await center()
    await page.mouse.down()
    await corner()
    assert.deepEqual(await holds(), ['audioWf33X', 'audioWf33Y'])
    await tuned()
    await cut()
    assert.deepEqual(await holds(), ['audioWf33X', 'audioWf33Y'])
    await center()
    await page.mouse.up()
    assert.deepEqual(await tuned(), [], 'an old drag cannot edit this visit')
    await view.evaluate((el) => { el.base = undefined })

    // With the app's sound off, a press asks for it once.
    await view.evaluate((el) => { el.audible = false })
    await key('Vapor').click()
    assert.deepEqual(await view.evaluate((el) => el.woken), ['Wf33'])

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
