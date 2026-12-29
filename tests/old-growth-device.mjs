import assert from 'node:assert/strict'
import { checkMovedLevels } from './moved-levels.mjs'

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
    view.watchVideo = () => () => {}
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
    // With the video feed connected, an illustration fills the first frame.
    const status = panel.locator('.working')
    assert.match(await status.innerText(), /Rendering tree/)
    const firstTree = panel.locator('tree-scale img.tree')
    assert.ok(await firstTree.evaluate(el => el.complete && el.naturalWidth > 0))
    assert.deepEqual(await asked(), [], 'opening changes nothing')
    const arrangement = panel.getByRole('textbox', { name: 'Arrangement', exact: true, includeHidden: true })
    const resting = () => arrangement.evaluate(el => el.getRootNode().host.inert)
    assert.equal(await resting(), true, 'the arrangement is inert until redwoods grow')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 14)
    await button('Grow redwoods').click()
    assert.deepEqual(await asked(), [{ redwoods: 9 }])
    assert.equal(await button('Grow redwoods').count(), 0)
    assert.match(await status.innerText(), /Growing redwoods/)
    await panel.locator('.picture redwood-glass').evaluate(el => el.view.planting(false))
    assert.match(await status.innerText(), /Rendering tree/)
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 14)
    assert.equal(await resting(), false)
    assert.equal(await arrangement.getAttribute('data-setting'), 'redwoodSeed')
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
    assert.equal(await scale.getAttribute('aria-label'), 'A redwood of 62 meters beside a person and the falls')
    assert.match(await panel.locator('.height p').textContent(), /203 ft/)

    // The drawing follows the tree, and rests while nothing about it changes.
    const drawing = () => scale.evaluate(async el => {
      await el.updateComplete
      const canvas = el.shadowRoot.querySelector('canvas.tree'), copy = new OffscreenCanvas(90, 200), c = copy.getContext('2d')
      c.drawImage(canvas, 0, 0, 90, 200)
      return { ink: [...c.getImageData(0, 0, 90, 200).data].reduce((sum, value) => sum + value, 0), stretch: Number(canvas.style.getPropertyValue('--stretch')) }
    })
    const slim = await drawing()
    assert.equal(slim.stretch, 1)
    assert.ok(await firstTree.isHidden(), 'the scaled still gives way to the drawing')
    await slider('Girth').fill('8.5')
    const stout = await drawing()
    assert.ok(stout.ink > slim.ink * 1.1, 'more girth, more bark')
    await asked()
    // A morph stretches the drawing. The settings and the number under the hand stay.
    await host.evaluate(el => { el.settings = { ...el.base, redwoodHeight: 93, redwoodGirth: 5 } })
    await wait()
    assert.equal((await drawing()).stretch, 1.5)
    assert.equal(await height.inputValue(), '62')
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

    // The picture is an example of its own, never the scene. The scale marks how much of the trunk it shows.
    // Until there is one, a drawing of the foot stands in its place.
    const pictures = metres => host.evaluate(async (el, metres) => {
      const studio = el.shadowRoot.querySelector('old-growth-studio'), root = studio.shadowRoot
      root.querySelector('.picture redwood-glass').dispatchEvent(new CustomEvent('tree-shown', { detail: metres ?? undefined }))
      await studio.updateComplete
      return [!!root.querySelector('scene-glass'), root.querySelector('tree-scale').inView ?? null, !!root.querySelector('foot-drawing')]
    }, metres)
    assert.deepEqual(await pictures(null), [false, null, true])
    assert.equal(await status.count(), 0, 'a failed video leaves a drawing without a permanent wait')
    assert.deepEqual(await pictures(17), [false, 17, false])
    assert.equal(await status.count(), 0)

    // The usual pin and LFO buttons.
    await button('Pin Fallen log').click()
    await button('Pin Height').click()
    await button('Map LFO · Fog').click()
    await button('LFO A · Fog').click()
    assert.deepEqual(await host.evaluate(el => el.signals.splice(0)), [
      ['pin-setting', 'redwoodLog'], ['pin-setting', 'redwoodHeight'], ['map-lfo', { key: 'redwoodFog', bit: 1 }],
    ])
    await button('Map LFO · Fog').click()
    assert.equal(await panel.getByRole('button', { name: /^Map LFO/ }).count(), 5, 'only what does not grow the trees again')
    assert.equal(await panel.getByRole('button', { name: /^(Pin|Unpin) / }).count(), 18)

    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.oldgrowth.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    assert.deepEqual(await asked(), [])

    await checkMovedLevels(page, shell, panel, { redwoods: 9 })
    assert.deepEqual(await asked(), [])
    // A laptop shows every control without scrolling.
    await page.setViewportSize({ width: 1366, height: 768 })
    await wait()
    assert.ok(await shell.evaluate(el => { const page = el.shadowRoot.querySelector('#content'); return page.scrollHeight <= page.clientHeight + 1 }))
    // The limbs of the tree end at the scale, before its line and all the words.
    const limbs = () => panel.evaluate(el => {
      const scale = el.shadowRoot.querySelector('tree-scale'), root = scale.shadowRoot, left = (n) => n.getBoundingClientRect().left
      const end = left(root.querySelector('.axis')) + root.querySelector('redwood-glass').look().size().room * scale.clientHeight / 118
      return [left(root.querySelector('.rule')) - end, Math.min(...[...el.shadowRoot.querySelectorAll('h3, .groups flow-slider, .groups .number-entry')].map(left)) - end]
    })
    for (const width of [920, 768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const [line, words] = await limbs()
      assert.ok(Math.abs(line) < 1 && words > 4, `limbs end ${line} px before the scale and ${words} px before the words at ${width} px`)
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('section, section > div, .height, .level, .groups flow-slider, .groups .number-entry, face-picker, program-bar')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.className ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
      const lines = await panel.evaluate(el => [...el.shadowRoot.querySelectorAll('.groups flow-slider, .groups .number-entry')]
        .filter(n => (n.shadowRoot?.querySelector('label') ?? n.querySelector('.field-name')).getBoundingClientRect().height > 22)
        .map(n => n.param ?? n.dataset.setting))
      assert.deepEqual(lines, [], `every name keeps to one line at ${width} px`)
    }
    console.log('OLD GROWTH · 18 settings, treetop, looks and five widths')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
