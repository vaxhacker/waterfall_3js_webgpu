import assert from 'node:assert/strict'

/** Drive the whole face against a running simulation. The tubes, the gauge,
 * the handles on the picture and the open console must tell one story, and
 * the console must never leave its place under the picture. */
export async function checkDryft(page) {
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1140, height: 900 })
  const app = page.locator('#dryft-test'), station = app.locator('dryft-station')
  const button = (name, root = app) => root.getByRole('button', { name, exact: true })
  const slider = (name, root = app) => root.getByRole('slider', { name, exact: true })
  const set = values => app.evaluate((el, values) => el.set(values), values)
  const read = (...keys) => app.evaluate((el, keys) => keys.map(key => el.settings[key]), keys)
  const take = () => app.evaluate(el => el.events.splice(0))
  const holds = () => app.evaluate(el => el.holds.splice(0))
  const heldByHand = target => target.evaluate(el => el.hasAttribute('data-manual-hold') && getComputedStyle(el).boxShadow !== 'none')
  const settle = () => app.evaluate(async el => {
    await el.updateComplete
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
    await Promise.all(el.shadowRoot.getAnimations({ subtree: true }).map(a => a.finished.catch(() => {})))
  })
  const tube = id => app.locator(`glass-tube[data-layer=${id}]`)
  const grip = id => app.locator(`picture-grip[data-grip=${id}]`)
  const live = async id => Number((await tube(id).getByRole('slider').getAttribute('aria-valuetext')).match(/, (\d+) live/)[1])
  const drag = async (target, dx, dy) => {
    const box = await target.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx / 2, y + dy / 2)
    await page.mouse.move(x + dx, y + dy)
    await page.mouse.up()
    await settle()
    return { x: x + dx, y: y + dy }
  }
  const centre = async target => { const box = await target.boundingBox(); return { x: box.x + box.width / 2, y: box.y + box.height / 2 } }
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle, Simulation } = window.model
    const el = document.createElement('dryft-studio'), sim = new Simulation()
    Object.assign(el, {
      id: 'dryft-test', sim, pins: [], events: [], holds: [], editVisit: {},
      readTime: () => sim.time, readQuench: () => sim.quench, readTransit: () => sim.transit,
    })
    el.style.cssText = 'position: fixed; top: 0; left: 0; width: 1100px; z-index: 9999; --dryft-room: 720px'
    el.set = patch => {
      el.settings = el.live = applyPatch(el.settings ?? defaults, patch)
      updateWindowStyle(el.style, el.settings)
    }
    el.run = seconds => { for (let t = 0; t < seconds; t += .1) sim.advance(.1, el.live) }
    el.addEventListener('hold-setting', ({ detail: { key, hold } }) => el.holds.push([key, hold.value ?? null]))
    for (const type of ['tune', 'map-lfo', 'route-amount', 'pin-setting', 'open-apps', 'open-section', 'open-instrument', 'hearth-action'])
      el.addEventListener(type, ({ detail }) => {
        el.events.push([type, detail])
        if (type === 'tune') el.set(detail)
        if (type === 'map-lfo') el.set({ routes: { ...el.settings.routes, [detail.key]: (el.settings.routes[detail.key] ?? 0) ^ detail.bit } })
        if (type === 'pin-setting') el.pins = el.pins.includes(detail) ? el.pins.filter(key => key !== detail) : [...el.pins, detail]
      })
    el.set({ groundFog: 80, impactMist: 120, ash: 300, fire: true, fireAsh: 100, cinders: 200, flow: 15, wind: .5, surge: 0, flutter: 0 })
    el.run(8)
    document.body.append(el)
  })
  try {
    await tube('fog').waitFor()
    await settle()
    const glass = await app.locator('dryft-picture').boundingBox()
    /** Nothing but the picture's own parts lies over it. */
    const covered = () => app.evaluate(el => {
      const pane = el.shadowRoot.querySelector('dryft-picture'), box = pane.getBoundingClientRect(), over = new Set()
      for (let i = 1; i < 12; i++) for (let j = 1; j < 8; j++) {
        const hit = el.shadowRoot.elementFromPoint(box.x + box.width * i / 12, box.y + box.height * j / 8)
        if (hit !== pane) over.add(hit?.localName ?? 'outside')
      }
      if (document.querySelector(':popover-open')) over.add('popover')
      return [...over]
    })

    // Grips and tubes share one display. Full vat only hides the controls.
    assert.equal(await grip('bank').getAttribute('data-caption'), 'Fog')
    assert.equal(await grip('plume').getAttribute('data-caption'), 'Mist')
    assert.equal(await grip('spark').getAttribute('data-caption'), 'Embers')
    await button('Full vat').click()
    await settle()
    assert.equal(await app.locator('picture-grip, wind-vane').count(), 0)
    assert.equal(await app.locator('.deck').isVisible(), false)
    assert.ok((await app.locator('dryft-picture').boundingBox()).height > glass.height + 200)
    await drag(app.locator('particle-chamber'), 60, -28)
    await page.keyboard.press('Escape')
    await settle()
    assert.ok(await app.locator('.deck').isVisible())
    assert.deepEqual(await take(), [])

    // Opening every page of the console and looking around writes nothing.
    const stored = await app.evaluate(el => JSON.stringify(el.settings))
    const pages = { fog: 3, mist: 3, ash: 1, fireAsh: 2, embers: 2, pollen: 1, flies: 1, glitter: 4 }
    for (const [id, count] of Object.entries(pages)) {
      await tube(id).getByRole('slider').click()
      await settle()
      assert.equal(await tube(id).getByRole('slider').getAttribute('aria-expanded'), 'true')
      assert.equal(await station.locator('nav button').count(), count > 1 ? count : 0, id)
      for (let i = 0; i < count; i++) {
        if (count > 1) await station.locator('nav button').nth(i).click()
        assert.ok(await station.locator('brass-regulator').count() > 0, `${id} page ${i}`)
        assert.deepEqual(await covered(), [], `${id} page ${i}`)
        assert.ok(await app.locator('maker-plate').isVisible())
      }
    }
    await button('Mixer', station).click()
    await settle()
    assert.equal(await station.count(), 0)
    for (const name of ['Presets', 'Motion settings']) {
      await button(name).click()
      await settle()
      assert.deepEqual(await covered(), [], name)
      assert.ok(await app.locator('maker-plate').isVisible())
    }
    for (const name of ['Sources', 'Explorer', 'Air']) await button(name, station).click()
    await page.keyboard.press('Escape')
    await settle()
    assert.equal(await station.count(), 0, 'Escape goes back')
    assert.deepEqual(await take(), [])
    assert.equal(await app.evaluate(el => JSON.stringify(el.settings)), stored)

    // The same tube, a press on the picture and Escape all lead back.
    for (const leave of [() => tube('mist').getByRole('slider').click(), () => page.mouse.click(glass.x + glass.width * .5, glass.y + 40), () => page.keyboard.press('Escape')]) {
      await tube('mist').getByRole('slider').click()
      await settle()
      assert.equal(await station.count(), 1)
      await leave()
      await settle()
      assert.equal(await station.count(), 0)
    }

    // The glitter handle belongs at the top corner of its placed cloud.
    await tube('glitter').getByRole('slider').click()
    await button('Place', station).click()
    await settle()
    const [reach, height] = await read('glitterReach', 'glitterHeight')
    const target = await drag(grip('spark'), 25, -17), corner = await centre(grip('spark'))
    assert.ok(Math.hypot(corner.x - target.x, corner.y - target.y) < 9)
    const [wider, taller] = await read('glitterReach', 'glitterHeight')
    assert.ok(wider > reach && taller > height)
    await set({ glitterReach: reach, glitterHeight: height })
    await button('Mixer', station).click()
    await settle()
    await take()

    // The gauge is the sum of the tubes.
    let total = 0
    for (const id of Object.keys(pages)) total += await live(id)
    assert.equal(Number(await app.getByRole('meter', { name: 'Particles aloft' }).getAttribute('aria-valuenow')), total)
    assert.ok(total > 500)

    // A tube sets only its amount. A press alone does not.
    await drag(tube('fog'), 0, -20)
    let events = await take()
    assert.ok((await read('groundFog'))[0] > 80)
    assert.ok(events.length && events.every(([type, patch]) => type === 'tune' && Object.keys(patch).join() === 'groundFog'))
    assert.equal(await station.count(), 0, 'a drag is not a press')
    await slider('Ground fog amount').press('ArrowDown')
    const [amount] = await read('groundFog')
    assert.equal(await app.locator('.channel').first().locator('.set').innerText(), String(amount))

    // The collar starts at the saved amount. A pen release cannot end a
    // mouse drag, and Escape cannot overwrite a newer edit in this visit.
    const collar = slider('Ground fog amount'), fog = await centre(collar)
    await app.evaluate(el => { el.live = { ...el.settings, groundFog: 12 } })
    await settle()
    await holds()
    await page.mouse.move(fog.x, fog.y)
    await page.mouse.down()
    try {
      assert.deepEqual(await holds(), [['groundFog', amount]])
      await page.mouse.move(fog.x, fog.y + 20)
      assert.ok((await read('groundFog'))[0] < amount)
      await collar.dispatchEvent('pointerup', { pointerId: 710, pointerType: 'pen', isPrimary: true })
      assert.equal(await heldByHand(collar), true)
      await set({ groundFog: 23 })
      await settle()
      await page.keyboard.press('Escape')
      assert.deepEqual(await read('groundFog'), [23])
      assert.deepEqual(await holds(), [['groundFog', null]])
      assert.equal(await heldByHand(collar), false)
    } finally { await page.mouse.up() }
    // Full vat keeps the deck mounted. Reopening it does not revive a pull.
    await page.mouse.move(fog.x, fog.y)
    await page.mouse.down()
    try {
      await app.evaluate(el => { el.full = true })
      await settle()
      assert.deepEqual(await holds(), [['groundFog', 23], ['groundFog', null]])
      await app.evaluate(el => { el.full = false })
      await settle()
      await page.mouse.move(fog.x, fog.y - 22)
    } finally { await page.mouse.up() }
    assert.deepEqual(await read('groundFog'), [23])
    assert.equal(await station.count(), 0)
    await set({ groundFog: amount })
    await settle()

    // The vessel holds particles of its own, not a picture of the scene.
    const chamber = app.locator('particle-chamber canvas')
    const lit = () => chamber.evaluate(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.reduce((n, v, i) => n + (i % 4 === 3 && v > 30 ? 1 : 0), 0))
    assert.ok(await lit() > 500)
    const amounts = await app.evaluate(el => Object.fromEntries(window.model.moteLayers.map(({ amount }) => [amount, el.settings[amount]])))
    await set(Object.fromEntries(Object.keys(amounts).map(key => [key, 0])))
    await page.waitForTimeout(300)
    assert.equal(await lit(), 0, 'closed tubes leave the vessel empty')
    assert.ok(await app.getByText('The vat is empty').isVisible())
    // Check the rendered particles themselves, not only handle positions.
    const centreOfLight = async patch => {
      await set(patch)
      await settle()
      return chamber.evaluate(canvas => {
        const { width, height } = canvas
        const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data
        let mass = 0, x = 0, y = 0
        for (let i = 0; i < width * height; i++) {
          const weight = Math.max(0, pixels[4 * i + 3] - 55)
          mass += weight
          x += (i % width) * weight
          y += Math.floor(i / width) * weight
        }
        return { x: x / mass / width, y: y / mass / height }
      })
    }
    const [fogX, mistRise, emberLift] = await read('fogX', 'mistRise', 'emberLift')
    const left = await centreOfLight({ groundFog: 80, fogX: -3 })
    assert.ok((await centreOfLight({ fogX: 3 })).x > left.x + .13, 'the fog itself moves across the glass')
    const low = await centreOfLight({ groundFog: 0, fogX, impactMist: 120, mistRise: .25 })
    assert.ok((await centreOfLight({ mistRise: 3 })).y < low.y - .08, 'raising the mist lifts its cloud')
    const coals = await centreOfLight({ impactMist: 0, mistRise, cinders: 180, emberLift: .25 })
    assert.ok((await centreOfLight({ emberLift: 1.4 })).y < coals.y - .07, 'lifting the sparks raises the ember cloud')
    await set({ cinders: 0, emberLift, fire: false, ash: 23, flow: 0 })
    await take()
    await button('Mix all').click()
    await settle()
    assert.deepEqual(await read('ash', 'fire', 'flow', 'wind'), [23, true, 0, .5])
    assert.ok((await read(...Object.keys(amounts))).every(value => value > 0))
    assert.equal(await live('mist'), 0, 'mixing respects a stopped waterfall')
    assert.equal((await take()).length, 1, 'mix all is a single edit')
    await set({ ...amounts, flow: 15 })
    await settle()
    assert.deepEqual(await take(), [])
    assert.ok(await grip('plume').isVisible())
    // Handles land where they are dropped.
    for (const [id, dx, dy, keys] of [['bank', 44, 2, 'fogX,fogZ'], ['right', 24, 0, 'fogRadius'], ['plume', 0, -14, 'mistFan,mistRise'], ['spark', 14, -12, 'emberSpread,emberLift']]) {
      await take()
      const to = await drag(grip(id), dx, dy), at = await centre(grip(id))
      assert.ok(Math.hypot(at.x - to.x, at.y - to.y) < 9, `${id}: ${JSON.stringify([at, to])}`)
      assert.ok((await take()).every(([type, patch]) => type === 'tune' && keys.includes(Object.keys(patch).join())), id)
    }
    // A longer life moves no handle. Handles move for their own settings.
    const spots = async () => [await centre(grip('plume')), await centre(grip('spark'))]
    const [lives, rest] = [await read('mistLife', 'emberLife'), await spots()]
    await set({ mistLife: 6, emberLife: 6 })
    await settle()
    assert.deepEqual(await spots(), rest, 'a lifetime moved a handle')
    await set({ mistLife: lives[0], emberLife: lives[1] })
    // Asking for more embers lights the campfire they rise from.
    await set({ fire: false })
    await take()
    await slider('Embers amount').press('ArrowUp')
    assert.deepEqual(await read('fire'), [true])
    await set({ fire: false })
    await slider('Embers amount').press('ArrowDown')
    assert.deepEqual(await read('fire'), [false], 'asking for fewer lights nothing')
    // Escape in the same drag puts the fire out again.
    await set({ fire: false, cinders: 200 })
    const ember = await tube('embers').getByRole('slider').boundingBox()
    await page.mouse.move(ember.x + ember.width / 2, ember.y + ember.height / 2)
    await page.mouse.down()
    await page.mouse.move(ember.x + ember.width / 2, ember.y + ember.height / 2 - 24, { steps: 4 })
    assert.deepEqual(await read('fire'), [true])
    await page.keyboard.press('Escape')
    assert.deepEqual(await read('fire', 'cinders'), [false, 200])
    await page.mouse.up()
    // So does a drag that went below the start first. Less than the start lights nothing.
    await page.mouse.down()
    await page.mouse.move(ember.x + ember.width / 2, ember.y + ember.height / 2 + 6, { steps: 3 })
    await page.mouse.move(ember.x + ember.width / 2, ember.y + ember.height / 2 + 18, { steps: 3 })
    await page.keyboard.press('Escape')
    assert.deepEqual(await read('cinders'), [200])
    await page.mouse.up()
    // Ending below the start lights nothing, however fast it was crossed.
    await page.mouse.move(ember.x + ember.width / 2, ember.y + ember.height / 2)
    await page.mouse.down()
    await page.mouse.move(ember.x + ember.width / 2, ember.y + ember.height / 2 - 20, { steps: 3 })
    assert.deepEqual(await read('fire'), [true])
    await page.mouse.move(ember.x + ember.width / 2, ember.y + ember.height / 2 + 20)
    await page.mouse.up()
    assert.equal((await read('fire'))[0], false)
    assert.ok((await read('cinders'))[0] < 200)
    // A second finger does not change what the drag goes back to.
    await set({ fire: false, cinders: 200 })
    await page.mouse.move(ember.x + ember.width / 2, ember.y + ember.height / 2)
    await page.mouse.down()
    await page.mouse.move(ember.x + ember.width / 2, ember.y + ember.height / 2 - 24, { steps: 4 })
    await tube('mist').evaluate(el => {
      const touch = { bubbles: true, composed: true, isPrimary: false, pointerId: 7, pointerType: 'touch' }
      for (const type of ['pointerdown', 'pointerup']) el.dispatchEvent(new PointerEvent(type, touch))
      // A pen can be primary too. It owns neither the pull nor its fire.
      el.dispatchEvent(new PointerEvent('pointerup', { ...touch, isPrimary: true, pointerId: 8, pointerType: 'pen' }))
    })
    await page.keyboard.press('Escape')
    assert.deepEqual(await read('fire', 'cinders'), [false, 200])
    await page.mouse.up()
    // Another layer's keys do not put out what these lit.
    await set({ fire: false, cinders: 0, fireAsh: 0 })
    await slider('Embers amount').press('End')
    await slider('Campfire ash amount').press('ArrowUp')
    await slider('Campfire ash amount').press('ArrowDown')
    assert.deepEqual(await read('fire', 'fireAsh'), [true, 0])
    await set({ fire: true, cinders: 200 })
    await take()
    await settle()
    // Escape during a drag puts the start back.
    const held = await read('fogX', 'fogZ'), at = await centre(grip('bank'))
    await holds()
    await page.mouse.move(at.x, at.y)
    await page.mouse.down()
    await page.mouse.move(at.x + 60, at.y + 10, { steps: 4 })
    assert.notDeepEqual(await read('fogX', 'fogZ'), held)
    assert.deepEqual(await holds(), [['fogX', held[0]], ['fogZ', held[1]]])
    assert.equal(await grip('bank').evaluate(el => el.hasAttribute('data-manual-hold') && getComputedStyle(el.shadowRoot.querySelector('button')).boxShadow !== 'none'), true)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await read('fogX', 'fogZ'), held)
    assert.deepEqual(await holds(), [['fogX', null], ['fogZ', null]])

    // The glass around a jewel uses the same projection. A visit change
    // releases the glass before the pointer can move the replacement bank.
    const surface = app.locator('dryft-picture .glass')
    await page.mouse.move(at.x + 30, at.y)
    await page.mouse.down()
    try {
      await page.mouse.move(at.x + 60, at.y)
      assert.equal(await surface.evaluate(el => el.hasAttribute('data-manual-hold')), true)
      await app.evaluate((el, [fogX, fogZ]) => { el.editVisit = {}; el.set({ fogX, fogZ }) }, held)
      await settle()
      assert.equal(await surface.evaluate(el => el.hasAttribute('data-manual-hold')), false)
      await page.mouse.move(at.x + 75, at.y + 12)
    } finally { await page.mouse.up() }
    assert.deepEqual(await read('fogX', 'fogZ'), held)

    // Keyboard input addresses the focused jewel, even with another one
    // under the mouse. Hold only its authored radius.
    const [radius] = await read('fogRadius')
    await app.evaluate(el => { el.live = { ...el.settings, fogRadius: 2 } })
    await settle()
    await holds()
    await grip('right').getByRole('button').focus()
    await page.mouse.move(at.x, at.y)
    await page.keyboard.down('ArrowLeft')
    try {
      assert.deepEqual(await holds(), [['fogRadius', radius]])
      assert.deepEqual(await read('fogRadius'), [Number((radius - .1).toFixed(1))])
    } finally { await page.keyboard.up('ArrowLeft') }
    assert.deepEqual(await holds(), [['fogRadius', null]])
    await set({ fogRadius: radius })
    await tube('fog').getByRole('slider').click()
    await settle()
    const plan = button('Ground fog plan', station)
    const rim = await centre(plan.locator('circle[fill="url(#ivory)"]'))
    await holds()
    await page.mouse.move(rim.x, rim.y)
    await page.mouse.down()
    try {
      await page.mouse.move(rim.x + 16, rim.y)
      assert.equal(await heldByHand(plan), true)
      assert.deepEqual(await holds(), [['fogRadius', radius]])
      assert.ok((await read('fogRadius'))[0] > radius)
      await set({ fogX: -3, fogZ: 7 })
      await settle()
      await page.keyboard.press('Escape')
      assert.deepEqual(await read('fogRadius', 'fogX', 'fogZ'), [radius, -3, 7], 'radius undo leaves newer position alone')
      assert.deepEqual(await holds(), [['fogRadius', null]])
    } finally { await page.mouse.up() }
    await set({ fogX: held[0], fogZ: held[1] })
    await button('Mixer', station).click()

    // Pressing a handle opens its layer with that setting in hand.
    await settle()
    await grip('plume').getByRole('button').click()
    await settle()
    assert.equal(await button('Decrease Mist lift', station).count(), 1)
    const [lift] = await read('mistRise')
    await button('Increase Mist lift', station).click()
    assert.ok((await read('mistRise'))[0] > lift)
    // The drawn part, the value and the keys edit the one setting.
    await drag(slider('Mist fan', station), 0, -12)
    const [fan] = await read('mistFan')
    const fanHandle = slider('Mist fan', station)
    await holds()
    await fanHandle.focus()
    await page.keyboard.down('ArrowUp')
    try {
      assert.equal(await heldByHand(fanHandle), true)
      assert.deepEqual(await holds(), [['mistFan', fan]])
      const afterStep = await read('mistFan')
      await app.evaluate(el => { el.editVisit = {} })
      await settle()
      assert.deepEqual(await holds(), [['mistFan', null]])
      assert.equal(await heldByHand(fanHandle), false)
      await page.keyboard.down('ArrowUp')
      assert.deepEqual(await read('mistFan'), afterStep, 'a repeating key cannot cross visits')
    } finally { await page.keyboard.up('ArrowUp') }
    assert.ok((await read('mistFan'))[0] > fan)
    // The same brass part can become another parameter on the next page.
    const figure = button('Edit value · Mist fan', station), number = await centre(figure)
    const [fromFigure, aspect] = await read('mistFan', 'mistAspect')
    await page.mouse.move(number.x, number.y)
    await page.mouse.down()
    try {
      await page.mouse.move(number.x, number.y - 21)
      assert.equal(await heldByHand(station.locator('.value[data-manual-hold]')), true)
      assert.notDeepEqual(await read('mistFan'), [fromFigure])
      await button('Billow', station).evaluate(el => el.click())
      await settle()
      assert.deepEqual(await holds(), [['mistFan', fromFigure], ['mistFan', null]])
      await page.mouse.move(number.x, number.y - 50)
    } finally { await page.mouse.up() }
    assert.deepEqual(await read('mistAspect'), [aspect])
    await button('Plume', station).click()
    await settle()
    const beforeDraft = await read('mistFan')
    await figure.click()
    await station.getByRole('textbox').fill('2.75')
    await app.evaluate(el => { el.editVisit = {} })
    await settle()
    assert.equal(await station.getByRole('textbox').count(), 0)
    assert.deepEqual(await read('mistFan'), beforeDraft)
    await figure.click()
    await station.getByRole('textbox').fill('1.25')
    await page.keyboard.press('Enter')
    assert.deepEqual(await read('mistFan'), [1.25])
    assert.equal(await station.count(), 1, 'Enter stays in the console')

    // Mapping, amount and pin belong to the setting in hand.
    await take()
    await button('LFO B · Mist fan', station).click()
    await button('Pin Mist fan', station).click()
    assert.deepEqual(await take(), [['map-lfo', { key: 'mistFan', bit: 2 }], ['pin-setting', 'mistFan']])
    await settle()
    assert.equal(await button('Unpin Mist fan', station).getAttribute('aria-pressed'), 'true')
    await button('LFO B · Mist fan', station).click({ button: 'right' })
    await settle()
    await station.getByRole('slider', { name: 'LFO B amount · Mist fan' }).fill('40')
    assert.deepEqual((await take()).at(-1), ['route-amount', { key: 'mistFan', bit: 2, amount: .4 }])
    await page.keyboard.press('Escape')
    await settle()
    assert.equal(await station.locator('.amount').count(), 0)
    assert.equal(await station.locator('parameter-routes').count(), 1, 'Escape leaves the amount first')
    await page.keyboard.press('Escape')
    await settle()

    // Stop the falls. Only the mist goes, and the reason opens its control.
    await set({ flow: 0 })
    await settle()
    assert.deepEqual([await live('mist'), await live('fog')], [0, amount])
    assert.equal(await tube('mist').getByRole('slider').getAttribute('aria-valuenow'), '120')
    await tube('mist').getByRole('slider').click()
    await settle()
    await take()
    await button('0 live · Falls stopped').click()
    assert.deepEqual(await take(), [['open-apps', 'flow']])
    await set({ flow: 15 })

    // The page reports the sources and changes nothing. A sentence opens the
    // control it names. Back returns to the layer.
    await button('Waterfall', station).click()
    await settle()
    const states = () => station.locator('.states p').evaluateAll(all => all.map(p => [...p.childNodes].filter(({ nodeType }) => nodeType !== 8).map(node => node.textContent).join(' · ')))
    assert.deepEqual(await states(), ['Waterfall · Flowing', 'Campfire · Burning'])
    assert.equal(await station.getByRole('switch').count(), 0)
    await set({ freeze: 100, fire: false })
    await settle()
    assert.deepEqual(await states(), ['Waterfall · Frozen · Frozen fraction is in Apps → Icicle', 'Campfire · Fire out · Its switch is in Apps → Campfire'])
    await button('Frozen fraction is in Apps → Icicle', station).click()
    await button('Its switch is in Apps → Campfire', station).click()
    assert.deepEqual(await take(), [['open-apps', 'freeze'], ['open-apps', 'fire']])
    await set({ freeze: 0, flow: 0, fire: true })
    await app.evaluate(el => { el.sim.quench.douse(el.settings); el.run(20); el.requestUpdate() })
    await settle()
    assert.deepEqual(await states(), ['Waterfall · Stopped · Flow rate is in Apps → Waterfall Designer', 'Campfire · Doused · Relight is in Apps → Campfire'])
    await button('Flow rate is in Apps → Waterfall Designer', station).click()
    await button('Relight is in Apps → Campfire', station).click()
    assert.deepEqual(await take(), [['open-apps', 'flow'], ['open-apps', 'fire']])
    assert.deepEqual([await live('fireAsh'), await live('ash')], [0, 300])
    await set({ flow: 15 })
    await app.evaluate(el => { el.sim.quench.relight(); el.run(8); el.requestUpdate() })
    await settle()
    assert.deepEqual(await take(), [])
    await button('Back', station).click()
    await settle()
    assert.equal(await tube('mist').getByRole('slider').getAttribute('aria-expanded'), 'true')
    await page.keyboard.press('Escape')
    await settle()
    // Other makers of vapor open where they live.
    await button('Motion settings').click()
    await button('Scene wind in Local Forecast', station).click()
    assert.deepEqual(await take(), [['open-apps', 'wind']])
    await button('Explorer', station).click()
    for (const name of ['Precipitation Weather ↗', 'Liquid spray Waterfall ↗', 'Exhaust City ↗', 'Machine fog Fog machine ↗']) await station.locator('.router button').filter({ hasText: name.split(' ')[0] }).click()
    events = await take()
    assert.deepEqual(events.map(([, field]) => field), ['rain', 'spray', 'cityExhaust', 'fogClouds'])
    assert.ok(events.every(([type]) => type === 'open-apps' || type === 'open-section'))
    await page.keyboard.press('Escape')
    await settle()

    // Modulation moves the light and the handle. The collar stays authored.
    const before = await centre(grip('bank'))
    await app.evaluate(el => { el.live = { ...el.settings, groundFog: 20, fogX: -6 } })
    await settle()
    assert.equal(await live('fog'), 20)
    assert.equal(await tube('fog').getByRole('slider').getAttribute('aria-valuenow'), String(amount))
    assert.ok((await centre(grip('bank'))).x < before.x)
    await set({})
    await settle()

    // The vane moves only what DRYFT owns. The scene keeps its wind.
    await take()
    await app.evaluate(el => { el.live = { ...el.settings, moteWind: 2.5 } })
    await settle()
    await holds()
    const vane = app.locator('wind-vane').getByRole('slider'), arrow = await centre(vane)
    await page.mouse.move(arrow.x, arrow.y)
    await page.mouse.down()
    try {
      assert.equal(await heldByHand(vane), true)
      assert.deepEqual(await holds(), [['moteWind', 1]])
      // Simulate a quick flick that reaches the control only at pointerup.
      await vane.evaluate(el => el.addEventListener('pointermove', e => e.stopImmediatePropagation(), { capture: true, once: true }))
      await page.mouse.move(arrow.x + 30, arrow.y)
      assert.deepEqual(await read('moteWind'), [1])
    } finally { await page.mouse.up() }
    assert.deepEqual(await holds(), [['moteWind', null]])
    assert.deepEqual(await read('moteWind'), [1.45])
    assert.deepEqual(await read('wind'), [.5])
    assert.equal(await station.count(), 0)

    await page.mouse.move(arrow.x, arrow.y)
    await page.mouse.down()
    try {
      await page.mouse.move(arrow.x + 30, arrow.y)
      await app.evaluate(el => { el.editVisit = {}; el.set({ moteWind: .65 }) })
      await settle()
      assert.equal(await heldByHand(vane), false)
      await page.mouse.move(arrow.x + 55, arrow.y)
    } finally { await page.mouse.up() }
    assert.deepEqual(await read('moteWind'), [.65], 'a retained vane loses capture on a cut')
    assert.deepEqual(await holds(), [['moteWind', 1.45], ['moteWind', null]])

    // Presets apply at once and leave the wind alone. So does the reset.
    await button('Presets').click()
    await button('River fog preset', station).click()
    assert.equal(await button('River fog preset', station).getAttribute('aria-pressed'), 'true')
    await button('Reset particles', station).click()
    assert.deepEqual(await read('groundFog', 'fire', 'wind', 'moteWind'), [0, true, .5, 1])
    await page.keyboard.press('Escape')
    await settle()

    // Guides can go, and nothing on the picture is left to press by mistake.
    await button('Full vat').click()
    assert.equal(await app.locator('picture-grip').count(), 0)
    await button('Show mixer').click()
    assert.equal(await grip('bank').count(), 0, 'no fog handle when the bank is off')
    assert.ok(await grip('spark').isVisible())

    // Every key has a home here, and a jump lands on it.
    const lost = await app.evaluate(async el => {
      const lost = [], keys = new Set([...window.model.moteLayers.flatMap(({ amount, keys }) => [amount, ...keys]), 'moteWind', 'moteTurbulence', 'moteSeed'])
      for (const key of keys) if (!await el.reveal(key)) lost.push(key)
      if (await el.reveal('flow')) lost.push('claimed flow')
      return lost
    })
    assert.deepEqual(lost, [])

    const checkBounds = async (key, width) => {
      const over = await app.evaluate(el => {
        const over = [], box = el.getBoundingClientRect()
        const walk = root => {
          for (const node of root.querySelectorAll('button, input, h2, p, summary')) {
            // Chrome can report boxes inside a closed details element.
            // Open the emitter below to check those controls at every width.
            if (!node.checkVisibility()) continue
            const r = node.getBoundingClientRect()
            if (r.width && (r.right > box.right + 1 || r.left < box.left - 1 || r.bottom > box.bottom + 1)) over.push(node.className || node.localName)
          }
          for (const node of root.querySelectorAll('*')) if (node.shadowRoot && node.localName !== 'preset-strip') walk(node.shadowRoot)
        }
        walk(el.shadowRoot)
        return over
      })
      assert.deepEqual(over, [], `${key} at ${width}px`)
    }
    const nozzle = app.locator('details.nozzle')
    const summary = nozzle.locator('summary')
    const emitters = nozzle.locator('.jet flow-slider')
    // No page spills over the edge at any width.
    for (const width of [1100, 940, 600, 390, 360]) {
      await app.evaluate((el, width) => { el.style.width = `${width}px`; el.style.setProperty('--dryft-room', width < 900 ? '800px' : '720px') }, width)
      await settle()
      for (const key of ['mistFan', 'emberTrail', 'glitterZ', 'fogX', 'moteSeed']) {
        await app.evaluate((el, key) => el.reveal(key), key)
        await settle()
        await checkBounds(key, width)
        if (key === 'mistFan') {
          assert.ok(await summary.isVisible())
          assert.equal(await emitters.count(), 14)
          assert.equal(await emitters.filter({ visible: true }).count(), 0)
          await summary.evaluate(node => node.click())
          await settle()
          assert.equal(await emitters.filter({ visible: true }).count(), 14)
          await checkBounds('emitter', width)
          await summary.evaluate(node => node.click())
          await settle()
          assert.equal(await emitters.filter({ visible: true }).count(), 0)
        }
        assert.ok(await app.locator('maker-plate').isVisible(), `the mark at ${width}px`)
        if (width < 400) for (const box of await station.locator('parameter-routes [data-bit]').evaluateAll(all => all.map(node => node.getBoundingClientRect().toJSON())))
          assert.ok(box.width >= 35.5 && box.height >= 35.5, `${key}: a thumb fits its LFO buttons at ${width}px, not ${box.width} by ${box.height}`)
      }
    }

    // A phone on its side leaves the window little room. The picture keeps some.
    await app.evaluate(el => { el.style.width = '390px'; el.style.setProperty('--dryft-room', '328px') })
    await settle()
    const { height: strip } = await app.locator('dryft-picture').boundingBox()
    assert.ok(strip >= 80, `the picture is ${strip} px high`)

    // The menu's preview is inert.
    await app.evaluate(el => { el.preview = true })
    assert.ok(await app.locator('article').evaluate(el => el.inert))
    await app.evaluate(el => el.remove())
    console.log('DRYFT tubes, picture handles, console pages, mapping, sources, causes and reflow passed')
  } finally {
    await page.evaluate(() => document.querySelector('#dryft-test')?.remove())
    await page.setViewportSize(viewport)
  }
}

/** The gauge on its own: round scales, clear counts and one accessible value. */
export async function checkBrassGauge(page) {
  const read = await page.evaluate(async () => {
    const el = document.createElement('brass-gauge'), out = []
    Object.assign(el, { label: 'Things', caption: 'THINGS' })
    document.body.append(el)
    for (const [value, room] of [[0, 0], [50, 100], [500, 2000], [3000, 2500], [17020, 17020]]) {
      Object.assign(el, { value, room })
      await el.updateComplete
      const meter = el.shadowRoot.querySelector('[role=meter]')
      out.push([meter.getAttribute('aria-valuemax'), el.shadowRoot.querySelector('.needle').getAttribute('style'), el.shadowRoot.querySelector('.count').textContent])
    }
    el.remove()
    return out
  })
  assert.deepEqual(read, [['100', 'transform:rotate(-116deg)', '0000'], ['100', 'transform:rotate(0deg)', '0050'], ['2000', 'transform:rotate(-58deg)', '0500'],
    ['4000', 'transform:rotate(58deg)', '3000'], ['20000', `transform:rotate(${232 * (.851 - .5)}deg)`, '17020']])
}
