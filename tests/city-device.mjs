import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

async function renderCity(page) {
  const results = await page.evaluate(async () => {
    const { defaults, audioNodes, createVoiceRack, voiceBuilders } = window.model
    const rate = 24000
    const quiet = { audioCityTraffic: 0, audioCitySkyline: 0, audioCityChords: 0, audioCitySirens: 0 }
    let reference
    async function sound(length, patch = {}, compare = false) {
      const ctx = new OfflineAudioContext(2, rate * length, rate)
      const rack = createVoiceRack(audioNodes(ctx), { City: ctx.destination }, { City: voiceBuilders().City })
      const s = { ...defaults, audioCity: 80, ...patch }
      const start = performance.now()
      rack.update(s, 0)
      for (let now = 0; now < length; now += 0.04) rack.schedule(s, now, now + 0.14)
      const suspended = ctx.suspend(6.53)
      const render = ctx.startRendering()
      await suspended
      const frame = rack.read('City')
      const finish = ctx.suspend(length - 0.5)
      await ctx.resume()
      await finish
      rack.silence()
      if (rack.read('City')) throw new Error('2815 active after silence')
      rack.close()
      await ctx.resume()
      const buffer = await render
      const ms = performance.now() - start
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
      const seconds = []
      let rms = 0, peak = 0, side = 0, tilt = 0, silence = 0, first = -1, second = 0, difference = 0
      for (let i = 0; i < buffer.length; i++) {
        const power = (left[i] ** 2 + right[i] ** 2) / 2
        if (first < 0 && power > 1e-8) first = i / rate
        rms += power
        second += power
        const maximum = Math.max(Math.abs(left[i]), Math.abs(right[i]))
        peak = Math.max(peak, maximum)
        if (i >= buffer.length - rate * 0.25) silence = Math.max(silence, maximum)
        if (i) tilt += (left[i] - left[i - 1]) ** 2
        side += (left[i] - right[i]) ** 2
        if (i % rate === rate - 1) {
          seconds.push(+Math.sqrt(second / rate).toFixed(5))
          second = 0
        }
        if (compare && reference) difference = Math.max(difference, Math.abs(left[i] - reference[i]))
      }
      if (compare) reference = left
      return {
        frame,
        ms, peak, difference, rms: Math.sqrt(rms / buffer.length), side: Math.sqrt(side / buffer.length),
        tilt: Math.sqrt(tilt / buffer.length), first, silence, seconds,
      }
    }
    return {
      normal: await sound(70),
      early: await sound(10, {}, true),
      fast: await sound(10, { audioTempo: 181 }, true),
      mono: await sound(8, { audioCityWidth: 0 }),
      zero: await sound(8, { audioCity: 0 }),
      bare: await sound(8, quiet),
      bed: await sound(8, { ...quiet, audioCitySkyline: 87 }),
      siren: await sound(52, { ...quiet, audioCitySirens: 100 }),
      pad: await sound(10, { ...quiet, audioCityChords: 100 }),
      car: await sound(10, { ...quiet, audioCityTraffic: 9, audioCityDistance: 5 }),
      far: await sound(10, { ...quiet, audioCityTraffic: 9, audioCityDistance: 75 }),
      tires: await sound(10, { ...quiet, audioCityTraffic: 10, audioCityEngines: 0 }),
      engines: await sound(10, { ...quiet, audioCityTraffic: 10, audioCitySpray: 0 }),
      extreme: await sound(50, {
        audioCityTraffic: 30, audioCityDistance: 4, audioCitySpeed: 88, audioCitySpray: 100,
        audioCityEngines: 100, audioCitySkyline: 100, audioCityChords: 100, audioCitySirens: 100,
        audioCityDetune: 18, audioCityWidth: 100, audioCityTone: 100, audioCity: 100,
      }),
    }
  })
  const { normal, early, fast, mono, zero, bare, bed, siren, pad, car, far, tires, engines, extreme } = results
  for (const [name, render] of Object.entries(results)) {
    assert.ok(Number.isFinite(render.peak) && render.peak < 0.72, name + ' headroom')
    assert.equal(render.silence, 0, name + ' released cleanly')
  }
  assert.equal(zero.peak, 0)
  assert.equal(bare.peak, 0)
  assert.deepEqual(early.frame, fast.frame)
  assert.ok(fast.difference < 0.00001, 'free timing and deterministic traffic')
  assert.deepEqual(early.frame, normal.frame, 'the display ignores future scheduled cars and notes')
  assert.equal(mono.side, 0)
  assert.ok(normal.side > 0.005 && normal.rms > 0.01)
  assert.ok(normal.seconds.every(power => power > 0.005), 'no dead air during a chord change')
  assert.ok(siren.first > 12 && siren.first < 24 && siren.peak > 0.005 && siren.peak < 0.028)
  assert.ok(siren.seconds.slice(-6).every(power => !power), 'one distant call fades out')
  assert.ok(car.peak > far.peak && car.tilt > far.tilt)
  assert.ok(tires.tilt > engines.tilt && engines.peak > 0.01)
  assert.ok(bed.rms > 0.01 && pad.rms > 0.01 && pad.side > 0.006)
  console.log('2815 · 70 s stereo render', {
    ms: normal.ms, rms: normal.rms, peak: normal.peak, siren: siren.peak, extreme: extreme.peak, change: fast.difference,
  })
  return normal.frame
}

