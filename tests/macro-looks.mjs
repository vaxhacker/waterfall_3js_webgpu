import assert from 'node:assert/strict'

const focused = (page) => page.evaluate(() => {
  let node = document.activeElement
  while (node?.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
  return node?.getAttribute('aria-label') ?? node?.localName
})

/** The dressed Macros panel: every look, each kind of control, and the picker. */
export async function checkMacroLooks(page) {
  const previous = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 860 })
  await page.evaluate(() => {
    const win = document.createElement('studio-window')
    win.id = 'looks'
    win.heading = 'Scene macros'
    win.style.cssText = 'left:20px;top:10px'
    const rack = document.createElement('scene-macros')
    rack.setAttribute('floating', '')
    rack.compactSliders = true
    rack.scene = 'Hidden Sanctuary'
    window.dress = (macroLook, more = {}) => {
      rack.settings = rack.base = { ...window.model.preset(window.model.presets.findIndex((p) => p.name === rack.scene)), macroLook, ...more }
      return rack.updateComplete
    }
    window.patches = []
    rack.addEventListener('tune', ({ detail }) => {
      window.patches.push(detail)
      rack.settings = rack.base = window.model.applyPatch(rack.base, detail)
    })
    dress(undefined)
    win.append(rack)
    document.body.append(win)
  })
  const rack = page.locator('#looks scene-macros')
  try {
    await everyLook(page, rack)
    await everyShape(page, rack)
    await picker(page, rack)
    await narrow(page, rack)
  } finally {
    await page.emulateMedia({ forcedColors: null })
    await page.locator('#looks').evaluate((el) => el.remove())
    await page.setViewportSize(previous)
  }
  console.log('Macro looks, drawn controls, labels and the look picker passed')
}

async function everyLook(page, rack) {
  const faults = await rack.evaluate(async (panel) => {
    const out = [], { schemes, macros } = window.model
    const paint = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const light = (css) => {
      paint.fillStyle = css
      paint.fillRect(0, 0, 1, 1)
      const [r, g, b] = [...paint.getImageData(0, 0, 1, 1).data].map((byte) => byte / 255)
        .map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05
    }
    const contrast = (a, b) => Math.max(light(a) / light(b), light(b) / light(a))
    const win = panel.closest('studio-window')
    const picker = panel.shadowRoot.querySelector('macro-look-picker'), draw = picker.performUpdate
    let drawn = 0
    picker.performUpdate = function () { ++drawn; return draw.call(this) }
    for (const { name, wallpaper, control, label } of schemes) {
      const look = { wallpaper, control, label }
      await dress(look)
      const root = panel.shadowRoot, sliders = [...root.querySelectorAll('flow-slider')], slots = macros(panel.base)
      await Promise.all(sliders.map((slider) => slider.updateComplete))
      if (sliders.length !== slots.filter((slot) => slot.targets.length).length) out.push(`${name}: ${sliders.length} controls`)
      const surface = root.querySelector('panel-surface')
      if (name === 'Plain') {
        if (surface || sliders.some((slider) => slider.hasAttribute('dressed'))) out.push('Plain is dressed')
        continue
      }
      for (const [i, slider] of sliders.entries()) {
        const inside = slider.shadowRoot, input = inside.querySelector('input[type=range]')
        // The drawing is only a picture. The words and the range stay.
        if (input.labels[0]?.querySelector('span').textContent !== slots[i].label) out.push(`${name}: control ${i} lost its name`)
        if (!inside.querySelector('control-face')?.shadowRoot.querySelector('svg, i')) out.push(`${name}: control ${i} is not drawn`)
        if (!inside.querySelector('label-strip[aria-hidden=true]')?.shadowRoot.querySelector('svg')) out.push(`${name}: label ${i} is not drawn`)
      }
      const style = getComputedStyle(surface), token = (key) => style.getPropertyValue(key)
      for (const key of ['--wall-ink', '--wall-mark']) {
        const ratio = contrast(token(key), token('--wall-base'))
        if (!(ratio >= 4.5)) out.push(`${name}: ${key} is ${ratio.toFixed(1)}:1`)
      }
      const body = win.shadowRoot.querySelector('#content')
      for (const width of [320, 560]) {
        win.style.setProperty('--window-width', `${width}px`)
        await new Promise(requestAnimationFrame)
        // The wallpaper runs to the edges of the window's body and no further.
        const edge = surface.getBoundingClientRect(), frame = body.getBoundingClientRect()
        if (body.scrollWidth > body.clientWidth + 1) out.push(`${name}: wider than its ${width}px window`)
        if (Math.abs(edge.left - frame.left) > 1.5 || Math.abs(edge.width - body.clientWidth) > 3) out.push(`${name}: leaves a gap beside the wallpaper at ${width}px`)
      }
      // With its modulation sources always showing, a control stays clear of them.
      win.style.setProperty('--window-width', '320px')
      panel.compactSliders = false
      await panel.updateComplete
      await Promise.all(sliders.map((slider) => slider.updateComplete))
      if (body.scrollWidth > body.clientWidth + 1) out.push(`${name}: the sources stick out`)
      for (const [i, slider] of sliders.entries()) {
        const face = slider.shadowRoot.querySelector('control-face').getBoundingClientRect()
        const sources = [...slider.shadowRoot.querySelectorAll('.channels button')].map((button) => button.getBoundingClientRect())
        if (sources.length !== 5) out.push(`${name}: control ${i} has ${sources.length} sources`)
        if (sources.some((box) => box.right > face.left && box.left < face.right && box.bottom > face.top && box.top < face.bottom)) out.push(`${name}: a source covers control ${i}`)
      }
      panel.compactSliders = true
      win.style.removeProperty('--window-width')
      await panel.updateComplete
      // A moving control redraws neither its label, the wallpaper nor the picker.
      const seen = new MutationObserver(() => {}), still = [surface, ...sliders.map((s) => s.shadowRoot.querySelector('label-strip'))]
      for (const node of still) seen.observe(node.shadowRoot, { childList: true, subtree: true, attributes: true, characterData: true })
      await picker.updateComplete
      drawn = 0
      const face = sliders[0].shadowRoot.querySelector('control-face'), { x } = face.getBoundingClientRect()
      await dress(look, { macro1: 100 })
      await Promise.all([sliders[0].updateComplete, picker.updateComplete])
      if (seen.takeRecords().length || drawn) out.push(`${name}: redrawn by a moving fader`)
      if (face.style.getPropertyValue('--at') !== '1.0000') out.push(`${name}: does not follow its value`)
      if (Math.abs(face.getBoundingClientRect().x - x) > 0.5) out.push(`${name}: shifts as its number grows`)
    }
    delete picker.performUpdate
    return out
  })
  assert.deepEqual(faults, [])
}

