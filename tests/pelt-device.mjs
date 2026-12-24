import assert from 'node:assert/strict'

export async function checkPelt(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1210, height: 980 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'pelt'
    shell.className = 'instrument'
    shell.heading = 'PELT'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'pelt'
    view.standalone = true
    view.settings = view.base = { ...defaults, lichen: 0 }
    view.pins = []
    view.writes = []
    view.signals = []
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    for (const event of ['map-lfo', 'pin-setting'])
      view.addEventListener(event, ({ detail }) => view.signals.push([event, detail]))
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('#pelt'), host = shell.locator('instrument-view'), panel = shell.locator('pelt-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const stone = (group, name) => panel.getByRole('radiogroup', { name: group }).getByRole('radio', { name, exact: true })
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  /** What the window has asked for since the last time. */
  const asked = async () => { await wait(); return host.evaluate(el => el.writes.splice(0)) }
  try {
    await stone('Kind of moss', 'Carpet').waitFor()
    assert.deepEqual(await asked(), [], 'opening changes nothing')
    assert.equal(await panel.getByRole('radio').count(), 14)
    assert.ok(await slider('Spread').isDisabled(), 'flat growth has no spread')

    // Every name says what it is for, and a slider at rest also why it rests.
    const help = name => slider(name).getAttribute('aria-description')
    for (const [name, words] of Object.entries({
      'Natural spots only': /shaded/, 'Prefer damp spots': /wet/, 'Growth on buildings': /masonry/, 'Red tips': /wine red.*Carpet first/, 'Backlight': /sun.*Carpet first/,
      'Growth speed': /Below zero it dies back.*first/,
    })) assert.match(await help(name), words, name)

    // The first press on a lichen makes it visible. The keyboard goes around the stones.
    await stone('Kind of moss', 'Cushion').click()
    assert.deepEqual(await asked(), [{ mossKind: 'Cushion' }])
    await stone('Kind of lichen', 'Sunburst').click()
    assert.deepEqual(await asked(), [{ lichenKind: 'Sunburst', lichen: .5 }])
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    assert.deepEqual(await asked(), [{ lichenKind: 'Wild mix' }, { lichenKind: 'Stain' }])
    assert.ok(await stone('Kind of lichen', 'Stain').evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle === 'none'))
    await page.keyboard.press('End')
    assert.deepEqual(await asked(), [{ lichenKind: 'Wild mix' }])
    assert.equal(await panel.getByRole('slider', { disabled: true }).count(), 0)

    // The ring is the track of Spread, for the pointer and for the keyboard.
    const ring = await panel.locator('arc-slider').boundingBox(), radius = ring.width / 2 * 1.03
    const at = degrees => [ring.x + ring.width / 2 + radius * Math.sin(degrees * Math.PI / 180), ring.y + ring.height / 2 - radius * Math.cos(degrees * Math.PI / 180)]
    await page.mouse.click(...at(180))
    assert.deepEqual(await asked(), [{ mossSpread: 50 }])
    await slider('Spread').press('ArrowRight')
    assert.deepEqual(await asked(), [{ mossSpread: 51 }])
    const knob = () => panel.locator('arc-slider').evaluate(el => getComputedStyle(el.shadowRoot.querySelector('i')).width)
    assert.equal(await knob(), '23px', 'the keyboard shows by a larger knob')
    await page.keyboard.press('Tab')
    assert.equal(await knob(), '15px')

    // One point sets both amounts: moss to the left, lichen to the right, bare stone at the foot.
    const pad = await panel.locator('balance-pad').boundingBox()
    await page.mouse.click(pad.x + pad.width * .3, pad.y + pad.height * .5)
    assert.deepEqual(await asked(), [{ mossCover: 1.4, lichen: .3 }])
    await page.mouse.click(pad.x + pad.width * .5, pad.y + pad.height * .5)
    assert.deepEqual(await asked(), [{ mossCover: 1, lichen: .5 }])
    await slider('Lichen cover').press('ArrowRight')
    assert.deepEqual(await asked(), [{ lichen: .51 }])

    // The stone turns under the hand and asks nothing of the scene.
    const glass = panel.locator('moss-glass'), box = await glass.boundingBox(), view = slider('Turn the stone')
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 - 90, box.y + box.height / 2, { steps: 5 })
    await page.mouse.up()
    assert.match(await view.getAttribute('aria-valuetext'), /^\d+% right$/)
    await view.press('Home')
    assert.equal(await view.getAttribute('aria-valuetext'), 'Straight ahead')
    await view.press('ArrowUp')
    assert.equal(await view.getAttribute('aria-valuetext'), '10% higher')
    assert.deepEqual(await asked(), [])

    // One undoable edit for a look. A change afterwards says so.
    await panel.getByRole('combobox', { name: 'Look', exact: true }).click()
    await panel.getByRole('option', { name: 'Peat red', exact: true }).click()
    const [look, ...rest] = await asked()
    assert.deepEqual([look.mossKind, look.mossSpread, look.propGrowth, rest], ['Peat', 100, undefined, []])
    assert.equal(await panel.locator('program-bar').getByText('edited').count(), 0)
    await slider('Dryness').fill('0.4')
    await panel.locator('program-bar').getByText('edited').waitFor()
    await button('Next look').click()
    assert.equal((await asked()).at(-1).mossSpeed, .5, 'First green after a flood follows')

    // The usual pin and LFO buttons, on every setting once.
    await button('Pin Kind of moss').click()
    await button('Map LFO · Backlight').click()
    await button('LFO A · Backlight').click()
    assert.deepEqual(await host.evaluate(el => el.signals.splice(0)), [['pin-setting', 'mossKind'], ['map-lfo', { key: 'mossGlow', bit: 1 }]])
    await button('Map LFO · Backlight').click()
    const settings = await page.evaluate(() => window.model.instruments.pelt.keys.length)
    assert.equal(await panel.getByRole('button', { name: /^(Pin|Unpin) / }).count(), settings)
    assert.equal(await panel.getByRole('button', { name: /^Map LFO/ }).count(), settings - 2)
    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.pelt.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    await asked()

    // A laptop shows every control without scrolling.
    for (const size of [{ width: 1440, height: 900 }, { width: 1366, height: 768 }, { width: 1280, height: 720 }]) {
      await page.setViewportSize(size)
      await wait()
      assert.ok(await shell.evaluate(el => { const page = el.shadowRoot.querySelector('#content'); return page.scrollHeight <= page.clientHeight + 1 }), `${size.height} px high`)
    }
    for (const width of [1100, 1000, 920, 768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('section, .level, flow-slider, program-bar, .stage, .panel')]
        .filter(n => n.scrollWidth > n.clientWidth + 1 && !n.matches('.stage')).map(n => n.param ?? n.className ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
      const lines = await panel.evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')]
        .filter(n => n.shadowRoot.querySelector('label').getBoundingClientRect().height > 24).map(n => n.param))
      assert.deepEqual(lines, [], `every name keeps to one line at ${width} px`)
      const outside = await panel.evaluate(el => {
        const { left, right } = el.getBoundingClientRect(), hits = []
        for (const picker of el.shadowRoot.querySelectorAll('stone-picker')) if (getComputedStyle(picker).overflowX !== 'auto') for (const stone of picker.shadowRoot.querySelectorAll('button')) {
          const box = stone.getBoundingClientRect()
          if (box.left < left - 1 || box.right > right + 1) hits.push(stone.dataset.id)
        }
        return hits
      })
      assert.deepEqual(outside, [], `every stone is inside at ${width} px`)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await wait()
    const place = await shell.boundingBox()
    assert.ok(place.y >= 66 && place.y + place.height <= 844, 'the main bar of the app stays in view on a phone')
    console.log('PELT · 23 settings, stones, ring, diamond, looks and eleven sizes')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
