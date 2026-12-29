import assert from 'node:assert/strict'

// The first paint of a full rack has every heading. During construction,
// close and reopen it, then scroll to both ends without rebuilding controls.
export async function checkLongChain(app, page) {
  const frame = app.locator('studio-window#metal')
  const chain = frame.locator('header button.chain')
  const cards = frame.locator('rack-device[data-device]')
  await page.setViewportSize({ width: 1180, height: 820 })
  const effects = await app.evaluate(async el => {
    await el.showStudio('metal')
    const s = el.lab.settings
    const Metal = window.toolbarEffects('Metal')
    el.lab.settings = { ...s, effectChains: { ...s.effectChains, Metal } }
    el.requestUpdate()
    await el.updateComplete
    return Metal
  })
  assert.ok(effects.length > 15)
  assert.equal(await cards.count(), 0)
  const building = await frame.evaluate(async el => {
    const button = el.shadowRoot.querySelector('button.chain')
    const view = el.querySelector('instrument-view')
    button.click()
    await view.updateComplete
    const loading = view.shadowRoot.querySelectorAll('rack-device[aria-busy=true]').length
    button.click()
    await view.updateComplete
    return loading
  })
  assert.ok(building > 0)
  assert.equal(await cards.count(), 0)
  await chain.click()
  await cards.last().waitFor({ state: 'attached' })
  await frame.locator('rack-device[aria-busy=true]').first().waitFor({ state: 'detached', timeout: 20000 })
  assert.deepEqual(await cards.evaluateAll(rows => rows.map(row => row.dataset.device)), effects)
  const first = await cards.first().elementHandle()
  const content = frame.locator('#content').first()
  assert.ok(await content.evaluate(async el => {
    const end = el.scrollHeight - el.clientHeight
    if (end < 4 * el.clientHeight || el.scrollWidth > el.clientWidth + 1) return false
    for (const top of [end, 0, end, 0]) {
      el.scrollTo({ top, behavior: 'instant' })
      await new Promise(requestAnimationFrame)
      if (Math.abs(el.scrollTop - top) > 2) return false
    }
    return true
  }))
  assert.ok(await first.evaluate(el => el.isConnected))

  // A scene can replace the entire chain without changing instruments.
  // Rebuilding removed faces must still be spread over several paints.
  const replace = Metal => app.evaluate(async (el, Metal) => {
    const s = el.lab.settings
    el.lab.settings = { ...s, effectChains: { ...s.effectChains, Metal } }
    el.requestUpdate()
    await el.updateComplete
    const view = el.shadowRoot.querySelector('studio-window#metal instrument-view')
    await view.updateComplete
    return view.shadowRoot.querySelectorAll('rack-device[aria-busy=true]').length
  }, Metal)
  await replace([])
  assert.equal(await cards.count(), 0)
  assert.ok(await replace(effects) > 0, 'restored rack stages its controls')
  await frame.locator('rack-device[aria-busy=true]').first().waitFor({ state: 'detached', timeout: 20000 })
  assert.deepEqual(await cards.evaluateAll(rows => rows.map(row => row.dataset.device)), effects)
}

