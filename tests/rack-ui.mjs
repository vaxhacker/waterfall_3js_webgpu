import assert from 'node:assert/strict'

export async function addEffect(host, effect) {
  const picker = host.locator('rack-add face-picker')
  await picker.getByRole('combobox').click()
  await picker.locator(`[role="option"][data-id="${effect}"]`).click()
}

async function checkEffectPreviews(page, picker, trigger) {
  const original = page.viewportSize()
  const sizes = [
    [320, 568],
    [390, 844],
    [812, 375],
    [768, 920],
    [1440, 900],
  ]
  const slates = []
  try {
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await trigger.click()
      const sample = picker.locator('app-preview')
      // The preview can contain its own closed model pickers.
      const menu = picker.locator('#picker:popover-open')
      const panel = await menu.boundingBox()
      const anchor = await trigger.boundingBox()
      assert.ok(
        panel.y + panel.height <= anchor.y || panel.y >= anchor.y + anchor.height,
        'Keep the Add effect button available to dismiss the preview',
      )
      assert.ok(
        panel.x >= 4 &&
          panel.y >= 4 &&
          panel.x + panel.width <= width - 4 &&
          panel.y + panel.height <= height - 4,
      )
      const ids = await picker
        .locator('[role=option]')
        .evaluateAll((rows) => rows.map((row) => row.dataset.id))
      for (const id of ids) {
        await picker.locator('[role=option][data-id="' + id + '"]').hover()
        await sample.evaluate(
          (el) => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        )
        const slate = await sample.evaluate((el) => {
          const screen = el.getBoundingClientRect()
          const art = el.shadowRoot.querySelector('.device').getBoundingClientRect()
          const px = Math.round
          return {
            face: el.app,
            width: px(art.width),
            height: px(art.height),
            fit: Math.max(art.width / screen.width, art.height / screen.height),
            drift: px(
              Math.max(
                Math.abs(screen.left + screen.width / 2 - art.left - art.width / 2),
                Math.abs(screen.top + screen.height / 2 - art.top - art.height / 2),
              ),
            ),
          }
        })
        assert.equal(slate.face, id)
        assert.ok(slate.fit < 1.01 && slate.fit > 0.985 && slate.drift <= 1, JSON.stringify(slate))
        assert.equal(
          await sample
            .locator(
              'mix-strip, rack-device, device-strip:visible, preset-picker:visible, parameter-routes:visible, .open-input:visible, [part=sockets]:visible, .pin:visible',
            )
            .count(),
          0,
          `Preview only the FX face · ${id} at ${width} × ${height}`,
        )
        const context = sample.getByText(/\bFalls\b|Playback stopped|Enable audio and resume|^Bypassed$/)
        assert.equal(await context.filter({ visible: true }).count(), 0, id + ' leaked source or transport status')
        if (id === 'UNDERTOW') assert.ok(await sample.getByText('IN OUT', { exact: true }).isVisible())
        slates.push({ view: width, ...slate })
      }
      await trigger.press('Escape')
    }
  } finally {
    if (original) await page.setViewportSize(original)
  }
  console.log('FX preview sizes', JSON.stringify(slates))
}

async function checkStripUpdates(mixer) {
  const updates = await mixer.evaluate(async el => {
    const frame = () => new Promise(requestAnimationFrame)
    await frame()
    const base = el.base
    const editor = el.shadowRoot.querySelector('.editor mix-strip[horizontal]')
    const bank = [...el.shadowRoot.querySelectorAll('.console mix-strip')]
    // With classic scrollbars the generator bank reserves a gutter. Headless
    // browsers hide scrollbars, so reserve the same space explicitly.
    const generators = el.shadowRoot.querySelector('.generators')
    const haptic = el.shadowRoot.querySelector('haptic-strip')
    const returnB = bank.find(strip => strip.track === 'TapeB')
    const bottom = node => node.getBoundingClientRect().bottom
    try {
      for (const gutter of [0, 10]) {
        generators.style.paddingBottom = gutter + 'px'
        if (Math.abs(bottom(haptic) - bottom(returnB)) > 1) throw Error('Haptics extends into the scrollbar')
      }
    } finally {
      generators.style.removeProperty('padding-bottom')
    }
    let renders = 0
    const hook = { hostUpdated() { renders++ } }
    const strips = new Set()
    const hooks = bank.map(strip => ({ hostUpdated() { strips.add(strip.track) } }))
    el.addController(hook)
    bank.forEach((strip, i) => { strip.addController(hooks[i]) })
    try {
      el.base = el.settings = { ...base, demo: 'Tunnel', demoMix: .61 }
      await frame()
      const visual = renders
      const source = {
        ...el.base, audioToneFallsLow: -4, audioMixFallsDry: -24, depthA: 30, rateA: .5,
        routes: { demoMix: 1, audioToneFallsLow: 1, audioMixFallsDry: 1 },
      }
      el.base = source
      el.settings = window.model.modulate(source, .33)
      await frame()
      const live = [el.settings.audioToneFallsLow, el.settings.audioMixFallsDry]
      const fader = strip => [...strip.shadowRoot.querySelectorAll('audio-fader')].find(item => item.mode === 'Dry')
      const tone = editor.shadowRoot.querySelector('strip-tone')
      const readings = [tone.low, fader(editor).value, fader(bank.find(strip => strip.track === 'Falls')).value]
      // Source power follows the authored levels even if a routed sample
      // keeps the audible values exactly where they were.
      el.base = { ...source, audioRoar: 0, audioSpray: 0, audioDrops: 0 }
      el.settings = { ...el.settings }
      await frame()
      const powered = editor.shadowRoot.querySelector('device-power').enabled
      return { visual, live, readings, tracks: [...strips], powered }
    } finally {
      el.removeController(hook)
      bank.forEach((strip, i) => { strip.removeController(hooks[i]) })
      el.base = el.settings = base
      await frame()
    }
  })
  assert.equal(updates.visual, 0, 'SCENE.EXE editing repainted the mixer')
  assert.deepEqual(updates.tracks, ['Falls'])
  const [low, dry] = updates.live
  assert.notEqual(low, -4)
  assert.notEqual(dry, -24)
  assert.deepEqual(updates.readings, [low, dry, dry])
  assert.equal(updates.powered, false)
}

