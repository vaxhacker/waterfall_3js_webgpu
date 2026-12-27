import assert from 'node:assert/strict'

/** An app in its own view. `live` is what automation makes of the scene. */
async function mount(page, app, scene) {
  await page.evaluate(({ app, scene }) => {
    const { applyPatch, defaults, Sidechain } = window.model
    document.getElementById('drawn-test')?.remove()
    const view = document.createElement('instrument-view')
    view.id = 'drawn-test'
    view.style.cssText = 'display:block;position:fixed;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto;z-index:9999'
    view.live = {}
    view.writes = []
    view.holds = []
    view.show = () => { view.settings = { ...view.base, ...view.live } }
    Object.assign(view, { app, standalone: true, playing: false, pins: [], base: { ...defaults, ...scene } })
    view.show()
    const chain = new Sidechain(() => undefined, () => view.settings)
    view.addEventListener('get-chain', ({ detail }) => detail(chain))
    view.addEventListener('hold-setting', ({ detail }) => view.holds.push(detail.key))
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.base = applyPatch(view.base, detail)
      view.show()
    })
    document.body.append(view)
  }, { app, scene })
  return page.locator('#drawn-test')
}
const settle = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const shown = input => input.evaluate(el => el.valueAsNumber)
const writes = view => view.evaluate(el => el.writes.splice(0))
const automate = async (page, view, live) => {
  await view.evaluate((el, live) => { el.live = live; el.show() }, live)
  await settle(page)
}

/** The sliders an app draws itself, under a finger, under automation and with Escape. */
export async function checkDrawnSliders(page) {
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 900 })
  try {
    await checkManualStatus(page)
    await checkEditorFrames(page)
    await checkPalettePreview(page)
    await checkRouteGestures(page)
    await checkScriptureKeys(page)
    await checkFingers(page)
    await checkHeld(page)
    await checkSensor(page)
    await checkEscape(page)
  } finally {
    await page.evaluate(() => document.getElementById('drawn-test')?.remove())
    await page.setViewportSize(viewport)
  }
  console.log('Drawn sliders under a finger, under automation and with Escape passed')
}

async function checkManualStatus(page) {
  const states = await page.evaluate(async () => {
    const lamp = document.createElement('manual-indicator')
    document.body.append(lamp)
    try {
      const read = async () => {
        await lamp.updateComplete
        const status = lamp.shadowRoot.querySelector('[role=status]')
        return [status.querySelector('span')?.textContent ?? '', status.querySelector('small')?.textContent ?? '']
      }
      const hold = key => {
        const controller = new AbortController()
        lamp.track({ key, hold: { value: 1, moved: false, signal: controller.signal } })
        return controller
      }
      const one = hold('mist'), duplicate = hold('mist'), two = hold('wind')
      const result = [await read()]
      duplicate.abort()
      result.push(await read())
      one.abort()
      result.push(await read())
      two.abort()
      result.push(await read())
      return result
    } finally { lamp.remove() }
  })
  assert.deepEqual(states, [
    ['Mist density, Crosswind', '2'], ['Mist density, Crosswind', '2'], ['Crosswind', ''], ['', ''],
  ])
}

async function checkPalettePreview(page) {
  const theme = 'Lagoon'
  const saved = await page.evaluate(theme => window.model.palette(theme), theme)
  const view = await mount(page, 'interface', { theme, ...saved, routes: { glassOpacity: 1 } })
  const studio = view.locator('interface-studio')
  const opacity = studio.getByRole('slider', { name: 'Window opacity', exact: true })
  const restore = studio.getByRole('button', { name: 'Restore palette' })
  const live = saved.glassOpacity === 25 ? 30 : 25
  await automate(page, view, { glassOpacity: live })
  assert.equal(await shown(opacity), saved.glassOpacity)
  assert.ok((await opacity.getAttribute('aria-description')).startsWith(`Saved ${saved.glassOpacity}%. Live ${live}%.`))
  assert.equal(await restore.isDisabled(), true)
  assert.match(await restore.getAttribute('aria-description'), /saved palette already matches Lagoon/)
  assert.match(await studio.locator('.display .heading span').textContent(), /Live/)
  await opacity.press(saved.glassOpacity === 100 ? 'ArrowLeft' : 'ArrowRight')
  assert.equal(await restore.isEnabled(), true)
  await restore.click()
  assert.equal(await restore.isDisabled(), true)
  assert.deepEqual(await view.evaluate(el => el.base.routes), { glassOpacity: 1 })
  await view.evaluate(el => {
    el.base = window.model.applyPatch(el.base, { routes: {} })
    el.settings = window.model.modulate(el.base, 1)
  })
  await settle(page)
  assert.deepEqual(await view.evaluate(el => [el.base.routes, el.settings.glassOpacity]), [{}, saved.glassOpacity])
  assert.equal(await shown(opacity), saved.glassOpacity)
  assert.doesNotMatch(await studio.locator('.display .heading span').textContent(), /Live/)
}

