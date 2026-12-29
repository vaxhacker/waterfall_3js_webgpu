import assert from 'node:assert/strict'
import { checkNarrowEditor } from './style-controls.mjs'
import { checkMovedLevels } from './moved-levels.mjs'

const waste = { liquid: 'Sewage', liquidB: 'Toxic waste', liquidMix: 40, wastePulse: .5 }

export async function checkToxic(page) {
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'toxic'
    shell.className = 'instrument'
    shell.heading = 'TOXIC'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'toxic'
    view.standalone = true
    view.settings = view.base = { ...defaults }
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
  const shell = page.locator('#toxic'), host = shell.locator('instrument-view'), panel = shell.locator('toxic-studio')
  const button = (name) => panel.getByRole('button', { name, exact: true })
  const slider = (name) => panel.getByRole('slider', { name, exact: true })
  const picker = panel.getByRole('combobox', { name: 'Look', exact: true })
  const wait = () => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  /** What the window has asked for since the last time. */
  const asked = async () => { await wait(); return host.evaluate((el) => el.writes.splice(0)) }
  const use = async (patch) => {
    await host.evaluate((el, patch) => { el.settings = el.base = window.model.applyPatch(el.base, patch) }, patch)
    await wait()
  }
  const now = (key) => host.evaluate((el, key) => el.base[key], key)
  const boxOf = (name) => panel.locator(name).boundingBox()
  /** A drag from one place of an element to another, both as shares of its size. */
  const drag = async (box, from, to, release = true) => {
    const at = ([x, y]) => [box.x + x * box.width, box.y + y * box.height]
    await page.mouse.move(...at(from))
    await page.mouse.down()
    await page.mouse.move(...at([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]), { steps: 3 })
    await page.mouse.move(...at(to), { steps: 3 })
    if (release) await page.mouse.up()
  }
  const last = async (key) => (await asked()).filter((patch) => key in patch).at(-1)?.[key]
  const near = (value, wanted, by, what) => assert.ok(Math.abs(value - wanted) <= by, `${what}: ${value} instead of ${wanted}`)
  try {
    await button('Pour sewage').waitFor()
    assert.deepEqual(await asked(), [], 'opening changes nothing')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 0, 'nothing to set without waste')
    for (const [part, x, y] of [['outfall-glass', .5, .8], ['sight-tube', .5, .1], ['panel-meter >> nth=0', .5, .3], ['pulse-strip', .5, .4]]) await drag(await boxOf(part), [x, y], [x + .1, y + .1])
    assert.deepEqual(await asked(), [], 'drawings at rest take no press')

    await button('Pour toxic waste').click()
    assert.equal((await asked())[0].liquid, 'Toxic waste')
    assert.equal(await panel.getByRole('button', { name: 'Toxic waste is in this scene' }).getAttribute('aria-pressed'), 'true')
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 6, 'sludge belongs to sewage, and the frequency waits for a pulse')
    await panel.getByRole('button', { name: 'Toxic waste is in this scene' }).click()
    assert.deepEqual(await asked(), [])
    await button('Pour sewage').click()
    assert.equal((await asked())[0].liquid, 'Sewage', 'one waste takes the place of the other')
    await use(waste)
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 8)

    // The water: down is faster, to the right is larger, and Escape puts both back.
    const water = await boxOf('outfall-glass'), clump = await now('flocSize'), travel = await now('flocTravel')
    await drag(water, [.4, .7], [.6, .8], false)
    const pulled = await asked()
    assert.ok(pulled.at(-1).flocSize > clump && pulled.at(-1).flocTravel > travel, JSON.stringify(pulled.at(-1)))
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual([await now('flocSize'), await now('flocTravel')], [clump, travel])
    await asked()
    // The far ends of the water are the ends of both settings.
    await drag(water, [.4, .7], [1.6, 1.8])
    assert.deepEqual([await now('flocSize'), await now('flocTravel')], [6, 2])
    await use({ flocSize: 1, flocTravel: .67 })
    await asked()

    // Each drawing sets the same value as the slider beside it.
    const tube = await boxOf('sight-tube')
    await use({ scum: 0, sludge: 0 })
    await drag(tube, [.5, .02], [.5, .22])
    near(await last('scum'), .75, .06, 'scum from the top')
    await drag(tube, [.5, .97], [.5, .72])
    near(await last('sludge'), .5, .05, 'sludge from the foot')
    assert.equal(await slider('Suspended sludge').inputValue(), String(await now('sludge')))
    const glow = await boxOf('panel-meter >> nth=0'), flecks = await boxOf('panel-meter >> nth=1')
    await page.mouse.click(glow.x + glow.width / 2, glow.y + glow.height * .3)
    near(await last('wasteGlow'), 3, .05, 'the middle of the scale')
    // The mark and the needle are where the hand is in the very next picture.
    await use({ wastePulse: 0 })
    for (const [part, key, most] of [['panel-meter >> nth=0', 'wasteGlow', 6], ['panel-meter >> nth=1', 'wasteFlecks', 2]]) {
      const face = await boxOf(part)
      for (const x of [.25, .7]) {
        await page.mouse.click(face.x + face.width * x, face.y + face.height * .4)
        await wait()
        const [value, mark, needle] = await panel.locator(part).evaluate((el) => [el.value,
          ...['g:not(.needle)', '.needle'].map((name) => Number(/rotate\(([-\d.]+)/.exec(el.renderRoot.querySelector(name).getAttribute('transform'))[1]))])
        assert.equal(value, await now(key))
        assert.ok(x < .5 ? value < most / 2 : value > most / 2, `${key} ${value}`)
        near(needle, mark, .02, `${key}: the needle and its mark`)
      }
    }
    await use({ wastePulse: .5 })
    await asked()
    await drag(flecks, [.5, .3], [1.2, .9])
    assert.equal(await last('wasteFlecks'), 2, 'past its end it stays there')
    const strip = await boxOf('pulse-strip')
    await drag(strip, [.3, .3], [1.3, 1.3])
    assert.deepEqual([await now('wastePulse'), await now('wasteRate')], [1, 3])
    await slider('Pulse frequency').press('ArrowLeft')
    near(await now('wasteRate'), 2.99, 1e-9, 'one step of the keyboard')
    await asked()

    // A hand on a drawing lets go when another scene comes, and writes nothing into it.
    for (const [part, x, y] of [['outfall-glass', .4, .7], ['sight-tube', .5, .3], ['sight-tube', .5, .9], ['panel-meter >> nth=0', .5, .3], ['panel-meter >> nth=1', .5, .3], ['pulse-strip', .4, .4]]) {
      await use({ ...waste, scum: .75, sludge: .8, flocSize: 1, flocTravel: .67, wasteGlow: 2, wasteFlecks: 1, wastePulse: .5, wasteRate: 1 })
      const box = await boxOf(part)
      await drag(box, [x, y], [x + .1, y + .1], false)
      assert.ok((await asked()).length, `${part} is in the hand`)
      await host.evaluate((el) => {
        el.settings = el.base = window.model.applyPatch(el.base, { scum: .3, sludge: .3, flocSize: 2, flocTravel: 0, wasteGlow: 1, wasteFlecks: .5, wastePulse: .2, wasteRate: 2 })
        el.owner = {}
      })
      await wait()
      await page.mouse.move(box.x + .6 * box.width, box.y + .6 * box.height, { steps: 3 })
      await page.keyboard.press('Escape')
      await page.mouse.up()
      assert.deepEqual(await asked(), [], `${part} lets go in another scene`)
    }
    // The next press takes hold again.
    await drag(await boxOf('sight-tube'), [.5, .1], [.5, .2])
    assert.ok((await asked()).length)

    // A look sets every value here, says when it was changed, and is forgotten in another scene.
    await picker.click()
    await panel.getByRole('option', { name: 'Reactor leak', exact: true }).click()
    const [look] = await asked()
    assert.equal(Object.keys(look).length, 8)
    assert.match(await picker.textContent(), /^\s*Reactor leak\s*$/)
    await slider('Surface scum').press('End')
    assert.match(await picker.textContent(), /Reactor leak\s*edited/)
    await host.evaluate((el) => { el.owner = {} })
    await asked()
    assert.match(await picker.textContent(), /^\s*Choose a look\s*$/, 'another scene')
    const loaded = await now('scum')
    await host.evaluate((el) => { el.origin = el.base })
    for (const name of ['Dead channel', 'Storm drain']) {
      await picker.click()
      await panel.getByRole('option', { name, exact: true }).click()
      await asked()
    }
    assert.match(await picker.textContent(), /^\s*Storm drain\s*$/)
    await host.evaluate((el) => { el.settings = el.base = el.origin })
    await wait()
    assert.match(await picker.textContent(), /^\s*Choose a look\s*$/, 'two looks, then Reset all')
    assert.equal(await now('scum'), loaded)

    // Without the liquid the values stay as they were.
    const set = await host.evaluate((el) => el.base.scum)
    await use({ liquid: 'Water', liquidMix: 0 })
    assert.equal(await panel.getByRole('slider', { disabled: false }).count(), 0)
    assert.equal(await now('scum'), set)
    await use(waste)

    await button('Pin Surface scum').click()
    assert.deepEqual(await host.evaluate((el) => el.signals), ['scum'])
    const missing = await host.evaluate(async (el) => {
      const { instruments, revealSetting } = window.model, lost = []
      for (const key of instruments.toxic.keys) if (!(await revealSetting(el, key))) lost.push(key)
      return lost
    })
    assert.deepEqual(missing, [], 'search reaches every control')
    await asked()
    await checkMovedLevels(page, shell, panel, waste)
    assert.deepEqual(await asked(), [])
    for (const [width, height] of [[1440, 900], [1366, 768], [1280, 720]]) {
      await page.setViewportSize({ width, height })
      await wait()
      const [room, content] = await shell.evaluate((el) => {
        const box = el.shadowRoot.querySelector('#content')
        return [box.clientHeight, box.scrollHeight]
      })
      assert.ok(content <= room, `at ${width} × ${height} everything is on one page: ${content} px in ${room}`)
    }
    await checkNarrowEditor(page, shell, panel)
    for (const width of [768, 520, 390, 320]) {
      await page.setViewportSize({ width, height: 815 })
      await wait()
      const wide = await panel.evaluate((el) => [el, ...el.shadowRoot.querySelectorAll('header, section, .basin, .sample, .glow, .names, .level, flow-slider, program-bar')]
        .filter((n) => n.scrollWidth > n.clientWidth + 1).map((n) => n.param ?? (n.className || n.localName)))
      assert.deepEqual(wide, [], `${width} px`)
    }
    console.log('TOXIC · 8 settings, the outfall, tube, meters, pulse strip and looks')
  } finally {
    await shell.evaluate((el) => el.remove())
    await page.setViewportSize(original)
  }
}
