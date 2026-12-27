import assert from 'node:assert/strict'

export async function checkHole(page) {
  const size = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 1800 })
  const bench = page.locator('#hole-test')
  await page.evaluate(() => {
    const { defaults } = window.model
    const host = document.createElement('div')
    host.id = 'hole-test'
    host.style.cssText = 'position:fixed;inset:0;overflow:auto;z-index:1000;padding:8px;background:#131521;color:white'
    const panel = document.createElement('blkhole-device')
    panel.track = 'Master'
    panel.pins = []
    const air = Object.assign(new EventTarget(), { active: false, sound: true })
    panel.testAir = air
    panel.addEventListener('get-broadcast', event => event.detail(air))
    panel.style.width = '890px'
    const tune = patch => { panel.settings = panel.base = { ...panel.base, ...patch } }
    panel.addEventListener('tune', e => tune(e.detail))
    tune({ ...defaults, audioFxMasterHoleMix: 44, effectChains: { Master: ['BLKH0LE'] } })
    host.append(panel)
    document.body.append(host)
  })
  const face = bench.locator('blkhole-device')
  try {
    const read = key => face.evaluate((el, key) => el.settings[key], key)
    await face.locator('canvas').waitFor()
    assert.equal(await face.locator('flow-slider').count(), 15)
    assert.equal(await face.locator('button[data-bit]').count(), 95)
    assert.equal(await face.getByRole('button', { name: /^Excite / }).count(), 5)
    assert.ok(await face.getByRole('button', { name: /^Excite / }).first().isDisabled())
    await face.getByRole('combobox', { name: 'BLKH0LE preset' }).selectOption({ label: 'Last transmission' })
    assert.equal(await read('audioFxMasterHoleDecay'), 240)
    assert.equal(await read('audioFxMasterHolePre'), 12000)
    assert.equal(await read('audioFxMasterHoleMix'), 44)
    assert.equal(await read('audioFxFallsHoleDecay'), 46)
    const vintage = face.getByRole('combobox', { name: 'Vintage emulation', exact: true })
    await vintage.click()
    await vintage.press('End')
    const preview = face.locator('face-picker app-preview .screen[inert]')
    await preview.getByText('Space · Swell', { exact: true }).waitFor({ state: 'attached' })
    assert.equal(await read('audioFxMasterHoleModel'), 0, 'browsing cannot change the network')
    await vintage.press('Escape')
    assert.equal(await vintage.getAttribute('aria-expanded'), 'false')
    await vintage.click()
    await face.getByRole('option', { name: 'H8000 · Wide orbit', exact: true }).click()
    assert.equal(await read('audioFxMasterHoleModel'), 2)
    assert.equal(await read('audioFxFallsHoleModel'), 0)
    assert.equal(await read('audioFxMasterHolePre'), 12000)
    const button = face.getByRole('button', { name: 'Freeze', exact: true })
    await button.click()
    assert.equal(await read('audioFxMasterHoleHold'), 1)
    const infinite = face.getByRole('button', { name: 'Infinite', exact: true })
    await infinite.press('Space')
    await face.getByRole('combobox', { name: 'BLKH0LE preset' }).selectOption({ label: 'Tidal reversal' })
    assert.equal(await read('audioFxMasterHoleInfinite'), 1)
    assert.equal(await read('audioFxFallsHoleInfinite'), 0)
    assert.equal(await read('audioFxMasterHoleHold'), 1)
    assert.equal(await read('audioFxMasterHoleMix'), 44)
    assert.match(await face.locator('.wait').innerText(), /Freeze · input closed/)
    await button.click()
    assert.equal(await read('audioFxMasterHoleHold'), 0)
    assert.match(await face.locator('.wait').innerText(), /Infinite.*\n.*Inverse swell/)
    assert.ok(await read('audioFxMasterHoleGravity') < 0)
    assert.ok(await read('audioFxFallsHoleGravity') > 0)
    await infinite.click()
    assert.equal(await read('audioFxMasterHoleInfinite'), 0)
    await face.evaluate(el => {
      el.settings = { ...el.base, audioFxMasterHoleHold: 1, audioFxMasterHoleInfinite: 1 }
    })
    assert.equal(await button.getAttribute('aria-pressed'), 'false')
    assert.equal(await infinite.getAttribute('aria-pressed'), 'false')
    assert.match(await face.locator('.wait').innerText(), /Freeze · input closed/)
    await button.click()
    assert.equal(await read('audioFxMasterHoleHold'), 1, 'freeze toggles the saved state')
    await button.click()
    for (const [name, field] of [['Gravity', 'Gravity'], ['Size', 'Size'], ['Mod depth', 'Depth'],
      ['Mod rate', 'Rate'], ['Low cut', 'Cut']]) {
      const key = 'audioFxMasterHole' + field
      const before = await read(key)
      await face.getByRole('slider', { name, exact: true }).press('ArrowLeft')
      assert.ok(await read(key) < before, name)
    }
    await face.getByRole('switch', { name: 'BLKH0LE' }).click()
    assert.equal(await read('audioFxMasterHoleBypass'), 1)
    await face.getByRole('switch', { name: 'BLKH0LE' }).click()
    await face.getByRole('combobox', { name: 'BLKH0LE preset' }).selectOption({ label: 'Photon ring' })
    const lens = face.getByRole('group', { name: 'BLKH0LE singularity' })
    await lens.press('ArrowRight')
    await lens.press('ArrowUp')
    assert.equal(await read('audioFxMasterHoleDecay'), 47)
    assert.equal(await read('audioFxMasterHoleMix'), 49)
    const box = await lens.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x - 55, y + 17, { steps: 6 })
    await page.mouse.up()
    assert.ok(await read('audioFxMasterHoleDecay') < 40)
    assert.ok(await read('audioFxMasterHoleMix') < 40)
    assert.equal(await read('audioFxFallsHoleDecay'), 46)
    await face.getByRole('combobox', { name: 'BLKH0LE preset' }).selectOption({ label: 'Aurora' })
    await page.mouse.move(1, 1)
    const widths = []
    for (const width of [890, 650, 480, 360, 295, 245]) {
      const report = await face.evaluate(async (el, width) => {
        el.style.width = width + 'px'
        await new Promise(requestAnimationFrame)
        const r = el.getBoundingClientRect()
        const clipped = [...el.shadowRoot.querySelectorAll('button, flow-slider, canvas, device-strip')].filter(node => {
          const b = node.getBoundingClientRect()
          return b.left < r.left - 1 || b.right > r.right + 1
        })
        return { width, height: Math.ceil(r.height), overflow: el.scrollWidth - el.clientWidth, clipped: clipped.length }
      }, width)
      widths.push(report)
      assert.ok(report.overflow <= 1 && !report.clipped, JSON.stringify(report))
      if (width === 890 || width === 360) await face.screenshot({ path: '.cache/blkhole-' + width + '.png' })
    }
    console.log('BLKH0LE layouts', widths)
    await checkLive(face, page)
  } finally {
    await bench.evaluate(el => el.remove())
    await page.setViewportSize(size)
  }
  const reports = await page.evaluate(async () => {
    const { defaults, createInsert } = window.model
    const reports = []
    for (const [id, rate, mode] of [
      ['Master', 48000, 'tail'], ['Birds', 44100, 'tail'], ['TapeA', 32000, 'tail'], ['TapeB', 96000, 'tail'],
      ['Master', 48000, 'bypass'], ['Master', 48000, 'muted'], ['Master', 48000, 'strike'],
      ['Master', 48000, 'quiet'], ['Master', 48000, 'absent'], ['Master', 48000, 'move'],
      ['Master', 48000, 'reverse'], ['Master', 48000, 'noWorklet'],
    ]) {
      const length = mode === 'tail' ? 6 : 1
      const ctx = new OfflineAudioContext(2, length * rate, rate)
      const source = ctx.createBufferSource()
      const input = ctx.createBuffer(2, rate, rate)
      source.buffer = input
      if (!['strike', 'muted', 'quiet'].includes(mode)) input.getChannelData(0)[0] = .3
      if (mode === 'noWorklet') Object.defineProperty(ctx, 'audioWorklet', { value: undefined })
      const chain = createInsert(id, source, ctx.destination)
      const prefix = 'audioFx' + id + 'Hole'
      const order = mode === 'absent' ? [] : mode === 'reverse' ? ['Reverb', 'BLKH0LE'] : ['BLKH0LE']
      const s = { ...defaults, effectChains: { [id]: order }, audioFxMasterReverbMix: 18,
        [prefix + 'Mix']: 100, [prefix + 'Light']: 100, [prefix + 'Decay']: 96,
        [prefix + 'Pre']: mode === 'tail' ? 530 : 0, [prefix + 'Bypass']: +(mode === 'bypass'),
        audioLevel: mode === 'muted' ? 0 : mode === 'quiet' ? 5.5 : 55 }
      chain.update(s)
      await chain.ready
      const state = chain.hole?.read().state ?? 'absent'
      const playable = ['strike', 'muted', 'quiet'].includes(mode) && chain.hole?.excite(7)
      const t = performance.now()
      if (mode === 'move' || mode === 'reverse') ctx.suspend(.27).then(async () => {
        const next = mode === 'reverse' ? ['BLKH0LE', 'Reverb'] : ['EQ', 'BLKH0LE']
        chain.update({ ...s, effectChains: { [id]: next } })
        await chain.ready
        await ctx.resume()
      })
      source.start()
      const out = await ctx.startRendering()
      const elapsed = performance.now() - t
      const left = out.getChannelData(0), right = out.getChannelData(1)
      let first = -1, peak = 0, tail = 0, stereo = 0
      for (let i = 0; i < left.length; i++) {
        const value = Math.max(Math.abs(left[i]), Math.abs(right[i]))
        peak = Math.max(peak, value)
        if (first < 0 && value > 1e-8) first = i
        if (i > left.length - rate * .4) tail += value * value
        stereo += (left[i] - right[i]) ** 2
      }
      reports.push({ id, rate, mode, state, playable, peak, first, stereo, tail, msPerSecond: elapsed / length })
      chain.close()
    }
    return reports
  })
  console.log('BLKH0LE browser renders', reports)
  for (const r of reports) {
    const label = JSON.stringify(r)
    if (['bypass', 'absent', 'noWorklet'].includes(r.mode)) {
      assert.ok(Math.abs(r.peak - .3) < 1e-5 && r.first === 0 && r.tail === 0, label)
      assert.equal(r.state, r.mode === 'absent' ? 'absent' : r.mode === 'noWorklet' ? 'unavailable' : 'idle')
    } else if (r.mode === 'muted') {
      assert.equal(r.playable, false)
      assert.equal(r.peak, 0)
    } else {
      assert.equal(r.state, 'active', label)
      assert.ok(r.peak > 0 && r.peak < 1 && r.tail > 1e-11 && r.stereo > 1e-8, label)
      if (r.mode === 'tail') assert.ok(Math.abs(r.first - r.rate * .53) <= 1, label)
      if (r.mode === 'strike') assert.equal(r.playable, true)
      if (r.mode === 'quiet') assert.ok(r.peak < .2 * reports.find(t => t.mode === 'strike').peak)
    }
  }
}