async function checkEditorFrames(page) {
  const hall = await mount(page, 'hall', { hallBays: 3, hallBypass: false })
  const undo = hall.getByRole('button', { name: 'Undo gallery edit' })
  const bays = hall.getByRole('slider', { name: 'Gallery bays', exact: true })
  for (const standalone of [true, false]) {
    await hall.evaluate((el, standalone) => { el.standalone = standalone }, standalone)
    for (const incoming of [null, 6, 7]) {
      await hall.evaluate(el => { el.owner = {}; el.base = { ...el.base, hallBays: 3, surfaceHue: 12 }; el.show() })
      await settle(page)
      await bays.evaluate(el => { el.valueAsNumber = 6; el.dispatchEvent(new Event('input')) })
      assert.equal(await hall.evaluate(el => el.base.hallBays), 6)
      assert.ok(await undo.isEnabled())
      await hall.evaluate((el, incoming) => {
        if (incoming) el.owner = {}
        el.base = { ...el.base, hallBays: incoming ?? 6, surfaceHue: 23 }
        el.show()
      }, incoming)
      await settle(page)
      if (!incoming) await undo.click()
      assert.ok(await undo.isDisabled())
      assert.deepEqual(await hall.evaluate(el => [el.base.hallBays, el.base.surfaceHue]), [incoming ?? 3, 23])
    }
  }

  const mood = await mount(page, 'puremoods', { audioMood: 1 })
  for (const standalone of [true, false]) {
    await mood.evaluate((view, standalone) => { view.standalone = standalone }, standalone)
    const playing = standalone ? 4 : 6
    await automate(page, mood, { audioMood: playing })
    const values = await mood.locator('puremoods-studio').evaluate(panel => {
      const dial = panel.shadowRoot.querySelector('mood-dial')
      return [panel.settings.audioMood, panel.live?.audioMood, dial.value, dial.live]
    })
    assert.deepEqual(values, [1, playing, 1, playing], 'PUREMOODS edits the written stop and lights the live stop')
  }

  const clock = await mount(page, 'orbita', { audioTempo: 90, routes: { audioTempo: 3 } })
  await clock.evaluate(view => { view.owner = {} })
  await automate(page, clock, { audioTempo: 130 })
  const slider = clock.locator('clock-studio flow-slider').first()
  const read = () => slider.evaluate(control => [control.param, control.value, control.live, control.mask])
  assert.deepEqual(await read(), ['audioTempo', 90, 130, 3])
  const input = slider.locator('input[type=range]')
  await input.focus()
  await page.keyboard.down('ArrowRight')
  try {
    await settle(page)
    const moved = await clock.evaluate(view => view.base.audioTempo)
    assert.ok(moved > 90 && moved < 100, 'a relative step starts at the written tempo')
    assert.equal(await input.evaluate(el => el.hasAttribute('data-manual-hold')), true)
    await clock.evaluate(view => { view.owner = {}; view.show() })
    await settle(page)
    assert.equal(await input.evaluate(el => el.hasAttribute('data-manual-hold')), false)
    assert.deepEqual(await read(), ['audioTempo', moved, 130, 3])
    await page.keyboard.down('ArrowRight')
    assert.equal(await clock.evaluate(view => view.base.audioTempo), moved, 'a repeat cannot edit a new visit')
  } finally {
    await page.keyboard.up('ArrowRight')
  }

  const events = await clock.evaluate(async view => {
    const control = document.createElement('flow-slider')
    Object.assign(control, { param: 'mist', value: 20, scene: view.owner })
    view.append(control)
    await control.updateComplete
    view.writes.length = view.holds.length = 0
    const input = control.shadowRoot.querySelector('input[type=range]')
    input.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 67, bubbles: true, composed: true }))
    Object.assign(control, { param: 'flow', value: 8 })
    await control.updateComplete
    window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 67 }))
    input.value = '11'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
    const result = [view.holds, view.writes, input.valueAsNumber, input.hasAttribute('data-manual-hold')]
    control.remove()
    return result
  })
  assert.deepEqual(events, [['mist', 'mist'], [], 8, false], 'a reused control releases its old parameter and ignores a late input')
}

