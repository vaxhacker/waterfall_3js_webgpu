import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

async function checkAudio(page) {
  const report = await page.evaluate(async () => {
    const { createSequencer, synthPresets, audioNodes, defaults } = window.model
    const frog = synthPresets['Acid · Frog hop']
    const programs = Object.entries(synthPresets).filter(([name]) => name.startsWith('Acid ·'))
    const require = (pass, why) => {
      if (!pass) throw new Error(`Synth · ${why}`)
    }
    const rms = y => Math.sqrt(y.reduce((a, x) => a + x * x, 0) / y.length)
    const peak = y => y.reduce((a, x) => Math.max(a, Math.abs(x)), 0)
    const difference = (a, b) => rms(a.map((x, i) => x - b[i]))
    const rate = 48000
    const part = (y, start, end) => y.subarray(Math.round(start * rate), Math.round(end * rate))
    let highest = 0, rendered = 0
    const start = performance.now()
    async function render(patch, { steps = 32, hz = rate, change, trigger = false } = {}) {
      const s = { ...defaults, ...frog, audioTempo: 120, ...patch }
      const tick = 15 / s.audioTempo
      const seconds = (steps + 1) * tick
      const ctx = new OfflineAudioContext(2, Math.ceil(hz * seconds), hz)
      const edge = { count: 1, age: 0.01 }
      const voice = createSequencer(audioNodes(ctx), ctx.destination, trigger ? () => edge : undefined)
      voice.update(s)
      for (let i = 0; i < steps; i++) voice.pulse(s, i, (i + i % 2 * s.audioSwing / 100) * tick, tick)
      const wait = change && ctx.suspend(change[0])
      const work = ctx.startRendering()
      if (change) {
        await wait
        if (trigger) {
          require(voice.read()?.note === 0, 'first impact missed')
          edge.count++
        }
        voice.update({ ...s, ...change[1] })
        if (trigger) require(voice.read()?.note === 1, 'second impact did not step through bass')
        await ctx.resume()
      }
      const result = await work
      const left = result.getChannelData(0), right = result.getChannelData(1)
      highest = Math.max(highest, peak(left), peak(right))
      require(highest < 1, `nonfinite or clipped output at ${highest}`)
      rendered += seconds
      return left
    }

    for (const [name, patch] of programs) {
      const y = await render(patch)
      require(rms(y) > 0.025, `${name} silent`)
      require(difference(y, await render(patch)) < 0.000001, `${name} not repeatable`)
      for (const hz of [24000, 96000]) {
        const extreme = await render({
          ...patch, audioSynth: 100, audioSynthKeys: 100, audioSynthWidth: 100,
          audioSynthLength: 2, audioSynthTone: 8800, audioSynthPeak: 15, audioSynthFM: 100,
          audioTempo: 200, audioRoot: 330, audioSynthTune: 12, audioSwing: 50, audioSynthWow: 55,
          audioSynthRests: 0, audioSynthAccents: 8, audioSynthSlides: 8,
        }, { hz })
        require(rms(extreme) > 0.01, `${name} went silent at ${hz}`)
      }
    }
    // This sustained upper chord lands right on the static filter peak.
    // Before resonance compensation it hit 1.22 on the raw Synth strip.
    await render({
      ...synthPresets['Acid · Pepper pip'], audioSynth: 100, audioSynthKeys: 100,
      audioSynthPeak: 15, audioSynthTone: 2830, audioSynthSweep: 0, audioSynthFM: 100,
      audioSynthLength: 2, audioSynthGlide: 350, audioSynthWidth: 100, audioSynthTune: 12,
      audioSynthRests: 0, audioSynthSlides: 8, audioSynthAccents: 8,
      audioSwing: 50, audioTempo: 40, audioRoot: 330,
    }, { steps: 16 })
    require(!peak(await render({ audioSynth: 0 }, { steps: 4 })), 'nonzero signal with Synth at zero')
    const bass = { audioSynthKeys: 0, audioSynthSlides: 8, audioSynthAccents: 8, audioSwing: 50 }
    // The dial selects the bass oscillator on both the generated and classic paths.
    for (const audioSynthPattern of [frog.audioSynthPattern, 0]) {
      const signals = []
      for (let audioSynthWave = 0; audioSynthWave < 6; audioSynthWave++) {
        const signal = await render({ ...bass, audioSynthPattern, audioSynthWave }, { steps: 12 })
        require(rms(signal) > 0.01, `silent wave ${audioSynthWave}`)
        for (const old of signals) require(difference(old, signal) > 0.005, `duplicate wave ${audioSynthWave}`)
        signals.push(signal)
      }
    }
    const full = await render(bass)
    for (const [key, value] of Object.entries({
      audioSynthSeed: 829, audioSynthSlides: 0, audioSynthAccents: 0, audioSynthRests: 0,
      audioSynthGlide: 0, audioSynthKeys: 100, audioSynthLength: 0.45,
    })) {
      const edited = await render({ ...bass, [key]: value })
      require(difference(full, edited) > 0.008, `${key} did not change the rendered signal`)
    }

    // At maximum swing, step two is 1.5 ticks after step one. A detached
    // note has ended by 1.2 ticks. A tied note must still be sounding then.
    for (const audioTempo of [40, 120, 200]) {
      const tick = 15 / audioTempo
      const tied = await render({ ...bass, audioTempo }, { steps: 2 })
      const broken = await render({ ...bass, audioTempo, audioSynthSlides: 0 }, { steps: 2 })
      const held = y => rms(part(y, tick * 1.2, tick * 1.45))
      require(held(tied) > 0.016 && held(broken) < 1e-4, `slide did not hold across swing at ${audioTempo}`)
    }

    const long = { ...bass, audioTempo: 40, audioSynthSweep: 24, audioSynthLength: 2 }
    const initial = await render(long, { steps: 2 })
    const changed = await render(long, { steps: 2, change: [0.14, { audioSynthWave: 4 }] })
    require(difference(initial, changed) < 1e-6, 'wave change interrupted a slide')
    const live = await render(long, { steps: 2, change: [0.14, { audioSynthTone: 510, audioSynthPeak: 6 }] })
    require(difference(part(live, 0, 0.13), part(initial, 0, 0.13)) < 1e-6, 'filter change moved the attack')
    const movement = difference(part(live, 0.21, 0.37), part(initial, 0.21, 0.37))
    require(movement > 0.01, 'filter edit did not reach the held bass')
    const off = await render(long, { steps: 2, change: [0.14, { audioSynth: 0 }] })
    require(peak(part(off, 0.47, 0.74)) < 0.0001, 'level zero did not fade a held bass')
    const impact = audioSynthWave => render({ routes: { audioSynth: 16 }, chainLanes: { audioSynth: 12 } },
      { steps: 12, change: [0.27, { audioSynthWave }], trigger: true })
    const hit = await impact(0)
    const card = await impact(2)
    require(difference(part(hit, 0, 0.26), part(card, 0, 0.26)) < 1e-6, 'wave changed an earlier impact')
    require(difference(part(hit, 0.28, 0.32), part(card, 0.28, 0.32)) > 0.005, 'wave missed the next impact')
    require(rms(part(hit, 0.28, 0.32)) > 0.01 && !peak(part(hit, 0.6, 1.3)), 'timed notes leaked into trigger mode')
    return { seconds: Math.round(rendered), ms: Math.round(performance.now() - start), highest, movement }
  })
  console.log('Tiny Acid offline render', report)
}

