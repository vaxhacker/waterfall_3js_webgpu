import { checkSidechain } from './sidechain-controls.mjs'
import { withSoundRoute } from './sound-route.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Render the existing wildlife scheduler to an isolated stereo buffer.
// With variation at zero we can sample each wing stroke and its following gap.
async function checkCricketSound(page) {
  const { outputFiles } = await build({
    stdin: {
      contents: `export { wildlifeVoices } from './packages/waterfall-core/src/sim/wildlife'
        export { mushikagoPresets } from './packages/waterfall-core/src/sim/mushikago'`,
      resolveDir: process.cwd(),
    },
    bundle: true, format: 'esm', write: false, target: 'es2022',
  })
  const results = await page.evaluate(async (source) => {
    const { audioNodes, defaults } = window.model
    const { wildlifeVoices, mushikagoPresets } = await import(source)
    async function render(patch) {
      const rate = 32000
      const ctx = new OfflineAudioContext(2, rate * 2, rate)
      const nodes = audioNodes(ctx)
      const voices = wildlifeVoices(nodes, { Crickets: ctx.destination, Birds: nodes.gain(0) })
      const s = { ...defaults, audioCrickets: 80, ...patch }
      voices.update(s)
      for (let t = .008; t < 2; t += .04) voices.schedule(s, t, t + .14)
      const buffer = await ctx.startRendering()
      const l = buffer.getChannelData(0), r = buffer.getChannelData(1)
      let energy = 0, side = 0, peak = 0
      for (let i = 0; i < l.length; i++) {
        peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
        energy += l[i] ** 2 + r[i] ** 2
        side += (l[i] - r[i]) ** 2
      }
      const energyAt = (t, ms) => {
        const start = Math.round(t * rate)
        return l.subarray(start, start + ms * rate / 1000).reduce((sum, x) => sum + x * x, 0)
      }
      const strokes = Array.from({ length: 4 }, (_, i) => energyAt(.024 + i * .03, 10))
      const gaps = Array.from({ length: 4 }, (_, i) => energyAt(.043 + i * .03, 4))
      return { energy, side, peak, strokes, gaps, rest: energyAt(.154, 352), next: energyAt(.524, 10) }
    }
    const solo = {
      audioCricketCount: 1, audioCricketWidth: 0, audioCricketPulses: 4, audioCricketRate: 2,
      audioCricketSpan: 30, audioCricketSwing: 0,
    }
    const programs = {}
    for (const [name, patch] of Object.entries(mushikagoPresets)) programs[name] = await render(patch)
    return {
      ...programs,
      solo: await render(solo), repeat: await render({ ...solo, audioTempo: 160 }),
      muted: await render({ audioCrickets: 0, audioBirdsong: 100 }),
      distant: await render({ ...solo, audioCricketDistance: 100 }),
      dense: await render({ audioCrickets: 100, audioCricketCount: 18, audioCricketRate: 6, audioCricketPulses: 10 }),
    }
  }, `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
  const { solo, repeat, muted, distant } = results
  for (const [name, { peak }] of Object.entries(results))
    assert.ok(peak < 1 && (name === 'muted' || peak > .0001), name)
  assert.deepEqual(repeat, solo)
  assert.equal(muted.peak, 0)
  assert.ok(solo.strokes.every(n => n > .001) && solo.gaps.every(n => n < 1e-7))
  assert.ok(solo.rest < 1e-7 && solo.next > .001)
  assert.ok(solo.side < 1e-8 && results['Silver reeds'].side > 0)
  assert.ok(distant.energy < solo.energy)
}

export async function checkMushikago(page) {
  await checkCricketSound(page)
  const host = page.locator('#mushikago-test')
  await page.evaluate(() => {
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    const el = document.createElement('mushikago-studio')
    el.id = 'mushikago-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(900px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    el.pins = []
    el.settings = { ...defaults, audioBirdsong: 14, audioNatureDistance: 57, audioNatureSeed: 374,
      audioMixCricketsDry: -2, audioMixCricketsTapeB: -9, routes: { audioCricketSwing: 4 } }
    el.writes = []
    el.signals = []
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    for (const type of ['pin-setting', 'map-lfo', 'route-amount', 'get-audio', 'toggle-audio', 'instrument-note'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
  })
  const dial = name => host.getByRole('slider', { name, exact: true })
  const button = name => host.getByRole('button', { name, exact: true })
  const value = key => host.evaluate((el, key) => el.settings[key], key)
  const patch = values => host.evaluate((el, values) => { el.settings = { ...el.settings, ...values } }, values)
  const writes = () => host.evaluate(el => el.writes.length)
  const status = () => host.getByRole('status').first().textContent()
  const preset = host.getByRole('combobox', { name: 'Crickets preset' })
  const marks = host.locator('.lineup i')
  const pulses = host.locator('.strokes path[fill]')
  const stroke = dial('Pulses cord')
  const count = dial('Voices cord')
  try {
    assert.equal(await writes(), 0)
    assert.match(await status(), /Audio off or paused/)
    assert.equal(await preset.inputValue(), '', 'no sound is chosen while silent')
    assert.match(await host.locator('h3').first().innerText(), /Distance 22% · Seed 271/i)
    await preset.selectOption('One lantern')
    assert.ok(await value('audioCrickets') > 0, 'a chosen sound can be heard')
    assert.equal(await marks.count(), 1)
    await preset.selectOption('Silver reeds')
    const controls = await host.evaluate(el => [...el.shadowRoot.querySelectorAll('flow-slider')].map(node =>
      [node.param, node.label, node.shadowRoot.querySelectorAll('[data-bit]').length, !!node.querySelector('.pin')]))
    const seed = host.getByRole('textbox', { name: 'Seed', exact: true })
    const entry = host.locator('.number-entry[data-setting=audioCricketSeed]')
    assert.equal(await entry.locator('[data-bit]').count(), 5)
    assert.equal(await entry.locator('.pin').count(), 1)
    assert.equal(new Set(controls.map(([key]) => key)).size, 9)
    assert.equal(await seed.getAttribute('data-setting'), 'audioCricketSeed')
    await seed.fill('4021')
    await seed.press('Enter')
    assert.equal(await value('audioCricketSeed'), 4021)
    assert.deepEqual(await host.evaluate(el => el.writes.at(-1)), { audioCricketSeed: 4021 })
    assert.match(await host.locator('h3').first().innerText(), /Seed 4021/i)
    for (const [key, label, routes, pin] of controls) {
      assert.ok(routes === 5 && pin, key)
      assert.match(await dial(label).getAttribute('aria-description'), /Shift.*reset/)
      const before = await value(key)
      await dial(label).press('ArrowRight')
      assert.ok(await value(key) > before, key)
      assert.deepEqual(await host.evaluate(el => Object.keys(el.writes.at(-1))), [key])
    }
    assert.equal(await preset.inputValue(), '')
    await button('Pin Level').click()
    await button('LFO D · Spread').click()
    await checkSidechain(button('Sidechain · Chirp rate'), 'audioCricketRate')
    await button('LFO A · Voices').press('ArrowDown')
    const amount = dial('LFO A amount · Voices')
    await amount.press('ArrowLeft')
    await amount.press('Escape')
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioCrickets'],
      ['map-lfo', { key: 'audioCricketWidth', bit: 8 }],
      ['route-amount', { key: 'audioCricketCount', bit: 1, amount: .99 }],
    ])

    await button('Edit value · Chirp rate').click()
    const exact = host.getByLabel('Exact value · Chirp rate')
    await exact.fill('2.75')
    await exact.press('Enter')
    assert.equal(await value('audioCricketRate'), 2.75)
    await dial('Wing tone').scrollIntoViewIfNeeded()
    const knob = await dial('Wing tone').boundingBox()
    const before = await writes()
    await page.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2)
    await page.mouse.down()
    await page.mouse.move(knob.x + knob.width / 2, knob.y - 9, { steps: 4 })
    await page.mouse.up()
    assert.ok(await writes() >= before + 3 && await value('audioCricketHz') > 4000)
    await dial('Wing tone').dblclick()
    assert.equal(await value('audioCricketHz'), 3750)

    await count.press('Home')
    await count.press('ArrowUp')
    assert.equal(await value('audioCricketCount'), 2)
    assert.equal(await marks.count(), 2)
    await withSoundRoute(host, 'audioCricketCount', 5 / 17, {}, async ({ read, unlink }) => {
      assert.deepEqual(await read(), [2, 7])
      for (const [control, arrow, saved] of [[count, 'Shift+ArrowUp', 3], [dial('Voices'), 'ArrowRight', 4]]) {
        await control.press(arrow)
        assert.deepEqual(await read(), [saved, saved + 5])
        assert.equal(await count.inputValue(), String(saved))
        assert.equal(await dial('Voices').inputValue(), String(saved))
        assert.equal(await marks.count(), saved + 5)
      }
      await unlink()
      assert.equal(await marks.count(), 4)
    })
    await stroke.press('Home')
    await stroke.scrollIntoViewIfNeeded()
    const rail = await stroke.boundingBox()
    const x = rail.x + rail.width / 2
    await page.mouse.move(x, rail.y + rail.height - 23)
    await page.mouse.down()
    await page.mouse.move(x, rail.y + 5, { steps: 8 })
    await page.mouse.up()
    assert.equal(await value('audioCricketPulses'), 10)
    assert.equal(await pulses.count(), 10)
    await dial('Spacing').press('End')
    await dial('Chirp rate').press('End')
    assert.match(await host.locator('h3').last().textContent(), /min. 33 ms rest/)
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      await count.scrollIntoViewIfNeeded()
      const cord = await count.boundingBox()
      await page.touchscreen.tap(cord.x + cord.width / 2, cord.y + 4)
      assert.equal(await marks.count(), 18)
    }

    // Presets are atomic even with a route, non-default sends and the colony’s own seed.
    const kept = () => host.evaluate(({ settings: s }) => [
      s.audioCrickets, s.audioCricketDistance, s.audioCricketSeed, s.audioBirdsong, s.audioNatureDistance, s.audioNatureSeed,
      s.audioLevel, s.audioTempo, s.routes, s.audioMixCricketsDry, s.audioMixCricketsTapeB,
    ])
    const fixed = await kept()
    const names = await preset.locator('option:not(:disabled)').allTextContents()
    assert.equal(names.length, 7)
    for (const name of names) {
      const n = await writes()
      await preset.selectOption(name)
      await preset.selectOption(name)
      assert.equal(await writes(), n + 1)
      assert.equal(await preset.inputValue(), name)
      assert.deepEqual(await kept(), fixed)
      assert.equal(await marks.count(), await value('audioCricketCount'))
      assert.equal(await pulses.count(), await value('audioCricketPulses'))
    }
    await host.evaluate(el => { el.running = true })
    for (const [state, hint] of [
      [{ audioCrickets: 0 }, /Raise Level/],
      [{ audioCrickets: 15, audioLevel: 0 }, /Master/],
      [{ audioLevel: 25, audioMixCricketsMute: 1 }, /muted/],
      [{ audioMixCricketsMute: 0, audioMixBirdsSolo: 1 }, /Another strip/],
      [{ audioMixBirdsSolo: 0, audioTapeASolo: 1 }, /Return/],
      [{ audioTapeASolo: 0, audioMixCricketsDry: -60 }, /Dry off · via B/],
      [{ audioTapeBMute: 1 }, /Return B off/],
      [{ audioTapeBMute: 0, audioMixCricketsTapeB: -60 }, /Dry and sends off/],
      [{ audioMixCricketsDry: 0 }, /upcoming chirps/],
    ]) {
      await patch(state)
      assert.match(await status(), hint)
    }
    const overflow = await host.evaluate(async el => {
      const issues = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [1080, 900, 765, 650, 610, 490, 390, 365, 320, 270, 245]) {
          el.style.width = `${width}px`
          for (const n of [el, ...el.shadowRoot.querySelectorAll('header, h3, .preview, .knobs, flow-slider, .number-entry, preset-picker')])
            if (n.scrollWidth > n.clientWidth + 1) issues.push([theme, width, n.param ?? n.localName])
        }
      }
      const art = el.shadowRoot.querySelector('.landscape')
      for (const w of [900, 650, 390, 348, 270, 245]) {
        el.style.width = `${w}px`
        const base = el.settings
        const bounds = () => [...el.shadowRoot.querySelectorAll('flow-slider,.number-entry,.pull')].map(n => {
          const r = n.getBoundingClientRect()
          return [r.x, r.y, r.width, r.height].join(',')
        }).join('/')
        const initial = bounds()
        el.running = false
        el.settings = { ...base, audioCrickets: 0, audioCricketCount: 18, audioCricketPulses: 10,
          audioCricketRate: 6, audioCricketSpan: 90, audioCricketSeed: 9999, audioCricketDistance: 100 }
        await el.updateComplete
        if (bounds() !== initial) issues.push([w, 'controls moved'])
        if (el.shadowRoot.querySelector('.landscape') !== art) issues.push([w, 'art replaced'])
        el.running = true
        el.settings = base
        await el.updateComplete
      }
      return issues
    })
    assert.deepEqual(overflow, [])
    assert.equal(await host.evaluate(el => el.signals.length), 3)
    console.log('Mushikago controls, pull cords, stereo and chirp previews, routing, presets and isolated audio passed')
  } finally {
    await host.evaluate(el => el.remove())
  }
}