// Another editor can remove this connection or change its amount in the same visit.
async function checkRouteGestures(page) {
  await page.evaluate(() => {
    document.getElementById('drawn-test')?.remove()
    const row = document.createElement('parameter-routes')
    row.id = 'drawn-test'
    row.style.cssText = 'display:block;position:fixed;top:60px;left:40px;width:320px;z-index:9999'
    Object.assign(row, { scene: {}, param: 'flow', mask: 3, amounts: { 1: .4, 2: .15 }, edits: [] })
    row.addEventListener('route-amount', ({ detail }) => {
      row.edits.push(detail.amount)
      row.mask |= detail.bit
      row.amounts = { ...row.amounts, [detail.bit]: detail.amount }
    })
    row.addEventListener('map-lfo', ({ detail }) => { row.mask ^= detail.bit })
    document.body.append(row)
  })
  const row = page.locator('#drawn-test')
  const socket = row.locator('[data-bit="1"]')
  await socket.waitFor()
  const { x, y, width, height } = await socket.boundingBox()
  const move = dx => page.mouse.move(x + width / 2 + dx, y + height / 2)
  for (const action of ['cancel', 'override', 'disconnect', 'hide']) {
    await row.evaluate(el => {
      el.mask = 3
      el.amounts = { 1: .4, 2: .15 }
      el.edits = []
    })
    await move(0)
    await page.mouse.down()
    try {
      await move(16)
      await settle(page)
      assert.deepEqual(await row.evaluate(el => el.edits), [.56])
      await row.evaluate((el, action) => {
        if (action === 'override') el.amounts = { 1: .81, 2: .15 }
        if (action === 'disconnect') el.mask = 2
        if (action === 'hide') el.inert = true
      }, action)
      await settle(page)
      if (action === 'hide' || action === 'disconnect') await move(26)
      await page.keyboard.press('Escape')
    } finally {
      await page.mouse.up()
      await row.evaluate(el => { el.inert = false })
    }
    await settle(page)
    const expected = action === 'cancel' ? .4 : action === 'override' ? .81 : .56
    assert.deepEqual(await row.evaluate(el => [el.mask, el.amounts, el.edits]),
      [action === 'disconnect' ? 2 : 3, { 1: expected, 2: .15 }, action === 'cancel' ? [.56, .4] : [.56]], action)
    assert.equal(await row.locator('.amount').count(), 0)
  }
  // A disconnected socket still has a long-press timer, with no pointer capture.
  await row.locator('[data-bit="4"]').hover()
  await page.mouse.down()
  await row.evaluate(el => { el.inert = true })
  await page.waitForTimeout(500)
  await page.mouse.up()
  assert.equal(await row.locator('.amount').count(), 0, 'hiding a pending press prevents its popover')
}

async function checkScriptureKeys(page) {
  const view = await mount(page, 'scripture', { audioScripturePan: -50, audioScriptureWidth: 40, audioScriptureWet: 40 })
  await automate(page, view, { audioScripturePan: 80, audioScriptureWidth: 150 })
  const pan = view.getByLabel('Voice position', { exact: true })
  const left = view.getByLabel('Echo width · left', { exact: true })
  const right = view.getByLabel('Echo width · right', { exact: true })
  await pan.press('ArrowRight')
  await right.press('ArrowRight')
  await settle(page)
  assert.deepEqual(await writes(view), [{ audioScripturePan: -49 }, { audioScriptureWidth: 41 }])
  assert.deepEqual([await shown(pan), await shown(left), await shown(right)], [-49, 41, 41])
  assert.match(await pan.getAttribute('aria-valuetext'), /Live 80% R/)
  assert.match(await left.getAttribute('aria-valuetext'), /Live 150%/)
  assert.equal(await view.locator('scripture-studio .width .span').evaluate(el => el.style.width), '93.75%')
}

