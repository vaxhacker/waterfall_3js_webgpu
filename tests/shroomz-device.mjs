import assert from 'node:assert/strict'
import { checkNarrowEditor } from './style-controls.mjs'
import { checkMovedLevels } from './moved-levels.mjs'
import { checkShroomPlay } from './shroomz-play.mjs'

export async function checkShroomz(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1210, height: 1000 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'shroomz'
    shell.className = 'instrument'
    shell.heading = 'SHROOMZ'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'shroomz'
    view.standalone = true
    view.settings = view.base = view.origin = { ...defaults }
    view.watchVideo = (canvas, shot) => { view.canvas = canvas; view.shot = shot; return () => { view.shot = undefined } }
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
  const shell = page.locator('#shroomz'), host = shell.locator('instrument-view'), panel = shell.locator('shroomz-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const kind = name => panel.getByRole('radio', { name, exact: true })
  const picker = panel.getByRole('combobox', { name: 'Look', exact: true })
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  /** What the window has asked for since the last time. */
  const asked = async () => { await wait(); return host.evaluate(el => el.writes.splice(0)) }
  const focused = locator => locator.evaluate(el => el.matches(':focus'))
  try {
    await button('Plant mushrooms').waitFor()
    assert.deepEqual(await asked(), [], 'opening changes nothing')
    assert.ok(await host.evaluate(el => el.shot?.shrooms === 'example' && el.shot.dark() === false), 'opens directly on the scene model')
    assert.equal(await panel.locator('img, picture, a[href]').count(), 0, 'no image gallery or outbound links')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 3, 'only mushrooms, tendrils and spores move on a bare bank')
    await button('Plant mushrooms').click()
    assert.deepEqual(await asked(), [{ fungi: 32 }])
    assert.equal(await button('Plant mushrooms').count(), 0)
    assert.ok(await focused(slider('Mushrooms')), 'the number of mushrooms has the focus once the button is gone')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), await panel.locator('flow-slider').count())

    // The kinds are one group of nine, for the pointer and for the keys.
    await kind('Fly agaric').click()
    await kind('Fly agaric').press('ArrowRight')
    await kind('Chanterelle').press('Home')
    await kind('Prism').press('ArrowLeft')
    assert.deepEqual(await asked(), [{ mushroom: 'Fly agaric' }, { mushroom: 'Chanterelle' }, { mushroom: 'Prism' }, { mushroom: 'Mixed grove' }], 'the row goes round')
    assert.ok(await focused(kind('Mixed grove')))
    assert.equal(await panel.getByRole('radio', { checked: true }).count(), 1)
    assert.equal(await panel.locator('shroom-row svg').count(), 9)
    for (const pageName of ['Shape', 'Color', 'Grove']) {
      await button(pageName).click()
      assert.equal(await panel.locator('.caption strong').textContent(), 'Mixed grove')
      assert.equal(await panel.locator('shroom-row').evaluate(el => el.kind), 'Mixed grove')
    }
    assert.deepEqual(await asked(), [], 'changing pages preserves the selected specimen')

    // The black light belongs to the picture. The scene never hears of it.
    await button('Black light').click()
    assert.equal(await button('Black light').getAttribute('aria-pressed'), 'true')
    assert.ok(await panel.locator('shroom-glass').evaluate(el => el.dark))
    assert.deepEqual(await asked(), [])
    await button('Black light').click()
    assert.equal(await host.evaluate(el => el.shot.dark()), false)

    // Inspect is a camera on the same 3D geometry. It never changes a scene.
    await button('Inspect').click()
    assert.equal(await panel.locator('shroom-glass').getAttribute('label'), 'Live model of Morel', 'name the specimen in the mixed grove')
    assert.equal(await slider('Ridges').count(), 1)
    const turn = panel.getByRole('group', { name: 'Rotate mushroom' })
    assert.ok(await focused(turn), 'arrow keys can turn the model immediately')
    await turn.press('ArrowRight')
    await turn.press('ArrowDown')
    await button('Zoom in').click()
    const orbit = await host.evaluate(el => el.shot.inspect())
    assert.ok(orbit.yaw > 0 && orbit.pitch < 0 && orbit.zoom > 1)
    assert.ok(await host.evaluate(el => el.canvas.isConnected), 'the original canvas remains connected')
    await button('Reset view').click()
    assert.equal(await host.evaluate(el => el.shot.inspect().zoom), 1)
    await turn.press('Escape')
    assert.ok(await focused(button('Inspect')), 'Escape restores the trigger')
    assert.equal(await host.evaluate(el => el.shot.inspect()), undefined)
    assert.equal(await panel.locator('shroom-glass').getAttribute('label'), 'Live model of Mixed grove')
    assert.deepEqual(await asked(), [])

    // A look says when it was changed, and is forgotten in another scene.
    await picker.click()
    await panel.getByRole('option', { name: 'Fairy ring', exact: true }).click()
    assert.equal((await asked())[0].mushroom, 'Fly agaric')
    assert.match(await picker.textContent(), /^\s*Fairy ring\s*$/)
    await slider('Spots').press('End')
    assert.equal(await panel.locator('shroom-glass').getAttribute('label'), 'Live model of Fly agaric')
    assert.match(await picker.textContent(), /Fairy ring\s*edited/)
    await host.evaluate(el => { el.owner = {} })
    await asked()
    assert.match(await picker.textContent(), /^\s*Choose a look\s*$/, 'another scene')
    const edited = await host.evaluate(el => el.base)
    await picker.click()
    await panel.getByRole('option', { name: 'Spilled ink', exact: true }).click()
    assert.match(await picker.textContent(), /^\s*Spilled ink\s*$/)
    await host.evaluate(el => { el.settings = el.base = el.origin })
    await wait()
    assert.match(await picker.textContent(), /^\s*Choose a look\s*$/, 'after Reset all')
    await host.evaluate((el, edited) => { el.settings = el.base = edited }, edited)
    await asked()

    await button('Pin Kind of mushroom').click()
    assert.deepEqual(await host.evaluate(el => el.signals), ['mushroom'])
    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.shroomz.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    for (const name of ['Shape', 'Color', 'Motion', 'Grove']) {
      await button(name).click()
      await checkMovedLevels(page, shell, panel, { fungi: 32, capStripes: 65, shroomSway: 12, bioGlow: 1 })
    }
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
    await checkNarrowEditor(page, shell, panel)
    for (const width of [768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('header, section, .legend, .views, .tools, nav, .play, .groups, .level, flow-slider, shroom-row, program-bar')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
    }
    await kind('Morel').click()
    assert.deepEqual(await asked(), [{ mushroom: 'Morel' }])
    assert.ok(await slider('Ridges').isVisible())
    await kind('Prism').click()
    await kind('Prism').press('ArrowDown')
    assert.ok(await focused(kind('Fly agaric')), 'down to the second row on a phone')
    await page.evaluate(checkShroomPlay)
    console.log('SHROOMZ · live models, 36 sliders, three pads, nine kinds, black light, swapping and saved looks')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
