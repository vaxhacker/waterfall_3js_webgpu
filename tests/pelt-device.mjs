import assert from 'node:assert/strict'

export async function checkPelt(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1210, height: 980 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'pelt'
    shell.className = 'instrument'
    shell.heading = 'MOSS'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'pelt'
    view.standalone = true
    view.settings = view.base = view.origin = { ...defaults, lichen: 0 }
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
    const placement = panel.getByRole('combobox', { name: 'Place', exact: true })
    assert.equal(await placement.inputValue(), 'Natural')
    await placement.selectOption({ label: 'Tideline' })
    assert.deepEqual(await asked(), [{ mossPlacement: 'Tideline' }])
    assert.equal(await panel.getByRole('radio').count(), 14)
    assert.ok(await slider('Spread').isDisabled(), 'flat growth has no spread')

    // Every name says what it is for, and a slider at rest also why it rests.
    const help = name => slider(name).getAttribute('aria-description')
    for (const [name, words] of Object.entries({
      'Natural spots only': /shaded/, 'Prefer damp spots': /wet.*above 1× first/, 'Growth on buildings': /masonry.*no buildings/, 'Red tips': /wine red.*Carpet first/, 'Backlight': /sun.*Carpet first/,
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
    // This scene has no buildings, and cushions keep to Natural spots only.
    const resting = () => panel.evaluate(el => [...el.shadowRoot.querySelectorAll('[data-idle]')].map(row => row.dataset.param))
    assert.deepEqual(await resting(), ['propGrowth', 'growthWet'])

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

    // The ring and Spread address the same setting. Escape belongs to the
    // pressed ring, but a cut ends its claim without undoing the new scene.
    const hit = panel.locator('arc-slider .hit')
    const holding = () => hit.evaluate(el => el.hasAttribute('data-manual-hold'))
    const pullSpread = async () => {
      await page.mouse.move(...at(180))
      await page.mouse.down()
      await page.mouse.move(...at(160))
      assert.ok((await asked()).at(-1)?.mossSpread > 51)
      assert.equal(await holding(), true)
    }
    await pullSpread()
    await hit.evaluate(el => el.dispatchEvent(new PointerEvent('pointercancel', {
      bubbles: true, composed: true, pointerId: 98765,
    })))
    assert.equal(await holding(), true, 'another finger cannot interrupt the ring')
    assert.deepEqual(await asked(), [])
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await holding(), false)
    assert.deepEqual(await asked(), [{ mossSpread: 51 }])
    await pullSpread()
    await host.evaluate(el => {
      el.owner = {}
      el.base = el.settings = { ...el.base, mossSpread: 27 }
    })
    await wait()
    assert.equal(await holding(), false)
    await page.mouse.move(...at(151))
    await page.mouse.up()
    assert.deepEqual(await asked(), [], 'the ring lets go when its scene changes')

    // One point sets both amounts: moss to the left, lichen to the right, bare stone at the foot.
    const pad = await panel.locator('balance-pad').boundingBox()
    await page.mouse.click(pad.x + pad.width * .3, pad.y + pad.height * .5)
    assert.deepEqual(await asked(), [{ mossCover: 1.4, lichen: .3 }])
    await page.mouse.click(pad.x + pad.width * .5, pad.y + pad.height * .5)
    assert.deepEqual(await asked(), [{ mossCover: 1, lichen: .5 }])
    await slider('Lichen cover').press('ArrowRight')
    assert.deepEqual(await asked(), [{ lichen: .51 }])

    // The two amounts can also be edited independently from the sliders.
    const diamond = panel.locator('balance-pad .pad')
    const dragCover = async () => {
      await diamond.evaluate(el => el.addEventListener('pointerdown', e => { el.pointer = e.pointerId }, { once: true }))
      await page.mouse.move(pad.x + pad.width / 2, pad.y + pad.height / 2)
      await page.mouse.down()
      await page.mouse.move(pad.x + pad.width * .65, pad.y + pad.height / 2)
      assert.ok((await asked()).at(-1)?.mossCover < 1)
    }
    const cancel = async () => {
      await diamond.evaluate(el => el.dispatchEvent(new PointerEvent('pointercancel', {
        bubbles: true, composed: true, pointerId: el.pointer,
      })))
      await page.mouse.up()
      return asked()
    }
    await dragCover()
    await host.evaluate(el => { el.base = el.settings = { ...el.base, lichen: .73 } })
    await wait()
    assert.deepEqual(await cancel(), [{ mossCover: 1 }], 'cancel leaves a newer lichen edit alone')
    await dragCover()
    await host.evaluate(el => {
      el.owner = {}
      el.base = el.settings = { ...el.base, mossCover: .25, lichen: .4 }
    })
    await wait()
    await page.mouse.move(pad.x + pad.width * .7, pad.y + pad.height / 2)
    assert.deepEqual(await cancel(), [], 'a retired drag cannot move or restore the new scene')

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
    assert.equal(await placement.inputValue(), 'Tideline', 'a new look keeps the placement')
    assert.deepEqual([look.mossKind, look.mossSpread, look.propGrowth, rest], ['Peat', 100, undefined, []])
    assert.equal(await panel.locator('program-bar').getByText('edited').count(), 0)
    await slider('Dryness').fill('0.4')
    await panel.locator('program-bar').getByText('edited').waitFor()
    // Another scene has nothing to do with the look, nor has one without it.
    const bar = panel.getByRole('combobox', { name: 'Look', exact: true }), was = await host.evaluate(el => el.settings)
    await host.evaluate(el => { el.owner = {} })
    await wait()
    assert.match(await bar.textContent(), /^\s*Choose a look\s*$/)
    await bar.click()
    await panel.getByRole('option', { name: 'Old forest', exact: true }).click()
    await asked()
    assert.match(await bar.textContent(), /Old forest/)
    await host.evaluate((el, was) => { el.settings = el.base = was }, was)
    await wait()
    assert.match(await bar.textContent(), /^\s*Choose a look\s*$/, 'undone')
    for (const name of ['Dripping gorge', 'Old forest']) {
      await bar.click()
      await panel.getByRole('option', { name, exact: true }).click()
      await asked()
    }
    await host.evaluate(el => { el.settings = el.base = el.origin })
    await wait()
    assert.match(await bar.textContent(), /^\s*Choose a look\s*$/, 'two looks, then Reset all')
    await bar.click()
    await panel.getByRole('option', { name: 'Peat red', exact: true }).click()
    await asked()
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
    assert.equal(await panel.getByRole('button', { name: /^Map LFO/ }).count(), settings - 3)
    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.pelt.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    await asked()

    /** What does not fit: rows too wide, names on two lines, parts of a row over each other or outside, stones outside. */
    const crowded = () => panel.evaluate(el => {
      const root = el.shadowRoot, all = selector => [...root.querySelectorAll(selector)], frame = el.getBoundingClientRect(), box = part => part.getBoundingClientRect()
      const wide = [el, ...all('section, .level, flow-slider, flow-select, program-bar, .panel')].filter(n => n.scrollWidth > n.clientWidth + 1).map(n => `${n.param ?? n.className ?? n.localName} is too wide`)
      const rows = all('flow-slider').flatMap(slider => {
        const inner = slider.shadowRoot, name = box(inner.querySelector('label')), figure = box(inner.querySelector('precise-value')), pin = box(slider.querySelector('.pin'))
        const parts = [name, figure, box(inner.querySelector('.map')), pin]
        return [
          name.height > 24 && `${slider.param} breaks its name`,
          parts.some((part, i) => parts[i + 1] && part.bottom > parts[i + 1].top && part.right > parts[i + 1].left + 5) && `${slider.param} overlaps`,
          pin.right > box(slider.closest('.level').parentElement).right + 3 && `${slider.param} reaches its neighbor`,
        ].filter(Boolean)
      })
      const stones = all('stone-picker').filter(picker => getComputedStyle(picker).overflowX !== 'auto').flatMap(picker => [...picker.shadowRoot.querySelectorAll('button')])
        .filter(stone => box(stone).left < frame.left - 1 || box(stone).right > frame.right + 1).map(stone => `${stone.dataset.id} is outside`)
      return [...wide, ...rows, ...stones]
    })
    /** A laptop shows every control without scrolling. */
    const fits = async note => {
      for (const [width, height, whole] of [[1440, 900, true], [1366, 768, true], [1280, 720, true], ...[1100, 1000, 920, 768, 520, 390, 320].map(width => [width, 815])]) {
        await page.setViewportSize({ width, height })
        await wait()
        assert.deepEqual(await crowded(), [], `${width} by ${height} ${note}`)
        if (whole) assert.ok(await shell.evaluate(el => { const page = el.shadowRoot.querySelector('#content'); return page.scrollHeight <= page.clientHeight + 1 }), `${width} by ${height} ${note} scrolls`)
      }
    }
    await fits('at rest')

    // Automation moves every setting at once, each to its longest figure, and
    // the figure takes the place of the set one. A press on it edits the set one.
    const moved = await host.evaluate(el => {
      const { controls, instruments } = window.model, words = (key, value) => value.toFixed(String(controls[key][3]).split('.')[1]?.length ?? 0)
      const keys = instruments.pelt.keys.filter(key => key in controls)
      el.before = el.base
      el.base = { ...el.base, mossKind: 'Wild mix', lichenKind: 'Wild mix', altar: true, mold: .2, routes: Object.fromEntries(keys.map(key => [key, 1])) }
      const ends = key => controls[key].slice(1, 3).filter(value => value !== el.base[key]).sort((a, b) => words(key, b).length - words(key, a).length)
      el.settings = { ...el.base, ...Object.fromEntries(keys.map(key => [key, ends(key)[0]])) }
      return keys.map(key => [key, words(key, el.settings[key])])
    })
    await wait()
    assert.deepEqual(await resting(), [])
    const shown = await panel.evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')].map(n => [n.param, n.shadowRoot.querySelector('precise-value').shadowRoot.textContent.trim()]))
    for (const [key, figure] of moved) assert.ok(shown.find(([param]) => param === key)[1].startsWith(figure), `${key} shows ${figure}`)
    assert.equal(shown.length, moved.length)
    const fuzz = button('Edit value · Moss fuzz')
    assert.match(await fuzz.getAttribute('aria-description'), /, moved to /)
    await fuzz.click()
    assert.equal(await panel.getByLabel('Exact value · Moss fuzz').inputValue(), String(await host.evaluate(el => el.base.mossPile)))
    await page.keyboard.press('Escape')
    await fits('under automation')
    assert.deepEqual(await asked(), [])
    await host.evaluate(el => { el.settings = el.base = el.before })

    for (const width of [320, 390, 810]) {
      await page.setViewportSize({ width, height: 844 })
      await wait()
      const place = await shell.boundingBox()
      assert.ok(place.y >= 66 && place.y + place.height <= 844, `MOSS clears the main bar at ${width}px and stays on screen`)
    }
    console.log('MOSS ·', settings, 'settings, placement, stones, ring, diamond, looks and eleven sizes, at rest and under automation')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
