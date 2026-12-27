import { checkRouteDisplay } from './route-display.mjs'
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
      if (state.frame) {
        c.previewPicture?.receive(state.frame, state.settings)
        c.scene?.picture?.receive(state.frame, state.settings)
      }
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

// Put gray, green and blue under known cells. The panel should pick from its
// displayed image, even if a new picture arrives before the click.
async function feedPicture(page) {
  await page.evaluate(() => {
    const bytes = new Uint8Array(64*36*4)
    for (let i = 0; i < 64*36; i++) {
      const x = i % 64
      bytes.set(x < 16 ? [70,70,70,255] : x < 32 ? [0,255,0,255] : [0,0,255,255], i*4)
    }
    window.survey.frame = bytes
  })
}

async function checkSampling(page) {
  const ui = device(page)
  const pick = button(page, 'Pick hue')
  const image = button(page, 'Sample area')
  const position = () => page.evaluate(() => {
    const s = window.survey.settings
    return [s.pictureX, s.pictureY, s.pictureSize, s.pictureHue]
  })
  await feedPicture(page)
  await ui.locator('picture-sampler canvas').waitFor()
  assert.equal(await button(page, 'Connect Water').count(), 0)
  const box = await image.boundingBox()
  const cell = x => ({ x: Math.round(x * box.width), y: Math.round(.5 * box.height) })
  await image.click({ position: cell(.37) })
  const green = await position()
  assert.ok(Math.abs(green[0] - 37) < 1 && green[2] === 25)
  await pick.click()
  await image.click({ position: cell(.1) })
  await ui.getByText('Gray has no hue. Pick a color.').waitFor()
  assert.deepEqual(await position(), green)
  await page.evaluate(() => window.survey.frame.fill(0))
  await page.waitForFunction(() => window.survey.chain.previewPicture.image[3] === 0)
  await image.click({ position: cell(.37) })
  assert.deepEqual(await position(), [...green.slice(0, 3), 120])
  assert.equal(await button(page, 'Hue').getAttribute('aria-pressed'), 'true')
  await feedPicture(page)
  const canvas = await ui.locator('picture-sampler canvas').elementHandle()
  await page.waitForFunction(el => el.getContext('2d').getImageData(60, 5, 1, 1).data[2] === 255, canvas)
  await pick.press('Enter')
  await image.press('Escape')
  assert.equal(await pick.getAttribute('aria-pressed'), 'false')
  await pick.press('Enter')
  await image.press('Enter')
  assert.equal((await position())[3], 120)
  await button(page, 'Full frame').click()
  assert.deepEqual(await position(), [50, 50, 100, 120])
  await image.press('ArrowLeft')
  assert.ok((await position())[0] < 50)
  const start = await position()
  const rect = await image.boundingBox()
  await page.mouse.move(rect.x + .55 * rect.width, rect.y + .5 * rect.height)
  await page.mouse.down()
  await page.mouse.move(rect.x + .8 * rect.width, rect.y + .3 * rect.height, { steps: 5 })
  await page.mouse.up()
  assert.ok((await position())[0] > 78)
  await image.press('Control+z')
  assert.deepEqual(await position(), start)
  await button(page, 'Light').click()
  await button(page, 'Level').click()
  await button(page, 'Preview Duck low roar').click()
  const amount = ui.getByLabel('Sidechain amount · Low roar', { exact: true })
  assert.equal(await amount.inputValue(), '-40')
  assert.equal(await page.evaluate(() => window.survey.settings.routes.audioRoar), undefined)
  await amount.press('Escape')
  await button(page, 'Preview Raise dotted echo').click()
  await button(page, 'Add Dotted echo connection').click()
  await page.waitForFunction(() => {
    const {settings, chain} = window.survey
    return settings.chainLanes.audioEcho === 33 && window.model.modulate(settings, 0, chain).audioEcho > settings.audioEcho
  })
  await button(page, 'Remove Dotted echo connection').click()
  assert.deepEqual(await page.evaluate(() => {
    const {settings:s, attempts, chain} = window.survey
    return [s.routes.audioEcho, attempts, chain.mode, s.audioSynth, s.audioTempo]
  }), [undefined, 0, undefined, ...await page.evaluate(() => [window.model.defaults.audioSynth,window.model.defaults.audioTempo])])
}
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

