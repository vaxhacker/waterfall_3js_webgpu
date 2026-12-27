import assert from 'node:assert/strict'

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
    window.addEventListener('keydown', el.key)
    el.lab.ready = true
    el.choosePreset(1)
    el.toggleMixer()
  })
  try {
    await settle()
    await show('Falls')
    const incoming = await water()
    const power = mixer.locator('.editor mix-strip[horizontal]').getByRole('switch', { name: 'Falls source' })
    await source.getByRole('combobox', { name: 'Falls mix preset' }).selectOption('Tumpak Sewu')
    const parked = [47, 63, 37]
    assert.deepEqual(await water(), parked)
    assert.notDeepEqual(incoming, parked)
    for (const expected of [[0, 0, 0], parked, [0, 0, 0]]) {
      await power.click()
      await settle()
      assert.deepEqual(await water(), expected)
    }
    // A cancelled drag briefly raises the source from zero. Its earlier
    // three-part balance should still be available, including after Undo.
    await drag('audioDrops', 'escape')
    await power.click()
    await settle()
    assert.deepEqual(await water(), parked)
    await undo(field('audioDrops'))
    assert.deepEqual(await water(), [0, 0, 0])
    await power.click()
    await settle()
    assert.deepEqual(await water(), parked)
    await power.click()
    await settle()
    await app.evaluate(el => {
      for (const audioDrops of [2, 0]) el.change(new CustomEvent('tune', { detail: { audioDrops } }))
    })
    await settle()
    await power.click()
    const afterFade = await water()
    assert.ok(afterFade[0] > 0 && afterFade[1] === 0 && afterFade[2] === 0, 'a skipped paint cannot revive the parked mix')
    await source.getByRole('combobox', { name: 'Falls mix preset' }).selectOption('Tumpak Sewu')
    await power.click()
    await settle()
    assert.deepEqual(await water(), [0, 0, 0])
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
    await undo(depth)
    assert.deepEqual(await metal(), [[level, wire], b])
    assert.deepEqual(await app.evaluate(el => {
      const mix = el.lab.crossfader
      return [mix.side, mix.position, mix.slot('A') !== mix.slot('B'), el.lab.sim.paused]
    }), ['A', 0, true, true])
    console.log('Saved Falls levels, fresh Belfry edits and independent Metal levels across A/B passed', level, adapted)
  } finally {
    await app.evaluate(el => { window.removeEventListener('keydown', el.key); el.lab.ready = false })
  }
}