// Both inserts use the same Lit face. Their controls must keep editing their
// own Falls addresses, even when recalling a preset with the input closed.
export async function checkSpaceInserts(mixer) {
  const face = id => mixer.locator(`rack-device[data-device="${id}"] space-device`)
  const dub = face('SPACEDUB'), comb = face('Comb')
  const bank = await dub.locator('device-strip').evaluateHandle(strip => strip.recipes)
  const sameBank = device => device.locator('device-strip').evaluate((strip, original) => strip.recipes === original, bank)
  const power = dub.getByRole('switch', { name: 'SPACEDUB', exact: true })
  const cut = dub.getByRole('button', { name: 'Input cut', exact: true })
  const settings = () => mixer.evaluate(({ settings: s }) => [
    s.audioFxFallsDubBypass, s.audioFxFallsDubCut, s.audioFxFallsDubModel, s.audioFxFallsEchoMode,
    s.audioFxFallsCombBypass, s.audioFxFallsCombPitch, s.audioFxMasterDubModel, s.audioFxMasterCombPitch,
  ])
  assert.equal(await comb.getByRole('button', { name: 'Input cut', exact: true }).count(), 0)
  assert.equal(await power.getAttribute('data-setting'), 'audioFxFallsDubBypass')
  assert.equal(await comb.locator('device-strip [slot=modulation] parameter-routes').evaluate(el => el.param),
    'audioFxFallsCombBypass')
  await cut.click()
  await power.click()
  await dub.getByRole('combobox', { name: 'SPACEDUB preset' }).selectOption({ label: '201 · Sound system' })
  await comb.getByRole('combobox', { name: 'Comb filter preset' }).selectOption({ label: 'Minor rain' })
  assert.deepEqual(await settings(), [1, 1, 2, 8, 0, 45, 0, 57])
  await power.click()
  await cut.click()
  assert.deepEqual(await settings(), [0, 0, 2, 8, 0, 45, 0, 57])

  // Browsing a model only draws it. Enter commits to this one control.
  const preview = async (device, label, name, field, index) => {
    const trigger = device.getByRole('combobox', { name: label, exact: true })
    assert.equal(await trigger.getAttribute('data-setting'), field)
    const read = () => device.evaluate((el, key) => el.settings[key], field)
    const previous = await read()
    await trigger.click()
    await trigger.press('End')
    const face = device.locator('face-picker app-preview .screen[inert]')
    await face.getByText(name, { exact: true }).waitFor({ state: 'attached' })
    assert.equal(await face.locator('canvas').count(), 1)
    assert.equal(await read(), previous)
    await trigger.press('Escape')
    assert.equal(await read(), previous)
    await trigger.press('End')
    await trigger.press('Enter')
    assert.equal(await read(), index)
  }
  await preview(dub, 'Vintage emulation', 'Worn tape · Mono', 'audioFxFallsEchoModel', 2)
  await preview(dub, 'Playback heads', 'Spring only', 'audioFxFallsEchoMode', 11)
  // A sweep can move the dot and still be silent. The spring's feed
  // skips the record amplifier. Check both axes at the Mixer boundary
  // and keep the Drive setting ready for the next tape head.
  const pad = dub.locator('space-pad canvas')
  const spring = () => mixer.evaluate(({ settings: s }) =>
    [s.audioFxFallsEchoDuck, s.audioFxFallsEchoSpring, s.audioFxFallsEchoDrive])
  const [duck, tank, drive] = await spring()
  await pad.press('ArrowRight')
  const [more] = await spring()
  assert.ok(more > duck)
  assert.deepEqual(await spring(), [more, tank, drive])
  await pad.press('ArrowUp')
  const [, louder] = await spring()
  assert.ok(louder > tank)
  assert.deepEqual(await spring(), [more, louder, drive])
  await preview(comb, 'Voicing', 'Steel cluster', 'audioFxFallsCombVoice', 3)
  await dub.getByRole('combobox', { name: 'SPACEDUB preset' }).selectOption({ label: 'Deep space · 1968' })
  await preview(dub, 'Emulation', 'ME-201 · Space Echo', 'audioFxFallsDubModel', 2)
  await dub.getByRole('combobox', { name: 'SPACEDUB preset' }).selectOption({ label: '201 · Sound system' })
  await comb.getByRole('combobox', { name: 'Comb filter preset' }).selectOption({ label: 'Minor rain' })
  assert.deepEqual(await settings(), [0, 0, 2, 8, 0, 45, 0, 57])
  assert.equal(await sameBank(dub), true, 'Dial and model changes reuse the existing preset bank')
  assert.equal(await sameBank(comb), false, 'The shared panel keeps independent banks')
  await bank.dispose()
}

