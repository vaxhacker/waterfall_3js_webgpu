import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

/** Exercise the actual material editor with authored and live settings split,
 * the same way a floating instrument receives modulation. */
export async function checkCaldera(page) {
  const viewport = page.viewportSize()
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const app = page.locator('#caldera-test')
  const display = app.locator('caldera-display')
  const control = (role, name) => app.getByRole(role, { name, exact: true })
  const power = control('switch', 'Magma')
  const preset = control('combobox', 'Caldera preset')
  const front = control('slider', 'Cooling front on the falls')
  const knob = control('slider', 'Cooling front')
  const patch = values => app.evaluate((el, values) => el.set(values), values)
  const read = key => app.evaluate((el, key) => el.settings[key], key)
  const changes = () => app.evaluate(el => el.edits.length)
  const prepared = () => app.evaluate(el => el.prepared)
  await page.setViewportSize({ width: 1040, height: 960 })
  await page.evaluate(() => {
    const { defaults, applyPatch, updateWindowStyle } = window.model
    const app = document.createElement('caldera-studio')
    app.style.cssText = 'position:fixed;top:0;left:0;width:900px;z-index:9999'
    Object.assign(app, {
      id: 'caldera-test', settings: { ...defaults }, running: false,
      pins: [], edits: [], maps: [], ticks: 0, prepared: 0,
      readTime: () => ++app.ticks * .072,
    })
    app.set = values => {
      app.settings = applyPatch(app.settings, values)
      app.live = app.settings
      updateWindowStyle(app.style, app.settings)
    }
    app.addEventListener('tune', e => {
      app.edits.push(e.detail)
      app.set(e.detail)
    })
    app.addEventListener('route-amount', ({ detail }) => {
      app.maps.push({ key: detail.key, bit: detail.bit })
      app.settings = app.live = { ...app.settings, ...window.model.editMapping(app.settings, detail) }
    })
    app.addEventListener('map-lfo', e => {
      app.maps.push(e.detail)
      const { key, bit } = e.detail
      const routes = { ...app.settings.routes, [key]: (app.settings.routes[key] ?? 0) ^ bit }
      app.settings = app.live = { ...app.settings, routes }
    })
    app.addEventListener('prepare-fire', () => app.prepared++)
    app.addEventListener('pin-setting', e => { app.pins = [...app.pins, e.detail] })
    app.set({})
    document.body.append(app)
  })
  try {
    await front.waitFor()
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    assert.equal(await display.locator('.sample').count(), 1)
    assert.equal(await app.locator('flow-slider').count(), 11)
    assert.equal(await preset.locator('option').count(), 7)
    assert.equal(await control('slider', 'Viscosity').getAttribute('aria-valuetext'), '18000.0 mPa·s')
    const programs = await app.locator('preset-picker').evaluate(el => el.recipes)
    const keys = Object.keys(programs[0].patch)
    assert.equal(keys.length, 8)
    for (const key of keys) {
      const focused = await app.evaluate(async (el, key) => {
        await window.model.revealSetting(el, key)
        return el.shadowRoot.activeElement?.param
      }, key)
      assert.equal(focused, key)
    }
    await control('button', 'Pin Cooling front').click()
    assert.equal(await control('button', 'Unpin Cooling front').getAttribute('aria-pressed'), 'true')
    for (const name of ['LFO A', 'LFO B', 'LFO C', 'LFO D'])
      await control('button', `${name} · Cooling front`).click()
    await toggleSidechain(control('button', 'Sidechain · Cooling front'), 'magmaFront')
    assert.deepEqual(await app.evaluate(el => el.maps), [1, 2, 4, 8, 16].map(bit => ({ key: 'magmaFront', bit })))
    assert.equal(await control('button', 'Sidechain · Cooling front').getAttribute('aria-pressed'), 'true')
    const form = await front.boundingBox()
    const home = await app.boundingBox()
    const maps = app.locator('button[aria-label^="Map LFO"]')
    const fader = control('slider', 'Lava heat')
    const bounds = await fader.boundingBox()
    for (let i = 0; i < 4; i++) await maps.nth(i).click()
    assert.deepEqual(await app.boundingBox(), home)
    assert.deepEqual(await fader.boundingBox(), bounds)
    await toggleSidechain(control('button', 'Sidechain · Lava heat'), 'magmaHeat')
    assert.deepEqual(await app.evaluate(el => el.maps.at(-1)), { key: 'magmaHeat', bit: 16 })
    for (let i = 0; i < 4; i++) await maps.nth(i).click()
    assert.equal(await changes(), 0)
    assert.equal(await prepared(), 0, 'a scene without lava compiles nothing for it')

    await front.press('Home')
    assert.equal(await changes(), 1)
    assert.equal(await read('liquid'), 'Magma')
    assert.equal(await power.getAttribute('aria-checked'), 'true')
    assert.equal(await prepared(), 1, 'lava has its fire compiled before the slider moves')
    assert.equal(await display.locator('.sample').count(), 0)
    assert.equal(await knob.inputValue(), '0')
    await front.press('ArrowDown')
    assert.equal(await knob.inputValue(), '1')
    await front.press('End')
    assert.equal(await knob.inputValue(), '100')
    await front.press('ArrowUp')
    assert.equal(await knob.inputValue(), '99')
    await front.dblclick()
    assert.equal(await knob.inputValue(), '46')
    await knob.press('ArrowUp')
    assert.equal(await front.inputValue(), '47')
    await control('button', 'Edit value · Cooling front').click()
    const exact = control('textbox', 'Exact value · Cooling front')
    await exact.fill('25')
    await exact.press('Enter')
    assert.equal(await front.inputValue(), '25')
    assert.deepEqual(await front.boundingBox(), form)

    // The center of the badge tracks each endpoint of the calibrated rail.
    const box = await display.locator('.cursor b').boundingBox()
    const rail = await display.locator('.rail').boundingBox()
    const x = box.x + box.width / 2
    await page.mouse.move(x, box.y + box.height / 2)
    await page.mouse.down()
    assert.equal(await read('magmaFront'), 25)
    await page.mouse.move(x, rail.y + rail.height * .8, { steps: 4 })
    assert.ok(Math.abs(await read('magmaFront') - 80) <= 1)
    await page.mouse.move(x, rail.y + rail.height + 16)
    assert.equal(await read('magmaFront'), 100)
    await page.mouse.move(x, rail.y - 16)
    await page.mouse.up()
    assert.equal(await read('magmaFront'), 0)
    await power.click()
    assert.equal(await read('liquid'), 'Water')
    for (const name of ['Lava fire', 'Flame height', 'Sparks']) await control('slider', name).press('End')
    const fire = { magmaFire: 100, magmaFlame: 2.5, magmaSparks: 100 }
    for (const program of programs) {
      const total = await changes()
      await preset.selectOption(program.name)
      assert.equal(await changes(), total + 1)
      assert.equal(await preset.inputValue(), program.name)
      assert.equal(await read('liquid'), 'Magma')
      const values = await app.evaluate((el, keys) => Object.fromEntries(keys.map(k => [k, el.settings[k]])), keys)
      assert.deepEqual(values, program.patch)
      for (const [key, value] of Object.entries(fire)) assert.equal(await read(key), value, program.name + ' leaves ' + key)
      assert.deepEqual(await app.boundingBox(), home)
    }
    await patch({ liquid: 'Water', liquidB: 'Magma', liquidMix: 33 })
    assert.equal((await power.innerText()).trim(), '33%')
    await power.click()
    assert.equal(await read('liquidB'), 'Water')
    assert.equal(await read('liquidMix'), 33)
    await patch({ liquidMix: 100 })
    await control('slider', 'Plate size').press('Home')
    assert.equal(await read('liquid'), 'Water')
    assert.equal(await read('liquidB'), 'Magma')
    assert.equal(await read('magmaPlate'), 0)
    const original = await read('viscosity')
    await control('slider', 'Viscosity').press('Home')
    assert.equal(await read('magmaViscosity'), .1)
    assert.equal(await read('viscosity'), original)
    await patch({ liquidMix: 0, liquidD: 'Magma', mixDoseD: 25 })
    await preset.selectOption('Fire opal')
    assert.equal(await read('liquid'), 'Water')
    assert.equal(await read('viscosity'), original)
    assert.equal(await read('magmaViscosity'), 5300)
    assert.equal(await preset.inputValue(), 'Fire opal')
    await control('button', 'Pin Viscosity').click()
    await control('button', 'Map LFO · Viscosity').click()
    await toggleSidechain(control('button', 'Sidechain · Viscosity'), 'magmaViscosity')
    await control('button', 'Map LFO · Viscosity').click()
    assert.equal(await app.evaluate(el => el.pins.at(-1)), 'magmaViscosity')
    assert.deepEqual(await app.evaluate(el => el.maps.at(-1)), {key:'magmaViscosity',bit:16})
    await patch({ mixDoseD: 0, liquid: 'Magma', liquidB: 'Water', liquidMix: 0, ...programs[0].patch })

    // Modulation changes the drawn lava while the knob and its accessible
    // direct manipulation target keep the authored value.
    const before = await changes()
    const { deltas, dark } = await app.evaluate(sampleLava)
    for (const key of keys) assert.ok(deltas[key] > 1000, key)
    assert.ok(deltas.magmaFire > 1000, 'the picture shows the fire')
    assert.ok(dark[0] > dark[1] && dark[1] > dark[2], 'moving the front downstream must expose hotter lava')
    assert.equal(await display.locator('.live').evaluate(line => line.style.top), '100%')
    assert.equal(await front.inputValue(), '46')
    assert.deepEqual(await display.locator('.front-key b').allTextContents(), ['Saved 46%', 'Live 100%'])
    assert.match(await front.getAttribute('aria-valuetext'), /46% from lip to pool, live 100%/)
    assert.equal(await knob.inputValue(), '46')
    assert.equal(await changes(), before)
    await patch({})
    assert.equal(await display.locator('.live, .front-key').count(), 0)

    await checkSizes(page, app, display)
    await checkWindow(page, app, display, power, changes)
  } finally {
    await page.evaluate(() => {
      document.querySelector('#caldera-window-test')?.remove()
      document.querySelector('#caldera-test')?.remove()
    })
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : null })
    if (viewport) await page.setViewportSize(viewport)
  }
}