// Exercise real preset changes, A/B deck selection and keyboard Undo in
// the paused window tree. The fixture opens no renderer or audio context.
export async function checkSourceHistory(app, page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  const mixer = app.locator('studio-window#mixer sound-mixer')
  const source = mixer.locator('sound-studio')
  const field = key => source.locator('input[data-setting="' + key + '"]')
  const settle = () => app.evaluate(async el => {
    await el.updateComplete
    await document.fonts.ready
    await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
  })
  const show = async track => {
    await mixer.evaluate((el, track) => el.show(track, 'Source'), track)
    await settle()
  }
  const bank = async side => {
    // Activate the real bank button without releasing a held mouse or moving focus.
    await mixer.locator('.banks button').getByText(side, { exact: true }).evaluate(el => el.click())
    await settle()
    assert.ok(await mixer.evaluate((el, side) => {
      const slot = el.mix.slot(side)
      return el.side === side && el.deck === slot && el.base === slot.settings && el.scene === slot.token
    }, side), 'Mixer is editing physical ' + side)
  }
  const read = (...keys) => app.evaluate((el, keys) => {
    const mix = el.lab.crossfader
    const values = s => keys.map(k => s[k])
    return mix ? ['A', 'B'].map(side => values(mix.slot(side).settings)) : values(el.lab.settings)
  }, keys)
  const water = () => read('audioRoar', 'audioSpray', 'audioDrops')
  const metal = () => read('audioNoise', 'audioMetalDepth')
  const reload = async () => {
    const changed = await app.evaluate(el => {
      const before = el.sceneOwner
      el.choosePreset(el.index)
      return el.index === 1 && el.sceneOwner !== before
    })
    await settle()
    assert.ok(changed, 'reopening Golden Hour starts a fresh visit')
  }
  const undo = async input => { await input.press('Control+z'); await settle() }
  const undoPreset = async () => {
    await mixer.locator('header .actions').getByRole('button', { name: 'Undo change', exact: true }).click()
    await settle()
  }
  const drag = async (key, end) => {
    const input = field(key)
    await input.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await settle()
    const { x, y, value } = await input.evaluate(el => {
      el.addEventListener('pointerdown', e => { el.finger = e.pointerId }, { once: true })
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, value: el.valueAsNumber }
    })
    await page.mouse.move(x, y)
    await page.mouse.down()
    let moved
    try {
      await page.mouse.move(x, y + 30, { steps: 4 })
      await settle()
      assert.equal(await input.getAttribute('data-manual-hold'), '', key)
      moved = await mixer.evaluate((el, key) => el.base[key], key)
      assert.notEqual(moved, value, key + ' moved')
      if (typeof end === 'function') {
        await end()
        assert.equal(await input.getAttribute('data-manual-hold'), null, key + ' retired')
        const incoming = await read(key)
        await page.mouse.move(x, y - 22, { steps: 2 })
        await input.press('Escape')
        await input.evaluate(el => {
          el.valueAsNumber = 17
          el.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
        })
        assert.deepEqual(await read(key), incoming, key + ' ignored stale move, Escape and input')
      } else if (end === 'cancel') {
        await input.evaluate(el => el.dispatchEvent(new PointerEvent('pointercancel',
          { pointerId: el.finger, bubbles: true, composed: true })))
      } else if (end === 'escape') await page.keyboard.press('Escape')
    } finally {
      await page.mouse.up()
      await settle()
    }
    assert.equal(await input.getAttribute('data-manual-hold'), null)
    if (end === 'cancel' || end === 'escape') assert.equal(await mixer.evaluate((el, key) => el.base[key], key), value)
    return moved
  }

  await app.evaluate(el => {
    el.explorerOpen = false
    el.lab.sim.paused = true
    el.canvas = el.shadowRoot.querySelector('canvas')
    el.connectInputs()
    el.lab.ready = true
    el.choosePreset(1)
    el.toggleMixer()
  })
  try {
    await settle()
    await show('Falls')
    const incoming = await water()
    const power = mixer.locator('.editor mix-strip[horizontal]').getByRole('switch', { name: 'Falls source' })
    const falls = source.getByRole('combobox', { name: 'Falls mix preset' })
    await falls.selectOption('Tumpak Sewu')
    const parked = [47, 63, 37]
    assert.deepEqual(await water(), parked)
    assert.notDeepEqual(incoming, parked)
    const toggleFalls = async expected => {
      await power.click()
      await settle()
      assert.deepEqual(await water(), expected)
    }
    await toggleFalls([0, 0, 0])
    await toggleFalls(parked)
    await toggleFalls([0, 0, 0])
    // Header Undo returns to silence with all three parked levels intact.
    await falls.selectOption('Angel mist')
    assert.deepEqual(await water(), [9, 78, 3])
    await undoPreset()
    assert.deepEqual(await water(), [0, 0, 0])
    await toggleFalls(parked)
    await toggleFalls([0, 0, 0])
    // A cancelled drag briefly raises the source from zero. Its earlier
    // three-part balance should still be available, including after Undo.
    await drag('audioDrops', 'escape')
    await toggleFalls(parked)
    await undo(field('audioDrops'))
    assert.deepEqual(await water(), [0, 0, 0])
    await toggleFalls(parked)
    await toggleFalls([0, 0, 0])
    await app.evaluate(el => {
      for (const audioDrops of [2, 0]) el.change(new CustomEvent('tune', { detail: { audioDrops } }))
    })
    await settle()
    await power.click()
    const afterFade = await water()
    assert.ok(afterFade[0] > 0 && afterFade[1] === 0 && afterFade[2] === 0, 'a skipped paint cannot revive the parked mix')
    await falls.selectOption('Tumpak Sewu')
    await toggleFalls([0, 0, 0])
    await reload()
    assert.deepEqual(await water(), incoming)
    // Quiet by hand. Turning back on must not restore the old three levels.
    for (const key of ['audioRoar', 'audioSpray', 'audioDrops']) await field(key).press('Home')
    assert.deepEqual(await water(), [0, 0, 0])
    await power.click()
    const fresh = await water()
    assert.ok(fresh[0] > 0 && fresh[1] === 0 && fresh[2] === 0)
    await reload()

    await show('Bells')
    const bells = () => read('audioBells', 'audioHammer')
    const original = await bells()
    for (const end of ['escape', 'cancel', reload]) {
      await drag('audioBells', end)
      assert.deepEqual(await bells(), original)
    }
    const glass = field('audioBells')
    await glass.press('ArrowUp')
    assert.deepEqual(await bells(), [original[0] + 1, original[1]])
    await undo(glass)
    assert.deepEqual(await bells(), original)

    // Open both slots on the same preset. Keep the picture on A throughout.
    await app.evaluate(el => { el.openMix(el.index); el.finishMix('keep') })
    await settle()
    await bank('A')
    await show('Falls')
    const roar = await drag('audioRoar', () => bank('B'))
    assert.deepEqual(await water(), [[roar, ...incoming.slice(1)], incoming])
    await bank('A')
    await undo(field('audioRoar'))
    assert.deepEqual(await water(), [incoming, incoming])

    await show('Metal')
    const tone = source.getByRole('combobox', { name: 'Metal tone preset' })
    const depth = field('audioMetalDepth')
    await tone.selectOption('Wire whistle')
    const [[level, wire], [silent, initial]] = await metal()
    assert.ok(level > 0 && wire === 1060 && silent === 0)
    await bank('B')
    // B acquires the same number by hand. Only A got it from a sound.
    await source.getByRole('slider', { name: 'Metal level', exact: true }).evaluate((input, value) => {
      input.valueAsNumber = value
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
    }, level)
    await settle()
    assert.deepEqual(await metal(), [[level, wire], [level, initial]])
    await bank('A')
    const changed = await drag('audioMetalDepth', () => bank('B'))
    const afterCut = [[level, changed], [level, initial]]
    assert.deepEqual(await metal(), afterCut)
    await drag('audioMetalDepth', 'escape')
    await tone.selectOption('Sheet brass')
    assert.deepEqual(await metal(), [[level, changed], [level, 720]])
    await undo(depth)
    assert.deepEqual(await metal(), afterCut, 'B Undo leaves the unfinished edit on A alone')
    await bank('A')
    await undo(depth)
    assert.deepEqual(await metal(), [[level, wire], [level, initial]])
    await tone.selectOption('Sheet brass')
    const [[adapted, brass], b] = await metal()
    assert.ok(adapted > 0 && adapted < level && brass === 720)
    assert.deepEqual(b, [level, initial])
    // The header targets the preset, even after parking a different strip.
    // It must keep the newer park on A and B's deliberate Metal level.
    await settle()
    await show('Falls')
    await toggleFalls([[0, 0, 0], incoming])
    await undoPreset()
    assert.deepEqual(await metal(), [[level, wire], b])
    assert.deepEqual(await water(), [[0, 0, 0], incoming])
    await toggleFalls([incoming, incoming])
    await show('Metal')
    await tone.selectOption('Sheet brass')
    assert.deepEqual(await metal(), [[adapted, brass], b], 'Wire whistle still has a fitted level after header Undo')
    await undo(depth)
    assert.deepEqual(await metal(), [[level, wire], b])
    await checkPitchHistory({ app, page, source, settle, show, bank, read, undo })
    // Park the mixer on B, then follow a standalone instrument playing on A.
    // Navigation must neither touch a setting nor leave an edit aimed at B.
    await bank('B')
    const before = await metal()
    await app.evaluate(async el => { await el.showStudio('metal') })
    const instrument = app.locator('studio-window#metal')
    const channel = instrument.locator('.channel-name button')
    const chain = instrument.locator('header button.chain')
    const strip = instrument.locator('mix-strip')
    assert.equal(await chain.getAttribute('aria-expanded'), 'false')
    assert.equal(await strip.count(), 0)
    await chain.click()
    await settle()
    assert.equal(await chain.getAttribute('aria-expanded'), 'true')
    assert.ok(await strip.isVisible())
    const firstStrip = await strip.elementHandle()
    await channel.click()
    assert.equal(await channel.getAttribute('aria-expanded'), 'false')
    await chain.click()
    await settle()
    assert.equal(await chain.getAttribute('aria-expanded'), 'false')
    assert.equal(await instrument.locator('mix-strip, rack-add, rack-device').count(), 0)
    assert.ok(await instrument.locator('instrument-view').isVisible())
    await instrument.evaluate(el => { el.folded = true })
    await chain.press('Enter')
    await settle()
    assert.equal(await channel.getAttribute('aria-expanded'), 'true')
    assert.ok(await channel.evaluate(el => el.matches(':focus')))
    assert.ok(await strip.isVisible())
    assert.ok(await firstStrip.evaluate(el => el.isConnected), 'the same strip reopens')
    await firstStrip.dispose()
    assert.equal(await chain.getAttribute('aria-expanded'), 'true')
    const add = instrument.locator('rack-add').getByRole('combobox')
    await add.click()
    await instrument.locator('rack-add [role="option"]').first().waitFor()
    await page.keyboard.press('Escape')
    assert.equal(await mixer.evaluate(el => el.side), 'B')
    await instrument.locator('header button.to-mixer').click()
    await page.waitForFunction(() => {
      const desk = document.querySelector('toolbar-fixture').shadowRoot.querySelector('#mixer sound-mixer')
      return desk.side === 'A' && desk.deck === desk.mix.active && desk.track === 'Metal'
    })
    await settle()
    assert.deepEqual(await metal(), before)
    await app.evaluate(async el => { await el.showStudio('wf33') })
    const consoleWindow = app.locator('studio-window#wf33')
    assert.equal(await consoleWindow.locator('.app-chain, .to-mixer').count(), 0)
    assert.equal(await consoleWindow.locator('header button.chain').getAttribute('aria-expanded'), null)
    await consoleWindow.locator('header button.chain').click()
    await page.waitForFunction(() =>
      document.querySelector('toolbar-fixture').shadowRoot.querySelector('#mixer sound-mixer').track === 'Wf33')
    assert.deepEqual(await metal(), before)
    assert.deepEqual(await app.evaluate(el => {
      const mix = el.lab.crossfader
      return [mix.side, mix.position, mix.slot('A') !== mix.slot('B'), el.lab.sim.paused]
    }), ['A', 0, true, true])
    console.log('Falls, Belfry, Metal, Brïn Éo and Carrier source edits across visits and A/B passed', level, adapted)
  } finally {
    await app.evaluate(el => { el.disconnectInputs(); el.lab.ready = false })
  }
}

