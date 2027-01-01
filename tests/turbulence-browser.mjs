import assert from 'node:assert/strict'
import { build } from 'esbuild'

export async function checkFlight(page) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { createInsert } from './packages/waterfall-core/src/sim/insert'
        import { flightPresets } from './packages/waterfall-core/src/sim/flight-design'
        import { localPatch } from './packages/waterfall-core/src/sim/insert-design'
        window.checkFlight = { createInsert, localPatch, flightPresets }
      `,
      resolveDir: process.cwd(),
    },
    target: 'es2022', minify: true, bundle: true, write: false,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const originalSize = page.viewportSize()
  await page.evaluate(async () => {
    const { defaults, updateWindowStyle } = window.model
    const host = document.createElement('main')
    host.id = 'flight-test'
    host.style.cssText = 'position:fixed;left:0;top:0;z-index:1100;max-height:100dvh;overflow:auto;background:#112623;color:#fff;width:944px'
    updateWindowStyle(host.style, defaults)
    const el = document.createElement('color-device')
    el.track = 'Falls'
    el.effect = 'TURBULENCE'
    el.pins = []
    el.settings = el.base = { ...defaults, audioLevel: 50, effectChains: { Falls: ['TURBULENCE'] } }
    host.addEventListener('tune', e => { el.settings = el.base = { ...el.settings, ...e.detail } })
    host.append(el)
    document.body.append(host)
    await el.updateComplete
  })
  const host = page.locator('#flight-test')
  const face = host.locator('color-device')
  const read = key => face.evaluate((el, k) => el.settings['audioFxFallsFlight' + k], key)
  const input = host.locator('flight-levels input[type=range]')
  const levels = () => input.evaluateAll(list => list.map(el => el.valueAsNumber))
  const pick = host.getByRole('combobox', { name: 'TURBULENCE preset', exact: true })
  const pad = face.locator('flight-radar canvas')
  try {
    await page.setViewportSize({ width: 1000, height: 860 })
    assert.equal(await input.count(), 16)
    assert.equal(await read('Bank'), 0)
    const studio = face.locator('.engine')
    assert.ok(await studio.isHidden())
    await face.locator('.inspect').click()
    assert.ok(await studio.isVisible())
    assert.equal(await read('Bank'), 0, 'inspecting the idle controls must keep Original')
    await face.locator('.inspect').click()
    await pick.selectOption({ label: 'Low flight' })
    assert.ok(await studio.isVisible())
    assert.equal(await read('Bank'), 1)
    assert.equal(await read('Valve'), 1)
    assert.equal(await read('Echo'), 50)
    const leftTime = face.getByRole('slider', { name: 'Left time', exact: true })
    const rightTime = face.getByRole('slider', { name: 'Right time', exact: true })
    for (const dial of [leftTime, rightTime]) {
      const { name, caption } = await dial.evaluate(input => ({
        name: input.ariaLabel, caption: input.labels[0].textContent.trim(),
      }))
      assert.equal(name, caption)
    }
    assert.equal(await leftTime.inputValue(), '3')
    assert.equal(await rightTime.inputValue(), '4')
    const shorter = face.getByRole('button', { name: 'Shorter · Left time', exact: true })
    await shorter.click()
    await shorter.click()
    assert.equal(await read('Left'), 1)
    await face.evaluate(el => { el.settings = el.base = { ...el.settings, audioTempo: 120 } })
    assert.equal(await leftTime.getAttribute('aria-valuetext'), '3 per beat · 167 ms')
    assert.equal(await rightTime.getAttribute('aria-valuetext'), '1 beat · 500 ms')
    await rightTime.press('End')
    assert.equal(await read('Right'), 6)
    assert.equal(await read('Left'), 1)
    await face.evaluate(el => { el.settings = { ...el.base, audioTempo: 60, audioFxFallsFlightRight: 0 } })
    assert.equal(await rightTime.inputValue(), '6')
    assert.equal(await rightTime.getAttribute('aria-valuetext'), '2 beats · Live 4 per beat · 250 ms')
    await face.evaluate(el => { el.settings = el.base })
    await leftTime.press('ArrowRight')
    assert.equal(await read('Left'), 2)
    await leftTime.dblclick()
    assert.equal(await read('Left'), 3)
    assert.equal(await face.evaluate(el => el.settings.audioFxMasterFlightRight), 4)
    await rightTime.dblclick()
    await pad.press('ArrowUp')
    assert.equal(await read('Echo'), 55)
    const hz = await read('Cutoff')
    await pad.press('ArrowRight')
    assert.ok(await read('Cutoff') > hz)
    const region = await pad.boundingBox()
    await pad.click({ position: { x: region.width * .5, y: region.height * .5 } })
    assert.ok(Math.abs(await read('Cutoff') - 1265) < 24)
    assert.equal(await face.evaluate(el => el.settings.audioFxMasterFlightCutoff), 4600)
    const original = await levels()
    await input.nth(2).press('Home')
    assert.equal(await read('Step3'), 0)
    await host.getByRole('button', { name: 'Undo step levels' }).click()
    assert.deepEqual(await levels(), original)
    const toggle = host.getByRole('button', { name: 'Gate step 3', exact: true })
    await toggle.click()
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
    assert.equal(await read('Step3'), 65)
    await toggle.click()
    const begin = await input.first().boundingBox(), end = await input.last().boundingBox()
    await page.mouse.move(begin.x + begin.width * .5, begin.y + begin.height - 11)
    await page.mouse.down()
    await page.mouse.move(end.x + end.width * .5, end.y + 12, { steps: 3 })
    await page.mouse.up()
    const stroke = await levels()
    assert.ok(stroke[0] < 12 && stroke[15] > 80)
    assert.ok(stroke.every((v, i) => !i || v >= stroke[i - 1]), stroke.join(' '))
    await host.getByRole('button', { name: 'Undo step levels' }).click()
    assert.deepEqual(await levels(), original)
    for (const width of [944, 850, 700, 620, 476, 410, 375, 320, 280, 244]) {
      const errors = await face.evaluate((el, size) => {
        el.parentNode.style.width = size + 'px'
        const elements = [el, ...el.shadowRoot.querySelectorAll('.panel, .cockpit, .engine, .knobs, .valve-bank, .guide, .timing, beat-strip, flight-levels')]
        elements.push(...el.shadowRoot.querySelector('flight-levels').shadowRoot.querySelectorAll('.steps, .legend'))
        return elements.filter(e => e.scrollWidth > e.clientWidth + 1).map(e => [size, e.className || e.localName, e.scrollWidth, e.clientWidth])
      }, width)
      assert.deepEqual(errors, [])
    }
    await host.evaluate(el => { el.style.width = '375px' })
    await input.nth(12).press('ArrowRight')
    await input.nth(13).press('End')
    assert.equal(await read('Step14'), 100)
    assert.equal(await read('Step13'), 15)
    await pick.selectOption({ label: 'Clear air' })
    assert.equal(await read('Bank'), 0)
    assert.equal(await read('Valve'), 0)
    await checkSmallEffects(face)
    const data = await page.evaluate(async () => {
      const { createInsert, localPatch, flightPresets } = window.checkFlight
      const { defaults } = window.model
      const results = []
      for (const id of ['Master', 'Falls', 'TapeA', 'TapeB']) {
        const rate = 48000
        const ctx = new OfflineAudioContext(2, rate * .65, rate)
        const src = ctx.createBufferSource()
        src.buffer = ctx.createBuffer(2, ctx.length, rate)
        for (const c of [0, 1]) {
          const x = src.buffer.getChannelData(c)
          for (let i = 0; i < x.length; i++) x[i] = .26 * Math.sin(2 * Math.PI * (431 + c * 290) * i / rate)
        }
        const rack = createInsert(id, src, ctx.destination)
        const s = { ...defaults, audioTempo: 120, effectChains: { [id]: ['TURBULENCE'] }, ...localPatch(id, flightPresets['Low flight']) }
        if (id === 'Master') rack.updateMaster(s, ['TURBULENCE'])
        else rack.update(s, 0)
        await rack.ready
        const flight = rack.flight
        if (!flight) throw Error(id + ' did not activate')
        src.start()
        const read = ctx.suspend(.17).then(() => { flight.read(); return ctx.resume() })
        const again = ctx.suspend(.42).then(() => { flight.read(); return ctx.resume() })
        const [pcm] = await Promise.all([ctx.startRendering(), read, again])
        const { state, values } = flight.read()
        const peak = a => a.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
        results.push({ id, state, fill: values[5], faults: values[6], input: peak(values.slice(8, 136)),
          output: peak(values.slice(136)), signal: peak(pcm.getChannelData(0)) })
        rack.close()
      }
      return results
    })
    for (const row of data) {
      assert.equal(row.state, 'active', row.id)
      assert.equal(row.fill, 128, row.id)
      assert.equal(row.faults, 0, row.id)
      assert.ok(row.input > 0 && row.output > 0 && row.signal > 0, JSON.stringify(row))
    }
    console.log('TURBULENCE scope, step levels, undo, XY, ten widths and four minified worklet paths passed')
  } finally {
    await host.evaluate(el => el.remove())
    if (originalSize) await page.setViewportSize(originalSize)
    await page.evaluate(() => { delete window.checkFlight })
  }
}

// The short inserts share this Lit face. Exercise it again at phone width.
async function checkSmallEffects(face) {
  const show = (id, width) => face.evaluate(async (el, [effect, size]) => {
    el.parentNode.style.width = size + 'px'
    el.effect = effect
    el.settings = el.base = { ...el.settings, effectChains: { Falls: [effect] } }
    await el.updateComplete
  }, [id, width])
  await show('Peak', 304)
  const peak = () => face.evaluate(el =>
    [el.settings.audioFxFallsPeakCeiling, el.settings.audioFxFallsPeakRelease])
  const before = await peak()
  assert.ok(before.every(Number.isFinite))
  const power = face.getByRole('switch')
  for (let i = 0; i < 2; i++) {
    await power.click()
    assert.deepEqual(await peak(), before)
    assert.ok(await face.getByText(/final output guard stays on/).isVisible())
  }
  await show('Trails', 374)
  const rows = await face.locator('.knobs flow-slider').evaluateAll(sliders =>
    sliders.map(el => el.getBoundingClientRect().top))
  assert.equal(rows[0], rows[1])
  assert.equal(rows[2], rows[3])
  assert.ok(rows[2] > rows[1])
  await show('Spectrum', 374)
  const bands = face.locator('.bands flow-slider')
  assert.equal(await bands.count(), 8)
  assert.equal(await face.locator('.output flow-slider').count(), 3)
  await bands.nth(6).getByRole('slider').first().focus()
  assert.ok(await face.locator('.spectrum i:nth-child(7)[data-focus]').isVisible())
}
