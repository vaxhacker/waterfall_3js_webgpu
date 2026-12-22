import assert from 'node:assert/strict'

const bodies = ['sun', 'moon', 'planet', 'B', 'C', 'lunar']
const scenes = ['Hidden Sanctuary', 'The Dreaming Reef', 'Lunar Falls', 'Two Dawns at Longdendale']
const crowded = {
  moon: 4, planet: 8, sunBPower: 1, sunCPower: .9, lunarRadius: 11, moonSpeed: 0, orbitSpeed: 0,
  sun: 14, moonX: 14, longitude: 14, sunBAzimuth: 14, sunCAzimuth: 14, lunarAzimuth: 14,
  elevation: 14, moonY: 14, latitude: 14, sunBAlt: 14, sunCAlt: 14, lunarElevation: 14,
}

/** One studio on a page of its own, with every edit and signal on record. */
async function mount(page, { scene = '', patch = {}, time = 41, running = false } = {}) {
  await page.evaluate(({ scene, patch, time, running }) => {
    document.getElementById('orrery-test')?.remove()
    const { defaults, presets, preset, applyPatch, updateWindowStyle } = window.model
    const index = presets.findIndex(p => p.name === scene)
    if (scene && index < 0) throw Error('No scene ' + scene)
    const el = document.createElement('orrery-studio')
    el.id = 'orrery-test'
    el.style.cssText = 'position:fixed;left:0;top:0;width:min(902px,100vw);max-height:100dvh;overflow:auto;z-index:900'
    el.settings = { ...(scene ? preset(index) : defaults), ...patch }
    updateWindowStyle(el.style, el.settings)
    Object.assign(el, { pins: [], running, time, reads: 0, writes: [], signals: [] })
    el.readTime = () => { el.reads++; return el.time }
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    for (const type of ['pin-setting', 'map-lfo', 'open-instrument', 'get-audio', 'toggle-audio'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
  }, { scene, patch, time, running })
  const host = page.locator('#orrery-test')
  await host.locator('orrery-dial svg').waitFor()
  const dial = host.locator('orrery-dial'), sky = host.locator('orrery-horizon'), clock = host.locator('orrery-clock')
  return {
    host, dial, sky, clock,
    button: name => host.getByRole('button', { name, exact: true }),
    view: name => host.getByRole('tab', { name, exact: true }).click(),
    motion: name => host.getByRole('radio', { name, exact: true }).check(),
    pick: id => host.locator(`sky-table button[data-body="${id}"]`).click(),
    row: async id => (await host.locator('sky-table tbody tr').nth(bodies.indexOf(id)).locator('th,td').allTextContents()).map(t => t.trim()),
    read: key => host.evaluate((el, k) => el.settings[k], key),
    settings: () => host.evaluate(el => JSON.stringify(el.settings)),
    writes: () => host.evaluate(el => el.writes.splice(0)),
    signals: () => host.evaluate(el => el.signals.splice(0)),
    state: async () => (await host.locator('.state').innerText()).replace(/\s+/g, ' ').trim(),
    set: patch => host.evaluate((el, p) => { el.settings = { ...el.settings, ...p } }, patch),
    /** Move time and have every reader look at it now, not at its next tick. */
    jump: time => host.evaluate(async (el, to) => {
      el.time = to
      await Promise.all(['orrery-dial', 'orrery-horizon', 'orrery-clock', 'sky-table'].map(name => {
        const part = el.shadowRoot.querySelector(name)
        part?.requestUpdate()
        return part?.updateComplete
      }))
    }, time),
    params: () => host.evaluate(el => [el, el.shadowRoot.querySelector('orrery-clock')].flatMap(n =>
      [...n?.shadowRoot.querySelectorAll('flow-slider,flow-select,[data-setting]') ?? []].map(d => d.param ?? d.field ?? d.dataset.setting))),
  }
}
const center = async locator => {
  const { x, y, width, height } = await locator.boundingBox()
  return { x: x + width / 2, y: y + height / 2, width, height }
}

/** Drag a marker by an angle around a point, or cancel with Escape. */
async function turn(page, handle, hub, degrees, cancel = false) {
  const p = await center(handle)
  const x = p.x - hub.x, y = p.y - hub.y
  await page.mouse.move(p.x, p.y)
  await page.mouse.down()
  for (let i = 1; i <= 6; i++) {
    const a = i / 6 * degrees * Math.PI / 180
    await page.mouse.move(hub.x + x * Math.cos(a) - y * Math.sin(a), hub.y + y * Math.cos(a) + x * Math.sin(a))
  }
  const held = await center(handle)
  const goal = { x: hub.x + x * Math.cos(degrees * Math.PI / 180) - y * Math.sin(degrees * Math.PI / 180),
    y: hub.y + y * Math.cos(degrees * Math.PI / 180) + x * Math.sin(degrees * Math.PI / 180) }
  if (cancel) await page.keyboard.press('Escape')
  await page.mouse.up()
  return Math.hypot(held.x - goal.x, held.y - goal.y)
}

export async function checkOrrery(page) {
  const size = page.viewportSize()
  try {
    await checkParts(page)
    await checkMotion(page)
    await checkViews(page)
    await checkDial(page)
    await checkTouch(page)
    await checkObservatory(page)
    await checkClock(page)
    await checkRouting(page)
    await checkIdle(page)
    await page.setViewportSize(size)
    await checkLayouts(page)
  } finally {
    await page.evaluate(() => document.getElementById('orrery-test')?.remove())
    await page.setViewportSize(size)
  }
}

/** The wheel and the gauge are general elements and get checked alone. */
async function checkParts(page) {
  const parts = await page.evaluate(async () => {
    const wheel = document.createElement('numeral-wheel'), gauge = document.createElement('brass-gauge')
    Object.assign(wheel, { value: -12.34, label: 'Celestial day', unit: 'days' })
    Object.assign(gauge, { min: -10, max: 10, value: 5, label: 'Tide', text: '+5.0 cm' })
    document.body.append(wheel, gauge)
    await Promise.all([wheel.updateComplete, gauge.updateComplete])
    const face = wheel.shadowRoot.querySelector('.case'), meter = gauge.shadowRoot.querySelector('[role="meter"]')
    const hand = () => gauge.shadowRoot.querySelector('g[transform^="rotate"]').getAttribute('transform')
    const seen = {
      name: face.getAttribute('aria-label'), wheels: wheel.shadowRoot.querySelectorAll('.wheel').length,
      sign: wheel.shadowRoot.querySelector('.sign').textContent,
      meter: ['valuemin', 'valuemax', 'valuenow', 'valuetext'].map(n => meter.getAttribute('aria-' + n)), hand: hand(),
    }
    gauge.value = 400
    await gauge.updateComplete
    seen.stop = [hand(), meter.getAttribute('aria-valuenow')]
    wheel.remove()
    gauge.remove()
    return seen
  })
  assert.deepEqual(parts, {
    name: 'Celestial day −12.34 days', wheels: 5, sign: '−', meter: ['-10', '10', '5', '+5.0 cm'], hand: 'rotate(31.00)',
    stop: ['rotate(62.00)', '10'],
  })
}

/** Engaging and leaving orbits in the named scenes. */
async function checkMotion(page) {
  for (const scene of scenes) {
    const o = await mount(page, { scene })
    const before = await o.settings()
    const places = async () => Object.fromEntries(await Promise.all(bodies.map(async id => [id, await o.row(id)])))
    const seen = await places()
    assert.match(await o.state(), /^Hand-placed/)
    assert.equal(await o.dial.locator('.wheel').getAttribute('data-orbit'), null)
    const anchor = await o.dial.boundingBox()
    await o.motion('In orbit')
    assert.match(await o.state(), /^Waiting Orbits engaged\. Every body is where you left it\..*Undo$/, scene)
    assert.equal(await o.dial.locator('.wheel').getAttribute('data-orbit'), '')
    const after = await places()
    for (const id of bodies) for (const i of [1, 2]) {
      const shift = Math.abs(parseFloat(after[id][i].replace('−', '-')) - parseFloat(seen[id][i].replace('−', '-')))
      if (seen[id][4] !== 'Off') assert.ok(shift < .11 || Math.abs(shift - 360) < .11, `${scene} ${id} ${seen[id]} → ${after[id]}`)
    }
    assert.deepEqual(await o.dial.boundingBox(), anchor, 'The dial stays put')
    assert.equal((await o.writes()).length, 1)
    await o.button('Undo').click()
    assert.equal(await o.settings(), before, scene + ' undo')
    assert.equal(await o.button('Undo').count(), 0)
  }
  // Time has carried the orbits away, so leaving them says what moved.
  const o = await mount(page, { scene: 'Two Dawns at Longdendale' })
  const seen = await o.row('B')
  await o.motion('In orbit')
  await o.set({ orreryRate: .01 })
  await o.jump(60)
  await o.motion('Placed by hand')
  assert.match(await o.state(), /^Hand-placed Back to the hand-placed sky\. .*Sun B moved \d+°/)
  assert.deepEqual(await o.row('B'), seen)
  // An edit from elsewhere retires the offer to undo.
  await o.set({ orreryEnabled: true })
  assert.equal(await o.button('Undo').count(), 0)
}

/** Browsing views and bodies writes nothing and shows one body at a time. */
async function checkViews(page) {
  const fields = {
    sun: ['sun', 'elevation', 'sunRadius'], moon: ['moonX', 'moonY', 'moonPhase', 'moonLight', 'moonShafts'],
    planet: ['longitude', 'latitude', 'planet', 'rings', 'stormEye', 'limbHue'],
    B: ['sunBAzimuth', 'sunBHalo'], C: ['sunCAzimuth', 'sunCHalo'], lunar: ['lunarAzimuth', 'lunarSpill'],
  }
  const o = await mount(page, { patch: crowded })
  const before = await o.settings()
  for (const view of ['Observatory', 'Clock', 'Orbit']) {
    await o.view(view)
    for (const id of bodies) await o.pick(id)
  }
  for (const [id, keys] of Object.entries(fields)) {
    await o.pick(id)
    assert.equal(await o.dial.locator(`.marker[data-body="${id}"]`).getAttribute('aria-pressed'), 'true')
    const shown = await o.params()
    const plain = shown.filter(key => key !== 'orreryEnabled')
    assert.equal(new Set(plain).size, plain.length, id + ' repeats a control')
    for (const key of keys) assert.ok(shown.includes(key), key)
    for (const [other, theirs] of Object.entries(fields)) if (other !== id)
      assert.ok(!theirs.some(key => shown.includes(key)), `${id} shows controls of ${other}`)
  }
  assert.equal(await o.settings(), before)
  assert.deepEqual(await o.writes(), [])
  // Every orbital dial has a home, and every owned key can be revealed.
  const missed = await o.host.evaluate(async el => {
    const missed = [], start = JSON.stringify(el.writes)
    for (const [orreryEnabled, orreryPhaseLock] of [[false, true], [true, true], [true, false]]) {
      el.settings = { ...el.settings, orreryEnabled, orreryPhaseLock }
      await el.updateComplete
      for (const key of window.model.instruments.orrery.keys) {
        if (!await el.reveal(key)) { missed.push([key, orreryEnabled, orreryPhaseLock]); continue }
        let node = document.activeElement
        while (node.shadowRoot?.activeElement) node = node.shadowRoot.activeElement
        const reached = node.dataset.setting ?? node.getRootNode().host.param ?? node.getRootNode().host.field
        // By hand each orbital dial waits behind the motion switch.
        if (orreryEnabled && key.startsWith('orrery') && !(key === 'orreryShadow' && orreryPhaseLock) && reached !== key)
          missed.push([key, reached, orreryPhaseLock])
      }
    }
    return [missed, JSON.stringify(el.writes) === start]
  })
  assert.deepEqual(missed, [[], true])
}

/** The dial: every body, every kind of motion, by pointer and by key. */
async function checkDial(page) {
  const own = { sun: ['sun'], moon: ['moonX'], planet: ['longitude'], B: ['sunBAzimuth'], C: ['sunCAzimuth'], lunar: ['lunarAzimuth'] }
  const orbital = { ...own, sun: ['orrerySeason'], moon: ['orreryMoonMean'], planet: ['orreryPlanetMean'],
    B: ['sunBAzimuth', 'sunBAlt'], C: ['sunCAzimuth', 'sunCAlt'], lunar: ['lunarAzimuth', 'lunarElevation'] }
  for (const orbit of [false, true]) {
    const o = await mount(page, { patch: { ...crowded, ...(orbit ? { orreryEnabled: true, orreryDay: 1.1, sunBTrack: 1, sunCTrack: -.5,
      orreryLunarTrack: .8, orreryPlanetRadius: 4, orreryMoonRadius: 5 } : {}) } })
    const hub = await center(o.dial.locator('.wheel'))
    for (const id of bodies) {
      const marker = o.dial.locator(`.marker[data-body="${id}"]`), before = await o.settings()
      // A conjunction buries markers, so the table brings one to the top.
      await o.pick(id)
      assert.deepEqual(await o.writes(), [])
      const allowed = (orbit ? orbital : own)[id]
      const lag = await turn(page, marker, hub, 30, true)
      assert.ok(lag < 2, `${id} trails the pointer by ${lag.toFixed(1)}px`)
      const edits = await o.writes()
      assert.ok(edits.length > 2 && edits.every(edit => Object.keys(edit).every(k => allowed.includes(k))), id)
      assert.equal(await o.settings(), before, id + ' escape')
      await marker.press('ArrowRight')
      const [step] = await o.writes()
      assert.ok(Object.keys(step).every(k => allowed.includes(k)), id + ' key')
    }
  }
  // The enamel ring turns the selected body and ignores the face inside it.
  const o = await mount(page, { scene: 'Lunar Falls' })
  const ring = o.dial.getByRole('slider', { name: /^Turn .*Earth/ }), hub = await center(ring)
  const start = await o.read('longitude')
  await page.mouse.click(hub.x + hub.width * .2, hub.y + hub.height * .1)
  assert.deepEqual(await o.writes(), [])
  await page.mouse.move(hub.x, hub.y - hub.width * .39)
  await page.mouse.down()
  assert.deepEqual(await o.writes(), [], 'The ring does not jump to a press')
  const box = await ring.boundingBox()
  await page.mouse.move(hub.x + hub.width * .39, hub.y, { steps: 8 })
  assert.ok(Math.abs(await o.read('longitude') - start - 90) < 1)
  assert.deepEqual(await ring.boundingBox(), box, 'The hit target stays put while the trim sways')
  await page.keyboard.down('Shift')
  await page.mouse.move(hub.x, hub.y + hub.width * .39, { steps: 8 })
  await page.keyboard.up('Shift')
  await page.mouse.up()
  assert.ok(Math.abs(await o.read('longitude') - start - 99) < 1)
  await page.mouse.move(hub.x - 100, hub.y)
  assert.ok(Math.abs(await o.read('longitude') - start - 99) < 1)
}

/** One finger on a body or the ring turns it. On the face it scrolls. */
async function checkTouch(page) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: 390, height: 640 })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const swipe = async (from, to) => {
    const send = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    await send('touchStart', [from])
    for (let i = 1; i <= 8; i++) await send('touchMove', [{ x: from.x + (to.x - from.x) * i / 8, y: from.y + (to.y - from.y) * i / 8 }])
    await send('touchEnd', [])
  }
  try {
    const o = await mount(page, { scene: 'Lunar Falls' })
    const scroll = () => o.host.evaluate(el => el.scrollTop)
    const hub = await center(o.dial.locator('.wheel')), planet = o.dial.locator('.marker[data-body="planet"]')
    const p = await center(planet), start = await o.read('longitude')
    assert.ok(p.width >= 24)
    const goal = { x: hub.x + (p.y - hub.y) * -1, y: hub.y + (p.x - hub.x) }
    await swipe(p, goal)
    const turned = ((await o.read('longitude') - start) % 360 + 540) % 360 - 180
    assert.ok(Math.abs(turned - 90) < 2, `A finger turned the planet ${turned}°`)
    await o.writes()
    const before = await o.read('longitude')
    await swipe({ x: hub.x, y: hub.y - hub.width * .39 }, { x: hub.x + hub.width * .39, y: hub.y })
    const wound = ((await o.read('longitude') - before) % 360 + 540) % 360 - 180
    assert.ok(Math.abs(wound - 90) < 2, `A finger turned the ring ${wound}°`)
    assert.equal(await scroll(), 0)
    // On the bearing scale the sky keeps up with the finger across the
    // picture. Without a scene that is 67.4° over 326 of 400 units.
    await o.motion('In orbit')
    await o.view('Observatory')
    const north = await o.read('orreryBearing')
    const tape = await center(o.sky.getByRole('slider', { name: 'Turn the whole sky' })), wide = await o.sky.boundingBox()
    await swipe(tape, { x: tape.x + wide.width * .88 / 4, y: tape.y })
    const drift = ((await o.read('orreryBearing') - north) % 360 + 540) % 360 - 180
    assert.ok(Math.abs(drift - 88 * 67.38 / 326) < 1, `A finger turned the sky ${drift}°`)
    await o.view('Orbit')
    await o.writes()
    await swipe({ x: hub.x + 20, y: hub.y + 95 }, { x: hub.x + 20, y: hub.y - 65 })
    await page.waitForFunction(() => document.querySelector('#orrery-test').scrollTop > 60)
    assert.deepEqual(await o.writes(), [])
  } finally {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await cdp.detach()
    await page.setViewportSize(size)
  }
}

