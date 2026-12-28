import assert from 'node:assert/strict'
import { checkMovedLevels } from './moved-levels.mjs'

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
    view.settings = view.base = view.origin = { ...defaults }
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
    await pick('Second palm', 'Fan')
    assert.deepEqual(await asked(), [{ palmOther: 'Fan', palmShare: 30 }])
    await kind('Fan').click()
    assert.deepEqual(await asked(), [{ palmKind: 'Fan', palmOther: 'Jungle' }])
    await host.evaluate(el => { el.settings = el.base = { ...el.base, routes: { palmShare: 1, mist: 2 } } })
    await pick('Second palm', 'None')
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
    await page.mouse.move(x + 200, y, { steps: 6 })
    await page.mouse.up()
    assert.equal((await asked()).at(-1).palmWind, 100)
    assert.equal(await fronds.locator('[data-now]').textContent(), 'Storm')

    // Where they stand, all in the first column.
    await pick('Where they stand', 'On the cliff')
    await slider('Side').press('ArrowLeft')
    await slider('Distance').press('ArrowRight')
    await slider('Spread').press('End')
    const seed = panel.getByRole('textbox', { name: 'Arrangement', exact: true })
    await seed.fill('1')
    await seed.press('Enter')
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
    await host.evaluate(el => { el.owner = {} })
    await asked()
    assert.match(await picker('Look').textContent(), /^\s*Choose a look\s*$/, 'another scene')
    const edited = await host.evaluate(el => el.base)
    await pick('Look', 'Beach at noon')
    await pick('Look', 'Still lagoon')
    await asked()
    assert.match(await picker('Look').textContent(), /^\s*Still lagoon\s*$/)
    await host.evaluate(el => { el.settings = el.base = el.origin })
    await wait()
    assert.match(await picker('Look').textContent(), /^\s*Choose a look\s*$/, 'two looks, then Reset all')
    await host.evaluate((el, edited) => { el.settings = el.base = edited }, edited)
    await wait()

    await button('Pin Kind of palm').click()
    await button('Map LFO · Wind').click()
    await button('LFO A · Wind').click()
    await button('Map LFO · Wind').click()
    assert.deepEqual(await host.evaluate(el => el.signals), [['pin-setting', 'palmKind'], ['map-lfo', { key: 'palmWind', bit: 1 }]])

    // The fronds follow automation, and the figure shows the live value. The settings stay as they were set.
    await host.evaluate(el => { el.settings = { ...el.base, palmWind: 0 } })
    await wait()
    assert.equal(await fronds.locator('[data-now]').textContent(), 'Still')
    const figure = button('Edit value · Wind')
    assert.match(await figure.textContent(), /^\s*0%\s*$/)
    await figure.click()
    assert.equal(await panel.getByLabel('Exact value · Wind').inputValue(), String(look.palmWind), 'typing starts from the set value')
    await page.keyboard.press('Escape')

    const missing = await host.evaluate(async el => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.frondz.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    assert.deepEqual(await asked(), [])

    await checkMovedLevels(page, shell, panel, { palms: 12 })
    assert.deepEqual(await asked(), [])
    for (const [width, height] of [[1600, 1000], [1440, 900], [1366, 768], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      await wait()
      const [room, content] = await page.locator('studio-window#frondz').evaluate(el => {
        const box = el.shadowRoot.querySelector('#content')
        return [box.clientHeight, box.scrollHeight]
      })
      assert.ok(content <= room, `at ${width} × ${height} everything is on one page: ${content} px in ${room}`)
    }
    for (const width of [920, 768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const wide = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll('header, section, .groups, .level, flow-slider, .number-entry, face-picker, program-bar')]
        .filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName))
      assert.deepEqual(wide, [], `${width} px`)
    }
    console.log('FRONDZ · 34 settings, horizon, wind, placement and looks')
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
