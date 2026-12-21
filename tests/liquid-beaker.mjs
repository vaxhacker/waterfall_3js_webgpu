import assert from 'node:assert/strict'

// The graph and the glass use the real settings event path. The local
// probe is inspection only and must leave undo, pins and routes alone.
export async function checkBeaker({
  page, host, face, frame, sheet, get, writes, exact, picker, slider, button, choice, photo, finish,
}) {
  const probe = slider('Probe drop below lip')
  const graph = slider('B setting on viscosity curve')
  const caption = face.locator('pour-scope .caption')
  const panel = face.locator('pour-response')
  const metrics = () => panel.locator('dd').allTextContents()
  const amount = async () => (await face.locator('.inlet .amount').allTextContents()).map(label => label.trim())
  const drag = async (element, from, to) => {
    await element.scrollIntoViewIfNeeded()
    const { x, y, width, height } = await element.boundingBox()
    await page.mouse.move(x + width * from[0], y + height * from[1])
    await page.mouse.down()
    await page.mouse.move(x + width * to[0], y + height * to[1], { steps: 4 })
    await page.mouse.up()
    await frame()
  }
  await picker.selectOption('Prism tide')
  await sheet('prism-tide', 900)
  assert.equal(await get('mixDoseC'), 35)
  assert.equal(await get('mixDoseD'), 85)
  assert.equal(await finish.count(), 1)
  assert.match(await caption.innerText(), /220.0 mL/)
  assert.equal(await slider('Final B share').getAttribute('aria-valuetext'), '45.0% of the base, 20.5% of the batch')
  assert.deepEqual(await amount(), ['55.0 mL25.0%', '45.0 mL20.5%', '35.0 mL15.9%', '85.0 mL38.6%'])
  for (const letter of ['C', 'D']) {
    assert.equal(await choice('Liquid ' + letter).locator('option[style]').count(), 17)
  }
  const count = await writes()
  const start = await metrics()
  const trackHeight = (await probe.boundingBox()).height
  await drag(probe, [.5, .6], [.5, (.25 * (trackHeight - 16) + 8) / trackHeight])
  const quarter = await metrics()
  assert.ok(Math.abs(parseFloat(quarter[0]) - 1.6) < .2, quarter)
  assert.ok(parseFloat(quarter[1]) < parseFloat(start[1]))
  assert.ok(parseFloat(quarter[2]) > parseFloat(start[2]))
  assert.equal(quarter[4], start[4]) // Re depends on unit discharge.
  assert.notEqual(quarter[5], start[5])
  await probe.press('End')
  assert.equal((await metrics())[0], '6.40 m')
  await probe.press('Home')
  assert.equal((await metrics())[0], '0.00 m')
  assert.equal((await metrics())[3], '0.0%')
  assert.equal(await writes(), count)
  assert.match(await panel.locator('dl div').nth(4).getAttribute('data-tip'), /Reynolds/)
  assert.match(await panel.locator('dl div').nth(5).getAttribute('data-tip'), /Weber/)
  await drag(graph, [.3, .6], [.5, .6])
  assert.ok(Math.abs(await get('liquidMix') - 50) < .6)
  assert.equal(await get('mixDoseC'), 35)
  assert.equal(await get('mixDoseD'), 85)
  await graph.press('End')
  assert.ok(await slider('Viscosity').isDisabled())
  assert.ok(await slider('Ratio bias').isDisabled())
  assert.ok(await slider('Marbling').isEnabled())
  const c = slider('Beaker dose C')
  const d = slider('Beaker dose D')
  await c.press('End')
  await d.press('End')
  assert.equal(await get('mixDoseC'), 200)
  assert.equal(await get('mixDoseD'), 200)
  assert.match(await caption.innerText(), /500.0 mL/)
  const full = await photo()
  await drag(c, [.5, .05], [.5, .5])
  assert.ok(Math.abs(await get('mixDoseC') - 100) < 2)
  assert.notEqual(await photo(), full)
  await d.press('Home')
  assert.equal(await get('mixDoseD'), 0)
  await c.press('Home')
  assert.equal(await finish.count(), 0)
  assert.ok(await slider('Marbling').isDisabled())
  await exact('Dose D', 37.2)
  await exact('Dose C', 19.4)
  assert.ok(await slider('Marbling').isEnabled())
  assert.equal(await finish.count(), 1)
  assert.equal(await get('mixDoseD'), 37.2)
  assert.equal(await get('mixDoseC'), 19.4)
  assert.match(await caption.innerText(), /156.6 mL/)
  await choice('Liquid C').selectOption('Plasma')
  await choice('Liquid D').selectOption('Plasma')
  assert.equal(await finish.count(), 0)
  assert.ok(await slider('Marbling').isDisabled(), 'B, C and D are the same pigment or closed')
  await button('Reset blend').click()
  assert.equal(await get('mixDoseD'), 0)
  assert.equal(await get('mixDoseC'), 0)
  assert.equal(await get('liquidMix'), 0)
  await picker.selectOption('Maple cream')
  await sheet('maple-cream', 390)
  const before = await writes()
  const live = await host.evaluate(async el => {
    const scene = el.settings
    const panel = el.shadowRoot.querySelector('liquid-mixer')
    const surface = panel.shadowRoot.querySelector('pour-response')
    const curve = surface.shadowRoot.querySelector('.line')
    const path = curve.getAttribute('d')
    const read = async patch => {
      el.settings = { ...scene, ...patch }
      await el.updateComplete
      await panel.updateComplete
      await surface.updateComplete
      return [surface.shadowRoot.querySelector('.profile h3 b').textContent,
        surface.shadowRoot.querySelectorAll('dd')[1].textContent, !!surface.shadowRoot.querySelector('.motion')]
    }
    const frozen = await read({ freeze: 100 })
    const dry = await read({ flow: 0 })
    await read({ mixDoseC: 125, mixDoseD: 68, mixBias: 2, mixDrag: -2 })
    const volume = panel.shadowRoot.querySelector('pour-scope').shadowRoot.querySelector('.caption b').textContent
    const changed = curve.getAttribute('d') !== path
    const retained = curve.isConnected
    el.settings = scene
    return { frozen, dry, volume, changed, retained }
  })
  assert.deepEqual(live, {
    frozen: ['Frozen', '—', false], dry: ['No flow', '—', false],
    volume: '293.0 mL', changed: true, retained: true,
  })
  assert.equal(await writes(), before)
  assert.equal(await get('mixDoseC'), 55)
  assert.equal(await get('mixDoseD'), 75)
  await picker.selectOption('Ember glass')
  for (const width of [245, 366, 390, 768, 900]) await sheet('ember-glass', width)
  assert.equal(await choice('Liquid B').inputValue(), 'Liquid metal')
  assert.equal(await choice('Liquid B').locator('option:checked').textContent(), 'Mercury')
  assert.equal(await get('audioPad'), 31)
  assert.deepEqual(await get('routes'), { wind: 2 })
  await checkGate(page, host, panel, caption, probe, graph)

  // Hold the authored recipe fixed as only secondary material controls
  // move. The probe, curve, and closed-inlet label follow the live frame.
  const material = async patch => {
    await host.evaluate((el, patch) => { el.settings = { ...el.settings, ...patch } }, patch)
    await frame()
    const readings = await face.locator('pour-scope dd').allTextContents()
    const probe = await metrics()
    return {
      viscosity: readings[0], tension: readings[2], closed: (await amount())[2],
      curve: await panel.locator('.response .line').getAttribute('d'), re: probe[4], we: probe[5],
    }
  }
  const edits = await writes()
  try {
    const hot = await material({
      liquidB: 'Magma', liquidMix: 100, liquidC: 'Magma', mixDoseC: 0, liquidD: 'Liquid metal', mixDoseD: 100,
      mixDrag: 0, mixSurface: 0, mixBias: 0, magmaViscosity: 18000, metalTension: 485,
    })
    const thin = await material({ magmaViscosity: 600 })
    assert.equal(thin.viscosity, '30.00 mPa·s')
    assert.equal(thin.closed, 'Closed600 mPa·s')
    assert.notEqual(thin.curve, hot.curve)
    assert.notEqual(thin.re, hot.re)
    const soft = await material({ metalTension: 150 })
    assert.equal(soft.tension, '250.0 mN/m')
    assert.notEqual(soft.we, thin.we)
    assert.equal(soft.curve, thin.curve)
    assert.equal(await writes(), edits)
  } finally {
    await host.evaluate(el => { el.settings = el.base })
    await frame()
  }
}

