import assert from 'node:assert/strict'

export async function checkBeaker({
  page, host, face, frame, sheet, get, writes, exact, picker, slider, button, choice, photo, finish,
}) {
  const share = slider('Final B share')
  const scope = face.locator('pour-scope')
  const caption = scope.locator('.caption')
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
  assert.equal(await share.getAttribute('aria-valuetext'), '45.0% of the base, 20.5% of the batch')
  assert.deepEqual(await amount(), ['55.0 mL25.0%', '45.0 mL20.5%', '35.0 mL15.9%', '85.0 mL38.6%'])
  for (const letter of ['C', 'D']) {
    assert.equal(await choice('Liquid ' + letter).locator('option[style]').count(), 17)
  }
  await drag(share, [.3, .6], [.5, .6])
  assert.ok(Math.abs(await get('liquidMix') - 50) < .6)
  assert.equal(await get('mixDoseC'), 35)
  assert.equal(await get('mixDoseD'), 85)
  await slider('Liquid B share').press('End')
  assert.equal(await get('liquidMix'), 100)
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
  const preview = async patch => {
    await host.evaluate((el, patch) => { el.settings = { ...el.base, ...patch } }, patch)
    await frame()
  }
  await preview({ freeze: 100 })
  assert.match(await caption.innerText(), /Still sample/)
  await preview({ flow: 0 })
  assert.match(await caption.innerText(), /Still sample/)
  await preview({ mixDoseC: 125, mixDoseD: 68, mixBias: 2, mixDrag: -2 })
  assert.match(await caption.innerText(), /293\.0 mL/)
  await preview({})
  assert.equal(await writes(), before)
  assert.equal(await get('mixDoseC'), 55)
  assert.equal(await get('mixDoseD'), 75)
  await picker.selectOption('Ember glass')
  for (const width of [245, 366, 390, 768, 900]) await sheet('ember-glass', width)
  assert.equal(await choice('Liquid B').inputValue(), 'Liquid metal')
  assert.equal(await choice('Liquid B').locator('option:checked').textContent(), 'Mercury')
  assert.equal(await get('audioPad'), 31)
  assert.deepEqual(await get('routes'), { wind: 2 })
  await checkGate(page, host, scope, share)

  // The beaker and closed-inlet label track secondary material controls.
  const material = async patch => {
    await host.evaluate((el, patch) => { el.settings = { ...el.settings, ...patch } }, patch)
    await frame()
    const readings = await scope.locator('dd').allTextContents()
    return { viscosity: readings[0], tension: readings[2], closed: (await amount())[2] }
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
    assert.notEqual(thin.viscosity, hot.viscosity)
    const soft = await material({ metalTension: 150 })
    assert.equal(soft.tension, '250.0 mN/m')
    assert.notEqual(soft.tension, thin.tension)
    assert.equal(soft.viscosity, thin.viscosity)
    assert.equal(await writes(), edits)
  } finally {
    await host.evaluate(el => { el.settings = el.base })
    await frame()
  }
}

// The gate travels between authored edits. Hold the editor settings,
// animation clock and focused control in place while the reservoir advances.
async function checkGate(page, host, scope, share) {
  const caption = scope.locator('.caption')
  const glass = await scope.elementHandle()
  const advance = async (gate, ticks = 1) => {
    const flow = await host.evaluate((el, [gate, ticks]) => {
      const target = { ...el.settings, worksGate: gate }
      for (let i = 0; i < ticks; i++) el.sim.advance(.1, target)
      return el.sim.works.release
    }, [gate, ticks])
    await page.waitForFunction(([node, flow]) => node.model.flow === flow, [glass, flow])
    await caption.filter({ hasText: flow ? '500 mL capacity' : 'Still sample' }).waitFor()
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
    await share.focus()
    await advance(1)
    const narrow = await scope.evaluate(el => el.model.section.depth)
    await advance(1)
    assert.notEqual(await scope.evaluate(el => el.model.section.depth), narrow)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await advance(1)
    await advance(0, 4)
    await advance(1)
    assert.ok(await share.evaluate(input => input.matches(':focus')))
    await host.evaluate(el => { el.settings = { ...el.settings, worksEnabled: false } })
    await page.waitForFunction(node => node.model.flow === 10.5, glass)
  } finally {
    await glass.dispose()
    await host.evaluate(el => {
      el.settings = el.base
      delete el.sim
    })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  }
}
