import { checkSidechain } from './sidechain-controls.mjs'
import { withSoundRoute } from './sound-route.mjs'
import assert from 'node:assert/strict'

export async function checkSankyoku(page) {
  await checkSankyokuSound(page)
  const original = page.viewportSize()
  await page.setViewportSize({ width: 1200, height: 800 })
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    const { defaults, palette, updateWindowStyle } = window.model
    const el = document.createElement('sankyoku-studio')
    el.id = 'sankyoku-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(900px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    el.settings = { ...defaults, audioRoot: 98, audioLevel: 34, audioTempo: 84 }
    el.running = false
    el.pins = []
    el.changes = []
    el.notes = []
    el.signals = []
    el.theme = name => updateWindowStyle(el.style, { ...defaults, ...palette(name), theme: name })
    el.theme('Lagoon')
    el.addEventListener('tune', ({ detail }) => {
      el.changes.push(detail)
      el.settings = { ...el.settings, ...detail }
    })
    el.addEventListener('instrument-note', ({ detail }) => el.notes.push(detail))
    for (const type of ['map-lfo', 'pin-setting', 'get-audio', 'toggle-audio']) {
      el.addEventListener(type, event => el.signals.push([type, event.detail]))
    }
    document.body.append(el)
  })
  const host = page.locator('#sankyoku-test')
  try {
    const button = name => host.getByRole('button', { name, exact: true })
    const fader = name => host.getByRole('slider', { name, exact: true })
    const key = i => host.locator(`button[data-string="${i}"]`)
    const read = prop => host.evaluate((el, k) => el.settings[k], prop)
    const changes = () => host.evaluate(el => el.changes.length)
    const played = () => host.evaluate(el => el.notes)
    const picker = host.getByRole('combobox', { name: 'Sankyoku preset' })
    const status = () => host.locator('.status').innerText()
    const center = async locator => {
      const { x, y, width, height } = await locator.boundingBox()
      return [x + width / 2, y + height / 2]
    }
    const sweep = async () => {
      await page.mouse.move(...await center(key(0)))
      await page.mouse.down()
      await page.mouse.move(...await center(key(12)), { steps: 3 })
      await page.mouse.up()
      assert.deepEqual((await played()).slice(-13).map(note => note.note), Array.from({ length: 13 }, (_, i) => i))
    }
    assert.equal(await changes(), 0)
    assert.equal(await host.getByRole('slider').count(), 36)
    assert.equal(await host.getByRole('textbox', { name: 'Seed', exact: true }).inputValue(), '37')
    assert.equal(await host.locator('[data-string]').count(), 13)
    assert.equal(await picker.inputValue(), '', 'no sound is chosen while silent')
    assert.match(await key(0).getAttribute('aria-label'), /D4/)
    assert.match(await key(1).getAttribute('aria-label'), /G3.*196.0 Hz/)
    const bright = await host.evaluate(async el => {
      const saved = el.settings
      el.settings = { ...saved, audioRoot: 110, audioMood: 1 }
      await el.updateComplete
      const label = el.shadowRoot.querySelector('[data-string="1"]').getAttribute('aria-label')
      el.settings = saved
      return label
    })
    assert.match(bright, /246\.9 Hz/)
    assert.match(await status(), /off or paused/)
    await key(1).click()
    await host.evaluate(el => { el.running = true })
    assert.match(await status(), /Raise Level/)
    await key(0).click()
    assert.deepEqual(await played(), [])
    const [x, y] = await center(fader('Level'))
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 75, { steps: 6 })
    await page.mouse.up()
    const level = await read('audioSankyoku')
    assert.ok(level > 45 && await changes() > 2)
    assert.equal(await status(), 'Playing')
    await key(0).press('ArrowRight')
    await page.keyboard.press('Shift+Enter')
    assert.deepEqual(await played(), [{ note: 1, velocity: 0.39 }])
    await page.keyboard.press('End')
    await page.keyboard.press('Space')
    assert.equal((await played()).at(-1).note, 12)
    await page.keyboard.press('Home')
    await page.keyboard.press('Enter')
    assert.equal((await played()).at(-1).note, 0)
    await sweep()
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      const n = (await played()).length
      await key(8).tap()
      assert.equal((await played()).length, n + 1)
      assert.equal((await played()).at(-1).note, 8)
    }
    const last = key(12)
    const label = await last.getAttribute('aria-label')
    const root = await read('audioRoot')
    await page.setViewportSize({ width: 320, height: 480 })
    await last.scrollIntoViewIfNeeded()
    assert.equal(await last.getAttribute('aria-label'), label)
    const notesBefore = (await played()).length
    await last.click()
    assert.equal((await played()).length, notesBefore + 1)
    assert.equal((await played()).at(-1).note, 12)
    await page.setViewportSize({ width: 1200, height: 800 })
    await host.evaluate(el => { el.scrollTop = 0 })
    assert.equal(await last.getAttribute('aria-label'), label)
    assert.equal(await read('audioRoot'), root)
    const prior = (await played()).length
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixSankyokuMute: 1 } })
    await key(4).click()
    assert.match(await status(), /muted/)
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixSankyokuMute: 0, audioMixGrainsSolo: 1 } })
    await key(6).click()
    assert.match(await status(), /soloed/)
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixGrainsSolo: 0, audioLevel: 0 } })
    await key(7).click()
    assert.match(await status(), /Master at zero/)
    assert.equal((await played()).length, prior)
    await host.evaluate(el => { el.settings = { ...el.settings, audioLevel: 34 } })
    const { x: left, y: top, width, height } = await host.locator('.shift').boundingBox()
    const drag = async (pulses, cut = false) => {
      const x = left + 180, y = top + height * .12, span = (width - 101) / 7
      await page.mouse.move(x, y)
      await page.mouse.down()
      try {
        await page.mouse.move(x + span * pulses, y, { steps: 4 })
        if (cut) {
          assert.ok(Math.abs(await read('audioSankyokuKotoOffset') - pulses) < .025)
          await host.evaluate(el => { el.scene = {}; el.settings = { ...el.settings } })
          await page.mouse.move(x + span * 2, y)
        }
      } finally { await page.mouse.up() }
    }
    await withSoundRoute(host, 'audioSankyokuKotoOffset', .125, {}, async ({ read, unlink }) => {
      assert.deepEqual(await read(), [0, 3])
      await drag(.5)
      await unlink()
      for (const value of await read()) assert.ok(Math.abs(value - .5) < .025, String(value))
    })
    await host.evaluate(el => { el.settings = { ...el.settings, audioSankyokuKotoPulses: 0 } })
    const stationary = await changes()
    await drag(1)
    assert.equal(await changes(), stationary)
    await host.evaluate(el => { el.settings = { ...el.settings, audioSankyokuKotoPulses: 7 } })
    await drag(1, true)
    assert.ok(Math.abs(await read('audioSankyokuKotoOffset') - 1) < 0.025)
    assert.equal(await read('audioSankyokuShamisenOffset'), 0)
    assert.equal(await picker.inputValue(), '')
    await button('Edit value · Koto · Offset').click()
    const exact = host.getByLabel('Exact value · Koto · Offset')
    await exact.fill('-2.25')
    await exact.press('Enter')
    assert.equal(await read('audioSankyokuKotoOffset'), -2.25)
    await fader('Shime-daiko · Pulses').press('End')
    assert.equal(await read('audioSankyokuDrumPulses'), 23)
    await fader('Shamisen · Accents').press('ArrowRight')
    assert.equal(await read('audioSankyokuShamisenAccents'), 3)
    await fader('Shakuhachi · Rests').press('ArrowRight')
    assert.equal(await read('audioSankyokuFluteRests'), 1)
    await fader('Koto · Mix').press('Home')
    await key(5).click()
    assert.equal((await played()).length, prior)
    await host.getByRole('combobox', { name: 'Tuning' }).selectOption('2')
    assert.equal(await read('audioSankyokuTuning'), 2)
    assert.match(await key(3).getAttribute('aria-label'), /C4/)
    const names = await picker.locator('optgroup option').allTextContents()
    assert.equal(names.length, 13)
    for (const name of names) {
      const before = await changes()
      await picker.selectOption(name)
      assert.equal(await changes(), before + 1)
      assert.equal(await read('audioSankyoku'), level)
      assert.equal(await picker.inputValue(), name)
    }
    await picker.selectOption('By hand')
    assert.equal(await status(), 'By hand')
    await key(9).click()
    assert.equal((await played()).at(-1).note, 9)
    await picker.selectOption('Crossing tides')
    assert.match(await host.locator('.ratio output').innerText(), /3.*5.*7.*11/)
    assert.equal(await read('audioSankyokuDrumPulses'), 11)
    assert.equal(await read('audioTempo'), 84)
    assert.equal(await read('audioRoot'), 98)
    assert.equal(await read('audioLevel'), 34)
    await button('Pin Level').click()
    await button('LFO C · Seed').click()
    await checkSidechain(button('Sidechain · Shime-daiko · Mix'), 'audioSankyokuDrumMix')
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioSankyoku'],
      ['map-lfo', { key: 'audioSankyokuSeed', bit: 4 }],
    ])
    assert.ok(await host.evaluate(el => el.changes.every(patch => Object.keys(patch).every(k => k.startsWith('audioSankyoku')))))
    // Hold the actual audio rack just after the second koto attack. The
    // screenshot, animation and reduced-motion checks use that same frame.
    await host.evaluate(async el => {
      const { createVoiceRack, audioNodes } = window.model
      const s = el.settings
      const ctx = new OfflineAudioContext(2, 48000 * 3, 48000)
      const rack = createVoiceRack(audioNodes(ctx), { Sankyoku: ctx.destination })
      const tick = 15 / s.audioTempo
      rack.update(s, 0)
      for (let i = 0; i < 16; i++) rack.pulse(s, i, 0.04 + tick * (i + i % 2 * s.audioSwing / 100), tick)
      const attack = 0.04 + tick * (10 + (2 / 3) * (1 + s.audioSwing / 100))
      const wait = ctx.suspend(attack + 0.031)
      const played = ctx.startRendering()
      await wait
      el.readVoice = () => rack.read('Sankyoku')
      el.release = async () => {
        el.readVoice = undefined
        await ctx.resume()
        await played
        rack.close()
      }
      el.theme('Windows 3.11')
    })
    await page.mouse.move(1100, 10)
    const lit = () => Array.from(document.querySelector('#sankyoku-test').shadowRoot.querySelectorAll('[data-string]'))
      .some(key => Number(key.style.getPropertyValue('--lit')) > 0.4)
    await page.waitForFunction(lit, null, { timeout: 3000 })
    await host.screenshot({ path: '.cache/sankyoku-live.png' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => Array.from(document.querySelector('#sankyoku-test').shadowRoot.querySelectorAll('[data-string]'))
      .every(key => key.style.getPropertyValue('--lit') === '0.00'), null, { timeout: 3000 })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await host.evaluate(async el => { el.theme('Lagoon'); await el.release() })
    await picker.selectOption('Moon on water')
    await page.setViewportSize({ width: 270, height: 900 })
    await sweep()
    await host.evaluate(el => { el.scrollTop = 0; el.running = false })
    await fader('Level').press('Home')
    assert.equal(await read('audioSankyoku'), 0)
    const overflow = await host.evaluate(async el => {
      const errors = []
      el.style.maxHeight = 'none'
      const max = Object.fromEntries(Object.entries(window.model.controls)
        .filter(([key]) => key.startsWith('audioSankyoku')).map(([key, dial]) => [key, dial[2]]))
      const saved = el.settings
      el.settings = { ...saved, ...max }
      await el.updateComplete
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const size of [940, 900, 850, 842, 841, 784, 720, 688, 687, 650, 540, 512, 500, 390, 351, 348, 320, 285, 245]) {
          el.style.width = `${size}px`
          for (const target of [el, ...el.shadowRoot.querySelectorAll('header, .signature, article, section, .fader, .part, parameter-routes, flow-slider, .number-entry, preset-picker, .ratio, .strings, button[data-string]')]) {
            if (target.scrollWidth > target.clientWidth + 1)
              errors.push([theme, size, target.param ?? target.className, target.scrollWidth, target.clientWidth])
          }
        }
      }
      el.settings = saved
      el.style.width = 'min(900px, 100vw)'
      el.style.maxHeight = '100dvh'
      el.theme('Lagoon')
      return errors
    })
    assert.deepEqual(overflow, [])
    const widths = [900, 850, 650, 390, 270, 245]
    for (const width of widths) {
      await page.setViewportSize({ width, height: width >= 850 ? 900 : 2350 })
      const result = await host.evaluate(async el => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const overflow = [el, ...el.shadowRoot.querySelectorAll('header, .signature, article, section, .fader, .part, parameter-routes, flow-slider, .number-entry, preset-picker, .ratio, .strings, button[data-string]')]
          .filter(e => e.scrollWidth > e.clientWidth + 1)
          .map(e => [e.param ?? e.className ?? e.localName, e.scrollWidth, e.clientWidth])
        return { height: el.scrollHeight, overflow }
      })
      assert.deepEqual(result.overflow, [])
      if (width >= 850) assert.ok(result.height <= 620)
      await host.screenshot({ path: `.cache/sankyoku-${width}.png` })
    }
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
    if (original) await page.setViewportSize(original)
  }
}

