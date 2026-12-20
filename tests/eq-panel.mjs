import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

// Run on the component page, without starting a landscape or a permission
// dialog. A stereo test loop drives the native analysers. No speaker sink.
export async function checkEqPanel(page) {
  await mkdir('.cache', { recursive: true })
  await silentMonitoring(page)
  await page.setViewportSize({ width: 1370, height: 960 })
  await page.evaluate(async () => {
    const { createEqualizer, defaults, Sidechain, updateWindowStyle, palette } = window.model
    const ctx = new AudioContext({ sampleRate: 48000 })
    await ctx.resume()
    const audio = createEqualizer(ctx, 'audio')
    const wave = ctx.createBuffer(2, ctx.sampleRate, ctx.sampleRate)
    let seed = 111
    for (const ear of [0, 1]) {
      const pcm = wave.getChannelData(ear)
      let warmth = 0
      for (let n = 0; n < pcm.length; n++) {
        const t = (n * 2 * Math.PI) / ctx.sampleRate
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        warmth = warmth * 0.966 + (seed / 4294967296 - 0.5) * 0.043
        pcm[n] =
          warmth +
          0.099 * Math.sin(112 * t) +
          0.065 * Math.sin((480 + 160 * ear) * t) +
          0.024 * Math.sin(2670 * t) +
          0.015 * Math.sin((7790 + 142 * ear) * t)
      }
    }
    const src = ctx.createBufferSource()
    src.buffer = wave
    src.loop = true
    src.connect(audio.input)
    src.start()
    const root = document.createElement('main')
    document.body.append(root)
    const rack = document.createElement('studio-window')
    rack.id = 'mixer'
    rack.heading = 'Channel mixer'
    const desk = document.createElement('sound-mixer')
    const chain = new Sidechain(
      () => audio.output,
      () => desk.settings,
    )
    const state = {
      ctx,
      audio,
      root,
      rack,
      desk,
      chain,
      solo: null,
      readers: 0,
      ticks: 0,
      theme: (name) =>
        updateWindowStyle(root.style, { ...defaults, ...palette(name), theme: name, desktopOpen: 0 }),
    }
    window.eqCheck = state
    state.theme('Lagoon')
    const eqScope = {
      sampleRate: ctx.sampleRate,
      monitor(value) {
        state.solo = value ?? null
        audio.scope.monitor(value)
      },
      open(pre) {
        state.readers++
        const view = audio.scope.open(pre)
        return {
          read: (...arrays) => {
            state.ticks++
            return view.read(...arrays)
          },
          close: () => {
            state.readers--
            view.close()
          },
        }
      },
    }
    desk.settings = { ...defaults, audioLevel: 28 }
    audio.update(desk.settings)
    desk.audioState = 'running'
    root.addEventListener('get-chain', (e) => e.detail(chain))
    root.addEventListener('get-audio', (e) => e.detail({ eqScope }))
    root.addEventListener('tune', (e) => {
      desk.settings = { ...desk.settings, ...e.detail }
      audio.update(desk.settings)
      if (state.input) {
        state.input.settings = desk.settings
        chain.tick(desk.settings, 0.025)
      }
    })
    root.addEventListener('map-lfo', (e) => {
      state.route = e.detail
    })
    rack.append(desk)
    root.append(rack)
  })
  const eq = page.locator('studio-window eq-studio')
  const press = (name) => eq.getByRole('button', { name, exact: true }).click()
  const slider = (name) => eq.getByRole('slider', { name, exact: true })
  const read = (key) => eq.evaluate((panel, field) => panel.settings[field], key)
  const watch = (count) => page.waitForFunction((n) => window.eqCheck.readers === n, count)
  const solo = () => page.evaluate(() => window.eqCheck.solo)
  const bank = eq.getByRole('combobox', { name: 'Output EQ preset' })
  await watch(1)
  await eq.locator('eq-plot .spectrum[d]').waitFor({ state: 'attached' })
  await eq.locator('eq-plot .left[d]').waitFor({ state: 'attached' })
  await eq.locator('eq-plot .right[d]').waitFor({ state: 'attached' })
  await press('Hold')
  await watch(0)
  const held = await eq.locator('eq-plot .left').getAttribute('d')
  assert.ok(held)
  await page.getByRole('button', { name: 'Fold Channel mixer' }).click()
  await page.getByRole('button', { name: 'Expand Channel mixer' }).click()
  await eq.scrollIntoViewIfNeeded()
  await watch(0)
  assert.equal(await eq.locator('eq-plot .left').getAttribute('d'), held)
  await press('Hold')
  await watch(1)
  await press('Post')
  await watch(1)
  await press('Pre')
  await press('Wave')
  await press('Spectrum')
  await watch(0)
  await press('Spectrum')
  await press('Wave')
  await bank.selectOption({ label: 'Wide banks' })
  await press('Side')
  await press('Output EQ · D · Presence')
  assert.equal(await read('audioEqWidth'), 118)
  await slider('Mid/Side width').press('ArrowRight')
  assert.equal(await read('audioEqWidth'), 119)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqWidth'), 118)
  await press('Redo EQ edit')
  assert.equal(await read('audioEqWidth'), 119)
  await slider('Mid/Side width').press('Control+z')
  assert.equal(await read('audioEqWidth'), 118)
  await press('Solo Side')
  assert.deepEqual(await solo(), { lane: 1 })
  await press('Solo band D')
  assert.deepEqual(await solo(), { lane: 1, band: 3 })
  await eq.locator('eq-plot button').nth(3).press('Escape')
  assert.equal(await solo(), null)
  await press('Bypass Output EQ')
  assert.equal(await read('audioEqBypass'), 1)
  assert.equal(await read('audioEqWidth'), 118)
  await press('Bypass Output EQ')
  const point = eq.locator('eq-plot button').nth(3)
  await point.press('ArrowUp')
  assert.equal(await read('audioEqSideDGain'), 2.5)
  await point.press('Alt+ArrowUp')
  assert.equal(await read('audioEqSideDQ'), 1.25)
  await point.press('Shift+ArrowRight')
  assert.equal(await read('audioEqSideDHz'), 3101)
  await point.scrollIntoViewIfNeeded()
  const box = await point.boundingBox()
  const x = box.x + box.width / 2,
    y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x - 52, y - 24, { steps: 12 })
  await page.mouse.up()
  assert.ok((await read('audioEqSideDHz')) < 2500 && (await read('audioEqSideDGain')) > 5)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqSideDHz'), 3101)
  assert.equal(await read('audioEqSideDGain'), 2.5)
  await press('Map LFO · Presence Q')
  await press('Sidechain · Presence Q')
  assert.deepEqual(await page.evaluate(() => window.eqCheck.route), { key: 'audioEqSideDQ', bit: 16 })
  await press('Map LFO · Presence Q')
  await eq.getByLabel('Band D filter').selectOption({ label: 'Notch' })
  assert.equal(await read('audioEqSideDType'), 3)
  assert.equal(await slider('Presence gain').count(), 0)
  await press('Enable band D')
  assert.equal(await read('audioEqSideDOn'), 0)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqSideDOn'), 1)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqSideDType'), 0)
  await press('Solo band D')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.equal(await solo(), null)
  await press('Left/Right')
  await press('Right')
  const extra = eq.locator('summary').filter({ hasText: 'Scale, adaptive Q' })
  await extra.click()
  await press('Swap curves')
  assert.equal(await read('audioEqDHz'), 3101)
  assert.equal(await read('audioEqSideDHz'), 2350)
  await press('Copy Right to Left')
  assert.equal(await read('audioEqDHz'), 2350)
  await press('Undo EQ edit')
  await press('Undo EQ edit')
  assert.equal(await read('audioEqSideDHz'), 3101)
  await extra.click()
  await press('Reset Output EQ')
  assert.equal(await read('audioEqMode'), 0)
  assert.equal(await read('audioEqSideDHz'), 2350)
  await press('Undo EQ edit')
  assert.equal(await read('audioEqMode'), 2)
  assert.equal(await read('audioEqSideDHz'), 3101)
  await press('Expand EQ graph')
  await press('Compact EQ graph')
  await press('Previous EQ preset')
  await bank.selectOption({ label: 'Wide banks' })
  await press('Side')
  await page.mouse.move(0, 0)
  await page.locator('studio-window').screenshot({ path: '.cache/eq-desk.png' })
  await eq.screenshot({ path: '.cache/eq-glass.png' })
  await page.evaluate(() => window.eqCheck.theme('Mac OS X Aqua'))
  await eq.screenshot({ path: '.cache/eq-aqua.png' })
  await page.evaluate(() => window.eqCheck.theme('Lagoon'))
  for (const width of [1088, 920, 785, 690, 466, 411, 390, 320, 278, 238]) {
    const overflow = await eq.evaluate((el, w) => {
      el.style.width = w + 'px'
      const nodes = [el, ...el.shadowRoot.querySelectorAll('.row, .controls, header, .bands, .plot, section')]
      return nodes
        .filter((node) => node.scrollWidth > node.clientWidth + 1)
        .map((node) => [node.className || node.localName, node.clientWidth, node.scrollWidth])
    }, width)
    assert.deepEqual(overflow, [], 'EQ width ' + width + ' ' + JSON.stringify(overflow))
  }
  await eq.evaluate((el) => el.style.removeProperty('width'))
  await page.evaluate(() => window.eqCheck.theme('Windows 3.11'))
  await eq.screenshot({ path: '.cache/eq-311.png' })
  await page.evaluate(() => window.eqCheck.theme('Lagoon'))
  await page.setViewportSize({ width: 390, height: 1510 })
  await eq.screenshot({ path: '.cache/eq-small.png' })
  const graph = eq.locator('eq-plot')
  const compact = (await graph.boundingBox()).height
  await press('Expand EQ graph')
  assert.ok((await graph.boundingBox()).height > compact + 60)
  await press('Compact EQ graph')

  await page.setViewportSize({ width: 390, height: 850 })
  await press('Solo band D')
  await page.getByRole('button', { name: 'Fold Channel mixer' }).click()
  await watch(0)
  await page.waitForFunction(() => !window.eqCheck.solo)
  await page.getByRole('button', { name: 'Expand Channel mixer' }).click()
  await eq.scrollIntoViewIfNeeded()
  await watch(1)
  await page.evaluate(async () => {
    const state = window.eqCheck
    state.rack.remove()
    const input = document.createElement('eq-studio')
    state.input = input
    input.bus = 'chain'
    input.settings = state.desk.settings
    input.style.width = '257px'
    input.pins = []
    await state.chain.connect('Mix')
    state.root.append(input)
  })
  await watch(0)
  const input = page.locator('main > eq-studio')
  await input.getByRole('button', { name: 'Kick focus', exact: true }).click()
  assert.equal(await input.evaluate((el) => el.settings.chainEqEType), 8)
  await input.locator('eq-plot .spectrum[d]').waitFor({ state: 'attached' })
  await input.getByRole('button', { name: 'Solo band A' }).click()
  await input.getByText(/Detector solo/).waitFor()
  await page.waitForFunction(() => {
    const plot = window.eqCheck.input.shadowRoot.querySelector('eq-plot')
    return plot.left.some((v) => Math.abs(v) > 0.02)
  })
  await page.mouse.move(0, 0)
  await input.screenshot({ path: '.cache/eq-input.png' })
  await page.evaluate(() => window.eqCheck.chain.disconnect())
  await input.getByRole('button', { name: 'Solo band A', disabled: true }).waitFor()
  assert.equal(await input.locator('eq-plot .spectrum[d]').count(), 0)
  await page.evaluate(async () => {
    const state = window.eqCheck
    state.root.remove()
    state.audio.disconnect()
    await state.ctx.close()
    delete window.eqCheck
  })
  await page.setViewportSize({ width: 1200, height: 800 })
  console.log(
    'EQ plots, width, keyboard, solo, undo, panel visibility, detector disconnect and narrow layouts passed',
  )
}

