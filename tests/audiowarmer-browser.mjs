/** AUDIOWARMER in Chrome: its face, and its sound alone and beside the filter. */
import assert from 'node:assert/strict'

export async function checkWarmth(page) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 900 })
  const bench = page.locator('#warm-test')
  await page.evaluate(() => {
    const host = document.createElement('div')
    host.id = 'warm-test'
    host.style.cssText = 'position:fixed;inset:0;overflow:auto;z-index:1000;padding:8px;background:#ddcdae;color:black'
    const panel = document.createElement('audiowarmer-device')
    panel.track = 'Bells'
    panel.pins = []
    panel.style.width = '890px'
    const tune = patch => { panel.settings = panel.base = { ...panel.base, ...patch } }
    panel.addEventListener('tune', e => tune(e.detail))
    tune({ ...window.model.defaults, effectChains: { Bells: ['AUDIOWARMER'] } })
    host.append(panel)
    document.body.append(host)
  })
  const face = bench.locator('audiowarmer-device')
  const read = key => face.evaluate((el, name) => el.settings['audioFxBellsWarm' + name], key)
  try {
    await face.locator('spring-pool canvas').waitFor()
    assert.equal(await face.locator('flow-slider').count(), 28)
    for (const name of ['Input low cut', 'Crosstalk', 'Desk noise'])
      assert.equal(await face.getByRole('slider', { name, exact: true }).count(), 1, name)
    // What nothing plays is grey, and wakes with the choice that it belongs to.
    const grey = () => face.evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')]
      .filter(dial => dial.shadowRoot.querySelector('[part~=label]').checkVisibility() && getComputedStyle(dial.shadowRoot.querySelector('[part~=label]')).opacity < 1)
      .map(dial => dial.label))
    const tape = ['Bias', 'Flux'], desk = ['Input low cut', 'Crosstalk', 'Desk noise'], valve = ['Grid', 'Cathode', 'Sag']
    const idle = await grey()
    assert.equal(idle.length, desk.length + 2 + 9 + valve.length + tape.length, idle.join())
    for (const name of [...desk, 'Low split', 'High split']) assert.ok(idle.includes(name), name)
    const once = patch => face.evaluate((el, patch) => { el.settings = el.base = { ...el.base, ...patch } }, patch)
    await once({ audioFxBellsWarmMachine: 1, audioFxBellsWarmBands: 1, audioFxBellsWarmValve: 1, audioFxBellsWarmModel: 1 })
    assert.deepEqual(await grey(), [])
    await once({ audioFxBellsWarmMachine: 0, audioFxBellsWarmBands: 0, audioFxBellsWarmValve: 0, audioFxBellsWarmModel: 0 })
    assert.deepEqual(await grey(), idle)
    // The painted pool lets the hand through to the dial below it.
    const heat = face.getByRole('slider', { name: 'Heat', exact: true }), box = await heat.boundingBox()
    const before = await read('Drive'), x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 60, { steps: 5 })
    await page.mouse.up()
    assert.ok(await read('Drive') > before)
    await heat.press('Home')
    assert.equal(await read('Drive'), 0)
    await face.getByRole('radio', { name: 'Three bands' }).click()
    assert.equal(await read('Bands'), 1)
    await face.getByRole('combobox', { name: 'AUDIOWARMER preset' }).selectOption({ label: 'Slow and thick' })
    assert.deepEqual([await read('Drive'), await read('Bands'), await read('Mix')], [17, 0, 100])
    const menu = face.locator('face-picker')
    const trigger = menu.getByRole('combobox', { name: 'AUDIOWARMER model' })
    const ink = await trigger.evaluate(el => getComputedStyle(el).color)
    await trigger.hover()
    const hoverInk = await trigger.evaluate(async el => {
      await new Promise(resolve => requestAnimationFrame(resolve))
      await Promise.all(el.getAnimations().map(animation => animation.finished))
      return getComputedStyle(el).color
    })
    assert.equal(hoverInk, ink, 'the model name keeps its dark ink over the pale panel')
    await trigger.click()
    assert.deepEqual((await menu.getByRole('option').allTextContents()).map(x => x.trim()),
      ['Original', 'Studio 15', 'Triode', 'Line Iron', 'Germanium', 'Original HD'])
    const triode = menu.getByRole('option', { name: 'Triode', exact: true })
    await triode.hover()
    const preview = menu.locator('app-preview .screen[inert]')
    await preview.getByText('Single-ended valve', { exact: true }).waitFor({ state: 'attached' })
    assert.equal(await preview.locator('polyline').count(), 2)
    assert.equal(await read('Model'), 0, 'browsing leaves the running circuit alone')
    await triode.click()
    assert.deepEqual([await read('Model'), await read('Drive'), await read('Bands')], [2, 17, 0])
    await face.getByRole('combobox', { name: 'AUDIOWARMER preset' }).selectOption({ label: 'Drums in hot water' })
    assert.deepEqual([await read('Model'), await read('Drive'), await read('Bands')], [2, 20, 1])
    await trigger.click()
    await trigger.press('End')
    await trigger.press('Escape')
    assert.equal(await read('Model'), 2, 'Escape cancels keyboard browsing')
    await trigger.click()
    await trigger.press('End')
    await trigger.press('Enter')
    assert.equal(await read('Model'), 5)
    await face.getByRole('combobox', { name: 'AUDIOWARMER preset' }).selectOption({ label: 'Steady current' })
    assert.deepEqual([await read('Model'), await read('Valve'), await read('Knee'), await read('HighHz')], [5, 2, 19.8, 3650])
    await face.getByRole('combobox', { name: 'Tape stock' }).click()
    await face.getByRole('option', { name: 'Ferric', exact: true }).click()
    assert.equal(await read('Stock'), 1)
    await face.getByRole('combobox', { name: 'Valve', exact: true }).click()
    await face.getByRole('option', { name: '12AX7', exact: true }).click()
    assert.equal(await read('Valve'), 1)
    await face.locator('.socket[data-hot]').filter({ hasText: /12AX7.*Idle.*V/s }).waitFor()
    assert.equal(await face.locator('.window polyline').count(), 3)
    await face.locator('spring-pool').scrollIntoViewIfNeeded()
    await face.evaluate(el => {
      el.settings = el.base = { ...el.base, audioLevel: 55 }
      el.running = true
      el.reading = { state: 'active', values: Float32Array.of(-7, 12, 11, 7, 3, .3, .4, 0) }
      const unit = { read: () => el.reading }
      el.audio = { warmth: id => id === 'Bells' && el.reading ? unit : undefined }
    })
    await face.locator('.read .back b').filter({ hasText: /^[1-9]/ }).waitFor()
    await face.locator('reduction-meter').scrollIntoViewIfNeeded()
    await face.locator('meter[aria-valuetext="11.0 dB"]').waitFor()
    assert.deepEqual(await face.locator('reduction-meter meter').evaluateAll(bars => bars.map(bar => bar.value)), [11, 7, 3])
    await face.locator('spring-pool').scrollIntoViewIfNeeded()
    const meters = await face.evaluate(async el => {
      const pool = el.shadowRoot.querySelector('spring-pool'), hot = el.reading
      const sample = async reading => {
        el.reading = reading
        pool.requestUpdate()
        await pool.updateComplete
        return [...Array.from(el.shadowRoot.querySelectorAll('.read b'), node => node.textContent), pool.heat]
      }
      const quiet = { state: 'active', values: Float32Array.of(-60, 0, 0, 0, 0, 0, 0, 0) }
      const result = []
      for (const reading of [undefined, quiet, { ...hot, state: 'loading' }, { state: 'active', values: new Float32Array(8) }]) {
        await sample(hot)
        result.push(await sample(reading))
      }
      el.running = false
      el.audio = undefined
      return result
    })
    for (const reading of meters) assert.deepEqual(reading, ['−∞', '0 dB', 0], 'the previous processor cannot leave a meter reading behind')
    await face.getByRole('switch', { name: 'AUDIOWARMER' }).click()
    assert.equal(await read('Bypass'), 1)
    assert.match(await face.locator('em[role=status]').innerText(), /Bypassed/)
    // At minimum Heat the old, transparent pointer sat at 45 degrees
    // to the axes. Its corners widened the scroll area on a phone.
    await heat.press('Home')
    assert.equal(await read('Drive'), 0)
    for (const width of [890, 852, 832, 720, 700, 640, 480, 455, 404, 390, 360, 344, 322, 320, 295, 250, 242]) {
      const report = await face.evaluate(async (el, width) => {
        el.style.width = width + 'px'
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const r = el.getBoundingClientRect()
        const clipped = [...el.shadowRoot.querySelectorAll('flow-slider, spring-pool, device-strip, picture-choice, face-picker, maker-mark, .window, .device-choice, .valve-bank, reduction-meter, .bands')].filter(node => {
          const b = node.getBoundingClientRect()
          return b.left < r.left - 1 || b.right > r.right + 1
        })
        // Beside its value and five route keys a name had room for one letter on each line.
        const squeezed = [...el.shadowRoot.querySelectorAll('.way flow-slider')].filter(slider =>
          slider.shadowRoot.querySelector('[part~=label]').getBoundingClientRect().height > 45)
        const wheel = el.shadowRoot.querySelector('.pool flow-slider').shadowRoot.querySelector('.wheel')
        return { width, height: Math.ceil(r.height), overflow: el.scrollWidth - el.clientWidth,
          pointer: getComputedStyle(wheel, '::after').content, clipped: clipped.map(node => node.localName),
          squeezed: squeezed.map(slider => slider.param) }
      }, width)
      assert.ok(report.overflow <= 1 && !report.clipped.length && !report.squeezed.length, JSON.stringify(report))
      assert.equal(report.pointer, 'none')
    }
  } finally {
    await bench.evaluate(el => el.remove())
    await page.setViewportSize(size)
  }
  await checkSound(page)
}

