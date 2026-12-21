import assert from 'node:assert/strict'

export async function exerciseMacros(inspector) {
  const setting = (key) => inspector.evaluate((panel, id) => panel.settings[id], key)
  const before = await inspector.evaluate((panel) => panel.settings)
  await inspector.evaluate(panel=>{
    const rack = document.createElement('scene-macros')
    rack.id='editor'
    rack.style.cssText='position:absolute;left:335px;top:0;width:320px'
    const controller = {
      hostUpdate() {
        rack.base = rack.settings = panel.settings
        rack.scene = panel.scene
      }
    }
    panel.addController(controller)
    controller.hostUpdate()
    rack.addEventListener('tune',({detail})=>panel.dispatchEvent(new CustomEvent('tune',{detail})))
    document.body.append(rack)
    window.closeRack = () => {panel.removeController(controller);rack.remove()}
  })
  const rack = inspector.page().locator('#editor')
  const button = name => rack.getByRole('button',{name,exact:true})
  assert.equal(await rack.locator('flow-slider').count(), 8)
  const pads = rack.locator('performance-pad')
  assert.equal(await pads.count(), 8)
  const positions = (i) => pads.nth(i).evaluate((pad) => pad.levels)
  const values = () => inspector.evaluate((panel) => Array.from({length: 8}, (_, i) => panel.settings['macro'+(i+1)]))
  const levels = await positions(1)
  await pads.nth(1).getByRole('button').click()
  assert.deepEqual(await values(), levels)
  await button('Edit macro 1 · Discharge').click()
  const stops = rack.getByLabel('Set Discharge only')
  assert.equal(await stops.locator('option').count(), 9)
  await stops.selectOption({index: 5})
  assert.deepEqual(await values(), [(await positions(4))[0], ...levels.slice(1)])
  await button('Done').click()
  await button('Center all').click()
  const memory=rack.locator('variation-editor')
  await memory.locator('summary').click()
  const draft=memory.getByLabel('Variation name')
  const choose=memory.getByLabel('Edit personal variation')
  await draft.fill('Settle')
  await button('Capture').click()
  assert.equal(await pads.count(),9)
  await button('Lock Discharge').click()
  await pads.nth(1).getByRole('button').click()
  assert.deepEqual(await values(),[50,...levels.slice(1)])
  await memory.getByLabel('Pad amount').press('Home')
  await pads.nth(3).getByRole('button').click()
  assert.deepEqual(await values(),[50,...levels.slice(1)])
  await memory.getByLabel('Pad amount').press('End')
  await draft.fill('Open the channel')
  await draft.press('Enter')
  assert.equal(await pads.count(),10)
  await choose.selectOption('1')
  await button('Move variation earlier').click()
  await draft.fill('Turn')
  await button('Rename').click()
  assert.equal((await setting('macroLibrary')).takes[0].name,'Turn')
  await button('Randomize').click()
  const loose=await values()
  assert.equal(loose[0],50)
  assert.notDeepEqual(loose.slice(1),levels.slice(1))
  await button('Unlock all').click()
  await button('Delete').click()
  assert.equal(await pads.count(),9)
  await button('Undo').click()
  assert.equal(await pads.count(),10)
  await choose.selectOption('1')
  await button('Delete').click()
  await choose.selectOption('0')
  await button('Delete').click()
  assert.equal(await pads.count(),8)
  await memory.locator('summary').click()
  await button('Center all').click()
  const auditions = await rack.evaluate(async (el) => {
    const heard = []
    el.audition = (patch) => {
      heard.push(patch.macro2)
      return () => { heard.push('restored') }
    }
    const pad = el.shadowRoot.querySelector('performance-pad')
    await el.updateComplete
    await pad.updateComplete
    const key = (k, type='keydown') =>
      pad.shadowRoot.querySelector('button').dispatchEvent(new KeyboardEvent(type, {key:k, bubbles:true}))
    for (const event of ['blur', 'escape', 'lostpointercapture', 'pointercancel', 'release', 'detach']) {
      key(' ')
      await new Promise((resolve) => setTimeout(resolve, 350))
      if (event==='escape') key('Escape')
      else if (event==='release') key(' ', 'keyup')
      else if (event==='detach') {
        const parent = pad.parentNode
        const before = pad.nextSibling
        pad.remove()
        parent.insertBefore(pad, before)
      } else if(event==='blur') window.dispatchEvent(new Event('blur'))
      else pad.shadowRoot.querySelector('button').dispatchEvent(new Event(event))
      key(' ', 'keyup')
    }
    return { heard, expected:pad.levels[1] }
  })
  assert.deepEqual(auditions.heard,Array(6).fill([auditions.expected,'restored']).flat())
  assert.deepEqual(await values(), Array(8).fill(50))
  // Multiple input events in a single render turn must compose rather
  // than resetting the other seven sliders to an old rendered value.
  await rack.locator('flow-slider').evaluateAll((sliders) => {
    for (let step = 0; step < 8; step++) {
      for (const [i, slider] of sliders.entries()) {
        const track = slider.shadowRoot.querySelector('input[type=range]')
        track.value = String(10 * step + i)
        track.dispatchEvent(new Event('input'))
      }
    }
  })
  for (let i = 0; i < 8; i++) assert.equal(await setting(`macro${i + 1}`), 70 + i)
  await button('Center all').click()
  assert.equal(await setting('flow'), before.flow)
  const fader = rack.getByRole('slider', { name: 'Discharge', exact: true })
  await fader.press('End')
  assert.ok((await setting('flow')) > before.flow)
  assert.ok((await setting('lip')) > before.lip)
  await button('Center all').click()
  assert.equal(await setting('flow'), before.flow)
  await button('Edit macro 1 · Discharge').click()
  const name = rack.getByLabel('Name', { exact: true })
  await name.fill('Discard this draft')
  await name.press('Escape')
  assert.equal(await name.inputValue(), 'Discharge')
  await name.fill('   ')
  await name.press('Enter')
  assert.equal(await name.inputValue(), 'Discharge')
  await name.fill('  Flood tide  ')
  await name.press('Enter')
  assert.equal(await name.inputValue(), 'Flood tide')
  const assignments = rack.locator('macro-assignment')
  const initialCount = await assignments.count()
  const flow = assignments.first()
  await flow.locator('summary').click()
  const low = flow.getByLabel('At 0%')
  const curve = flow.getByLabel('Curve', { exact:true })
  const initial = await curve.inputValue()
  for (const value of ['0', '5.1', '']) {
    await curve.fill(value)
    await curve.press('Enter')
  await flow.getByLabel('Scale', { exact:true }).selectOption('Stairs')
  const steps=flow.getByLabel('Steps')
  await steps.fill('9')
  await steps.press('Enter')
  assert.equal((await setting('macroMap'))[0].targets[0].steps,9)
  await flow.getByLabel('Scale', { exact:true }).selectOption('Auto')
    assert.equal(await curve.inputValue(), initial)
  }
  await curve.fill('2.125')
  await curve.press('Enter')
  assert.equal((await setting('macroMap'))[0].targets[0].curve, 2.125)
  await low.fill('5.5')
  await low.press('Enter')
  await button('Reverse').click()
  const search = rack.getByLabel('Add slider')
  await search.fill('Time scale')
  await rack.locator('button.result').first().click()
  assert.equal(await assignments.count(), initialCount + 1)
  assert.ok((await setting('macroMap'))[0].targets.some(t=>t.key==='timeScale'))
  // The optical controls belong to the macro lens. These are legitimate
  // destinations, while assigning one master to another would recurse.
  await search.fill('Macro')
  const results = rack.locator('button.result')
  assert.equal(await results.filter({ hasText: /Macro magnification/ }).count(), 1)
  assert.equal(await results.filter({ hasText: /Macro [1-8]\b/ }).count(), 0)
  await search.fill('Macro 1')
  assert.equal(await results.filter({ hasText: /Macro 1\b/ }).count(), 0)
  await search.fill('')
  assert.ok(await rack.evaluate((el) => el.scrollWidth <= el.clientWidth))
  await rack.screenshot({ path: '.cache/mapping.png' })
  await button('Done').click()
  const flood = rack.getByRole('slider', { name: 'Flood tide', exact: true })
  await flood.press('End')
  assert.equal(await setting('flow'), 5.5)
  assert.ok((await setting('timeScale')) > before.timeScale)
  // A second connected rack shares the same preset, just like the K window.
  const mirror = inspector.page().locator('scene-macros[floating]')
  await inspector.evaluate((panel) => {
    const second = document.createElement('scene-macros')
    second.setAttribute('floating', '')
    second.style.cssText = 'position:fixed;right:10px;top:10px;width:225px'
    second.compactSliders = true
    second.base = second.settings = panel.settings
    second.scene = panel.scene
    second.addEventListener('tune', ({ detail }) => panel.dispatchEvent(new CustomEvent('tune', { detail })))
    document.body.append(second)
  })
  const otherButton = (name) => mirror.getByRole('button', { name, exact: true })
  assert.ok(await otherButton('Recall').isDisabled())
  await button('Store').click()
  await button('Center all').click()
  await otherButton('Recall').click()
  assert.equal(await setting('flow'), 5.5)
  assert.equal(await setting('macro1'), 100)
  await otherButton('Center all').click()
  await mirror.evaluate((el) => {
    el.base = el.settings = document.querySelector('flow-inspector').settings
  })
  await otherButton('Store').click()
  await mirror.evaluate((el) => el.remove())
  await flood.press('Home')
  await button('Recall').click()
  assert.equal(await setting('macro1'), 50)
  const savedMap = await setting('macroMap')
  for (const field of ['name', 'range']) {
    await button('Edit macro 1 · Flood tide').click()
    if (field === 'name') await name.fill('Uncommitted name')
    else {
      await flow.locator('summary').click()
      await low.fill('4')
    }
    await inspector.evaluate((panel) => {
      panel.scene = 'A different scene'
    })
    assert.deepEqual(await setting('macroMap'), savedMap)
    assert.equal(await assignments.count(), 0)
    await inspector.evaluate((panel) => {
      panel.scene = undefined
    })
  }
  assert.equal(await setting('flow'), before.flow)
  await rack.screenshot({ path: '.cache/masters.png' })
  await button('Edit macro 1 · Flood tide').click()
  const longLabel = 'W'.repeat(28)
  await name.fill(longLabel)
  await name.press('Enter')
  await button('Edit macro 2 · Shred').click()
  await search.fill('Flow rate')
  const move = rack.locator('button.result').first()
  assert.ok((await move.innerText()).includes('Move from ' + longLabel))
  assert.ok(await rack.evaluate((el) => el.scrollWidth <= el.clientWidth), 'Long owner name overflow')
  await move.click()
  const map = await setting('macroMap')
  assert.ok(!map[0].targets.some((t) => t.key === 'flow'))
  assert.equal(map[1].targets.at(-1).key, 'flow')
  const shred = rack.getByRole('slider', { name: 'Shred', exact: true })
  await shred.press('End')
  const held = await setting('flow')
  assert.ok(held > before.flow)
  await assignments.last().locator('summary').press('Enter')
  await button('Remove Flow rate').click()
  await shred.press('Home')
  assert.equal(await setting('flow'), held)
  await button('Recall').click()
  assert.equal(await setting('flow'), before.flow)
  await button('Edit value · Flood tide').click()
  const exact = rack.getByLabel('Exact value · Flood tide')
  await exact.fill('43.125')
  await exact.press('Enter')
  assert.equal(await setting('macro1'), 43.125)
  await button('Edit value · Flood tide').click()
  await exact.fill('93')
  await inspector.evaluate((panel) => {
    panel.scene = 'A different scene'
  })
  assert.ok(await button('Recall').isDisabled())
  assert.equal(await exact.count(), 0)
  assert.equal(await setting('macro1'), 43.125)
  await inspector.evaluate((panel) => {
    panel.scene = undefined
  })
  await button('Recall').click()
  assert.equal(await setting('macro1'), 50)
  await button('Store').evaluate((el) => {
    const save = Storage.prototype.setItem
    try {
      Storage.prototype.setItem = () => {
        throw new Error('Storage full')
      }
      el.click()
    } finally {
      Storage.prototype.setItem = save
    }
  })
  const notice = rack.locator('small[role=status]')
  assert.match(await notice.innerText(), /Storage unavailable/)
  await inspector.evaluate(() => {
    const key = 'cascade.macros.v1.current'
    localStorage.setItem(key, '{')
    window.dispatchEvent(new StorageEvent('storage', { key }))
  })
  await button('Recall').click()
  assert.match(await notice.innerText(), /could not be loaded/)
  assert.deepEqual(await setting('macroMap'), savedMap)
  await inspector.evaluate(() => {
    localStorage.removeItem('cascade.macros.v1.current')
    window.dispatchEvent(new StorageEvent('storage'))
  })
  assert.ok(await button('Recall').isDisabled())
  await inspector.evaluate(()=>window.closeRack())
  const sidebar = name => inspector.getByRole('button',{name,exact:true})
  const find = inspector.getByLabel('Search settings')
  await find.fill('Flood tide')
  assert.equal(await inspector.getByRole('slider', { name: 'Flood tide', exact: true }).count(), 1)
  await sidebar('Pin Flood tide').click()
  await sidebar('Favorites').click()
  await sidebar('Unpin Flood tide').click()
  await inspector.evaluate((panel) => {
    panel.settings = { ...panel.settings, routes: { macro1: 17 } }
  })
  await inspector.evaluate(panel => {
    const view = document.createElement('instrument-view')
    Object.assign(view, { app: 'lfo', settings: panel.settings, id: 'macro-links' })
    document.body.append(view)
  })
  const links = inspector.page().locator('#macro-links')
  await links.getByRole('button', { name: 'Unmap A from Macro 1 · Flood tide' }).waitFor()
  await links.evaluate(view => view.remove())
  await sidebar('Sound').click()
  await inspector.evaluate(el => {
    el.addEventListener('open-input', () => {
      const input = document.createElement('side-chain')
      input.settings = el.settings
      const c = new window.model.Sidechain(() => undefined, () => input.settings)
      input.addEventListener('get-chain', e => e.detail(c))
      document.body.append(input)
    },{once:true})
  })
  await sidebar('Open audio input & sidechain').click()
  const input = inspector.page().locator('side-chain')
  await input.getByRole('button', { name: 'Remove Macro 1 · Flood tide connection' }).waitFor()
  await input.getByRole('button', { name: 'Edit Macro 1 · Flood tide connection' }).click()
  await input.getByText(/Macro moves /).waitFor()
  await input.evaluate(el=>el.remove())
  assert.equal(await inspector.locator('sound-mixer,sound-studio').count(),0)
  await sidebar('Quick').click()
  await inspector.evaluate((panel, s) => {
    panel.settings = s
  }, before)
  console.log('Scene macro assignment, editing, banks, search, pins and route labels passed')
}
