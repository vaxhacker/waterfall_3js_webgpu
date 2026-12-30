import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

async function renderRadio(page) {
  const result = await page.evaluate(async () => {
    const { defaults, controls, audioNodes, createSpirit } = window.model
    const normal = { ...defaults, audioSpirit: 100 }
    const keys = Object.keys(controls).filter(key => key.startsWith('audioSpirit'))
    const maxima = Object.fromEntries(keys.map(key => [key, controls[key][2]]))
    async function render(patch, rate = 48000, seconds = 1) {
      const ctx = new OfflineAudioContext(2, rate * seconds, rate)
      const voice = createSpirit(audioNodes(ctx), ctx.destination)
      voice.update({ ...normal, ...patch }, 0)
      const start = performance.now()
      const audio = await ctx.startRendering()
      const cost = (performance.now() - start) / seconds
      const left = audio.getChannelData(0), right = audio.getChannelData(1)
      let peak = 0, energy = 0, stereo = 0
      for (let i = 0; i < left.length; i++) {
        peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
        energy += left[i] ** 2 + right[i] ** 2
        stereo += (left[i] - right[i]) ** 2
      }
      const frame = voice.read()
      voice.close()
      const spectrum = frame?.spectrum
      return { peak, rms: Math.sqrt(energy / (left.length * 2)), stereo, cost,
        loudestBand: spectrum?.indexOf(Math.max(...spectrum)),
        bins: spectrum?.length, floor: spectrum && Math.max(...spectrum),
        frequency: frame?.points[0][0], reduction: frame?.points[0][1], left }
    }

    const { left, ...base } = await render({})
    const changes = {}
    for (const key of [...keys, 'audioTempo', 'audioRoot']) {
      const { left: next } = await render({ [key]: key === 'audioSpirit' ? 10 : controls[key][2] })
      changes[key] = next.reduce((energy, x, i) => energy + (x - left[i]) ** 2, 0)
    }
    const difference = (await render({})).left.reduce((v,x,i) => Math.max(v, Math.abs(x-left[i])),0)
    const extremes = []
    for (const rate of [32000, 44100, 48000, 96000]) {
      const high = await render({ ...maxima, audioSpiritHold: 0, audioTempo: 200,
        audioSpiritCycle: 2, audioRoot: 330, audioSpiritSwell: 0, audioSpiritCompress: 0 }, rate)
      extremes.push([high.peak, high.rms, high.frequency])
    }
    // A narrow passband isolates the 6218 kHz beacon. Count cycles in
    // the second half of the recording, after the output trim settles.
    const pitched = { audioSpiritStatic: 0, audioSpiritInterference: 0, audioSpiritWash: 0,
      audioSpiritHold: 1, audioSpiritWidth: 20, audioSpiritSwell: 0, audioSpiritWhistle: 100,
      audioSpiritCompress: 0, audioRoot: 110 }
    const atCenter = await render(pitched)
    const edge = await render({ ...pitched, audioSpiritTune: 6228 })
    const off = await render({ ...pitched, audioSpiritTune: 6250 })
    const count = samples => 2 * samples.reduce((n, x, i) =>
      n + (i >= samples.length / 2 && x > 0 && samples[i - 1] <= 0 ? 1 : 0), 0)
    const fast = await render({ audioTempo: 192 }, 48000, 0.5)
    const compressed = await render({ audioSpiritCompress: 100 })
    const zero = await render({ audioSpirit: 0 })

    // Pause, re-arm and retire without disconnecting a neighbouring source.
    const ctx = new OfflineAudioContext(2, 48000, 48000)
    const nodes = audioNodes(ctx)
    const other = nodes.track(ctx.createConstantSource())
    other.offset.value = 0.0625
    other.connect(ctx.destination)
    other.start()
    const voice = createSpirit(nodes, ctx.destination)
    voice.update(normal, 0)
    const stops = [0.1, 0.25, 0.4, 0.58, 0.74].map(t => ctx.suspend(t))
    const rendering = ctx.startRendering()
    await stops[0]
    voice.silence()
    const paused = !voice.read()
    await ctx.resume()
    await stops[1]
    voice.update({ ...normal, audioSpiritDrift: 0 }, 0.25)
    await ctx.resume()
    await stops[2]
    const held = voice.read().points[0][0]
    voice.update({ ...normal, audioSpirit: 0 }, 0.4)
    await ctx.resume()
    await stops[3]
    voice.update(normal, 0.58)
    await ctx.resume()
    await stops[4]
    voice.close()
    voice.close()
    voice.update(normal, 0.74)
    await ctx.resume()
    const track = (await rendering).getChannelData(0)
    const quiet = (from, to) => track.subarray(48000 * from, 48000 * to).every(x => Math.abs(x - 0.0625) < 1e-6)
    return { base, changes, extremes, difference, paused, held, zero: zero.peak,
      silence: quiet(0.21, 0.24) && quiet(0.52, 0.57) && quiet(0.9, 1),
      resume: !quiet(0.32, 0.38) && !quiet(0.68, 0.73),
      center: count(atCenter.left), edge: count(edge.left), off: off.peak, tuned: atCenter.frequency,
      centerBand: atCenter.loudestBand, edgeBand: edge.loudestBand, offSpectrum: off.floor,
      ratio: edge.rms / atCenter.rms, fast: fast.frequency, compressed: compressed.reduction }
  })
  const { base } = result
  assert.ok(result.difference === 0 && result.paused && result.silence && result.resume)
  assert.ok(base.rms > 0.01 && base.stereo > 0 && base.peak < 0.311)
  assert.equal(result.zero, 0)
  for (const [key, change] of Object.entries(result.changes)) assert.ok(change > 0.001, key)
  for (const [peak, rms, hz] of result.extremes) {
    assert.ok(peak > 0.1 && peak <= 0.311 && rms > 0.01)
    assert.ok(hz >= 5800 && hz <= 6600)
  }
  assert.ok(Math.abs(result.tuned - 6218) < 0.01 && Math.abs(result.held - 6218) < 0.1)
  assert.ok(Math.abs(base.frequency - result.fast) < 1)
  assert.ok(result.compressed < base.reduction - 5)
  assert.ok(Math.abs(result.center - 440) < 4 && Math.abs(result.edge - 520) < 4)
  assert.equal(base.bins, 80)
  assert.deepEqual([result.centerBand, result.edgeBand, result.offSpectrum], [4, 5, -90])
  assert.ok(Math.abs(result.ratio - 0.5) < 0.04 && result.off < 1e-6)
  console.log(`SP1R1TB0X at 48 kHz, RMS ${base.rms.toFixed(4)}, peak ${base.peak.toFixed(4)}, ${base.cost.toFixed(1)} ms to render 1 s offline`)
}

