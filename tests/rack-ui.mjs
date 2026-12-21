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
      const menu = picker.locator('#picker')
      const panel = await menu.boundingBox()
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
              'mix-strip, rack-device, device-strip:visible, preset-picker:visible, parameter-routes:visible, .open-input:visible',
            )
            .count(),
          0,
          'Preview only the FX face',
        )
        slates.push({ view: width, ...slate })
      }
      await trigger.press('Escape')
    }
  } finally {
    if (original) await page.setViewportSize(original)
  }
  console.log('FX preview sizes', JSON.stringify(slates))
}

export async function checkRack(page) {
  await page.evaluate(() => {
    const { defaults } = window.model
    const bench = document.createElement('div')
    bench.id = 'rack-test'
    bench.style.cssText =
      'position:fixed;inset:0;background:#10191d;padding:8px;z-index:999;overflow:auto;color:white'
    const mixer = document.createElement('sound-mixer')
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
    const strip = (id) => mixer.locator(`mix-strip[track="${id}"]`)
    const order = () => mixer.locator('rack-device').evaluateAll((els) => els.map((el) => el.dataset.device))
    const add = (effect) => addEffect(mixer, effect)
    const state = () => mixer.evaluate((el) => el.settings.effectChains)
    const before = await state()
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
    await trigger.click()
    for (const [id, face] of [
      ['Glue', 'master-compressor'],
      ['EQ', 'eq-studio'],
      ['Tape', 'tape-studio'],
      ['Reverb', 'reverb-device'],
      ['BLKH0LE', 'blkhole-device'],
    ]) {
      await picker.locator(`[role="option"][data-id="${id}"]`).hover()
      await picker.locator('app-preview .screen[inert] ' + face).waitFor()
      assert.deepEqual(await state(), before, 'Browsing an insert must keep the rack intact')
    }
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
    await add('Reverb')
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape', 'Reverb'])
    await add('BLKH0LE')
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape', 'Reverb', 'BLKH0LE'])
    assert.equal(await mixer.locator('rack-add face-picker').count(), 0)
    await mixer.getByRole('button', { name: 'Remove BLKH0LE', exact: true }).click()
    await mixer.getByRole('button', { name: 'Remove Reverb' }).click()
    await mixer.getByLabel('Position of Tape').press('Home')
    assert.deepEqual(await order(), ['Source', 'Tape', 'Glue', 'EQ'])
    const header = (key) => mixer.locator(`rack-device[data-device="${key}"] h3`)
    for (const key of ['Tape', 'Glue', 'EQ']) await header(key).dblclick()
    await header('Tape').dragTo(header('EQ'))
    assert.deepEqual(await order(), ['Source', 'Glue', 'EQ', 'Tape'])
    await mixer.getByRole('button', { name: 'Remove Glue compressor' }).click()
    assert.deepEqual(await order(), ['Source', 'EQ', 'Tape'])
    await mixer.locator('.chain-title').click()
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
    assert.deepEqual(await order(), ['Sound','Limiter'])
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
    assert.deepEqual(await order(), ['Sound', 'EQ', 'Converter', 'Limiter'])
    await checkRoom('Master')
    assert.deepEqual(await order(), ['Sound', 'EQ', 'Converter', 'Reverb', 'Limiter'])
    await mixer.getByLabel('Position of Reverb insert').press('Home')
    assert.deepEqual(await order(), ['Sound', 'Reverb', 'EQ', 'Converter', 'Limiter'])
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
    const levels = () => mixer.evaluate(({ base: s }) => [s.audioRoar, s.audioSpray, s.audioDrops])
    const original = await levels()
    await strip('Falls').getByRole('switch', { name: 'Falls source' }).click()
    assert.deepEqual(await levels(), [0, 0, 0])
    const app = bench.locator(':scope > instrument-view')
    await bench.evaluate((el) => {
      el.firstElementChild.style.display = 'none'
      el.lastElementChild.style.display = 'block'
      el.lastElementChild.hidden = false
    })
    const fold = app.getByRole('button', { name: /Falls · Channel/ })
    const bar = app.locator('mix-strip')
    await bar.locator('[data-setting=audioMixFallsPan]').press('ArrowUp')
    await bar.getByRole('switch', { name: 'Falls source' }).click()
    assert.deepEqual(await levels(), original, 'the linked strip restores the authored levels')
    assert.equal(await fold.getAttribute('aria-expanded'), 'true')
    assert.ok(await bar.isVisible())
    assert.equal(await app.locator('falls-studio + .routing + mix-strip + rack-device').count(), 1)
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
