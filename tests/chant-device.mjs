import { withSoundRoute } from './sound-route.mjs'
import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// A single long note leaves enough time to reshape all four resonances.
// Compare the samples with starting the same note on each target vowel.
async function checkChantAudio(page) {
  const report = await page.evaluate(async () => {
    const { audioNodes, createChant, defaults } = window.model
    const single = {
      ...defaults, audioChant: 75, audioTempo: 40, audioRoot: 110,
      audioChantMouth: 0, audioChantMotion: 0, audioChantHarmonics: 88,
      audioChantWidth: 0, audioChantPace: 0.5, audioChantGroup: 1, audioChantVibrato: 0, audioChantTurn: 0,
    }
    const check = (ok, message) => {
      if (!ok) throw new Error(`Chant · ${message}`)
    }
    const rms = y => Math.sqrt(y.reduce((sum, sample) => sum + sample * sample, 0) / y.length)
    const diff = (a, b) => rms(a.map((value, i) => value - b[i]))
    const peak = y => y.reduce((value, sample) => Math.max(value, Math.abs(sample)), 0)
    const rate = 48000
    const part = (y, t) => y.subarray(Math.round(t * rate), Math.round((t + 0.2) * rate))
    let duration = 0, highest = 0
    const start = performance.now()
    async function render(patch, seconds, changes = [], hz = rate) {
      const ctx = new OfflineAudioContext(2, Math.ceil(seconds * hz), hz)
      const nodes = audioNodes(ctx)
      const signal = ctx.createChannelMerger(2)
      signal.connect(ctx.destination)
      nodes.oscillator(330).connect(nodes.gain(0.02)).connect(signal, 0, 1)
      const noise = ctx.createBuffer(1, hz, hz)
      const samples = noise.getChannelData(0)
      let seed = 0.4
      for (let i = 0; i < hz; i++) {
        seed = (seed * 177.9) % 1
        samples[i] = (seed - 0.5) * 0.54
      }
      const voice = createChant(nodes, noise, signal)
      let s = { ...single, ...patch }
      voice.update(s)
      voice.schedule(s, 0, seconds)
      const waits = changes.map(([time]) => ctx.suspend(time))
      const work = ctx.startRendering()
      const readings = []
      let stopped = false
      for (const [i, [, edit]] of changes.entries()) {
        await waits[i]
        const before = voice.read()
        if (edit === 'reset') voice.reset()
        else if (edit === 'stop') {
          voice.stop()
          stopped = true
        } else {
          s = { ...s, ...edit }
          voice.update(s)
        }
        readings.push([before, voice.read()])
        await ctx.resume()
      }
      const buffer = await work
      if (!stopped) voice.stop()
      check(!voice.read(), 'a retired singer still reports a note')
      check(rms(buffer.getChannelData(1).subarray(-hz / 10)) > 0.01, 'sibling oscillator stopped')
      const y = buffer.getChannelData(0)
      duration += seconds
      highest = Math.max(highest, peak(y))
      check(highest < 1, 'nonfinite or unbounded output')
      return { y, readings }
    }

    const sweep = await render({}, 2.5, [0.45, 0.95, 1.45, 1.95].map((t, i) => [t, { audioChantMouth: (i + 1) * 25 }]))
    for (const [i, [before, after]] of sweep.readings.entries()) {
      check(before.note === 0 && after.note === 0 && before.phase === after.phase, 'note restarted')
      check(before.vowel === i * 25 && after.vowel === (i + 1) * 25, 'sustained target')
      check(before.level > 0.8, 'held envelope')
    }
    let error = 0
    for (let i = 0; i < 5; i++) {
      const fixed = await render({ audioChantMouth: 25 * i }, 2.5)
      const t = 0.2 + 0.5 * i, segment = part(sweep.y, t)
      check(rms(segment) > 0.015, 'empty vowel')
      error = Math.max(error, diff(segment, part(fixed.y, t)))
      if (i) check(diff(segment, part(sweep.y, t - 0.5)) > 0.01, 'inaudible transition')
    }
    check(error < 0.0001, 'the live vowel diverged from its steady timbre')
    // 200 ms spans exactly 22 glottal cycles at 110 Hz. Compare individual
    // harmonics at the rounded, open and bright ends of the same sweep.
    function harmonic(t, hz) {
      let x = 0, y = 0
      for (const [i, sample] of part(sweep.y, t).entries()) {
        const angle = 2 * Math.PI * hz * i / rate
        x += sample * Math.cos(angle)
        y += sample * Math.sin(angle)
      }
      return Math.hypot(x, y)
    }
    check(harmonic(0.2, 330) > 3 * harmonic(1.2, 330), 'oo first resonance')
    check(harmonic(1.2, 1210) > 3 * harmonic(0.2, 1210), 'ah second resonance')
    check(harmonic(2.2, 2200) > 2 * harmonic(1.2, 2200), 'ee second resonance')
    // With the scene root held still, Calm moves a fourth to a major
    // third. Its second syllable starts at +8 and should land at +7.
    const held = await render({ audioChantRegister: 5, audioChantBreath: 0 }, 6.1, [
      [0.6, { audioMood: 3 }], [1.8, { audioMood: 0 }], [3, { audioMood: 3 }],
    ])
    for (const [before, after] of held.readings)
      check(before.note === after.note && before.phase === after.phase && before.level === after.level, 'pitch edit restarted a note')
    function strength(at, step) {
      const hz = 110 * 2 ** (step / 12)
      const samples = held.y.subarray(Math.round(at * rate), Math.round((at + 0.5) * rate))
      let x = 0, y = 0
      for (const [i, sample] of samples.entries()) {
        const phase = 2 * Math.PI * hz * i / rate
        const windowed = sample * (1 - Math.cos(2 * Math.PI * i / samples.length))
        x += windowed * Math.cos(phase)
        y += windowed * Math.sin(phase)
      }
      return Math.hypot(x, y)
    }
    check(strength(1, 4) > 8 * strength(1, 5), 'sustained pitch missed Calm')
    check(strength(2.2, 5) > 8 * strength(2.2, 4), 'Off failed to restore the held pitch')
    check(strength(5, 7) > 8 * strength(5, 8), 'next pitch kept its old scale')
    const fast = { audioTempo: 120, audioChantPace: 1, audioChantMotion: 100 }
    const queued = await render(fast, 4.2, [
      [0.3, { audioChantMouth: 80 }], [0.92, {}], [3.36, {}], [3.91, { audioChantMotion: 0 }],
    ])
    const [[first, second], [next], [rest], [answer, flat]] = queued.readings
    check(first.vowel === 0 && second.vowel === 47, 'clipped contour failed to recover')
    check(next.note === 1 && next.vowel === 55, 'queued syllable was stale')
    check(rest.line === 0 && rest.note === undefined && rest.level === 0, 'breath timing')
    check(answer.line === 1 && answer.note === 0 && answer.vowel === 65 && flat.vowel === 80, 'answer bank')
    const fixed = await render({ ...fast, audioChantMouth: 80 }, 4.2)
    check(diff(part(fixed.y, 1.2), part(queued.y, 1.2)) < 0.0001, 'queued formants diverged')
    check(!peak((await render({ audioChant: 0 }, 0.3)).y), 'silent level')
    for (const stop of ['reset', 'stop']) {
      const result = await render({}, 0.9, [[0.35, stop]])
      check(rms(part(result.y, 0.1)) > 0.01 && peak(part(result.y, 0.65)) < 1e-6, stop)
      check(!result.readings[0][1], `${stop} left a stale cursor`)
    }
    for (const hz of [24000, 96000]) {
      const full = await render({
        audioTempo: 200, audioChantPace: 2, audioRoot: 330, audioChant: 100, audioChantRegister: 12,
        audioChantHarmonics: 100, audioChantBreath: 100, audioChantMotion: 100, audioChantGroup: 4,
        audioChantWidth: 100, audioChantTurn: 100, audioChantVibrato: 40, audioChantLegato: 100,
      }, 2.5, [[0.21, { audioChantMouth: 100 }], [1.5, { audioChantRegister: -12 }]], hz)
      check(rms(full.y) > 0.01, 'extreme setting silent')
    }
    return { rendered: +duration.toFixed(1), ms: Math.round(performance.now() - start), peak: highest, error }
  })
  console.log('Chant offline render', report)
}

