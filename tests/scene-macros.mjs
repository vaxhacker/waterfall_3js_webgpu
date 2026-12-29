import assert from 'node:assert/strict'
import { programBar } from './program-bar.mjs'
import { explorerRows } from './explorer-rows.mjs'

const store = 'Store setup', recall = 'Recall setup'

export async function exerciseMacros(page) {
  const { el: explorer, search: find, open, button: listed } = explorerRows(page)
  const setting = (key) => explorer.evaluate((panel, id) => panel.settings[id], key)
  const before = await explorer.evaluate((panel) => panel.settings)
  await explorer.evaluate(panel=>{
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
  const rack = page.locator('#editor')
  const button = name => rack.getByRole('button',{name,exact:true})
  const count = await rack.locator('flow-slider').count()
  assert.ok(count >= 8 && count <= 12)
  const values = () => explorer.evaluate((panel, length) =>
    Array.from({length}, (_, i) => panel.settings['macro'+(i+1)]), count)
  // A moving scene hands every fader new settings. Only one that shows something new may draw.
  assert.deepEqual(await rack.evaluate(async el => {
    const faders = [...el.shadowRoot.querySelectorAll('flow-slider')], still = el.settings
    let draws = 0
    const watch = { hostUpdated() { draws++ } }
    for (const fader of faders) fader.addController(watch)
    const after = async patch => {
      draws = 0
      el.settings = { ...still, ...patch }
      await el.updateComplete
      await Promise.all(faders.map(fader => fader.updateComplete))
      return draws
    }
    const counts = [await after({ wind: still.wind + 1 }), await after({ macro2: 61 }), await after({})]
    for (const fader of faders) fader.removeController(watch)
    el.settings = still
    return counts
  }), [0, 1, 1])
  const presets = programBar(rack, 'Macro preset')
  const { list: picker, rows } = presets
  assert.equal(await rack.locator('.pads, performance-pad, details').count(), 0)
  const start = await picker.boundingBox()
  await picker.click()
  assert.equal(await rows.count(), 9)
  assert.equal(await rows.first().getAttribute('aria-label'), 'Centered')
  const second = rows.nth(1)
  const levels = await second.locator('svg').evaluate(el => Array.from(el.querySelectorAll('g'),
    bar => Math.round((Number(bar.lastElementChild.getAttribute('height')) - 1) / .23 * 10) / 10))
  assert.equal(levels.length, count)
  await second.hover()
  assert.deepEqual(await values(), Array(count).fill(50))
  await picker.press('Escape')
  assert.deepEqual(await values(), Array(count).fill(50))
  await picker.click()
  await second.click()
  assert.deepEqual(await values(), levels)
  assert.deepEqual(await picker.boundingBox(), start)
  // The keys at the ends of the name step through the same list and go round.
  await button('Previous macro preset').click()
  assert.deepEqual(await values(), Array(count).fill(50))
  await button('Previous macro preset').click()
  assert.notDeepEqual(await values(), Array(count).fill(50))
  await button('Next macro preset').click()
  assert.deepEqual(await values(), Array(count).fill(50))
  await button('Next macro preset').click()
  assert.deepEqual(await values(), levels)
  // A name is typed in the display. Escape leaves everything as it was.
  await presets.pick('Save preset as…')
  await presets.field.fill('Never kept')
  await presets.field.press('Escape')
  assert.equal((await setting('macroLibrary')).takes.length, 0)
  assert.ok(await picker.evaluate(el => el.matches(':focus')))
  await presets.pick('Save preset as…')
  await presets.field.fill('Sunrise')
  await presets.field.press('Enter')
  assert.deepEqual((await setting('macroLibrary')).takes[0], {name:'Sunrise',positions:levels})
  await presets.load('Centered')
  assert.deepEqual(await values(), Array(count).fill(50))
  await presets.load('Sunrise')
  assert.deepEqual(await values(), levels)
  // Moving a control edits the preset that is loaded, and it can be replaced.
  assert.equal(await presets.offers('Replace “Sunrise”'), false)
  await rack.getByRole('slider', { name: 'Discharge', exact: true }).press('End')
  await presets.pick('Replace “Sunrise”')
  assert.equal((await setting('macroLibrary')).takes[0].positions[0], 100)
  await presets.pick('Rename “Sunrise”…')
  assert.equal(await presets.field.inputValue(), 'Sunrise')
  await presets.field.fill('Dawn')
  await presets.field.press('Enter')
  assert.deepEqual((await setting('macroLibrary')).takes.map(({ name }) => name), ['Dawn'])
  await presets.pick('Delete “Dawn”')
  assert.equal((await setting('macroLibrary')).takes.length, 0)
  await presets.load('Centered')
  assert.deepEqual(await values(), Array(count).fill(50))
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
  for (let i = 0; i < count; i++) assert.equal(await setting(`macro${i + 1}`), 70 + i)
  await presets.load('Centered')
  assert.equal(await setting('flow'), before.flow)
  const fader = rack.getByRole('slider', { name: 'Discharge', exact: true })
  await fader.press('End')
  assert.ok((await setting('flow')) > before.flow)
  assert.ok((await setting('lip')) > before.lip)
  await presets.load('Centered')
  assert.equal(await setting('flow'), before.flow)
  await button('Edit macro 1 · Discharge').click()
  const name = rack.getByLabel('Name', { exact: true })
  const section = rack.getByLabel('Section name')
  await section.fill('Water')
  await section.press('Enter')
  assert.equal(await rack.getByRole('heading', {name:'Water', exact:true}).count(), 1)
  assert.equal((await setting('macroMap'))[0].section, 'Water')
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
  const mirror = page.locator('scene-macros[floating]')
  await explorer.evaluate((panel) => {
    const second = document.createElement('scene-macros')
    second.setAttribute('floating', '')
    second.style.cssText = 'position:fixed;right:10px;top:10px;width:225px'
    second.compactSliders = true
    second.base = second.settings = panel.settings
    second.scene = panel.scene
    second.addEventListener('tune', ({ detail }) => panel.dispatchEvent(new CustomEvent('tune', { detail })))
    document.body.append(second)
  })
  const others = programBar(mirror, 'Macro preset')
  assert.equal(await others.offers(recall), false)
  await presets.pick(store)
  assert.match(await presets.notice.innerText(), /Setup stored/)
  await presets.load('Centered')
  await others.pick(recall)
  assert.equal(await setting('flow'), 5.5)
  assert.equal(await setting('macro1'), 100)
  await others.load('Centered')
  await mirror.evaluate((el) => {
    el.base = el.settings = document.querySelector('settings-explorer').settings
  })
  await others.pick(store)
  await mirror.evaluate((el) => el.remove())
  await flood.press('Home')
  await presets.pick(recall)
  assert.equal(await setting('macro1'), 50)
  const savedMap = await setting('macroMap')
  for (const field of ['name', 'range']) {
    await button('Edit macro 1 · Flood tide').click()
    if (field === 'name') await name.fill('Uncommitted name')
    else {
      await flow.locator('summary').click()
      await low.fill('4')
    }
    await explorer.evaluate((panel) => {
      panel.scene = 'A different scene'
    })
    assert.deepEqual(await setting('macroMap'), savedMap)
    assert.equal(await assignments.count(), 0)
    await explorer.evaluate((panel) => {
      panel.scene = undefined
    })
  }
  // Reloading the same named scene is also a new editing lifetime.
  await button('Edit macro 1 · Flood tide').click()
  await name.fill('Stale name on a second visit')
  await rack.evaluate(async el => {
    const row = el.shadowRoot.querySelector('macro-assignment')
    const picker = el.shadowRoot.querySelector('parameter-picker')
    el.editVisit = {}
    await el.updateComplete
    row.dispatchEvent(new CustomEvent('edit-assignment', { detail: null }))
    picker.dispatchEvent(new CustomEvent('choose-parameter', { detail: 'audioPanFordRoot' }))
  })
  assert.deepEqual(await setting('macroMap'), savedMap)
  assert.equal(await assignments.count(), 0)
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
  await button('Remove Flow rate').press('Enter')
  assert.ok(await assignments.last().locator('summary').evaluate(el => el.matches(':focus')))
  await shred.press('Home')
  assert.equal(await setting('flow'), held)
  // An empty slot can be assigned here, but it cannot move anything yet.
  for (let remaining = await assignments.count(); remaining > 0; remaining--) {
    await assignments.first().locator('summary').press('Enter')
    await assignments.first().getByRole('button', { name: /^Remove / }).click()
    if (remaining > 1) assert.ok(await assignments.first().locator('summary').evaluate(el => el.matches(':focus')))
  }
  const empty = button('Assign slider to macro 2 · Shred')
  assert.equal(await shred.count(), 0)
  assert.equal(await search.evaluate((el) => el.matches(':focus')), true)
  await button('Done').click()
  assert.equal(await empty.evaluate((el) => el.matches(':focus')), true)
  await empty.press('Enter')
  assert.equal(await search.evaluate((el) => el.matches(':focus')), true)
  await search.fill('Flow rate')
  await rack.locator('button.result').first().click()
  assert.equal(await empty.count(), 0)
  assert.equal(await shred.count(), 1)
  await shred.press('End')
  assert.ok((await setting('flow')) > held)
  // The sixteenth target replaces the search field. Until it does, the
  // same keyboard can keep filling the slot without reaching for a mouse.
  const dials = ['Root', 'Interval', 'Bars', 'Notes', 'Rest', 'Drift', 'Harmonics', 'Entry',
    'Late', 'Length', 'Touch', 'Depth', 'Pulse', 'Rate', 'Space']
  for (const dial of dials) {
    await search.fill('audioPanFord' + dial)
    await rack.locator('button.result:only-child').waitFor()
    await search.press('Enter')
  }
  assert.equal(await assignments.count(), 16)
  assert.equal(await search.count(), 0)
  assert.ok(await assignments.last().locator('summary').evaluate(el => el.matches(':focus')))
  // Focus moved before the redraw must win. A folded rack must not accept
  // the previous editor's queued input or recover focus under the cover.
  await assignments.last().locator('summary').press('Enter')
  await rack.evaluate(el => {
    el.addEventListener('tune', () => el.shadowRoot.querySelector('.done').focus(), { once: true })
  })
  await assignments.last().getByRole('button', { name: /^Remove / }).press('Enter')
  assert.ok(await button('Done').evaluate(el => el.matches(':focus')))
  await assignments.last().locator('summary').press('Enter')
  await rack.evaluate(el => {
    el.addEventListener('tune', () => el.setAttribute('folded', ''), { once: true })
  })
  await assignments.last().getByRole('button', { name: /^Remove / }).press('Enter')
  assert.equal(await assignments.count(), 14)
  assert.equal(await rack.evaluate(el => !!el.shadowRoot.activeElement), false)
  await rack.evaluate(el => {
    el.shadowRoot.querySelector('macro-assignment').dispatchEvent(new CustomEvent('edit-assignment', { detail: null }))
    el.removeAttribute('folded')
  })
  assert.equal(await assignments.count(), 14)
  await presets.pick(recall)
  assert.equal(await setting('flow'), before.flow)
  await button('Edit value · Flood tide').click()
  const exact = rack.getByLabel('Exact value · Flood tide')
  await exact.fill('43.125')
  await exact.press('Enter')
  assert.equal(await setting('macro1'), 43.125)
  await button('Edit value · Flood tide').click()
  await exact.fill('93')
  await explorer.evaluate((panel) => {
    panel.scene = 'A different scene'
  })
  assert.equal(await presets.offers(recall), false)
  assert.equal(await exact.count(), 0)
  assert.equal(await setting('macro1'), 43.125)
  await explorer.evaluate((panel) => {
    panel.scene = undefined
  })
  await presets.pick(recall)
  assert.equal(await setting('macro1'), 50)
  await presets.menu.click()
  await presets.row(store).evaluate((el) => {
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
  assert.match(await presets.notice.innerText(), /Storage unavailable/)
  await explorer.evaluate(() => {
    const key = 'cascade.macros.v1.current'
    localStorage.setItem(key, '{')
    window.dispatchEvent(new StorageEvent('storage', { key }))
  })
  await presets.pick(recall)
  assert.match(await presets.notice.innerText(), /could not be loaded/)
  assert.deepEqual(await setting('macroMap'), savedMap)
  await explorer.evaluate(() => {
    localStorage.removeItem('cascade.macros.v1.current')
    window.dispatchEvent(new StorageEvent('storage'))
  })
  assert.equal(await presets.offers(recall), false)
  await explorer.evaluate(()=>window.closeRack())
  await find.fill('Flood tide')
  assert.equal(await explorer.getByRole('slider', { name: 'Flood tide', exact: true }).count(), 1)
  await listed('Pin Flood tide').click()
  await open('~favorites')
  await listed('Unpin Flood tide').click()
  await explorer.evaluate((panel) => {
    window.model.show(panel, { ...panel.settings, routes: { macro1: 17 } })
  })
  await explorer.evaluate(panel => {
    const view = document.createElement('instrument-view')
    Object.assign(view, { app: 'lfo', settings: panel.settings, id: 'macro-links' })
    document.body.append(view)
  })
  const links = page.locator('#macro-links')
  await links.getByRole('button', { name: 'Go to Macro 1 · Flood tide · LFO A' }).waitFor()
  await links.evaluate(view => view.remove())
  await find.fill('Input trim')
  await explorer.evaluate(el => {
    el.addEventListener('open-apps', () => {
      const input = document.createElement('sensor-studio')
      input.settings = el.settings
      const c = new window.model.Sidechain(() => undefined, () => input.settings)
      input.addEventListener('get-chain', e => e.detail(c))
      document.body.append(input)
      void input.openTarget()
    },{once:true})
  })
  await listed('Apps › Sens0R · Input trim').click()
  const input = page.locator('sensor-studio')
  const connection = input.getByRole('button', { name: 'Edit Macro 1 · Flood tide connection', exact: true })
  await connection.click()
  const fields = input.locator('sidechain-fields')
  await fields.waitFor()
  assert.equal(await connection.getAttribute('aria-expanded'), 'true')
  assert.equal(await fields.evaluate(el => el.param), 'macro1')
  assert.equal(await input.evaluate(el => el.settings.routes.macro1), 17)
  await connection.click()
  await fields.waitFor({ state: 'hidden' })
  assert.equal(await connection.getAttribute('aria-expanded'), 'false')
  await input.evaluate(el=>el.remove())
  await open('~scene')
  await explorer.evaluate((panel, s) => {
    window.model.show(panel, s)
  }, before)
  console.log('Scene macro assignment, editing, banks, search, pins and route labels passed')
}
