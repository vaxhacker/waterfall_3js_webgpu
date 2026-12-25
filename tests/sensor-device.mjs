import assert from 'node:assert/strict'

async function mount(page) {
  await page.evaluate(() => {
    const { Simulation, defaults, Sidechain, modulate, applyPatch, palette, updateWindowStyle } = window.model
    const stage = document.createElement('instrument-view')
    const sim = new Simulation()
    const state = {
      writes: [], attempts: 0, sim, owner: {},
      settings: {
        ...defaults, weather: 'Rain', rain: 42, wind: 1.1, pulse: 65, sceneThreshold: -10, riverEnabled: true,
        routes: { spray: 1 }, routeAmounts: { spray: { 1: -0.12 } },
      },
    }
    const c = new Sidechain(() => { state.attempts++; return undefined }, () => state.settings)
    window.survey = state
    state.chain = c
    stage.style.cssText = 'width:min(890px,100vw - 10px);position:absolute;left:5px;top:5px;z-index:9999;display:block'
    stage.app = 'sensor'
    stage.standalone = true
    stage.owner = state.owner
    stage.playing = true
    stage.audible = false
    stage.addEventListener('get-chain', ({detail}) => detail(c))
    const refresh = () => {
      stage.base = state.settings
      stage.settings = modulate(state.settings, sim.signalTime, c)
    }
    stage.addEventListener('tune', ({detail}) => {
      state.writes.push(detail)
      state.settings = applyPatch(state.settings, detail)
      refresh()
    })
    updateWindowStyle(stage.style, { ...state.settings, theme: 'Lagoon', ...palette('Lagoon') })
    const step = () => {
      c.syncWater(sim,state.settings)
      if (stage.playing) sim.advance(.08,state.settings)
      refresh()
    }
    stage.id = 'sensor-test'
    step()
    document.body.append(stage)
    state.timer = setInterval(step, 80)
  })
  await page.waitForFunction(() => window.survey.chain.sensorReading(0)?.level > 0)
}

const device = page => page.locator('#sensor-test sensor-studio')
const button = (page, name) => device(page).getByRole('button', {name, exact:true})
const remove = page => page.locator('#sensor-test').evaluate(el => { clearInterval(window.survey.timer); el.remove() })
async function measure(page, name) {
  const panel = device(page)
  await panel.screenshot({path:'.cache/sensor-' + name + '.png'})
  const result = await panel.evaluate(el => {
    const rows = [...el.shadowRoot.querySelector('sensor-screen').shadowRoot.querySelectorAll('.channel')]
    return {
      width: el.clientWidth,
      height: el.clientHeight,
      overflow: Math.max(0,el.scrollWidth - el.clientWidth),
      minRow: Math.min(...rows.map(r => r.offsetHeight)),
      clipped: rows.filter(r => r.scrollWidth > r.clientWidth + 1).map(r => r.ariaLabel),
    }
  })
  assert.ok(result.overflow <= 1 && result.minRow >= 34 && !result.clipped.length, name + JSON.stringify(result))
  return [result.width, result.height]
}

