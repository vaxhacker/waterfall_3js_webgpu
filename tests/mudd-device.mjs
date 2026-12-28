import assert from 'node:assert/strict'
import { checkNarrowEditor } from './style-controls.mjs'
import { checkMovedLevels } from './moved-levels.mjs'

export async function checkMudd(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1210, height: 1000 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'mudd'
    shell.className = 'instrument'
    shell.heading = 'Mr. BOILS'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'mudd'
    view.standalone = true
    view.settings = view.base = applyPatch(defaults, { liquid: 'Mud', temperature: 20, boilingPoint: 100, freeze: 34 })
    view.writes = []
    view.signals = []
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    view.addEventListener('pin-setting', ({ detail }) => view.signals.push(detail))
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('#mudd'), host = shell.locator('instrument-view'), panel = shell.locator('mudd-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const picker = panel.getByRole('combobox', { name: 'Look', exact: true })
  const outcome = async () => (await panel.locator('.outcome').innerText()).replace(/\s+/g, ' ').trim()
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  /** What the window has asked for since the last time. */
  const asked = async () => { await wait(); return host.evaluate(el => el.writes.splice(0)) }
  try {
    await button('Bring to boil').waitFor()
    assert.deepEqual(await asked(), [], 'opening changes nothing')

    // The button says what it is about to do to the bath and to the ice, and does both in one step.
    assert.equal(await outcome(), 'Bath 20 → 115 °C Ice 34 → 0%')
    const face = () => panel.locator('boil-button').evaluate(el => [el.heat, el.ice, el.shadowRoot.querySelector('button').getAttribute('aria-description')])
    assert.deepEqual(await face(), [0, .34, 'Sets the bath to 115 °C and the ice to 0%.'])
    await button('Bring to boil').press('Enter')
    assert.deepEqual(await asked(), [{ temperature: 115, freeze: 0 }])
    assert.equal(await outcome(), 'Bath 115 °C Ice 0%')
    assert.deepEqual((await face()).slice(0, 2), [.75, 0], 'it glows, and the ice around it is gone')
    await button('Bring to boil').hover()
    assert.equal(await panel.locator('boil-button').evaluate(el => !!el.closest('[data-no-tips]')), true, 'no tip covers what the button does')
    assert.equal(await button('Bring to boil').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(42, 19, 10)', 'its ring stays dark under the pointer')
    // Cold air brings ice back, and the window does not blame the setting.
    await host.evaluate(el => { el.settings = { ...el.base, freeze: 25 } })
    await wait()
    assert.equal(await outcome(), 'Bath 115 °C Ice 25% from cold air')
    await host.evaluate(el => { el.settings = el.base })

    // A vent follows the hand. Escape puts it back, and bare mud is not a handle.
    const glass = panel.locator('mud-glass'), spot = vent => glass.evaluate((el, vent) => {
      const { x, y, width, height } = el.getBoundingClientRect(), found = []
      for (let clientX = x; clientX < x + width; clientX += 3) for (let clientY = y; clientY < y + height; clientY += 3)
        if (el.at({ clientX, clientY }, 6) === vent) found.push([clientX, clientY])
      return [0, 1].map(i => found.reduce((sum, at) => sum + at[i], 0) / found.length)
    }, vent)
    const drag = async (from, right, down) => {
      await page.mouse.move(...from)
      await page.mouse.down()
      await page.mouse.move(from[0] + right, from[1] + down, { steps: 5 })
    }
    const vent = 12, from = await spot(vent)
    await drag(from, 60, 30)
    await page.mouse.up()
    const moved = await asked()
    assert.ok(moved.length > 1 && moved.every(patch => Object.keys(patch).every(key => key === 'ventSpread' || key === 'ventZ')), JSON.stringify(moved))
    const to = await spot(vent)
    assert.ok(Math.abs(to[0] - from[0] - 60) < 9 && Math.abs(to[1] - from[1] - 30) < 9, `the vent went ${to[0] - from[0]}, ${to[1] - from[1]}`)
    const before = await host.evaluate(el => [el.base.ventSpread, el.base.ventZ])
    await drag(to, -50, -25)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.ok((await asked()).length > 0)
    assert.deepEqual(await host.evaluate(el => [el.base.ventSpread, el.base.ventZ]), before, 'Escape puts the vents back')
    assert.ok(await shell.isVisible(), 'and the window stays')

    // Another scene has vents of its own. The hand lets go of the old one, and Escape has nothing to put back.
    await drag(await spot(vent), 40, 20)
    assert.ok((await asked()).length > 0)
    const other = await host.evaluate(el => {
      const { ventSpread, ventZ } = el.base
      el.owner = {}
      el.settings = el.base = { ...el.base, ventSpread: 1.3, ventZ: 5.5 }
      return { ventSpread, ventZ }
    })
    await wait()
    await page.mouse.move(700, 300, { steps: 4 })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await asked(), [], 'a drag from the scene before writes nothing')
    assert.deepEqual(await host.evaluate(el => [el.base.ventSpread, el.base.ventZ]), [1.3, 5.5])
    await host.evaluate((el, other) => { el.settings = el.base = { ...el.base, ...other } }, other)

    // Wind and gravity belong to other windows, and an LFO on them still reaches the basin.
    const basin = () => glass.evaluate(el => [el.now.wind, el.now.gravity])
    await host.evaluate(el => { el.settings = { ...el.base, wind: 2.5 } })
    await wait()
    assert.equal((await basin())[0], 2.5)
    await host.evaluate(el => { el.settings = { ...el.base, gravity: 3 } })
    await wait()
    assert.equal((await basin())[1], 3)
    await host.evaluate(el => { el.settings = el.base })

    // A look says when it was changed, and is forgotten in another scene. The heat stays.
    await picker.click()
    await panel.getByRole('option', { name: 'Fine fizz', exact: true }).click()
    const [look] = await asked()
    assert.ok(look.ventCount === 48 && !['temperature', 'boilingPoint', 'freeze', 'liquid', 'ventZ'].some(key => key in look))
    assert.match(await picker.textContent(), /^\s*Fine fizz\s*$/)
    await slider('Radius').press('End')
    assert.match(await picker.textContent(), /Fine fizz\s*edited/)
    await host.evaluate(el => { el.owner = {} })
    await asked()
    assert.match(await picker.textContent(), /^\s*Choose a look\s*$/, 'another scene')

    // Clay and minerals belong to mud.
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 11)
    await host.evaluate(el => { el.settings = el.base = { ...el.base, liquid: 'Water' } })
    await wait()
    assert.deepEqual(await panel.locator('.level[data-idle]').evaluateAll(all => all.map(el => el.dataset.param)), ['clay', 'mineral'])
    await host.evaluate(el => { el.settings = el.base = { ...el.base, liquid: 'Mud' } })

    await button('Pin Bath temperature').click()
    assert.deepEqual(await host.evaluate(el => el.signals), ['temperature'])
    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.mudd.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    await checkMovedLevels(page, shell, panel, {})
    assert.deepEqual(await asked(), [])
    for (const [width, height] of [[1440, 900], [1366, 768], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      await wait()
      const [room, content] = await shell.evaluate(el => {
        const box = el.shadowRoot.querySelector('#content')
        return [box.clientHeight, box.scrollHeight]
      })
      assert.ok(content <= room, `at ${width} × ${height} everything is on one page: ${content} px in ${room}`)
    }
    const track = selector => panel.locator(selector).first().evaluate(el =>
      getComputedStyle(el.shadowRoot.querySelector('input[type=range]')).getPropertyValue('--track-height').trim())
    assert.equal(await track('.heat flow-slider'), '10px')
    assert.equal(await track('.groups flow-slider'), '6px')
    await checkNarrowEditor(page, shell, panel)
    for (const width of [768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('header, section, .groups, .level, flow-slider, boil-button, .outcome, program-bar')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
    }
    console.log('Mr. BOILS · 11 settings, BOIL, vents and looks')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
