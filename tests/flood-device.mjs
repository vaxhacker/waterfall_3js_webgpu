import assert from 'node:assert/strict'

/** Flood Memory in its window: two water levels to drag, seven dials, the
 * switch, HEADWORKS in charge, and a phone. */
export async function checkFlood(page) {
  const viewport = page.viewportSize()
  const view = page.locator('#flood-test')
  const role = (kind, name) => view.getByRole(kind, { name, exact: true })
  const base = key => view.evaluate((el, key) => el.base[key], key)
  const patch = values => view.evaluate((el, values) => el.set(values), values)
  const changed = () => view.evaluate(el => Object.keys(el.base).filter(key => typeof el.base[key] !== 'object' && el.base[key] !== el.first[key]).sort())
  const drag = async (locator, dy) => {
    const box = await locator.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y + dy, { steps: 4 })
    await page.mouse.up()
  }
  const grip = key => view.locator(`level-line[data-key=${key}] .grip`)
  await page.setViewportSize({ width: 1080, height: 860 })
  await page.evaluate(() => {
    const { defaults, Simulation, liveSettings, applyPatch, updateWindowStyle } = window.model
    const el = document.createElement('instrument-view')
    el.id = 'flood-test'
    el.style.cssText = 'display:block;position:fixed;left:0;top:0;width:640px;z-index:9999'
    const first = { ...defaults, riverEnabled: true }
    Object.assign(el, { standalone: true, app: 'flood', base: first, first, sim: new Simulation(), edits: [], maps: [], readTime: () => el.sim.time })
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
    await grip('floodBase').waitFor()
    assert.equal(await view.evaluate(el => el.edits.length), 0)
    assert.equal(await view.locator('maker-mark').getAttribute('aria-label'), 'Waterfall Co.')
    assert.equal(await view.locator('.state').textContent(), 'Off')

    // The first move of a control starts the flood with the same edit.
    await drag(grip('floodBase'), -30)
    assert.ok(await base('floodBase') > .18)
    assert.deepEqual(await changed(), ['floodBase', 'floodEnabled'])
    assert.equal(await view.locator('.state').textContent(), 'Flooding')
    await patch({ floodBase: .18 })
    await drag(grip('floodPulse'), 20)
    assert.ok(await base('floodPulse') < 38)
    assert.deepEqual(await changed(), ['floodEnabled', 'floodPulse'])
    await patch({ floodPulse: 38 })
    for (const name of ['Flood period', 'Crest hold', 'Soak time', 'Drying time', 'Pocket retention', 'High-water stain', 'Wet moss', 'Shore life']) {
      const before = await changed()
      await role('slider', name).press('ArrowUp')
      assert.equal((await changed()).length, before.length + 1, name)
    }
    await role('slider', 'Pool rise').press('ArrowUp')
    assert.equal(await base('floodBase'), .19)
    await role('slider', 'Flood pulse').press('Home')
    assert.equal(await base('floodPulse'), 0)
    assert.equal(await view.locator('.state').textContent(), 'Steady')
    await patch({ floodPulse: 38 })
    await role('button', 'Edit value · Drying time').click()
    await role('textbox', 'Exact value · Drying time').fill('20')
    await page.keyboard.press('Enter')
    assert.equal(await base('floodDry'), 20)

    // Each line takes what it shows.
    await patch({ floodBase: .18 })
    for (const [name, shown, typed, key] of [['Flood pulse', '38%', 62, 'floodPulse'], ['Pool rise', '0.18 m', .3, 'floodBase']]) {
      const value = view.locator(`level-line[data-key=${key}] p`).getByRole('button', { name: `Edit value · ${name}`, exact: true })
      assert.equal((await value.textContent()).trim(), shown)
      await value.click()
      await role('textbox', `Exact value · ${name}`).fill(String(typed))
      await page.keyboard.press('Enter')
      assert.equal(await base(key), typed)
    }
    await patch({ floodPulse: 38, floodBase: .18 })

    // One quiet line maps and pins the control last used.
    for (const key of await page.evaluate(() => window.model.instruments.flood.keys.filter(key => key !== 'floodEnabled'))) {
      await view.locator(`[data-key=${key}] input[type=range]`).focus()
      assert.equal(await view.locator('flood-studio .strip parameter-routes').evaluate(el => el.param), key)
      assert.equal(await view.locator('flood-studio .strip [part~=socket]').count(), 5, key)
    }
    await role('button', 'Flood memory').click()
    assert.equal(await base('floodEnabled'), false)
    await role('button', 'Flood memory').click()
    assert.equal(await base('floodEnabled'), true)

    // HEADWORKS sets the water. The levels say so and hold still.
    await patch({ worksEnabled: true })
    await view.getByText('HEADWORKS sets the water', { exact: true }).waitFor()
    assert.equal(await grip('floodBase').count(), 0)
    const power = role('button', 'Flood memory')
    assert.ok(await power.isDisabled())
    assert.equal(await power.getAttribute('aria-description'), await role('slider', 'Flood period').getAttribute('aria-description'))
    await patch({ worksEnabled: false, hardFloor: true })
    assert.ok(await power.isDisabled())
    assert.equal(await power.getAttribute('aria-description'), await role('slider', 'Drying time').getAttribute('aria-description'))
    await patch({ hardFloor: false })
    await grip('floodBase').waitFor()
    assert.ok(await power.isEnabled())

    // On a phone nothing leaves the face. On a tablet held upright and a phone
    // held sideways the window is half the screen, which is as narrow.
    for (const [width, height, wide] of [[320, 700, 304], [390, 844, 374], [820, 1180, 408], [844, 390, 420], [960, 540, 478], [1080, 860, 520]]) {
      await page.setViewportSize({ width, height })
      await view.evaluate((el, wide) => { el.style.width = `${wide}px` }, wide)
      for (const [floodBase, floodPulse] of [[0, 0], [0, 38], [1.4, 0], [1.4, 100]]) {
        await patch({ floodBase, floodPulse })
        const a = await grip('floodBase').boundingBox(), b = await grip('floodPulse').boundingBox()
        assert.ok(a.y >= b.y + b.height, `stacked grips at ${wide}px`)
        assert.deepEqual(await view.locator('flood-studio').evaluate(el => {
          const root = el.shadowRoot, face = root.querySelector('article').getBoundingClientRect()
          const lines = [...root.querySelector('flood-picture').shadowRoot.querySelectorAll('level-line')].flatMap(line => [...line.shadowRoot.querySelectorAll('.grip, p')])
          const dials = [...root.querySelectorAll('.dials flow-slider')].flatMap(dial => [...dial.shadowRoot.querySelectorAll('label, precise-value')])
          const rest = root.querySelectorAll('.state, .dials flow-slider, .power, .strip parameter-routes, maker-mark')
          return [...lines, ...dials, ...rest].filter(item => {
            const box = item.getBoundingClientRect()
            return !box.width || box.left < face.left || box.right > face.right || box.bottom > face.bottom || box.top < face.top
          }).map(item => item.textContent.trim() || item.localName)
        }), [], `${wide} px at ${width} × ${height}, ${floodBase}`)
      }
    }
    await page.setViewportSize({ width: 390, height: 844 })
    await view.evaluate(el => { el.style.width = '374px' })
    for (const key of await page.evaluate(() => window.model.instruments.flood.keys))
      assert.ok(await view.locator('flood-studio').evaluate((el, key) => window.model.revealSetting(el, key), key), key)
  } finally {
    await view.evaluate(el => el.remove())
    if (viewport) await page.setViewportSize(viewport)
  }
}
