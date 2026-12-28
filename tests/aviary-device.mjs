import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'

// Use the scene's actual generators, routed only to a local offline buffer.
// The two banks may answer in either order. Check the energy in both ears.
async function renderBirds(page) {
  const { outputFiles } = await build({
    stdin: {
      contents: `export { wildlifeVoices } from './src/sim/wildlife'
        export { createSoundscape } from './src/sim/soundscape'`,
      resolveDir: process.cwd(),
    },
    bundle: true, write: false, format: 'esm', target: 'es2022', minify: true,
  })
  // Exercise the single-file player's actual MP3 decoding and stereo outputs.
  const embedded = (await readFile('public/audio/aviary/keel.mp3')).toString('base64')
  const levels = await page.evaluate(async ([source, recording]) => {
    const { wildlifeVoices, createSoundscape } = await import(source)
    const { audioNodes, defaults } = window.model
    async function render(patch) {
      const state = { ...defaults, ...patch }
      const rate = 32000, ctx = new OfflineAudioContext(2, 4 * rate, rate)
      const nodes = audioNodes(ctx)
      const input = { Birds: ctx.destination, Choir: nodes.gain(0), Crickets: nodes.gain(0), Drums: nodes.gain(0) }
      const song = wildlifeVoices(nodes, input)
      const calls = createSoundscape(nodes, input, nodes.gain(0))
      song.update(state)
      await song.ready
      calls.update(state, 0)
      for (let t = 0.008; t < 4; t += 0.04) {
        song.schedule(state, t, t + 0.14)
        calls.schedule(state, t, t + 0.14)
      }
      const take = await ctx.startRendering()
      const a = take.getChannelData(0), b = take.getChannelData(1)
      let left = 0, right = 0, side = 0, tail = 0, peak = 0
      for (let i = 0; i < a.length; i++) {
        left += a[i] ** 2
        right += b[i] ** 2
        side += (a[i] - b[i]) ** 2
        peak = Math.max(peak, Math.abs(a[i]), Math.abs(b[i]))
        if (i > rate * 2.1) tail += a[i] ** 2 + b[i] ** 2
      }
      return { left, right, side, peak, tail }
    }
    const tag = document.createElement('script')
    tag.type = 'text/plain'
    tag.id = 'aviary-keel'
    tag.textContent = recording
    document.body.append(tag)
    let recorded
    try {
      recorded = await render({ audioSongType: 6, audioBirdsong: 100, audioSongReply: 100, audioSongWidth: 100, audioSongPitch: 12 })
    } finally {
      tag.remove()
    }
    const pair = { audioBirdsong: 100, audioSongWidth: 100, audioSongReply: 100 }
    const flock = { audioMacaw: 100, audioMacawChance: 100, birds: 3 }
    const variations = {}
    for (const [key, value] of Object.entries({
      audioSongType: 3, audioSongPitch: 12, audioSongPace: 1.7,
      audioSongGap: 0.6, audioSongReply: 0, audioNatureSeed: 314,
    })) variations[key] = await render({ ...pair, [key]: value })
    return {
      ...variations, recorded,
      stereo: await render(pair),
      repeat: await render(pair),
      mono: await render({ ...pair, audioSongWidth: 0 }),
      edge: await render({ ...pair, audioSongPan: 100 }),
      distant: await render({ ...pair, audioNatureDistance: 100 }),
      calls: await render({ audioCalls: 100, audioCallGap: 2 }),
      sparse: await render({ audioCalls: 100, audioCallGap: 36 }),
      flyby: await render(flock),
      stopped: await render({ ...flock, flight: 0 }),
      none: await render({ ...flock, birds: 0 }),
      blocked: await render({ ...flock, audioMacawChance: 0 }),
      all: await render({ ...pair, ...flock, audioSongGap: 0.6, audioCallGap: 2, audioCalls: 100 }),
    }
  }, [`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`, embedded])
  for (const [take, { peak }] of Object.entries(levels)) assert.ok(peak >= 0 && peak < 1, take)
  assert.ok(Math.min(levels.recorded.left, levels.recorded.right) > 0.1)
  assert.deepEqual(levels.stereo, levels.repeat)
  for (const [key, result] of Object.entries(levels)) {
    if (key.startsWith('audio')) assert.notDeepEqual(result, levels.stereo, key)
  }
  assert.ok(Math.min(levels.stereo.left, levels.stereo.right, levels.stereo.side) > 1)
  assert.ok(levels.mono.side < 1e-6 && levels.edge.left < 1e-6 && levels.edge.right > 1)
  assert.ok(levels.distant.peak < levels.stereo.peak)
  assert.ok(levels.calls.tail > 1 && levels.sparse.tail === 0)
  assert.ok(levels.flyby.peak > 0.01 && levels.none.peak === 0 && levels.blocked.peak === 0)
  assert.equal(levels.stopped.peak, 0, 'a stationary bird inside the call window has not crossed it')
  assert.ok(levels.all.peak > 0.01)
}

