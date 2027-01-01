import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { build } from 'esbuild'

// Render the selected settings through the production percussion generator.
// Isolate a short rim sound so each sixteenth can be checked independently.
async function checkSound(host) {
  const { outputFiles } = await build({
    entryPoints: ['packages/waterfall-core/src/sim/percussion.ts'],
    globalName: 'agateDSP',
    bundle: true,
    write: false,
  })
  await host.page().addScriptTag({ content: outputFiles[0].text })
  const render = () => host.evaluate(async el => {
    const s = el.settings
    const ctx = new OfflineAudioContext(2, 96000, 48000)
    const percussion = window.agateDSP.createPercussion(
      window.model.audioNodes(ctx), ctx.createBuffer(1, 48000, 48000), ctx.destination,
    )
    percussion.update(s)
    for (let i = 0; i < 16; i++) percussion.pulse(s, i, .02 + .125 * i)
    const pcm = (await ctx.startRendering()).getChannelData(0)
    const hits = []
    for (let i = 0; i < 16; i++) {
      if (pcm.subarray(6000 * i, 6000 * (i + 1)).some(value => Math.abs(value) > .01)) hits.push(i)
    }
    return hits
  })
  await host.evaluate(el => {
    el.settings = { ...el.settings, audioTempo: 120, audioSwing: 0, audioHumanize: 0,
      audioRing1Voice: 3, audioRing2Level: 0, audioRing3Level: 0, audioRhythmDecay: .25 }
  })
  assert.deepEqual(await render(), [0, 4, 8, 12])
  await host.getByRole('slider', { name: 'Ring 1 phase' }).press('ArrowRight')
  assert.deepEqual(await render(), [1, 5, 9, 13])
  await host.getByRole('slider', { name: 'Mix level' }).press('Home')
  assert.deepEqual(await render(), [])
}

async function capture(host) {
  const page = host.page()
  const viewport = page.viewportSize()
  await mkdir('.cache/agate', { recursive: true })
  try {
    await page.setViewportSize({ width: 1200, height: 2200 })
    const views = [[900, 'Lagoon'], [1060, 'Windows 3.11'], [775, 'Lagoon'], [650, 'Amiga Workbench'],
      [390, 'Lagoon'], [270, 'Lagoon'], [245, 'Windows 3.11']]
    for (const [width, theme] of views) {
      await host.evaluate((el, { width, theme }) => {
        el.style.width = `${width}px`
        el.theme(theme)
      }, { width, theme })
      await host.screenshot({ path: `.cache/agate/${width}.png` })
    }
  } finally {
    if (viewport) await page.setViewportSize(viewport)
    await host.evaluate(el => { el.style.width = '900px'; el.theme('Lagoon') })
  }
}

async function checkLayout(host) {
  const issues = await host.evaluate(el => {
    const failures = []
    for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
      el.theme(theme)
      for (const w of [1060, 900, 815, 775, 760, 650, 558, 557, 390, 380, 379, 320, 290, 270, 245]) {
        el.style.width = `${w}px`
        if (w >= 760 && el.clientHeight > 620) failures.push([theme, w, el.clientHeight])
        const sample = el.shadowRoot.querySelectorAll(
          'section, .track, flow-slider, parameter-routes, .title, .voice, .transport, preset-picker',
        )
        for (const node of [el, ...sample]) {
          if (node.scrollWidth > node.clientWidth + 1)
            failures.push([theme, w, node.param || node.className || node.localName, node.scrollWidth, node.clientWidth])
        }
      }
    }
    el.style.width = '900px'
    el.theme('Lagoon')
    return failures
  })
  assert.deepEqual(issues, [])
}