async function checkSound(page) {
  const reports = await page.evaluate(async () => {
    const { defaults, createInsert } = window.model
    const orders = { alone: ['AUDIOWARMER'], before: ['AUDIOWARMER', 'FUMAR0LE'], after: ['FUMAR0LE', 'AUDIOWARMER'], absent: [] }
    const reports = []
    for (const [id, rate, order, state, model = 0] of [
      ['Bells', 48000, 'alone'], ['Drums', 44100, 'alone'], ['TapeA', 48000, 'alone'], ['TapeB', 96000, 'alone'], ['Master', 48000, 'alone'],
      ['Bells', 48000, 'before'], ['Bells', 48000, 'after'], ['Master', 48000, 'before'], ['Master', 48000, 'after'],
      ['Bells', 48000, 'alone', 'vintage', 1], ['TapeA', 48000, 'alone', 'vintage', 2],
      ['TapeB', 48000, 'alone', 'vintage', 3], ['Master', 48000, 'alone', 'vintage', 4],
      ['Bells', 48000, 'alone', 'valve', 1], ['TapeB', 96000, 'alone', 'valve', 1], ['Master', 44100, 'alone', 'valve', 0],
      ['Bells', 48000, 'absent'], ['Bells', 48000, 'alone', 'bypass'], ['Bells', 48000, 'alone', 'noWorklet'], ['Bells', 48000, 'alone', 'swap'],
    ]) {
      const ctx = new OfflineAudioContext(2, rate, rate), source = ctx.createBufferSource(), input = ctx.createBuffer(2, rate, rate)
      const signal = input.getChannelData(0)
      for (let i = 0; i < rate; i++) signal[i] = .3 * Math.sin(2 * Math.PI * 200 * i / rate)
      input.copyToChannel(signal, 1)
      source.buffer = input
      if (state === 'noWorklet') Object.defineProperty(ctx, 'audioWorklet', { value: undefined })
      const chain = createInsert(id, source, ctx.destination), key = name => 'audioFx' + id + name
      const s = { ...defaults, effectChains: { [id]: orders[order] }, [key('WarmDrive')]: 24, [key('WarmModel')]: model, [key('WarmBypass')]: +(state === 'bypass'),
        [key('VentShapeA')]: 2, [key('VentHzA')]: 420, [key('VentPeakA')]: 0, [key('VentShapeB')]: 0, [key('VentSweep')]: 0, [key('VentSpread')]: 0, [key('VentDrive')]: 0 }
      if (state === 'valve') Object.assign(s, {
        [key('WarmValve')]: 2, [key('WarmGrid')]: 14, [key('WarmBands')]: 1, [key('WarmStock')]: 1, [key('WarmFlux')]: 47,
        [key('WarmLowHz')]: 105, [key('WarmKnee')]: 12, [key('WarmMidBend')]: 9, [key('WarmHighRelease')]: .6,
      })
      chain.update(s)
      await chain.ready
      if (state === 'swap') ctx.suspend(.3).then(async () => {
        chain.update({ ...s, effectChains: { [id]: orders.before } })
        await chain.ready
        await ctx.resume()
      })
      source.start()
      const out = (await ctx.startRendering()).getChannelData(0)
      const level = hz => {
        let a = 0, b = 0
        for (let i = rate / 2; i < rate; i++) { a += out[i] * Math.cos(2 * Math.PI * hz * i / rate); b += out[i] * Math.sin(2 * Math.PI * hz * i / rate) }
        return Math.hypot(a, b) / (rate / 4)
      }
      let off = 0, peak = 0
      for (let i = 0; i < rate; i++) {
        off = Math.max(off, Math.abs(out[i] - signal[i]))
        peak = Math.max(peak, Math.abs(out[i]))
      }
      reports.push({ id, rate, order, state, model, second: level(400) / .3, warm: chain.warmth?.read().state, vent: chain.vent?.read().state, own: level(200) / .3, third: level(600) / .3, off, peak })
      chain.close()
    }
    return reports
  })
  console.log('AUDIOWARMER browser renders', JSON.stringify(reports))
  const third = (order, id) => reports.find(r => r.order === order && r.id === id && !r.state).third
  for (const r of reports) {
    const label = JSON.stringify(r)
    if (r.order === 'absent' || r.state === 'bypass' || r.state === 'noWorklet') {
      assert.ok(r.off < 1e-6, label)
      continue
    }
    assert.equal(r.warm, 'active', label)
    assert.ok(r.peak < 1 && r.own > .5 && r.third > .001, label)
    if (r.order !== 'alone') assert.equal(r.vent, 'active', label)
  }
  const stages = reports.filter(r => r.state === 'vintage' || (!r.state && r.order === 'alone' && r.id === 'Bells'))
  assert.equal(stages.length, 5)
  for (const [i, a] of stages.entries()) for (const b of stages.slice(i + 1)) {
    assert.ok(Math.hypot(a.second - b.second, a.third - b.third) > .001, JSON.stringify([a, b]))
  }
  // The filter behind the warmer takes the new harmonics away. In front of it, it cannot.
  for (const id of ['Bells', 'Master']) assert.ok(third('before', id) < .6 * third('after', id), id)
}