async function checkUsedRoutes(mixer) {
  const button = mixer.locator('rack-device[data-device=Converter] .used-routes')
  const panel = mixer.locator('rack-device[data-device=Converter] converter-device')
  const row = name => panel.getByRole('button', { name: `LFO B · ${name}`, exact: true })
  assert.equal(await button.getAttribute('aria-pressed'), 'false')
  await row('Bits').waitFor()
  await row('Rate').waitFor()
  const initial = await mixer.evaluateHandle(el => el.settings)
  try {
    await button.press('Space')
    assert.equal(await button.getAttribute('aria-pressed'), 'true')
    assert.equal(await row('Bits').count(), 0)
    assert.equal(await row('Rate').count(), 0)
    assert.ok(await panel.getByRole('slider', { name: 'Bits', exact: true }).isVisible())
    assert.ok(await mixer.evaluate((el, saved) => el.settings === saved, initial), 'view never edits the scene')
    await mixer.evaluate(el => {
      el.settings = el.base = { ...el.settings, routes: { ...el.settings.routes, audioConverterBits: 2 } }
    })
    await row('Bits').waitFor()
    assert.equal(await row('Bits').getAttribute('aria-pressed'), 'true')
    assert.equal(await row('Rate').count(), 0)
    await button.click()
    await row('Rate').waitFor()
    assert.equal(await row('Bits').getAttribute('aria-pressed'), 'true')
  } finally {
    await mixer.evaluate((el, saved) => { el.settings = el.base = saved }, initial)
    await initial.dispose()
  }
}

// Exercise the meter without the mixer or an AudioContext. A strip can
// supply any stereo reading and removing its view must stop sampling.
export async function checkImageMeter(page) {
  const meter = await page.evaluateHandle(() => {
    const el = document.createElement('stereo-image-meter')
    el.style.cssText = 'position:fixed;inset:8px auto auto 8px;width:230px;z-index:999'
    el.samples = 0
    el.read = () => {
      el.samples++
      return { peakL: .5, peakR: .5, midRms: 0, sideRms: .5, correlation: -1 }
    }
    document.body.append(el)
    return el
  })
  try {
    await page.waitForFunction(el => el.samples >= 2, meter, { timeout: 5000 })
    const levels = await meter.evaluate(el => Array.from(el.shadowRoot.querySelectorAll('meter'),
      rail => [rail.getAttribute('aria-label'), rail.getAttribute('aria-valuetext')]))
    assert.deepEqual(levels, [
      ['Left peak', '-6.0 dBFS'], ['Right peak', '-6.0 dBFS'], ['Mid RMS', '−∞ dBFS'], ['Side RMS', '-6.0 dBFS'],
    ])
    assert.equal(await meter.evaluate(el => el.shadowRoot.querySelector('footer span').textContent), '-1.00')
    const stopped = await meter.evaluate(el => {
      el.remove()
      return el.samples
    })
    await page.waitForTimeout(120)
    assert.equal(await meter.evaluate(el => el.samples), stopped)
  } finally {
    await meter.evaluate(el => el.remove())
    await meter.dispose()
  }
}

export async function checkFoldAndTrails(mixer) {
  await addEffect(mixer, 'Wavefolder')
  const folder = mixer.locator('rack-device wavefolder-device')
  const curve = folder.locator('path.shape')
  const old = await curve.getAttribute('d')
  await folder.getByRole('combobox', { name: 'Wavefolder preset' }).selectOption({ label: 'Bent wire' })
  assert.notEqual(await curve.getAttribute('d'), old)
  assert.deepEqual(await mixer.evaluate(el => [el.settings.audioFxFallsFoldMultiply, el.settings.audioFxBellsFoldMultiply]), [86, 48])
  await folder.getByRole('switch', { name: 'Wavefolder' }).click()
  assert.equal(await mixer.evaluate(el => el.settings.audioFxFallsFoldBypass), 1)
  await mixer.getByRole('button', { name: 'Remove Wavefolder', exact: true }).click()
  await addEffect(mixer, 'TURBULENCE')
  const flight = mixer.locator('rack-device color-device')
  const toggle = flight.getByRole('button', { name: 'Stereo trails', exact: true })
  await toggle.click()
  assert.equal(await mixer.evaluate(el => el.settings.audioFxFallsFlightTrails), 1)
  await flight.getByRole('combobox', { name: 'TURBULENCE preset' }).selectOption({ label: 'Clear air' })
  assert.equal(await toggle.getAttribute('aria-pressed'), 'false')
  await mixer.getByRole('button', { name: 'Remove TURBULENCE', exact: true }).click()
}

