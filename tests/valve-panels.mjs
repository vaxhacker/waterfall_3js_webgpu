import assert from 'node:assert/strict'

// Read the active Master graph at a silent destination. The smallest layout
// and the normal size use the same Lit bank, with no simulated meter values.
const panels = [
  ['tape-studio', 'Tape', 2, { TapeRecordValve: 1, TapePlayValve: 2, TapeTubePre: 24, TapeTubePost: 13, TapeStock: 1 }],
  ['converter-device', 'Converter', 2, { ConverterBank: 1, ConverterValve: 1, ConverterGrid: 24, ConverterSockets: 2 }],
  ['color-device', 'TURBULENCE', 1, { FlightBank: 1, FlightValve: 2, FlightGrid: 24 }],
  ['audiowarmer-device', 'AUDIOWARMER', 1, { WarmValve: 1, WarmGrid: 24 }],
  ['space-device', 'SPACEDUB', 2, {
    DubModel: 2, EchoMode: 0, EchoRecordValve: 1, EchoTubePre: 24, EchoPlayValve: 2, EchoTubePost: 13,
  }],
  ['reverb-device', 'Reverb', 1, { TankModel: 2, TankBlend: 100, TankValve: 1, TankGrid: 24, Area: 0 }],
]

export async function checkValvePanels(page) {
  const previous = page.viewportSize()
  await page.setViewportSize({ width: 1110, height: 820 })
  await page.evaluate(async () => {
    const { defaults, createInsert, deviceKeys } = window.model
    const ctx = new AudioContext({ sampleRate: 48000, sinkId: { type: 'none' } })
    await ctx.resume()
    const tone = ctx.createOscillator(), input = ctx.createGain(), silent = ctx.createGain()
    tone.frequency.value = 370
    input.gain.value = .48
    silent.gain.value = 0
    tone.connect(input)
    silent.connect(ctx.destination)
    tone.start()
    const host = document.createElement('main')
    host.id = 'valve-test'
    host.style.cssText = 'position:fixed;inset:0;overflow:auto;z-index:1000;padding:8px;background:#272526'
    const track = 'Master', keys = deviceKeys(track)
    let rack
    const audio = {
      sampleRate: ctx.sampleRate,
      get converter() { return rack.converter },
      tapeMeter: id => id === 'Tape' ? rack.tape : undefined,
      flight: id => id === track ? rack.flight : undefined,
      warmth: id => id === track ? rack.warmth : undefined,
      dub: id => id === track ? rack.dub : undefined,
      roomValves: id => id === track ? rack.roomValves : undefined,
    }
    host.addEventListener('get-rack-audio', e => e.detail(() => audio))
    document.body.append(host)
    host.show = async ([tag, effect, , patch]) => {
      host.replaceChildren()
      rack?.close()
      rack = createInsert(track, input, silent)
      const name = { TURBULENCE: 'Flight', AUDIOWARMER: 'Warm', SPACEDUB: 'Dub' }[effect] ?? effect
      const settings = { ...defaults, audioLevel: 46, effectChains: { Master: [effect] } }
      for (const [field, value] of Object.entries({ ...patch, [name + 'Mix']: 100, [name + 'Bypass']: 0 })) {
        const port = keys['audio' + field]
        if (!port) throw Error('No address for ' + field)
        settings[port] = value
      }
      rack.updateMaster(settings, [effect], false, undefined, 1)
      await rack.ready
      const face = document.createElement(tag)
      Object.assign(face, { track, effect, settings, pins: [], running: true, enabled: true })
      if (effect === 'Reverb') face.authored = settings
      else face.base = settings
      face.style.width = '928px'
      host.append(face)
      await face.updateComplete
    }
    host.close = () => {
      host.remove()
      rack?.close()
      tone.stop()
      return ctx.close()
    }
  })
  const host = page.locator('#valve-test')
  try {
    for (const panel of panels) {
      const [tag, effect, count] = panel
      await host.evaluate((el, data) => el.show(data), panel)
      const face = host.locator(tag)
      const sockets = face.locator('valve-sockets')
      await sockets.scrollIntoViewIfNeeded()
      await sockets.locator('.socket[data-live]').nth(count - 1).waitFor({ timeout: 5000 })
      const tips = await sockets.locator('.socket').evaluateAll(rows => rows.map(row => [row.innerText, row.dataset.tip]))
      for (const [text, tip] of tips) {
        assert.match(text, /12A[XU]7.*B\+ 2\d\d\.\d V.*Grid \d+\.\d\d mA/s, effect)
        assert.match(tip, /idle.*120 ms/)
      }
      const tubes = sockets.locator('valve-tube button')
      assert.equal(await tubes.count(), count)
      for (let i = 0; i < count; i++) {
        await tubes.nth(i).click()
        const model = face.locator('face-picker[data-valve] [role=combobox][aria-expanded=true]')
        await model.waitFor()
        const selected = await model.evaluate(button => button.getRootNode().host.value)
        const alternate = effect === 'TURBULENCE' || (i === 1 && effect !== 'Converter')
        assert.equal(selected, alternate ? '12AU7' : '12AX7')
        await model.press('Escape')
      }
      for (const width of [300, 375, 640, 928]) {
        await face.evaluate((el, w) => { el.style.width = w + 'px' }, width)
        await sockets.scrollIntoViewIfNeeded()
        assert.equal(await sockets.evaluate(el => el.scrollWidth <= el.clientWidth + 1), true, effect + ' at ' + width)
      }
      await face.evaluate(el => { el.running = el.enabled = false })
      await sockets.locator('.socket').filter({ hasText: 'Idle' }).nth(count - 1).waitFor()
      assert.equal(await sockets.locator('[data-live]').count(), 0)
    }
  } finally {
    await host.evaluate(el => el.close())
    await page.setViewportSize(previous)
  }
  console.log('Valve displays followed six Master inserts through 24 layouts and returned to idle.')
}
