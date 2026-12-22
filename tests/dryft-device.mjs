import assert from 'node:assert/strict'

/** Drive the whole faceplate against a running simulation: the chamber, the
 * rows, the dial and the exact controls must tell one story. */
export async function checkDryft(page) {
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1024, height: 950 })
  const app = page.locator('#dryft-test')
  const role = (role, name) => app.getByRole(role, { name, exact: true })
  const button = name => role('button', name)
  const slider = name => role('slider', name)
  const set = values => app.evaluate((el, values) => el.set(values), values)
  const read = (...keys) => app.evaluate((el, keys) => keys.map(key => el.settings[key]), keys)
  const take = () => app.evaluate(el => el.events.splice(0))
  const row = name => app.locator('dryft-layer').filter({ has: page.getByRole('button', { name: `Shape ${name}`, exact: true }) })
  const live = async name => Number((await row(name).locator('.live b').innerText()).replaceAll(',', ''))
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle, Simulation } = window.model
    const el = document.createElement('dryft-studio'), sim = new Simulation()
    Object.assign(el, {
      id: 'dryft-test', sim, pins: [], events: [],
      readTime: () => sim.time, readQuench: () => sim.quench, readTransit: () => sim.transit,
    })
    el.style.cssText = 'position: fixed; top: 0; left: 0; width: 994px; z-index: 9999'
    el.set = patch => {
      el.settings = el.live = applyPatch(el.settings ?? defaults, patch)
      updateWindowStyle(el.style, el.settings)
    }
    el.run = seconds => { for (let t = 0; t < seconds; t += .1) sim.advance(.1, el.live) }
    for (const type of ['tune', 'map-lfo', 'pin-setting', 'open-apps', 'open-section', 'open-instrument'])
      el.addEventListener(type, ({ detail }) => {
        el.events.push([type, detail])
        if (type === 'tune') el.set(detail)
      })
    el.set({ groundFog: 80, impactMist: 120, ash: 300, fire: true, fireAsh: 100, cinders: 200, flow: 30, wind: .5 })
    el.run(8)
    document.body.append(el)
  })
  try {
    const plan = app.locator('dryft-plan canvas'), front = app.locator('dryft-profile canvas')
    await plan.waitFor()
    // Opening, looking and choosing a layer write nothing.
    const stored = await app.evaluate(el => JSON.stringify(el.settings))
    for (const name of ['Impact mist', 'Ground fog', 'Falling ash', 'Pollen', 'Fireflies', 'Glitter', 'Campfire ash', 'Embers']) {
      await button(`Shape ${name}`).click()
      assert.equal(await button(`Shape ${name}`).getAttribute('aria-pressed'), 'true')
      assert.equal(await app.locator('.bank h2').innerText(), name)
    }
    assert.deepEqual(await take(), [])
    assert.equal(await app.evaluate(el => JSON.stringify(el.settings)), stored)

    // The dial is the sum of the rows.
    const names = await app.locator('dryft-layer .live b').allInnerTexts()
    const total = names.reduce((sum, n) => sum + Number(n.replaceAll(',', '')), 0)
    const meter = role('meter', 'Particles aloft')
    assert.equal(Number(await meter.getAttribute('aria-valuenow')), total)
    assert.ok(total > 500)

    // Plan gesture, exact control and keyboard edit one pair of values.
    await button('Shape Ground fog').click()
    const drag = async (target, dx, dy, x = .5, y = .5) => {
      const box = await target.boundingBox()
      await page.mouse.move(box.x + box.width * x, box.y + box.height * y)
      await page.mouse.down()
      await page.mouse.move(box.x + box.width * x + dx / 2, box.y + box.height * y + dy / 2)
      await page.mouse.move(box.x + box.width * x + dx, box.y + box.height * y + dy)
      await page.mouse.up()
      return box.width / 25
    }
    const [x0, z0] = await read('fogX', 'fogZ')
    const metre = await drag(plan, 80, 40, .2, .8)
    const [x1, z1] = await read('fogX', 'fogZ')
    assert.ok(Math.abs(x1 - x0 - 80 / metre) < .11 && Math.abs(z1 - z0 - 40 / metre) < .11, `${x1} ${z1}`)
    assert.equal(Number(await slider('Fog center X').inputValue()), x1)
    assert.equal(Number(await slider('Fog center Z').inputValue()), z1)
    assert.ok((await take()).every(([type, patch]) => type === 'tune' && Object.keys(patch).every(key => key === 'fogX' || key === 'fogZ')))
    await plan.focus()
    await plan.press('ArrowLeft')
    await plan.press('Shift+ArrowDown')
    assert.deepEqual((await read('fogX', 'fogZ')).map(n => n.toFixed(1)), [(x1 - 1).toFixed(1), (z1 + .1).toFixed(1)])
    await slider('Fog radius').press('ArrowUp')
    const [radius] = await read('fogRadius')
    assert.equal(Number(await slider('Fog bank radius').inputValue()), radius)
    await slider('Fog bank radius').press('ArrowUp')
    assert.ok((await read('fogRadius'))[0] > radius)
    assert.equal(Number(await slider('Fog radius').inputValue()), (await read('fogRadius'))[0])

    // Profile gesture: up lifts, outward fans, and fog does not move.
    await take()
    await button('Shape Impact mist').click()
    const before = await read('mistRise', 'mistFan', 'fogX', 'fogHeight')
    await drag(front, 24, -20, .75, .5)
    const after = await read('mistRise', 'mistFan', 'fogX', 'fogHeight')
    assert.ok(after[0] > before[0] && after[1] > before[1], `${before} ${after}`)
    assert.deepEqual(after.slice(2), before.slice(2))
    assert.equal(Number(await slider('Mist lift').first().inputValue()), after[0])
    assert.ok((await take()).every(([, patch]) => Object.keys(patch).every(key => key === 'mistRise' || key === 'mistFan')))

    // Stop the falls. Only the mist goes, and the reason opens its control.
    await set({ flow: 0 })
    await app.evaluate(el => el.updateComplete)
    assert.equal(await live('Impact mist'), 0)
    assert.equal(await live('Ground fog'), 80)
    assert.equal(await row('Impact mist').getByRole('slider').inputValue(), '120')
    await row('Impact mist').locator('.cause').click()
    assert.deepEqual(await take(), [['open-apps', 'flow']])
    await set({ flow: 30 })
    await app.evaluate(el => { el.sim.quench.douse(el.settings); el.run(20); el.requestUpdate() })
    await app.evaluate(el => el.updateComplete)
    assert.equal(await live('Campfire ash'), 0)
    assert.equal(await live('Falling ash'), 300)
    await row('Campfire ash').locator('.cause').click()
    assert.deepEqual(await take(), [['open-apps', 'fire']])
    // A reason inside DRYFT stays inside DRYFT.
    await set({ fogOpacity: 0 })
    await row('Ground fog').locator('.cause').click()
    assert.equal(await app.locator('.bank h2').innerText(), 'Ground fog')
    assert.deepEqual(await take(), [])
    await set({ fogOpacity: .5 })

    // Modulation moves the picture and the counts. Controls stay authored.
    await app.evaluate(el => { el.live = { ...el.settings, groundFog: 20, fogX: -6 }; el.requestUpdate() })
    await app.evaluate(el => el.updateComplete)
    assert.equal(await live('Ground fog'), 20)
    assert.equal(await row('Ground fog').getByRole('slider').inputValue(), '80')
    await set({})

    // A paused scene follows single steps, in the picture as in the counts.
    const picture = () => plan.evaluate(canvas => canvas.toDataURL())
    const held = await picture()
    await page.waitForTimeout(600)
    assert.ok(await picture() === held, 'a held scene keeps its picture')
    await app.evaluate(el => el.run(.5))
    await page.waitForTimeout(600)
    assert.ok(await picture() !== held, 'one step redraws a held scene')

    // Presets and reset leave the fire switch and the wind alone.
    const picker = role('combobox', 'Atmosphere preset')
    await picker.selectOption({ label: 'River fog' })
    assert.deepEqual(await read('wind'), [.5])
    await button('Reset particles').click()
    assert.deepEqual(await read('groundFog', 'fire', 'wind'), [0, true, .5])

    // Every key has a home here, and mapping works from it.
    const lost = await app.evaluate(async el => {
      const lost = []
      for (const { amount, keys } of window.model.moteLayers) for (const key of [amount, ...keys]) if (!await el.reveal(key)) lost.push(key)
      for (const key of ['moteWind', 'moteTurbulence', 'moteSeed']) if (!await el.reveal(key)) lost.push(key)
      if (await el.reveal('flow')) lost.push('claimed flow')
      return lost
    })
    assert.deepEqual(lost, [])

    // Chamber drawing cost, separate from render quality. Software canvas.
    await set({ groundFog: 200, impactMist: 200, ash: 1200, cinders: 600, pollen: 600, fireflies: 200, glitter: 800, fireAsh: 200 })
    const cost = await app.evaluate(async el => {
      const times = []
      for (let i = 0; i < 40; i++) {
        el.run(.1)
        const start = performance.now()
        for (const view of el.shadowRoot.querySelector('dryft-chamber').shadowRoot.querySelectorAll('dryft-profile, dryft-plan')) {
          view.requestUpdate()
          await view.updateComplete
        }
        times.push(performance.now() - start)
      }
      return times.sort((a, b) => a - b)
    })
    console.log(`DRYFT chamber, both views: median ${cost[20].toFixed(2)} ms, worst ${cost[39].toFixed(2)} ms per frame`)

    for (const width of [994, 760, 560, 370, 300]) {
      await app.evaluate((el, width) => { el.style.width = `${width}px` }, width)
      await app.evaluate(el => el.updateComplete)
      const wide = await app.evaluate(el => {
        const over = [], edge = el.getBoundingClientRect().right + 1
        const walk = root => {
          for (const node of root.querySelectorAll('button, input, select, dd, h1, h2, output')) {
            const box = node.getBoundingClientRect()
            if (box.width && box.right > edge) over.push(node.className || node.localName)
          }
          for (const node of root.querySelectorAll('*')) if (node.shadowRoot) walk(node.shadowRoot)
        }
        walk(el.shadowRoot)
        return over
      })
      assert.deepEqual(wide, [], `DRYFT overflows at ${width}px`)
    }

    // The menu's preview is a still that cannot be edited or focused.
    await app.evaluate(el => { el.preview = true })
    assert.ok(await app.locator('article').evaluate(el => el.inert))
    console.log('DRYFT chamber gestures, live counts, causes, modulation, reflow and control paths passed')
  } finally {
    await page.evaluate(() => document.querySelector('#dryft-test')?.remove())
    await page.setViewportSize(viewport)
  }
}