export async function checkRoutingMatrix(page) {
  const prior = page.viewportSize()
  await page.setViewportSize({ width: 960, height: 860 })
  await mount(page)
  const ui = device(page)
  const targets = ui.locator('input-targets[matrix]')
  const source = targets.getByLabel('Matrix source')
  const target = targets.getByLabel('Target', {exact:true})
  const row = key => targets.locator('.connection').filter({has:page.locator('[data-edit="' + key + '"]')})
  const snapshot = () => page.evaluate(() => {
    const {routes, routeAmounts, chainLanes, routeRanges} = window.survey.settings
    return {routes, routeAmounts, chainLanes, routeRanges}
  })
  const add = async key => {
    const lane = await source.inputValue()
    await button(page,'Add target').click()
    await target.selectOption(key)
    assert.equal(await targets.locator('sidechain-fields select').inputValue(), lane)
    assert.equal((await snapshot()).routes[key] & 16, 0)
    await targets.getByRole('button',{ name:/^Add .* connection$/ }).click()
    await row(key).waitFor()
    assert.equal((await snapshot()).chainLanes[key] ?? 0, Number(lane))
    assert.equal(await source.inputValue(),lane)
  }
  try {
    await ui.getByRole('tab', {name:'Matrix'}).click()
    await source.selectOption({label:'Wind level'})
    await add('spray')
    await add('mist')
    assert.equal((await snapshot()).routes.spray,17)
    await row('spray').getByRole('slider').press('Home')
    const before = await snapshot()
    assert.deepEqual(before.routeAmounts.spray,{1:-.12,16:-1})
    const exact = row('mist').getByRole('button',{name:/^Type /})
    const number = row('mist').getByRole('spinbutton')
    await exact.click()
    await number.fill('21.5')
    await number.press('Escape')
    assert.deepEqual(await snapshot(),before)
    await exact.click()
    await number.fill('21.5')
    await number.press('Enter')
    assert.equal((await snapshot()).routeAmounts.mist[16],.215)
    await source.selectOption({label:'Impact trigger'})
    await button(page,'Add target').click()
    assert.ok(await target.locator('[value=spray]').isDisabled())
    await targets.getByRole('button',{name:/Back to targets/}).click()
    await add('flow')
    await source.selectOption({label:'Hue trigger'})
    await button(page,'Add target').click()
    assert.equal(await target.locator('[value=audioSynth]').count(),0)
    await targets.getByRole('button',{name:/Back to targets/}).click()
    await add('audioRoar')
    for (const [label,key] of [['Grain burst','ripple'],['Grain pitch','bloom'],['Combined','audioSynth']]) {
      await source.selectOption({label})
      await add(key)
    }
    assert.equal(await targets.locator('.connection').count(),7)
    assert.equal(await targets.locator('.connection meter').count(),4)
    await page.locator('#sensor-test').screenshot({path:'.cache/modulation-matrix.png'})
    await page.setViewportSize({width:320,height:740})
    for (const item of [targets, row('spray'), row('spray').locator('route-amount')])
      assert.ok(await item.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await page.locator('#sensor-test').screenshot({path:'.cache/modulation-phone.png'})
    // A narrow preview must leave space for the destination name and
    // discard the range without touching the scene.
    const linked = await snapshot()
    await page.setViewportSize({ width: 278, height: 740 })
    await button(page, 'Add target').click()
    await target.selectOption('audioPad')
    const preview = targets.locator('section.route-panel')
    await preview.getByRole('checkbox', { name: /Map range/ }).check()
    await preview.locator('summary').click()
    const heading = preview.locator('.route-title strong')
    assert.ok((await heading.boundingBox()).width >= 90)
    await checkRouteDisplay(preview, '+40%')
    await targets.getByRole('button',{name:/Back to targets/}).click()
    assert.deepEqual(await snapshot(), linked)
    await page.setViewportSize({width:320,height:740})
    await row('spray').getByRole('button',{name:/Remove/}).click()
    assert.equal((await snapshot()).routes.spray,1)
    await button(page,'Undo Remove Spray').click()
    assert.equal((await snapshot()).routes.spray,17)
    assert.deepEqual((await snapshot()).routeAmounts.spray,before.routeAmounts.spray)
    assert.equal(await page.evaluate(() => window.survey.attempts),0)
  } finally {
    await remove(page)
    await page.setViewportSize(prior)
  }
}

export async function checkSensor(page, browser, source) {
  await checkRoutingMatrix(page)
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
    for (const key of ['audioResponse','audioWaterTone','audioWaterMuteLevel','audioWaterMuteTone'])
      assert.ok(await ui.evaluate((el, field) => el.reveal(field), key), key)
    const pickup = name => ui.getByRole('slider', { name: name + ' response amount', exact: true })
    assert.equal(await pickup('Water tone').inputValue(), await pickup('Mix volume').inputValue())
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
    await tab('Synesthesia')
    assert.equal(await lane.count(), 0)
    assert.equal(await ui.locator('[data-edit="spray"]').count(), 0)
    await hit('Map Light level')
    assert.ok(await selector.locator('option[value=spray]').isDisabled())
    assert.deepEqual(await route(), [17,14,{1:-0.12,16:0.4}])
    await tab('Signals')
    assert.equal(await selector.count(), 0)
    await hit('Edit Spray connection')
    const amount = ui.getByLabel('Sidechain amount · Spray',{exact:true})
    await amount.press('ArrowRight')
    assert.deepEqual(await route(),[17,14,{1:-0.12,16:0.41}])
    await amount.press('Escape')
    await hit('Undo Edit Spray')
    await hit('Undo Add Spray')
    assert.deepEqual(await route(),[1,undefined,{1:-0.12}])
    await hit('Redo Add Spray')
    await tab('Water pickup')
    const inherited = await pickup('Water tone').inputValue()
    await pickup('Mix volume').press('Home')
    assert.equal(await pickup('Water tone').inputValue(), inherited)
    await pickup('Water tone').press('ArrowLeft')
    assert.equal(await pickup('Mix volume').inputValue(), '0')
    await hit('Mix volume response')
    const response = () => page.evaluate(() => {
      const { audioResponse, audioWaterTone, audioWaterMuteLevel, audioWaterMuteTone } = window.survey.settings
      return [audioResponse, audioWaterTone, audioWaterMuteLevel, audioWaterMuteTone]
    })
    const level = Number(inherited)
    assert.deepEqual(await response(), [0, level - 1, 1, 0])
    // Undo the three water edits before returning to the older Spray connection.
    // The last undo must restore the legacy link, including its sentinel.
    const undo = ui.getByRole('button', { name: /^Undo / })
    await undo.press('Enter')
    assert.deepEqual(await response(), [0, level - 1, 0, 0])
    await undo.press('Enter')
    assert.deepEqual(await response(), [0, level, 0, 0])
    await undo.press('Enter')
    assert.deepEqual(await response(), [level, -1, 0, 0])
    await tab('Signals')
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
    await checkSampling(page)
    await hit('Hue')
    await hit('Trigger')
    await hit('Map Hue trigger')
    const destinations = await selector.locator('option').evaluateAll(options => options.map(option => option.value))
    assert.ok(destinations.includes('audioEcho') && destinations.includes('spray'))
    assert.ok(!destinations.includes('audioSynth') && !destinations.includes('macro1'))
    await selector.selectOption('spray')
    assert.equal(await lane.inputValue(), '43')
    assert.equal(await lane.locator('option').count(), 10)
    assert.equal(await lane.locator('optgroup[label^="Synesthesia"] option').count(), 10)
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
    // A graph gesture moves an Octopus arm and re-anchors a macro. Keep the
    // authored mist separate from the oscillator reading displayed here.
    await panel.evaluate(el => {
      const state = window.survey
      const trim = { key: 'sceneThreshold', at: 50, home: -36, low: -72, high: 0, curve: 1 }
      el.owner = { token: {} }
      el.base = state.settings = { ...state.settings, sceneThreshold: -36, mist: 40, macro1: 50,
        routes: { mist: 1 }, shapeA: 'Square', depthA: 10,
        macroMap: [{ label: 'Trigger', targets: [trim] }],
        octopus: { source: 'sceneThreshold', targets: [{ key: 'mist', at: 50, home: 40, low: 0, high: 120, curve: 1 }] } }
      el.settings = window.model.modulate(state.settings, state.sim.signalTime, state.chain)
    })
    await button(page, 'Undo').waitFor()
    const trigger = () => page.evaluate(() => {
      const s = window.survey.settings
      return [s.sceneThreshold, s.mist, s.macroMap[0].targets[0].home]
    })
    await threshold.press('End')
    assert.deepEqual(await trigger(), [0, 120, 0])
    await ui.getByRole('button', { name: /^Undo / }).click()
    assert.deepEqual(await trigger(), [-36, 40, -36])
    await ui.getByRole('button', { name: /^Redo / }).click()
    assert.deepEqual(await trigger(), [0, 120, 0])
    // The same slot can be re-used for a fresh visit.
    await ui.evaluate(el => { el.owner.token = {}; el.requestUpdate() })
    assert.ok(await button(page, 'Undo').isDisabled())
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
      await cell.press('Enter')
      await ui.evaluate(el => el.openPicture(43))
      assert.equal(await cell.count(), 0)
      assert.equal(await ui.locator('sidechain-fields').count(), 0)
      await button(page, 'Map Hue trigger').waitFor()
      await tab('Signals')
      await button(page, 'Map ' + source).waitFor()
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
  phone.setDefaultTimeout(process.argv.includes('--background') ? 25000 : 5000)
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
    await feedPicture(phone)
    await device(phone).locator('picture-sampler').scrollIntoViewIfNeeded()
    await device(phone).locator('picture-sampler canvas').waitFor()
    await button(phone,'Pick hue').tap()
    const image = button(phone, 'Sample area')
    const box = await image.boundingBox()
    await image.tap({ position: { x: box.width * .75, y: box.height * .5 } })
    assert.equal(await phone.evaluate(() => window.survey.settings.pictureHue), 240)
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
