import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

const keys = [
  'dropMin', 'dropMax', 'dropBias', 'beads', 'stretch', 'variance',
  'dropAspect', 'dropTaper', 'dropBend', 'dropWaist', 'dropPulse', 'dropHertz',
].sort()

// The editor is a client of the scene clock. Keep a controllable clock in
// the fixture so paused, hidden and reduced-motion views can be checked.
export async function checkDroplets(page, browser, bundle) {
  const previous = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    const { defaults, palette, applyPatch, updateWindowStyle } = window.model
    const view = document.createElement('droplet-studio')
    view.id = 'droplet-test'
    view.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(860px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    view.theme = name => updateWindowStyle(view.style, { ...defaults, ...palette(name), theme: name })
    view.theme('Lagoon')
    view.settings = { ...defaults, audioLevel: 21, routes: { dropWaist: 4 } }
    view.pins = []
    view.writes = []
    view.signals = []
    view.running = false
    view.time = .14
    view.reads = 0
    view.readTime = () => { view.reads++; return view.time }
    view.addEventListener('tune', ({ detail }) => {
      view.writes.push(detail)
      view.settings = applyPatch(view.settings, detail)
    })
    for (const type of ['pin-setting', 'map-lfo', 'get-audio', 'toggle-audio'])
      view.addEventListener(type, ({ detail }) => view.signals.push([type, detail]))
    document.body.append(view)
  })
  const host = page.locator('#droplet-test')
  const loupe = host.locator('drop-loupe')
  const picker = host.getByRole('combobox', { name: 'Droplet preset' })
  const button = name => host.getByRole('button', { name, exact: true })
  const dial = name => host.getByRole('slider', { name, exact: true })
  const handle = key => loupe.locator(`[data-key="${key}"]`)
  const apply = button('Apply Droplet preset')
  const read = key => host.evaluate((el, name) => el.settings[name], key)
  const writes = () => host.evaluate(el => el.writes.length)
  const latest = () => host.evaluate(el => el.writes.at(-1))
  const pixels = (which = 0) => loupe.locator('canvas').nth(which).evaluate(canvas => canvas.toDataURL())
  const drag = async (target, dx, dy) => {
    const box = await target.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    const count = await writes()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + dx, y + dy, { steps: 5 })
    assert.ok(await writes() >= count + 2, 'Intermediate edits should be live')
    await page.mouse.up()
  }
  const idle = async () => {
    await page.waitForTimeout(90)
    const reads = await host.evaluate(el => el.reads)
    await page.waitForTimeout(130)
    assert.equal(await host.evaluate(el => el.reads), reads)
  }

  try {
    await loupe.getByText('22.76 mm').waitFor()
    assert.equal(await writes(), 0)
    assert.deepEqual(await host.locator('flow-slider').evaluateAll(els => els.map(el => el.param).sort()), keys)
    assert.equal(await host.locator('flow-slider[rotary] .letters').count(), 12)
    assert.equal(await host.locator('flow-slider[rotary] .sidechain').count(), 12)
    assert.match(await loupe.locator('header').innerText(), /9\.25 mm/)
    const measured = await loupe.evaluate(el => {
      const canvas = el.shadowRoot.querySelector('canvas')
      const scale = el.shadowRoot.querySelector('.scale')
      const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
      let top = canvas.height, bottom = 0
      for (let i = 3; i < pixels.length; i += 4) {
        if (!pixels[i]) continue
        const y = Math.floor(i / (4 * canvas.width))
        top = Math.min(top, y)
        bottom = Math.max(bottom, y)
      }
      const mmPerPixel = parseFloat(scale.textContent) / scale.getBoundingClientRect().width
      return (bottom - top + 1) * canvas.clientHeight / canvas.height * mmPerPixel
    })
    assert.ok(Math.abs(measured - 22.76) < .4, 'Rendered length agrees with millimetre scale')
    const original = await pixels(), row = await pixels(1)
    await loupe.getByRole('button', { name: /Inspect Coarse/ }).click()
    assert.match(await loupe.locator('header').innerText(), /22\.00 mm/)
    assert.ok(await pixels(1) === row)
    assert.ok(await pixels() !== original)
    await loupe.getByRole('button', { name: /Inspect Median/ }).click()
    assert.ok(await pixels() === original)
    // A wind sample can skip both renders. The secondary liquid's surface
    // tension changes the measured length even with the clock stopped.
    await host.evaluate(el => {
      el.live = { ...el.settings, liquidMix: 0, liquidC: 'Liquid metal', mixDoseC: 100, metalTension: 485 }
    })
    await idle()
    const metal = parseFloat(await loupe.locator('.length').innerText())
    const updates = await host.evaluate(async el => {
      const lens = el.shadowRoot.querySelector('drop-loupe')
      let commits = 0
      const hook = { hostUpdated() { commits++ } }
      el.addController(hook)
      lens.addController(hook)
      const base = el.live
      el.live = window.model.modulate({ ...base, routes: { wind: 1 } }, 1)
      await el.updateComplete
      await lens.updateComplete
      const wind = commits
      el.live = { ...el.live, metalTension: 1 }
      await el.updateComplete
      await lens.updateComplete
      el.removeController(hook)
      lens.removeController(hook)
      return { changed: base.wind !== el.live.wind, wind, tension: commits - wind }
    })
    assert.deepEqual(updates, { changed: true, wind: 0, tension: 2 })
    await idle()
    assert.ok(parseFloat(await loupe.locator('.length').innerText()) > metal)
    await host.evaluate(el => { el.live = undefined })
    await idle()
    assert.ok(await pixels() === original)
    assert.equal(await writes(), 0)

    assert.equal(await dial('Rate').count(), 0)
    assert.match(await host.locator('.motion').innerText(), /Pulse off/)
    await dial('Pulse').press('End')
    assert.equal(await dial('Rate').count(), 1)
    await dial('Pulse').press('Home')
    await handle('dropTaper').press('End')
    await handle('dropTaper').dblclick()
    assert.equal(await read('dropTaper'), 0)
    const initialWrites = await writes()
    await picker.focus()
    await picker.press('Escape')
    assert.equal(await picker.inputValue(), 'Falls')
    assert.equal(await writes(), initialWrites)
    const programs = await picker.locator('option:not([value=""])').allTextContents()
    assert.equal(programs.length, 8)
    for (const name of [...programs.slice(1), 'Falls']) {
      const count = await writes()
      const before = await pixels()
      await picker.selectOption({ label: name })
      assert.equal(await writes(), count + 1)
      assert.deepEqual(Object.keys(await latest()).sort(), keys)
      assert.equal(await picker.inputValue(), name)
      assert.equal(await apply.count(),0)
      assert.ok(await pixels() !== before)
      assert.equal(await read('liquid'), 'Water')
      assert.equal(await read('audioLevel'), 21)
      assert.deepEqual(await read('routes'), { dropWaist: 4 })
    }
    assert.ok(await pixels() === original)

    // Arrow keys, the marked ends and drags use the same physical direction.
    for (const [key, arrow, value] of [
      ['dropBend', 'ArrowRight', 1], ['dropAspect', 'ArrowDown', 1.01],
      ['dropTaper', 'ArrowUp', 1], ['dropWaist', 'ArrowLeft', 1],
    ]) {
      const grip = handle(key)
      await grip.press(arrow)
      assert.deepEqual(await latest(), { [key]: value }, 'each handle edits only its own profile dial')
      assert.equal(await read(key), value)
      assert.equal(await grip.getAttribute('aria-valuenow'), String(value))
      assert.equal(await host.locator('[data-grip]').getAttribute('data-control'), key)
      await grip.dblclick()
    }
    const bend = handle('dropBend')
    const box = await bend.boundingBox()
    await bend.click({ position: { x: box.width - 12, y: box.height / 2 } })
    assert.equal(await read('dropBend'), 1)
    await bend.press('PageUp')
    assert.equal(await read('dropBend'), 11)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2, box.y + 78)
    assert.equal(await read('dropBend'), 11, 'orthogonal movement')
    const bed = loupe.locator('.glass-bed')
    assert.equal(await bed.getAttribute('data-manual-hold'), null)
    await page.keyboard.down('Shift')
    await page.mouse.move(box.x + box.width / 2 + 48, box.y + 82)
    await page.keyboard.up('Shift')
    assert.equal(await read('dropBend'), 21, 'fine control')
    await bend.dispatchEvent('pointercancel', { pointerId: 79, pointerType: 'pen' })
    assert.equal(await bed.getAttribute('data-manual-hold'), '')
    await page.keyboard.press('Escape')
    await page.mouse.move(box.x + 3, box.y + 130)
    await page.mouse.up()
    assert.equal(await read('dropBend'), 11, 'Escape restores the initial value and ends capture')
    await bend.dblclick({ position: { x: box.width - 12, y: box.height / 2 } })
    assert.equal(await read('dropBend'), 13, 'repeated taps on an arrow continue stepping')
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2)
    const parked = await read('dropBend')
    assert.ok(parked > 13)
    await host.evaluate(el => {
      el.parked = el.settings
      el.scene = {}
      el.settings = { ...el.settings, dropBend: 6, routes: { ...el.settings.routes, dropBend: 1 } }
      el.live = { ...el.settings, dropBend: 55 }
    })
    const afterCut = await writes()
    await host.evaluate(el => { el.live = { ...el.settings, dropBend: 46 } })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await writes(), afterCut, 'no loupe rollback after changing scene')
    assert.deepEqual(await host.evaluate(el => [el.parked.dropBend, el.settings.dropBend, el.live.dropBend]), [parked, 6, 46])
    assert.equal(await bed.getAttribute('data-manual-hold'), null)
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 - 12, box.y + box.height / 2)
    assert.equal(await read('dropBend'), -9, 'a fresh drag starts from the stored bend')
    await host.evaluate(el => {
      el.live = undefined
      el.settings = { ...el.settings, dropBend: -32, routes: el.parked.routes }
      delete el.parked
    })
    // The first movement after an outside edit starts at that new value.
    await page.mouse.move(box.x + box.width / 2 - 4, box.y + box.height / 2)
    assert.equal(await read('dropBend'), -22)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('dropBend'), -32)
    await bend.press('End')
    await page.keyboard.down('ArrowRight')
    assert.equal(await bend.getAttribute('data-manual-hold'), null, 'A bounded step holds nothing')
    await page.keyboard.up('ArrowRight')
    await picker.selectOption('Falls')
    await drag(loupe.locator('[data-joint="dropTaper"] circle'), 0, -24)
    assert.deepEqual(await latest(), { dropTaper: 30 }, 'drag the point on the specimen')
    await picker.selectOption('Falls')

    for (const [key, x, y] of [
      ['dropBend', 27, 0], ['dropAspect', 0, 26], ['dropTaper', 0, -41], ['dropWaist', -55, 0],
    ]) {
      const before = await pixels(), strip = await pixels(1)
      const value = await read(key)
      await drag(handle(key), x, y)
      assert.ok(await read(key) > value)
      assert.deepEqual(Object.keys(await latest()), [key])
      assert.ok(await pixels() !== before && await pixels(1) !== strip)
    }
    assert.equal(await picker.inputValue(), '')
    await handle('dropWaist').press('Home')
    await handle('dropWaist').press('Shift+ArrowUp')
    assert.equal(await read('dropWaist'), 10)
    await drag(loupe.locator('.glass-bed'), 32, -4)
    assert.deepEqual(Object.keys(await latest()), ['dropBend'])
    await drag(loupe.locator('.glass-bed'), 6, -27)
    assert.deepEqual(Object.keys(await latest()), ['dropAspect'])

    await button('Pin Taper').click()
    await button('LFO A · Waist').click()
    await checkSidechain(button('Sidechain · Stretch'), 'stretch')
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'dropTaper'],
      ['map-lfo', { key: 'dropWaist', bit: 1 }],
    ])
    await dial('Variation').press('Home')
    assert.match(await host.locator('.flight').innerText(), /Variation off/)
    assert.equal(await dial('Stretch').count(), 0)
    const frozen = await pixels()
    await dial('Variation').press('End')
    assert.ok(await pixels() !== frozen)
    await button('Edit value · Length').click()
    const entry = host.getByLabel('Exact value · Length')
    await entry.fill('1.125')
    await entry.press('Enter')
    assert.deepEqual(await latest(), { dropAspect: 1.125 })
    await dial('Length').dblclick()
    assert.equal(await read('dropAspect'), 1)

    // Each dial changes pixels while the model is stopped at a known time.
    await picker.selectOption('Falls')
    for (const label of ['Length', 'Taper', 'Waist', 'Bend', 'Fine radius', 'Coarse radius',
      'Size bias', 'Scale', 'Stretch', 'Variation', 'Pulse', 'Rate']) {
      const before = await pixels()
      await dial(label).press('End')
      assert.ok(await pixels() !== before, label)
      if (label !== 'Pulse') await dial(label).dblclick()
    }
    await dial('Rate').press('Home')
    assert.match(await loupe.locator('footer').innerText(), /Fixed phase/)
    await host.evaluate(el => { el.running = true })
    await idle()
    await dial('Rate').dblclick()
    const gripPositions = () => loupe.locator('.handle').evaluateAll(nodes => nodes.map(node => {
      const { x, y, width, height } = node.getBoundingClientRect()
      return [x, y, width, height]
    }))
    const pulse = await pixels(), fixed = await gripPositions()
    const tip = loupe.locator('[data-joint="dropAspect"] circle')
    const length = await tip.getAttribute('cy')
    const tick = await host.evaluate(el => { el.time = .26; return el.reads })
    await page.waitForFunction(n => document.getElementById('droplet-test').reads > n, tick)
    assert.ok(await pixels() !== pulse, 'Motion follows the supplied simulation time')
    assert.notEqual(await tip.getAttribute('cy'), length)
    assert.deepEqual(await gripPositions(), fixed, 'controls stay still during a pulse')
    await host.evaluate(el => { el.running = false })
    await idle()
    const still = await pixels()
    await host.evaluate(el => { el.time = .71 })
    await idle()
    assert.ok(await pixels() === still)
    await host.evaluate(el => { el.running = true })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await idle()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await host.evaluate(el => { el.style.display = 'none' })
    await idle()
    const hidden = await host.evaluate(el => {
      el.live = window.model.modulate({ ...el.settings, routes: { dropAspect: 1 } }, 1)
      return el.reads
    })
    await idle()
    assert.equal(await host.evaluate(el => el.reads), hidden)
    await host.evaluate(el => { el.style.display = ''; el.running = false })
    await page.waitForFunction(n => document.getElementById('droplet-test').reads > n, hidden)
    assert.ok(await loupe.evaluate(el => el.live.dropAspect > el.settings.dropAspect))
    await host.evaluate(el => { el.live = undefined })
    await picker.selectOption('Falls')
    await host.evaluate(el => { el.settings = window.model.applyPatch(el.settings, { liquid: 'Honey' }) })
    await loupe.getByText(/22\.99 mm/).waitFor()
    assert.ok(await pixels() !== original)
    const overflow = await host.evaluate(el => {
      const failures = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [900, 860, 750, 688, 650, 646, 640, 562, 455, 390, 320, 270, 245]) {
          el.style.width = `${width}px`
          const glass = el.shadowRoot.querySelector('drop-loupe').shadowRoot
          const frame = glass.querySelector('.glass-bed').getBoundingClientRect()
          const grips = [...glass.querySelectorAll('.handle')]
          for (const [i, grip] of grips.entries()) {
            const r = grip.getBoundingClientRect()
            if (r.width < 44 || r.height < 44 || r.left < frame.left || r.right > frame.right ||
                r.top < frame.top || r.bottom > frame.bottom) failures.push([theme, width, grip.dataset.key, 'target'])
            for (const other of grips.slice(i + 1)) {
              const b = other.getBoundingClientRect()
              if (Math.max(b.left - r.right, r.left - b.right, b.top - r.bottom, r.top - b.bottom) < 5)
                failures.push([theme, width, grip.dataset.key, 'overlap'])
            }
          }
          for (const label of glass.querySelectorAll('.handle span')) {
            const rect = label.getBoundingClientRect()
            if (glass.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2) !== label.parentNode)
              failures.push([theme, width, label.textContent, 'dead label'])
            if (rect.left < frame.left || rect.right > frame.right) failures.push([theme,width,label.textContent])
          }
          for (const item of [el, ...el.shadowRoot.querySelectorAll('drop-loupe, section, flow-slider, header, preset-picker')])
            if (item.scrollWidth > item.clientWidth + 1)
              failures.push([theme, width, item.param ?? item.localName, item.scrollWidth, item.clientWidth])
        }
      }
      return failures
    })
    assert.deepEqual(overflow, [])
    await checkDropletTouch(browser, bundle)
    console.log('Droplet profiles, optical preview, handles, recipes, modulation, visibility and phone layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: previous ? 'reduce' : 'no-preference' })
  }
}

