import assert from 'node:assert/strict'

export async function checkOldGrowth(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1210, height: 900 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'oldgrowth'
    shell.className = 'instrument'
    shell.heading = 'OLD GROWTH'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'oldgrowth'
    view.standalone = true
    view.settings = view.base = { ...defaults }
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
  const shell = page.locator('#oldgrowth'), host = shell.locator('instrument-view'), panel = shell.locator('old-growth-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  /** What the window has asked for since the last time. */
  const asked = async () => { await wait(); return host.evaluate(el => el.writes.splice(0)) }
  const pick = async (name, choice) => {
    await panel.getByRole('combobox', { name, exact: true }).click()
    await panel.getByRole('option', { name: choice, exact: true }).click()
  }
  try {
    await button('Grow redwoods').waitFor()
    assert.deepEqual(await asked(), [], 'opening changes nothing')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 12)
    await button('Grow redwoods').click()
    assert.deepEqual(await asked(), [{ redwoods: 9 }])
    assert.equal(await button('Grow redwoods').count(), 0)
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 15)
    const height = slider('Height')
    assert.ok(await height.evaluate(el => el.matches(':focus')), 'the height has the focus once the button is gone')

    // The top of the tree is the knob of the height, for the keyboard and the pointer.
    const scale = panel.locator('tree-scale'), top = scale.locator('.top')
    const knob = () => top.locator('svg').evaluate(el => [getComputedStyle(el).scale, getComputedStyle(el).outlineStyle])
    await height.press('ArrowRight')
    assert.deepEqual(await asked(), [{ redwoodHeight: 85 }])
    await page.keyboard.press('Shift+Tab')
    assert.deepEqual(await knob(), ['1', 'none'])
    await page.keyboard.press('Tab')
    assert.deepEqual(await knob(), ['1.35', 'none'])
    await page.keyboard.press('Tab')
    assert.deepEqual(await knob(), ['1', 'none'], 'focus that stays inside the slider lets the knob go')
    const middle = async () => { const box = await top.boundingBox(); return { x: box.x + box.width - 17, y: box.y + box.height / 2 } }
    const metre = await scale.evaluate(el => el.clientHeight / 118), start = await middle()
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x, start.y - 5 - 20 * metre, { steps: 6 })
    const { redwoodHeight } = (await asked()).at(-1)
    assert.ok(Math.abs(redwoodHeight - 105) <= 1, `20 m up makes the tree ${redwoodHeight} m`)
    const risen = await middle()
    assert.ok(Math.abs(start.y - risen.y - (redwoodHeight - 85) * metre) < 2, 'the knob stays at the top of the tree')
    await page.mouse.move(start.x, start.y - 900)
    await page.mouse.up()
    assert.equal((await asked()).at(-1).redwoodHeight, 115)
    assert.match(await panel.locator('.height p').textContent(), /377 ft/)
    assert.equal(await scale.getAttribute('aria-label'), 'A redwood of 115 meters beside a person and the falls')
    const shown = await scale.evaluate(el => el.shadowRoot.querySelector('.top svg').getBoundingClientRect().top - el.getBoundingClientRect().top)
    assert.ok(shown >= 0, 'the knob of the highest tree is inside the window')

    // A press on the large number takes an exact height.
    await button('Edit value · Height').click()
    await panel.getByRole('textbox', { name: 'Exact value · Height' }).fill('62')
    await page.keyboard.press('Enter')
    assert.deepEqual(await asked(), [{ redwoodHeight: 62 }])

    // The drawing follows the tree, and rests while nothing about it changes.
    const drawing = () => scale.evaluate(async el => {
      await el.updateComplete
      const canvas = el.shadowRoot.querySelector('canvas.tree'), copy = new OffscreenCanvas(90, 200), c = copy.getContext('2d')
      c.drawImage(canvas, 0, 0, 90, 200)
      return { ink: [...c.getImageData(0, 0, 90, 200).data].reduce((sum, value) => sum + value, 0), stretch: Number(canvas.style.getPropertyValue('--stretch')) }
    })
    const slim = await drawing()
    assert.equal(slim.stretch, 1)
    await slider('Girth').fill('8.5')
    const stout = await drawing()
    assert.ok(stout.ink > slim.ink * 1.1, 'more girth, more bark')
    await asked()
    // Automation stretches the drawing. The settings and the number under the hand stay.
    await host.evaluate(el => { el.settings = { ...el.base, redwoodHeight: 93, redwoodGirth: 5 } })
    await wait()
    assert.equal((await drawing()).stretch, 1.5)
    assert.equal(await height.inputValue(), '62')
    assert.equal(await panel.getByLabel('Live Girth').textContent(), '→ 5 m')
    await host.evaluate(el => { el.settings = el.base })

    // One undoable edit for a look. A change afterwards says so.
    await pick('Look', 'Sequoias in snow')
    const [look, ...rest] = await asked()
    assert.deepEqual([look.redwoodKind, look.frost, look.redwoodSeed, rest], ['Giant sequoia', 70, undefined, []])
    const bar = panel.locator('program-bar')
    assert.equal(await bar.getByText('edited').count(), 0)
    await pick('Kind', 'Coast redwood')
    assert.deepEqual(await asked(), [{ redwoodKind: 'Coast redwood' }])
    await bar.getByText('edited').waitFor()
    await button('Next look').click()
    assert.equal((await asked()).at(-1).redwoodHollow, 1, 'After the fire follows')
    await pick('Fallen log', 'Bridge')
    await pick('Where they stand', 'Far in the fog')
    assert.deepEqual(await asked(), [{ redwoodLog: 'Bridge' }, { redwoodPlace: 'Far in the fog' }])

    // The picture stands before the first tree that the camera sees. A camera
    // 3 m up looks level here, past a log and a tree behind it.
    const aimed = await host.evaluate(async el => {
      const f = 1 / Math.tan(Math.PI / 8), camera = {
        matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 3, 12, 1] },
        projectionMatrix: { elements: [f * 9 / 16, 0, 0, 0, 0, f, 0, 0, 0, 0, -1, -1, 0, 0, -.1, 0] },
      }
      el.rig = { camera }
      el.readTrunks = () => [{ wood: 'log', x: 0, y: 0, z: 0 }, { wood: 'tree', x: 3, y: 0, z: 20 }, { wood: 'tree', x: 4, y: 1, z: 0 }]
      await el.updateComplete
      const studio = el.shadowRoot.querySelector('old-growth-studio')
      await studio.updateComplete
      const crop = studio.shadowRoot.querySelector('scene-glass').cut(.5)
      await studio.updateComplete
      return { x: Number(crop.x.toFixed(3)), height: crop.height, metres: studio.shadowRoot.querySelector('tree-scale').inView }
    })
    assert.deepEqual(aimed, { x: .726, height: 1, metres: 7 })

    // The usual pin and LFO buttons.
    await button('Pin Fallen log').click()
    await button('Pin Height').click()
    await button('Map LFO · Fog').click()
    await button('LFO A · Fog').click()
    assert.deepEqual(await host.evaluate(el => el.signals.splice(0)), [
      ['pin-setting', 'redwoodLog'], ['pin-setting', 'redwoodHeight'], ['map-lfo', { key: 'redwoodFog', bit: 1 }],
    ])
    await button('Map LFO · Fog').click()
    assert.equal(await panel.getByRole('button', { name: /^Map LFO/ }).count(), 15)
    assert.equal(await panel.getByRole('button', { name: /^(Pin|Unpin) / }).count(), 18)

    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.oldgrowth.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    assert.deepEqual(await asked(), [])

    // A laptop shows every control without scrolling.
    await page.setViewportSize({ width: 1366, height: 768 })
    await wait()
    assert.ok(await shell.evaluate(el => { const page = el.shadowRoot.querySelector('#content'); return page.scrollHeight <= page.clientHeight + 1 }))
    for (const width of [920, 768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('section, section > div, .height, .level, .groups flow-slider, face-picker, program-bar')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.className ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
      const lines = await panel.evaluate(el => [...el.shadowRoot.querySelectorAll('.groups flow-slider')]
        .filter(n => n.shadowRoot.querySelector('label').getBoundingClientRect().height > 22).map(n => n.param))
      assert.deepEqual(lines, [], `every name keeps to one line at ${width} px`)
    }
    console.log('OLD GROWTH · 18 settings, treetop, looks and five widths')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
