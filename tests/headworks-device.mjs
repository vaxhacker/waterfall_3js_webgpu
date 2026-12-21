import assert from 'node:assert/strict'

/** Run the actual simulation through the same .base and .settings split as
 * the desktop. No renderer is needed to measure this hydraulic section. */
export async function checkHeadworks(page) {
  const viewport = page.viewportSize()
  const view = page.locator('#headworks-test')
  const device = view.locator('headworks-studio')
  const display = device.locator('headworks-display')
  const control = (role, name) => device.getByRole(role, { name, exact: true })
  const gate = control('slider', 'Vertical gate target')
  const power = control('button', 'Headworks power')
  const preset = control('combobox', 'Gate preset')
  const base = key => view.evaluate((el, key) => el.base[key], key)
  const patch = (values, seconds = 0) => view.evaluate((el, args) => el.set(...args), [values, seconds])
  const readings = () => display.locator('.stages dd').allTextContents()
  const status = () => display.locator('h2 b').textContent()
  await page.setViewportSize({ width: 1080, height: 860 })
  await page.evaluate(() => {
    const { defaults, Simulation, liveSettings, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'headworks-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:900px;max-height:100dvh;overflow:auto;z-index:9999'
    Object.assign(el, { standalone: true, app: 'headworks', base: { ...defaults }, sim: new Simulation(), edits: [], maps: [] })
    el.set = (patch, seconds = 0) => {
      el.base = applyPatch(el.base, patch)
      for (let i = 0; i < Math.round(seconds * 10); i++) el.sim.advance(.1, el.base)
      el.settings = liveSettings(el.base, el.sim)
      el.playing = !el.sim.paused
      updateWindowStyle(el.style, el.base)
    }
    el.addEventListener('tune', e => {
      el.edits.push(e.detail)
      el.set(e.detail)
    })
    el.addEventListener('map-lfo', e => el.maps.push(e.detail))
    el.set({})
    document.body.append(el)
  })
  try {
    await device.waitFor()
    assert.equal(await power.getAttribute('aria-pressed'), 'false')
    assert.equal(await status(), 'Design preview')
    assert.equal(await display.locator('polyline').count(), 0)
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    assert.equal(await device.locator('flow-slider').count(), 11)
    assert.equal(await preset.locator('option').count(), 7)
    const keys = await device.evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')].map(dial => dial.param))
    assert.deepEqual(keys.sort(), await page.evaluate(() =>
      [...window.model.instruments.headworks.keys.filter(key => key !== 'worksEnabled'), 'flow'].sort()))
    assert.ok(await device.evaluate(el => window.model.revealSetting(el, 'worksGate')))
    assert.equal(await device.evaluate(el => el.shadowRoot.activeElement?.param), 'worksGate')

    await gate.press('Home')
    assert.equal(await base('worksGate'), 0)
    assert.equal(await base('worksEnabled'), false)
    await gate.press('ArrowUp')
    assert.equal(await base('worksGate'), .01)
    await gate.press('End')
    assert.equal(await base('worksGate'), 2.2)
    await gate.dblclick()
    assert.equal(await base('worksGate'), .61)
    await control('button', 'Map LFO · Gate opening').click()
    for (const name of ['LFO A', 'LFO B', 'LFO C', 'LFO D', 'Sidechain'])
      await control('button', `${name} · Gate opening`).click()
    assert.deepEqual(await view.evaluate(el => el.maps), [1, 2, 4, 8, 16].map(bit => ({ key: 'worksGate', bit })))
    await control('button', 'Map LFO · Gate opening').click()
    await power.click()
    await patch({}, .5)
    assert.equal(await base('worksEnabled'), true)
    assert.equal(await display.locator('polyline').count(), 4)
    await gate.press('Home')
    assert.deepEqual((await readings()).slice(1, 3), ['0.61 m', '0.00 m'])
    // Advance without replacing the editor settings or repainting the host.
    // The meter must follow the simulation even with no new knob edits.
    await view.evaluate(el => {
      for (let i = 0; i < 5; i++) el.sim.advance(.1, el.base)
    })
    await display.locator('.stages dd').nth(1).filter({ hasText: '0.37 m' }).waitFor()
    await view.evaluate(el => { el.sim.paused = true })
    await patch({ worksGate: 2.2 }, 1)
    assert.equal(await status(), 'Paused')
    assert.deepEqual((await readings()).slice(1, 3), ['0.37 m', '2.20 m'])
    await view.evaluate(el => { el.sim.paused = false })
    await preset.selectOption({ label: 'Zeeland · storm barrier' })
    await patch({}, 14)
    assert.equal(await status(), 'Spilling')
    assert.equal(await display.locator('.sluice dd').textContent(), '0.00')
    assert.ok(Number(await display.locator('.spill dd').textContent()) > 0)
    assert.equal(await base('flow'), 10.5)
    await preset.selectOption({ label: 'Rotterdam · isolation' })
    await patch({}, 5)
    assert.equal(await status(), 'Bypass open')
    assert.equal(await display.locator('.release dd').textContent(), '0.00')
    assert.equal(await display.locator('.inventory div:last-child dd').textContent(), '0.000 m³')
    for (const direction of [0, -1]) {
      await patch({ fallDirection: direction }, .1)
      assert.match(await status(), /Held/)
      assert.equal(await display.locator('polyline').count(), 0)
    }
    await preset.selectOption({ label: 'Lek · level control' })
    await patch({ fallDirection: 1, hardFloor: true }, 2)
    assert.equal((await readings()).at(-1), 'Drain')
    assert.equal(await display.locator('.arrival dd').textContent(), await display.locator('.outlet dd').textContent())
    assert.equal(await control('slider', 'Outlet width').isDisabled(), true)
    await patch({ hardFloor: false }, .2)
    await control('slider', 'Supply').press('ArrowUp')
    assert.equal(await base('flow'), 10.6)

    for (const width of [900, 650, 390, 270, 245]) {
      await view.evaluate((el, width) => {
        el.style.width = `${width}px`
        el.set({ theme: width > 650 ? 'Lagoon' : 'Polar', worksGate: .61 })
        el.scrollTop = 0
      }, width)
      const bounds = await device.evaluate(el => {
        const nodes = [el, ...el.shadowRoot.querySelectorAll('section, header, flow-slider, .controls'),
          ...el.shadowRoot.querySelector('headworks-display').shadowRoot.querySelectorAll('dl, section, .cutaway')]
        return { height: el.offsetHeight, overflow: nodes.filter(n => n.scrollWidth > n.clientWidth + 1)
          .map(n => [n.localName, n.className, n.clientWidth, n.scrollWidth]) }
      })
      assert.deepEqual(bounds.overflow, [], `${width} px`)
      if (width === 900) assert.ok(bounds.height <= 620)
      const grip = await display.locator('.grip').boundingBox()
      const blade = await gate.boundingBox()
      const x = grip.x + grip.width / 2
      await page.mouse.move(x, grip.y + grip.height / 2)
      await page.mouse.down()
      await page.mouse.move(x, blade.y + blade.height / 2, { steps: 3 })
      assert.ok(Math.abs(await base('worksGate') - 1.1) < .025)
      await page.mouse.move(x, blade.y, { steps: 3 })
      await page.mouse.up()
      assert.equal(await base('worksGate'), 2.2)
    }
    await view.evaluate(el => { el.standalone = false })
    assert.ok(await device.evaluate(el => el.preview))
  } finally {
    await view.evaluate(el => el.remove())
    if (viewport) await page.setViewportSize(viewport)
  }
}
