/** FUMAR0LE in Chrome: its face by hand and by keyboard, and its sound on real strips. */
import assert from 'node:assert/strict'

export async function checkVents(page) {
  const size = page.viewportSize()
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.setViewportSize({ width: 1200, height: 1100 })
  const bench = page.locator('#vent-test')
  await page.evaluate(() => {
    const host = document.createElement('div')
    host.id = 'vent-test'
    host.style.cssText = 'position:fixed;inset:0;overflow:auto;z-index:1000;padding:8px;background:#191415;color:white'
    const panel = document.createElement('fumarole-device')
    panel.track = 'Master'
    panel.pins = []
    panel.style.width = '890px'
    const tune = patch => { panel.settings = panel.base = { ...panel.base, ...patch } }
    panel.addEventListener('tune', e => tune(e.detail))
    tune({ ...window.model.defaults, effectChains: { Master: ['FUMAR0LE'] } })
    host.append(panel)
    document.body.append(host)
  })
  const face = bench.locator('fumarole-device')
  const read = key => face.evaluate((el, name) => el.settings['audioFxMasterVent' + name], key)
  try {
    await face.locator('vent-lens canvas').waitFor()
    await checkFace(page, face, read)
    const widths = []
    for (const width of [890, 760, 700, 480, 430, 360, 330, 295, 260, 242]) {
      const report = await face.evaluate(async (el, width) => {
        el.style.width = width + 'px'
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const r = el.getBoundingClientRect()
        const clipped = [...el.shadowRoot.querySelectorAll('button, flow-slider, vent-lens, device-strip, picture-choice, face-picker, maker-mark')].filter(node => {
          const b = node.getBoundingClientRect()
          return b.left < r.left - 1 || b.right > r.right + 1
        })
        return { width, height: Math.ceil(r.height), overflow: el.scrollWidth - el.clientWidth, clipped: clipped.map(node => node.localName) }
      }, width)
      widths.push(report)
      assert.ok(report.overflow <= 1 && !report.clipped.length, JSON.stringify(report))
    }
    console.log('FUMAR0LE layouts', JSON.stringify(widths))
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await checkLive(face)
    await checkVentMeter(page, face)
  } finally {
    await bench.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
    await page.setViewportSize(size)
  }
  await checkSound(page)
}