// The gate travels between authored edits. Hold the editor settings,
// animation clock and focused control in place while the reservoir advances.
async function checkGate(page, host, panel, caption, probe, graph) {
  const status = panel.locator('.profile h3 b')
  const advance = async (gate, ticks = 1) => {
    const flow = await host.evaluate((el, [gate, ticks]) => {
      const target = { ...el.settings, worksGate: gate }
      for (let i = 0; i < ticks; i++) el.sim.advance(.1, target)
      return el.sim.works.release
    }, [gate, ticks])
    await status.filter({ hasText: flow ? `${flow.toFixed(2)} m³/s` : 'No flow' }).waitFor()
    await caption.filter({ hasText: flow ? '500 mL capacity' : 'Still sample' }).waitFor()
    assert.equal(await probe.isEnabled(), !!flow)
    assert.equal(await panel.locator('.motion').count(), flow ? 1 : 0)
  }
  await host.evaluate(el => {
    const { defaults, Simulation, liveSettings } = window.model
    el.sim = new Simulation()
    const s = { ...defaults, routes: {}, worksEnabled: true, worksSpill: 0, worksGate: 0 }
    el.sim.advance(.1, s)
    el.settings = liveSettings(s, el.sim)
  })
  try {
    await advance(0)
    await graph.focus()
    const field = await graph.elementHandle()
    await advance(1)
    const core = panel.locator('.core')
    const narrow = await core.getAttribute('d')
    await advance(1)
    assert.notEqual(await core.getAttribute('d'), narrow)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await advance(1)
    await advance(0, 4)
    assert.equal(await status.textContent(), 'No flow')
    await advance(1)
    assert.equal(await field.evaluate(input => input.isConnected && input.matches(':focus')), true)
    await field.dispose()
    await host.evaluate(el => { el.settings = { ...el.settings, worksEnabled: false } })
    await status.filter({ hasText: '10.50 m³/s' }).waitFor()
  } finally {
    await host.evaluate(el => {
      el.settings = el.base
      delete el.sim
    })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
}