/** The dial on its own: equal decades, clamped ends and a spoken value. */
export async function checkLogGauge(page) {
  const angle = await page.evaluate(async () => {
    const el = document.createElement('log-gauge')
    Object.assign(el, { label: 'Things', caption: 'THINGS', top: 10000, text: '9 things' })
    document.body.append(el)
    const out = {}
    for (const value of [0, 9, 99, 999, 10000, 50000]) {
      Object.assign(el, { value, marker: value })
      await el.updateComplete
      const root = el.shadowRoot
      out[value] = Number(root.querySelector('.hand').getAttribute('transform').match(/-?[\d.]+/)[0])
      if (root.querySelector('.marker').getAttribute('transform') !== root.querySelector('.hand').getAttribute('transform')) out.split = value
    }
    out.role = el.shadowRoot.querySelector('svg').getAttribute('role') + ' ' + el.shadowRoot.querySelector('svg').getAttribute('aria-valuetext')
    el.remove()
    return out
  })
  assert.equal(angle.split, undefined)
  assert.equal(angle.role, 'meter 9 things')
  assert.equal(angle[0], -115)
  assert.ok(Math.abs(angle[99] - angle[9] - (angle[999] - angle[99])) < .5)
  assert.ok(Math.abs(angle[10000] - 115) < .01 && angle[50000] === angle[10000])
}
