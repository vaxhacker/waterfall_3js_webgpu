/** Gate in Chrome: its line, its dials, and its sound on a strip, a return and Master. */
import assert from 'node:assert/strict'

export async function checkGate(page) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 900 })
  const bench = page.locator('#gate-test')
  await page.evaluate(() => {
    const host = document.createElement('div')
    host.id = 'gate-test'
    host.style.cssText = 'position:fixed;inset:0;overflow:auto;z-index:1000;padding:8px;background:#222;color:white'
    const panel = document.createElement('gate-device')
    panel.track = 'Bells'
    panel.pins = []
    panel.style.width = '890px'
    const tune = patch => { panel.settings = panel.base = { ...panel.base, ...patch } }
    panel.addEventListener('tune', e => tune(e.detail))
    tune({ ...window.model.defaults, effectChains: { Bells: ['Gate'] } })
    host.append(panel)
    document.body.append(host)
  })
  const face = bench.locator('gate-device')
  const read = key => face.evaluate((el, name) => el.settings['audioFxBellsGate' + name], key)
  try {
    const line = face.getByRole('slider', { name: 'Threshold line' }), box = await line.boundingBox()
    assert.equal(await face.locator('flow-slider').count(), 12)
    assert.equal(await line.getAttribute('aria-valuetext'), 'Open -42 dBFS, close -46 dBFS')
    assert.equal(await face.locator('maker-mark').count(), 1)
    await face.getByText(/Gain preview/).waitFor()
    const gain = face.getByRole('meter', { name: 'Gate gain preview' })
    assert.equal(await gain.getAttribute('aria-valuetext'), '0 dB')
    assert.match(await face.locator('.limits').innerText(), /Open -42.0 · Close -46.0/)
    // The solid threshold must stay visible beneath the readout even
    // when its text would consume the full width of a phone plot.
    await face.getByRole('button', { name: 'Expand', exact: true }).click()
    assert.equal(await read('Expand'), 1)
    await face.getByRole('button', { name: 'Gate', exact: true }).click()
    assert.equal(await read('Expand'), 0)
    const hidden = await face.locator('gate-lane').evaluate(lane => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const errors = []
      for (const span of [161, 231]) for (const [db, open] of [[0, 12], [-42, 82], [-80, 146]]) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        lane.cursor(ctx, 0, span, open, Math.min(146, open + 7), db)
        const row = new Uint32Array(ctx.getImageData(0, open, span, 1).data.buffer)
        if (!row[0] || !row.every(pixel => pixel === row[0])) errors.push([span, db])
      }
      return errors
    })
    assert.deepEqual(hidden, [], 'threshold hidden behind the gate readout')
    // A press alone changes nothing. A drag up raises the line.
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    assert.equal(await read('Threshold'), -42)
    await page.mouse.move(x, y - 36, { steps: 4 })
    await page.mouse.up()
    assert.ok(Math.abs(await read('Threshold') + 22) < 1.5, String(await read('Threshold')))
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 900, { steps: 4 })
    await page.mouse.up()
    assert.equal(await read('Threshold'), 0)
    await line.press('ArrowDown')
    assert.equal(await read('Threshold'), -1)
    await page.keyboard.down('PageDown')
    try {
      assert.ok(await line.evaluate(el => el.hasAttribute('data-manual-hold')))
    } finally {
      await page.keyboard.up('PageDown')
    }
    assert.equal(await line.evaluate(el => el.hasAttribute('data-manual-hold')), false)
    assert.equal(await read('Threshold'), -7)
    assert.equal(await line.getAttribute('aria-valuetext'), 'Open -7 dBFS, close -11 dBFS')
    await line.press('Home')
    assert.equal(await read('Threshold'), -80)
    await face.getByRole('combobox', { name: 'Gate preset' }).selectOption({ label: 'Step back' })
    assert.deepEqual([await read('Threshold'), await read('Floor'), await read('Release')], [-32, -12, 600])
    const floorMarker = gain.locator('[part="marker"]')
    assert.equal(await floorMarker.evaluate(node => node.style.getPropertyValue('--at')), '85%')
    await face.getByRole('slider', { name: 'Floor', exact: true }).press('End')
    assert.match(await face.locator('em[role=status]').innerText(), /nothing closes/)
    const stale = await face.locator('gate-lane').evaluate(async el => {
      el.levels.fill(-12)
      el.opens.fill(1)
      el.scene = {}
      await el.updateComplete
      return el.levels.some(v => v === -12) || el.opens.some(Boolean)
    })
    assert.equal(stale, false, 'a newly selected deck cannot inherit a previous open gate')
    await face.evaluate(el => { el.settings = { ...el.base, audioFxBellsGateBypass: 1 } })
    assert.equal(await face.getByRole('switch', { name: 'Gate' }).getAttribute('aria-checked'), 'true')
    await face.getByRole('switch', { name: 'Gate' }).click()
    assert.equal(await read('Bypass'), 1)
    assert.match(await face.locator('em[role=status]').innerText(), /Bypassed/)
    for (const width of [890, 700, 480, 360, 295]) {
      const report = await face.evaluate(async (el, width) => {
        el.style.width = width + 'px'
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const r = el.getBoundingClientRect()
        const clipped = [...el.shadowRoot.querySelectorAll('flow-slider, gate-lane, device-strip, maker-mark')].filter(node => {
          const b = node.getBoundingClientRect()
          return b.left < r.left - 1 || b.right > r.right + 1
        })
        return { width, overflow: el.scrollWidth - el.clientWidth, clipped: clipped.map(node => node.localName) }
      }, width)
      assert.ok(report.overflow <= 1 && !report.clipped.length, JSON.stringify(report))
    }
    const trace = await face.evaluate(async el => {
      let values = Float32Array.of(-8, 0, 1)
      el.audio = { gate: () => values && { read: () => ({ state: 'active', values }) } }
      el.running = true
      el.settings = el.base = { ...el.base, audioLevel: 50, audioFxBellsGateBypass: 0, audioFxBellsGateFloor: -80 }
      await el.updateComplete
      const lane = el.shadowRoot.querySelector('gate-lane')
      await lane.updateComplete
      const ctx = lane.shadowRoot.querySelector('canvas').getContext('2d')
      const draw = dirty => lane.draw(ctx, 620, 158, dirty)
      draw(false)
      values[0] = -5
      draw(false)
      const kept = lane.shadowRoot.querySelector('span').textContent.includes('-5.0 dB') && lane.levels.includes(-8) && lane.levels.includes(-5)
      values = Float32Array.of(-70, -60, -1)
      draw(true)
      const replaced = lane.gains.includes(-60) && lane.levels.includes(-70) && !lane.opens.some(Boolean) && !lane.levels.some(db => db > -70)
      const gauge = lane.shadowRoot.querySelector('level-gauge')
      for (let i = 0; i < 20; i++) draw(false)
      const settled = gauge.label === 'Gate gain' && gauge.value === -60 && gauge.marker === -80
      values = undefined
      draw(false)
      return { kept, replaced, settled, cleared: gauge.value === 0 && lane.levels.every(db => db === -80) && !lane.gains.some(Boolean) && lane.lift === 1 && el.open === undefined }
    })
    assert.deepEqual(trace, { kept: true, replaced: true, settled: true, cleared: true }, 'Gate history belongs to one running processor')
  } finally {
    await bench.evaluate(el => el.remove())
    await page.setViewportSize(size)
  }

  // Half a second above the line, then half a second below it
  const reports = await page.evaluate(async () => {
    const { defaults, createInsert } = window.model, reports = []
    for (const [id, rate, state] of [
      ['Bells', 48000], ['Drums', 44100], ['TapeA', 48000], ['TapeB', 96000], ['Master', 48000],
      ['Bells', 48000, 'bypass'], ['Bells', 48000, 'open floor'], ['Bells', 48000, 'noWorklet'], ['Master', 48000, 'low volume'],
    ]) {
      const ctx = new OfflineAudioContext(2, rate, rate), source = ctx.createBufferSource(), input = ctx.createBuffer(2, rate, rate)
      const signal = input.getChannelData(0)
      for (let i = 0; i < rate; i++) signal[i] = (i < rate / 2 ? .3 : .003) * Math.sin(2 * Math.PI * 200 * i / rate)
      // The volume comes before Master, and the line follows it.
      const volume = state === 'low volume' ? .1 : 1
      for (let i = 0; i < rate; i++) signal[i] *= volume
      input.copyToChannel(signal, 1)
      source.buffer = input
      if (state === 'noWorklet') Object.defineProperty(ctx, 'audioWorklet', { value: undefined })
      const chain = createInsert(id, source, ctx.destination), key = name => 'audioFx' + id + name
      const s = { ...defaults, effectChains: { [id]: ['Gate'] }, [key('GateThreshold')]: state === 'low volume' ? -20 : -42, [key('GateBypass')]: +(state === 'bypass'),
        [key('GateFloor')]: state === 'open floor' ? 0 : -80, [key('GateRelease')]: 50 }
      if (state === 'low volume') chain.updateMaster(s, ['Gate'], false, undefined, volume)
      else chain.update(s)
      await chain.ready
      source.start()
      const out = (await ctx.startRendering()).getChannelData(0)
      let loud = 0, quiet = 0
      for (let i = rate / 4; i < rate / 2; i++) loud = Math.max(loud, Math.abs(out[i] - signal[i]))
      for (let i = Math.floor(rate * .8); i < rate; i++) quiet = Math.max(quiet, Math.abs(out[i]))
      reports.push({ id, rate, state, gate: chain.gate?.read().state, loud, quiet })
      chain.close()
    }
    return reports
  })
  console.log('Gate browser renders', JSON.stringify(reports))
  for (const r of reports) {
    const label = JSON.stringify(r)
    assert.ok(r.loud < 1e-5, label)
    if (r.state && r.state !== 'low volume') assert.ok(Math.abs(r.quiet - .003) < 1e-5, label)
    else {
      assert.equal(r.gate, 'active', label)
      assert.ok(r.quiet < 1e-5, label)
    }
  }
}
