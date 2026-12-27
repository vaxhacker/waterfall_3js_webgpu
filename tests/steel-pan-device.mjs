import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// Exercise the real voice and scheduler API without a speaker or a live
// AudioContext. The shared interface fixture exposes these three imports.
async function checkSteelSound(page, recipes) {
  const audio = await page.evaluate(async presets => {
    const { audioNodes, createSteelPan, defaults } = window.model
    const base = { ...defaults, audioSteel: 74, audioTempo: 120 }
    async function render(patch, options = {}) {
      const s = { ...base, ...patch }
      const { rate = 48000, seconds = 2.4, strokes = 16, manual = 0, noteIndex = 7, stop } = options
      const ctx = new OfflineAudioContext(2, Math.ceil(rate * seconds), rate)
      const nodes = audioNodes(ctx)
      const voice = createSteelPan(nodes, ctx.destination)
      const tick = 15 / s.audioTempo
      const t0 = performance.now()
      voice.update(s, 0)
      for (let i = 0; i < strokes; i++) {
        voice.pulse(s, i, 0.03 + tick * (i + (i % 2) * s.audioSwing / 100), tick)
      }
      for (let i = 0; i < manual; i++) voice.play(noteIndex, 1)
      const ms = performance.now() - t0
      const early = voice.read()?.note
      const paused = stop && ctx.suspend(0.072)
      const result = ctx.startRendering()
      let note
      if (paused) {
        await paused
        note = voice.read()?.note
        if (stop === 'level') voice.update({ ...s, audioSteel: 0 }, 0.072)
        if (stop === 'pause') voice.silence()
        if (stop === 'close') voice.close()
        if (stop === 'manual') voice.update({ ...s, audioSteelHits: 0 }, 0.072)
        await ctx.resume()
      }
      const buffer = await result
      voice.close()
      voice.close()
      const left = buffer.getChannelData(0)
      const right = buffer.getChannelData(1)
      const peak = left.reduce((p, value, i) => Math.max(p, Math.abs(value), Math.abs(right[i])), 0)
      const energy = (x, from = 0, to = seconds) => x.subarray(Math.floor(from * rate), Math.floor(to * rate))
        .reduce((p, sample) => p + sample * sample, 0) / rate
      return {
        ms, peak, early, note, left: energy(left), right: energy(right),
        tail: energy(left, 0.14) + energy(right, 0.14),
        onBeat: energy(left, 0.53, 0.61), afterBeat: energy(left, 0.64, 0.71),
        swing: energy(left, 0.214, 0.246), straight: energy(left, 0.159, 0.201),
      }
    }
    const quarters = { audioSteelHits: 4, audioSteelRing: 0.2 }
    const manual = { audioSteelHits: 0 }
    const extreme = {
      audioSteel: 100, audioSteelHits: 16, audioSteelRing: 2.5, audioSteelBloom: 100,
      audioSteelReach: 10, audioSteelMallet: 100, audioRoot: 330, audioTempo: 200,
    }
    return {
      // On a fourths layout, every generated scale degree occupies
      // the right half or the centreline. Measure complete phrases.
      phrases: await Promise.all(presets.filter(s => s.audioSteelHits).flatMap(patch =>
        [0, 7].map(audioMood => render({ ...patch, audioMood, audioTempo: 112 }, { strokes: 64, seconds: 9 })))),
      leftSide: await render(manual, { manual: 1, noteIndex: 5 }),
      normal: await render({}),
      again: await render({}),
      half: await render({ audioSteel: 37 }),
      slow: await render({ ...quarters, audioTempo: 96 }),
      fast: await render(quarters),
      swung: await render({ audioSteelHits: 16, audioSteelRing: 0.2, audioSwing: 50 }),
      muted: await render({ audioSteel: 0 }, { manual: 1 }),
      rest: await render(manual),
      played: await render(manual, { manual: 1 }),
      switched: await render(quarters, { stop: 'manual' }),
      level: await render(extreme, { stop: 'level', strokes: 8 }),
      pause: await render(extreme, { stop: 'pause', strokes: 16 }),
      close: await render(extreme, { stop: 'close', strokes: 16 }),
      stress: await Promise.all([32000, 44100, 48000, 96000].map(rate => render(extreme, { rate, strokes: 32, manual: 10 }))),
    }
  }, recipes)
  assert.equal(audio.phrases.length, 8)
  for (const phrase of audio.phrases) {
    assert.ok(phrase.left > 0 && phrase.right > 0)
    assert.ok(Math.abs(10 * Math.log10(phrase.right / phrase.left)) < 0.5)
  }
  assert.ok(audio.leftSide.left > audio.leftSide.right * 1.5)
  assert.ok(audio.normal.peak > 0.05)
  assert.ok(Math.abs(audio.normal.left - audio.again.left) < 1e-9)
  assert.ok(Math.abs(audio.normal.right - audio.again.right) < 1e-9)
  assert.ok(Math.abs(audio.half.peak * 2 - audio.normal.peak) < 1e-5)
  assert.equal(audio.normal.early, undefined)
  assert.ok(audio.fast.onBeat > audio.fast.afterBeat * 10)
  assert.ok(audio.slow.afterBeat > audio.slow.onBeat * 10)
  assert.ok(audio.swung.swing > audio.swung.straight * 10)
  assert.equal(audio.rest.peak, 0)
  assert.equal(audio.muted.peak, 0)
  assert.ok(audio.played.right > audio.played.left * 1.5)
  assert.ok(audio.switched.tail < audio.fast.tail * 0.001)
  for (const stopped of [audio.level, audio.pause, audio.close]) {
    assert.equal(stopped.note, 0)
    assert.ok(stopped.peak > 0.1)
    assert.equal(stopped.tail, 0)
  }
  for (const { peak, left, right } of audio.stress) {
    assert.ok(peak > 0.37 && peak <= 0.8)
    assert.ok(left > 0.002 && right > 0.002)
  }
  console.log('Steel pan, 42 strikes at 48 kHz', audio.stress[2].ms.toFixed(2), 'ms to schedule, peak', audio.stress[2].peak.toFixed(3))
}