async function checkFace(page, face, read) {
  assert.equal(await face.locator('flow-slider').count(), 11)
  await face.getByRole('combobox', { name: 'FUMAR0LE preset' }).selectOption({ label: 'Two voices' })
  assert.equal(await read('HzB'), 1250)
  assert.equal(await read('Mix'), 100)
  // A new kind keeps the slope, and a kind without one hides the switch.
  const choose = async (label, name) => {
    await face.getByRole('combobox', { name: label, exact: true }).click()
    const item = face.getByRole('option', { name, exact: true })
    assert.equal(await item.locator('svg').count(), 1)
    await item.click()
  }
  const steep = face.getByRole('button', { name: 'Vent 1 steep' })
  assert.equal(await steep.getAttribute('aria-pressed'), 'true')
  await choose('Vent 1 shape', 'High pass')
  assert.equal(await read('ShapeA'), 6)
  await steep.click()
  assert.equal(await read('ShapeA'), 5)
  await choose('Vent 1 shape', 'Bell')
  assert.equal(await read('ShapeA'), 8)
  assert.equal(await steep.isVisible(), false)
  await choose('Vent 1 shape', 'Low pass')

  // The curve can sweep through High while the saved filter is Low.
  await face.evaluate(el => {
    el.base = { ...el.base, audioFxMasterVentShapeA: 1 }
    el.settings = { ...el.base, audioFxMasterVentShapeA: 6 }
  })
  assert.equal(await steep.getAttribute('aria-pressed'), 'false')
  await steep.click()
  assert.equal(await read('ShapeA'), 2, 'change the saved slope while the meter shows an automated shape')

  // The handles by hand
  const first = face.getByRole('button', { name: /^Vent 1, / }), second = face.getByRole('button', { name: /^Vent 2, / })
  const before = [await read('HzA'), await read('PeakA'), await read('HzB')]
  const box = await first.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  try {
    await page.mouse.move(x + 90, y - 30, { steps: 5 })
    assert.ok(await first.evaluate(el => el.hasAttribute('data-manual-hold')))
  } finally {
    await page.mouse.up()
  }
  assert.equal(await first.evaluate(el => el.hasAttribute('data-manual-hold')), false)
  assert.ok(await read('HzA') > before[0] * 1.5 && await read('PeakA') > before[1] + 8)
  assert.equal(await read('HzB'), before[2], 'the other vent stays')
  // VentLens paints at 30 Hz. Wait for that paint after the synchronous edit.
  const follows = async (button, x, y) => page.waitForFunction(([node, x, y]) => {
    const box = node.getBoundingClientRect()
    return Math.abs(box.x - x) < 3 && Math.abs(box.y - y) < 3
  }, [await button.elementHandle(), x, y], { timeout: 2000 })
  await follows(first, box.x + 90, box.y - 30)
  // and by keyboard
  await second.focus()
  await second.press('ArrowRight')
  assert.equal(await read('HzB'), Math.round(before[2] * 2 ** (1 / 12)))
  const peak = await read('PeakB')
  await second.press('ArrowDown')
  assert.equal(await read('PeakB'), peak - 5)
  await second.press('Shift+ArrowUp')
  assert.equal(await read('PeakB'), peak - 4)

  await face.evaluate(el => {
    el.settings = el.base = { ...el.base, audioFxMasterVentHzA: 500, audioFxMasterVentHzB: 500,
      audioFxMasterVentPeakA: 40, audioFxMasterVentPeakB: 40 }
  })
  await page.waitForFunction(() => {
    const view = document.querySelector('#vent-test fumarole-device').shadowRoot.querySelector('vent-lens')
    const [a, b] = [...view.shadowRoot.querySelectorAll('button')].map(button => button.getBoundingClientRect())
    return Math.abs(b.x - a.x - 48) < 1
  })
  // The second vent has focus, so the first starts displaced to the left.
  const offset = await first.boundingBox()
  await page.mouse.move(offset.x + offset.width / 2, offset.y + offset.height / 2)
  await page.mouse.down()
  try {
    await page.mouse.move(offset.x + offset.width / 2 - 14, offset.y + offset.height / 2, { steps: 3 })
    await follows(first, offset.x - 14, offset.y)
    assert.ok(await read('HzA') < 500)
    assert.equal(await read('HzB'), 500)
  } finally {
    await page.mouse.up()
  }
  await first.press('ArrowUp')
  assert.deepEqual([await read('PeakA'), await read('PeakB')], [45, 40])
  await second.click()
  await second.press('ArrowDown')
  assert.deepEqual([await read('PeakA'), await read('PeakB')], [45, 35])
  await face.getByRole('radio', { name: 'Side by side' }).click()
  assert.equal(await read('Route'), 1)
  await choose('Sweep shape', 'Steps')
  assert.equal(await read('Wave'), 3)
  await choose('One turn', '1/8')
  assert.equal(await read('Length'), 6)
  await face.getByRole('switch', { name: 'FUMAR0LE' }).click()
  assert.equal(await read('Bypass'), 1)
  assert.match(await face.locator('em[role=status]').innerText(), /Bypassed/)
  await face.getByRole('switch', { name: 'FUMAR0LE' }).click()
}

