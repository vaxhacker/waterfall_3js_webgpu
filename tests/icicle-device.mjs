import assert from 'node:assert/strict'

/** Drags the ice in the app window against the running simulation, through
 * the same .base and .settings split as the desktop. */
export async function checkIcicle(page) {
  const viewport = page.viewportSize()
  const view = page.locator('#icicle-test')
  const grips = key => view.locator(`drag-handle[data-grip="${key}"] .grip`)
  const role = (kind, name) => view.getByRole(kind, { name, exact: true })
  const base = key => view.evaluate((el, key) => el.base[key], key)
  const patch = values => view.evaluate((el, values) => el.set(values), values)
  const reading = name => view.locator(`ice-balance .${name} dd`).textContent()
  const drag = async (grip, dx, dy) => {
    const box = await grip.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 4 })
    await page.mouse.up()
    const after = await grip.boundingBox()
    return [after.x - box.x, after.y - box.y]
  }
  /** Every setting that differs from the scene the test began with. */
  const changed = () => view.evaluate(el => Object.keys(el.base).filter(key => typeof el.base[key] !== 'object' && el.base[key] !== el.first[key]))
  await page.setViewportSize({ width: 1080, height: 860 })
  await page.evaluate(() => {
    const { defaults, Simulation, liveSettings, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'icicle-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:600px;max-height:100dvh;overflow:auto;z-index:9999'
    const first = { ...defaults, freeze: 45, airTemp: -12, iceHours: 4.1, icicles: 1.6, iceRidge: 1.1, iceGlaze: .8 }
    Object.assign(el, { standalone: true, app: 'icicle', base: first, first, sim: new Simulation(), edits: [], maps: [], readTime: () => el.sim.time })
    el.set = patch => {
      el.base = applyPatch(el.base, patch)
      el.settings = liveSettings(el.base, el.sim)
      el.playing = true
      updateWindowStyle(el.style, el.base)
    }
    el.addEventListener('tune', e => { el.edits.push(e.detail); el.set(e.detail) })
    el.addEventListener('map-lfo', e => el.maps.push(e.detail))
    el.set({})
    document.body.append(el)
  })
  try {
    await view.locator('ice-curtain').waitFor()
    const keys = await view.locator('icicle-studio').evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')].map(dial => dial.param))
    assert.deepEqual(keys.sort(), await page.evaluate(() => [...window.model.instruments.icicle.keys].sort()))
    assert.equal(keys.length, 14)
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    // Cold exposure adds ice. Both amounts are on show.
    assert.equal(await reading('asked'), '45%')
    assert.equal(await reading('now'), '52%')
    assert.match(await view.locator('ice-balance p').textContent(), /4\.1 h at -12 °C added 7%/)

    // Each grip follows the pointer and changes its own setting alone.
    const near = (value, target) => assert.ok(Math.abs(value - target) <= 3, `${value} vs ${target}`)
    near((await drag(grips('freeze').first(), 30, 0))[0], 30)
    assert.deepEqual(await changed(), ['freeze'])
    assert.ok(await base('freeze') > 45)
    const more = await base('freeze')
    near((await drag(grips('freeze').last(), 24, 0))[0], 24)
    assert.ok(await base('freeze') < more)
    await patch({ freeze: 45 })
    near((await drag(grips('icicles'), 0, 20))[1], 20)
    assert.deepEqual(await changed(), ['icicles'])
    assert.ok(await base('icicles') > 1.6)
    await patch({ icicles: 1.6 })
    near((await drag(grips('iceRidge'), 14, 0))[0], 14)
    assert.deepEqual(await changed(), ['iceRidge'])
    await patch({ iceRidge: 1.1 })

    // Keyboard, pool ice, transparency, mapping and pins.
    await role('slider', 'Length of all icicles').press('ArrowUp')
    assert.equal(await base('icicles'), 1.65)
    await role('slider', 'Pool ice').press('Home')
    assert.equal(await base('iceGlaze'), 0)
    assert.equal(await view.locator('.floe').count(), 0)
    await role('slider', 'Ice transparency').press('End')
    assert.equal(await base('translucency'), 100)
    assert.deepEqual((await changed()).sort(), ['iceGlaze', 'icicles', 'translucency'])
    await role('button', 'Map LFO · Frozen fraction').click()
    await role('button', 'LFO A · Frozen fraction').click()
    assert.deepEqual(await view.evaluate(el => el.maps.map(map => map.key)), ['freeze'])
    await role('button', 'Pin Frozen fraction').click()
    await role('button', 'Unpin Frozen fraction').click()
    await role('button', 'Pin Frozen fraction').waitFor()

    // No ice, exposure that freezes on its own, thaw and a solid fall.
    const state = () => view.locator('ice-curtain .state').textContent()
    await patch({ freeze: 0, iceHours: 0 })
    assert.equal(await state(), 'No ice')
    await patch({ iceHours: 4.1 })
    assert.equal(await reading('now'), '25%')
    assert.match(await view.locator('ice-balance p').textContent(), /alone freezes 25%/)
    await patch({ freeze: 60, airTemp: 5 })
    assert.match(await view.locator('ice-balance p').textContent(), /melted/)
    await patch({ freeze: 100, airTemp: -12 })
    assert.equal(await state(), 'Frozen solid')

    // At a phone's width nothing runs over the side, and both edge grips
    // can still be taken hold of when the falls are closed.
    await page.setViewportSize({ width: 390, height: 844 })
    await view.evaluate(el => { el.style.width = '360px' })
    const [a, b] = [await grips('freeze').first().boundingBox(), await grips('freeze').last().boundingBox()]
    assert.ok(b.x - a.x >= 44, `${b.x - a.x} px apart`)
    // A long row over a half closed fall brings the length grip lowest.
    await patch({ freeze: 50, icicles: 2.4 })
    const [low, edge] = [await grips('icicles').boundingBox(), await grips('freeze').first().boundingBox()]
    assert.ok(Math.hypot(edge.x - low.x, edge.y - low.y) >= 44, 'length and edge grips overlap')
    assert.deepEqual(await view.locator('icicle-studio').evaluate(el => [...el.shadowRoot.querySelectorAll('article,section,flow-slider')]
      .filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.param ?? node.localName)), [])
    for (const key of await page.evaluate(() => window.model.instruments.icicle.keys))
      assert.ok(await view.locator('icicle-studio').evaluate((el, key) => window.model.revealSetting(el, key), key), key)
  } finally {
    await view.evaluate(el => el.remove())
    if (viewport) await page.setViewportSize(viewport)
  }
}
