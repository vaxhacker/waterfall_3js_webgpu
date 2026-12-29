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
    assert.deepEqual(await tuned(), [{ audioWf33: 0 }])
    assert.equal(await key('Engine').getAttribute('aria-pressed'), 'false')

    // The physical grip is above its pivot. Touching it cannot jump the
    // authored position, and a full throw keeps the grip inside the well.
    const grip = synth.locator('vector-field .cap')
    await grip.click()
    assert.deepEqual(await tuned(), [])
    const tilt = () => grip.locator('.grip').evaluate(el => {
      const m = new DOMMatrix(getComputedStyle(el).transform)
      return { angle: Math.atan2(m.b, m.a), face: Math.hypot(m.c, m.d) }
    })
    // A rotated rectangle's center remains halfway between its endpoints.
    // Check the visible shaft against both the fixed bearing and the grip.
    const bearing = () => synth.locator('vector-field').evaluate(field => {
      const root = field.shadowRoot
      const center = selector => {
        const box = root.querySelector(selector).getBoundingClientRect()
        return [box.x + box.width / 2, box.y + box.height / 2]
      }
      const base = center('.socket')
      const middle = center('.shaft')
      const head = center('.grip')
      const stem = root.querySelector('.shaft')
      const style = getComputedStyle(stem)
      const matrix = new DOMMatrix(style.transform)
      const half = parseFloat(style.height) / 2
      for (const [i, shift] of [matrix.c * half, matrix.d * half].entries()) {
        if (Math.abs(middle[i] + shift - base[i]) > 0.5 || Math.abs(middle[i] - shift - head[i]) > 0.5)
          throw Error('The shaft must join the fixed socket to the center of the grip')
      }
      return base
    })
    const fixed = await bearing()
    const resting = await tilt()
    const start = await grip.boundingBox()
    const well = await synth.locator('vector-field').boundingBox()
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
    await page.mouse.down()
    await page.mouse.move(well.x + well.width, well.y, { steps: 5 })
    await page.mouse.up()
    const end = await grip.boundingBox()
    const leaning = await tilt()
    assert.deepEqual(await bearing(), fixed, 'the socket stays put at full throw')
    assert.ok(leaning.angle > resting.angle && leaning.face < resting.face, 'the grip follows the shaft')
    assert.ok(end.x > start.x && end.y < start.y && end.x + end.width < well.x + well.width && end.y > well.y)
    assert.deepEqual(await view.evaluate(el => [el.settings.audioWf33X, el.settings.audioWf33Y]), [100, 100])
    await tuned()
    await grip.dblclick()
    assert.deepEqual(await tuned(), [{ audioWf33X: 0, audioWf33Y: 0 }])
    assert.deepEqual(await bearing(), fixed, 'the grip returns over the same bearing')
    await grip.dblclick()
    assert.deepEqual(await tuned(), [], 'centering twice makes no extra edit')
    await page.mouse.click(well.x + well.width * .1, well.y + well.height * .9, { clickCount: 2 })
    assert.deepEqual(await tuned(), [{ audioWf33X: -80, audioWf33Y: -80 }], 'pad taps still set the blend')
    await grip.dblclick()
    await tuned()
    const anchor = await synth.locator('vector-field').boundingBox()
    await key('Eight').click()
    assert.deepEqual(await tuned(), [{ audioWf33Path: 2 }])
    assert.deepEqual(await synth.locator('vector-field').boundingBox(), anchor)
    assert.equal(await synth.locator('.paths [aria-pressed=true]').count(), 1)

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

    await key('Brine').click()
    assert.match(await synth.locator('.display').textContent(), /04\s+Brine/)
    assert.deepEqual(await synth.locator('vector-field figcaption').allTextContents(), ['Bird', 'Gong', 'Pond', 'Pulse'])

    const issues = await synth.evaluate(async (el) => {
      const problems = []
      const pad = el.shadowRoot.querySelector('vector-field')
      for (const width of [260, 288, 320, 390, 599, 600, 640, 680, 768, 900]) {
        el.style.width = `${width}px`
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
    await checkFaders(page, view, synth, key)
  } finally {
    await view.evaluate((el) => el.remove())
  }
  console.log('WF-33 sounds, paths, stick, faders and modulation passed')
}

async function checkFaders(page, view, synth, key) {
  await synth.evaluate(el => { el.style.width = '820px' })
  await view.evaluate(el => {
    el.audible = true
    el.mapped = []
    el.addEventListener('map-lfo', e => el.mapped.push(e.detail))
  })
  const fader = name => synth.getByRole('slider', { name, exact: true })
  const value = name => fader(name).evaluate(el => el.valueAsNumber)
  const setting = name => view.evaluate((el, name) => el.settings[name], name)
  assert.equal(await synth.locator('input[aria-orientation="vertical"]').count(), 8)
  assert.equal(await synth.locator('input[aria-orientation="horizontal"]').count(), 2)
  await key('Center').click()
  assert.equal(await value('Left–right'), 0)
  assert.equal(await value('Down–up'), 0)
  assert.equal(await key('Eight').getAttribute('aria-pressed'), 'true')
  const field = await synth.locator('vector-field').boundingBox()
  const grip = synth.locator('vector-field .cap')
  const center = await grip.boundingBox()
  assert.ok(Math.abs(center.x + center.width / 2 - field.x - field.width / 2) < 1)
  await fader('Left–right').press('Home')
  await fader('Down–up').press('End')
  const corner = await grip.boundingBox()
  assert.ok(corner.x > field.x && corner.y > field.y && corner.x < center.x && corner.y < center.y)
  assert.deepEqual(await synth.locator('.blend i').evaluateAll(bars =>
    bars.map(bar => Number(bar.style.getPropertyValue('--mix')))), [6, 0, 0, 0])
  await key('Center').click()
  await key('Stay').click()
  assert.ok(await fader('Size').isDisabled())
  assert.ok(await fader('Length').isDisabled())
  await key('Circle').click()
  assert.ok(await fader('Length').isEnabled())

  // The top is loud, the bottom quiet. A drag is held against live automation.
  const level = fader('Volume')
  const box = await level.boundingBox()
  assert.ok(box.height > box.width * 2)
  const x = box.x + box.width / 2
  await page.mouse.move(x, box.y + 3)
  await page.mouse.down()
  assert.equal(await setting('audioWf33'), 100)
  await page.mouse.move(x, box.y + box.height / 2, { steps: 3 })
  const midway = await setting('audioWf33')
  assert.ok(Math.abs(midway - 50) <= 1)
  await view.evaluate(el => { el.settings = { ...el.settings, audioWf33: 73 } })
  assert.equal(await value('Volume'), midway)
  await page.mouse.up()
  assert.equal(await value('Volume'), 73)
  await level.click({ position: { x: box.width / 2, y: box.height - 2 } })
  assert.equal(await setting('audioWf33'), 0)
  await level.press('ArrowUp')
  assert.equal(await setting('audioWf33'), 1)

  // The visible reading can be moving while the user's value is still 21.
  await view.evaluate(el => {
    el.base = { ...el.settings, audioWf33: 21 }
    el.settings = { ...el.base, audioWf33: 82 }
    el.holds.length = 0
  })
  await level.focus()
  await page.keyboard.down('ArrowUp')
  try {
    assert.equal(await setting('audioWf33'), 22)
    await view.evaluate(el => { el.owner = {} })
    await page.evaluate(() => new Promise(done => requestAnimationFrame(done)))
    assert.equal(await level.getAttribute('data-manual-hold'), null)
    assert.deepEqual(await view.evaluate(el => el.holds), ['audioWf33', 'audioWf33'])
    await page.keyboard.down('ArrowUp')
    assert.equal(await setting('audioWf33'), 22)
  } finally { await page.keyboard.up('ArrowUp') }
  await view.evaluate(el => { el.base = undefined })

  await fader('Length').press('End')
  assert.equal(await setting('audioWf33Bars'), 16)
  assert.ok(await key('Edit value · Length').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  await fader('Length').dblclick()
  assert.equal(await setting('audioWf33Bars'), await page.evaluate(() => window.model.defaults.audioWf33Bars))
  await key('Edit value · Attack').click()
  const entry = synth.getByRole('textbox', { name: 'Exact value · Attack' })
  await entry.fill('-27')
  await entry.press('Enter')
  assert.equal(await setting('audioWf33Attack'), -27)
  await key('Routing').click()
  await key('LFO B · Attack').waitFor()
  assert.equal(await synth.locator('parameter-routes').count(), 12)
  await key('LFO B · Attack').click()
  assert.deepEqual(await view.evaluate(el => el.mapped), [{ key: 'audioWf33Attack', bit: 2 }])
  assert.ok(await key('Pin Attack').isVisible())
}