/** The horizon view, with a camera that looks straight at the falls. */
async function checkObservatory(page) {
  const o = await mount(page, { patch: { ...crowded, moonY: -35, longitude: -150, latitude: 40, sunCAzimuth: 20, sunCAlt: 60 } })
  await o.host.evaluate(el => {
    const f = 1 / Math.tan(25 * Math.PI / 180)
    el.rig = { camera: {
      matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] },
      projectionMatrix: { elements: [f / 1.6, 0, 0, 0, 0, f, 0, 0, 0, 0, -1, -1, 0, 0, -.2, 0] },
    } }
  })
  await o.view('Observatory')
  const where = async id => (await o.row(id))[4]
  assert.equal(await where('sun'), 'In frame')
  assert.equal(await where('moon'), 'Below')
  assert.equal(await where('planet'), 'Out of frame')
  assert.equal(await where('C'), 'Out of frame')
  // Turning the camera while time stands still redraws the horizon and the
  // table. The rig edits its matrices in place, so nothing announces it.
  const outline = () => o.sky.locator('.horizon').getAttribute('d')
  const ahead = await outline()
  const look = angle => o.host.evaluate((el, a) => {
    const m = el.rig.camera.matrixWorld.elements
    m[0] = m[10] = Math.cos(a)
    m[2] = -Math.sin(a)
    m[8] = Math.sin(a)
  }, angle)
  await look(Math.PI)
  await o.host.locator('sky-table tbody tr').first().getByText('Out of frame').waitFor()
  await page.waitForTimeout(250)
  assert.notEqual(await outline(), ahead)
  await look(0)
  await o.host.locator('sky-table tbody tr').first().getByText('In frame').waitFor()
  await page.waitForTimeout(250)
  assert.equal(await outline(), ahead)
  const drag = async (id, dx, dy) => {
    const p = await center(o.sky.locator(`.marker[data-body="${id}"]`))
    await page.mouse.move(p.x, p.y)
    await page.mouse.down()
    await page.mouse.move(p.x + dx, p.y + dy, { steps: 5 })
    await page.mouse.up()
    const q = await center(o.sky.locator(`.marker[data-body="${id}"]`))
    return Math.hypot(q.x - p.x - dx, q.y - p.y - dy)
  }
  await o.pick('moon')
  assert.deepEqual(await o.writes(), [])
  assert.match(await o.sky.locator('.marker[data-body="moon"]').getAttribute('aria-description'), /^Below horizon\./)
  // Raise the Moon from under the ground to above the horizon.
  assert.ok(await drag('moon', 40, -110) < 2)
  assert.notEqual(await where('moon'), 'Below')
  assert.ok((await o.writes()).every(edit => Object.keys(edit).every(k => k === 'moonX' || k === 'moonY')))
  await o.sky.locator('.marker[data-body="moon"]').press('Shift+ArrowUp')
  assert.deepEqual(Object.keys((await o.writes())[0]), ['moonY'])
  // Orbiting bodies follow the pointer too, and the scale turns the sky.
  await o.motion('In orbit')
  await o.writes()
  assert.ok(await drag('planet', 60, 30) < 2)
  assert.ok((await o.writes()).every(edit => Object.keys(edit).every(k => k.startsWith('orreryPlanet'))))
  const north = await o.read('orreryBearing')
  await o.sky.getByRole('slider', { name: 'Turn the whole sky' }).press('ArrowRight')
  assert.ok(Math.abs(await o.read('orreryBearing') - north - 1) < .06)
  for (const key of ['orreryLatitude', 'orreryBearing', 'orreryHour', 'orreryTilt']) assert.ok((await o.params()).includes(key), key)
}