async function checkPhaseOwnership(host) {
  const page = host.page()
  const ring = host.getByRole('slider', { name: 'Ring 2 phase' })
  await host.evaluate(el => {
    el.original = el.settings
    el.base = { ...el.original, audioRing2Rotation: 31, audioRing2Steps: 32 }
    el.settings = { ...el.original, audioRing2Rotation: 5, audioRing2Steps: 16 }
    el.holds = []
    el.listen = ({ detail: { key, hold } }) => {
      if (key === 'audioRing2Rotation') el.holds.push(hold.value ?? null)
    }
    el.addEventListener('hold-setting', el.listen)
  })
  try {
    assert.equal(await ring.getAttribute('aria-valuenow'), '15')
    assert.equal(await ring.getAttribute('aria-valuemax'), '15')
    assert.match(await ring.getAttribute('aria-valuetext'), /Rotation 15.*saved 31.*live 5/)
    const count = () => host.evaluate(el => el.writes.length)
    const before = await count()
    await ring.evaluate(group => {
      const press = ctrlKey => group.dispatchEvent(new PointerEvent('pointerdown', {
        pointerId: 1234, isPrimary: true, clientX: 125, clientY: 100, ctrlKey,
      }))
      press(true)
      group.getScreenCTM = () => new DOMMatrix([0, 0, 0, 1, 0, 0])
      try { press(false) } finally { delete group.getScreenCTM }
    })
    assert.equal(await count(), before)
    assert.deepEqual(await host.evaluate(el => el.holds), [])

    await ring.focus()
    await page.keyboard.down('ArrowRight')
    assert.equal(await host.evaluate(el => el.settings.audioRing2Rotation), 0)
    await host.evaluate(el => { el.scene = {} })
    await ring.evaluate(group => {
      group.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', repeat: true, cancelable: true }))
    })
    await page.keyboard.up('ArrowRight')
    assert.equal(await count(), before + 1)
    assert.deepEqual(await host.evaluate(el => el.holds), [31, null])

    const plate = await host.locator('pulse-rings svg').boundingBox()
    const cx = plate.x + plate.width / 2, cy = plate.y + plate.height / 2, r = plate.width * .305
    await page.mouse.move(cx + r, cy)
    await page.mouse.down()
    await ring.evaluate(group => {
      for (const type of ['pointerdown', 'pointermove', 'pointercancel', 'lostpointercapture'])
        group.dispatchEvent(new PointerEvent(type, {
          isPrimary: true, pointerId: 678, clientX: 0, clientY: 0, bubbles: true, composed: true,
        }))
    })
    await page.keyboard.press('Home')
    assert.equal(await count(), before + 2)
    assert.equal(await host.evaluate(el => el.settings.audioRing2Rotation), 4)
    await page.mouse.move(cx, cy + r)
    assert.equal(await host.evaluate(el => el.settings.audioRing2Rotation), 8)
    await host.evaluate(el => { el.scene = {} })
    await page.mouse.move(cx - r, cy)
    await page.mouse.up()
    assert.equal(await host.evaluate(el => el.settings.audioRing2Rotation), 8)
    assert.deepEqual(await host.evaluate(el => el.holds), [31, null, 31, null])
    assert.equal(await ring.getAttribute('data-manual-hold'), null)
  } finally {
    await host.evaluate(el => {
      el.removeEventListener('hold-setting', el.listen)
      el.base = undefined
      el.settings = el.original
      delete el.original
      delete el.listen
      delete el.holds
    })
  }
}

async function checkDensePattern(host) {
  const result = await host.evaluate(async el => {
    const saved = el.settings
    const wheel = el.shadowRoot.querySelector('pulse-rings')
    const phase = wheel.shadowRoot.querySelector('g[role]')
    const turns = el.shadowRoot.querySelector('flow-slider')
    const dense = { ...saved }
    for (const ring of [1, 2, 3]) {
      dense[`audioRing${ring}Steps`] = 32
      dense[`audioRing${ring}Pulses`] = 31
    }
    const times = []
    for (let i = 0; i < 96; i++) {
      const start = performance.now()
      el.settings = { ...dense, audioRing1Rotation: i % 32 }
      await el.updateComplete
      await wheel.updateComplete
      times.push(performance.now() - start)
    }
    const hits = wheel.shadowRoot.querySelectorAll('use[href="#strike"]').length
    const stable = phase.isConnected && turns.isConnected
    el.settings = saved
    return { hits, stable, median: times.sort((a, b) => a - b)[48], p95: times[91] }
  })
  assert.equal(result.hits, 93)
  assert.ok(result.stable)
  console.log('Agate, 96 dense phase updates in ms, median', result.median, 'p95', result.p95)
}

