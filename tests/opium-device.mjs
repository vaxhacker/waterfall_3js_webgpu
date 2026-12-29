import assert from 'node:assert/strict'
import { checkMovedLevels } from './moved-levels.mjs'

export async function checkOpium(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1210, height: 900 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'opium'
    shell.className = 'instrument'
    shell.heading = 'OPIUM'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'opium'
    view.standalone = true
    view.settings = view.base = { ...defaults }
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
  const shell = page.locator('#opium'), host = shell.locator('instrument-view'), panel = shell.locator('opium-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const picker = name => panel.getByRole('combobox', { name, exact: true })
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  /** What the window has asked for since the last time. */
  const asked = async () => { await wait(); return host.evaluate(el => el.writes.splice(0)) }
  const pick = async (name, kind) => {
    await picker(name).click()
    await panel.getByRole('option', { name: kind, exact: true }).click()
  }
  try {
    await button('Plant poppies').waitFor()
    await wait()
    assert.deepEqual(await asked(), [], 'opening changes nothing')
    await button('Plant poppies').click()
    assert.deepEqual(await asked(), [{ poppies: 60 }])
    assert.equal(await button('Plant poppies').count(), 0)
    assert.ok(await slider('Bloom stage').evaluate(el => el.matches(':focus')), 'the strip has the focus once the button is gone')

    // The strip takes the keyboard and the pointer as one slider.
    const stage = slider('Bloom stage'), strip = panel.locator('poppy-life')
    await stage.focus()
    await stage.press('ArrowRight')
    assert.deepEqual(await asked(), [{ poppyStage: 51 }])
    // A bolder line shows the keyboard focus. The strip gets no outline.
    const line = () => strip.evaluate(el => [getComputedStyle(el).outlineStyle, getComputedStyle(el.shadowRoot.querySelector('i')).width])
    await stage.press('Shift+Tab')
    assert.deepEqual(await line(), ['none', '2px'])
    await page.keyboard.press('Tab')
    assert.deepEqual(await line(), ['none', '4px'])
    await stage.press('End')
    assert.equal((await asked()).at(-1).poppyStage, 100)
    const box = await strip.boundingBox()
    await page.mouse.click(box.x + box.width / 4, box.y + 20)
    const { poppyStage } = (await asked()).at(-1)
    assert.ok(Math.abs(poppyStage - 25) <= 2, `a press a quarter of the way along asks for ${poppyStage}`)
    const stands = await strip.evaluate(el => {
      const root = el.shadowRoot, mark = root.querySelector('i').getBoundingClientRect(), all = root.querySelector('.strip').getBoundingClientRect()
      return (mark.x + mark.width / 2 - all.x) / all.width
    })
    assert.ok(Math.abs(stands - .25) < .02, `the line stands at ${stands}`)

    // Either end of the band mixes the ages.
    await stage.fill('50')
    await asked()
    const end = await strip.locator('.end[data-side="1"]').boundingBox()
    await page.mouse.move(end.x + 4, end.y + 50)
    await page.mouse.down()
    await page.mouse.move(end.x + 104, end.y + 50, { steps: 5 })
    await page.mouse.up()
    const mixed = (await asked()).at(-1).poppyAges
    assert.ok(mixed > 25 && mixed < 40, `pulling the band 100 px mixes the ages to ${mixed}`)

    // A second kind starts with a third of the stems, and None takes it away.
    await pick('Second poppy', 'Corn poppy')
    assert.deepEqual(await asked(), [{ poppyOther: 'Corn poppy', poppyShare: 30 }])
    await pick('Second poppy', 'None')
    assert.deepEqual(await asked(), [{ poppyShare: 0 }])
    // None also takes off an LFO that would bring the second kind back.
    await host.evaluate(el => { el.settings = el.base = { ...el.base, poppyOther: 'Corn poppy', poppyShare: 30, routes: { poppyShare: 1, mist: 2 } } })
    await pick('Second poppy', 'None')
    assert.deepEqual(await asked(), [{ poppyShare: 0, routes: { mist: 2 } }])
    assert.match(await picker('Second poppy').textContent(), /None/)

    // A slider that would do nothing cannot be moved.
    assert.equal(await panel.locator('flow-slider').count(), 18)
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 15)
    await pick('Kind of poppy', 'Scarlet fringe')
    await slider('Cut marks').press('ArrowRight')
    assert.deepEqual(await asked(), [{ poppyKind: 'Scarlet fringe' }, { poppyCuts: 1 }])
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 18)

    await button('Pin Kind of poppy').click()
    await button('Map LFO · Bloom stage').click()
    await button('LFO A · Bloom stage').click()
    await button('Map LFO · Bloom stage').click()
    assert.deepEqual(await host.evaluate(el => el.signals), [['pin-setting', 'poppyKind'], ['map-lfo', { key: 'poppyStage', bit: 1 }]])

    // The strip and the figure follow automation. The settings stay as they were set.
    await host.evaluate(el => { el.settings = { ...el.base, poppyStage: 90 } })
    await wait()
    assert.equal(await strip.locator('[data-now]').textContent(), 'Green pod')
    assert.equal(await stage.inputValue(), '50')
    assert.match(await button('Edit value · Bloom stage').textContent(), /^\s*90%\s*$/)

    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.opium.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    assert.deepEqual(await asked(), [])

    await checkMovedLevels(page, shell, panel, { poppies: 60, poppyKind: 'Scarlet fringe', poppyShare: 30, poppyCuts: 1 })
    assert.deepEqual(await asked(), [])
    for (const width of [920, 768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const ages = strip.locator('.names span:visible')
      assert.deepEqual(await ages.allTextContents(), ['Bud', 'Flower', 'Petals fall', 'Green pod', 'Dry pod'])
      assert.ok(await ages.evaluateAll(labels => {
        const boxes = labels.map(label => label.getBoundingClientRect())
        return boxes.every((a, i) => boxes.slice(i + 1).every(b =>
          a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left))
      }), `bloom labels overlap at ${width} px`)
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('header, section, .groups, .level, flow-slider, face-picker, poppy-life')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
    }
    console.log('OPIUM · 20 settings, strip, band and second kind')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