/** Celestial time runs, reverses, holds and winds apart from the water. */
async function checkClock(page) {
  const o = await mount(page, { scene: 'Lunar Falls', running: true })
  await o.view('Clock')
  assert.ok(await o.dial.getByRole('slider', { name: 'Wind the celestial clock' }).isDisabled())
  await o.button('Engage orbits').click()
  assert.match(await o.state(), /^Running Orbits engaged/)
  const preset = o.host.getByLabel('Orbit preset', { exact: true })
  await preset.selectOption('Earth clock')
  // Its values replaced the ones that Undo would have put back.
  assert.equal(await o.button('Undo').count(), 0)
  const day = () => o.clock.locator('numeral-wheel').evaluate(el => el.value)
  const places = () => Promise.all(['sun', 'moon', 'planet'].map(o.row))
  await o.jump(4000)
  const sky = await places(), at = await day()
  assert.ok(Math.abs(at - 2) < .01, String(at))
  // A new speed or direction continues from the sky on show.
  for (const [name, sign] of [['Run backward', -1], ['Hold the sky', 0], ['Run forward', 1], ['Double speed', 1], ['Half speed', 1]]) {
    await o.button(name).click()
    assert.equal(Math.sign(await o.read('orreryRate')), sign, name)
    assert.ok(Math.abs(await day() - at) < 1e-3, name)
    assert.deepEqual(await places(), sky, name)
  }
  await o.button('Run backward').click()
  assert.match(await o.state(), /^Reversing/)
  await o.jump(5000)
  assert.ok(await day() < at)
  await o.button('Hold the sky').click()
  assert.match(await o.state(), /^Held/)
  assert.match(await o.clock.locator('.water').innerText(), /^Waterfall time 83:20, running/)
  // Wind by key and by pointer: one turn of the ring is one day.
  const ring = o.dial.getByRole('slider', { name: 'Wind the celestial clock' }), held = await day()
  await ring.press('PageUp')
  await ring.press('ArrowRight')
  assert.ok(Math.abs(await day() - held - 1 - 1 / 24) < 1e-3)
  await ring.press('ArrowLeft')
  await ring.press('PageDown')
  assert.ok(Math.abs(await day() - held) < 1e-3)
  const hub = await center(ring)
  await page.mouse.move(hub.x, hub.y - hub.width * .39)
  await page.mouse.down()
  await page.mouse.move(hub.x + hub.width * .39, hub.y, { steps: 8 })
  await page.mouse.up()
  assert.ok(Math.abs(await day() - held - .25) < .005)
  await ring.press('Home')
  assert.equal(await day(), 0)
  // Events: jump there, see it, and step back over it.
  await preset.selectOption('Totality')
  await o.clock.getByText('Solar eclipse, 100.0% covered').waitFor()
  assert.equal((await o.row('sun'))[3], '0%')
  await o.button('Next new moon').click()
  assert.ok(Math.abs(await day() - 29.5) < .2)
  assert.match(await o.clock.locator('.now').innerText(), /^New moon/)
  await o.button('Next full moon').click()
  assert.match(await o.clock.locator('.now').innerText(), /^Full moon/)
  await o.button('Previous full moon').click()
  await o.button('Previous new moon').click()
  assert.ok(Math.abs(await day()) < .01)
  await preset.selectOption('Earth clock')
  await o.button('Next conjunction').click()
  assert.equal((await o.row('moon'))[4] === 'Off', false)
  // The gauge reads the same tide that lifts the pool.
  await preset.selectOption('Spring tide')
  const tide = () => o.clock.getByRole('meter', { name: 'Tide' }).getAttribute('aria-valuetext')
  await o.set({ orreryTide: .5, hardFloor: false })
  assert.match(await tide(), /^[+−]\d+\.\d cm$/)
  assert.ok(parseFloat((await tide()).replace('−', '-')) !== 0)
  await o.set({ hardFloor: true })
  assert.equal(await tide(), 'Hard floor')
}

