import assert from 'node:assert/strict'

export async function checkFrondz(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1210, height: 1000 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'frondz'
    shell.className = 'instrument'
    shell.heading = 'FRONDZ'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'frondz'
    view.standalone = true
    view.settings = view.base = { ...defaults }
    view.writes = []
    view.signals = []
    view.turns = []
    view.rig = { auto: true, orbitBy: (x, y) => view.turns.push([x, y]) }
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    for (const event of ['map-lfo', 'pin-setting'])
      view.addEventListener(event, ({ detail }) => view.signals.push([event, detail]))
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('#frondz'), host = shell.locator('instrument-view'), panel = shell.locator('frondz-studio')
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const picker = name => panel.getByRole('combobox', { name, exact: true })
  const kind = name => panel.getByRole('radio', { name, exact: true })
  const wait = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  /** What the window has asked for since the last time. */
  const asked = async () => { await wait(); return host.evaluate(el => el.writes.splice(0)) }
  const pick = async (name, option) => {
    await picker(name).click()
    await panel.getByRole('option', { name: option, exact: true }).click()
  }
  const focused = locator => locator.evaluate(el => el.matches(':focus'))
  try {
    await button('Plant palms').waitFor()
    await wait()
    assert.deepEqual(await asked(), [], 'opening changes nothing')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 1, 'only Palms moves on a bare bank')
    await button('Plant palms').click()
    assert.deepEqual(await asked(), [{ palms: 12 }])
    assert.equal(await button('Plant palms').count(), 0)
    assert.ok(await focused(slider('Palms')), 'the number of palms has the focus once the button is gone')
    const sliders = await panel.locator('flow-slider').count()
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), sliders)

    // The horizon is one group of six, for the pointer and for the keys.
    await kind('Royal').click()
    assert.deepEqual(await asked(), [{ palmKind: 'Royal' }])
    await kind('Royal').press('ArrowLeft')
    await kind('Coconut').press('ArrowLeft')
    assert.deepEqual(await asked(), [{ palmKind: 'Coconut' }, { palmKind: 'Jungle' }], 'the row goes round')
    assert.ok(await focused(kind('Jungle')))
    assert.equal(await panel.getByRole('radio', { checked: true }).count(), 1)

    // A second kind starts with a third of the palms. Choosing it as the first makes the two change places.
    await pick('Mixed with', 'Fan')
    assert.deepEqual(await asked(), [{ palmOther: 'Fan', palmShare: 30 }])
    await kind('Fan').click()
    assert.deepEqual(await asked(), [{ palmKind: 'Fan', palmOther: 'Jungle' }])
    await host.evaluate(el => { el.settings = el.base = { ...el.base, routes: { palmShare: 1, mist: 2 } } })
    await pick('Mixed with', 'None')
    assert.deepEqual(await asked(), [{ palmShare: 0, routes: { mist: 2 } }], 'None also takes off what moves the share')

    // The fronds set the same wind as the slider. A drag that is taken back leaves it alone.
    const fronds = panel.locator('wind-fronds'), foot = i => fronds.evaluate((el, at) => {
      const box = el.shadowRoot.querySelectorAll('svg')[at].getBoundingClientRect()
      return [box.x + box.width / 2, box.y + box.height / 2]
    }, i)
    await page.mouse.click(...await foot(4))
    assert.deepEqual(await asked(), [{ palmWind: 50 }])
    assert.equal(await slider('Wind').inputValue(), '50')
    assert.equal(await fronds.locator('[data-now]').textContent(), 'Gusts')
    const [x, y] = await foot(4)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 400, y, { steps: 6 })
    await page.mouse.up()
    assert.equal((await asked()).at(-1).palmWind, 100)
    assert.equal(await fronds.locator('[data-now]').textContent(), 'Storm')

    // Where they stand, all in the first column.
    await pick('Where they stand', 'On the cliff')
    await slider('Side').press('ArrowLeft')
    await slider('Distance').press('ArrowRight')
    await slider('Spread').press('End')
    await slider('Arrangement').press('ArrowRight')
    assert.deepEqual(await asked(), [{ palmPlace: 'On the cliff' }, { palmSide: -.05 }, { palmDistance: .05 }, { palmSpread: 2 }, { palmSeed: 1 }])
    assert.equal(await panel.getByRole('button', { name: 'Map LFO · Side' }).count(), 0, 'nothing automatic moves a tree')

    // A look leaves the arrangement alone, and says when it was changed.
    await pick('Look', 'Royal drive')
    const [look] = await asked()
    assert.equal(look.palmKind, 'Royal')
    assert.ok(!('palmSeed' in look))
    assert.match(await picker('Look').textContent(), /^\s*Royal drive\s*$/)
    await slider('Fruit').press('End')
    assert.match(await picker('Look').textContent(), /Royal drive\s*edited/)
    await asked()

    // A drag on the picture turns the camera and stops its own orbit.
    const scene = await panel.locator('scene-look').boundingBox()
    await page.mouse.move(scene.x + 200, scene.y + 150)
    await page.mouse.down()
    await page.mouse.move(scene.x + 300, scene.y + 170, { steps: 4 })
    await page.mouse.up()
    const [auto, turned] = await host.evaluate(el => [el.rig.auto, el.turns.reduce(([a, b], [c, d]) => [a + c, b + d], [0, 0])])
    assert.equal(auto, false)
    assert.ok(turned[0] > 85 && turned[0] <= 100 && turned[1] > 14 && turned[1] <= 20, `turned by ${turned}`)
    assert.deepEqual(await asked(), [])

    await button('Pin Kind of palm').click()
    await button('Map LFO · Wind').click()
    await button('LFO A · Wind').click()
    await button('Map LFO · Wind').click()
    assert.deepEqual(await host.evaluate(el => el.signals), [['pin-setting', 'palmKind'], ['map-lfo', { key: 'palmWind', bit: 1 }]])

    // The fronds follow automation. The settings stay as they were set.
    await host.evaluate(el => { el.settings = { ...el.base, palmWind: 0 } })
    await wait()
    assert.equal(await fronds.locator('[data-now]').textContent(), 'Still')
    assert.equal(await panel.getByLabel('Live Wind').textContent(), '→ 0%')

    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.frondz.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    assert.deepEqual(await asked(), [])

    for (const width of [920, 768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('header, section, .groups, .level, flow-slider, face-picker, program-bar')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
    }
    console.log('FRONDZ · 34 settings, horizon, wind, placement and looks')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