async function checkSteelPhrase(host) {
  const frames = await host.evaluate(async el => {
    const { createSteelPan, audioNodes } = window.model
    const { running, settings, beatClock, readVoice } = el
    const ctx = new OfflineAudioContext(2, 48000 * 7, 48000)
    const voice = createSteelPan(audioNodes(ctx), ctx.destination)
    const scene = { ...settings, audioSteel: 65, audioSteelHits: 8, audioSteelReach: 5, audioSteelRing: .2 }
    const strikes = []
    // Like SoundStudio, transpose the root for the voice only. Eight hits
    // land on even steps, spaced far enough apart for each strike to decay.
    for (const [bar, [audioMood, key]] of [[7, -4], [1, 2], [0, 0]].entries()) {
      const score = { ...scene, audioMood, audioRoot: scene.audioRoot * 2 ** (key / 12) }
      voice.update(score)
      for (let tick = bar * 16; tick < (bar + 1) * 16; tick += 2) {
        voice.pulse(score, tick, tick * .128 + .008, .128)
        strikes.push({ tick, audioMood, key, at: ctx.suspend(tick * .128 + .04) })
      }
    }
    const hand = ctx.suspend(6.25)
    strikes.push({ tick: 48, audioMood: 7, key: -4, at: ctx.suspend(6.3) })
    const result = []
    const rendering = ctx.startRendering()
    let frame
    el.running = true
    el.readVoice = () => frame
    for (const { tick, audioMood, key, at } of strikes) {
      const manual = tick === 48
      if (manual) {
        await hand
        voice.update({ ...scene, audioMood, audioSteelHits: 0, audioRoot: scene.audioRoot * 2 ** (key / 12) })
        voice.play(2, 1)
        await ctx.resume()
      }
      await at
      frame = voice.read()
      el.beatClock = () => tick
      el.settings = { ...scene, audioMood, audioSteelHits: manual ? 0 : 8 }
      await el.updateComplete
      const marked = Array.from(el.shadowRoot.querySelectorAll('[data-scale]'), n => Number(n.dataset.note))
      const hz = el.shadowRoot.querySelector('.hz').textContent
      result.push({ tick, audioMood, key, marked, hz, note: frame?.note })
      await ctx.resume()
    }
    await rendering
    voice.close()
    Object.assign(el, { running, settings, beatClock, readVoice })
    return result
  })
  for (const frame of frames) {
    const { tick, audioMood, key, marked, note, hz } = frame
    const scale = audioMood === 7 ? [0, 1, 3, 7, 8, 12] : [0, 2, 4, 7, 9, 12]
    assert.deepEqual(marked.sort((a, b) => a - b), tick === 48 ? [] : scale)
    if (tick === 48) assert.equal(note, 1, 'Dark lowers a hand strike on the second semitone')
    else assert.ok(marked.includes(note), JSON.stringify(frame))
    assert.equal(hz, (220 * 2 ** ((key + note) / 12)).toFixed(1) + ' Hz', JSON.stringify(frame))
  }
}