export async function checkSensor(page, browser, source) {
  const prior = page.viewportSize()
  await page.setViewportSize({width:1100,height:1000})
  const sizes = {}
  await mount(page)
  const panel = page.locator('#sensor-test')
  const ui = device(page)
  const tab = name => ui.getByRole('tab', {name, exact:true}).click()
  const hit = name => button(page,name).press('Enter')
  const route = () => page.evaluate(() => {
    const s = window.survey.settings
    return [s.routes.spray, s.chainLanes.spray, s.routeAmounts.spray]
  })
  try {
    const matrix = ui.locator('sensor-screen')
    assert.equal(await matrix.locator('.channel').count(),10)
    assert.equal(await matrix.locator('[role=meter]').count(),20)
    await page.waitForFunction(() => {
      const device = document.querySelector('#sensor-test').shadowRoot.querySelector('sensor-studio')
      const scope = device.shadowRoot.querySelector('sensor-screen')
      return (scope.shadowRoot.querySelector('path.out')?.getAttribute('d')?.split('L').length ?? 0) >= 18
    })
    sizes.signals = await measure(page,'home')
    await tab('Water pickup')
    sizes.water = await measure(page,'water')
    await tab('Contacts')
    sizes.contacts = await measure(page,'contacts')
    assert.equal(await button(page,'Apply Impact preset').count(),0)
    await page.mouse.move(1,1)
    await hit('Pattern')
    await matrix.getByText('Wet patterns off').waitFor()
    await hit('Rain')
    await hit('Trigger')
    await hit('Map Rain trigger')
    const selector = ui.getByLabel('Target',{exact:true})
    await selector.selectOption('spray')
    const lane = ui.getByLabel('Sidechain source · Spray',{exact:true})
    assert.equal(await lane.inputValue(),'14')
    await hit('Wind')
    assert.equal(await lane.inputValue(),'15')
    await hit('Rain')
    assert.equal(await lane.inputValue(),'14')
    assert.deepEqual(await page.evaluate(() => [window.survey.writes.length, window.survey.attempts, window.survey.chain.mode]),[0,0,undefined])
    await hit('Add Spray connection')
    assert.deepEqual(await route(),[17,14,{1:-0.12,16:0.4}])
    assert.equal(await matrix.locator('[data-linked]').count(),1)
    await hit('Edit Spray connection')
    await hit('Wind')
    assert.equal(await lane.inputValue(),'14')
    const amount = ui.getByLabel('Sidechain amount · Spray',{exact:true})
    await amount.press('ArrowRight')
    assert.deepEqual(await route(),[17,14,{1:-0.12,16:0.41}])
    await amount.press('Escape')
    await hit('Undo Edit Spray')
    await hit('Undo Add Spray')
    assert.deepEqual(await route(),[1,undefined,{1:-0.12}])
    await hit('Redo Add Spray')
    await hit('Rain')
    // Drive a physical detector, including the short pulse readout, before
    // checking that pausing releases the extra monitoring bank.
    await page.waitForFunction(() => !!window.survey.chain.scene?.channels[3])
    await page.evaluate(() => window.survey.chain.impact(window.survey.settings,'senseRain',1,0,0))
    await page.waitForFunction(() => window.survey.chain.scene.channels[3].count > 0)
    await matrix.getByText(/[1-9]\d* hits?/).waitFor()
    sizes.routed = await measure(page,'linked')
    const destination = ui.locator('[data-edit="spray"]')
    assert.match(await destination.innerText(), /Rain trigger/)
    assert.match(await destination.innerText(), /\+40%/)
    assert.match(await ui.locator('.sensor-route .action').innerText(), /s ago/)
    await panel.evaluate(el => { el.owner = {}; el.playing = false })
    assert.ok(await button(page,'Undo').isDisabled())
    await matrix.getByText('Held').waitFor()
    await page.waitForFunction(() => !window.survey.chain.sensorReading(0))
    await panel.evaluate(el => { el.owner = window.survey.owner; el.playing = true })
    await hit('Undo Add Spray')
    await page.waitForFunction(() => window.survey.chain.sensorReading(0)?.level > 0)
    for (const width of [670,390,250]) {
      await panel.evaluate((el,w) => el.style.width = w + 'px',width)
      sizes[width] = await measure(page,'narrow-' + width)
    }
    assert.deepEqual(await page.evaluate(() => [window.survey.attempts, window.survey.chain.mode]),[0,undefined])
    await panel.evaluate(el => { el.style.width = '890px' })
    const original = await route()
    await tab('Synesthesia')
    assert.equal(await matrix.locator('.channel').count(), 5)
    assert.equal(await matrix.locator('[role=meter]').count(), 10)
    await hit('Hue')
    await hit('Trigger')
    await hit('Map Hue trigger')
    const destinations = await selector.locator('option').evaluateAll(options => options.map(option => option.value))
    assert.ok(destinations.includes('audioEcho') && destinations.includes('spray'))
    assert.ok(!destinations.includes('audioSynth') && !destinations.includes('macro1'))
    await selector.selectOption('spray')
    assert.equal(await lane.inputValue(), '43')
    await amount.press('End')
    assert.deepEqual(await route(), original)
    await hit('Add Spray connection')
    assert.deepEqual(await route(), [17, 43, { 1: -0.12, 16: 1 }])
    await hit('Edit Spray connection')
    await lane.selectOption({ label: 'Light level' })
    assert.deepEqual(await route(), [17, 33, { 1: -0.12, 16: 1 }])
    sizes.colors = await measure(page, 'synesthesia')
    await hit('Undo Edit Spray')
    await hit('Undo Add Spray')
    assert.deepEqual(await route(), original)
    await tab('Signals')
    assert.equal(await matrix.locator('.channel').count(), 10)
    assert.equal(await page.evaluate(() => window.survey.attempts), 0)
    const threshold = matrix.getByRole('slider', { name: 'Graph trigger threshold' })
    await threshold.press('ArrowUp')
    assert.equal(await page.evaluate(() => window.survey.settings.sceneThreshold), -9.9)
    await page.evaluate(() => { window.survey.beforeScore = window.survey.settings })
    for (const [name, prefix, key, source, owner, amount] of [
      ['Green Counterpoint', 'green', 'audioSynth', 'Pattern trigger', 'Tiny Acid', '+24%'],
      ['The Blue Tributary', 'blue', 'audioSpread', 'Pigment trigger', 'Grains', '+22%'],
    ]) {
      await panel.evaluate((el, name) => {
        const { preset, presets } = window.model
        window.survey.settings = preset(presets.findIndex(p => p.name === name))
        el.base = el.settings = window.survey.settings
        el.owner = {}
      }, name)
      await button(page, 'Map ' + source).waitFor()
      const cell = ui.locator(`[data-edit="${key}"]`)
      await cell.waitFor()
      const reading = await cell.innerText()
      for (const text of [source, owner, amount]) assert.ok(reading.includes(text), reading)
      await page.waitForFunction(() => {
        const view = document.querySelector('#sensor-test').shadowRoot.querySelector('sensor-studio')
        const scope = view.shadowRoot.querySelector('sensor-screen')
        return (scope.shadowRoot.querySelector('path.out')?.getAttribute('d')?.split('L').length ?? 0) >= 10
      })
      sizes[prefix] = await measure(page, prefix)
    }
    await page.evaluate(() => { window.survey.settings = window.survey.beforeScore })
  } finally {
    await remove(page)
    await page.setViewportSize(prior)
    await page.mouse.move(1,1)
  }
  await page.evaluate(() => window.survey.chain.syncWater(window.survey.sim,window.survey.settings))
  assert.equal(await page.evaluate(() => !!window.survey.sim.waterInput),false)
  const phone = await browser.newPage({ viewport:{width:375,height:680}, deviceScaleFactor:2, hasTouch:true, reducedMotion:'reduce' })
  const errors = []
  phone.setDefaultTimeout(5000)
  phone.on('pageerror', error => errors.push(error.message))
  try {
    await phone.setContent('')
    await phone.addScriptTag({content:source})
    await mount(phone)
    await button(phone,'Impact').tap()
    await button(phone,'Trigger').tap()
    const map = button(phone,'Map Impact trigger')
    assert.ok((await map.boundingBox()).y < 640)
    sizes.touch = await measure(phone,'phone-2x')
    await map.tap()
    await device(phone).getByLabel('Target',{exact:true}).selectOption('flow')
    await button(phone,'Add Flow rate connection').tap()
    assert.equal(await phone.evaluate(() => window.survey.settings.chainLanes.flow),12)
    await device(phone).getByRole('tab', { name: 'Synesthesia' }).tap()
    await button(phone, 'Change').tap()
    await button(phone, 'Level').tap()
    await button(phone, 'Map Change level').tap()
    await device(phone).getByLabel('Target', { exact:true }).selectOption('spray')
    sizes.pictureTouch = await measure(phone, 'synesthesia-phone')
    await button(phone, 'Add Spray connection').tap()
    assert.deepEqual(await phone.evaluate(() => window.survey.settings.chainLanes), { flow: 12, spray: 41 })
    assert.deepEqual(errors,[])
  } finally {
    await phone.close()
  }
  console.log('Sens0R monitor, independent triggers, A/B history, keyboard and touch',sizes)
}
