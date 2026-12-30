import assert from 'node:assert/strict'
import { addEffect } from './rack-ui.mjs'

export async function checkGuitarRack(page) {
  const previous = page.viewportSize()
  await page.setViewportSize({ width: 1040, height: 900 })
  await page.evaluate(async () => {
    const { defaults, updateWindowStyle } = window.model
    const el = document.createElement('sound-mixer')
    const settings = { ...defaults, effectChains: { Falls: [] } }
    Object.assign(el, { settings, base: settings, pins: [], track: 'Falls', paused: true })
    el.id = 'guitar-test'
    el.style.cssText = 'position:fixed;inset:0;z-index:1200;background:#141a1e'
    updateWindowStyle(el.style, settings)
    el.addEventListener('tune', e => { el.settings = el.base = { ...el.settings, ...e.detail } })
    document.body.append(el)
    await el.updateComplete
  })
  const mixer = page.locator('#guitar-test')
  try {
    await addEffect(mixer, 'GuitarRig')
    const order = () => mixer.evaluate(el => el.settings.effectChains.Falls)
    assert.deepEqual(await order(), ['Pedal', 'Amp', 'Cabinet'])
    for (const [id, label, control, key, expected] of [
      ['Pedal', 'Switchback', 'Fuzz', 'PedalType', 2],
      ['Amp', 'Hot iron', '12AU7', 'AmpValve', 1],
      ['Cabinet', 'Back wall', 'Off axis', 'CabPosition', 1],
    ]) {
      const face = mixer.locator(`rack-device[data-device="${id}"] guitar-device`)
      await face.getByRole('combobox', { name: `${id} preset`, exact: true }).selectOption({ label })
      const read = field => face.evaluate((el, k) => el.settings[`audioFxFalls${k}`], field)
      assert.notEqual(await read(key), expected)
      const button = face.getByRole('button', { name: control, exact: true })
      await button.click()
      assert.equal(await read(key), expected)
      assert.equal(await button.getAttribute('aria-pressed'), 'true')
      const power = face.getByRole('switch', { name: id, exact: true })
      await power.click()
      assert.equal(await read(`${id === 'Cabinet' ? 'Cab' : id}Bypass`), 1)
      await power.press('Space')
    }
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 844 })
      const fits = await mixer.locator('rack-device guitar-device').evaluateAll(els =>
        els.map(el => el.clientWidth > 0 && el.scrollWidth <= el.clientWidth + 1))
      assert.deepEqual(fits, [true, true, true])
    }
    await mixer.getByRole('button', { name: 'Remove Amp', exact: true }).click()
    assert.deepEqual(await order(), ['Pedal', 'Cabinet'])
    await addEffect(mixer, 'Amp')
    assert.deepEqual(await order(), ['Pedal', 'Cabinet', 'Amp'])
    assert.equal(await mixer.evaluate(el => el.settings.audioFxFallsAmpValve), 1)
  } finally {
    await mixer.evaluate(el => el.remove())
    if (previous) await page.setViewportSize(previous)
  }

  const results = await page.evaluate(async () => {
    const { createInsert, defaults, deviceKeys } = window.model
    const rows = []
    for (const id of ['Falls', 'TapeA', 'TapeB', 'Master']) {
      const rate = 48000, ctx = new OfflineAudioContext(2, rate / 4, rate)
      const src = ctx.createBufferSource(), keys = deviceKeys(id)
      src.buffer = ctx.createBuffer(2, rate / 8, rate)
      for (const ear of [0, 1]) {
        const data = src.buffer.getChannelData(ear)
        for (let i = 0; i < data.length; i++) data[i] = .16 * Math.sin(2 * Math.PI * (277 + 180 * ear) * i / rate)
      }
      const rack = createInsert(id, src, ctx.destination)
      const order = ['Pedal', 'Amp', 'Cabinet']
      const s = { ...defaults, effectChains: { [id]: order }, [keys.audioCabMono]: 1 }
      try {
        if (id === 'Master') rack.updateMaster(s, order)
        else rack.update(s, 0)
        await rack.ready
        src.start()
        const pcm = await ctx.startRendering()
        const left = pcm.getChannelData(0), right = pcm.getChannelData(1)
        const peak = a => a.reduce((p, x) => Math.max(p, Math.abs(x)), 0)
        rows.push({ id, peak: peak(left), difference: peak(left.slice(2400).map((v, i) => v - right[i + 2400])) })
      } finally {
        rack.close()
      }
    }
    return rows
  })
  for (const row of results) {
    assert.ok(row.peak > .001 && row.peak < 2 && row.difference < .00001, JSON.stringify(row))
  }
  console.log('Guitar rig controls, preset recall, reinsertion and stereo to mono rendering', JSON.stringify(results))
}