// A real running worklet with a silent final sink. The component reads
// only its own insert. Neither browsing nor a disabled pad starts audio.
async function checkLive(face, page) {
  await face.evaluate(async el => {
    const { createInsert } = window.model
    const ctx = new AudioContext()
    const sink = ctx.createGain()
    sink.gain.value = 0
    sink.connect(ctx.destination)
    const input = ctx.createGain()
    const rack = createInsert('Master', input, sink)
    const controller = { hole: id => id === 'Master' ? rack.hole : undefined }
    el.audio = controller
    el.style.width = '890px'
    el.liveTest = { ctx, rack }
    await ctx.resume()
    rack.update(el.settings)
    await rack.ready
    el.running = true
    el.addEventListener('tune', () => rack.update(el.settings))
  })
  try {
    const pad = face.getByRole('button', { name: /^Excite / }).first()
    const infinite = face.getByRole('button', { name: 'Infinite', exact: true })
    await infinite.click()
    assert.ok(await pad.isEnabled())
    assert.match(await face.locator('.wait').innerText(), /Infinite · input open/)
    await pad.click({ timeout: 5000 })
    await page.waitForFunction(() => {
      const panel = document.querySelector('#hole-test blkhole-device')
      return panel.liveTest.rack.hole.read().values[0] > .00001
    }, null, { timeout: 5000 })
    const check = await face.evaluate(async el => {
      const canvas = el.shadowRoot.querySelector('hole-lens').shadowRoot.querySelector('canvas')
      const first = canvas.toDataURL()
      await new Promise(resolve => setTimeout(resolve, 160))
      return { changed: first !== canvas.toDataURL(), same: canvas === el.shadowRoot.querySelector('hole-lens').shadowRoot.querySelector('canvas') }
    })
    assert.deepEqual(check, { changed: true, same: true })
    const pedal = face.getByRole('button', { name: 'Hold', exact: true })
    await pedal.focus()
    await page.keyboard.down('Enter')
    assert.equal(await pedal.getAttribute('aria-pressed'), 'true')
    await page.keyboard.press('Escape')
    assert.equal(await pedal.getAttribute('aria-pressed'), 'false')
    assert.ok(await pad.isEnabled())
    await page.keyboard.up('Enter')
    await page.keyboard.down('Space')
    assert.equal(await face.evaluate(el => el.liveTest.rack.hole.excite(0)), false)
    assert.equal(await face.evaluate(el => el.settings.audioFxMasterHoleHold), 0)
    await page.keyboard.up('Space')
    assert.ok(await pad.isEnabled())
    await pedal.hover()
    await page.mouse.down()
    assert.ok(await pad.isDisabled())
    await page.mouse.move(0, 0)
    await page.mouse.up()
    assert.ok(await pad.isEnabled())
    // Disabling a live pedal must let go before another key reaches it.
    await pedal.focus()
    await page.keyboard.down('Space')
    await face.evaluate(async el => { el.running = false; await el.updateComplete })
    assert.ok(await pedal.isDisabled())
    assert.equal(await pedal.getAttribute('aria-pressed'), 'false')
    await page.keyboard.up('Space')
    await face.evaluate(el => { el.running = true })
    await page.waitForFunction(() => document.querySelector('#hole-test blkhole-device').shadowRoot
      .querySelector('performance-pad').shadowRoot.querySelector('button').disabled === false)
    const hold = face.getByRole('button', { name: 'Freeze', exact: true })
    await hold.click()
    assert.ok(await pad.isDisabled())
    assert.equal(await face.evaluate(el => el.liveTest.rack.hole.excite(0)), false)
    await hold.click()
    assert.ok(await pad.isEnabled())
    assert.equal(await infinite.getAttribute('aria-pressed'), 'true')
    await pad.press('Enter')

    // The shared processor is still live when only the speaker fader
    // reaches zero. Changes to ON AIR need no further instrument edit.
    const route = patch => face.evaluate(async (el, patch) => {
      Object.assign(el.testAir, patch).dispatchEvent(new Event('change'))
      await el.updateComplete
    }, patch)
    await route({ active: true, streamLevel: 45, speakersMuted: true })
    assert.equal(await face.locator('.notes span').innerText(), 'Stream only')
    await route({ speakersMuted: false })
    assert.equal(await face.locator('.notes span').innerText(), 'Play a note')
    await face.evaluate(async el => {
      el.settings = { ...el.settings, audioLevel: 0 }
      await el.updateComplete
    })
    assert.ok(await pad.isEnabled())
    assert.equal(await face.locator('.notes span').innerText(), 'Stream only')
    assert.match(await pad.getAttribute('aria-description'), /stream only/)
    for (const patch of [{ sound: false }, { sound: true, streamLevel: 0 }, { active: false, streamLevel: 45 }]) {
      await route(patch)
      assert.ok(await pad.isDisabled())
    }
    await route({ active: true })
    await face.getByText('Stream only', { exact: true }).waitFor()
    assert.ok(await pad.isEnabled())
    await route({ streamLevel: undefined })
    assert.ok(await pad.isDisabled())
    const released = await face.evaluate(async el => {
      const { rack } = el.liveTest
      rack.update({ ...el.settings, audioLevel: 0 })
      const muted = !rack.hole.excite(0)
      await new Promise(resolve => setTimeout(resolve, 350))
      return { muted, state: rack.hole.read().state }
    })
    assert.deepEqual(released, { muted: true, state: 'idle' })
  } finally {
    await face.evaluate(async el => {
      el.running = false
      el.liveTest.rack.close()
      await el.liveTest.ctx.close()
    })
  }
}