async function sampleLava(el) {
  const display = el.shadowRoot.querySelector('caldera-display')
  const canvas = display.shadowRoot.querySelector('canvas')
  const ctx = canvas.getContext('2d')
  const image = async patch => {
    el.live = { ...el.settings, ...patch }
    await el.updateComplete
    await display.updateComplete
    return new Uint32Array(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer)
  }
  const baseline = await image({})
  const deltas = {}
  for (const [key, value] of Object.entries({
    magmaHeat: .35, crust: .12, viscosity: 560, fluidity: .48,
    magmaPlate: 87, magmaFracture: 5, magmaPulse: 100, magmaFront: 100, magmaFire: 80,
  })) {
    const pixels = await image({ [key]: value })
    let changed = 0
    for (let i = 0; i < pixels.length; i++) if (pixels[i] !== baseline[i]) changed++
    deltas[key] = changed
  }
  // Measure the middle of the falling sheet, away from banks and foam.
  const dark = []
  for (const magmaFront of [0, 50, 100]) {
    await image({ magmaFront })
    const { data } = ctx.getImageData(canvas.width * .44, canvas.height * .31, canvas.width * .16, canvas.height * .39)
    let count = 0
    for (let i = 0; i < data.length; i += 4) if (data[i] < 130 && data[i + 1] < 100) count++
    dark.push(count)
  }
  return { deltas, dark }
}

