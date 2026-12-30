import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// Exercise the real browser graph. Only offline nodes connect to this
// destination, with separate channels for dry, room and a sibling source.
async function checkDroneAudio(page) {
  const report = await page.evaluate(async () => {
    const { audioNodes, createDidgeridoo, createMixer, defaults } = window.model
    const base = { ...defaults, audioDidgeridoo: 100 }
    const check = (ok, message) => {
      if (!ok) throw new Error(`Didgeridoo · ${message}`)
    }
    const rms = (y) => Math.sqrt(y.reduce((sum, x) => sum + x * x, 0) / y.length)
    const peak = (y) => y.reduce((max, x) => Math.max(max, Math.abs(x)), 0)
    const diff = (a, b) => rms(a.map((x, i) => x - b[i]))
    let wall = 0, rendered = 0, crest = 0
    async function render(patch = {}, rate = 48000) {
      const s = { ...base, ...patch }
      const start = performance.now()
      const ctx = new OfflineAudioContext(2, rate * 1.5, rate)
      const voice = createDidgeridoo(audioNodes(ctx), ctx.destination)
      voice.update(s, 0)
      const dt = 15 / s.audioTempo
      for (let i = 0; i * dt < 1.5; i++) {
        voice.pulse(s, i, dt * (i + (i % 2) * s.audioSwing / 100), dt)
      }
      const result = await ctx.startRendering()
      wall += performance.now() - start
      rendered += result.duration
      voice.close()
      const y = result.getChannelData(0)
      crest = Math.max(crest, peak(y))
      check(crest <= 0.301, 'nonfinite or unbounded output')
      check(diff(y, result.getChannelData(1)) < 1e-6, 'centred source')
      return y
    }
    const normal = await render()
    check(rms(normal) > 0.04 && rms(normal) < 0.2, 'level alone starts the voice')
    check(diff(normal, await render()) < 0.0005, 'repeatable timbre')
    check(!peak(await render({ audioDidgeridoo: 0 })), 'zero level')
    const max = { Tune: 7, Vowel: 100, Breath: 100, Lips: 100, Bore: 100, Voice: 100, Circle: 100, Accents: 100, Pulses: 16 }
    const high = { audioRoot: 199, audioTempo: 200, audioSwing: 50 }
    const low = { audioRoot: 100, audioTempo: 40 }
    for (const [dial, value] of Object.entries(max)) {
      const field = `audioDidgeridoo${dial}`
      high[field] = value
      low[field] = dial === 'Tune' ? -7 : dial === 'Pulses' ? 1 : 0
      check(diff(normal, await render({ [field]: value })) > 0.004, `audible edit to ${dial}`)
    }
    for (const rate of [32000, 44100, 48000, 96000]) {
      check(rms(await render(high, rate)) > 0.04, `high extreme at ${rate}`)
      check(rms(await render(low, rate)) > 0.015, `low extreme at ${rate}`)
    }
    // Inspect one second of the steady note, excluding the initial attack.
    function tone(y, hz) {
      let x = 0, z = 0
      for (let i = 24000; i < 72000; i++) {
        const angle = i * 2 * Math.PI * hz / 48000
        x += y[i] * Math.cos(angle)
        z += y[i] * Math.sin(angle)
      }
      return Math.hypot(x, z) / 24000
    }
    const held = { audioDidgeridooAccents: 0, audioDidgeridooCircle: 0, audioDidgeridooVoice: 0 }
    const oo = await render({ ...held, audioDidgeridooVowel: 0 })
    const ee = await render({ ...held, audioDidgeridooVowel: 100 })
    const growl = await render({ ...held, audioDidgeridooVoice: 100 })
    const fifth = await render({ ...held, audioDidgeridooTune: 7 })
    check(tone(oo, 55) > 0.05 && tone(ee, 55) > 0.05 && tone(fifth, 82.4) > 0.04, 'root and tuning')
    check(tone(oo, 990) > tone(ee, 990) * 1.5 && tone(ee, 2145) > tone(oo, 2145) * 2, 'moving formant')
    check(tone(growl, 82.5) > tone(oo, 82.5) * 3, 'combination tones')
    const steady = await render(held)
    check(diff(steady, await render({ ...held, audioTempo: 192 })) < 0.0005, 'steady drone ignores tempo')
    check(diff(normal, await render({ audioTempo: 192 })) > 0.02, 'automatic motion follows tempo')
    check(diff(normal, await render({ audioSwing: 49 })) > 0.002, 'swing affects odd accents')

    // Two half-strength gestures should share one breath. Compare the
    // indicator during the attack while both envelopes are still rising.
    let single
    for (const [strength, tap] of [[1, false], [.5, true], [1, true]]) {
      const clock = new OfflineAudioContext(2, 24000, 48000)
      const join = clock.createChannelMerger(2)
      join.connect(clock.destination)
      const nodes = audioNodes(clock)
      // Tap the actual pressure modulation in the other channel so the
      // test catches a bounded meter over an unbounded control signal.
      const gain = nodes.gain
      nodes.gain = value => {
        const g = gain(value)
        if (value === 0.29) g.connect(join, 0, 1)
        return g
      }
      const drone = createDidgeridoo(nodes, join)
      const s = { ...base, audioDidgeridooAccents: strength * 100 }
      drone.update(s, 0)
      const hit = clock.suspend(0.2), sample = clock.suspend(0.212)
      const work = clock.startRendering()
      await hit
      drone.pulse(s, 0, clock.currentTime, 0.17)
      if (tap) drone.play(0, strength)
      await clock.resume()
      await sample
      const phase = drone.read().phase
      await clock.resume()
      const pressure = peak((await work).getChannelData(1)) / 0.29
      drone.close()
      check(Math.abs(pressure - phase) < 0.055 && pressure <= 1.0001, 'meter and attack pressure disagree')
      if (!tap) single = { phase, pressure }
      else if (strength === 1) {
        check(phase > 0.98 && phase <= 1, 'full attack')
        check(Math.abs(pressure - single.pressure) < .02 && Math.abs(phase - single.phase) < .055,
          'a downbeat tap shares the pressure of one full attack')
      } else check(phase > 0.68 && phase < 0.76, 'overlapping attacks')
    }

    const rate = 48000
    const ctx = new OfflineAudioContext(3, 2.3 * rate, rate)
    const nodes = audioNodes(ctx)
    const bus = ctx.createChannelMerger(3)
    bus.connect(ctx.destination)
    const direct = nodes.gain(1), room = nodes.gain(1)
    direct.connect(bus, 0, 0)
    room.connect(bus, 0, 1)
    nodes.oscillator(330).connect(nodes.gain(0.025)).connect(bus, 0, 2)
    const mixer = createMixer(nodes, direct, room, bus)
    const voice = createDidgeridoo(nodes, mixer.inputs.Didgeridoo)
    mixer.update(base)
    voice.update(base, 0)
    await mixer.ready
    const changes = [
      [0.2, () => { voice.update({ ...base, ...high }, 0.2); voice.play(0, 1) }],
      [0.22, () => {
        const read = voice.read()
        check(read?.level > 0.01 && read.phase > 0.3, 'live level and manual attack')
      }],
      [0.4, () => mixer.update({ ...base, audioMixDidgeridooMute: 1 })],
      [0.63, () => mixer.update({ ...base, audioMixFallsSolo: 1 })],
      [0.84, () => mixer.update({ ...base, audioMixDidgeridooDry: -60 })],
      [1.06, () => { mixer.update(base); voice.update(defaults, 1.06) }],
      [1.29, () => voice.update(base, 1.29)],
      [1.53, () => { voice.pulse(base, 0, 1.62, 0.1); voice.silence() }],
      [1.77, () => voice.update(base, 1.77)],
      [2, () => { voice.close(); voice.close(); voice.update(base, 2); voice.play(0, 1) }],
    ]
    const pauses = changes.map(([t]) => ctx.suspend(t))
    const recording = ctx.startRendering()
    for (const [i, [, update]] of changes.entries()) {
      await pauses[i]
      update()
      await ctx.resume()
    }
    const result = await recording
    mixer.close()
    const energy = (ear, time) => rms(result.getChannelData(ear).subarray(time * rate, (time + 0.04) * rate))
    for (const ear of [0, 1]) {
      check(peak(result.getChannelData(ear)) < 0.31, 'bounded while crossing extremes')
      for (const when of [0.12, 0.33, 1.45, 1.94]) check(energy(ear, when) > 0.01, `motion and resume at ${when}`)
      for (const when of [0.56, 0.76, 1.23, 1.68, 2.18]) check(energy(ear, when) < 1e-6, `silence at ${when}`)
    }
    check(energy(0, 1) < 1e-6 && energy(1, 1) > 0.01, 'independent room send')
    check(energy(2, 2.18) > 0.01 && !voice.read(), 'only our own sources retire')
    return { rendered, wall: Math.round(wall), peak: crest.toFixed(4), rms: rms(normal).toFixed(4) }
  })
  console.log('Didgeridoo offline audio', report)
}