async function checkSankyokuSound(page) {
  const report = await page.evaluate(async () => {
    const { createVoiceRack, defaults, audioNodes, controls } = window.model
    const base = {
      ...defaults, audioSankyoku: 78, audioTempo: 120, audioSwing: 0, audioSankyokuCycle: 4,
      audioSankyokuHuman: 0, audioSankyokuKotoPulses: 0, audioSankyokuShamisenPulses: 0,
      audioSankyokuFlutePulses: 0, audioSankyokuDrumPulses: 0,
    }
    const render = async (patch = {}, options = {}) => {
      const { rate = 48000, seconds = 2.2, steps = 16, plucks = 0, stop } = options
      const s = { ...base, ...patch }
      const ctx = new OfflineAudioContext(2, Math.round(seconds * rate), rate)
      const tick = 15 / s.audioTempo
      const before = performance.now()
      const rack = createVoiceRack(audioNodes(ctx), { Sankyoku: ctx.destination })
      // A strike needs a low sample first. Loading a held value is silent.
      if (s.audioSankyokuStrike) rack.update({ ...s, audioSankyokuStrike: 0 }, 0)
      rack.update(s, 0)
      for (let i = 0; i < steps; i++) rack.pulse(s, i, 0.04 + tick * (i + (i % 2) * s.audioSwing / 100), tick)
      for (let i = 0; i < plucks; i++) rack.play('Sankyoku', (i + 1) % 13, 1)
      rack.play('Sankyoku', 13, 1)
      rack.play('Sankyoku', -1, 1)
      rack.play('Sankyoku', 1.5, 1)
      const ms = performance.now() - before
      const early = rack.read('Sankyoku')?.note
      const wait = stop && ctx.suspend(0.085)
      const done = ctx.startRendering()
      let note, phase, lights, strings
      if (wait) {
        await wait
        const reading = rack.read('Sankyoku')
        note = reading?.note
        phase = reading?.phase
        lights = reading?.lights?.length
        strings = reading?.points?.map(([string]) => string).sort((a, b) => a - b)
        if (stop === 'source') rack.update({ ...s, audioSankyoku: 0 }, 0.085)
        if (stop === 'pause') rack.silence()
        if (stop === 'close') rack.close()
        if (stop === 'pulses') rack.update({ ...s, audioSankyokuKotoPulses: 0 }, 0.085)
        if (stop === 'part') rack.update({ ...s, audioSankyokuKotoMix: 0 }, 0.085)
        await ctx.resume()
      }
      const audio = await done
      rack.close()
      rack.close()
      const left = audio.getChannelData(0)
      const right = audio.getChannelData(1)
      const energy = (signal, from = 0, to = seconds) => signal.subarray(Math.round(from*rate), Math.round(to*rate))
        .reduce((sum,x) => sum + x*x, 0) / rate
      const band = hz => {
        let x = 0, y = 0
        for (let i = 0; i < rate * 0.1; i++) {
          const angle = 2 * Math.PI * hz * i / rate
          const sample = left[i + Math.floor(rate*0.09)]
          x += sample * Math.cos(angle)
          y += sample * Math.sin(angle)
        }
        return 20 * Math.hypot(x, y) / rate
      }
      return {
        ms, early, note, phase, lights, strings, left: energy(left), right: energy(right),
        peak: left.reduce((v,x,i) => Math.max(v, Math.abs(x), Math.abs(right[i])), 0),
        tail: energy(left, 0.16) + energy(right, 0.16),
        early7: energy(left, 0.287, 0.322), correct7: energy(left, 0.326, 0.361),
        slow7: energy(left, 0.402, 0.44), straight: energy(left, 0.165, 0.2), swing: energy(left, 0.228, 0.263),
        last: energy(left, 1.16), note220: band(220), note440: band(440),
      }
    }
    const trio = { audioSankyokuKotoPulses: 7, audioSankyokuShamisenPulses: 5, audioSankyokuFlutePulses: 3 }
    const koto = { audioSankyokuKotoPulses: 7, audioSankyokuRing: 0.18 }
    const hand = { audioSankyokuPress: 0 }
    const stress = {
      audioSankyoku: 100, audioSankyokuCycle: 2, audioTempo: 200, audioRoot: 330, audioSwing: 50,
      audioSankyokuKotoPulses: 23, audioSankyokuShamisenPulses: 23, audioSankyokuFlutePulses: 23, audioSankyokuDrumPulses: 23,
      audioSankyokuKotoMix: 100, audioSankyokuShamisenMix: 100, audioSankyokuFluteMix: 100, audioSankyokuDrumMix: 100,
      audioSankyokuPress: 100, audioSankyokuRing: 3, audioSankyokuSawari: 100, audioSankyokuBachi: 100,
      audioSankyokuAir: 100, audioSankyokuYuri: 100, audioSankyokuTension: 100, audioSankyokuRim: 100,
    }
    // Two cycles include the moving phase and melodic reply. Exercise every
    // catalogue key at the audio output, with the drum enabled for this trial.
    const quartet = { ...base, ...trio, audioSankyokuDrumPulses: 11, audioSankyokuCycle: 2, audioTempo: 155 }
    const trial = { rate: 32000, seconds: 1.9 }
    const reference = await render(quartet, trial)
    const pluck = { ...quartet, audioSankyokuStrike: 50 }
    const firstString = await render(pluck, trial)
    const unchanged = []
    for (const key of Object.keys(controls).filter(k => k.startsWith('audioSankyoku'))) {
      const [, lo, hi] = controls[key]
      const value = key.endsWith('Offset') ? 0.5 : quartet[key] === hi ? lo : hi
      const picking = key === 'audioSankyokuString'
      const before = picking ? firstString : reference
      const altered = await render({ ...(picking ? pluck : quartet), [key]: value }, trial)
      const delta = Math.abs(altered.left - before.left) + Math.abs(altered.right - before.right)
      if (!(delta > 1e-9)) unchanged.push(key)
    }
    return {
      unchanged,
      trio: await render(trio, { steps: 8, stop: 'read' }),
      again: await render(trio, { steps: 8 }),
      half: await render({ ...trio, audioSankyoku: 39 }, { steps: 8 }),
      off: await render({ ...trio, audioSankyoku: 0 }, { plucks: 4 }),
      rest: await render({}), koto: await render(koto), slower: await render({ ...koto, audioTempo: 96 }),
      swing: await render({ ...koto, audioSankyokuKotoPulses: 16, audioSwing: 50 }),
      ma: await render({ ...koto, audioSankyokuMa: 50 }),
      offset: await render({ ...koto, audioSankyokuKotoOffset: 0.5 }),
      noMix: await render({ ...koto, audioSankyokuKotoMix: 0 }, { plucks: 1 }),
      dry: await render(hand, { plucks: 1 }), high: await render({ ...hand, audioRoot: 220 }, { plucks: 1 }),
      mono: await render({ ...hand, audioSankyokuWidth: 0 }, { plucks: 1 }),
      // A hand sweep crosses the first automatic attack, including its string.
      sweep: await render({ ...hand, audioSankyokuKotoPulses: 1 }, { plucks: 13, steps: 1, stop: 'read' }),
      long: await render({ audioSankyokuFlutePulses: 1, audioSankyokuAir: 0, audioTempo: 60 }, { steps: 1, seconds: 3.3 }),
      shamisen: await render({ audioSankyokuShamisenPulses: 5 }),
      flute: await render({ audioSankyokuFlutePulses: 3 }), drum: await render({ audioSankyokuDrumPulses: 11 }),
      stopped: await Promise.all(['pause','close','source'].map(stop => render(stress, { steps: 8, stop }))),
      part: await render(koto, { stop: 'part' }), manual: await render(koto, { stop: 'pulses' }),
      stress: await Promise.all([32000, 44100, 48000, 96000].map(rate => render(stress, { rate, steps: 16, plucks: 13 }))),
    }
  })
  console.log('Sankyoku · 197 attacks @ 48 kHz', report.stress[2].ms.toFixed(1), 'ms, peak', report.stress[2].peak.toFixed(3))
  const { trio, again, half, off, rest, koto, slower, swing, ma, noMix, dry, high, mono, shamisen, flute, drum } = report
  assert.deepEqual(report.unchanged, [])
  assert.deepEqual(report.sweep.strings, Array.from({ length: 13 }, (_, i) => i))
  assert.ok(report.long.last > 0.35 * report.long.left)
  assert.equal(trio.early, undefined)
  assert.equal(trio.note, 1)
  assert.equal(trio.lights, 3)
  assert.ok(trio.phase > 0 && trio.phase < 0.05)
  assert.ok(Math.abs(trio.left - again.left) < 1e-8)
  assert.ok(Math.abs(trio.right - again.right) < 1e-8)
  assert.ok(Math.abs(trio.peak - half.peak * 2) < 1e-5)
  assert.ok(dry.note220 > 0.025 && high.note440 > 0.025)
  assert.ok(dry.note220 > dry.note440 && high.note440 > 20 * high.note220)
  assert.ok(dry.left > dry.right * 1.5 && shamisen.right > shamisen.left * 1.5)
  assert.ok(Math.abs(mono.left - mono.right) < 1e-8)
  for (const active of [trio, koto, shamisen, flute, drum]) assert.ok(active.peak > 0.045)
  assert.ok(koto.correct7 > koto.early7 * 100 && slower.slow7 > slower.correct7 * 100)
  assert.ok(swing.swing > swing.straight * 20)
  assert.ok(ma.last < koto.last * 0.001)
  assert.ok(report.offset.straight > koto.straight * 10)
  for (const muted of [noMix, off, rest]) assert.equal(muted.peak, 0)
  for (const stopped of [...report.stopped, report.part]) {
    assert.ok(stopped.peak > 0.02)
    assert.equal(stopped.tail, 0)
  }
  assert.ok(report.manual.tail < koto.tail * 0.001)
  for (const { peak, left, right } of report.stress) {
    assert.ok(peak > 0.28 && peak < 0.85)
    assert.ok(left > 0.001 && right > 0.001)
  }
}