// Chrome moves a native range to wherever a finger lands, also when the page
// has taken the press. Each of these drags from the value it has.
async function checkFingers(page) {
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const send = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  const middle = share => box => [box.x + box.width * share, box.y + box.height / 2]
  try {
    const looper = await mount(page, 'infinity', { audioInfinity: 60, audioInfinitySoften: 40 })
    const knobs = looper.locator('infinity-looper .knob input')
    await knobs.first().scrollIntoViewIfNeeded()
    const [soften, level] = await knobs.evaluateAll(inputs => inputs.map((input, id) => {
      const { x, y, width, height } = input.getBoundingClientRect()
      return { id, x: x + width / 2, y: y + height / 2 }
    }))
    await send('touchStart', soften, level)
    try {
      await settle(page)
      assert.equal(await looper.locator('infinity-looper .knob input[data-manual-hold]').count(), 2, 'focus may move while the first finger edits')
      await send('touchMove', { ...soften, x: soften.x + 18 }, { ...level, x: level.x - 18 })
      await settle(page)
      assert.ok(await looper.evaluate(el => el.base.audioInfinitySoften > 40 && el.base.audioInfinity < 60))
    } finally {
      await send('touchEnd')
    }
    await settle(page)
    assert.equal(await looper.locator('infinity-looper .knob input[data-manual-hold]').count(), 0)
    assert.deepEqual(await looper.evaluate(el => el.holds.toSorted()), ['audioInfinity', 'audioInfinity', 'audioInfinitySoften', 'audioInfinitySoften'])

    // A focus pen can turn its ring and leave Follow while a finger is
    // on the aperture. Cancelling one drag must leave the other usable.
    const lens = await mount(page, 'lens', { fStop: 4, focus: .5, followFocus: true, macroRatio: 0 })
    await lens.evaluate(el => { el.readTargetDistance = () => 11.25 })
    const iris = lens.locator('.ring input[data-setting=fStop]')
    const focus = lens.locator('.ring input[data-setting=focus]')
    const optics = () => lens.evaluate(el => [el.base.fStop, el.base.focus, el.base.followFocus])
    await iris.scrollIntoViewIfNeeded()
    await settle(page)
    const [ix, iy] = middle(.5)(await iris.boundingBox())
    const [fx, fy] = middle(.5)(await focus.boundingBox())
    const pen = (type, dx) => cdp.send('Input.dispatchMouseEvent', {
      type, x: fx + dx, y: fy, pointerType: 'pen', button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1,
    })
    await send('touchStart', { x: ix, y: iy })
    await send('touchMove', { x: ix + 32, y: iy })
    await pen('mousePressed', 0)
    try {
      await pen('mouseMoved', 19)
      await settle(page)
      const [aperture, manual, follows] = await optics()
      assert.ok(aperture > 4 && manual > 11.25 && !follows)
      assert.equal(await lens.locator('.ring input[data-manual-hold]').count(), 2)
      await send('touchCancel')
      assert.deepEqual(await optics(), [4, manual, false])
      assert.equal(await focus.getAttribute('data-manual-hold'), '')
      await pen('mouseMoved', 34)
      assert.ok((await optics())[1] > manual)
      await page.keyboard.press('Escape')
      assert.deepEqual(await optics(), [4, .5, true])
      assert.equal(await lens.locator('.ring input[data-manual-hold]').count(), 0)
    } finally {
      await pen('mouseReleased', 34)
    }

    for (const [app, css, scene, at, dx, dy] of [
      ['lens', 'input[data-setting=fStop]', { fStop: 4 }, middle(.9), 60, 0],
      ['skybox', '[aria-label="Move panorama"]', { skyYaw: 20 }, middle(.85), -60, 0],
      ['hall', '[aria-label="Look around the gallery"]', {}, middle(.8), 60, 0],
      ['rainmaker', '[data-setting=audioRainmakerTilt]', { audioRainmakerTilt: -8 }, middle(.8), 0, 40],
      // On the edge of the bar, which the press keeps.
      ['drums', '[data-setting=audioBreakVelocity3]', { audioBreakVelocity3: 100 }, middle(.5), 0, -14],
      // On the far end of the flag, which stands beside its slice.
      ['infinity', '[data-setting=audioInfinityStart]', { audioInfinity: 60, audioInfinityStart: 4 }, (_, flag) => [flag.x + flag.width - 3, flag.y + flag.height / 2], 90, 0],
    ]) {
      const view = await mount(page, app, scene)
      const input = view.locator(css)
      await input.waitFor()
      await input.scrollIntoViewIfNeeded()
      await settle(page)
      const start = await shown(input)
      const box = await input.boundingBox(), flag = app === 'infinity' ? await view.locator('.flag').boundingBox() : undefined
      let [x, y] = at(box, flag)
      if (app === 'drums') y = await input.evaluate(el => {
        const { bottom, height } = el.closest('.bank').getBoundingClientRect()
        return bottom - 8 - el.valueAsNumber * (height - 16) / el.max + 6
      })
      await send('touchStart', { x, y })
      await page.waitForTimeout(80)
      assert.equal(await shown(input), start, `${app}: a finger that lands leaves ${start}`)
      assert.deepEqual(await writes(view), [], app)
      const way = []
      for (let i = 1; i <= 6; i++) {
        await send('touchMove', { x: x + dx * i / 6, y: y + dy * i / 6 })
        await settle(page)
        way.push(await shown(input))
      }
      await send('touchEnd')
      await settle(page)
      const last = way.at(-1), up = last > start
      assert.notEqual(last, start, `${app} follows the finger: ${way}`)
      assert.deepEqual(way, way.toSorted((a, b) => up ? a - b : b - a), `${app} from ${start}`)
      assert.equal(await shown(input), last, app)
      // The keyboard goes on from there.
      if (app !== 'drums' && app !== 'skybox') {
        await input.press('ArrowRight')
        await settle(page)
        assert.ok(Math.abs(await shown(input) - last) <= 5 && await shown(input) !== last, `${app}: an arrow key after ${last}`)
      }
    }
  } finally {
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false })
    await cdp.detach()
  }
}

