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
    assert.equal(await face.locator('flow-slider').count(), 7)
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
    await face.getByRole('switch', { name: 'AUDIOWARMER' }).click()
    assert.equal(await read('Bypass'), 1)
    assert.match(await face.locator('em[role=status]').innerText(), /Bypassed/)
    for (const width of [890, 720, 700, 640, 480, 404, 390, 360, 320, 295, 250]) {
      const report = await face.evaluate(async (el, width) => {
        el.style.width = width + 'px'
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const r = el.getBoundingClientRect()
        const clipped = [...el.shadowRoot.querySelectorAll('flow-slider, spring-pool, device-strip, picture-choice, maker-mark')].filter(node => {
          const b = node.getBoundingClientRect()
          return b.left < r.left - 1 || b.right > r.right + 1
        })
        const overflow = el.scrollWidth - el.clientWidth
        const wide = []
        // Include the nested control that overran the edge in a failure report.
        function locate(root) {
          for (const node of root.querySelectorAll('*')) {
            const b = node.getBoundingClientRect()
            if (b.width && b.right > r.right + 1) wide.push([node.localName, node.className, b.right - r.right])
            if (node.shadowRoot) locate(node.shadowRoot)
          }
        }
        if (overflow > 1) locate(el.shadowRoot)
        return { width, height: Math.ceil(r.height), overflow, clipped: clipped.map(node => node.localName), wide }
      }, width)
      assert.ok(report.overflow <= 1 && !report.clipped.length, JSON.stringify(report))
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
    for (const [id, rate, order, state] of [
      ['Bells', 48000, 'alone'], ['Drums', 44100, 'alone'], ['TapeA', 48000, 'alone'], ['TapeB', 96000, 'alone'], ['Master', 48000, 'alone'],
      ['Bells', 48000, 'before'], ['Bells', 48000, 'after'], ['Master', 48000, 'before'], ['Master', 48000, 'after'],
      ['Bells', 48000, 'absent'], ['Bells', 48000, 'alone', 'bypass'], ['Bells', 48000, 'alone', 'noWorklet'], ['Bells', 48000, 'alone', 'swap'],
    ]) {
      const ctx = new OfflineAudioContext(2, rate, rate), source = ctx.createBufferSource(), input = ctx.createBuffer(2, rate, rate)
      const signal = input.getChannelData(0)
      for (let i = 0; i < rate; i++) signal[i] = .3 * Math.sin(2 * Math.PI * 200 * i / rate)
      input.copyToChannel(signal, 1)
      source.buffer = input
      if (state === 'noWorklet') Object.defineProperty(ctx, 'audioWorklet', { value: undefined })
      const chain = createInsert(id, source, ctx.destination), key = name => 'audioFx' + id + name
      const s = { ...defaults, effectChains: { [id]: orders[order] }, [key('WarmDrive')]: 24, [key('WarmBypass')]: +(state === 'bypass'),
        [key('VentShapeA')]: 2, [key('VentHzA')]: 420, [key('VentPeakA')]: 0, [key('VentShapeB')]: 0, [key('VentSweep')]: 0, [key('VentSpread')]: 0, [key('VentDrive')]: 0 }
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
      reports.push({ id, rate, order, state, warm: chain.warmth?.read().state, vent: chain.vent?.read().state, own: level(200) / .3, third: level(600) / .3, off, peak })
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
  // The filter behind the warmer takes the new harmonics away. In front of it, it cannot.
  for (const id of ['Bells', 'Master']) assert.ok(third('before', id) < .6 * third('after', id), id)
}