export async function checkDidgeridoo(page) {
  await checkDroneAudio(page)
  const host = page.locator('#drone-test')
  await page.evaluate(() => {
    const { defaults, updateWindowStyle, palette } = window.model
    const el = document.createElement('wind-drone')
    el.id = 'drone-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(900px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    el.theme = (name) => updateWindowStyle(el.style, { ...defaults, ...palette(name), theme: name })
    el.theme('Lagoon')
    el.pins = []
    el.settings = { ...defaults, audioLevel: 26, audioTempo: 83, routes: { audioDidgeridooLips: 2 } }
    el.writes = []
    el.events = []
    el.reads = 0
    el.readVoice = () => ({ level: 0.08, phase: 0.4, time: ++el.reads / 20 })
    el.beatClock = () => el.tick ?? 6
    el.addEventListener('tune', ({ detail }) => {
      el.settings = { ...el.settings, ...detail }
      el.writes.push(detail)
    })
    for (const type of ['instrument-note', 'map-lfo', 'pin-setting', 'toggle-audio', 'get-audio']) {
      el.addEventListener(type, ({ detail }) => el.events.push([type, detail]))
    }
    document.body.append(el)
  })
  const button = name => host.getByRole('button', { name, exact: true })
  const dial = name => host.getByRole('slider', { name, exact: true })
  const read = key => host.evaluate((el, name) => el.settings[`audioDidgeridoo${name}`], key)
  const count = () => host.evaluate(el => el.writes.length)
  const preset = host.getByRole('combobox', { name: 'Didgeridoo preset' })
  const pad = host.getByRole('group', { name: 'Mouth pad' })
  const accent = button('Tap accent')
  const status = host.locator('.status')
  try {
    assert.equal(await count(), 0)
    assert.ok(await accent.isDisabled())
    assert.match(await status.innerText(), /off or paused/)
    const bright = await host.evaluate(async el => {
      const saved = el.settings
      el.settings = { ...saved, audioRoot: 110, audioMood: 1, audioDidgeridooTune: 0, audioSynth: 0, audioWf2080: 0 }
      await el.updateComplete
      const displayed = el.shadowRoot.querySelector('.frequency span').textContent
      el.settings = saved
      return displayed
    })
    assert.equal(bright, '61.7 Hz')
    assert.equal(await host.getByRole('slider').count(), 10)
    assert.equal(await preset.inputValue(), '', 'no sound is chosen while silent')
    await preset.focus()
    await preset.press('Escape')
    assert.equal(await count(), 0)
    await host.evaluate(el => { el.running = true })
    assert.match(await status.innerText(), /Raise Level/)
    assert.ok(await accent.isDisabled())
    assert.equal(await host.evaluate(el => el.reads), 0)
    await dial('Level').press('ArrowRight')
    assert.equal(await read(''), 1)
    assert.ok(await accent.isEnabled())
    assert.equal(await preset.inputValue(), 'Open air')
    await button('Edit value · Level').click()
    await host.getByLabel('Exact value · Level').fill('37')
    await host.getByLabel('Exact value · Level').press('Enter')
    assert.equal(await read(''), 37)
    for (const name of ['Cheek swell', 'Undertone', 'Split current', 'High tongue', 'Long tube', 'Open air']) {
      const before = await count()
      await preset.selectOption(name)
      assert.equal(await preset.inputValue(), name)
      assert.equal(await count(), before + 1)
      assert.equal(await read(''), 37)
      if (name === 'Long tube') {
        assert.equal(await read('Accents'), 0)
        assert.equal(await read('Circle'), 0)
        assert.ok(await accent.isEnabled())
      }
    }
    const original = await pad.evaluate(node => node.toDataURL())
    await pad.press('ArrowUp')
    await pad.press('Shift+ArrowLeft')
    assert.equal(await read('Breath'), 59)
    assert.equal(await read('Vowel'), 28)
    assert.equal(await preset.inputValue(), '')
    assert.ok(await pad.evaluate((node, url) => node.toDataURL() !== url, original))
    const { x, y, width, height } = await pad.boundingBox()
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(x + 4, y + height - 4, { steps: 4 })
    assert.equal(await read('Vowel'), 0)
    assert.equal(await read('Breath'), 0)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('Vowel'), 28)
    assert.equal(await read('Breath'), 59)
    const strip = await accent.boundingBox()
    await page.mouse.move(x + width / 2, y + height / 2)
    await page.mouse.down()
    await page.mouse.move(strip.x + strip.width / 2, strip.y + strip.height / 2, { steps: 4 })
    await page.mouse.up()
    assert.deepEqual(await host.evaluate(el => el.events), [], 'a vowel drag cannot strike the accent')
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      await page.touchscreen.tap(x + width - 4, y + 7)
    } else await page.mouse.click(x + width - 4, y + 7)
    assert.equal(await read('Vowel'), 100)
    assert.equal(await read('Breath'), 100)
    const knob = await dial('Breath').boundingBox()
    await page.mouse.move(knob.x + knob.width * 0.5, knob.y + knob.height * 0.5)
    await page.mouse.down()
    const before = await count()
    await page.mouse.move(knob.x + knob.width * 0.5, knob.y + knob.height, { steps: 4 })
    await page.mouse.up()
    assert.ok(await count() >= before + 2)
    assert.ok(await read('Breath') < 100)
    await dial('Accents').press('Home')
    const key = await accent.boundingBox()
    await accent.click({ position: { x: 7, y: 9 } })
    await accent.click({ position: { x: key.width - 7, y: 9 } })
    await accent.press('Space')
    const hits = await host.evaluate(el => el.events)
    assert.deepEqual(hits.map(([type]) => type), Array(3).fill('instrument-note'))
    assert.ok(hits[0][1].velocity < 0.35 && hits[1][1].velocity > 0.95)
    await button('Pin Vowel').click()
    await button('LFO D · Lips').click()
    await checkSidechain(button('Sidechain · Breath'), 'audioDidgeridooBreath')
    assert.deepEqual(await host.evaluate(el => el.events.slice(3)), [
      ['pin-setting', 'audioDidgeridooVowel'],
      ['map-lfo', { key: 'audioDidgeridooLips', bit: 8 }],
    ])
    assert.ok(await host.evaluate(el => el.writes.every(p => Object.keys(p).every(k => k.startsWith('audioDidgeridoo')))))
    assert.deepEqual(await host.evaluate(el => [el.settings.audioLevel, el.settings.audioTempo, el.settings.routes]), [26, 83, { audioDidgeridooLips: 2 }])
    // At +2 the first Slate dub chord excludes the root, the second contains it.
    // Advance only the clock, so settings updates cannot mask a stale readout.
    await host.evaluate(el => {
      el.saved = el.settings
      el.tick = 0
      el.settings = { ...el.settings, ...window.model.synthPresets['Slate dub'], audioRoot: 110, audioMood: 1,
        audioDidgeridooTune: 0, audioSynth: 50, audioSynthKeys: 0, audioSynthTune: 2, audioMixSynthDry: 0, audioWf2080: 0 }
    })
    const hz = value => host.locator('.frequency span').filter({ hasText: value + ' Hz' }).waitFor()
    await hz('69.3')
    await host.evaluate(el => { el.tick = 16 })
    await hz('61.7')
    await host.evaluate(el => { el.tick = 32 })
    await hz('69.3')
    await host.evaluate(el => { el.settings = { ...el.settings, audioMood: 0 } })
    await hz('55.0')
    await host.evaluate(el => { el.settings = { ...el.saved, audioMixDidgeridooMute: 1 } })
    assert.match(await status.innerText(), /muted/)
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixDidgeridooMute: 0, audioMixFallsSolo: 1 } })
    assert.match(await status.innerText(), /soloed/)
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixFallsSolo: 0, audioLevel: 0 } })
    assert.match(await status.innerText(), /Master/)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await host.locator('.pulses .current').waitFor({ state: 'detached' })
    const issues = await host.evaluate(async el => {
      const result = []
      const reads = el.reads
      el.running = false
      el.settings = { ...el.settings, audioDidgeridooTune: 1 }
      await el.updateComplete
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [940, 900, 755, 650, 630, 580, 485, 390, 330, 270, 245]) {
          el.style.width = `${width}px`
          for (const node of [el, ...el.shadowRoot.querySelectorAll('header,.face,section,flow-slider,preset-picker,button.accent')]) {
            if (node.scrollWidth > node.clientWidth + 1) result.push([theme, width, node.param ?? node.localName, node.scrollWidth, node.clientWidth])
          }
          if (width >= 850 && el.scrollHeight > 620) result.push([width, el.scrollHeight])
        }
      }
      // Let the backing bitmap actually resize before widening the panel.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      el.style.width = '900px'
      if (el.scrollHeight > 620) result.push(['wide again', el.scrollHeight])
      if (el.reads !== reads) result.push('idle poll')
      return result
    })
    assert.deepEqual(issues, [])
    console.log('Didgeridoo mouth, touch or pointer, exact edits, accents, presets, routing and adaptive layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: null })
  }
}
