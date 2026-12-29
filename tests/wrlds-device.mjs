import assert from 'node:assert/strict'

/** Works WRLDS.WRL through the same .base and .settings split as the desktop. */
export async function checkWrlds(page) {
  const viewport = page.viewportSize()
  const view = page.locator('#wrlds-test'), app = view.locator('wrlds-studio')
  const role = (kind, name) => view.getByRole(kind, { name, exact: true })
  const base = key => view.evaluate((el, key) => el.base[key], key)
  const changed = () => view.evaluate(el => Object.keys(el.base).filter(key => typeof el.base[key] !== 'object' && el.base[key] !== el.first[key]))
  const drag = async (target, dx, dy) => {
    const box = await target.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 5 })
    // Held still, so the wheel does not coast on.
    await page.waitForTimeout(90)
    await page.mouse.up()
  }
  await page.setViewportSize({ width: 1080, height: 860 })
  await page.evaluate(() => {
    const { defaults, Simulation, liveSettings, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'wrlds-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:640px;z-index:9999'
    const first = { ...defaults, vrMill: 1.2, vrTemple: .8, vrTowers: 2, vrShips: 4 }
    Object.assign(el, { standalone: true, app: 'wrlds', base: first, first, sim: new Simulation(), edits: 0, maps: [], readTime: () => el.sim.time })
    el.set = patch => {
      el.base = applyPatch(el.base, patch)
      el.settings = liveSettings(el.base, el.sim)
      el.playing = true
      updateWindowStyle(el.style, el.base)
    }
    el.addEventListener('tune', e => { el.edits++; el.set(e.detail) })
    el.addEventListener('map-lfo', e => el.maps.push(e.detail))
    el.set({})
    document.body.append(el)
  })
  try {
    await app.locator('world-view').waitFor()
    assert.equal(await view.evaluate(el => el.edits), 0, 'opening changes nothing')

    // Every setting has one row, across the five tabs.
    const rows = []
    for (const tab of ['Temple & windmill', 'Canvas & masonry', 'Tower row', 'Flight & primitives', 'Materials']) {
      await role('tab', tab).click()
      rows.push(...await app.evaluate(async el => { await el.updateComplete; return [...el.shadowRoot.querySelectorAll('.rows flow-slider')].map(row => row.param) }))
    }
    // Named controls show the form and finish of the current shelf item.
    for (const name of ['Orb pavilion', 'Tower pairs', 'Aircraft', 'Study', 'Windmill']) {
      await role('button', name).click()
      rows.push(...await app.evaluate(async el => {
        await el.updateComplete
        return [...el.shadowRoot.querySelectorAll('.samples [aria-pressed=true]')].map(b => b.dataset.setting)
      }))
    }
    assert.deepEqual(rows.sort(), await page.evaluate(() => [...window.model.instruments.wrlds.keys].sort()))
    assert.equal(await view.evaluate(el => el.edits), 0, 'tabs change nothing')

    // The wheels take on the chosen model, by drag, keys and scroll.
    await role('button', 'Windmill').click()
    const wheel = app.locator('thumb-wheel.across input')
    const x = await base('vrMillX')
    await drag(wheel, 50, 0)
    const dragged = await base('vrMillX')
    assert.ok(dragged > x, `${x} ${dragged}`)
    await wheel.press('ArrowLeft')
    assert.ok(Math.abs(await base('vrMillX') - (dragged - await page.evaluate(() => window.model.controls.vrMillX[3]))) < 1e-9)
    const before = await base('vrMillX')
    await wheel.hover()
    await page.mouse.wheel(0, -100)
    await page.waitForFunction(v => document.querySelector('#wrlds-test').base.vrMillX > v, before)
    assert.deepEqual(await changed(), ['vrMillX'])
    // The small deltas of a trackpad add up.
    const fine = await base('vrMillX')
    for (let i = 0; i < 24; i++) await page.mouse.wheel(0, 2)
    await page.waitForFunction(v => document.querySelector('#wrlds-test').base.vrMillX < v, fine)
    // A value from elsewhere stops a wheel that is still coasting.
    const at = await wheel.boundingBox()
    await page.mouse.move(at.x + 40, at.y + 12)
    await page.mouse.down()
    for (let i = 1; i < 6; i++) await page.mouse.move(at.x + 40 + i * 14, at.y + 12)
    await page.mouse.up()
    await view.evaluate(el => el.set({ vrMillX: -5 }))
    await page.waitForTimeout(200)
    assert.equal(await base('vrMillX'), -5)

    // A model without a heading leaves that wheel blank.
    await role('button', 'Aircraft').click()
    assert.equal(await app.locator('thumb-wheel.heading input').count(), 0)
    assert.equal(await app.locator('thumb-wheel.heading .blank').count(), 1)

    // A handle on the model sets the same value as its row.
    await role('button', 'Windmill').click()
    await page.waitForTimeout(600)
    const reach = await base('vrMillReach')
    await drag(role('slider', 'Jetty length, on the model'), 30, 6)
    assert.notEqual(await base('vrMillReach'), reach)
    // A finger that only touches a handle leaves it where it is.
    const touch = await page.context().newCDPSession(page), pulled = await base('vrMillReach')
    await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true })
    const grip = await role('slider', 'Jetty length, on the model').boundingBox()
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: grip.x + grip.width * .8, y: grip.y + grip.height / 2 }] })
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(100)
    await touch.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await touch.detach()
    assert.equal(await base('vrMillReach'), pulled)
    assert.deepEqual((await changed()).sort(), ['vrMillReach', 'vrMillX'])

    // A model the scene does not have says so, and Enter on it adds it.
    await role('button', 'Study').click()
    await view.getByText('Not in the scene: Study').waitFor()
    assert.equal(await app.locator('world-view .grip').count(), 0)
    await role('button', 'Add Study to the scene').press('Enter')
    assert.equal(await base('vrShapes'), 1)
    await app.locator('world-view .grip').first().waitFor()
    assert.equal(await app.locator('world-view .off').count(), 0)
    assert.deepEqual((await changed()).sort(), ['vrMillReach', 'vrMillX', 'vrShapes'])
    await role('button', 'Windmill').click()
    await wheel.focus()

    // The sails stand where the scene's do, not where the clock would put them.
    await view.evaluate(el => { el.readSails = () => .37; el.set({ vrSails: .5 }) })
    await page.waitForFunction(() => document.querySelector('#wrlds-test').shadowRoot.querySelector('wrlds-studio').shadowRoot.querySelector('world-view').sails === .37)

    // The control last used gets the mapping strip.
    await app.locator('footer').getByRole('button', { name: /^LFO A/ }).click()
    assert.equal(await view.evaluate(el => el.maps.length), 1)

    await role('tab', 'Materials').click()
    await role('button', 'Orb pavilion').click()
    await role('button', 'Temple form · Arcade').click()
    await role('button', 'Temple finish · Jade').press('Enter')
    assert.equal(await base('vrTempleForm'), 2)
    assert.equal(await base('vrTempleFinish'), 2)
    // The first row previews forms in this finish. The second row previews
    // finishes on this form. The shelf and samples share the settings object.
    const choices = await app.evaluate(el => {
      const icons = [...el.shadowRoot.querySelectorAll('world-icon')]
      return {
        shared: icons.every(icon => icon.settings === el.settings),
        variants: icons.slice(5).map(icon => [icon.form, icon.finish]),
      }
    })
    assert.ok(choices.shared)
    assert.deepEqual(choices.variants, [
      ...[0, 1, 2, 3].map(form => [form, 2]),
      ...[0, 1, 2, 3, 4, 5, 6].map(finish => [2, finish]),
    ])
    await role('button', 'Windmill').click()
    await role('button', 'Mill finish · Copper').click()
    assert.equal(await base('vrMillFinish'), 5)
    assert.equal(await base('vrTempleFinish'), 2)
    await role('button', 'Orb pavilion').click()
    await role('button', 'Temple finish · Original').click()
    assert.equal(await base('vrTempleFinish'), 0)
    assert.equal(await base('vrTempleForm'), 2)

    for (const width of [390, 360, 320]) {
      await page.setViewportSize({ width, height: 844 })
      await view.evaluate((el, width) => { el.style.width = `${width - 16}px` }, width)
      const menu = role('combobox', 'WRLDS settings')
      await menu.waitFor()
      const pageName = await menu.inputValue()
      await app.getByRole('button', { name: /^Next page ·/ }).click()
      assert.notEqual(await menu.inputValue(), pageName)
      await app.getByRole('button', { name: /^Previous page ·/ }).click()
      assert.equal(await menu.inputValue(), pageName)
      await role('button', 'Study').click()
      await role('button', 'Study form · Doorway').click()
      assert.equal(await base('vrStudyForm'), 1)
      await role('button', 'Orb pavilion').click()
      assert.equal(await base('vrTempleForm'), 2)
      const spill = await app.evaluate(el => { const article = el.shadowRoot.querySelector('article'); return article.scrollWidth - article.clientWidth })
      assert.ok(spill <= 0, `${width}: ${spill}`)
    }
    // A settings jump changes shelf and selects the existing finish.
    assert.equal(await app.evaluate(el => el.reveal('vrMillFinish')), true)
    assert.equal(await role('button', 'Mill finish · Copper').getAttribute('aria-pressed'), 'true')
    assert.equal(await base('vrStudyForm'), 1)
  } finally {
    await page.evaluate(() => document.querySelector('#wrlds-test').remove())
    await page.setViewportSize(viewport)
  }
}
