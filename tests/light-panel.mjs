import assert from 'node:assert/strict'

/** Exercise real pointer capture and the composed tune path without changing
 * the shared fixture's selected tab, scene, search, style or scroll offset. */
export async function checkLightPanel(page) {
  const previousMotion = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    const panel = document.createElement('instrument-view')
    panel.id = 'lamp-test'
    panel.style.cssText = 'position:fixed;top:4px;left:8px;width:240px;max-height:620px;overflow:auto;z-index:300;background:#0a2830'
    panel.settings = { ...window.model.defaults }
    panel.app = 'beamz'
    panel.standalone = true
    panel.edits = []
    panel.addEventListener('tune', ({ detail }) => {
      panel.edits.push(detail)
      panel.settings = window.model.applyPatch(panel.settings, detail)
    })
    window.model.updateWindowStyle(panel.style, panel.settings)
    document.body.append(panel)
  })
  const panel = page.locator('#lamp-test')
  const device = panel.locator('light-placement')
  const pad = name => device.locator(`[data-pad="${name}"]`)
  const field = key => panel.evaluate((el, k) => el.settings[k], key)
  const edits = () => panel.evaluate(el => el.edits.splice(0))
  const box = () => device.evaluate(el => {
    const pads = [...el.shadowRoot.querySelectorAll('[data-pad]')]
    return [el, ...pads].map(node => {
      const { x, y, width, height } = node.getBoundingClientRect()
      return [x,y,width,height]
    })
  })
  const at = (name, x, y) => pad(name).evaluate((svg, [u, v]) => {
    const p = new DOMPoint(u, v).matrixTransform(svg.getScreenCTM())
    return [p.x, p.y]
  }, [x, y])
  const drag = async (name, x, y, toX, toY, cancel = false) => {
    await page.mouse.move(...await at(name, x, y))
    await page.mouse.down()
    await page.mouse.move(...await at(name, toX, toY), { steps: 7 })
    if (cancel) await page.keyboard.press('Escape')
    await page.mouse.up()
    return edits()
  }
  try {
    await panel.getByRole('button', { name: 'Key light', exact: true }).click()
    await device.waitFor()
    await device.scrollIntoViewIfNeeded()
    assert.match(await device.locator('.device').innerText(), /Power off/i)
    assert.deepEqual(await edits(), [])
    await device.getByRole('button', { name: 'Select Rim on map' }).click()
    assert.equal(await panel.getByRole('button', { name: 'Rim light', exact: true }).getAttribute('aria-pressed'), 'true')
    await device.getByRole('button', { name: 'Select Fill on map' }).press('Enter')
    await device.getByRole('button', { name: 'Select Key on map' }).press('Space')
    assert.equal(await panel.getByRole('button', { name: 'Key light', exact: true }).getAttribute('aria-pressed'), 'true')
    assert.deepEqual(await edits(), [])
    const before = await box()
    const position = await drag('source', -4, 3, 8, -9)
    assert.ok(position.length >= 4)
    assert.ok(position.every(p => Object.keys(p).every(k => k === 'keyX' || k === 'keyZ')))
    assert.ok(Math.abs(await field('keyX') - 8) < .5)
    assert.ok(Math.abs(await field('keyZ') + 9) < .5)
    assert.equal(await field('keyPower'), 0)
    assert.equal(await field('keyTilt'), -28)
    assert.equal(await field('keyAzimuth'), 38)
    const moved = [await field('keyX'), await field('keyZ')]
    await drag('source', ...moved, -14, 17, true)
    assert.deepEqual([await field('keyX'), await field('keyZ')], moved)
    for (const [padName, start, end, key, expected] of [
      ['height', [0, -6], [0, -10], 'keyY', 10],
      ['bearing', [14, -18], [-22, 0], 'keyAzimuth', -90],
      ['tilt', [20, 11], [16, -16], 'keyTilt', 45],
    ]) {
      const patches = await drag(padName, ...start, ...end)
      assert.ok(patches.length > 2)
      for (const patch of patches) assert.deepEqual(Object.keys(patch), [key])
      assert.ok(Math.abs(await field(key) - expected) < 3, key)
    }
    await pad('source').press('Shift+ArrowDown')
    await pad('source').press('ArrowLeft')
    await pad('height').press('End')
    await pad('tilt').press('Home')
    await pad('bearing').press('End')
    assert.deepEqual(await edits(), [
      { keyZ: Number((moved[1]+1).toFixed(1)) },
      { keyX: Number((moved[0]-.1).toFixed(1)) },
      { keyY: 22 }, { keyTilt: -90 }, { keyAzimuth: 180 },
    ])
    await panel.evaluate(el => {
      el.settings = { ...el.settings, keyBar: 4, keyBallast: 95, keyPower: 61, tubeFailures: 1 }
    })
    assert.match(await device.locator('.device').innerText(), /Failing starts/i)
    assert.deepEqual(await box(), before)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await device.getByText(/Reduced motion/).waitFor()
    assert.deepEqual(await box(), before)
    assert.equal(await field('keyBallast'), 95)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    for (const [width, theme, name] of [
      [240, 'Windows 3.11', 'Fill'],
      [320, 'Amiga Workbench', 'Rim'],
    ]) {
      await panel.evaluate((el, [w, t]) => {
        el.style.width = `${w}px`
        el.settings = { ...el.settings, theme: t }
        window.model.updateWindowStyle(el.style, el.settings)
      }, [width, theme])
      await panel.getByRole('button', { name: `${name} light`, exact: true }).click()
      assert.equal(await device.count(), 1)
      const id = name.toLowerCase()
      if (id === 'fill') assert.match(await device.locator('.device').innerText(), /All directions/)
      const z = await field(`${id}Z`)
      await pad('source').press('ArrowUp')
      assert.deepEqual(await edits(), [{ [`${id}Z`]: z - .1 }])
      assert.ok(await device.evaluate(el =>
        [el, ...el.shadowRoot.querySelectorAll('div')].every(node =>
          node.scrollWidth <= node.clientWidth && node.scrollHeight <= node.clientHeight + 1)))
      assert.equal(await panel.locator('.focus flow-slider,.fixtures flow-slider').count(), 18)
    }
  } finally {
    await panel.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: previousMotion ? 'reduce' : 'no-preference' })
  }
}