export async function checkSteelPan(page) {
  await page.evaluate(() => {
    const { defaults, palette, updateWindowStyle } = window.model
    const pan = document.createElement('steel-pan')
    pan.id = 'steel-test'
    pan.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(900px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    pan.pins = []
    pan.settings = { ...defaults, audioLevel: 29, audioRoot: 110, audioTempo: 107 }
    pan.running = false
    pan.theme = name => updateWindowStyle(pan.style, { ...defaults, ...palette(name), theme: name })
    pan.theme('Lagoon')
    pan.writes = []
    pan.notes = []
    pan.signals = []
    pan.addEventListener('tune', ({ detail }) => {
      pan.writes.push(detail)
      pan.settings = { ...pan.settings, ...detail }
    })
    pan.addEventListener('instrument-note', ({ detail }) => pan.notes.push(detail))
    for (const type of ['toggle-audio', 'get-audio', 'pin-setting', 'map-lfo'])
      pan.addEventListener(type, event => pan.signals.push([type, event.detail]))
    document.body.append(pan)
  })
  const host = page.locator('#steel-test')
  const dial = name => host.getByRole('slider', { name, exact: true })
  const button = name => host.getByRole('button', { name, exact: true })
  const note = number => host.locator(`[data-note="${number}"]`)
  const read = name => host.evaluate((e, key) => e.settings[key], name)
  const played = () => host.evaluate(e => e.notes)
  const writes = () => host.evaluate(e => e.writes.length)
  const picker = host.getByRole('combobox', { name: 'Steel pan preset' })
  const status = host.locator('.rhythm strong')
  try {
    const recipes = await host.locator('preset-picker').evaluate(el => el.recipes.map(item => item.patch))
    await checkSteelSound(page, recipes)
    assert.equal(await writes(), 0)
    assert.equal(await host.locator('[data-note][tabindex="0"]').count(), 1)
    assert.equal(await host.locator('[data-scale]').count(), 8)
    await checkSteelPhrase(host)
    assert.equal(await host.locator('[data-note]').count(), 25)
    assert.equal(await host.getByRole('slider').count(), 6)
    assert.equal(await host.locator('.pattern i[data-hit]').count(), 5)
    assert.match(await status.innerText(), /off|paused/)
    const quiet = await note(12).boundingBox()
    await page.mouse.move(quiet.x + quiet.width / 2, quiet.y + quiet.height / 2)
    await page.mouse.down()
    assert.equal(await note(12).getAttribute('data-held'), '')
    assert.equal(await host.locator('.pitch').innerText(), 'A4')
    await page.mouse.up()
    assert.equal(await host.locator('[data-held]').count(), 0)
    await page.keyboard.down('Space')
    assert.equal(await note(12).getAttribute('data-key'), '')
    assert.equal(await note(12).locator('.focus').evaluate(el => getComputedStyle(el).opacity), '0', 'no border around the chosen note')
    await page.keyboard.up('Space')
    assert.equal(await host.locator('[data-key]').count(), 0)
    await page.keyboard.down('Enter')
    await page.keyboard.press('ArrowDown')
    assert.equal(await host.locator('[data-key]').count(), 0)
    await page.keyboard.up('Enter')
    assert.equal(await writes(), 0)
    await host.evaluate(e => { e.running = true })
    assert.match(await status.innerText(), /Raise Level/)
    await note(0).click()
    assert.deepEqual(await played(), [])
    const level = dial('Level')
    const box = await level.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 68, { steps: 5 })
    await page.mouse.up()
    assert.ok(await writes() > 2 && await read('audioSteel') > 40)
    assert.match(await status.innerText(), /Rhythm on/)
    await host.evaluate(e => { e.running = false })
    await note(0).click()
    assert.deepEqual(await played(), [])
    await host.evaluate(e => { e.running = true })
    await note(0).press('ArrowRight')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('Shift+Enter')
    assert.deepEqual(await played(), [{ note: 19, velocity: 0.43 }])
    await page.keyboard.press('Home')
    await page.keyboard.press('Space')
    assert.equal((await played()).at(-1).note, 0)
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    assert.equal((await played()).at(-1).note, 24)
    const origin = await note(0).boundingBox()
    const centre = await note(24).boundingBox()
    await page.mouse.move(origin.x + origin.width / 2, origin.y + origin.height / 2)
    await page.mouse.down()
    await page.mouse.move(centre.x + centre.width / 2, centre.y + centre.height / 2, { steps: 9 })
    await page.mouse.up()
    assert.deepEqual((await played()).slice(-3).map(hit => hit.note), [0, 12, 24])
    // One pointer event traverses the inner ring in either direction.
    await page.mouse.down()
    await page.mouse.move(origin.x + origin.width / 2, origin.y + origin.height / 2)
    await page.mouse.up()
    assert.deepEqual((await played()).slice(-3).map(hit => hit.note), [24, 12, 0])
    assert.equal(await host.locator('[data-held]').count(), 0)
    const client = await page.context().newCDPSession(page)
    try {
      const touch = (type, touchPoints) => client.send('Input.dispatchTouchEvent', { type, touchPoints })
      const points = [origin, centre].map(({ x, y, width, height }, id) => ({ id, x: x + width / 2, y: y + height / 2 }))
      const start = (await played()).length
      await touch('touchStart', points)
      assert.equal(await host.locator('[data-held]').count(), 2)
      await touch('touchCancel', [])
      // Under load Chrome can acknowledge CDP before delivering pointercancel.
      await host.locator('[data-held]').first().waitFor({ state: 'detached' })
      assert.equal(await host.locator('[data-held]').count(), 0)
      assert.deepEqual((await played()).slice(start).map(hit => hit.note), [0, 24])
      const stylus = (type, force) => client.send('Input.dispatchMouseEvent', {
        ...points[1], type, force, button: 'left', pointerType: 'pen', buttons: force ? 1 : 0,
      })
      for (const force of [0.15, 0.9]) {
        await stylus('mousePressed', force)
        await stylus('mouseReleased', 0)
      }
      const [soft, hard] = (await played()).slice(start + 2)
      assert.ok(soft.velocity < 0.4 && hard.velocity > 0.9)
    } finally {
      await client.detach()
    }
    const volume = await read('audioSteel')
    const apply = button('Apply Steel pan preset')
    await picker.focus()
    await picker.press('Escape')
    assert.equal(await picker.inputValue(), 'Sea breeze')
    for (const name of ['Soft rain', 'Double time', 'Low tide', 'Sea breeze', 'By hand']) {
      const changes = await writes()
      await picker.selectOption(name)
      assert.equal(await writes(), changes + 1)
      assert.equal(await read('audioSteel'), volume)
      assert.equal(await apply.count(),0)
    }
    assert.equal(await host.locator('.pattern i[data-hit]').count(), 0)
    assert.match(await status.innerText(), /by hand/)
    assert.equal(await host.locator('[data-scale]').count(), 0)
    await host.evaluate(e => {
      e.readVoice = () => ({ time: 1, note: 12, level: 0.75, points: [[12, 0.75]] })
    })
    const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
    assert.equal(await host.locator('[data-ring]').count(), reduced ? 0 : 12)
    await host.evaluate(e => { e.readVoice = undefined })
    await note(5).click()
    assert.equal((await played()).at(-1).note, 5)
    await dial('Hits per bar').press('ArrowRight')
    assert.equal(await picker.inputValue(), '')
    assert.equal(await host.locator('.pattern i[data-hit]').count(), 1)
    await dial('Hits per bar').press('End')
    assert.equal(await host.locator('.pattern i[data-hit]').count(), 16)
    await dial('Reach').press('Home')
    assert.equal(await read('audioSteelReach'), 0)
    assert.equal(await host.locator('[data-scale]').count(), 1)
    assert.equal(await note(0).getAttribute('data-scale'), '')
    await button('Edit value · Ring').click()
    const exact = host.getByLabel('Exact value · Ring')
    await exact.fill('1.67')
    await exact.press('Enter')
    assert.equal(await read('audioSteelRing'), 1.67)
    await button('Pin Level').click()
    await button('LFO B · Mallet').click()
    await checkSidechain(button('Sidechain · Bloom'), 'audioSteelBloom')
    await host.evaluate(e => {
      e.settings = { ...e.settings, audioRoot: 220, audioMixSteelMute: 1 }
      e.beatClock = () => 26
      e.readVoice = () => ({ time: 1, note: 12, points: [[12, 0.9]] })
    })
    assert.match(await status.innerText(), /muted/)
    assert.equal(await host.locator('.pitch').innerText(), 'A5')
    assert.equal(await host.locator('.pattern i:nth-child(11)[data-now]').count(), 1)
    assert.match(await note(0).getAttribute('aria-label'), /A4.*440/)
    await level.press('Home')
    assert.equal(await read('audioSteel'), 0)
    assert.equal(await host.locator('.pattern [data-now]').count(), 0)
    assert.equal(await read('audioTempo'), 107)
    assert.equal(await read('audioLevel'), 29)
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioSteel'],
      ['map-lfo', { key: 'audioSteelMallet', bit: 2 }],
    ])
    assert.ok(await host.evaluate(e => e.writes.every(patch => Object.keys(patch).every(key => key.startsWith('audioSteel')))))
    const overflow = await host.evaluate(el => {
      const errors = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [900, 784, 650, 617, 600, 390, 350, 270, 245]) {
          el.style.width = `${width}px`
          for (const node of [el, ...el.shadowRoot.querySelectorAll('section, .display, .desk, flow-slider, preset-picker')])
            if (node.scrollWidth > node.clientWidth + 1)
              errors.push([theme, width, node.param ?? node.localName, node.scrollWidth, node.clientWidth])
        }
      }
      return errors
    })
    assert.deepEqual(overflow, [])
    const layout = await host.evaluate(async e => {
      const problems = []
      const source = e.settings
      const root = e.shadowRoot
      const geometry = () => [...root.querySelectorAll('section, .pan, .display, flow-slider')].map(node => {
        const { x, y, width, height } = node.getBoundingClientRect()
        return [x, y, width, height].map(Math.round).join('/')
      }).join(' ')
      e.scrollTop = 0
      for (const width of [245, 350, 390, 618, 650, 900]) {
        e.style.width = `${width}px`
        let expected
        for (const patch of [
          { audioSteel: 0 }, { audioSteel: 80, audioSteelHits: 0 },
          { audioSteel: 80, audioSteelHits: 16, audioLevel: 0, audioRoot: 330, audioTempo: 200 },
        ]) {
          e.settings = { ...source, audioMixSteelMute: 0, ...patch }
          await e.updateComplete
          const current = geometry()
          if (expected && expected !== current) problems.push([width, 'moving controls'])
          expected = current
        }
        for (const field of root.querySelectorAll('[data-note]')) {
          const { x, y, width: w, height: h } = field.getBoundingClientRect()
          const target = root.elementFromPoint(x + w / 2, y + h / 2)
          if (target?.closest('[data-note]') !== field) problems.push([width, field.dataset.note])
        }
      }
      return problems
    })
    assert.deepEqual(layout, [])
  } finally {
    await host.evaluate(el => el.remove())
  }
}