/** Exact entry, pins, oscillators and live values. */
async function checkRouting(page) {
  const o = await mount(page, { patch: { gravity: 1.62, planetType: 'Saturn', moonType: 'Earth' } })
  const exact = async (label, value) => {
    await o.button('Edit value · ' + label).click()
    const field = o.host.getByLabel('Exact value · ' + label, { exact: true })
    await field.fill(String(value))
    await field.press('Enter')
  }
  await o.motion('In orbit')
  await exact('Year length', 365.256363)
  assert.equal(await o.read('orreryYear'), 365.256363)
  await o.pick('moon')
  await exact('Moon angle', -17.25)
  assert.equal(await o.read('orreryMoonMean'), -17.25)
  await o.button('Pin Moon angle').click()
  await o.button('LFO A · Moon angle').click()
  await o.button('Sidechain · Moon angle').click()
  await o.view('Clock')
  await exact('Clock rate', -.0017)
  assert.equal(await o.read('orreryRate'), -.0017)
  await o.button('LFO C · Tide height').click()
  assert.deepEqual(await o.signals(), [
    ['pin-setting', 'orreryMoonMean'], ['map-lfo', { key: 'orreryMoonMean', bit: 1 }],
    ['map-lfo', { key: 'orreryMoonMean', bit: 16 }], ['map-lfo', { key: 'orreryTide', bit: 4 }],
  ])
  await o.host.evaluate(el => {
    el.settings = { ...el.settings, routes: { orreryMoonMean: 1, orreryTide: 4 } }
    el.live = { ...el.settings, orreryMoonMean: 109.3, orreryTide: .13 }
  })
  assert.equal(await o.clock.locator('.tide .dial > output').textContent(), '→ 0.13m')
  await o.view('Orbit')
  assert.equal(await o.host.locator('.moon .dial > output').textContent(), '→ 109.3°')
  assert.equal(await o.read('orreryMoonMean'), -17.25)
  await o.host.evaluate(el => { el.live = undefined })
  // Phases align in one step, and only when the Moon can move.
  const preset = o.host.getByLabel('Orbit preset', { exact: true })
  await preset.selectOption('Totality')
  for (const [name, node] of [['Half', 90], ['Full', -180], ['New', 0]]) {
    await o.button(name).click()
    assert.equal(await o.read('orreryMoonNode'), node)
  }
  await preset.selectOption('Titan clock')
  assert.ok(await o.button('New').isDisabled())
  // Orbit presets keep the hand-placed sky and the look of each body.
  const kept = () => o.host.evaluate(el => ['sun', 'elevation', 'sunRadius', 'moonX', 'longitude', 'gravity', 'planetType', 'moonType',
    ...window.model.instruments.suno.keys].map(k => el.settings[k]))
  const held = await kept()
  for (const name of await preset.locator('option').evaluateAll(all => all.map(el => el.value).filter(Boolean))) {
    await preset.selectOption(name)
    assert.equal(await preset.inputValue(), name)
    assert.deepEqual(await kept(), held, name)
  }
  await o.motion('Placed by hand')
  await o.pick('sun')
  await o.host.getByLabel('Position preset', { exact: true }).selectOption('Last rays')
  assert.deepEqual(await Promise.all(['sun', 'elevation', 'sunRadius'].map(o.read)), [21, 7, 1])
  await o.signals()
  await o.button('Sunlight and halo in SunO)))').click()
  assert.deepEqual(await o.signals(), [['open-instrument', 'suno']])
}