export async function checkCity(page) {
  const frame = await renderCity(page)
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1150, height: 1800 })
  await page.evaluate(frame => {
    const { defaults } = window.model
    const el = document.createElement('sound-studio')
    el.id = 'test-city'
    el.style.cssText = 'position:fixed;z-index:990;inset:0 auto auto 0;width:920px;max-height:100dvh;overflow:auto'
    Object.assign(el, {
      track:'City', settings: { ...defaults, audioRoot: 110, audioPad: 22, audioCity: 0 }, reads: 0,
      enabled: false, paused: true, pins: [], events: [], changes: [],
      audio: { readVoice(id) { if (id === 'City') { el.reads++; return frame } } },
    })
    el.addEventListener('tune', ({detail}) => {
      el.changes.push(detail)
      el.settings = { ...el.settings, ...detail }
    })
    for (const type of ['map-lfo','instrument-note','get-audio','toggle-audio'])
      el.addEventListener(type, ({detail}) => el.events.push([type,detail]))
    document.body.append(el)
  }, frame)
  const host = page.locator('#test-city')
  const device = host.locator('city-studio')
  const button = name => host.getByRole('button', { name, exact: true })
  const value = key => host.evaluate((el, key) => el.settings[key], key)
  const preset = device.getByRole('combobox', { name: '2815 preset' })
  const reads = () => host.evaluate(el => el.reads)
  const idle = async () => {
    await page.waitForTimeout(100)
    const count = await reads()
    await page.waitForTimeout(130)
    assert.equal(await reads(), count)
  }
  try {
    assert.equal(await host.locator('drone-studio').count(), 0)
    assert.equal(await host.evaluate(el => el.changes.length), 0)
    assert.equal(await device.locator('.status').textContent(), 'Audio off or paused')
    await preset.selectOption('Pink underpass')
    assert.ok(await value('audioCity') > 0, 'a chosen sound can be heard')
    assert.equal(await value('audioCityTraffic'), 24)
    const traffic = device.locator('h4').filter({ hasText: 'Passing cars' })
    assert.equal(await traffic.locator('small').textContent(), 'Speed on next car')
    assert.equal(await value('audioPad'), 22)
    const street = device.locator('.street')
    const bounds = await street.boundingBox()
    await page.mouse.move(bounds.x + 260, bounds.y + 130)
    await page.mouse.down()
    await page.mouse.move(bounds.x + 170, bounds.y + 80, { steps: 4 })
    await page.mouse.up()
    assert.ok(await value('audioCityDistance') > 6)
    assert.ok(await value('audioCityTraffic') < 24)
    assert.equal(await preset.inputValue(), '')
    await device.getByRole('slider', { name: 'Level', exact: true }).press('End')
    await preset.selectOption('Vacancy')
    assert.equal(await value('audioCity'), 100)
    assert.equal(await value('audioCityTraffic'), 0)
    assert.equal(await value('audioCityChords'), 83)
    await button('LFO B · Traffic').click()
    await checkSidechain(button('Sidechain · Spray'), 'audioCitySpray')
    assert.deepEqual(await host.evaluate(el => el.events), [
      ['map-lfo', { key: 'audioCityTraffic', bit: 2 }],
    ])
    assert.ok(await host.evaluate(el => el.changes.every(s => Object.keys(s).every(k => k.startsWith('audioCity')))))
    assert.equal(await reads(), 0)
    await preset.selectOption('After closing')
    await host.evaluate(el => {
      el.settings = { ...el.settings, audioCity: 80 }
      el.enabled = true
      el.paused = false
    })
    await device.locator('.notes').filter({ hasText: /A2/ }).waitFor()
    assert.equal(await device.locator('.crossings').textContent(), '1 car')
    await page.mouse.move(1050,120)
    for (const width of [920,850,730,650,610,565,460,390,270,245]) {
      const fit = await host.evaluate(async (el, width) => {
        const { palette, updateWindowStyle } = window.model
        const theme = width === 850 ? 'Windows 95' : 'Polar'
        updateWindowStyle(el.style, { ...el.settings, ...palette(theme), theme })
        el.style.width = width + 'px'
        await new Promise(resolve => requestAnimationFrame(resolve))
        return [el.scrollWidth, el.clientWidth]
      }, width)
      if (width === 920) await device.screenshot({ path: '.cache/city-playing.png' })
      assert.ok(fit[0] <= fit[1] + 1, '2815 fits ' + width)
    }
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await idle()
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixCityMute: 1 } })
    await idle()
    assert.equal(await device.locator('.status').textContent(), '2815 muted')
    await host.evaluate(el => { el.track = 'Drone' })
    assert.ok(await host.locator('drone-studio').isVisible())
    await host.evaluate(el => { el.track = 'City' })
    assert.ok(await device.isVisible())
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
    if (original) await page.setViewportSize(original)
  }
}
