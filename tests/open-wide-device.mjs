import assert from 'node:assert/strict'
import { checkMovedLevels } from './moved-levels.mjs'

export async function checkOpenWide(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'openwide'
    shell.className = 'instrument'
    shell.heading = 'OPEN WIDE'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'openwide'
    view.standalone = true
    view.settings = view.base = { ...defaults, wetness: 50 }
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
  const shell = page.locator('#openwide'), host = shell.locator('instrument-view'), panel = shell.locator('open-wide-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const picker = panel.getByRole('combobox', { name: 'Look', exact: true })
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  /** What the window has asked for since the last time, as one patch. */
  const asked = async () => { await wait(); return Object.assign({}, ...await host.evaluate(el => el.writes.splice(0))) }
  const set = patch => host.evaluate((el, patch) => { el.settings = el.base = { ...el.base, ...patch } }, patch)
  const drag = async (locator, across, down, from = [.5, .5]) => {
    const box = await locator.boundingBox(), x = box.x + from[0] * box.width, y = box.y + from[1] * box.height
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + across / 2, y + down / 2, { steps: 3 })
    await page.mouse.move(x + across, y + down, { steps: 3 })
    await page.mouse.up()
    return asked()
  }
  try {
    await button('Carve a face').waitFor()
    assert.match(await button('Carve a face').locator('small').textContent(), /jaw, teeth and eyes/i)
    assert.deepEqual(await asked(), {}, 'opening changes nothing')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 2, 'without a face only its size and the turn of the head move')
    assert.equal(await panel.locator('.grip').count(), 0)
    assert.deepEqual(await drag(panel.locator('tooth-chart'), 60, 0), {}, 'and nothing can be pulled')
    await button('Carve a face').click()
    assert.deepEqual(await asked(), { maskScale: 1.5 })
    assert.equal(await button('Carve a face').count(), 0)
    assert.ok(await slider('Size').evaluate(el => el.matches(':focus')), 'the size has the focus once the button is gone')

    // Every handle sets its own settings and nothing else.
    const grips = { crown: ['maskCrane'], cheek: ['maskCheeks'], socket: ['maskEyes'], gaze: ['maskLook', 'maskPop'], tooth: ['maskBite', 'maskOdd'], jaw: ['maskJaw', 'maskWidth'] }
    assert.equal(await panel.locator('.grip').count(), Object.keys(grips).length)
    for (const [part, keys] of Object.entries(grips)) {
      const changed = Object.keys(await drag(panel.locator(`.grip[data-part=${part}]`), part === 'cheek' ? 30 : 12, part === 'crown' ? -30 : 24))
      assert.ok(changed.length > 0 && changed.every(key => keys.includes(key)), `${part}: ${changed}`)
    }
    // The face turns in the window, never in the scene.
    const head = panel.getByRole('slider', { name: 'Turn the head', exact: true }), before = await head.getAttribute('aria-valuetext')
    assert.deepEqual(await drag(head, 90, 0, [.08, .5]), {})
    assert.notEqual(await head.getAttribute('aria-valuetext'), before)
    await head.press('Home')
    assert.equal(await head.getAttribute('aria-valuetext'), before)

    await set({ maskFangs: 9, maskBite: .6, maskTusks: .5, maskJaw: 1, maskRibs: 2, maskRibSpan: 1, maskLook: 0, maskPop: .8, maskHue: 180, maskTint: .5 })
    await wait()
    const chart = panel.locator('tooth-chart'), film = panel.locator('bone-film'), lamps = panel.locator('gaze-lamps')
    assert.ok((await drag(chart, 40, 2, [.5, .4])).maskFangs > 9, 'more teeth')
    assert.ok((await drag(chart, 2, 30, [.5, .4])).maskBite > .6, 'longer teeth')
    assert.ok((await drag(chart, 0, -15, [.5, .9])).maskTusks > .5, 'longer lower fangs')
    assert.equal((await drag(film, 0, 62)).maskRibs, 4)
    const spread = await drag(film, 30, 0, [.7, .5])
    assert.ok(spread.maskRibSpan > 1, `wider ribs: ${JSON.stringify(spread)}`)
    const aim = await drag(lamps, 30, 0, [.75, .5])
    assert.ok(aim.maskLook > 0, `apart: ${JSON.stringify(aim)}`)
    assert.ok((await drag(lamps, 0, 30, [.75, .5])).maskPop > .8, 'out')
    const shade = await drag(panel.locator('shade-guide'), 20, 0, [.5, .3])
    assert.ok(shade.maskHue > 180 && Object.keys(shade).every(key => ['maskHue', 'maskTint'].includes(key)), 'along the fan')

    // Escape puts back what a drag had when it began.
    await set({ maskJaw: 1, maskWidth: 1 })
    await wait()
    const grip = await panel.locator('.grip[data-part=jaw]').boundingBox()
    await page.mouse.move(grip.x + 17, grip.y + 17)
    await page.mouse.down()
    await page.mouse.move(grip.x + 17, grip.y + 70, { steps: 4 })
    assert.notEqual((await asked()).maskJaw, 1)
    await panel.locator('.grip[data-part=jaw]').dispatchEvent('pointercancel', { pointerId: 1, isPrimary: true, bubbles: true })
    await page.mouse.up()
    assert.equal((await asked()).maskJaw, 1, 'a drag the browser takes away is put back')

    // A drag ends with its scene. Neither the rest of the way nor Escape writes the old values into the next one.
    for (const [part, place] of [['.grip[data-part=jaw]', [.5, .5]], ['tooth-chart', [.5, .4]], ['bone-film', [.7, .5]], ['gaze-lamps', [.75, .5]], ['shade-guide', [.5, .3]]]) {
      // From the middle, because an earlier drag may have reached a limit.
      await set({ maskJaw: 1, maskWidth: 1, maskFangs: 9, maskBite: .6, maskTusks: .5, maskRibs: 2, maskRibSpan: 1, maskLook: 0, maskPop: .8, maskHue: 180, maskTint: .5 })
      await wait()
      const box = await panel.locator(part).boundingBox(), x = box.x + place[0] * box.width, y = box.y + place[1] * box.height
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 12, y + 20, { steps: 4 })
      assert.notDeepEqual(await asked(), {}, `${part} moves`)
      await host.evaluate(el => {
        el.owner = {}
        el.settings = el.base = { ...el.base, maskJaw: .4, maskWidth: 1.2, maskFangs: 14, maskRibs: 4, maskHue: 40, maskTint: .9 }
      })
      await wait()
      await page.mouse.move(x + 25, y + 34, { steps: 3 })
      await page.mouse.up()
      assert.deepEqual(await asked(), {}, `${part} lets go in another scene`)
    }

    // A look says when it was changed, and is forgotten in another scene.
    await picker.click()
    await panel.getByRole('option', { name: 'Neon fossil', exact: true }).click()
    await asked()
    assert.match(await picker.textContent(), /^\s*Neon fossil\s*$/)
    await slider('Brow height').press('End')
    assert.match(await picker.textContent(), /Neon fossil\s*edited/)
    await host.evaluate(el => { el.owner = {} })
    await asked()
    assert.match(await picker.textContent(), /^\s*Choose a look\s*$/, 'another scene')

    await button('Pin Jaw length').click()
    assert.deepEqual(await host.evaluate(el => el.signals), ['maskJaw'])
    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.openwide.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    await checkMovedLevels(page, shell, panel, { maskScale: 1, maskFangs: 9, maskJaw: 1, maskRibs: 2, maskPop: 1, maskGlow: 1, maskRegalia: 0, wetness: 50 })
    assert.deepEqual(await asked(), {})
    for (const [width, height] of [[1440, 900], [1366, 768], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      await wait()
      const [room, content] = await shell.evaluate(el => {
        const box = el.shadowRoot.querySelector('#content')
        return [box.clientHeight, box.scrollHeight]
      })
      assert.ok(content <= room, `at ${width} × ${height} everything is on one page: ${content} px in ${room}`)
    }
    for (const width of [900, 768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('section, .cabinet, .tray, .level, flow-slider, tooth-chart, program-bar')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
    }
    console.log('OPEN WIDE · 27 settings, six handles, chart, film, lamps, shades and looks')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