async function silentMonitoring(page) {
  const result = await page.evaluate(async () => {
    const { Sidechain, defaults } = window.model
    const reports = []
    for (const rate of [32000, 44100, 48000]) {
      const ctx = new OfflineAudioContext(2, rate, rate)
      const node = ctx.createBufferSource()
      node.buffer = ctx.createBuffer(2, rate, rate)
      const l = node.buffer.getChannelData(0),
        r = node.buffer.getChannelData(1)
      for (let n = 0; n < rate; n++) {
        l[n] = 0.3 * Math.sin((n * 2 * Math.PI * 1200) / rate)
        r[n] = n < rate * 0.3 ? -l[n] : l[n]
      }
      let source = node
      const s = { ...defaults, chainEqMode: 1, chainEqCHz: 1200, chainGain: 0 }
      const detector = new Sidechain(
        () => source,
        () => s,
      )
      await detector.connect('Mix')
      const view = detector.eqScope
      const reader = view.open(false)
      const levels = [],
        wave = []
      const a = new Float32Array(256),
        b = new Float32Array(256)
      const callbacks = [0.2, 0.4, 0.65, 0.85].map((t) => ctx.suspend(t))
      view.monitor({ lane: 1 })
      node.start()
      const render = ctx.startRendering()
      for (const [i, checkpoint] of callbacks.entries()) {
        await checkpoint
        if (i === 3) source = undefined
        detector.tick(s, 0.2)
        levels.push(detector.input)
        const live = reader.read(undefined, a, b)
        wave.push(live ? Math.max(...a, ...b) : -1)
        if (i === 1) view.monitor({ lane: 0, band: 2 })
        await ctx.resume()
      }
      const output = await render
      reports.push({
        levels,
        wave,
        silent: [0, 1].every((ear) => output.getChannelData(ear).every((v) => v === 0)),
        released: !detector.eqScope && !detector.mode,
      })
    }
    return reports
  })
  for (const { levels, wave, silent, released } of result) {
    assert.ok(levels[0] > 0.19 && levels[1] < 1e-5 && levels[2] > 0.19 && levels[3] === 0, levels.join(' '))
    assert.ok(wave[0] > 0.28 && wave[1] < 1e-5 && wave[2] > 0.28 && wave[3] === -1, wave.join(' '))
    assert.ok(silent && released)
  }
}
