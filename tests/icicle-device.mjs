import assert from 'node:assert/strict'

/** Drags the ice in the app window against the running simulation, through
 * the same .base and .settings split as the desktop. */
export async function checkIcicle(page) {
  const viewport = page.viewportSize()
  const view = page.locator('#icicle-test')
  const role = (kind, name) => view.getByRole(kind, { name, exact: true })
  const base = key => view.evaluate((el, key) => el.base[key], key)
  const patch = values => view.evaluate((el, values) => el.set(values), values)
  const now = () => view.locator('icicle-studio .now strong').textContent()
  /** The middle of a painted grip, from the layout the picture uses. */
  const grip = key => view.locator('icicle-studio').evaluate((el, key) => {
    const { layout, settings } = el, { iceLayout, tipOf, halfOf, faderOf, fraction, shelves } = window.model
    const box = el.shadowRoot.querySelector('article').getBoundingClientRect(), at = iceLayout(layout.width, layout.height), { rail, stem, belly } = at
    const column = shelves.map(({ keys }) => keys.indexOf(key)).find(i => i >= 0)
    const [x, y] = key === 'freeze' ? [rail.from + (rail.to - rail.from) * fraction(key, settings.freeze), rail.y]
      : key === 'icicles' ? [stem.x, tipOf(at, settings)]
      : key === 'left' ? [belly.x - halfOf(at, settings), belly.y]
      : key === 'iceRidge' ? [belly.x + halfOf(at, settings), belly.y] : [at.columns[column], faderOf(at, key, settings)]
    return { x: box.x + x, y: box.y + y }
  }, key)
  const drag = async (key, dx, dy) => {
    const { x, y } = await grip(key)
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 4 })
    await page.mouse.up()
    const after = await grip(key)
    return [after.x - x, after.y - y]
  }
  /** Every setting that differs from the scene the test began with. */
  const changed = () => view.evaluate(el => Object.keys(el.base).filter(key => typeof el.base[key] !== 'object' && el.base[key] !== el.first[key]))
  await page.setViewportSize({ width: 1080, height: 860 })
  await page.evaluate(() => {
    const { defaults, Simulation, liveSettings, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'icicle-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:640px;z-index:9999'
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
    await view.locator('ice-face').waitFor()
    const keys = await view.locator('icicle-studio').evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')].map(dial => dial.param))
    assert.deepEqual(keys.sort(), await page.evaluate(() => [...window.model.instruments.icicle.keys].sort()))
    assert.equal(keys.length, 14)
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    assert.equal(await view.locator('maker-mark').textContent(), await page.evaluate(() => window.model.brand.name))
    // Cold exposure adds ice. Both amounts are on show.
    assert.equal(await role('button', 'Edit value · Frozen fraction').textContent().then(text => text.trim()), '45%')
    assert.equal(await now(), '52%')

    // Each painted grip follows the pointer and changes its own setting alone.
    const near = (value, target) => assert.ok(Math.abs(value - target) <= 5, `${value} vs ${target}`)
    near((await drag('freeze', 60, 0))[0], 60)
    assert.deepEqual(await changed(), ['freeze'])
    assert.ok(await base('freeze') > 45)
    await patch({ freeze: 45 })
    near((await drag('icicles', 0, 40))[1], 40)
    assert.deepEqual(await changed(), ['icicles'])
    assert.ok(await base('icicles') > 1.6)
    await patch({ icicles: 1.6 })
    near((await drag('iceRidge', 14, 0))[0], 14)
    assert.deepEqual(await changed(), ['iceRidge'])
    const wide = await base('iceRidge')
    near((await drag('left', 10, 0))[0], 10)
    assert.ok(await base('iceRidge') < wide)
    await patch({ iceRidge: 1.1 })
    near((await drag('translucency', 0, -20))[1], -20)
    assert.deepEqual(await changed(), ['translucency'])
    await patch({ translucency: 36 })

    // Keyboard, exact values, mapping and pins.
    await role('slider', 'Icicle length').press('ArrowUp')
    assert.equal(await base('icicles'), 1.65)
    await role('slider', 'Pool ice').press('Home')
    assert.equal(await base('iceGlaze'), 0)
    await role('button', 'Edit value · Ice transparency').click()
    await role('textbox', 'Exact value · Ice transparency').fill('100')
    await page.keyboard.press('Enter')
    assert.equal(await base('translucency'), 100)
    assert.deepEqual((await changed()).sort(), ['iceGlaze', 'icicles', 'translucency'])
    await role('button', 'Map LFO · Frozen fraction').click()
    await role('button', 'LFO A · Frozen fraction').click()
    assert.deepEqual(await view.evaluate(el => el.maps.map(map => map.key)), ['freeze'])
    await role('button', 'Map LFO · Frozen fraction').click()
    await role('button', 'Pin Frozen fraction').click()
    await role('button', 'Unpin Frozen fraction').click()
    await role('button', 'Pin Frozen fraction').waitFor()

    // The slabs in the pool change the shelf, and so does the keyboard.
    const shelf = () => view.locator('icicle-studio nav [aria-pressed="true"]').textContent()
    await role('button', 'Cold air').click()
    near((await drag('iceHours', 0, -12))[1], -12)
    assert.ok(await base('iceHours') > 4.1)
    await patch({ iceHours: 4.1, iceGlaze: .8 })
    assert.match(await view.locator('ice-reason').textContent(), /4\.1 h at -12 °C added 7%/)
    await role('slider', 'Frost').focus()
    assert.equal(await shelf(), 'Detail')

    // No ice, exposure that freezes on its own, thaw and a solid fall.
    const state = () => view.locator('icicle-studio .state').textContent().then(text => text.trim())
    await patch({ freeze: 0, iceHours: 0 })
    assert.equal(await state(), 'Running water')
    assert.equal(await now(), '0%')
    await patch({ iceHours: 4.1 })
    assert.equal(await now(), '25%')
    assert.match(await view.locator('ice-reason').textContent(), /alone freezes 25%/)
    await patch({ freeze: 60, airTemp: 5 })
    assert.match(await view.locator('ice-reason').textContent(), /melted/)
    await patch({ freeze: 100, airTemp: -12 })
    assert.equal(await state(), 'Frozen solid')

    // At a phone's width every plate stays on the face.
    await page.setViewportSize({ width: 390, height: 844 })
    await view.evaluate(el => { el.style.width = '360px' })
    await patch({ freeze: 50 })
    for (const icicles of [0, 1.5, 3]) for (const iceRidge of [.25, 2.5]) {
      await patch({ icicles, iceRidge })
      assert.deepEqual(await view.locator('icicle-studio').evaluate(el => {
        const face = el.shadowRoot.querySelector('article').getBoundingClientRect()
        return [...el.shadowRoot.querySelectorAll('.spot:not(.away) flow-slider')].filter(dial => {
          const row = dial.shadowRoot.querySelector('.row').getBoundingClientRect()
          return row.left < face.left - 1 || row.right > face.right + 1 || row.bottom > face.bottom + 1
        }).map(dial => dial.param)
      }), [], `${icicles} ${iceRidge}`)
    }
    for (const key of await page.evaluate(() => window.model.instruments.icicle.keys))
      assert.ok(await view.locator('icicle-studio').evaluate((el, key) => window.model.revealSetting(el, key), key), key)
  } finally {
    await view.evaluate(el => el.remove())
    if (viewport) await page.setViewportSize(viewport)
  }
}