// The picture stays on A. Reload the same named scene on the hidden deck
// through the library's selection handler, even while the mouse is down.
async function checkPitchHistory({ app, page, source, settle, show, bank, read, undo }) {
  const reloadB = async () => {
    assert.ok(await app.evaluate(el => {
      const mix = el.lab.crossfader, before = mix.slot('B')
      el.mixPicker = 'B'
      el.choosePreset(before.index)
      el.mixPicker = undefined
      return before.index === 1 && mix.slot('B') !== before && el.mixerSlot === mix.slot('B')
    }), 'Golden Hour replaced the selected B deck')
    await settle()
  }
  for (const [track, subject, sound, keys, pair] of [
    ['Brin', 'Brïn Éo', 'Orchard', ['audioBrinBows', 'audioBrinBowsCycle', 'audioBrin'], [72, 34]],
    ['Carrier', 'Carrier', 'Pure carrier', ['audioCarrierHz', 'audioCarrierOffset', 'audioCarrier'], [220, 0]],
  ]) {
    await bank('A')
    await show(track)
    const carrier = track === 'Carrier'
    const panel = source.locator(carrier ? 'carrier-studio' : 'brin-studio')
    const pad = panel.locator(carrier ? '.strip' : '.cover')
    const point = carrier ? pad : pad.locator('.voice-Bows .beat').first()
    const picker = panel.getByRole('combobox', { name: subject + ' preset' })
    const values = () => read(...keys)
    const draw = async (side, cut, horizontal = false) => {
      const before = await values()
      await pad.evaluate(el => {
        el.scrollIntoView({ block: 'center', behavior: 'instant' })
        el.addEventListener('pointerdown', e => { el.finger = e.pointerId }, { once: true })
      })
      await settle()
      const rect = await point.boundingBox()
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2
      await page.mouse.move(x, y)
      await page.mouse.down()
      try {
        await page.mouse.move(x + 46, horizontal ? y : y - 24, { steps: 4 })
        await settle()
        const moved = await values()
        assert.deepEqual(moved[1 - side], before[1 - side])
        assert.notEqual(moved[side][0], before[side][0], keys[0])
        assert.equal(moved[side][1] === before[side][1], horizontal, keys[1])
        assert.equal(moved[side][2], before[side][2], keys[2])
        if (cut) {
          assert.ok(await pad.evaluate(el => el.hasPointerCapture(el.finger)))
          await cut()
          const incoming = await values()
          assert.equal(await pad.evaluate(el => el.hasPointerCapture(el.finger)), false)
          await page.mouse.move(x - 25, y + 15)
          assert.deepEqual(await values(), incoming)
          // Address Escape to the retired ribbon without closing the Mixer.
          if (carrier) await pad.dispatchEvent('keydown', { key: 'Escape', bubbles: false, composed: false })
          else await pad.evaluate(el => el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: el.finger })))
          assert.deepEqual(await values(), incoming)
        } else if (horizontal) await page.keyboard.press('Escape')
        return moved
      } finally {
        await page.mouse.up()
        await settle()
      }
    }
    const [edited, original] = await draw(0, () => bank('B'))
    assert.deepEqual(await values(), [edited, original])
    assert.equal(original[2], 0)
    if (carrier) await app.evaluate(el => el.tuneMixer(el.lab.crossfader.slot('B'),
      { audioRoot: 110, audioMood: 1, audioWf2080: 0, audioSynth: 0 }))
    await picker.selectOption(sound)
    await settle()
    const named = await values()
    assert.ok(named[1][2] > 0)
    assert.deepEqual(named, [edited, [...pair, named[1][2]]])
    if (carrier) {
      await draw(1, undefined, true)
      assert.deepEqual(await values(), named)
      assert.equal(await source.locator('carrier-scope').evaluate(el => el.pair.audioCarrierHz.toFixed(1)), '246.9')
    }
    await draw(1)
    await undo(panel.getByRole('slider', { name: 'Level', exact: true }))
    assert.deepEqual(await values(), named, subject + ' Undo restores both axes on B in one step')
    await draw(1, reloadB)
    assert.deepEqual(await values(), [edited, original])
  }
}