/** Nothing redraws at rest. The trim sways only after a gesture. */
async function checkIdle(page) {
  // Count changes to anything drawn, in every view.
  const quiet = async (o, ms = 420) => {
    await page.waitForTimeout(150)
    return o.host.evaluate(async (el, wait) => {
      let count = 0
      const watch = new MutationObserver(list => { count += list.length })
      const roots = [el.shadowRoot, ...[...el.shadowRoot.querySelectorAll('*')].map(n => n.shadowRoot).filter(Boolean)]
      for (const root of roots) watch.observe(root, { subtree: true, childList: true, attributes: true, characterData: true })
      await new Promise(done => setTimeout(done, wait))
      watch.disconnect()
      return count
    }, ms)
  }
  const o = await mount(page, { scene: 'Hidden Sanctuary', running: true, patch: { moonSpeed: 0, orbitSpeed: 0 } })
  for (const view of ['Orbit', 'Observatory', 'Clock']) {
    await o.view(view)
    assert.equal(await quiet(o), 0, view + ' by hand')
  }
  await o.view('Orbit')
  await o.host.getByLabel('Orbit preset', { exact: true }).selectOption('Totality')
  assert.equal(await quiet(o), 0, 'held orbit')
  await o.host.getByLabel('Orbit preset', { exact: true }).selectOption('Twin arcs')
  await o.host.evaluate(el => { el.clockwork = setInterval(() => { el.time += .1 }, 100) })
  assert.ok(await quiet(o) > 0, 'a running orbit moves')
  await o.host.evaluate(el => { el.style.display = 'none' })
  await page.waitForTimeout(150)
  const reads = await o.host.evaluate(el => el.reads)
  await page.waitForTimeout(250)
  assert.equal(await o.host.evaluate(el => el.reads), reads, 'a hidden window reads no time')
  await o.host.evaluate(el => { clearInterval(el.clockwork) })

  const sway = async () => {
    const p = await mount(page, { scene: 'Lunar Falls' })
    const trim = p.dial.locator('.trim')
    await p.dial.evaluate(el => {
      el.swings = 0
      new MutationObserver(list => { el.swings += list.length }).observe(el.shadowRoot.querySelector('.trim'), { attributes: true })
    })
    await p.dial.locator('.marker[data-body="planet"]').press('ArrowRight')
    await page.waitForTimeout(100)
    const moved = await p.dial.evaluate(el => el.swings)
    await page.waitForFunction(() => !document.querySelector('#orrery-test').shadowRoot.querySelector('orrery-dial').settle.moving)
    assert.match(await trim.getAttribute('transform') ?? 'rotate(0)', /^rotate\(-?0(\.0+)?\)$/)
    assert.equal(await quiet(p), 0, 'the trim comes to rest')
    return moved
  }
  assert.ok(await sway() > 0)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await sway(), 0, 'reduced motion has no sway')
  await page.emulateMedia({ reducedMotion: null })
}