export async function checkSynth(page) {
  await checkAudio(page)

  const panel = page.locator('#synth-test')
  await page.evaluate(() => {
    const { defaults, palette, updateWindowStyle, applyPatch } = window.model
    const el = document.createElement('synth-studio')
    el.id = 'synth-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:500;width:900px;max-height:100dvh;overflow:auto'
    el.theme = name => updateWindowStyle(el.style, { ...defaults, ...palette(name), theme: name })
    el.theme('Lagoon')
    el.pins = []
    el.settings = { ...defaults, audioLevel: 39, audioTempo: 91, audioRoot: 82, routes: { audioSynthWidth: 4 } }
    el.writes = []
    el.actions = []
    el.reads = 0
    el.beatClock = () => { el.reads++; return el.step ?? 45 }
    el.readVoice = () => ({ time: 0.4, note: 5 })
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    for (const name of ['instrument-note', 'map-lfo', 'pin-setting', 'toggle-audio', 'get-audio'])
      el.addEventListener(name, ({ detail }) => el.actions.push([name, detail]))
    document.body.append(el)
  })
  const button = name => panel.getByRole('button', { name, exact: true })
  const dial = name => panel.getByRole('slider', { name, exact: true })
  const read = key => panel.evaluate((el, key) => el.settings[`audioSynth${key}`], key)
  const choice = name => panel.getByRole('combobox', { name, exact: true })
  const preset = choice('Synth preset')
  const surprise = button('Surprise me'), back = button('Back')
  const fine = panel.locator('summary')
  const cursor = panel.locator('.cursor'), status = panel.locator('.status')
  const lamps = panel.locator('.lamps span')
  const checkLamps = async () => {
    const lit = await lamps.evaluateAll(items => items.flatMap((item, i) => item.hasAttribute('data-note') ? [i] : []))
    const bass = await panel.locator('.roll .low rect').evaluateAll(items =>
      items.map(item => Math.floor(item.x.baseVal.value / 20)))
    assert.deepEqual(lit, bass)
  }
  const write = patch => panel.evaluate((el, patch) => { el.settings = { ...el.settings, ...patch } }, patch)
  const edit = async (label, value, key = 'Enter') => {
    await button(`Edit value · ${label}`).click()
    const input = panel.getByLabel(`Exact value · ${label}`)
    await input.fill(String(value))
    await input.press(key)
  }
  try {
    assert.equal(await panel.getByRole('slider').count(), 12)
    assert.equal(await panel.getByRole('combobox').count(), 1)
    assert.equal(await panel.locator('select[data-setting="audioSynthPattern"], .wave-source').count(), 0)
    assert.ok(await back.isDisabled())
    const [rack, screen, waveBox] = await Promise.all(['.rack', '.scope', '.wave'].map(sel => panel.locator(sel).boundingBox()))
    assert.ok(rack.y + rack.height <= screen.y && screen.y + screen.height <= waveBox.y)
    assert.equal(await panel.evaluate(el => el.writes.length), 0)
    assert.match(await status.innerText(), /off or paused/)
    assert.equal(await lamps.count(), 32)
    assert.equal(await panel.locator('.shell[data-acid]').count(), 0)
    await checkLamps()
    await panel.evaluate(el => { el.running = true })
    assert.match(await status.innerText(), /Raise Synth level/)
    assert.equal(await panel.evaluate(el => el.reads), 0)
    // From silence, the same button brings in a part without touching playback.
    await surprise.click()
    assert.ok(await read('') > 0)
    assert.notEqual(await read('Pattern'), 0)
    await back.click()
    assert.equal(await read('Pattern'), 0)
    await preset.selectOption('Tape chords')
    const level = await read('')
    await surprise.click()
    assert.notEqual(await read('Pattern'), 4)
    assert.deepEqual(Object.keys(await panel.evaluate(el => el.writes.at(-1))), ['audioSynthPattern'])
    assert.equal(await read(''), level)
    assert.equal(await preset.locator('option:checked').innerText(), 'Tape chords · remix')
    await back.click()
    assert.equal(await read('Pattern'), 4)
    assert.ok(await back.isDisabled())
    // Even a new preset that matches the shuffled notes starts a fresh history.
    await surprise.click()
    const nextName = await page.evaluate(index => Object.keys(window.model.synthPresets)
      .find(name => window.model.synthPresets[name].audioSynthPattern === index), await read('Pattern'))
    await preset.selectOption(nextName)
    assert.ok(await back.isDisabled())
    await preset.selectOption('Acid · Frog hop')
    const bass = () => panel.locator('.roll .low').innerHTML()
    const original = await bass()
    await surprise.click()
    assert.notEqual(await read('Seed'), 23)
    assert.deepEqual(Object.keys(await panel.evaluate(el => el.writes.at(-1))), ['audioSynthSeed'])
    assert.notEqual(await bass(), original)
    await back.click()
    assert.equal(await bass(), original)
    await surprise.click()
    await panel.evaluate(el => { el.scene = {} })
    assert.ok(await back.isDisabled())
    await fine.click()
    assert.equal(await panel.getByRole('slider').count(), 16)
    assert.equal(await panel.getByRole('combobox').count(), 1)
    await preset.selectOption('Orchard dub')
    assert.match(await panel.locator('.instruction').innerText(), /Acid preset/)
    for (const name of ['Tape chords', 'Slate dub', 'Acid · Pepper pip', 'Acid · Jellyfish', 'Acid · Starfruit', 'Acid · Frog hop']) {
      const before = await panel.evaluate(el => el.writes.length)
      await preset.selectOption(name)
      await preset.selectOption(name)
      assert.equal(await preset.inputValue(), name)
      assert.equal(await panel.evaluate(el => el.writes.length), before + 1)
      assert.ok(await read('') > 0, 'a chosen sound can be heard')
      assert.equal(await read('Pattern'), await page.evaluate(name => window.model.synthPresets[name].audioSynthPattern, name))
      assert.ok((await panel.locator('.roll').getAttribute('aria-label')).startsWith(name))
    }
    await write({ audioSynth: 0 })
    const tone = await read('Tone')
    // An older scene may pair a sound with a different sequence.
    await write({ audioSynthPattern: 20 })
    assert.equal(await read('Tone'), tone)
    assert.equal(await preset.inputValue(), '')
    await panel.getByRole('img', { name: /Slate dub/ }).waitFor()
    await preset.selectOption('Acid · Frog hop')
    assert.equal(await panel.locator('.shell[data-acid]').count(), 1)
    await checkLamps()
    const keys = () => panel.locator('.roll .high').innerHTML()
    const upper = await keys()
    const wave = dial('Bass wave')
    for (const [i, name] of ['SAW', 'SQR', 'X9', 'BORG', 'YOLO', 'M-mm'].entries()) {
      await button(name).click()
      assert.equal(await read('Wave'), i)
      assert.equal(await button(name).getAttribute('aria-pressed'), 'true')
      assert.match(await wave.getAttribute('aria-valuetext'), i >= 2 ? /Legowelt/ : /^(Sawtooth|Square)$/)
      assert.equal(await keys(), upper)
      assert.equal(await read('Pattern'), 21)
    }
    await wave.press('ArrowLeft')
    assert.deepEqual(await panel.evaluate(el => el.writes.at(-1)), { audioSynthWave: 4 })
    await preset.selectOption('Tape chords')
    assert.equal(await read('Wave'), 4)
    await button('TRI').click()
    assert.equal(await wave.getAttribute('aria-valuetext'), 'Triangle')
    assert.equal(await read('Wave'), 0)
    await preset.selectOption('Acid · Frog hop')
    const knob = await wave.boundingBox()
    await page.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2)
    await page.mouse.down()
    await page.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2 - 52, { steps: 4 })
    await page.mouse.up()
    assert.equal(await read('Wave'), 2)
    await edit('Synth level', 31)
    await cursor.waitFor({ state: 'visible' })
    assert.equal(await cursor.evaluate(el => el.style.left), '40.625%')
    await edit('Seed', 893, 'Escape')
    assert.equal(await read('Seed'), 23)
    await edit('Seed', 73)
    await dial('Seed').press('ArrowRight')
    assert.equal(await read('Seed'), 74)
    await dial('Accents').press('End')
    await dial('Slides').press('Home')
    assert.equal(await panel.locator('.roll .accent').count(), 8)
    assert.equal(await panel.locator('.roll .slide').count(), 0)
    await dial('Slides').press('ArrowRight')
    assert.match(await fine.innerText(), /1 slide · 8 accents/)
    await dial('Slides').press('End')
    assert.equal(await panel.locator('.roll .slide').count(), 8)
    await dial('Rests').press('End')
    assert.equal(await panel.locator('.roll .low rect').count(), 16)
    await checkLamps()
    assert.equal(await keys(), upper)
    const plot = await dial('Filter peak').boundingBox()
    const cx = plot.x + plot.width / 2, cy = plot.y + plot.height / 2
    const writes = await panel.evaluate(el => el.writes.length)
    await page.mouse.move(cx, cy)
    await page.mouse.down()
    await page.mouse.move(cx, cy - 36, { steps: 5 })
    await page.mouse.up()
    assert.ok(await read('Tone') > tone)
    assert.ok(await panel.evaluate(el => el.writes.length) >= writes + 3)
    await button('Pin Seed').click()
    await button('Map LFO · Seed').click()
    await button('LFO D · Seed').click()
    await button('Map LFO · Seed').click()
    await checkSidechain(button('Sidechain · Resonance'), 'audioSynthPeak')
    await button('LFO A · Groove').click()
    assert.deepEqual(await panel.evaluate(el => el.actions), [
      ['pin-setting', 'audioSynthSeed'],
      ['map-lfo', { key: 'audioSynthSeed', bit: 8 }],
      ['map-lfo', { key: 'audioSynthPattern', bit: 1 }],
    ])
    await preset.selectOption('Acid · Frog hop')
    assert.equal(await read(''), 31)
    assert.equal(await read('Wave'), 2)
    assert.deepEqual(await panel.evaluate(el => [el.settings.audioTempo, el.settings.audioRoot, el.settings.audioLevel, el.settings.routes]),
      [91, 82, 39, { audioSynthWidth: 4 }])
    assert.ok(await panel.evaluate(el => el.writes.every(patch => Object.keys(patch).every(key => key.startsWith('audioSynth')))))
    const dry = { audioMixSynthDry: 0, audioMixSynthTapeA: -60, audioMixSynthTapeB: -60,
      audioTapeASolo: 0, audioTapeBSolo: 0, audioTapeALevel: -6, audioTapeBLevel: -6 }
    for (const [side, other, step] of [['A', 'B', 0], ['B', 'A', 16]]) {
      await panel.evaluate((el, step) => { el.step = step }, step)
      const solo = { ['audioTape' + side + 'Solo']: 1 }
      const send = { ['audioMixSynthTape' + side]: -9 }
      for (const [patch, reason, ready] of [
        [{}, 'Two-bar loop', true],
        [{ ...solo, ['audioMixSynthTape' + other]: -9 }, 'Return soloed · ' + side + ' send off', false],
        [{ ...solo, ...send }, 'Return soloed · ' + side, true],
        [{ audioMixSynthDry: -60, ...send }, 'Dry off · via ' + side, true],
      ]) {
        await write({ ...dry, ...patch })
        assert.equal(await status.innerText(), reason)
        assert.equal(await status.evaluate(el => el.hasAttribute('data-ready')), ready)
        assert.equal(await cursor.evaluate(el => el.hidden ? null : el.style.left), ready ? step * 100 / 32 + '%' : null)
      }
    }
    await panel.evaluate(el => { delete el.step })
    await write({ ...dry, audioMixSynthMute: 1 })
    assert.match(await status.innerText(), /muted/)
    await cursor.waitFor({ state: 'hidden' })
    await write({ audioMixSynthMute: 0, audioMixFallsSolo: 1 })
    assert.match(await status.innerText(), /soloed/)
    await write({ audioMixFallsSolo: 0, audioLevel: 0 })
    assert.match(await status.innerText(), /Master/)
    await write({ audioLevel: 39, routes: { audioSynth: 16 }, chainLanes: { audioSynth: 12 } })
    assert.match(await status.innerText(), /Next impact/)
    await cursor.waitFor({ state: 'visible' })
    assert.equal(await cursor.evaluate(el => el.style.left), '15.625%')
    assert.equal(await panel.locator('.roll .slide').count(), 0)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await cursor.waitFor({ state: 'hidden' })
    await write({ routes: {}, chainLanes: {} })
    await panel.evaluate(el => {
      el.theme('Amiga Workbench')
      el.style.width = '360px'
    })
    await button('Map LFO · Seed').click()
    assert.ok(await panel.evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')].every(slider =>
      slider.scrollWidth <= slider.clientWidth + 1)))
    await button('Map LFO · Seed').click()
    const seed = dial('Seed')
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await seed.tap()
    else await seed.click()
    assert.notEqual(await read('Seed'), 23)
    const issues = await panel.evaluate(async el => {
      const list = []
      const reads = el.reads
      const nodes = el.shadowRoot.querySelectorAll('header,.shell,.scope,.lamps,.rack,.bank,.wave,.explore,flow-slider,preset-picker,details,summary')
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [940, 900, 850, 820, 750, 650, 615, 530, 430, 390, 330, 270, 245]) {
          el.style.width = `${width}px`
          if (width <= 640 && el.shadowRoot.querySelector('.variation').offsetTop > el.shadowRoot.querySelector('.rack').offsetTop)
            list.push([theme, width, 'groove controls below sound rack'])
          for (const open of [false, true]) {
            el.shadowRoot.querySelector('details').open = open
            for (const node of [el, ...nodes]) {
              if (node.scrollWidth > node.clientWidth + 1)
                list.push([theme, width, open, node.param ?? node.className, node.scrollWidth, node.clientWidth])
            }
            if (width >= 850 && el.scrollHeight > 620) list.push([theme, width, open, el.scrollHeight])
          }
        }
      }
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      if (el.reads !== reads) list.push('idle poll')
      return list
    })
    assert.deepEqual(issues, [])
    console.log('Tiny Acid presets, Surprise me, Back, wave dial, Fine tune, mapping, clock and layouts passed')
  } finally {
    await panel.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: null })
  }
}