// An LFO goes on while a hand is on the slider. The slider stays in the hand,
// and the app hears that the setting is held.
async function checkHeld(page) {
  for (const [app, css, key, base, live, source = 'base'] of [
    ['tekher', '[data-setting=audioTekherA]', 'audioTekherA'],
    ['sankyoku', '#audioSankyokuKotoMix', 'audioSankyokuKotoMix'],
    ['fire', '#audioFlame', 'audioFlame', 40, 90],
    ['falls', '#audioRoar', 'audioRoar', 40, 90],
    ['crickets', '[aria-label="Voices cord"]', 'audioCricketCount'],
    ['infinity', '[data-setting=audioInfinitySoften]', 'audioInfinitySoften', 40, 90],
    ['infinity', '[data-setting=audioInfinityStart]', 'audioInfinityStart', 4, 28],
    ['rainmaker', '[data-setting=audioRainmakerTilt]', 'audioRainmakerTilt', -8, 10],
    ['scripture', '[aria-label="Voice position"]', 'audioScripturePan', -50, 80],
    ['scripture', '[aria-label="Echo width · left"]', 'audioScriptureWidth', 40, 150],
    ['sensor', '[aria-label="Graph trigger threshold"]', 'sceneThreshold', -50, -5, 'settings'],
    ['liquid', '[aria-label="B setting on viscosity curve"]', 'liquidMix', 20, 90],
    ['liquid', '[aria-label="Beaker dose C"]', 'mixDoseC', 20, 180],
    ['liquid', '[aria-label="Beaker dose D"]', 'mixDoseD', 30, 160],
    ['walker', '[aria-label="Ropes in sight glass"]', 'syrupWidth', 2, 11],
  ]) {
    const [min, max] = await page.evaluate(key => window.model.controls[key].slice(1, 3), key)
    const own = base ?? min, moved = live ?? max
    const view = await mount(page, app, { audioInfinity: 60, audioScriptureWet: 40, [key]: own })
    const input = view.locator(css)
    await input.waitFor()
    await input.scrollIntoViewIfNeeded()
    await settle(page)
    if (app === 'walker' || app === 'liquid') {
      await automate(page, view, { [key]: moved })
      assert.equal(await shown(input), own, key)
      const arrow = key.startsWith('mixDose') ? 'ArrowUp' : 'ArrowRight'
      const saved = () => view.evaluate((el, key) => el.base[key], key)
      await input.focus()
      await page.keyboard.down(arrow)
      try {
        await settle(page)
        assert.equal(await saved(), own + .1, `${key} steps from the saved value`)
        await view.evaluate(el => { el.owner = {} })
        await settle(page)
        assert.deepEqual(await view.evaluate(el => el.holds), [key, key], `${key} releases on visit change`)
        await page.keyboard.down(arrow)
        assert.equal(await saved(), own + .1, `${key} rejects an old key repeat`)
      } finally {
        await page.keyboard.up(arrow)
      }
      await automate(page, view, {})
      await view.evaluate(el => { el.holds.length = 0 })
    }
    const { x, y, width, height } = await input.boundingBox()
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(x + width / 2 + 2, y + height / 2 + 2, { steps: 2 })
    await settle(page)
    const held = await shown(input)
    await automate(page, view, { [key]: moved })
    assert.equal(await shown(input), held, `${key} stays in the hand`)
    assert.deepEqual(await view.evaluate(el => el.holds), [key], `${key} is held`)
    await page.mouse.up()
    await settle(page)
    assert.equal(await shown(input), await view.evaluate((el, [source, key]) => el[source][key], [source, key]), `${key} returns to its ${source} reading`)
    assert.deepEqual(await view.evaluate(el => el.holds), [key, key], `${key} is let go`)
    // A key steps on from the value it took.
    await automate(page, view, { [key]: own })
    await writes(view)
    await input.focus()
    await page.keyboard.down('ArrowRight')
    await settle(page)
    const stepped = await shown(input)
    await automate(page, view, { [key]: moved })
    assert.equal(await shown(input), stepped, `${key} stays at the key`)
    await page.keyboard.up('ArrowRight')
  }

  // A counter repeat belongs to the arrow, even after Shift comes up
  // or the route supplies another frame. Blur also ends it.
  const math = await mount(page, 'tekher', { audioTekherA: 3, routes: { audioTekherA: 1 } })
  const counter = math.locator('#audioTekherA')
  for (const blur of [false, true]) {
    const start = await math.evaluate(el => el.base.audioTekherA)
    await automate(page, math, { audioTekherA: 11 })
    await counter.focus()
    await page.keyboard.down('Shift')
    await page.keyboard.down('ArrowRight')
    await page.keyboard.down('ArrowRight')
    await page.keyboard.up('Shift')
    try {
      await automate(page, math, { audioTekherA: 14 })
      assert.equal(await shown(counter), start + 2)
      assert.deepEqual(await writes(math), [{ audioTekherA: start + 1 }, { audioTekherA: start + 2 }])
      assert.equal(await counter.getAttribute('data-manual-hold'), '')
      if (blur) {
        await counter.blur()
        assert.equal(await counter.getAttribute('data-manual-hold'), null)
      }
    } finally {
      await page.keyboard.up('ArrowRight')
    }
    assert.equal(await counter.getAttribute('data-manual-hold'), null)
  }
}

