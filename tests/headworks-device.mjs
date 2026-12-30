import { checkSidechain } from './sidechain-controls.mjs'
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
    assert.equal(await status(), 'Bypassed')
    assert.match(await display.locator('.prompt').textContent(), /Drag the orange gate/)
    assert.equal(await display.locator('.trace').count(), 0)
    assert.equal(await display.locator('polyline').count(), 0)
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    assert.equal(await device.locator('flow-slider').count(), 11)
    assert.equal(await preset.locator('option').count(), 8)
    const keys = await device.evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')].map(dial => dial.param))
    assert.deepEqual(keys.sort(), await page.evaluate(() =>
      [...window.model.instruments.headworks.keys.filter(key => key !== 'worksEnabled' && key !== 'worksDivider'), 'flow'].sort()))
    assert.ok(await device.evaluate(el => window.model.revealSetting(el, 'worksGate')))
    assert.equal(await device.evaluate(el => el.shadowRoot.activeElement?.param), 'worksGate')

    await gate.press('Home')
    assert.equal(await base('worksGate'), 0)
    assert.equal(await base('worksEnabled'), true)
    assert.equal(await base('worksSpill'), 0)
    await patch({}, 12)
    assert.equal(await display.locator('.arrival dd').textContent(), '0.00')
    await power.click()
    assert.equal(await base('worksEnabled'), false)
    await patch({}, .1)
    await gate.press('ArrowUp')
    assert.equal(await base('worksGate'), .01)
    await gate.press('End')
    assert.equal(await base('worksGate'), 2.2)
    await gate.dblclick()
    assert.equal(await base('worksGate'), 1.65)
    const type = control('group', 'Gate type')
    const divider = type.getByRole('button', { name: 'Flow divider' })
    const sluice = type.getByRole('button', { name: 'Sluice gate' })
    assert.equal(await divider.getAttribute('aria-pressed'), 'true')
    await patch({}, 15)
    const releases = []
    for (const n of [0, .55, 1.10, 1.65, 2.20]) {
      await patch({ worksGate: n }, n === 0 ? 12 : 4)
      assert.equal(await status(), n ? Math.round(n / 2.2 * 100) + '% to falls' : '0% to falls')
      releases.push(Number(await display.locator('.release dd').textContent()))
    }
    assert.ok(releases.every((q,i)=>i===0 ? q===0 : q>releases[i-1]+1),JSON.stringify(releases))
    await power.click()
    assert.equal(await base('worksEnabled'), false)
    await divider.click()
    assert.equal(await base('worksEnabled'), false)
    await sluice.click()
    assert.equal(await base('worksEnabled'), true)
    assert.equal(await base('worksGate'), 2.2)
    assert.equal(await sluice.getAttribute('aria-pressed'), 'true')
    assert.equal(await base('worksDivider'), false)
    await patch({}, 4)
    assert.equal(await status(),'Free crest')
    await preset.selectOption({label:'Rijn · flow divider'})
    assert.equal(await base('worksDivider'),true)
    await control('button', 'Map LFO · Gate opening').click()
    for (const name of ['LFO A', 'LFO B', 'LFO C', 'LFO D'])
      await control('button', `${name} · Gate opening`).click()
    await checkSidechain(control('button', 'Sidechain · Gate opening'), 'worksGate')
    assert.deepEqual(await view.evaluate(el => el.maps), [1, 2, 4, 8].map(bit => ({ key: 'worksGate', bit })))
    await control('button', 'Map LFO · Gate opening').click()
    assert.equal(await base('worksEnabled'), true)
    await power.click()
    await patch({}, .1)
    assert.equal(await base('worksEnabled'), false)
    await control('slider', 'Supply').press('ArrowDown')
    assert.equal(await base('worksEnabled'), false)
    await control('slider', 'Supply').press('ArrowUp')
    await control('slider', 'Gate opening').press('Home')
    assert.equal(await base('worksEnabled'), true)
    await preset.selectOption({ label: 'Lek · level control' })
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
    assert.match(await status(), /Gate lowering · 0.8 s/)
    assert.equal(await display.locator('.jet').count(), 1)
    await view.evaluate(el => { el.sim.paused = true })
    await patch({ worksGate: 2.2 }, 1)
    assert.equal(await status(), 'Paused')
    assert.deepEqual((await readings()).slice(1, 3), ['0.37 m', '2.20 m'])
    await view.evaluate(el => { el.sim.paused = false })

    // Move to the seat. The lip closes before the last water lands. Verify
    // each bar against the renderer's profile, independent of the readout.
    await patch({ worksGate: 0 }, 1.1)
    await display.locator('h2 b').filter({ hasText: 'Last water falling' }).waitFor()
    assert.equal(await display.locator('.release dd').textContent(), '0.00')
    assert.ok(Number(await display.locator('.arrival dd').textContent()) > 0)
    assert.equal(await display.locator('.jet').count(), 0)
    assert.equal(await display.locator('.sheet').count(), 1)
    const bars = await display.locator('.trace rect').evaluateAll(rects => rects.map(r => Number(r.getAttribute('height'))))
    assert.deepEqual(bars, await view.evaluate(el => Array.from(el.sim.transit.profile)))
    assert.ok(bars[0] < bars.at(-1))
    await patch({}, 4)
    await display.locator('.trace b').filter({ hasText: 'Stopped' }).waitFor()
    assert.equal(await display.locator('.sheet').count(), 0)
    assert.equal(await display.locator('.arrival dd').textContent(), '0.00')

    await preset.selectOption({ label: 'Zeeland · storm barrier' })
    await patch({}, 14)
    assert.equal(await status(), 'Spillway only')
    assert.equal(await display.locator('.sluice dd').textContent(), '0.00')
    assert.ok(Number(await display.locator('.spill dd').textContent()) > 0)
    assert.equal(await display.locator('.jet').count(), 0)
    assert.equal(await display.locator('.sheet').count(), 1)
    assert.equal(await base('flow'), 10.5)
    await preset.selectOption({ label: 'Rotterdam · isolation' })
    await patch({}, 5)
    assert.equal(await status(), 'Bypass open')
    assert.equal(await display.locator('.release dd').textContent(), '0.00')
    assert.equal(await display.locator('.inventory div:last-child dd').textContent(), '0.000 m³')
    for (const direction of [0, -1]) {
      await patch({ fallDirection: direction }, .1)
      assert.match(await status(), /Held/)
      assert.equal(await display.locator('.trace, .sheet').count(), 0)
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

    for (const width of [900, 650, 568, 440, 390, 270, 245]) {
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
    await checkWindow(page, view, gate)
  } finally {
    await view.evaluate(el => (el.closest('studio-window') ?? el).remove())
    if (viewport) await page.setViewportSize(viewport)
  }
}