/** The picture follows a running filter and rests without one. */
async function checkLive(face) {
  const result = await face.evaluate(async el => {
    const { createInsert } = window.model
    const ctx = new AudioContext(), sink = ctx.createGain(), hum = ctx.createOscillator()
    sink.gain.value = 0
    sink.connect(ctx.destination)
    hum.type = 'sawtooth'
    hum.start()
    const input = ctx.createGain()
    hum.connect(input)
    const rack = createInsert('Master', input, sink)
    el.style.width = '890px'
    el.audio = { vent: id => id === 'Master' ? rack.vent : undefined, sampleRate: ctx.sampleRate }
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
    try {
      await ctx.resume()
      rack.update(el.settings)
      await rack.ready
      el.running = true
      const lens = el.shadowRoot.querySelector('vent-lens'), canvas = lens.shadowRoot.querySelector('canvas')
      await wait(500)
      const first = canvas.toDataURL(), status = el.shadowRoot.querySelector('em[role=status]')?.textContent
      await wait(250)
      const moves = first !== canvas.toDataURL(), values = [...rack.vent.read().values]
      rack.update({ ...el.settings, audioFxMasterVentMix: 0 })
      await wait(400)
      return { moves, status, values, idle: rack.vent.read().state }
    } finally {
      el.running = false
      rack.close()
      await ctx.close()
    }
  })
  assert.ok(result.moves && !result.status, JSON.stringify(result))
  assert.ok(result.values[0] > 20 && result.values[7] > .001, JSON.stringify(result))
  assert.equal(result.idle, 'idle', 'nothing stays behind at Mix 0')
}

async function checkVentMeter(page, face) {
  const scenery = await face.locator('vent-lens').evaluate(lens => {
    const valley = lens.steam.valley
    const paper = document.createElement('canvas')
    paper.width = 620
    paper.height = 250
    const c = paper.getContext('2d')
    const draw = (time, energy) => {
      valley.paint(c, 620, 250, time, energy)
      return paper.toDataURL()
    }
    const first = draw(0, 0), layer = valley.layer
    // A transparent pixel at the corner detects clearing or repainting the whole layer.
    layer.getContext('2d').clearRect(0, 0, 1, 1)
    draw(1, 1)
    const cached = layer === valley.layer && !layer.getContext('2d').getImageData(0, 0, 1, 1).data[3]
    valley.release()
    const still = draw(2, 0) === first
    const lit = draw(1, 1), moving = lit !== draw(1.5, 1) && first !== lit
    c.setTransform(3, 0, 0, 3, 0, 0)
    valley.paint(c, 310, 125, 1, 1)
    return { still, moving, cached, width: valley.layer.width, height: valley.layer.height }
  })
  assert.deepEqual(scenery, { still: true, moving: true, cached: true, width: 620, height: 250 })

  const heat = await face.evaluate(async el => {
    let values = Float32Array.of(360, 360, 1200, 1200), level = 1
    el.audio = { vent: () => values && {
      read: () => ({ state: 'active', values }),
      spectrum: bins => { bins.fill(level); return true },
    } }
    el.running = true
    await el.updateComplete
    const lens = el.shadowRoot.querySelector('vent-lens')
    await lens.updateComplete
    const ctx = lens.shadowRoot.querySelector('canvas').getContext('2d')
    const draw = () => lens.draw(ctx, 620, 250, false)
    const cold = () => !lens.view.heat.some(Boolean) && !lens.warmth.some(Boolean) && !lens.bins.some(Boolean)
    draw()
    level = 0
    draw()
    const retained = lens.view.heat[0] > 0 && lens.warmth[0] > 0
    values = values.slice()
    draw()
    const replaced = cold()
    level = 1
    draw()
    values = undefined
    draw()
    return { retained, replaced, cleared: cold() }
  })
  assert.deepEqual(heat, { retained: true, replaced: true, cleared: true }, 'only one processor can warm the vents')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await face.locator('vent-lens').scrollIntoViewIfNeeded()
  await face.evaluate(el => {
    const reading = { state: 'loading', values: Float32Array.of(360, 360, 1200, 1200) }
    el.audio = { vent: () => ({ read: () => reading, spectrum: () => { el.audio.calls++; return true } }), calls: 0 }
  })
  const status = face.locator('em[role=status]')
  await status.filter({ hasText: 'Loading' }).waitFor()
  await face.evaluate(el => { el.audio.vent().read().state = 'active' })
  await status.waitFor({ state: 'detached' })
  await face.evaluate(el => { el.audio.vent().read().state = 'unavailable' })
  await status.filter({ hasText: 'No sound here' }).waitFor()
  assert.equal(await face.evaluate(el => el.audio.calls), 0, 'reduced motion updates status without spectrum reads')
}

