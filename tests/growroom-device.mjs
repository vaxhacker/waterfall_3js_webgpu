import assert from 'node:assert/strict'

export async function checkGrowroom(page) {
  const original = page.viewportSize()
  const size = (width, height = 880) => page.setViewportSize({ width, height })
  await size(1210)
  await page.evaluate(() => {
    const { applyPatch, defaults, updateWindowStyle } = window.model
    const shell = document.createElement('studio-window')
    shell.id = 'growroom'
    shell.className = 'instrument'
    shell.heading = 'Growroom'
    shell.subtitle = 'Hemp Garden'
    shell.style.zIndex = '502'
    updateWindowStyle(shell.style, defaults)
    const view = document.createElement('instrument-view')
    view.app = 'growroom'
    view.standalone = true
    view.settings = view.base = { ...defaults }
    view.writes = []
    view.signals = []
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = view.base = applyPatch(view.base, detail)
    })
    for (const event of ['map-lfo', 'pin-setting', 'get-audio', 'toggle-audio'])
      view.addEventListener(event, ({ detail }) => view.signals.push([event, detail]))
    shell.append(view)
    document.body.append(shell)
  })
  const shell = page.locator('#growroom')
  const host = shell.locator('instrument-view')
  const panel = shell.locator('growroom-studio')
  const menu = panel.getByRole('combobox', { name: 'Hemp appearance' })
  const layout = panel.getByRole('combobox', { name: 'Planting pattern' })
  const power = panel.getByRole('switch', { name: 'Vegetation', exact: true })
  const button = name => panel.getByRole('button', { name, exact: true })
  const slider = name => panel.getByRole('slider', { name, exact: true })
  const writes = () => host.evaluate(el => el.writes)
  const wait = () => page.evaluate(() =>
    new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))))
  try {
    await menu.waitFor()
    await wait()
    assert.deepEqual(await writes(), [])
    assert.equal(await panel.locator('flow-slider').count(), 13)
    assert.equal(await panel.getByRole('slider').count(), 8)
    assert.equal(await panel.locator('.details .level[aria-disabled=true] [inert]').count(), 5)
    const locked = await panel.locator('.level[data-param=hempWidth]').boundingBox()
    await page.mouse.click(locked.x + locked.width * 0.75, locked.y + locked.height - 9)
    assert.deepEqual(await writes(), [], 'locked controls leave stored values intact')
    const entry = key => host.evaluate((el, field) => window.model.instrumentEntry(field, el.base).focus, key)
    assert.equal(await entry('hempWidth'), 'hempForm')
    await shell.screenshot({ path: '.cache/growroom-desktop.png' })
    await menu.click()
    await menu.press('End')
    assert.equal(await panel.getByRole('option').count(), 7)
    assert.equal(await panel.locator('[role=option] svg').count(), 7)
    await panel.getByRole('option', { name: 'Northern Lights' }).hover()
    await wait()
    await page.screenshot({ path: '.cache/growroom-options.png' })
    await menu.press('Escape')
    assert.deepEqual(await writes(), [], 'browsing shapes preserves the live bank')
    await power.click()
    await menu.click()
    await panel.getByRole('option', { name: 'Northern Lights' }).click()
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    await menu.click()
    await menu.press('Enter')
    assert.equal((await writes()).length, 2)
    await layout.click()
    assert.equal(await panel.getByRole('option').count(), 4)
    await layout.press('End')
    await layout.press('Enter')
    await power.click()
    await slider('Hemp density').press('End')
    await slider('Hemp tint').press('ArrowRight')
    assert.deepEqual(await writes(), [
      { foliage: false }, { hempForm: 'Northern Lights' }, { plantLayout: 'Cultivated' },
      { foliage: true }, { hemp: 100 }, { hempTint: 1 },
    ])
    assert.equal(await host.evaluate(el => el.settings.hempForm), 'Northern Lights')
    assert.equal(await panel.getByRole('slider').count(), 13)
    assert.equal(await entry('hempWidth'), 'hempWidth')
    await wait()
    await shell.screenshot({ path: '.cache/growroom-detailed.png' })
    await button('Pin Hemp appearance').click()
    await button('Unpin Hemp appearance').click()
    await button('Map LFO · Hemp tint').click()
    await button('LFO A · Hemp tint').click()
    await button('Sidechain · Hemp tint').click()
    await button('Map LFO · Hemp tint').click()
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'hempForm'], ['pin-setting', 'hempForm'],
      ['map-lfo', { key: 'hempTint', bit: 1 }], ['map-lfo', { key: 'hempTint', bit: 16 }],
    ])

    // Compare the rendered layers, including motion values that differ from
    // the authored sliders. Every parameter should visibly affect the plate.
    const results = await host.evaluate(async el => {
      const { controls, instruments, revealSetting } = window.model
      const panel = el.shadowRoot.querySelector('growroom-studio')
      const plate = panel.shadowRoot.querySelector('growroom-view')
      const canvases = [...plate.shadowRoot.querySelectorAll('canvas')]
      const sample = document.createElement('canvas')
      sample.width = 300
      sample.height = 115
      const c = sample.getContext('2d', { willReadFrequently: true })
      const snap = async settings => {
        el.settings = settings
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        c.clearRect(0, 0, sample.width, sample.height)
        c.drawImage(canvases[1], 0, 0, 184, 115)
        c.drawImage(canvases[2], 185, 0, 115, 115)
        return c.getImageData(0, 0, 300, 115).data
      }
      const bank = el.base
      const before = await snap(bank)
      const deltas = {}
      for (const key of instruments.growroom.keys) {
        const alternate = { foliage: false, hempForm: 'Indica', plantLayout: 'Grove' }[key] ?? controls[key][1]
        const after = await snap({ ...bank, [key]: alternate })
        deltas[key] = after.reduce((total, x, i) => total + Math.abs(x - before[i]), 0)
      }
      await snap(bank)
      const missing = []
      for (const key of instruments.growroom.keys) if (!(await revealSetting(el, key))) missing.push(key)
      return { deltas, missing, intact: el.base === bank }
    })
    assert.deepEqual(results.missing, [])
    assert.ok(results.intact)
    assert.equal(Object.keys(results.deltas).length, 16)
    for (const [key, pixels] of Object.entries(results.deltas)) assert.ok(pixels > 0, key)
    assert.equal((await writes()).length, 6)
    const change = async next => {
      await host.evaluate((el, next) => { el.settings = el.base = { ...el.settings, ...next } }, next)
      await wait()
    }
    await change({ hempFlower: 0 })
    assert.equal(await panel.getByRole('slider').count(), 12)
    assert.equal(await entry('hempResin'), 'hempFlower')
    await change({ routes: { hempFlower: 1 } })
    assert.equal(await panel.getByRole('slider').count(), 13)
    await change({ hempForm: 'Classic fans', routes: {} })
    assert.equal(await panel.getByRole('slider').count(), 8)
    await change({ hempForm: 'Northern Lights', hempFlower: 72 })
    assert.equal(await slider('Hemp tint').inputValue(), '1')
    assert.equal((await writes()).length, 6)
    await shell.evaluate(el => el.shadowRoot.getElementById('content').scrollTop = 0)
    for (const width of [920, 810, 768, 562, 520, 390, 355, 320, 280, 256]) {
      await size(width, width <= 390 ? 815 : 768)
      await wait()
      const errors = await panel.evaluate(el => {
        const nodes = [el, ...el.shadowRoot.querySelectorAll(
          'article,header,section,figure,.controls,.level,flow-slider,face-picker,device-power',
        )]
        for (const node of [...nodes]) {
          const row = node.shadowRoot?.querySelector('.row, button[role=combobox], button[role=switch]')
          if (row) nodes.push(row)
        }
        return nodes.filter(n => n.scrollWidth > n.clientWidth + 1).map(n => n.param ?? n.localName)
      })
      assert.deepEqual(errors, [], width + ' px')
      if (width === 390) {
        assert.ok(await host.evaluate(el => window.model.revealSetting(el, 'rootShade')))
        await wait()
        await slider('Root shade').press('Home')
        assert.deepEqual((await writes()).at(-1), { rootShade: 0 })
        await shell.screenshot({ path: '.cache/growroom-390-bank.png' })
        await shell.evaluate(el => el.shadowRoot.getElementById('content').scrollTop = 0)
        await wait()
      }
      if ([920, 390, 256].includes(width)) await shell.screenshot({ path: '.cache/growroom-' + width + '.png' })
    }
    await menu.click()
    await menu.press('Home')
    const popup = await menu.evaluate(el => el.getRootNode().querySelector('#picker').getBoundingClientRect().toJSON())
    assert.ok(popup.left >= 0 && popup.right <= 256 && popup.top >= 0 && popup.bottom <= 815)
    await menu.press('Escape')
    console.log('Growroom · 16 illustrated controls', results.deltas)
  } finally {
    await shell.evaluate(el => el.remove())
    await page.setViewportSize(original)
  }
}
