import assert from 'node:assert/strict'

const keys = [
  'dropMin', 'dropMax', 'dropBias', 'beads', 'stretch', 'variance',
  'dropAspect', 'dropTaper', 'dropBend', 'dropWaist', 'dropPulse', 'dropHertz',
].sort()

// The editor is a client of the scene clock. Keep a controllable clock in
// the fixture so paused, hidden and reduced-motion views can be checked.
export async function checkDroplets(page) {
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
    await button('Sidechain · Stretch').click()
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'dropTaper'],
      ['map-lfo', { key: 'dropWaist', bit: 1 }],
      ['map-lfo', { key: 'stretch', bit: 16 }],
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
    const pulse = await pixels()
    const tick = await host.evaluate(el => { el.time = .26; return el.reads })
    await page.waitForFunction(n => document.getElementById('droplet-test').reads > n, tick)
    assert.ok(await pixels() !== pulse, 'Motion follows the supplied simulation time')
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
    await host.evaluate(el => { el.style.display = ''; el.running = false })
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
          for (const label of glass.querySelectorAll('.handle span')) {
            const rect = label.getBoundingClientRect()
            if (rect.left < frame.left || rect.right > frame.right) failures.push([theme,width,label.innerText])
          }
          for (const item of [el, ...el.shadowRoot.querySelectorAll('drop-loupe, section, flow-slider, header, preset-picker')])
            if (item.scrollWidth > item.clientWidth + 1)
              failures.push([theme, width, item.param ?? item.localName, item.scrollWidth, item.clientWidth])
        }
      }
      return failures
    })
    assert.deepEqual(overflow, [])
    console.log('Droplet profiles, optical preview, handles, recipes, modulation, visibility and phone layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: previous ? 'reduce' : 'no-preference' })
  }
}
