import { checkRouteDisplay } from './route-display.mjs'
import { changeSource, mapDestination } from './sidechain-browser.mjs'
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
      if (stage.playing && !state.holdFrame) sim.advance(.08,state.settings)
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
  const positionAndHue = ui.locator('summary').filter({hasText:'Position and hue'})
  await positionAndHue.click()
  await ui.getByRole('slider',{name:'Hue to follow'}).waitFor()
  await positionAndHue.click()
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
  const destination = await mapDestination(ui, 'audioEcho')
  await button(page, 'Map Light level').click()
  assert.equal(await destination.getAttribute('data-lane'), '33')
  assert.equal(await page.evaluate(() => window.survey.settings.routes.audioEcho), undefined)
  await destination.click()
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
    const rows = [...(el.shadowRoot.querySelector('sensor-screen')?.shadowRoot.querySelectorAll('.channel') ?? [])]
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
  const sources = targets.locator('.matrix-case > route-sources')
  const choose = async (bank, lane, mode) => {
    if (!await sources.count()) await button(page,'Choose reading').click()
    await sources.getByRole('button', { name: bank, exact: true }).click()
    if (mode) await sources.getByRole('button', { name: mode, exact: true }).click()
    await sources.locator(`[data-lane="${lane}"]`).click()
  }
  const row = key => targets.locator('.connection').filter({has:page.locator('[data-edit="' + key + '"]')})
  const snapshot = () => page.evaluate(() => {
    const {routes, routeAmounts, chainLanes, routeRanges} = window.survey.settings
    return {routes, routeAmounts, chainLanes, routeRanges}
  })
  const add = async (key, lane, keepOpen = false) => {
    const before = await snapshot()
    const target = await mapDestination(ui, key)
    await targets.locator('#add').click()
    assert.equal(await target.getAttribute('data-lane'), String(lane))
    assert.deepEqual(await snapshot(), before)
    await target.click()
    await targets.locator('.detail [data-edit="' + key + '"]').waitFor()
    assert.equal((await snapshot()).chainLanes[key] ?? 0, lane)
    assert.equal(await sources.count(),0)
    assert.equal(await targets.locator('.connections,.matrix-head').count(),0)
    if (!keepOpen) {
      await targets.locator('.detail-head [data-edit]').click()
      assert.equal(await targets.locator('#add').getAttribute('aria-label'), 'Map ' + (await row(key).locator('.source b').innerText()).trim())
    }
  }
  try {
    await ui.getByRole('tab', {name:'Matrix'}).click()
    assert.equal(await targets.count(), 1)
    assert.equal(await targets.locator('select, input[type=search]').count(), 0)
    assert.equal(await sources.getByRole('button',{name:'Scene',exact:true}).getAttribute('aria-pressed'),'true')
    assert.equal(await sources.getByRole('button',{name:'Input',exact:true}).count(),0)
    assert.equal(await button(page,'Connect Water').count(),0)
    await choose('Scene', 8, 'Level')
    assert.equal(await sources.locator('[data-lane="8"]').getAttribute('aria-pressed'),'true')
    await page.mouse.move(1,1)
    await ui.screenshot({path:'.cache/sc-choices.png'})
    await add('spray', 8, true)
    // The narrow matrix keeps a single amount alongside the expanded range.
    const linked = await snapshot()
    await page.setViewportSize({ width: 278, height: 740 })
    const edit = button(page, 'Edit Spray connection')
    assert.equal(await targets.locator('.detail-head [data-edit]').getAttribute('aria-expanded'), 'true')
    const fields = targets.locator('sidechain-fields')
    assert.equal(await targets.locator('route-amount').count(), 1)
    const info = fields.locator('.source-info')
    assert.ok(await info.evaluate(el => el.clientWidth > 130 && el.scrollHeight <= el.clientHeight + 1))
    const envelope = fields.locator('summary').filter({ hasText: 'Envelope' })
    await envelope.click()
    const attack = fields.getByRole('slider', { name: 'Follower attack' })
    const originalAttack = Number(await attack.inputValue())
    await attack.press('ArrowRight')
    assert.equal(await page.evaluate(() => window.survey.settings.sceneAttack), originalAttack + 1)
    assert.deepEqual(await snapshot(), linked)
    await attack.press('Control+z')
    assert.equal(await page.evaluate(() => window.survey.settings.sceneAttack), originalAttack)
    await envelope.click()
    await fields.getByRole('checkbox', { name: /Map range/ }).check()
    await fields.locator('route-range summary').click()
    await checkRouteDisplay(targets.locator('.matrix-case'), '+40%')
    await fields.locator('route-range summary').press('Escape')
    assert.ok(await edit.evaluate(el => el.matches(':focus')))
    assert.equal(await fields.count(), 0)
    await button(page, 'Undo Edit Spray').click()
    assert.deepEqual(await snapshot(), linked)
    await page.setViewportSize({ width: 960, height: 860 })
    await add('mist', 8)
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
    await choose('Scene', 12, 'Trigger')
    await add('flow', 12)
    await choose('Synesthesia', 43, 'Trigger')
    await add('audioRoar', 43)
    for (const [bank, lane, key, mode] of [['Drums & grains',22,'ripple'],['Drums & grains',23,'bloom'],['Scene',8,'audioSynth','Level']]) {
      await choose(bank, lane, mode)
      await add(key, lane, key === 'audioSynth')
    }
    await fields.getByRole('button', { name: 'Change source' }).click()
    assert.equal(await fields.getByRole('button', { name: 'Synesthesia' }).count(),0)
    await page.keyboard.press('Escape')
    assert.equal(await targets.locator('.connection').count(),7)
    assert.equal(await targets.locator('.connection route-amount').count(), 7)
    for (const key of ['spray', 'mist', 'flow', 'audioRoar'])
      await row(key).getByRole('meter', { name: 'Envelope level' }).waitFor()
    // Long instrument names, missing icons and number widths all keep the
    // same edges. A centered native button used to drift from row to row.
    const aligned = async selector => {
      const left = await targets.locator(selector).evaluateAll(items => items.map(el => el.getBoundingClientRect().left))
      assert.ok(left.length >= 7 && Math.max(...left)-Math.min(...left) < 1, selector + ' ' + left)
    }
    await aligned('.headings > span:first-child, .connection .source b')
    await aligned('.headings > span:nth-child(2), .connection route-amount')
    await aligned('.dial-head, .connection .destination')
    await aligned('.dial b')
    await aligned('.values strong, .dial-head .values span:last-child')
    // A long live reading such as 17.53 m³/s must keep its unit together.
    assert.ok(await row('flow').locator('.values').evaluate(el =>
      el.scrollHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)) + 1
    ), 'Flow rate units fit one desktop line')
    await targets.locator('.connections').evaluate(el => { el.scrollTop = 0 })
    await page.mouse.move(1,1)
    await page.locator('#sensor-test').screenshot({path:'.cache/modulation-matrix.png'})
    await page.setViewportSize({width:320,height:740})
    for (const item of [targets, row('spray'), row('spray').locator('route-amount')])
      assert.ok(await item.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    await aligned('.dial b')
    await aligned('.connection .values')
    assert.match(await row('spray').locator('[data-edit]').getAttribute('aria-description'), /^Base .* Live /)
    await row('spray').getByText('Live',{exact:true}).waitFor()
    await row('spray').locator('route-amount .legend').waitFor()
    await page.locator('#sensor-test').screenshot({path:'.cache/modulation-phone.png'})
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
    const timing = ui.locator('.timing summary')
    const trim = ui.getByRole('slider',{name:'Scene trim',exact:true})
    assert.equal(await trim.count(),0)
    sizes.signals = await measure(page,'home')
    await timing.click()
    await trim.waitFor()
    await timing.press('Enter')
    assert.equal(await trim.count(),0)
    await tab('Water pickup')
    sizes.water = await measure(page,'water')
    assert.equal(await matrix.count(),0)
    assert.equal(await ui.locator('input-targets #add').count(),0)
    for (const key of ['audioResponse','audioWaterTone','audioWaterMuteLevel','audioWaterMuteTone'])
      assert.ok(await ui.evaluate((el, field) => el.reveal(field), key), key)
    const pickup = name => ui.getByRole('slider', { name: name + ' response amount', exact: true })
    assert.equal(await pickup('Water tone').inputValue(), await pickup('Mix volume').inputValue())
    await tab('Contacts')
    sizes.contacts = await measure(page,'contacts')
    assert.equal(await matrix.count(),0)
    await tab('Signals')
    assert.equal(await button(page,'Apply Impact preset').count(),0)
    await page.mouse.move(1,1)
    await hit('Pattern')
    await matrix.getByText('Wet patterns off').waitFor()
    await hit('Rain')
    await hit('Trigger')
    const targets = ui.locator('input-targets[matrix]')
    assert.equal(await targets.count(), 1)
    const spray = await mapDestination(ui, 'spray')
    await hit('Map Rain trigger')
    assert.equal(await spray.getAttribute('data-lane'), '14')
    assert.deepEqual(await page.evaluate(() => [window.survey.writes.length, window.survey.attempts, window.survey.chain.mode]),[0,0,undefined])
    await spray.press('Enter')
    assert.deepEqual(await route(),[17,14,{1:-0.12,16:0.4}])
    assert.equal(await matrix.locator('[data-linked]').count(),1)
    await targets.locator('sidechain-fields').waitFor()
    await hit('Wind')
    await button(page, 'Map Wind trigger').waitFor()
    assert.deepEqual(await route(), [17,14,{1:-0.12,16:0.4}])
    await tab('Synesthesia')
    await button(page, 'Map Light level').waitFor()
    assert.equal(await ui.locator('[data-edit="spray"]').count(), 1)
    assert.deepEqual(await route(), [17,14,{1:-0.12,16:0.4}])
    await tab('Signals')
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
    // The graph and matrix paint independently. Hold a real frame long
    // enough for both to show the same sample of a fast decaying pulse.
    const pulse = await page.evaluate(() => {
      window.survey.holdFrame = true
      return Math.round(window.survey.chain.sensorReading(3).trigger * 100) + '%'
    })
    await button(page,'Trigger').getByText(pulse,{exact:true}).waitFor()
    await targets.locator('.current').getByText(pulse,{exact:true}).waitFor()
    sizes.routed = await measure(page,'linked')
    await page.evaluate(() => { window.survey.holdFrame = false })
    const destination = targets.locator('.connection').filter({ has: page.locator('[data-edit="spray"]') })
    assert.match(await destination.locator('.source').innerText(), /Rain trigger[\s\S]*Pulse/)
    assert.equal(await amount.getAttribute('aria-valuetext'), '+40%')
    await destination.getByRole('meter', { name: 'Envelope level' }).waitFor()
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
    const hue = await mapDestination(ui, 'spray')
    await hit('Map Hue trigger')
    assert.equal(await hue.getAttribute('data-lane'), '43')
    assert.deepEqual(await route(), original)
    await hue.press('Enter')
    await amount.press('End')
    assert.deepEqual(await route(), [17, 43, { 1: -0.12, 16: 1 }])
    await changeSource(ui, 33, 'Synesthesia', 'Level')
    assert.deepEqual(await route(), [17, 33, { 1: -0.12, 16: 1 }])
    sizes.colors = await measure(page, 'synesthesia')
    await hit('Undo Edit Spray')
    assert.deepEqual(await route(), [17, 43, { 1: -0.12, 16: 1 }])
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
      const row = targets.locator('.connection').filter({ has: page.locator(`[data-edit="${key}"]`) })
      assert.equal((await row.locator('.source b').innerText()).trim(), source)
      assert.equal(await row.getByRole('slider').getAttribute('aria-valuetext'), amount)
      await page.waitForFunction(() => {
        const view = document.querySelector('#sensor-test').shadowRoot.querySelector('sensor-studio')
        const scope = view.shadowRoot.querySelector('sensor-screen')
        return (scope.shadowRoot.querySelector('path.out')?.getAttribute('d')?.split('L').length ?? 0) >= 10
      })
      sizes[prefix] = await measure(page, prefix)
      await cell.press('Enter')
      assert.ok((await row.locator('control-path button').innerText()).includes(owner))
      await cell.press('Escape')
      await tab('Synesthesia')
      await hit('Hue')
      await hit('Trigger')
      assert.equal(await cell.count(), 1)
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
    const flow = await mapDestination(device(phone), 'flow')
    await map.tap()
    await flow.tap()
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
    const spray = await mapDestination(device(phone), 'spray')
    await button(phone, 'Map Change level').tap()
    await spray.tap()
    sizes.pictureTouch = await measure(phone, 'synesthesia-phone')
    assert.deepEqual(await phone.evaluate(() => window.survey.settings.chainLanes), { flow: 12, spray: 41 })
    assert.deepEqual(errors,[])
  } finally {
    await phone.close()
  }
  console.log('Sens0R monitor, independent triggers, A/B history, keyboard and touch',sizes)
}
