import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

export async function checkCampfire(page) {
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1024, height: 950 })
  const app = page.locator('#campfire-test')
  const field = app.locator('.print')
  const role = (role, name) => app.getByRole(role, { name, exact: true })
  const button = name => role('button', name)
  const slider = name => role('slider', name)
  const power = role('switch', 'Campfire')
  const recipes = role('combobox', 'Campfire preset')
  const read = key => app.evaluate((el, key) => el.settings[key], key)
  const patch = values => app.evaluate((el, values) => el.set(values), values)
  const edits = () => app.evaluate(el => el.edits)
  const holds = () => app.evaluate(el => el.holds.splice(0))
  const cut = () => app.evaluate(async el => {
    const pad = el.shadowRoot.querySelector('campfire-pad')
    el.editVisit = {}
    await el.updateComplete
    await pad.updateComplete
    return pad === el.shadowRoot.querySelector('campfire-pad') && pad.scene === el.editVisit
  })
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('campfire-studio')
    Object.assign(el, { id: 'campfire-test', settings: defaults, editVisit: {}, pins: [], edits: [], actions: [], maps: [], holds: [] })
    el.style.cssText = 'position: fixed; top: 0; left: 0; width: 900px; z-index: 9999'
    el.set = patch => {
      el.settings = el.live = applyPatch(el.settings, patch)
      updateWindowStyle(el.style, el.settings)
    }
    el.addEventListener('tune', ({ detail }) => {
      el.edits.push(detail)
      el.set(detail)
    })
    el.addEventListener('hold-setting', event => {
      if (event.composedPath()[0].localName !== 'campfire-pad') return
      const { key, hold } = event.detail
      el.holds.push([key, hold.value !== undefined])
    })
    el.addEventListener('hearth-action', ({ detail }) => {
      el.actions.push(detail)
      el.doused = detail === 'douse'
    })
    el.addEventListener('pin-setting', ({ detail }) => { el.pins = [...el.pins, detail] })
    el.addEventListener('map-lfo', ({ detail }) => {
      el.maps.push(detail)
      const { key, bit } = detail
      el.set({ routes: { ...el.settings.routes, [key]: (el.settings.routes[key] ?? 0) ^ bit } })
    })
    el.set({ fire: false, audioFlame: 17, steam: 77, wind: -.4, shelter: 'Rock shelter', tintFireHue: 49 })
    document.body.append(el)
  })
  try {
    await field.waitFor()
    assert.equal(await role('img', 'Campfire at dusk · Preview').count(), 1)
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    assert.equal(await app.locator('canvas').count(), 0)
    assert.ok(await button('Douse fire').isDisabled())
    const size = await app.boundingBox()
    await app.evaluate(el => { el.preview = true })
    assert.equal(await app.locator('flow-slider').count(), 6)
    assert.deepEqual(await app.boundingBox(), size)
    await app.evaluate(el => { el.preview = false })
    await field.hover()
    await field.click()
    await button('Pin Burn radius').click()
    assert.equal(await button('Unpin Burn radius').getAttribute('aria-pressed'), 'true')
    for (const source of ['LFO A', 'LFO B', 'LFO C', 'LFO D']) {
      await button(`${source} · Burn radius`).click()
    }
    await checkSidechain(button('Sidechain · Burn radius'), 'flameRadius')
    assert.deepEqual(await app.evaluate(el => el.maps), [1, 2, 4, 8].map(bit => ({ key: 'flameRadius', bit })))
    assert.deepEqual(await edits(), [])

    // Scene automation may change the drawing but never take the pointer
    // or rewrite the authored height. Unrelated channels leave it alone.
    const transform = () => field.locator('.flames').getAttribute('transform')
    const initial = await transform()
    assert.equal(await app.evaluate(async el => {
      let changed = 0
      const watch = new MutationObserver(records => { changed += records.length })
      watch.observe(el.shadowRoot, { attributes: true, characterData: true, childList: true, subtree: true })
      el.live = { ...el.settings, audioFlame: 84 }
      await el.updateComplete
      changed += watch.takeRecords().length
      watch.disconnect()
      return changed
    }), 0)
    await app.evaluate(el => { el.live = { ...el.settings, flame: 2.8, fireDraft: 3.5 } })
    assert.notEqual(await transform(), initial)
    assert.equal(await slider('Flame height').inputValue(), '1.5')
    await patch({})
    assert.equal(await transform(), initial)
    await button('Edit value · Local draft').click()
    const exact = role('textbox', 'Exact value · Local draft')
    await exact.fill('-1.125')
    await exact.press('Enter')
    await slider('Flame height').press('ArrowUp')
    assert.equal(await read('flame'), 1.55)
    const box = await field.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await app.evaluate(el => { el.live = { ...el.settings, flame: 2.8, fireDraft: 3.5 } })
    await page.mouse.move(x, y)
    await page.mouse.down()
    assert.deepEqual(await holds(), [])
    await page.mouse.move(x, y - 27)
    assert.equal(await read('fireDraft'), -1.125)
    const raised = await read('flame')
    assert.ok(raised > 1.55 && raised < 2.8, 'the live flame does not set the drag origin')
    assert.deepEqual(await holds(), [['flame', true]])
    assert.equal(await field.getAttribute('data-manual-hold'), '')
    await patch({ fireDraft: -2.125 })
    await page.mouse.move(x, y - 44)
    assert.ok(await read('flame') > raised)
    assert.equal(await read('fireDraft'), -2.125, 'moving straight up leaves a new draft alone')
    assert.deepEqual(await holds(), [])
    await page.mouse.move(x + box.width, y + box.height)
    assert.deepEqual(await holds(), [['fireDraft', true]])
    await page.mouse.up()
    assert.deepEqual(await holds(), [['flame', false], ['fireDraft', false]])
    assert.equal(await field.getAttribute('data-manual-hold'), null)
    assert.equal(await read('fireDraft'), 6)
    assert.equal(await read('flame'), .3)
    await page.mouse.move(x, y)
    assert.equal(await read('fireDraft'), 6)
    assert.equal(await read('fire'), false)
    assert.equal(await read('wind'), -.4)

    // Another editor takes the draft after both axes have moved.
    await patch({ fireDraft: -1.125, flame: 1.5 })
    await page.mouse.down()
    await page.mouse.move(x + 45, y - 40)
    assert.deepEqual(await holds(), [['fireDraft', true], ['flame', true]])
    await patch({ fireDraft: 2.125 })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual((await edits()).at(-1), { flame: 1.5 })
    assert.equal(await read('fireDraft'), 2.125)
    assert.deepEqual(await holds(), [['fireDraft', false], ['flame', false]])

    // A cut can keep the settings, pins, and the exact same pad.
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 30, y)
    assert.deepEqual(await holds(), [['fireDraft', true]])
    const beforeCut = await edits()
    assert.ok(await cut())
    assert.deepEqual(await holds(), [['fireDraft', false]])
    assert.equal(await field.getAttribute('data-manual-hold'), null)
    await page.mouse.move(x - 25, y - 30)
    await page.mouse.up()
    assert.deepEqual(await edits(), beforeCut)
    await field.focus()
    await page.keyboard.down('ArrowUp')
    try {
      assert.equal(await read('flame'), 1.55)
      assert.deepEqual(await holds(), [['flame', true]])
      assert.ok(await cut())
      assert.deepEqual(await holds(), [['flame', false]])
      await page.keyboard.down('ArrowUp')
      assert.equal(await read('flame'), 1.55, 'an old repeat cannot cross a cut')
    } finally { await page.keyboard.up('ArrowUp') }

    const programs = await app.locator('preset-picker').evaluate(el => el.recipes)
    assert.equal(programs.length, 5)
    for (const { name, patch } of programs) {
      const count = (await edits()).length
      await recipes.selectOption(name)
      const changes = await edits()
      assert.equal(changes.length, count + 1)
      assert.equal(await recipes.inputValue(), name)
      assert.equal(await read('fire'), true)
      for (const [key, value] of Object.entries(patch)) assert.equal(changes.at(-1)[key], value)
    }
    await button('Douse fire').click()
    assert.ok(await field.locator('.steam').isVisible())
    assert.equal(await field.locator('.flames').count(), 0)
    await button('Relight').click()
    assert.ok(await field.locator('.flames').isVisible())
    assert.deepEqual(await app.evaluate(el => el.actions), ['douse', 'relight'])
    await button('Reset fire sliders').click()
    assert.equal(await transform(), initial)
    await power.click()
    assert.equal(await read('fire'), false)
    assert.equal(await read('shelter'), 'Rock shelter')
    assert.equal(await read('steam'), 77)
    await button('Shape').click()
    await role('combobox', 'Fire setting').selectOption('Deep cave')
    assert.equal(await read('shelter'), 'Deep cave')
    assert.equal(await read('fire'), false)
    assert.equal(await read('tintFireHue'), 49)
    for (const edit of await edits()) assert.ok(!Object.keys(edit).some(key => key.startsWith('audio')))
    assert.equal(await read('audioFlame'), 17)

    const problems = await app.evaluate(checkBanks)
    assert.deepEqual(problems, [])
    await page.setViewportSize({ width: 390, height: 844 })
    await app.evaluate(el => { el.style.width = '390px' })
    const touch = await field.boundingBox()
    const client = await page.context().newCDPSession(page)
    try {
      const move = (type, dx, dy) => client.send('Input.dispatchTouchEvent', { type,
        touchPoints: dx === undefined ? [] : [{ x: touch.x + touch.width / 2 + dx, y: touch.y + touch.height / 2 + dy }] })
      await move('touchStart', 0, 0)
      await move('touchMove', -48, -36)
      await move('touchEnd')
      assert.ok(await read('fireDraft') < 0)
      assert.ok(await read('flame') > 1.5)
    } finally {
      await client.detach()
    }
    await page.setViewportSize({ width: 1050, height: 500 })
    await app.evaluate(el => { el.style.width = '900px' })
    assert.ok((await app.boundingBox()).height < 436)
  } finally {
    await app.evaluate(el => el.remove())
    if (viewport) await page.setViewportSize(viewport)
  }
}