async function checkSound(page) {
  const reports = await page.evaluate(async () => {
    const { defaults, createInsert } = window.model
    const reports = []
    for (const [id, rate, mode] of [
      ['Falls', 48000, 'on'], ['Drums', 44100, 'on'], ['TapeA', 48000, 'on'], ['TapeB', 96000, 'on'], ['Master', 48000, 'on'],
      ['Falls', 48000, 'absent'], ['Falls', 48000, 'bypass'], ['Falls', 48000, 'dry'], ['Master', 48000, 'noWorklet'], ['Falls', 48000, 'move'],
    ]) {
      const ctx = new OfflineAudioContext(2, rate, rate), source = ctx.createBufferSource(), input = ctx.createBuffer(2, rate, rate)
      const signal = input.getChannelData(0)
      for (let i = 0; i < rate; i++) signal[i] = .2 * Math.sin(2 * Math.PI * 110 * i / rate) + .1 * Math.sin(2 * Math.PI * 9000 * i / rate)
      input.copyToChannel(signal, 1)
      source.buffer = input
      if (mode === 'noWorklet') Object.defineProperty(ctx, 'audioWorklet', { value: undefined })
      const chain = createInsert(id, source, ctx.destination)
      const key = name => 'audioFx' + id + 'Vent' + name
      const s = { ...defaults, effectChains: { [id]: mode === 'absent' ? [] : ['FUMAR0LE'] },
        [key('ShapeA')]: 2, [key('HzA')]: 700, [key('ShapeB')]: 0, [key('Sweep')]: 0, [key('Spread')]: 0, [key('Drive')]: 0,
        [key('Bypass')]: +(mode === 'bypass'), [key('Mix')]: mode === 'dry' ? 0 : 100 }
      chain.update(s)
      await chain.ready
      if (mode === 'move') ctx.suspend(.4).then(async () => {
        chain.update({ ...s, effectChains: { [id]: ['EQ', 'FUMAR0LE'] } })
        await chain.ready
        await ctx.resume()
      })
      source.start()
      const out = (await ctx.startRendering()).getChannelData(0)
      // High and low part of the second half, against what went in
      const level = hz => {
        let a = 0, b = 0
        for (let i = rate / 2; i < rate; i++) { a += out[i] * Math.cos(2 * Math.PI * hz * i / rate); b += out[i] * Math.sin(2 * Math.PI * hz * i / rate) }
        return Math.hypot(a, b) / (rate / 4)
      }
      let off = 0
      for (let i = 0; i < rate; i++) off = Math.max(off, Math.abs(out[i] - signal[i]))
      reports.push({ id, rate, mode, state: chain.vent?.read().state ?? 'absent', low: level(110) / .2, high: level(9000) / .1, off })
      chain.close()
    }
    return reports
  })
  console.log('FUMAR0LE browser renders', JSON.stringify(reports))
  for (const r of reports) {
    const label = JSON.stringify(r)
    if (r.mode === 'on' || r.mode === 'move') {
      assert.equal(r.state, 'active', label)
      assert.ok(Math.abs(r.low - 1) < .06 && r.high < .001, label)
    } else {
      assert.ok(r.off < 1e-6, label)
      assert.equal(r.state, { absent: 'absent', noWorklet: 'unavailable' }[r.mode] ?? 'idle')
    }
  }
}