export async function checkRack(page) {
  await checkImageMeter(page)
  await checkRouteViews(page)
  await page.evaluate(() => {
    const { defaults } = window.model
    const bench = document.createElement('div')
    bench.id = 'rack-test'
    bench.style.cssText =
      'position:fixed;inset:0;background:#10191d;padding:8px;z-index:999;overflow:auto;color:white'
    const mixer = document.createElement('sound-mixer')
    mixer.showAll = true
    const standalone = document.createElement('instrument-view')
    standalone.standalone = true
    standalone.app = 'falls'
    standalone.readTime = () => 2
    standalone.hidden = true
    standalone.style.maxWidth = '840px'
    mixer.pins = []
    mixer.style.cssText = 'height: min(800px,95vh)'
    let state = {
      ...defaults,
      effectChains: { Falls: [], Birds: [], Chant: [], Master: [], TapeA: [], TapeB: [] },
    }
    const apply = (patch) => {
      state = { ...state, ...patch }
      standalone.settings = standalone.base = mixer.settings = mixer.base = state
    }
    apply({})
    bench.addEventListener('tune', (e) => apply(e.detail))
    bench.append(mixer, standalone)
    document.body.append(bench)
  })
  const bench = page.locator('#rack-test')
  try {
    const mixer = bench.locator('sound-mixer')
    const strip = (id) => mixer.locator(`.console mix-strip[track="${id}"]`)
    const order = async () => {
      const rows = await mixer.locator('.editor > rack-device').evaluateAll(els =>
        els.map(el => ({ number: el.number, device: el.dataset.device })))
      assert.deepEqual(rows.map(row => row.number), rows.map((_, i) => i + 1))
      return rows.map(row => row.device)
    }
    const add = (effect) => addEffect(mixer, effect)
    const state = () => mixer.evaluate((el) => el.settings.effectChains)
    const before = await state()
    await checkStripUpdates(mixer)
    const labels = await mixer.locator('.console mix-strip .owner').evaluateAll((buttons) =>
      buttons.map((button) => {
        const art = button.querySelector('svg')
        return {
          name: button.getAttribute('aria-label'),
          fits: !!art && art.getBoundingClientRect().width <= button.clientWidth + 0.5,
          ink: art?.querySelector('path')?.getTotalLength() ?? 0,
        }
      }),
    )
    assert.ok(labels.length > 20)
    assert.equal(new Set(labels.map(({name}) => name)).size, labels.length)
    for (const {name, fits, ink} of labels) {
      assert.match(name, /^Select .+ channel$/)
      assert.ok(fits && ink > 25, name)
    }
    const insert = mixer.locator('rack-device[data-device=Reverb] reverb-device')
    const fixed = mixer.locator('rack-device[data-device=ReturnReverb] reverb-device')
    const read = (key) => mixer.evaluate((el, k) => el.settings[k], key)
    async function checkRoom(id) {
      const key = 'audioFx' + id
      await add('Reverb')
      assert.equal(await insert.evaluate((el) => el.track), id)
      await insert.getByRole('slider', { name: 'Reverb mix', exact: true }).press('ArrowUp')
      assert.equal(await read(key + 'ReverbMix'), 36)
      await insert.getByRole('switch', { name: 'Reverb insert' }).click()
      assert.equal(await read(key + 'ReverbBypass'), 1)
      await insert.getByRole('combobox', { name: 'Reverb insert preset' }).selectOption({ label: '’80s kit' })
      assert.equal(await read(key + 'Room'), 11)
      assert.equal(await read(key + 'ReverbBypass'), 0)
      assert.equal(await read(key + 'ReverbMix'), 36)
      assert.equal(await read('audioRoom'), 0)
      assert.equal(await read('audioReturnReverbBypass'), 0)
      await mixer.getByRole('button', { name: 'Undo change' }).click()
      assert.equal(await read(key + 'ReverbBypass'), 1)
      assert.equal(await read(key + 'Room'), 0)
      await insert.getByRole('switch', { name: 'Reverb insert' }).click()
      await insert.getByRole('combobox', { name: 'Reverb space' }).selectOption('5')
      assert.equal(await read(key + 'Room'), 5)
      await mixer.getByRole('button', { name: 'Fold Reverb insert', exact: true }).click()
      assert.ok(await mixer.evaluate((el, k) => el.reveal(k), key + 'WanderRate'))
      assert.ok(await insert.getByRole('slider', { name: 'Modulation rate' }).isVisible())
      assert.ok(await mixer.evaluate((el, k) => el.reveal(k), key + 'Immersion'))
      assert.ok(await insert.getByRole('slider', { name: 'Listening depth' }).isVisible())
      assert.equal(await read(key + 'Area'), 0)
    }
    assert.equal(await mixer.locator('strip-eq').count(), 0)
    await strip('Chant').locator('.status').click()
    assert.equal(await strip('Chant').locator('.owner').getAttribute('aria-pressed'), 'true')
    await strip('Falls').locator('.mute').click()
    assert.equal(await strip('Chant').locator('.owner').getAttribute('aria-pressed'), 'true')
    await strip('Falls').locator('.owner').click()
    assert.deepEqual(await state(), before)
    assert.deepEqual(await order(), ['Source'])
    const picker = mixer.locator('rack-add face-picker')
    const trigger = picker.getByRole('combobox', { name: 'Add effect to Falls' })
    await checkEffectPreviews(page, picker, trigger)
    for (const [typed, id] of [
      ['blackhole', 'BLKH0LE'], ['impulse', 'Reverb'], ['diffusion', 'MISTBANK'],
      ['tape', 'Tape'], ['cassette', 'Tape'], ['tapelord', 'Tape'],
    ]) {
      await trigger.pressSequentially(typed)
      await picker.locator(`[role="option"][data-active][data-id="${id}"]`).waitFor()
      await trigger.press('Escape')
    }
    assert.deepEqual(await state(), before, 'Typeahead only previews an effect')
    await trigger.click()
    const menuList = picker.locator('#picker:popover-open > #list')
    const beforeScroll = await mixer.locator('.editor').evaluate(el => el.scrollTop)
    await menuList.evaluate(el => { el.scrollTop = 0 })
    await picker.locator('#picker:popover-open').dispatchEvent('wheel', { deltaY: 180, cancelable: true })
    assert.ok(await menuList.evaluate(el => el.scrollTop > 0))
    assert.equal(await mixer.locator('.editor').evaluate(el => el.scrollTop), beforeScroll)
    await trigger.press('Escape')
    await trigger.click()
    for (const [id, face] of [
      ['Glue', 'master-compressor'],
      ['EQ', 'eq-studio'],
      ['Tape', 'tape-studio'],
      ['Reverb', 'reverb-device'],
      ['SPACEDUB', 'space-device'],
      ['Comb', 'space-device'],
      ['FUMAR0LE', 'fumarole-device'],
      ['AUDIOWARMER', 'audiowarmer-device'],
      ['RIPTIDE', 'riptide-device'],
      ['MISTBANK', 'mistbank-device'],
      ['UNDERTOW', 'undertow-device'],
      ['Gate', 'gate-device'],
      ['Wavefolder', 'wavefolder-device'],
      ['Converter', 'converter-device'],
      ['ROT0R', 'rotor-device'],
      ['TURBULENCE', 'color-device'],
      ['Spectrum', 'color-device'],
      ['BLKH0LE', 'blkhole-device'],
    ]) {
      await picker.locator(`[role="option"][data-id="${id}"]`).hover()
      await picker.locator('app-preview .screen[inert] ' + face).waitFor()
      assert.deepEqual(await state(), before, 'Browsing an insert must keep the rack intact')
    }
    // The open preview shares the insert's update rules. An unrelated
    // mixer sample should leave the face alone, a changed dial must repaint.
    const preview = picker.locator('app-preview blkhole-device')
    await preview.evaluate((el) => {
      el.updates = 0
      el.addController({ hostUpdated: () => el.updates++ })
    })
    const sample = (patch) => mixer.evaluate(async (el, changes) => {
      el.settings = { ...el.base, ...changes }
      await new Promise(requestAnimationFrame)
    }, patch)
    await sample({ audioLevel: 47 })
    assert.equal(await preview.evaluate((el) => el.updates), 0)
    await sample({ audioFxFallsHoleDecay: 32 })
    assert.equal(await preview.evaluate((el) => el.settings.audioFxFallsHoleDecay), 32)
    await sample({})
    await page.screenshot({ path: '.cache/rack-add-preview.png' })
    await trigger.press('Escape')
    assert.equal(await picker.locator('app-preview').count(), 0)
    assert.deepEqual(await order(), ['Source'])
    await trigger.press('ArrowDown')
    await trigger.press('g')
    await picker.locator('app-preview master-compressor').waitFor()
    await trigger.press('Enter')
    await add('EQ')
    await add('Tape')
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape'])
    const mix = mixer.locator('rack-device[data-device=Tape] tape-studio .blend')
    const map = mix.getByRole('button', { name: 'Map LFO · Tape mix' })
    await map.click()
    assert.ok(await mix.getByRole('button', { name: 'LFO A · Tape mix' }).isVisible())
    await map.click()
    await add('Reverb')
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape', 'Reverb'])
    await add('BLKH0LE')
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape', 'Reverb', 'BLKH0LE'])
    await add('SPACEDUB')
    await add('Comb')
    assert.deepEqual((await order()).slice(-2), ['SPACEDUB', 'Comb'])
    await checkSpaceInserts(mixer)
    await mixer.getByRole('button', { name: 'Remove Comb filter', exact: true }).click()
    await mixer.getByRole('button', { name: 'Remove SPACEDUB', exact: true }).click()
    await add('FUMAR0LE')
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape', 'Reverb', 'BLKH0LE', 'FUMAR0LE'])
    await add('AUDIOWARMER')
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape', 'Reverb', 'BLKH0LE', 'FUMAR0LE', 'AUDIOWARMER'])
    await add('ROT0R')
    const rotor = mixer.locator('rack-device[data-device=ROT0R] rotor-device')
    await rotor.getByRole('button', { name: 'Fast', exact: true }).click()
    assert.equal(await read('audioFxFallsRotorSpeed'), 2)
    await rotor.getByRole('button', { name: 'Bass hold', exact: true }).click()
    assert.equal(await read('audioFxFallsRotorHold'), 0)
    await rotor.locator('rotor-reservoir canvas').press('ArrowRight')
    assert.equal(await read('audioFxFallsRotorSpread'), 73)
    await rotor.getByRole('combobox', { name: 'ROT0R preset' }).selectOption({ label: 'Reservoir light' })
    assert.equal(await read('audioFxFallsRotorSpread'), 68)
    await mixer.getByRole('button', { name: 'Remove ROT0R', exact: true }).click()
    await checkFoldAndTrails(mixer)
    await add('Gate')
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape', 'Reverb', 'BLKH0LE', 'FUMAR0LE', 'AUDIOWARMER', 'Gate'])
    await add('Converter')
    assert.ok((await order()).includes('Converter'))
    await mixer.getByRole('button', { name: 'Remove Bitcrusher', exact: true }).click()
    await mixer.getByRole('button', { name: 'Remove Gate', exact: true }).click()
    await mixer.getByRole('button', { name: 'Remove AUDIOWARMER', exact: true }).click()
    await mixer.getByRole('button', { name: 'Remove FUMAR0LE', exact: true }).click()
    await mixer.getByRole('button', { name: 'Remove BLKH0LE', exact: true }).click()
    await mixer.getByRole('button', { name: 'Remove Reverb' }).click()
    await mixer.getByLabel('Position of TAPELORD').press('Home')
    assert.deepEqual(await order(), ['Source', 'Tape', 'Glue', 'EQ'])
    await mixer.getByRole('button', { name: 'Move TAPELORD down' }).click()
    assert.deepEqual(await order(), ['Source', 'Glue', 'Tape', 'EQ'])
    await mixer.getByRole('button', { name: 'Move TAPELORD up' }).click()
    assert.deepEqual(await order(), ['Source', 'Tape', 'Glue', 'EQ'])
    const header = (key) => mixer.locator(`rack-device[data-device="${key}"] h3`)
    for (const key of ['Tape', 'Glue', 'EQ']) await header(key).dblclick()
    await header('Tape').dragTo(header('EQ'))
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape'])
    await mixer.getByRole('button', { name: 'Remove Glue compressor' }).click()
    assert.deepEqual(await order(), ['Source', 'EQ', 'Tape'])
    // On a phone, the title gets the first line and the role shares the meter row.
    const originalSize = page.viewportSize()
    for (const width of [320, 375, 640]) {
      await page.setViewportSize({ width, height: 850 })
      const labels = await mixer.locator('.editor > rack-device').evaluateAll(async rows => {
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
        return rows.map(el => {
          const root = el.shadowRoot, header = root.querySelector('header'), role = root.querySelector('.role')
          const tag = role.getBoundingClientRect(), meter = root.querySelector('stereo-meter').getBoundingClientRect()
          const clear = tag.right <= meter.left || meter.right <= tag.left
          return tag.width && clear && header.scrollWidth <= header.clientWidth + 1 ? role.textContent : 'clipped'
        })
      })
      assert.deepEqual(labels, ['Fixed', 'Insert', 'Insert'], width + 'px')
    }
    await page.setViewportSize(originalSize)
    const firstEQ = await mixer.locator('rack-device[data-device=EQ]').elementHandle()
    const toggle = mixer.locator('.chain-title')
    await toggle.click()
    assert.equal(await mixer.locator('.editor').count(), 0)
    await toggle.click()
    assert.ok(await firstEQ.evaluate(row => row.isConnected), 'Strips only restores the same effect controls')
    await toggle.click()
    assert.equal(await mixer.locator('.editor').count(), 0)
    for (const [key, face] of [
      ['audioMixBirdsMid', 'eq-studio'], ['audioFxBirdsGlueMix', 'master-compressor'],
      ['audioTapeAHeadBypass', 'tape-studio'], ['audioConverterBits', 'converter-device'],
    ]) {
      const original = await state()
      assert.ok(await mixer.evaluate((el, field) => el.reveal(field), key))
      await picker.locator(`app-preview ${face}`).waitFor()
      assert.deepEqual(await state(), original)
      await picker.getByRole('combobox').press('Escape')
    }
    assert.ok(await mixer.evaluate((el) => el.reveal('audioFxBirdsReverbMix')))
    await picker.locator('app-preview reverb-device').waitFor()
    assert.equal(await insert.count(), 0)
    await picker.getByRole('combobox').press('Escape')
    await checkRoom('Birds')
    await mixer.evaluate((el) => {
      el.audioState = 'running'
      el.paused = true
    })
    assert.match(await insert.locator('.signal').innerText(), /Playback paused/)
    assert.ok(await insert.evaluate((el) => el.enabled))
    await mixer.evaluate((el) => {
      el.audioState = 'off'
      el.paused = false
    })
    assert.deepEqual(await order(), ['Source', 'Reverb'])
    await strip('Master').locator('.owner').click()
    assert.ok(await mixer.evaluate((el) => el.reveal('audioFxMasterHolePre')))
    await picker.locator('app-preview blkhole-device').waitFor()
    assert.deepEqual(await order(), ['Stereoizer','Limiter'])
    assert.ok(await mixer.locator('.editor > .channel-heading:first-child').isVisible())
    assert.equal(await mixer.locator('.editor > mix-strip[horizontal]').evaluate(el => el.track), 'Master')
    await picker.getByRole('combobox').press('Escape')
    await add('BLKH0LE')
    await mixer.locator('blkhole-device').getByRole('slider', { name: 'Predelay', exact: true }).press('End')
    assert.equal(await read('audioFxMasterHolePre'), 16000)
    await mixer.getByRole('button', { name: 'Fold BLKH0LE', exact: true }).click()
    assert.ok(await mixer.evaluate((el) => el.reveal('audioFxMasterHolePre')))
    assert.ok(await mixer.locator('blkhole-device').getByRole('slider', { name: 'Predelay', exact: true }).isVisible())
    await mixer.getByRole('button', { name: 'Remove BLKH0LE', exact: true }).click()
    await add('EQ')
    await add('Converter')
    await checkUsedRoutes(mixer)
    assert.deepEqual(await order(), ['EQ', 'Converter', 'Stereoizer', 'Limiter'])
    await checkRoom('Master')
    assert.deepEqual(await order(), ['EQ', 'Converter', 'Reverb', 'Stereoizer', 'Limiter'])
    await mixer.getByLabel('Position of Reverb insert').press('Home')
    assert.deepEqual(await order(), ['Reverb', 'EQ', 'Converter', 'Stereoizer', 'Limiter'])
    await mixer.getByRole('button', { name: 'Remove Reverb insert', exact: true }).click()
    await strip('TapeA').locator('.owner').click()
    await add('Tape')
    assert.deepEqual(await order(), ['Echo', 'Tape'])
    await checkRoom('TapeA')
    await strip('TapeB').locator('.owner').click()
    await add('Glue')
    assert.deepEqual(await order(), ['ReturnReverb', 'Glue'])
    await checkRoom('TapeB')
    assert.deepEqual(await order(), ['ReturnReverb', 'Glue', 'Reverb'])
    await fixed.getByRole('combobox', { name: 'Reverb space' }).selectOption('3')
    assert.equal(await read('audioRoom'), 3)
    assert.equal(await read('audioFxTapeBRoom'), 5)
    assert.equal(await fixed.getByRole('slider', { name: 'Reverb mix' }).count(), 0)
    await mixer.getByRole('button', { name: 'Fold Reverb', exact: true }).click()
    assert.ok(await mixer.evaluate((el) => el.reveal('audioWanderRate')))
    assert.ok(await fixed.getByRole('slider', { name: 'Modulation rate' }).isVisible())
    assert.deepEqual((await state()).Master, ['EQ', 'Converter'])
    await strip('Falls').locator('.owner').click()
    assert.deepEqual(await order(), ['Source', 'EQ', 'Tape'])
    await page.screenshot({ path: '.cache/strip-chain.png' })
    const view = host => host.locator('rack-device[data-device=Tape] button.used-routes')
    assert.equal(await mixer.locator('.channel-heading .used-routes').count(), 0)
    await view(mixer).click()
    assert.equal(await view(mixer).getAttribute('aria-pressed'), 'true')
    assert.equal(await mixer.locator('rack-device[data-device=EQ] .used-routes').getAttribute('aria-pressed'), 'false')
    const levels = () => mixer.evaluate(({ base: s }) => [s.audioRoar, s.audioSpray, s.audioDrops])
    const original = await levels()
    await mixer.locator('.editor mix-strip[horizontal]').getByRole('switch', { name: 'Falls source' }).click()
    assert.deepEqual(await levels(), [0, 0, 0])
    // A newly opened window must find parked levels on the new
    // authored scene even when a visual edit skipped the entire mixer.
    const restored = await mixer.evaluate(async el => {
      el.base = el.settings = { ...el.base, demoScale: 1.27 }
      await el.updateComplete
      const linked = document.createElement('mix-strip')
      linked.horizontal = true
      linked.track = 'Falls'
      linked.base = linked.settings = el.base
      let patch
      linked.addEventListener('tune', e => { patch = e.detail })
      document.body.append(linked)
      try {
        await new Promise(requestAnimationFrame)
        linked.shadowRoot.querySelector('device-power').shadowRoot.querySelector('button').click()
        return [patch.audioRoar, patch.audioSpray, patch.audioDrops]
      } finally {
        linked.remove()
      }
    })
    assert.deepEqual(restored, original)
    await bench.evaluate(el => el.dispatchEvent(new CustomEvent('tune', { detail: { audioMixBirdsPan: 14 } })))
    const app = bench.locator(':scope > instrument-view')
    await bench.evaluate((el) => {
      el.firstElementChild.style.display = 'none'
      el.lastElementChild.style.display = 'block'
      el.lastElementChild.hidden = false
    })
    assert.equal(await view(app).getAttribute('aria-pressed'), 'false', 'a separate view of Falls starts with all routes')
    const fold = app.getByRole('button', { name: /Falls · Channel/ })
    const bar = app.locator('mix-strip')
    await bar.locator('[data-setting=audioMixFallsPan]').press('ArrowUp')
    await bar.getByRole('switch', { name: 'Falls source' }).click()
    assert.deepEqual(await levels(), original, 'the linked strip restores the authored levels')
    assert.equal(await fold.getAttribute('aria-expanded'), 'true')
    assert.ok(await bar.isVisible())
    assert.equal(await app.locator('falls-studio + .channel-heading + mix-strip + rack-device').count(), 1)
    await fold.click()
    assert.ok(await bar.isHidden())
    await fold.click()
    assert.ok(await bar.isVisible())
    await addEffect(app, 'Glue')
    assert.deepEqual((await state()).Falls, ['EQ', 'Tape', 'Glue'])
    await addEffect(app, 'Reverb')
    await app.locator('reverb-device').getByRole('slider', { name: 'Reverb mix' }).press('Home')
    assert.equal(await read('audioFxFallsReverbMix'), 0)
    assert.equal(await read('audioFxBirdsReverbMix'), 36)
    assert.equal(await read('audioRoom'), 3)
    await app.locator('mix-strip').getByRole('button', { name: 'Mute Falls' }).click()
    assert.equal(await mixer.evaluate((el) => el.settings.audioMixFallsMute), 0)
    for (const width of [1024, 390, 320]) {
      await page.setViewportSize({ width, height: 830 })
      await bar.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      const controlsFit = await app.locator('.channel-heading').evaluate(el => {
        const rects = [...el.querySelectorAll('button, stereo-meter, rack-add')].map(node => node.getBoundingClientRect())
        return el.scrollWidth <= el.clientWidth + 1 && rects.every((a, i) => rects.slice(i + 1).every(b =>
          a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom))
      })
      assert.ok(controlsFit, `Channel header fits at ${width}`)
      const diff = await bar.evaluate((el) => el.scrollWidth - el.clientWidth)
      assert.ok(diff <= 2, `Horizontal strip overflow ${diff} at ${width}`)
      await bench.evaluate((el) => {
        el.scrollTop = 0
      })
      await page.screenshot({ path: `.cache/strip-app-${width}.png` })
    }
  } finally {
    await bench.evaluate((el) => el.remove())
    await page.setViewportSize({ width: 1200, height: 800 })
  }
}