/** Include the real frame, title bar and scroll panel in the fit checks.
 * Dragging the gate must leave the window at its responsive dock. */
async function checkWindow(page, view, gate) {
  await view.evaluate(el => {
    const frame = document.createElement('studio-window')
    Object.assign(frame, { id: 'headworks', className: 'instrument', heading: 'HEADWORKS', subtitle: 'Cascade' })
    frame.style.zIndex = '9999'
    el.standalone = true
    el.style.cssText = ''
    el.set({ theme: 'Lagoon', worksEnabled: false, worksGate: .61 }, .1)
    window.model.updateWindowStyle(frame.style, el.base)
    frame.append(el)
    document.body.append(frame)
  })
  const frame = page.locator('studio-window#headworks')
  const handle = frame.getByRole('group', { name: 'Move HEADWORKS' })
  for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768], [844, 390], [390, 844], [320, 568], [568, 320]]) {
    await page.setViewportSize({ width, height })
    const bounds = await frame.evaluate(el => {
      const panel = el.shadowRoot.getElementById('content')
      const { left, top, right, bottom } = el.getBoundingClientRect()
      return { left, top, right, bottom, scroll: panel.scrollHeight - panel.clientHeight,
        overflow: panel.scrollWidth - panel.clientWidth }
    })
    assert.ok(bounds.bottom <= height - 7 && bounds.right <= width - 7)
    assert.equal(bounds.overflow, 0)
    if (width >= 1280) assert.equal(bounds.scroll, 0)
    if (width > height) assert.ok(bounds.right < width / 2)
    else assert.ok(bounds.top > height / 4)
    const target = await gate.boundingBox()
    assert.ok(target.width >= 44 && target.y + target.height <= bounds.bottom)
    if (width === 1440) {
      await handle.press('Shift+ArrowRight')
      assert.ok((await frame.boundingBox()).x > bounds.left + 45)
      await handle.press('Home')
      assert.equal((await frame.boundingBox()).x, bounds.left)
    }
    if (width === 390) {
      const grip = await frame.locator('headworks-display .grip').boundingBox()
      const x = grip.x + grip.width / 2
      await page.mouse.move(x, grip.y + grip.height / 2)
      await page.mouse.down()
      await page.mouse.move(x, target.y + target.height, { steps: 4 })
      await page.mouse.up()
      assert.deepEqual(await view.evaluate(el => [el.base.worksEnabled, el.base.worksGate]), [true, 0])
      assert.equal((await frame.boundingBox()).y, bounds.top)
    }
  }
}