export async function checkAgate(page, pictures = false) {
  await page.evaluate(() => {
    const { defaults, updateWindowStyle, palette, editMapping } = window.model
    const panel = document.createElement('rhythm-studio')
    panel.id = 'agate-test'
    panel.style.cssText = 'position:fixed;inset:0 auto auto 0;z-index:500;width:900px'
    panel.settings = { ...defaults, audioLevel: 50 }
    panel.running = false
    panel.reads = 0
    panel.step = 0
    panel.beatClock = () => { panel.reads++; return panel.step }
    panel.pins = []
    panel.theme = name => updateWindowStyle(panel.style, { ...defaults, ...palette(name), theme: name })
    panel.theme('Lagoon')
    panel.writes = []
    panel.signals = []
    panel.addEventListener('tune', ({detail}) => {
      panel.writes.push(detail)
      panel.settings = { ...panel.settings, ...detail }
    })
    panel.addEventListener('route-amount', ({detail}) => {
      panel.settings = { ...panel.settings, ...editMapping(panel.settings, detail) }
    })
    for (const type of ['get-audio', 'toggle-audio', 'map-lfo', 'pin-setting'])
      panel.addEventListener(type, ({detail}) => panel.signals.push([type, detail]))
    document.body.append(panel)
  })
  const host = page.locator('#agate-test')
  const preset = host.getByRole('combobox', { name: 'Beat preset' })
  const button = name => host.getByRole('button', { name, exact: true })
  const phase = id => host.getByRole('slider', { name: `Ring ${id} phase` })
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const count = () => host.evaluate(el => el.writes.length)
  const status = () => host.locator('.status').innerText()
  try {
    assert.equal(await count(), 0)
    assert.equal(await preset.inputValue(), '')
    assert.equal(await button('Apply Beat preset').count(), 0)
    assert.equal(await host.getByRole('combobox').count(), 4)
    assert.equal(await host.locator('flow-slider').count(), 20)
    assert.equal(await host.locator('parameter-routes').count(), 3)
    assert.equal(await host.locator('button.pin').count(), 23)
    assert.equal(await host.locator('[data-bit="16"]').count(), 23)
    assert.match(await status(), /Mix level/)
    const kit = () => host.evaluate(({ settings: s }) => [s.audioBeat, s.audioBreakKit, s.audioBreakPattern, s.audioTempo, s.audioSwing])
    const originalKit = await kit()
    await preset.selectOption('Tidal step')
    assert.deepEqual(await kit(), originalKit)
    assert.equal(await count(), 1)
    assert.match(await status(), /off or paused/)
    await preset.selectOption('Tidal step')
    assert.equal(await count(), 1)
    await checkLayout(host)
    if (pictures) await host.screenshot({ path: '.cache/agate/compact.png' })
    if (pictures) await capture(host)
    await preset.selectOption('Star map')
    await phase(2).focus()
    assert.equal(await count(), 2)
    assert.equal(await read('audioRing2Rotation'), 9)
    await page.keyboard.press('ArrowRight')
    assert.equal(await read('audioRing2Rotation'), 10)
    assert.equal(await preset.inputValue(), '')
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowDown')
    assert.equal(await read('audioRing2Rotation'), 22)
    await page.keyboard.press('ArrowUp')
    assert.equal(await read('audioRing2Rotation'), 0)
    await page.keyboard.press('End')
    assert.equal(await read('audioRing2Rotation'), 22)
    await checkPhaseOwnership(host)

    const voice = host.getByRole('combobox', { name: 'Instrument on ring 2' })
    await voice.selectOption({ label: '3 · Rim' })
    assert.equal(await read('audioRing2Voice'), 3)
    await button('Pin Instrument on ring 2').click()
    await button('LFO B · Instrument on ring 2').click()
    await checkSidechain(button('Sidechain · Instrument on ring 2'), 'audioRing2Voice')
    await button('LFO B · Instrument on ring 2').press('ArrowDown')
    const amount = host.getByLabel('LFO B amount · Instrument on ring 2',{ exact: true })
    await amount.press('Home')
    await amount.press('Escape')
    assert.equal((await read('routeAmounts')).audioRing2Voice[2], -1)
    assert.equal(await voice.inputValue(), '3')

    await preset.selectOption('Four floor')
    const track = host.getByRole('group', { name: 'Ring 2 · Snare', exact: true })
    await track.getByRole('button', { name: 'Pin Steps' }).click()
    await track.getByRole('button', { name: 'Edit value · Pulses' }).click()
    const exact = track.getByLabel('Exact value · Pulses')
    await exact.fill('7')
    await exact.press('Enter')
    assert.equal(await read('audioRing2Pulses'), 7)
    assert.equal(await track.getByRole('slider', { name: 'Pulses' }).inputValue(), '7')
    const dial = await track.getByRole('slider', { name: 'Pitch', exact: true }).boundingBox()
    const x = dial.x + dial.width / 2, y = dial.y + dial.height / 2
    const before = await count()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x, y - 32, { steps: 6 })
    await page.mouse.up()
    assert.ok(await count() >= before + 4 && await read('audioRing2Pitch') > 5)

    const plate = await host.locator('pulse-rings svg').boundingBox()
    const cx = plate.x + plate.width / 2, cy = plate.y + plate.height / 2
    const r = plate.width * .305
    await page.mouse.move(cx + r, cy)
    await page.mouse.down()
    await page.mouse.move(cx + r * Math.SQRT1_2, cy + r * Math.SQRT1_2, { steps: 6 })
    assert.equal(await read('audioRing2Rotation'), 6)
    await page.mouse.move(cx, cy + r, { steps: 6 })
    await page.mouse.up()
    assert.equal(await read('audioRing2Rotation'), 8)
    assert.equal(await read('audioRing1Rotation'), 0)
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      await page.touchscreen.tap(cx - plate.width * .19, cy)
      assert.equal(await read('audioRing3Rotation'), 12)
    }

    // Move the first hit of each ring without rewriting the number of pulses.
    const touch = await page.evaluate(() => navigator.maxTouchPoints > 0)
    for (const [id, radius] of [[1, .42], [2, .305], [3, .19]]) {
      const rotation = 'audioRing' + id + 'Rotation'
      const pulses = 'audioRing' + id + 'Pulses'
      const countBefore = await read(pulses)
      await phase(id).press('Home')
      await phase(id).press('ArrowRight')
      assert.equal(await read(rotation), 1)
      if (touch) await page.touchscreen.tap(cx, cy + plate.width * radius)
      else await page.mouse.click(cx, cy + plate.width * radius)
      assert.ok(await read(rotation) > 1)
      assert.equal(await read(pulses), countBefore)
    }

    await preset.selectOption('Four floor')
    assert.equal(await host.evaluate(el => el.reads), 0)
    await host.evaluate(el => { el.running = true })
    await host.locator('.head[data-hit]').first().waitFor()
    assert.equal(await status(), 'Running')
    await host.evaluate(el => { el.open = el.settings })
    const dryOff = { audioMixRingsDry: -60, audioMixRingsTapeA: -60, audioMixRingsTapeB: -60 }
    for (const [patch, reason] of [
      [{ audioRing1Pulses: 0, audioRing2Pulses: 0, audioRing3Pulses: 0 }, 'No active hits'],
      [{ audioLevel: 0 }, 'Master volume at zero'],
      [{ audioMixFallsSolo: 1 }, 'Another strip soloed'],
      [{ audioMixRingsSolo: 1 }, 'Running'],
      [dryOff, 'Dry and sends off'],
      [{ ...dryOff, audioTapeASolo: 1 }, 'Return soloed · A send off'],
      [{ ...dryOff, audioMixRingsTapeB: -6, audioTapeBLevel: -3 }, 'Dry off · via B'],
      [{ ...dryOff, audioMixRingsTapeB: -6, audioTapeBMute: 1 }, 'Return B off'],
    ]) {
      await host.evaluate((el, patch) => { el.settings = { ...el.open, ...patch } }, patch)
      assert.equal(await status(), reason)
    }
    await host.evaluate(el => { el.settings = el.open })
    if (pictures) {
      await host.screenshot({ path: '.cache/agate/running.png' })
      await page.emulateMedia({ forcedColors: 'active' })
      await host.screenshot({ path: '.cache/agate/forced-colors.png' })
      await page.emulateMedia({ forcedColors: 'none' })
    }
    await host.evaluate(el => { el.step = 3 })
    await host.locator('.head[transform="rotate(67.5 100 100)"]').first().waitFor()
    assert.equal(await host.locator('.head[data-hit]').count(), 0)
    await host.evaluate(el => { el.style.display = 'none' })
    const hidden = await host.evaluate(async el => {
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
      await frame()
      await frame()
      const reads = el.reads
      await new Promise(resolve => setTimeout(resolve, 100))
      return el.reads - reads
    })
    assert.equal(hidden, 0)
    await host.evaluate(el => { el.style.display = ''; el.settings = { ...el.settings, audioMixRingsMute: 1 } })
    assert.match(await status(), /muted/)
    await host.evaluate(el => {
      el.running = false
      el.settings = { ...el.settings, audioMixRingsMute: 0 }
    })
    await checkSound(host)
    await checkDensePattern(host)
    assert.equal(await read('audioLevel'), 50)
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioRing2Voice'],
      ['map-lfo', { key: 'audioRing2Voice', bit: 2 }],
      ['pin-setting', 'audioRing2Steps'],
    ])
  } finally {
    await host.evaluate(el => el.remove())
  }
}