async function everyShape(page, rack) {
  const value = () => rack.evaluate((panel) => panel.base.macro2)
  const slider = rack.getByRole('slider', { name: 'Shred', exact: true })
  for (const [control, shape] of [['Fader', 'upright'], ['Pebble', 'level'], ['Rubber knob', 'dial'], ['Slider', 'plain']]) {
    await rack.evaluate((_, control) => dress({ wallpaper: 'Mixing desk', control, label: 'Masking tape' }), control)
    const host = rack.locator('flow-slider').nth(1)
    assert.equal(await host.getAttribute('dressed'), shape)
    const box = await slider.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
    // A press on the cap picks it up where it is.
    await page.mouse.move(x, y)
    await page.mouse.down()
    assert.ok(Math.abs(await value() - 50) < 1.5, control)
    await page.mouse.move(shape === 'dial' || shape === 'upright' ? x : x + 25, shape === 'dial' || shape === 'upright' ? y - 25 : y, { steps: 4 })
    await page.mouse.up()
    const moved = await value()
    assert.ok(moved > 60, `${control} moved to ${moved}`)
    await slider.press('Home')
    assert.equal(await value(), 0)
    await slider.press('ArrowRight')
    assert.equal(await value(), 0.1)
    await slider.press('End')
    assert.equal(await value(), 100)
    if (shape !== 'plain') {
      // The wheel turns a control only while it has the focus.
      await page.mouse.wheel(0, 200)
      await page.waitForFunction(() => window.patches.at(-1).macro2 === 96)
      await slider.evaluate((input) => input.blur())
      await page.mouse.wheel(0, 200)
      await page.waitForTimeout(40)
      assert.equal(await value(), 96)
      await slider.dblclick()
      assert.equal(await value(), 50)
    }
    const before = await slider.boundingBox()
    await host.locator('precise-value').click()
    const field = host.locator('precise-value input')
    await field.fill('99.95')
    assert.ok(await field.evaluate((input) => input.scrollWidth <= input.clientWidth + 1), `${control} cuts off the number being typed`)
    assert.deepEqual(await slider.boundingBox(), before, `${control} moves while its number is typed`)
    const typed = await field.boundingBox()
    assert.ok(typed.x >= before.x + before.width || typed.y >= before.y + before.height || typed.y + typed.height <= before.y,
      `The number being typed covers the ${control}`)
    await field.fill('37.5')
    await field.press('Enter')
    assert.equal(await value(), 37.5)
    assert.equal(await slider.getAttribute('aria-valuetext'), '37.5%')
    assert.equal(await slider.getAttribute('aria-orientation'), shape === 'upright' ? 'vertical' : null)
    // The editor opens under the row, on a surface of its own.
    const edit = rack.getByRole('button', { name: /Edit macro 2 ·/ })
    await edit.click()
    await rack.getByRole('button', { name: 'Done' }).press('Enter')
    assert.equal(await focused(page), 'Edit macro 2 · Shred')
  }
  // A forced palette hides the drawings and brings back the words and the slider.
  await page.emulateMedia({ forcedColors: 'active' })
  await rack.evaluate(() => dress({ wallpaper: 'Tolex', control: 'Pointer', label: 'Script' }))
  const plain = await rack.locator('flow-slider').nth(1).evaluate((host) => {
    const root = host.shadowRoot, name = root.querySelector('label > span').getBoundingClientRect()
    const input = root.querySelector('input[type=range]')
    return [getComputedStyle(input).opacity, input.clientWidth > 120, name.width > 20 && name.height < 24,
      getComputedStyle(root.querySelector('label-strip')).display]
  })
  assert.deepEqual(plain, ['1', true, true, 'none'])
  await page.emulateMedia({ forcedColors: null })
}