// Mount the same instrument view used by a floating window. Its authored
// value and the live, modulated shape can differ during a gesture.
async function checkDropletTouch(browser, bundle) {
  const page = await browser.newPage({
    viewport: { width: 320, height: 760 }, hasTouch: true, deviceScaleFactor: 2, isMobile: true,
  })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  const client = await page.context().newCDPSession(page)
  try {
    page.setDefaultTimeout(4500)
    const origin = 'https://cascade.test/'
    await page.route(origin, route => route.fulfill({
      contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style>',
    }))
    await page.goto(origin)
    await page.addScriptTag({ content: bundle })
    await page.evaluate(() => {
      const { defaults, applyPatch, updateWindowStyle } = window.model
      const view = document.createElement('instrument-view')
      view.id = 'touch-drops'
      view.app = 'droplets'
      view.base = { ...defaults, routes: { dropBend: 1 } }
      view.settings = { ...view.base, dropBend: 62 }
      view.playing = false
      view.readTime = () => .14
      view.edits = []
      view.addEventListener('tune', e => {
        view.edits.push(e.detail)
        view.settings = view.base = applyPatch(view.base, e.detail)
      })
      updateWindowStyle(view.style, defaults)
      document.body.append(view)
    })
    const host = page.locator('#touch-drops')
    const glass = host.locator('drop-loupe')
    const control = key => glass.locator(`.handle[data-key="${key}"]`)
    await glass.getByText('22.76 mm').waitFor()
    const initial = await glass.evaluate(el => {
      const canvas = el.shadowRoot.querySelector('canvas')
      return [el.settings.dropBend, el.live.dropBend, Math.round(canvas.width / canvas.clientWidth)]
    })
    assert.deepEqual(initial, [0, 62, 2])
    const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
    const at = async key => {
      const box = await control(key).boundingBox()
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    for (const [key, dx, dy] of [
      ['dropBend', 24, 3], ['dropAspect', 7, 38], ['dropTaper', 7, -31], ['dropWaist', -38, 4],
    ]) {
      const { x, y } = await at(key)
      const before = await host.evaluate(el => el.edits.length)
      await touch('touchStart', [{ x, y }])
      assert.equal(await host.evaluate(el => el.edits.length), before)
      await touch('touchMove', [{ x: x + dx, y: y + dy }])
      await touch('touchEnd', [])
      const patch = await host.evaluate(el => el.edits.at(-1))
      assert.deepEqual(Object.keys(patch), [key])
      assert.ok(patch[key] > (key === 'dropAspect' ? 1 : 0))
      if (key === 'dropBend') assert.equal(patch[key], 30, 'drag starts at the authored value')
      assert.deepEqual(await at(key), { x, y })
      assert.equal(await glass.locator('[data-dragging]').count(), 0)
    }
    const waist = await control('dropWaist').boundingBox()
    const read = () => host.evaluate(el => el.base.dropWaist)
    const start = await read()
    await page.touchscreen.tap(waist.x + 7, waist.y + waist.height / 2)
    assert.equal(await read(), start + 1)
    await touch('touchStart', [await at('dropTaper')])
    // CDP acknowledges cancellation before the page dispatches
    // pointercancel. Observe both sides of capture on busy renderers.
    const dragging = glass.locator('[data-dragging]')
    await dragging.waitFor({ state: 'attached', timeout: 2000 })
    await touch('touchCancel', [])
    await dragging.waitFor({ state: 'detached', timeout: 2000 })
    assert.equal(await page.evaluate(() => scrollY), 0)
    assert.deepEqual(errors, [])
  } finally {
    await client.detach()
    await page.close()
  }
}