async function checkSensor(page) {
  const view = await mount(page, 'sensor', {
    pictureX: 40, pictureY: 50, pictureSize: 30, sceneThreshold: -50,
    routes: { spray: 16 }, chainLanes: { spray: 4 },
  })
  await view.evaluate(el => { el.playing = true })
  await automate(page, view, { pictureX: 80, pictureY: 76, pictureSize: 100, sceneThreshold: -5 })
  const screen = view.locator('sensor-screen'), trace = screen.locator('path.out')
  const threshold = screen.getByRole('slider', { name: 'Graph trigger threshold' })
  const holds = () => view.evaluate(el => el.holds.splice(0))
  const cut = async (replaceOwner = false) => {
    await view.evaluate((el, replace) => {
      el.editVisit = {}
      if (replace) el.owner = { token: el.editVisit }
    }, replaceOwner)
    await settle(page)
  }
  // Pause keeps a sample of the current scene. A new routing owner clears it.
  await screen.evaluate(el => el.chain.syncWater(new window.model.Simulation(), el.settings))
  await trace.waitFor({ state: 'attached' })
  await view.evaluate(el => { el.playing = false })
  await settle(page)
  assert.equal(await trace.count(), 1)
  assert.equal(await shown(threshold), -5)
  const input = await threshold.elementHandle()
  await input.focus()
  await page.keyboard.down('ArrowUp')
  try {
    assert.deepEqual(await writes(view), [{ sceneThreshold: -49.9 }])
    assert.deepEqual(await holds(), ['sceneThreshold'])
    await cut(true)
    assert.ok(await input.evaluate(el => el.isConnected && el.matches(':focus')))
    assert.equal(await trace.count(), 0)
    assert.equal(await shown(threshold), -5)
    assert.deepEqual(await holds(), ['sceneThreshold'])
    await page.keyboard.down('ArrowUp')
    assert.deepEqual(await writes(view), [])
  } finally { await page.keyboard.up('ArrowUp') }
  await page.keyboard.press('ArrowUp')
  assert.deepEqual(await writes(view), [{ sceneThreshold: -49.8 }])
  assert.deepEqual(await holds(), ['sceneThreshold', 'sceneThreshold'])

  const { x, y, width, height } = await threshold.boundingBox()
  for (const reason of ['cut', 'fold']) {
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    try {
      assert.deepEqual(await holds(), ['sceneThreshold'])
      await writes(view)
      if (reason === 'cut') await cut(true)
      else {
        await view.evaluate(el => el.setAttribute('folded', ''))
        await settle(page)
        await view.evaluate(el => el.removeAttribute('folded'))
      }
      assert.deepEqual(await holds(), ['sceneThreshold'])
      await input.evaluate(el => {
        el.valueAsNumber = -12
        el.dispatchEvent(new Event('input', { bubbles: true }))
      })
      await page.mouse.move(x + width / 2, y + height * .8)
    } finally { await page.mouse.up() }
    assert.deepEqual(await writes(view), [], reason)
    assert.equal(await shown(threshold), -5)
  }
  await input.dispose()

  await view.getByRole('tab', { name: 'Synesthesia' }).click()
  const area = view.getByRole('button', { name: 'Sample area', exact: true })
  await area.focus()
  await page.keyboard.down('ArrowUp')
  try {
    assert.deepEqual(await writes(view), [{ pictureY: 47.2 }], 'one row up leaves the saved X and size alone')
    assert.deepEqual(await holds(), ['pictureY'])
    assert.equal(await area.getAttribute('data-manual-hold'), '')
    await cut()
    assert.deepEqual(await holds(), ['pictureY'])
    assert.equal(await area.getAttribute('data-manual-hold'), null)
    await page.keyboard.down('ArrowUp')
    assert.deepEqual(await writes(view), [])
  } finally { await page.keyboard.up('ArrowUp') }

  await area.scrollIntoViewIfNeeded()
  const box = await area.boundingBox()
  await page.mouse.move(box.x + box.width * .7, box.y + box.height * .3)
  await page.mouse.down()
  try {
    assert.deepEqual(await holds(), ['pictureX', 'pictureY'])
    const [moved] = await writes(view)
    assert.ok(moved.pictureX > 65 && moved.pictureY < 35 && !('pictureSize' in moved))
    await cut()
    assert.deepEqual(await holds(), ['pictureX', 'pictureY'])
    await page.mouse.move(box.x + box.width * .5, box.y + box.height * .5)
  } finally { await page.mouse.up() }
  assert.deepEqual(await writes(view), [], 'a cut drops the previous frame’s drag')
}