export async function checkSpirit(page) {
  await renderRadio(page)
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const host = page.locator('#spirit-test')
  await page.evaluate(() => {
    const { defaults, updateWindowStyle, palette, applyPatch } = window.model
    const el = document.createElement('spirit-studio')
    el.id = 'spirit-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(900px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    el.theme = name => updateWindowStyle(el.style, { ...defaults, ...palette(name), theme: name })
    el.theme('Lagoon')
    el.settings = { ...defaults, audioLevel: 23, audioTempo: 108, audioMixSpiritMute: 1 }
    el.pins = []
    el.writes = []
    el.signals = []
    el.addEventListener('tune', ({ detail }) => {
      if (el.base) {
        el.base = applyPatch(el.base, detail)
        el.settings = { ...el.base, audioSpiritShape: el.base.audioSpiritShape + 30 }
      } else el.settings = applyPatch(el.settings, detail)
      el.writes.push(detail)
    })
    for (const type of ['map-lfo', 'pin-setting', 'toggle-audio', 'get-audio', 'instrument-note'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
  })
  const slider = name => host.getByRole('slider', { name, exact: true })
  const button = name => host.getByRole('button', { name, exact: true })
  const read = key => host.evaluate((el, k) => el.settings[k], key)
  const writes = () => host.evaluate(el => el.writes.length)
  const picker = host.getByRole('combobox', { name: 'Radio preset' })
  const scale = slider('Shortwave scale')
  const grip = slider('Left bandwidth bracket')
  const status = () => host.locator('.frequency').textContent()
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await read('audioSpirit'), 0)
    assert.equal(await writes(), 0)
    assert.equal(await host.locator('flow-slider').count(), 12)
    assert.match(await status(), /Raise Level/)
    await picker.focus()
    await picker.press('Escape')
    assert.equal(await writes(), 0)
    for (const name of ['Fixed star', 'Heat lightning', 'Wind tunnel', 'Lost convoy', 'Whiteout', 'Night watch']) {
      const count = await writes()
      await picker.selectOption({ label: name })
      assert.equal(await writes(), count + 1)
      assert.ok(await read('audioSpirit') > 0, 'a chosen sound can be heard')
      assert.equal(await picker.inputValue(), name)
    }
    await host.evaluate(el => { el.settings = { ...el.settings, audioSpirit: 0 } })
    assert.equal(await read('audioLevel'), 23)
    assert.equal(await read('audioTempo'), 108)
    assert.equal(await read('audioMixSpiritMute'), 1)
    await button('Hold tuning').press('Space')
    assert.equal(await read('audioSpiritHold'), 1)
    await scale.press('Home')
    assert.equal(await read('audioSpiritTune'), 5800)
    await scale.press('Shift+ArrowRight')
    assert.equal(await read('audioSpiritTune'), 5810)
    await slider('Right bandwidth bracket').press('ArrowRight')
    assert.equal(await read('audioSpiritWidth'), 87)
    await grip.press('Home')
    assert.equal(await read('audioSpiritWidth'), 4)
    await scale.scrollIntoViewIfNeeded()
    const box = await scale.boundingBox()
    const center = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(center, y)
    await page.mouse.down()
    const count = await writes()
    await page.mouse.move(center + 120, y, { steps: 4 })
    assert.ok(await writes() >= count + 3)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('audioSpiritTune'), 5810)
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(center, y)
    else await page.mouse.click(center, y)
    assert.ok(Math.abs(await read('audioSpiritTune') - 6200) <= 2)
    // At the narrowest passband, each bracket must still own its half of the tuner.
    const previousWidth = await host.evaluate(el => el.style.width)
    await host.evaluate(el => { el.style.width = '304px' })
    const station = await read('audioSpiritTune')
    for (const [handle, sign] of [[grip, -1], [slider('Right bandwidth bracket'), 1]]) {
      await handle.press('Home')
      await handle.scrollIntoViewIfNeeded()
      assert.equal(await read('audioSpiritWidth'), 4)
      const { x, y, width, height } = await handle.boundingBox()
      await page.mouse.move(x + width / 2, y + height / 2)
      await page.mouse.down()
      await page.mouse.move(x + width / 2 + sign * 16, y + height / 2, { steps: 3 })
      await page.mouse.up()
      assert.ok(await read('audioSpiritWidth') > 4)
      assert.equal(await read('audioSpiritTune'), station)
    }
    await host.evaluate((el, width) => { el.style.width = width }, previousWidth)
    await grip.press('Home')
    await grip.scrollIntoViewIfNeeded()
    const gripBox = await grip.boundingBox()
    const x = gripBox.x + 20, gy = gripBox.y + gripBox.height / 2
    await page.mouse.move(x, gy)
    await page.mouse.down()
    await page.mouse.move(x - 35, gy, { steps: 3 })
    await page.mouse.up()
    assert.ok(await read('audioSpiritWidth') > 50)
    await host.evaluate(el => {
      el.base = { ...el.settings, audioSpiritShape: 20, routes: { ...el.settings.routes, audioSpiritShape: 1 } }
      el.settings = { ...el.base, audioSpiritShape: 50 }
    })
    const shape = slider('Swell contour')
    await shape.scrollIntoViewIfNeeded()
    const contour = await shape.boundingBox()
    const written = () => host.evaluate(el => el.base.audioSpiritShape)
    for (const competing of [false, true]) {
      await page.mouse.move(contour.x + contour.width * .4, contour.y + contour.height / 2)
      await page.mouse.down()
      assert.ok(Math.abs(await written() - 40) < 2)
      assert.equal(await shape.evaluate(el => el.hasAttribute('data-manual-hold')), true)
      assert.equal(await read('audioSpiritShape'), await written() + 30)
      if (competing) await host.evaluate(el => {
        el.base = { ...el.base, audioSpiritShape: 17 }
        el.settings = { ...el.base, audioSpiritShape: 47 }
      })
      await page.keyboard.press('Escape')
      await page.mouse.up()
      assert.equal(await written(), competing ? 17 : 20)
      assert.equal(await shape.evaluate(el => el.hasAttribute('data-manual-hold')), false)
      if (!competing) {
        await host.evaluate(el => { el.settings = { ...el.base, routes: {} } })
        assert.equal(await read('audioSpiritShape'), 20)
        await host.evaluate(el => { el.settings = { ...el.base, audioSpiritShape: 50 } })
        await shape.press('ArrowRight')
        assert.equal(await written(), 21)
        assert.equal(await read('audioSpiritShape'), 51)
      }
    }
    await host.evaluate(el => { el.settings = { ...el.base, routes: {} }; el.base = undefined })
    await shape.press('End')
    assert.equal(await read('audioSpiritShape'), 100)
    await slider('Shape').dblclick()
    assert.equal(await read('audioSpiritShape'), 34)
    await button('Edit value · Tune').click()
    const exact = host.getByLabel('Exact value · Tune')
    await exact.fill('6050')
    await exact.press('Enter')
    assert.equal(await read('audioSpiritTune'), 6050)
    await button('Pin Tune').click()
    await button('LFO B · Hold tuning').click()
    await checkSidechain(button('Sidechain · Drift'), 'audioSpiritDrift')
    await slider('Level').press('ArrowRight')
    assert.equal(await read('audioSpirit'), 1)
    assert.match(await status(), /Audio stopped/)
    await host.evaluate(el => { el.running = true })
    assert.match(await status(), /Strip muted/)
    await host.evaluate(el => {
      el.settings = { ...el.settings, audioMixSpiritMute: 0 }
      el.reads = 0
      el.readVoice = () => {
        el.reads++
        return { time: 1, level: 0.01, spectrum: [-90, -80, -30], points: [[el.reads < 2 ? 6110 : 6130, -2.7]] }
      }
    })
    await host.locator('[data-crossing]').waitFor()
    assert.match(await status(), /6130.0/)
    assert.equal(await host.locator('.station').count(), 8)
    assert.equal(await host.locator('.spectrum').getAttribute('d'), 'M1.5 90v-10.0M2.5 90v-60.0')
    assert.equal(await host.locator('.power').textContent(), '-40.0')
    assert.equal(await host.locator('.reduction').textContent(), '2.7')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.ok(await host.locator('.received').isHidden())
    const overflow = await host.evaluate(async el => {
      const bad = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [930, 900, 750, 650, 628, 580, 478, 390, 361, 320, 270, 245]) {
          for (const tune of [5800, 6600]) {
            el.style.width = `${width}px`
            el.settings = { ...el.settings, audioSpiritTune: tune, audioSpiritWidth: 220 }
            await el.updateComplete
            const targets = [el, ...el.shadowRoot.querySelectorAll('.receiver,.console,.glass-dial,header,.shape,flow-slider,preset-picker')]
            for (const node of targets) {
              if (node.scrollWidth > node.clientWidth + 1) bad.push([theme, width, tune, node.className || node.param || node.localName, node.scrollWidth, node.clientWidth])
            }
          }
        }
      }
      return bad
    })
    assert.deepEqual(overflow, [])
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioSpiritTune'],
      ['map-lfo', { key: 'audioSpiritHold', bit: 2 }],
    ])
    console.log('SP1R1TB0X presets, tuning, hold, brackets, live meter, routes and narrow layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  }
}