/** The samples fill the sheet, however much room there is for it. */
async function narrow(page, rack) {
  const sheet = page.getByRole('dialog', { name: 'Look of this panel' })
  for (const width of [960, 600, 430, 320]) {
    await page.setViewportSize({ width, height: 860 })
    await rack.getByRole('button', { name: /^Look of this panel/ }).click()
    await sheet.getByRole('option').first().waitFor()
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    const [columns, spare, inside] = await sheet.evaluate((node) => {
      const grid = node.querySelector('.grid'), edge = grid.getBoundingClientRect(), frame = node.getBoundingClientRect()
      const tiles = [...grid.children], row = tiles.filter((tile) => tile.offsetTop === tiles[0].offsetTop)
      const last = row.at(-1).querySelector('look-sample').getBoundingClientRect()
      return [row.length, edge.left + grid.clientWidth - last.right, frame.left >= 0 && frame.right <= innerWidth && frame.bottom <= innerHeight]
    })
    assert.ok(columns >= 2 && spare > 8 && spare < 20, `${columns} samples in a row leave ${spare}px at ${width}px`)
    assert.ok(inside, `The sheet leaves the ${width}px screen`)
    await page.keyboard.press('Escape')
    await sheet.waitFor({ state: 'hidden' })
  }
}

async function picker(page, rack) {
  await rack.evaluate(() => {
    window.patches.length = 0
    return dress(undefined)
  })
  const look = () => rack.evaluate((panel) => panel.base.macroLook ?? null)
  const button = rack.getByRole('button', { name: /^Look of this panel/ })
  const sheet = page.getByRole('dialog', { name: 'Look of this panel' })
  const tiles = sheet.getByRole('listbox', { name: 'Looks' }).getByRole('option')
  await button.press('Enter')
  await page.waitForFunction(() => {
    let node = document.activeElement
    while (node?.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
    return node?.getAttribute('role') === 'option'
  })
  assert.match(await focused(page), /^Automatic · /)
  const hint = () => button.evaluate((node) => window.model.controlHint(node)?.message)
  assert.equal(await hint(), undefined, 'A tooltip covers the panel while the sheet is open')
  assert.equal(await tiles.count(), await page.evaluate(() => window.model.schemes.length + 1))
  assert.equal(await tiles.first().getAttribute('aria-selected'), 'true')
  // The sheet stands beside the panel, not on it.
  const panel = await page.locator('#looks').boundingBox(), place = await sheet.boundingBox()
  assert.ok(place.x >= panel.x + panel.width, 'The sheet covers the panel')
  assert.ok(place.y >= 0 && place.y + place.height <= 860)
  // Walking looks around. Choosing is a separate act.
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('End')
  assert.equal(await focused(page), 'Plain')
  await page.keyboard.press('Home')
  await page.keyboard.press('Enter')
  assert.equal(await page.evaluate(() => window.patches.length), 0)
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  assert.deepEqual(await look(), { wallpaper: 'Mixing desk', control: 'Fader', label: 'Masking tape' })
  assert.equal(await focused(page), 'Taped desk')
  assert.equal(await tiles.nth(1).getAttribute('aria-selected'), 'true')
  // One part can change on its own.
  await sheet.getByRole('combobox', { name: 'Wallpaper', exact: true }).click()
  await page.getByRole('option', { name: 'Slate', exact: true }).click()
  assert.deepEqual(await look(), { wallpaper: 'Slate', control: 'Fader', label: 'Masking tape' })
  assert.ok(await sheet.isVisible())
  assert.equal(await button.getAttribute('aria-label'), 'Look of this panel · Custom')
  // Escape closes a menu, then the sheet, and never reaches the app, which
  // would close the whole window.
  await page.evaluate(() => {
    window.escaped = 0
    window.addEventListener('keydown', (event) => { if (event.key === 'Escape' && !event.defaultPrevented) ++window.escaped })
  })
  await sheet.getByRole('combobox', { name: 'Labels', exact: true }).click()
  await page.getByRole('option', { name: 'Chalk', exact: true }).waitFor()
  await page.keyboard.press('Escape')
  await page.getByRole('option', { name: 'Chalk', exact: true }).waitFor({ state: 'hidden' })
  assert.ok(await sheet.isVisible())
  await page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'hidden' })
  assert.match(await focused(page), /^Look of this panel/)
  assert.match(await hint(), /saved with the scene/)
  await button.press('Enter')
  await sheet.waitFor()
  await button.focus()
  await page.keyboard.press('Escape')
  await sheet.waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => window.escaped), 0, 'Escape in the picker reached the app')
  // Closed, it leaves the key to the window again.
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(() => window.escaped), 1)
  // The button explains itself again the moment the sheet goes, however busy
  // the computer is, and a sheet opened again straight away is complete.
  assert.deepEqual(await button.evaluate(async (node) => {
    const root = node.getRootNode(), found = []
    for (const show of [true, false, true, false]) {
      root.querySelector('#sheet').togglePopover(show)
      await root.host.updateComplete
      found.push([!!window.model.controlHint(node), root.querySelectorAll('[role=option]').length > 1])
    }
    return found
  }), [[false, true], [true, false], [false, true], [true, false]])
  // It opens at the look in use, however far down the list that is.
  await rack.evaluate(() => dress({ wallpaper: 'Capsule', control: 'Selector', label: 'Silkscreen' }))
  await button.click()
  await sheet.getByRole('option', { name: 'Capsule', exact: true, selected: true }).waitFor()
  await page.waitForFunction(() => {
    const root = document.querySelector('#looks scene-macros').shadowRoot.querySelector('macro-look-picker').shadowRoot
    const tile = root.activeElement?.getBoundingClientRect(), list = root.querySelector('.grid').getBoundingClientRect()
    return root.activeElement?.getAttribute('aria-label') === 'Capsule' && tile.top >= list.top - 1 && tile.bottom <= list.bottom + 1
  })
  await tiles.first().click()
  assert.equal(await look(), null)
  // On a phone it becomes a sheet at the foot of the screen.
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 390, height: 780 })
  await button.click()
  await tiles.first().waitFor()
  await page.waitForFunction(() => {
    const sheet = document.querySelector('#looks scene-macros').shadowRoot.querySelector('macro-look-picker').shadowRoot.querySelector('#sheet')
    const { left, right, top, bottom, height } = sheet.getBoundingClientRect()
    return left >= 0 && right <= 390 && bottom <= 780 && top > 200 && height > 300
  })
  await sheet.getByRole('button', { name: 'Close' }).click()
  await sheet.waitFor({ state: 'hidden' })
}