export async function checkAviary(page) {
  await renderBirds(page)
  const host = page.locator('#aviary-test')
  await page.evaluate(() => {
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    const el = document.createElement('aviary-studio')
    el.id = 'aviary-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(880px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    el.settings = { ...defaults }
    el.pins = []
    el.writes = []
    el.signals = []
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    for (const type of ['pin-setting', 'map-lfo', 'route-amount', 'get-audio', 'toggle-audio', 'instrument-note', 'open-input']) {
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    }
    document.body.append(el)
  })
  const slider = name => host.getByRole('slider', { name, exact: true })
  const button = name => host.getByRole('button', { name, exact: true })
  const status = () => host.locator('.status').textContent()
  const patch = values => host.evaluate((el, values) => { el.settings = { ...el.settings, ...values } }, values)
  const value = key => host.evaluate((el, key) => el.settings[key], key)
  const count = () => host.evaluate(el => el.writes.length)
  const preset = host.getByRole('combobox', { name: 'Birds preset' })
  const phrase = host.getByRole('combobox', { name: 'Bird phrase' })
  const stereo = host.getByRole('group', { name: 'Songbird stereo field' })
  try {
    assert.equal(await count(), 0)
    assert.match(await status(), /off or paused/)
    assert.equal(await preset.inputValue(), '', 'no sound is chosen while silent')
    const controls = await host.evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider, parameter-routes')].map(field =>
      [field.param, field.label, field.shadowRoot.querySelectorAll('[data-bit]').length, !!field.querySelector('.pin')]))
    assert.equal(new Set(controls.map(([key]) => key)).size, 14)
    for (const [key, label, mappings, pin] of controls) {
      assert.ok(mappings === 5 && pin, key)
      const before = await value(key)
      if (key === 'audioSongType') await phrase.selectOption({ label: 'Canopy trill' })
      else if (key === 'audioNatureSeed') {
        const seed = host.getByRole('textbox', { name: label, exact: true })
        await seed.fill(String(before + 1))
        await seed.press('Enter')
      } else await slider(label).press('ArrowRight')
      assert.ok(await value(key) > before, label)
      assert.deepEqual(await host.evaluate(el => Object.keys(el.writes.at(-1))), [key])
    }
    for (const i of ['1', '2', '3', '4', '5']) {
      await phrase.selectOption(i)
      assert.equal(await value('audioSongType'), Number(i))
    }
    await phrase.selectOption('6')
    assert.ok(await value('audioBirdsong') > 0)
    assert.match(await host.locator('svg.contour').getAttribute('aria-label'), /Keel-billed Toucan/)
    await phrase.selectOption('19')
    assert.match(await host.locator('svg.contour').getAttribute('aria-label'), /Legowelt synth mix/)
    await phrase.selectOption('5')
    await button('Pin Song').click()
    await button('LFO A · Bird phrase').click()
    await button('LFO A · Bird phrase').press('ArrowDown')
    const amount = slider('LFO A amount · Bird phrase')
    await amount.press('ArrowLeft')
    await amount.press('Escape')
    await checkSidechain(button('Sidechain · Distance'), 'audioNatureDistance')
    const pitch = slider('Pitch')
    await pitch.scrollIntoViewIfNeeded()
    const dial = await pitch.boundingBox()
    const beforeDrag = await count()
    await page.mouse.move(dial.x + dial.width / 2, dial.y + dial.height / 2)
    await page.mouse.down()
    await page.mouse.move(dial.x + dial.width / 2, dial.y - 12, { steps: 4 })
    await page.mouse.up()
    assert.ok(await count() >= beforeDrag + 3 && await value('audioSongPitch') > 2)
    await pitch.dblclick()
    assert.equal(await value('audioSongPitch'), 0)
    await button('Edit value · Speed').click()
    const exact = host.getByLabel('Exact value · Speed')
    await exact.fill('1.57')
    await exact.press('Enter')
    assert.equal(await value('audioSongPace'), 1.57)
    const kept = () => host.evaluate(el => {
      const s = el.settings
      return [s.audioBirdsong, s.audioCalls, s.audioMacaw, s.birds, s.audioNatureDistance, s.audioNatureSeed, s.audioCrickets]
    })
    const original = await kept()
    for (const name of ['Dawn duet', 'Upper canopy', 'Riverbank', 'Scarlet flight', 'Evening flute', 'Reed beds']) {
      const n = await count()
      await preset.selectOption(name)
      await preset.selectOption(name)
      assert.equal(await count(), n + 1)
      assert.equal(await preset.inputValue(), name)
      assert.deepEqual(await kept(), original)
    }
    await stereo.press('Shift+ArrowLeft')
    await stereo.press('ArrowDown')
    assert.equal(await preset.inputValue(), '')
    assert.equal(await value('audioSongPan'), -10)
    assert.equal(await value('audioSongWidth'), 68)
    await stereo.scrollIntoViewIfNeeded()
    const box = await stereo.boundingBox()
    const x = box.x + box.width / 2, y = box.y + box.height / 2
    const n = await count()
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + 47, y - 20, { steps: 5 })
    assert.ok(await count() >= n + 3)
    assert.ok(await value('audioSongPan') > 0)
    assert.equal(await value('audioSongWidth'), 88)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await value('audioSongPan'), -10)
    assert.equal(await value('audioSongWidth'), 68)
    for (const ending of ['escape', 'blur']) {
      await patch({ audioSongWidth: 68 })
      await page.mouse.move(x, y)
      await page.mouse.down()
      await page.mouse.move(x + 25, y)
      await patch({ audioSongWidth: 31 })
      await page.mouse.move(x + 37, y)
      assert.equal(await value('audioSongWidth'), 31)
      if (ending === 'escape') await page.keyboard.press('Escape')
      else await page.evaluate(() => window.dispatchEvent(new Event('blur')))
      await page.mouse.up()
      assert.equal(await value('audioSongWidth'), 31, 'cancelling Pan keeps the other window’s Spread')
      assert.equal(await value('audioSongPan'), -10)
    }
    await patch({ audioSongWidth: 68 })
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(x, y)
    else await page.mouse.click(x, y)
    assert.ok(Math.abs(await value('audioSongPan')) <= 1)
    await slider('Pan').press('End')
    assert.match(await host.locator('.song h3').textContent(), /Pan inward/)
    const add = button('Add three calling macaws to scene')
    // Protect mapped zeros, including when the signal is also at zero.
    for (const [routes, expected] of [
      [{ audioMacaw: 1 }, { birds: 3, audioMacawChance: 65 }],
      [{ audioMacawChance: 1 }, { birds: 3, audioMacaw: 44 }],
      [{ audioMacaw: 1, audioMacawChance: 1 }, { birds: 3 }],
    ]) {
      const live = await host.evaluate((el, routes) => {
        const level = Object.keys(routes).length === 2 ? 0 : 60
        const routeRanges = Object.fromEntries(Object.keys(routes).map(key =>
          [key, { 1: { min: level, max: level, scale: 1, curve: 1 } }]))
        el.base = { ...el.settings, birds: 0, audioMacaw: 0, audioMacawChance: 0, routes, routeRanges }
        el.settings = window.model.modulate(el.base, 1)
        return Object.keys(routes).map(key => el.settings[key])
      }, routes)
      assert.deepEqual(live, Object.keys(routes).length === 2 ? [0, 0] : [60])
      await add.click()
      assert.deepEqual(await host.evaluate(el => el.writes.at(-1)), expected)
    }
    await host.evaluate(el => {
      el.settings = { ...el.base, routes: {}, routeRanges: {} }
      el.base = undefined
    })
    await patch({ audioMacaw: 80, audioMacawChance: 90, flight: 0 })
    await add.click()
    assert.deepEqual(await host.evaluate(el => el.writes.at(-1)), { birds: 3 })
    assert.match(await host.locator('.flight h3').textContent(), /Flight stopped/)
    await patch({ birds: 0, audioMacaw: 0, audioMacawChance: 0, flight: 1 })
    await add.click()
    assert.deepEqual(await host.evaluate(el => el.writes.at(-1)), { birds: 3, audioMacaw: 44, audioMacawChance: 65 })
    await host.evaluate(el => { el.running = true })
    assert.match(await status(), /3 layers/)
    await patch({ audioLevel: 0 })
    assert.match(await status(), /Master/)
    await patch({ audioLevel: 45, audioMixBirdsMute: 1 })
    assert.match(await status(), /muted/)
    await patch({ audioMixBirdsMute: 0, audioMixCricketsSolo: 1 })
    assert.match(await status(), /soloed/)
    await patch({ audioMixCricketsSolo: 0, audioCalls: 0, audioBirdsong: 0, audioMacawChance: 0 })
    assert.match(await host.locator('.flight h3').textContent(), /Raise Chance/)
    assert.match(await status(), /Raise Song or Calls/)
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioBirdsong'],
      ['map-lfo', { key: 'audioSongType', bit: 1 }],
      ['route-amount', { key: 'audioSongType', bit: 1, amount: 0.99 }],
    ])
    const overflow = await host.evaluate(async el => {
      const bad = []
      el.style.maxHeight = 'none'
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [940, 880, 800, 775, 720, 650, 638, 580, 573, 510, 425, 390, 335, 320, 270, 244]) {
          el.style.width = `${width}px`
          const sliders = [...el.shadowRoot.querySelectorAll('flow-slider')]
          let idle
          for (const level of [0, 100]) {
            el.settings = { ...el.settings, audioSongType: 4, audioSongPan: -100, audioSongPitch: -18, audioSongGap: 45,
              birds: level ? 32 : 0, audioMacaw: level, audioMacawChance: level, audioBirdsong: level, audioCalls: level }
            await el.updateComplete
            const targets = [el, ...el.shadowRoot.querySelectorAll('.case,header,.banks,.voices,.phrase,.knobs,h3,preset-picker,flow-slider,.number-entry')]
            for (const t of targets) {
              if (t.scrollWidth > t.clientWidth + 1) bad.push([theme, width, t.className || t.param || t.localName, t.scrollWidth, t.clientWidth])
            }
            const points = sliders.map(s => [s.offsetLeft, s.offsetTop])
            if (idle && JSON.stringify(idle) !== JSON.stringify(points)) bad.push([theme, width, 'moved'])
            idle = points
            if (width === 880 && el.scrollHeight > 600) bad.push([theme, width, 'height', el.scrollHeight])
          }
        }
      }
      return bad
    })
    assert.deepEqual(overflow, [])
    console.log('Aviary stereo, flybys, all 14 controls, recipes, mapping, pins and 244–940 px layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
  }
}
