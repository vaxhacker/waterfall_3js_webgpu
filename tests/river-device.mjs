import assert from 'node:assert/strict'

/** The river window through the same .base and .settings split as the desktop.
 * The unlink rule itself is in river-link.test.mjs. */
export async function checkRiver(page) {
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1080, height: 900 })
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'river-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:660px;height:100dvh;overflow:auto;z-index:9999'
    Object.assign(el, { standalone: true, app: 'river', base: { ...defaults }, edits: [], views: 0 })
    // `live` stands for what automation makes of the scene.
    el.set = (patch, live = {}) => {
      el.base = applyPatch(el.base, patch)
      el.settings = { ...el.base, ...live }
      updateWindowStyle(el.style, el.base)
    }
    el.addEventListener('tune', (e) => { el.edits.push(e.detail); el.set(e.detail) })
    el.addEventListener('upstream', () => el.views++)
    el.set({})
    document.body.append(el)
  })
  const view = page.locator('#river-test'), app = view.locator('upstream-river')
  const button = (name) => app.getByRole('button', { name, exact: true })
  const grip = (figure, name) => app.locator(figure).getByRole('slider', { name, exact: true })
  const base = (key) => view.evaluate((el, key) => el.base[key], key)
  const set = (patch, live) => view.evaluate((el, args) => el.set(...args), [patch, live])
  const sliders = () => app.evaluate((el) => [...el.shadowRoot.querySelectorAll('flow-slider')].map((s) => s.param).sort())
  const pull = async (at, dx, dy) => {
    await at.scrollIntoViewIfNeeded()
    const b = await at.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 4 })
    return { x, y }
  }
  try {
    // Opening edits nothing, and the picture cannot switch the river on.
    await app.waitFor()
    assert.equal(await app.locator('figure-grip').count(), 0)
    assert.ok(await button('River view').isDisabled())
    assert.equal(await view.evaluate((el) => el.edits.length), 0)
    await button('River channel').click()
    assert.equal(await base('riverEnabled'), true)
    await button('River view').click()
    assert.equal(await view.evaluate((el) => el.views), 1)

    // Each part of the picture moves its own setting, the way it is pulled.
    for (const [figure, name, key, dx, dy, sign] of [
      ['river-plan', 'Bend', 'meander', 0, -20, 1], ['river-plan', 'Width', 'riverWidth', 0, -15, 1],
      ['river-plan', 'Length', 'riverLength', -30, 0, 1], ['river-profile', 'Slope', 'riverGrade', 0, -20, 1],
      ['river-profile', 'Riffles', 'riverRiffles', 0, -6, 1], ['river-section', 'Depth', 'riverDepth', 0, 20, 1],
      ['river-section', 'Width', 'riverWidth', -20, 0, -1], ['river-section', 'Bank drag', 'riverShear', 0, 15, 1],
    ]) {
      const before = await base(key), edits = await view.evaluate((el) => el.edits.length)
      const from = await pull(grip(figure, name), dx, dy)
      const during = await base(key)
      assert.ok((during - before) * sign > 0, `${name} ${before} to ${during}`)
      const keys = await view.evaluate((el, n) => [...new Set(el.edits.slice(n).flatMap(Object.keys))], edits)
      assert.deepEqual(keys, [key])
      // The handle stays under the pointer.
      const b = await grip(figure, name).boundingBox()
      assert.ok(Math.hypot(b.x + b.width / 2 - from.x - dx, b.y + b.height / 2 - from.y - dy) < 7, `${name} left the pointer`)
      await page.keyboard.press('Escape')
      assert.equal(await base(key), before, `${name} Escape`)
      await page.mouse.up()
    }
    // An exact entry survives a press, and keys, Home, End and reset agree.
    await set({ meander: 1.234 })
    const bend = grip('river-plan', 'Bend')
    await pull(bend, 0, 0)
    await page.mouse.up()
    assert.equal(await base('meander'), 1.234)
    await bend.press('ArrowUp')
    assert.equal(await base('meander'), 1.24)
    await bend.press('End')
    assert.equal(await base('meander'), 3)
    await bend.press('Home')
    assert.equal(await base('meander'), -3)
    await bend.dblclick()
    assert.equal(await base('meander'), .8)

    // Automation shows beside the authored value and is never written back.
    await set({}, { meander: 2.1, riverWidth: 5 })
    assert.match(await bend.innerText(), /0\.80 m\s*now 2\.10/)
    assert.equal(await bend.getAttribute('aria-valuenow'), '0.8')
    assert.equal(await base('meander'), .8)
    await set({})

    // Every setting has one slider here in one of the two link states.
    const shape = ['meander', 'rapids', 'riverDepth', 'riverGrade', 'riverLength', 'riverRiffles', 'riverShear', 'riverSilt', 'riverWidth']
    assert.deepEqual(await sliders(), [...shape, 'riverSpeed'].sort())
    assert.equal(await app.locator('dl control-path').count(), 4)
    await button('Link to waterfall').click()
    assert.deepEqual(await sliders(), [...shape, 'riverVelocity', 'riverTurbulence', 'riverChop', 'riverFoam'].sort())
    await button('Link to waterfall').click()

    // Readings, and the three recipes behind Apply.
    const reading = app.locator('.reading')
    for (const [name, flow] of [['Quiet bend', '6.54'], ['Alpine run', '12.37'], ['Flood tide', '24.00']]) {
      await app.getByRole('combobox', { name: 'River preset' }).selectOption(name)
      await app.locator('preset-picker').locator('button').click()
      assert.match(await reading.innerText(), new RegExp(`${flow} m³/s at lip`))
    }
    await set({ fallDirection: -1 })
    assert.match(await reading.innerText(), /-\d.* m\/s upstream/)
    await set({ fallDirection: 1, freeze: 100 })
    assert.match(await app.locator('river-section .note').innerText(), /Still water/)
    await set({ freeze: 0 })

    // On a phone the picture fits, and names never cover a neighbour's handle.
    await page.setViewportSize({ width: 390, height: 844 })
    await view.evaluate((el) => { el.style.width = '360px'; el.set({ meander: .8, riverWidth: 4.2, riverDepth: .75, riverLength: 12 }) })
    assert.ok(await app.evaluate((el) => el.scrollWidth <= el.clientWidth))
    const clashes = await app.evaluate((el) => ['river-plan', 'river-profile', 'river-section'].flatMap((name) => {
      const grips = [...el.shadowRoot.querySelector(name).shadowRoot.querySelectorAll('figure-grip')].map((g) => ({
        name: g.label, ring: g.shadowRoot.querySelector('svg').getBoundingClientRect(), text: g.shadowRoot.querySelector('span').getBoundingClientRect(),
      }))
      const over = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
      return grips.flatMap((a) => grips.filter((b) => a !== b && (over(a.text, b.ring) || over(a.text, b.text)))
        .map((b) => `${name}: ${a.name} over ${b.name}`))
    }))
    assert.deepEqual(clashes, [])
  } finally {
    await view.evaluate((el) => el.remove())
    await page.setViewportSize(viewport)
  }
}
