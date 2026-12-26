import { openSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// A mapping should sound exactly like a single hand attack at the same
// velocity, even when the detector stays high for several control frames.
export async function checkStrikeInputs(page) {
  const results = await page.evaluate(async () => {
    const { audioNodes, createVoiceRack, defaults, modulate } = window.model
    const rate = 48000
    async function take(id, note, mode) {
      const ctx = new OfflineAudioContext(2, rate / 2, rate)
      const rack = createVoiceRack(audioNodes(ctx), { [id]: ctx.destination })
      const key = `audio${id}Strike`
      const s = {
        ...defaults, [`audio${id}`]: 60,
        audioDidgeridooAccents: 0, audioSteelHits: 0, audioSankyokuKotoPulses: 0,
        audioSteelNote: 18, audioSankyokuString: 7,
        routes: mode === 'SC' ? { [key]: 16 } : mode === 'LFO' ? { [key]: 1 } : {},
        shapeA: 'Square', phaseA: 324, rateA: 1, depthA: 50,
      }
      try {
        rack.update(modulate(s, 0, 0), 0)
        const steps = [0.1, 0.15, 0.25, 0.35].map(time => ctx.suspend(time))
        const result = ctx.startRendering()
        for (const step of steps) {
          await step
          const t = ctx.currentTime
          rack.update(modulate(s, t, 0.5), t)
          if (mode === 'hand' && step === steps[0]) rack.play(id, note, 0.84)
          await ctx.resume()
        }
        const output = await result
        return [output.getChannelData(0), output.getChannelData(1)]
      } finally {
        rack.close()
      }
    }
    const rows = []
    for (const [id, note] of [['Didgeridoo', 0], ['Steel', 18], ['Sankyoku', 6]]) {
      const bed = await take(id, note, 'off')
      const hand = await take(id, note, 'hand')
      for (const source of ['SC', 'LFO']) {
        const hit = await take(id, note, source)
        let error = 0, change = 0, first = rate, peak = 0
        for (const [ear, samples] of hit.entries()) {
          for (const [i, sample] of samples.entries()) {
            const delta = sample - bed[ear][i]
            if (Math.abs(delta) > 1e-4) first = Math.min(first, i)
            peak = Math.max(peak, Math.abs(sample))
            error = Math.max(error, Math.abs(sample - hand[ear][i]))
            change += delta * delta
          }
        }
        rows.push({ id, source, onset: first / rate, peak, rms: Math.sqrt(change / rate), error })
      }
    }
    return rows
  })
  for (const row of results) {
    assert.ok(row.onset >= 0.1 && row.onset < 0.125 && row.rms > 0.001, JSON.stringify(row))
    assert.ok(row.peak < 1 && row.error < 1e-4, JSON.stringify(row))
  }

  for (const [id, tag, pitch, target, value] of [
    ['Steel', 'steel-pan', 'audioSteelNote', '[data-note="18"]', 18],
    ['Sankyoku', 'sankyoku-studio', 'audioSankyokuString', '[data-string="6"]', 7],
    ['Didgeridoo', 'wind-drone'],
  ]) {
    const key = `audio${id}Strike`
    await page.evaluate(tag => {
      const el = document.createElement(tag)
      el.id = 'strike-test'
      el.settings = { ...window.model.defaults }
      el.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:500;width:min(900px,100vw)'
      el.pins = []
      el.running = false
      el.events = []
      el.addEventListener('tune', ({ detail }) => { el.settings = { ...el.settings, ...detail } })
      for (const type of ['map-lfo', 'route-amount']) el.addEventListener(type, ({ detail }) => {
        el.settings = { ...el.settings, ...window.model.editMapping(el.settings, { amount: 1, ...detail }) }
      })
      for (const type of ['instrument-note', 'toggle-audio', 'get-audio'])
        el.addEventListener(type, () => el.events.push(type))
      document.body.append(el)
    }, tag)
    const host = page.locator('#strike-test')
    try {
      const keys = await page.evaluate(id => window.model.instruments[id.toLowerCase()].keys, id)
      assert.ok(keys.includes(key) && (!pitch || keys.includes(pitch)))
      assert.ok(await host.evaluate((el, key) => window.model.revealSetting(el, key), key))
      const socket = host.locator(`[data-setting="${key}"] button[data-bit="16"]`)
      assert.ok(await socket.evaluate(el => el.matches(':focus')))
      const panel = await openSidechain(socket, key, 'Enter')
      assert.equal(await socket.getAttribute('aria-pressed'), 'false')
      await panel.getByRole('button', { name: 'Trigger', exact: true }).click()
      await panel.locator('button[data-lane="12"]').click()
      const amount = panel.locator('route-amount').getByRole('slider')
      await amount.press('End')
      assert.equal(await socket.getAttribute('aria-pressed'), 'true')
      assert.equal(await host.evaluate((el, key) => el.settings.routeAmounts[key][16], key), 1)
      await amount.press('Escape')
      await panel.waitFor({ state: 'hidden' })
      assert.equal(await host.evaluate((el, key) => el.settings.chainLanes[key], key), 12)
      if (pitch) {
        await host.locator(target).press('Enter')
        assert.equal(await host.evaluate((el, pitch) => el.settings[pitch], pitch), value)
        assert.equal(await host.locator(target).getAttribute('aria-current'), 'true')
        assert.ok(await host.evaluate((el, key) => window.model.revealSetting(el, key), pitch))
      }
      assert.deepEqual(await host.evaluate((el, id) => [el.settings[`audio${id}`], el.events], id), [0, []])
      const moves = await host.evaluate(async (el, key) => {
        el.base = el.settings
        const socket = el.shadowRoot.querySelector(`[data-setting="${key}"] parameter-routes`)
        for (const width of [245, 390, 900]) {
          el.style.width = `${width}px`
          const x = socket.getBoundingClientRect().x
          el.settings = window.model.modulate(el.base, 1, 0.11766)
          await el.updateComplete
          if (Math.abs(x - socket.getBoundingClientRect().x) > 0.1 || el.scrollWidth > width + 1) return width
          el.settings = el.base
          await el.updateComplete
        }
        return false
      }, key)
      assert.equal(moves, false)
    } finally {
      await host.evaluate(el => el.remove())
    }
  }
  console.log('Strike inputs, maximum error against manual attacks', Math.max(...results.map(r => r.error)))
}