async function checkSizes(page, app, display) {
  for (const [width, theme] of [[900, 'Windows 95'], [846, 'Lagoon'], [700, 'GEOS 64'], [560, 'Windows 10'],
    [524, 'Polar'], [390, 'Mac System 1'], [334, 'Windows 95'], [250, 'Mac OS X Aqua'], [245, 'Windows 95']]) {
    const problems = await app.evaluate(async (el, [width, theme]) => {
      el.style.width = `${width}px`
      const root = el.shadowRoot
      const display = root.querySelector('caldera-display')
      const issues = []
      for (const magmaFront of [0, 100]) {
        el.set({ theme, magmaFront, viscosity: 20000 })
        await el.updateComplete
        await display.updateComplete
        const field = display.getBoundingClientRect()
        const handle = display.shadowRoot.querySelector('.cursor b').getBoundingClientRect()
        if (handle.left < field.left || handle.right > field.right || handle.top < field.top ||
          handle.bottom > field.bottom || handle.width < 60 || handle.height < 30) issues.push('handle')
        for (const item of [el, ...root.querySelectorAll('header,.controls,.sliders,.dials,flow-slider')]) {
          if (item.scrollWidth > item.clientWidth + 1) issues.push(item.param ?? item.localName)
        }
      }
      const dial = root.querySelector('.heat flow-slider')
      const map = dial.shadowRoot.querySelector('.map')
      map.click()
      await dial.updateComplete
      for (const button of dial.shadowRoot.querySelectorAll('[data-bit]'))
        if (button.getBoundingClientRect().width < 22) issues.push('routing')
      map.click()
      return issues
    }, [width, theme])
    assert.deepEqual(problems, [], `${width}px · ${theme}`)
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await app.evaluate(el => { el.style.width = '390px' })
  const track = await display.locator('.rail').boundingBox()
  const finger = await display.locator('.cursor b').boundingBox()
  const client = await page.context().newCDPSession(page)
  try {
    const touch = (type, at) => client.send('Input.dispatchTouchEvent', {
      type, touchPoints: at === undefined ? [] : [{ x: finger.x + finger.width / 2, y: track.y + at * track.height }],
    })
    await touch('touchStart', 1)
    await touch('touchMove', .32)
    await touch('touchEnd')
    const actual = await app.evaluate(el => el.settings.magmaFront)
    assert.ok(Math.abs(actual - 32) <= 1, JSON.stringify({ actual, track, finger }))
  } finally {
    await client.detach()
  }
}

async function checkWindow(page, app, display, power, changes) {
  // A folded instrument must retain pending edits without sampling time
  // or drawing under the fold. A paused reveal flushes once.
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const pane = page.locator('#caldera-window-test')
  await app.evaluate(el => {
    const frame = document.createElement('studio-window')
    Object.assign(frame, { id: 'caldera-window-test', className: 'instrument', heading: 'Caldera' })
    frame.style.zIndex = '9999'
    window.model.updateWindowStyle(frame.style, el.settings)
    el.style.cssText = ''
    frame.append(el)
    document.body.append(frame)
    const canvas = el.shadowRoot.querySelector('caldera-display').shadowRoot.querySelector('canvas')
    const ctx = canvas.getContext('2d')
    const put = ctx.putImageData.bind(ctx)
    el.frames = 0
    ctx.putImageData = (...args) => {
      el.frames++
      put(...args)
    }
    el.running = true
  })
  for (const [width, height] of [[390, 844], [568, 320], [844, 390], [1280, 720]]) {
    await page.setViewportSize({ width, height })
    assert.ok(await pane.evaluate(frame => {
      const body = frame.shadowRoot.querySelector('#content')
      const root = frame.querySelector('caldera-studio').shadowRoot
      const field = root.querySelector('caldera-display')
      return body.clientWidth >= body.scrollWidth && field.getBoundingClientRect().bottom <= body.getBoundingClientRect().bottom
        && (innerHeight < 500 || body.clientHeight >= body.scrollHeight)
    }), `window at ${width} × ${height}`)
  }
  const next = frames => page.waitForFunction(count => document.querySelector('#caldera-test').frames > count, frames)
  const idle = async label => {
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const read = () => app.evaluate(el => [el.ticks, el.frames])
    const before = await read()
    await page.waitForTimeout(180)
    assert.deepEqual(await read(), before, label)
    return before[1]
  }
  await next(1)
  await pane.evaluate(el => { el.folded = true })
  await display.waitFor({ state: 'hidden' })
  const folded = await idle('folded')
  await app.evaluate(el => {
    el.running = false
    el.live = { ...el.settings, magmaFront: 7 }
  })
  assert.equal(await idle('pending'), folded)
  await pane.evaluate(el => { el.folded = false })
  await next(folded)
  assert.equal(await idle('paused'), folded + 1)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await app.evaluate(el => { el.running = true })
  await idle('reduced motion')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await next(folded + 1)
  await app.evaluate(el => { el.preview = true })
  const saved = await changes()
  await power.click()
  assert.equal(await changes(), saved)
  await idle('preview')
  await app.evaluate(el => { el.preview = false })
  await power.click()
  assert.equal(await power.getAttribute('aria-checked'), 'false')
  const stopped = await idle('off')
  await power.click()
  await next(stopped)
  assert.ok(await pane.evaluate(async frame => {
    const el = frame.querySelector('caldera-studio')
    frame.remove()
    const ticks = el.ticks
    await new Promise(resolve => setTimeout(resolve, 180))
    return el.ticks === ticks
  }), 'the detached meter must release its clock')
}