// Escape gives back what the scene had, not where an LFO stood at the press.
async function checkEscape(page) {
  for (const [app, css, key, own, live] of [
    ['fire', '#audioFlame', 'audioFlame', 40, 62],
    ['falls', '#audioRoar', 'audioRoar', 40, 62],
    ['rainmaker', '[data-setting=audioRainmakerTilt]', 'audioRainmakerTilt', -10, 12],
  ]) {
    const view = await mount(page, app, { [key]: own })
    const input = view.locator(css)
    await input.waitFor()
    await input.scrollIntoViewIfNeeded()
    await automate(page, view, { [key]: live })
    const { x, y, width, height } = await input.boundingBox()
    // Right after the press, and after a drag.
    for (const far of [0, .3]) {
      await page.mouse.move(x + width * .7, y + height * .5)
      await page.mouse.down()
      if (far) await page.mouse.move(x + width * .7, y + height * (.5 - far), { steps: 4 })
      await settle(page)
      await page.keyboard.press('Escape')
      await page.mouse.move(x + width * .7, y + height * .6, { steps: 2 })
      await page.mouse.up()
      await settle(page)
      assert.equal(await view.evaluate((el, key) => el.base[key], key), own, `${key} after Escape`)
      assert.equal(await shown(input), own, `${key} edits the saved value after Escape`)
      assert.ok((await input.getAttribute('aria-valuetext')).includes(' · Live ' + live), `${key} reports the LFO separately`)
    }
  }
}