async function checkLayouts(page) {
  const o = await mount(page, { patch: { ...crowded, orreryEnabled: true, orreryPlanetRadius: 4, orreryMoonRadius: 5 } })
  for (const width of [902, 810, 755, 652, 490, 390, 320, 270, 245]) {
    await page.setViewportSize({ width, height: 800 })
    let anchor
    for (const view of ['Orbit', 'Observatory', 'Clock']) {
      await o.view(view)
      for (const id of view === 'Clock' ? ['planet'] : ['sun', 'planet', 'B']) {
        await o.pick(id)
        const place = await o.host.evaluate(el => {
          const { top, left } = el.getBoundingClientRect(), root = el.shadowRoot
          const box = n => { const r = n.getBoundingClientRect(); return [r.x - left, r.y - top + el.scrollTop, r.width].map(Math.round) }
          return [box(root.querySelector('orrery-dial,orrery-horizon')), box(root.querySelector('.motion')), box(root.querySelector('studio-tabs'))]
        })
        anchor ??= place
        assert.deepEqual(place, anchor, `${view} ${id} moved the instrument at ${width}`)
        const clipped = await o.host.evaluate(el => {
          const out = [], edge = el.getBoundingClientRect().right
          const walk = root => {
            for (const n of root.querySelectorAll('*')) {
              if (n.closest('svg') || n.closest('.keep')) continue
              const r = n.getBoundingClientRect()
              if (r.width && r.right > edge + .5) out.push(`${n.localName}.${n.className} +${(r.right - edge).toFixed(1)}`)
              if (n.shadowRoot) walk(n.shadowRoot)
            }
          }
          walk(el.shadowRoot)
          return [el.scrollWidth > el.clientWidth + 1, out.slice(0, 5)]
        })
        assert.deepEqual(clipped, [false, []], `${view} ${id} at ${width}`)
      }
      if ([902, 390].includes(width)) await o.host.screenshot({ path: `.cache/orrery-${view.toLowerCase()}-${width}.png` })
    }
  }
  console.log('Orrery motion, views, dial, touch, observatory, clock, routing, idle drawing and layouts passed')
}