export async function checkChant(page) {
  await checkChantAudio(page)
  const panel = page.locator('#chant-test')
  await page.evaluate(() => {
    const { defaults, palette, updateWindowStyle } = window.model
    const el = document.createElement('chant-studio')
    el.id = 'chant-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:500;width:900px;max-height:100dvh;overflow:auto'
    el.theme = name => updateWindowStyle(el.style, { ...defaults, ...palette(name), theme: name })
    el.theme('Lagoon')
    el.pins = []
    el.settings = { ...defaults, audioLevel: 39, audioTempo: 91, audioSynth: 35, routes: { audioChantWidth: 4 } }
    el.reads = 0
    el.writes = []
    el.actions = []
    el.reading = { line: 0, note: 0, vowel: 75, level: 0.7, phase: 0.5 }
    el.readVoice = () => ({ time: ++el.reads / 24, ...el.reading })
    el.beatClock = () => 7
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = { ...el.settings, ...detail }
    })
    for (const name of ['instrument-note', 'map-lfo', 'pin-setting', 'toggle-audio', 'get-audio'])
      el.addEventListener(name, ({ detail }) => el.actions.push([name, detail]))
    document.body.append(el)
  })

  const button = name => panel.getByRole('button', { name, exact: true })
  const dial = name => panel.getByRole('slider', { name, exact: true })
  const read = key => panel.evaluate((el, field) => el.settings[`audioChant${field}`], key)
  const count = () => panel.evaluate(el => el.writes.length)
  const preset = panel.getByRole('combobox', { name: 'Chant preset' })
  const melody = panel.getByRole('combobox', { name: 'Chant melody' })
  const pad = panel.getByRole('group', { name: 'Vowel and register' })
  const glass = pad.locator('scene-glass')
  const still = glass.getByRole('img', { name: 'Moonrise at the twin falls' })
  const status = panel.locator('.status')
  const light = panel.locator('.sounding')
  const cursor = panel.locator('.cursor')
  const edit = async (name, value, key = 'Enter') => {
    await button(`Edit value · ${name}`).click()
    const field = panel.getByLabel(`Exact value · ${name}`)
    await field.fill(String(value))
    await field.press(key)
  }
  try {
    assert.equal(await count(), 0)
    assert.match(await status.innerText(), /off or paused/)
    await still.waitFor({ state: 'visible' })
    assert.ok(await still.evaluate(async img => { await img.decode(); return img.naturalWidth > 0 }))
    // Scene frames must not depend on starting the audio context.
    await panel.evaluate(el => {
      el.attached = el.released = 0
      el.watchVideo = (_, view) => {
        el.attached++
        el.view = view
        return () => el.released++
      }
      el.camera = {
        matrixWorld: { elements: [1,0,0,0, 0,1,0,0, 0,0,1,0, -.72,3.24,20,1] },
        projectionMatrix: { elements: [1,0,0,0, 0,1.6,0,0, 0,0,1,0, 0,0,0,1] },
      }
    })
    await glass.getByRole('img', { name: 'Waterfall from the scene camera' }).waitFor({ state: 'visible' })
    await panel.evaluate(el => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const [crop, shifted, rate] = await panel.evaluate(el => {
      const first = el.view.cut()
      el.camera.matrixWorld.elements[12] += 2
      return [first, el.view.cut(), el.view.rate]
    })
    assert.ok(crop.across > 0 && crop.down > 0)
    assert.ok(Math.abs(crop.width * 1.6 / crop.height - crop.across / crop.down) < 1e-6)
    assert.ok(shifted.x < crop.x)
    assert.equal(rate, 20)
    assert.equal(await panel.getByRole('slider').count(), 15)
    for (const source of ['LFO A', 'LFO B', 'LFO C', 'LFO D', 'Sidechain'])
      assert.equal(await panel.getByRole('button', { name: new RegExp(`^${source} · `) }).count(), 16)
    await panel.evaluate(el => { el.running = true })
    assert.match(await status.innerText(), /Raise Level/)
    assert.equal(await panel.evaluate(el => el.reads), 0)
    for (const name of ['Gregorian line', 'Open fifth', 'Glass throat', 'Round dance', 'Deep answer', 'Thai response']) {
      const before = await count()
      await preset.selectOption(name)
      assert.equal(await preset.inputValue(), name)
      await preset.selectOption(name)
      assert.equal(await count(), before + 1)
      assert.ok(await read('') > 0, 'a chosen sound can be heard')
      assert.equal(await panel.evaluate(el => Object.keys(el.writes.at(-1)).length), 16)
    }
    await panel.evaluate(el => { el.settings = { ...el.settings, audioChant: 0 }; el.reads = 0 })
    assert.equal(await read('Group'), 4)
    await melody.selectOption({ index: 3 })
    assert.deepEqual(await panel.evaluate(el => el.writes.at(-1)), { audioChantStyle: 3 })
    assert.equal(await preset.inputValue(), '')
    await dial('Vowel movement').press('Home')
    assert.equal(await read('Motion'), 0)
    await edit('Vowel centre', 12, 'Escape')
    assert.equal(await read('Mouth'), 56)
    await edit('Vowel centre', 37)
    await pad.press('ArrowRight')
    await pad.press('Shift+ArrowLeft')
    await pad.press('ArrowUp')
    assert.equal(await read('Mouth'), 28)
    assert.equal(await read('Register'), 1)
    const track = await panel.locator('.track').boundingBox()
    const padBox = await pad.boundingBox()
    const x = percent => track.x + track.width * percent / 100
    const y = padBox.y + padBox.height / 2
    // Modulation can move the live value independently of the brass handle.
    await panel.evaluate(el => {
      el.base = el.settings
      el.settings = { ...el.settings, audioChantMouth: 82, audioChantRegister: -7 }
    })
    await pad.press('ArrowUp')
    assert.deepEqual(await panel.evaluate(el => el.writes.at(-1)), { audioChantRegister: 2 })
    const falls = await glass.boundingBox()
    await page.mouse.move(falls.x + falls.width / 2, y)
    await page.mouse.down()
    await page.mouse.move(x(74), y - 32)
    assert.deepEqual(await panel.evaluate(el => el.writes.at(-1)), { audioChantMouth: 74, audioChantRegister: 4 })
    await panel.evaluate(el => { el.base = el.settings })
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await panel.evaluate(el => el.writes.at(-1)), { audioChantMouth: 28, audioChantRegister: 1 })
    await panel.evaluate(el => { el.base = undefined })
    await withSoundRoute(panel, 'audioChantMouth', .3, { audioChantMouth: 20 }, async ({ read, unlink }) => {
      assert.deepEqual(await read(), [20, 50])
      await page.mouse.move(x(30), y)
      await page.mouse.down()
      try {
        await page.mouse.move(x(40), y)
        assert.deepEqual(await read(), [40, 70])
        await page.keyboard.press('Escape')
      } finally { await page.mouse.up() }
      assert.deepEqual(await read(), [20, 50])
      await unlink()
      assert.deepEqual(await read(), [20, 20])
    })
    // A second editor takes the vowel. Only our register move should roll back.
    await page.mouse.move(falls.x + falls.width / 2, y)
    await page.mouse.down()
    try {
      await page.mouse.move(x(74), y - 32)
      assert.equal(await read('Register'), 4)
      await panel.evaluate(el => { el.settings = { ...el.settings, audioChantMouth: 73 } })
      await page.keyboard.press('Escape')
    } finally { await page.mouse.up() }
    assert.deepEqual([await read('Mouth'), await read('Register')], [73, 1])
    await panel.evaluate(el => { el.settings = { ...el.settings, audioChantMouth: 28 } })
    const before = await count()
    await page.mouse.move(x(10), y)
    await page.mouse.down()
    await page.mouse.move(x(88), y - 36, { steps: 7 })
    assert.equal(await read('Mouth'), 88)
    assert.equal(await read('Register'), 4)
    assert.ok(await count() >= before + 4)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('Mouth'), 28)
    assert.equal(await read('Register'), 1)
    await page.mouse.move(x(45), y)
    await page.mouse.down()
    await page.mouse.move(x(27), y + 30)
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await page.mouse.up()
    assert.equal(await read('Mouth'), 28)
    assert.equal(await read('Register'), 1)
    await page.mouse.move(x(0), track.y + 3)
    await page.mouse.down()
    await page.mouse.move(x(63), y, { steps: 3 })
    await page.mouse.up()
    assert.deepEqual(await panel.evaluate(el => el.writes.at(-1)), { audioChantMouth: 63 })
    assert.equal(await read('Register'), 1)
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(x(100), y)
    else await page.mouse.click(x(100), y)
    assert.equal(await read('Mouth'), 100)
    await button('Pin Vowel centre').click()
    await button('LFO A · Chant melody').click()
    await toggleSidechain(button('Sidechain · Register'))
    assert.deepEqual(await panel.evaluate(el => el.actions), [
      ['pin-setting', 'audioChantMouth'],
      ['map-lfo', { key: 'audioChantStyle', bit: 1 }],
      ['map-lfo', { key: 'audioChantRegister', bit: 16 }],
    ])
    assert.equal(await panel.evaluate(el => el.reads), 0)
    await edit('Level', 28)
    await light.waitFor({ state: 'visible' })
    assert.equal(await light.evaluate(el => el.style.left), '75%')
    const position = await cursor.evaluate(el => el.style.left)
    const image = await pad.locator('canvas.singer').evaluate(canvas => canvas.toDataURL())
    await panel.evaluate(el => { el.reading = { line: 1, phase: 0.2, level: 0 } })
    await light.waitFor({ state: 'hidden' })
    assert.ok(await cursor.isVisible())
    assert.notEqual(await cursor.evaluate(el => el.style.left), position)
    assert.ok(await pad.locator('canvas.singer').evaluate((canvas, first) => canvas.toDataURL() !== first, image))
    await panel.evaluate(el => { el.reading = { line: 2, note: 1, vowel: 24, phase: 0.4, level: 0.7 } })
    await light.waitFor({ state: 'visible' })
    await cursor.waitFor({ state: 'visible' })
    assert.equal(await read('Mouth'), 100)
    await preset.selectOption('Thai response')
    assert.equal(await read(''), 28)
    await panel.evaluate(el => { el.settings = { ...el.settings, audioMixChantMute: 1 } })
    assert.match(await status.innerText(), /muted/)
    await cursor.waitFor({ state: 'hidden' })
    await panel.evaluate(el => { el.settings = { ...el.settings, audioMixChantMute: 0, audioMixFallsSolo: 1 } })
    assert.match(await status.innerText(), /soloed/)
    await panel.evaluate(el => { el.settings = { ...el.settings, audioMixFallsSolo: 0, audioLevel: 0 } })
    assert.match(await status.innerText(), /Master/)
    await panel.evaluate(el => {
      el.settings = { ...el.settings, audioLevel: 39, audioMixChantDry: -60, audioMixChantTapeA: -60, audioMixChantTapeB: -60 }
    })
    assert.match(await status.innerText(), /Dry and sends off/)
    assert.deepEqual(await panel.evaluate(el => [el.attached, el.released]), [1, 0])
    await panel.evaluate(el => el.view.failed())
    await still.waitFor({ state: 'visible' })
    await panel.evaluate(el => { el.watchVideo = el.watchVideo.bind(el) })
    await glass.getByRole('img', { name: 'Waterfall from the scene camera' }).waitFor({ state: 'visible' })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await still.waitFor({ state: 'visible' })
    assert.deepEqual(await panel.evaluate(el => [el.attached, el.released]), [2, 2])
    await panel.evaluate(el => { el.settings = { ...el.settings, audioLevel: 39, audioMixChantDry: 0 } })
    await cursor.waitFor({ state: 'hidden' })
    assert.deepEqual(await panel.evaluate(el => [el.settings.audioTempo, el.settings.audioSynth, el.settings.routes]),
      [91, 35, { audioChantWidth: 4 }])
    assert.equal(await panel.evaluate(el => el.actions.length), 3)
    assert.ok(await panel.evaluate(el => el.writes.every(patch => Object.keys(patch).every(key => key.startsWith('audioChant')))))
    const issues = await panel.evaluate(async el => {
      const problems = []
      const reads = el.reads
      const nodes = el.shadowRoot.querySelectorAll('header,.cabinet,.pad,.console,.bank,flow-slider,preset-picker,.device-choice')
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [940, 900, 850, 820, 755, 650, 615, 560, 500, 390, 330, 270, 245]) {
          el.style.width = `${width}px`
          for (const node of [el, ...nodes]) {
            if (node.scrollWidth > node.clientWidth + 1)
              problems.push([theme, width, node.param ?? node.className, node.scrollWidth, node.clientWidth])
          }
          if (width >= 850 && el.scrollHeight > 620) problems.push([theme, width, el.scrollHeight])
        }
      }
      await new Promise(resolve => setTimeout(resolve, 100))
      if (el.reads !== reads) problems.push('idle poll')
      return problems
    })
    assert.deepEqual(issues, [])
    console.log('Chant presets, pitch and vowel gestures, keyboard, routing, live notes and layouts passed')
  } finally {
    await panel.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: null })
  }
}