// Use the same title controls as the real window and rack, including
// their shadow boundaries and controls remounted after a move.
export async function checkRouteViews(page) {
  await page.evaluate(() => {
    const app = document.createElement('studio-window')
    app.id = 'test-routes'
    app.heading = 'Sound'
    app.style.cssText = 'position:fixed;top:0;left:0;width:760px;z-index:1200'
    const row = document.createElement('rack-device')
    Object.assign(row, { heading: 'Limiter', number: 1, track: 'Master', stage: 'Limiter' })
    const panel = document.createElement('limiter-device')
    panel.settings = panel.base = { ...window.model.defaults, audioLimiterGain: 0 }
    panel.addEventListener('tune', e => { panel.settings = panel.base = { ...panel.base, ...e.detail } })
    row.append(panel)
    app.append(row)
    document.body.append(app)
  })
  const app = page.locator('#test-routes')
  try {
    const toggle = title => app.getByRole('button', { name: 'Used routes only · ' + title, exact: true })
    const route = app.getByRole('button', { name: 'LFO A · Input gain', exact: true })
    await route.waitFor()
    await toggle('Sound').click()
    assert.equal(await toggle('Limiter').getAttribute('aria-pressed'), 'true')
    assert.equal(await route.count(), 0)
    await toggle('Limiter').click()
    await route.waitFor()
    assert.equal(await toggle('Sound').getAttribute('aria-pressed'), 'true')
    const gain = app.getByRole('slider', { name: 'Input gain', exact: true })
    await gain.scrollIntoViewIfNeeded()
    const box = await gain.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    try {
      await page.mouse.move(x + 30, y)
    } finally {
      await page.mouse.up()
    }
    assert.equal(await app.locator('limiter-device').evaluate(el => el.settings.audioLimiterGain), 6)
  } finally {
    await app.evaluate(el => el.remove())
  }
}