async function checkBanks(el) {
  const { instruments, revealSetting, updateWindowStyle } = window.model
  const root = el.shadowRoot
  const errors = []
  const keys = instruments.campfire.keys
  const sliders = [...root.querySelectorAll('flow-slider')]
  const fields = ['fire', 'shelter', ...sliders.map(node => node.param)]
  if (keys.length !== fields.length || new Set(fields).size !== keys.length) errors.push('duplicate controls')
  for (const key of keys) {
    if (!await revealSetting(el, key)) errors.push(`missing ${key}`)
    const active = root.activeElement
    if ((active?.param ?? active?.field) !== key || !active?.clientWidth) errors.push(`hidden ${key}`)
  }
  const buttons = [...root.querySelectorAll('.bank-key')]
  if (buttons.length !== 6) errors.push('missing bank selector')
  root.querySelector('.bank-key[aria-pressed=true]')?.click()
  await el.updateComplete
  for (const slider of sliders) if (!slider.rotary) slider.mapping = true
  await Promise.all(sliders.map(slider => slider.updateComplete))
  for (const [width, theme] of [[902, 'Lagoon'], [678, 'Windows 95'], [677, 'Polar'], [548, 'Mac OS X Aqua'],
    [488, 'Lagoon'], [390, 'Windows 10'], [334, 'Windows 3.11'], [286, 'Lagoon'], [245, 'Amiga Workbench']]) {
    el.style.width = `${width}px`
    updateWindowStyle(el.style, { ...el.settings, theme })
    for (const button of buttons) {
      button.click()
      await el.updateComplete
      const bank = root.querySelector('.bank:not([hidden])')
      if (bank.id !== button.textContent || root.querySelectorAll('.bank:not([hidden])').length !== 1) errors.push('wrong bank')
      if (bank.clientWidth < width - 50) errors.push([width, 'bank', bank.clientWidth])
      for (const node of [el, ...root.querySelectorAll('article,header,.bank-key,.axes,.dials,.bank,.actions'), ...sliders]) {
        if (!node.clientWidth) continue
        if (node.scrollWidth > node.clientWidth + 1) errors.push([width, node.param ?? node.localName, node.scrollWidth, node.clientWidth])
        if (!node.param) continue
        for (const socket of node.shadowRoot.querySelectorAll('button[data-bit]')) {
          if (socket.getBoundingClientRect().width < 22) errors.push([width, node.param, 'narrow socket'])
        }
      }
    }
  }
  root.querySelector('.bank-key[aria-pressed=true]').click()
  await el.updateComplete
  if (root.querySelector('.bank:not([hidden])')) errors.push('bank stayed open')
  for (const slider of sliders) slider.mapping = false
  updateWindowStyle(el.style, el.settings)
  return errors
}
