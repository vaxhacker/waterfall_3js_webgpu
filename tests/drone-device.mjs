import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Render the existing Drone strip and Master, with no connection to speakers.
// Compare its spectrum directly to the pitch readouts and six swell periods.
async function renderDrone(page) {
  const { outputFiles } = await build({
    entryPoints: ['packages/waterfall-core/src/sim/sound-studio.ts'], bundle: true, write: false,
    format: 'esm', minify: true, target: 'es2022',
  })
  const source = `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
  const water = '**/audio/water.wav'
  const file = route => route.fulfill({ path: 'packages/waterfall-core/public/audio/water.wav', contentType: 'audio/wav' })
  await page.route(water, file)
  try {
    const takes = await page.evaluate(async source => {
      const { createStudio } = await import(source)
      async function render(patch) {
        const rate = 24000
        const ctx = new OfflineAudioContext(2, rate * 4, rate)
        const settings = {
          ...window.model.defaults, audioMixDroneSolo: 1, audioTapeBLevel: -60, audioResponse: 0, audioDrops: 0,
          audioPad: 35, audioDetune: 0, audioRoot: 110, audioDrift: 69, ...patch,
        }
        const studio = createStudio(ctx)
        try {
          studio.update(17, 0, settings, 0)
          await studio.ready
          studio.meterLevels('Drone')
          const output = await ctx.startRendering()
          const levels = [...studio.meterLevels('Drone')]
          const left = output.getChannelData(0), right = output.getChannelData(1)
          let peak = 0, energy = 0
          for (let i = 0; i < left.length; i++) {
            energy += left[i] ** 2 + right[i] ** 2
            peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
          }
          // Hann window after the initial parameter glide.
          function amplitude(hz) {
            let sin = 0, cos = 0
            for (let i = rate; i < left.length; i++) {
              const phase = 2 * Math.PI * (i - rate) / rate
              const value = (left[i] + right[i]) * (1 - Math.cos(phase / 3))
              sin += value * Math.sin(hz * phase)
              cos += value * Math.cos(hz * phase)
            }
            return Math.hypot(sin, cos) / (rate * 3)
          }
          studio.silence()
          return {
            peak, levels, rms: Math.sqrt(energy / (2 * left.length)),
            stopped: studio.meterLevels('Drone').every(value => value === 0),
            root: amplitude(110), low: amplitude(107.79), high: amplitude(112.57),
            fifth: amplitude(165), side: amplitude(165 + (1 + .7 * Math.sqrt(3)) / 2),
          }
        } finally { studio.close() }
      }
      return {
        silent: await render({ audioPad: 0 }),
        muted: await render({ audioMixDroneMute: 1 }),
        unison: await render({}),
        loud: await render({ audioPad: 100 }),
        split: await render({ audioDetune: 40 }),
        fast: await render({ audioDrift: 2 }),
        wet: await render({ audioMixDroneDry: -60, audioTapeBLevel: 0 }),
      }
    }, source)
    const { silent, muted, unison, loud, split, fast, wet } = takes
    assert.equal(silent.peak, 0)
    assert.equal(muted.peak, 0)
    assert.ok(Object.values(takes).every(t => t.peak < 1 && t.stopped))
    assert.ok(unison.rms > .001 && loud.rms > 2 * unison.rms)
    assert.ok(unison.levels.every(value => value > .001))
    assert.ok(unison.root > 10 * Math.max(unison.low, unison.high))
    assert.ok(Math.min(split.low, split.high) > 10 * split.root)
    assert.ok(unison.side < unison.fifth * .05 && fast.side > fast.fifth * .25)
    assert.deepEqual(wet.levels, [0, 0])
    assert.ok(wet.rms > .0001)
    console.log('Drone stereo RMS at 0/35/100%', silent.rms, unison.rms, loud.rms)
    return split.levels
  } finally { await page.unroute(water, file) }
}

export async function checkDrone(page) {
  const levels = await renderDrone(page)

  const host = page.locator('#drone-test')
  const viewport = page.viewportSize()
  const reduced = await page.evaluate(levels => {
    const { defaults, applyPatch, updateWindowStyle, palette } = window.model
    const el = document.createElement('drone-studio')
    el.id = 'drone-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto;z-index:500'
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.settings = el.base = { ...defaults, audioPad: 1, audioChoir: 49, audioRoot: 110, audioLevel: 43,
      audioMixDroneTapeB: -10, audioMixChoirTapeB: -12, routes: { audioDrift: 4 } }
    el.pins = []
    el.writes = []
    el.signals = []
    el.reads = []
    el.meterLevels = bus => { el.reads.push(bus); return levels }
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = el.base = applyPatch(el.base, detail)
    })
    for (const type of ['map-lfo', 'pin-setting', 'toggle-audio', 'instrument-note', 'open-input'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  }, levels)
  const dial = name => host.getByRole('slider', { name, exact: true })
  const button = name => host.getByRole('button', { name, exact: true })
  const status = () => host.locator('.status').innerText()
  const patch = update => host.evaluate((el, data) => { el.settings = el.base = { ...el.base, ...data } }, update)
  const count = () => host.evaluate(el => el.writes.length)
  const get = key => host.evaluate((el, key) => el.settings[key], key)
  const pair = () => host.evaluate(el => [el.settings.audioDetune, el.settings.audioDrift])
  const pitch = () => host.locator('.pitch strong').allTextContents()
  const preset = host.getByRole('combobox', { name: 'Strata preset' })
  const suns = host.getByRole('group', { name: 'Strata twin suns' })
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await host.getByRole('slider').count(), 3)
    assert.equal(await count(), 0)
    assert.match(await status(), /off or paused/)
    assert.equal(await preset.inputValue(), 'Blue hour')
    await preset.selectOption('Eclipse')
    await preset.selectOption('Eclipse')
    assert.equal(await count(), 1)
    assert.deepEqual(await host.evaluate(el => el.writes[0]), { audioDetune: 0, audioDrift: 69 })
    assert.deepEqual(await pitch(), ['110.00 Hz', 'Unison', '110.00 Hz'])
    assert.equal(await get('audioPad'), 1)
    await dial('Detune').press('End')
    assert.equal(await preset.inputValue(), '')
    assert.deepEqual(await pitch(), ['107.79 Hz', '4.79 Hz', '112.57 Hz'])
    const ruler = await host.locator('.scale').boundingBox()
    const mid = ruler.y + ruler.height / 2
    await page.mouse.move(ruler.x + ruler.width * .8, mid)
    await page.mouse.down()
    await page.mouse.move(ruler.x + ruler.width / 2, mid, { steps: 5 })
    await page.mouse.up()
    assert.deepEqual(await pair(), [0, 69], 'the detune ruler leaves the drift period alone')
    assert.deepEqual(await pitch(), ['110.00 Hz', 'Unison', '110.00 Hz'])
    await dial('Detune').press('End')
    const wave = () => host.locator('.swells path').first().getAttribute('transform')
    const slow = await wave()
    await dial('Drift period').press('Home')
    assert.notEqual(await wave(), slow)
    assert.equal(await host.locator('.swells path').count(), 6)
    assert.equal(await host.locator('.swells strong').innerText(), '0.7–1.2 s')
    await suns.press('Home')
    await suns.press('Shift+ArrowRight')
    await suns.press('ArrowUp')
    assert.deepEqual(await pair(), [10, 3])
    await button('Edit value · Detune').click()
    const exact = host.getByLabel('Exact value · Detune')
    await exact.fill('18')
    await exact.press('Enter')
    assert.equal(await get('audioDetune'), 18)
    const bank = await host.locator('preset-picker').evaluate(el => Object.keys(el.recipes))
    for (const name of bank) {
      const previous = await count()
      await preset.selectOption(name)
      assert.equal(await count(), previous + 1)
      assert.deepEqual(await host.evaluate(el => Object.keys(el.writes.at(-1)).sort()), ['audioDetune', 'audioDrift'])
      assert.equal(await preset.inputValue(), name)
    }

    const box = await host.locator('.plot').boundingBox()
    const x = f => box.x + f * box.width
    const y = f => box.y + f * box.height
    await page.mouse.click(x(.75), y(.5))
    assert.deepEqual(await pair(), [20, 46])
    const before = await count()
    await page.mouse.down()
    await page.mouse.move(x(.95), y(.18), { steps: 6 })
    assert.ok(await count() > before + 3)
    assert.ok(await get('audioDetune') > 33 && await get('audioDrift') > 68)
    await page.keyboard.press('Escape')
    await page.mouse.move(x(.8), y(.22))
    await page.mouse.up()
    assert.deepEqual(await pair(), [20, 46])
    await page.mouse.click(x(.25), y(.5))
    assert.deepEqual(await pair(), [20, 46])
    await page.mouse.down()
    await page.mouse.move(x(.15), y(.08))
    await suns.blur()
    await page.mouse.up()
    assert.deepEqual(await pair(), [20, 46])
    // A second editor can take Detune while this hand keeps moving Drift.
    // A new visit retires both axes even if one or both still match.
    for (const mode of ['edit', 'same', 'detune']) {
      await host.evaluate(el => { el.settings = { ...el.base, audioDetune: 8, audioDrift: 30 } })
      await page.mouse.move(x(.75), y(.5))
      await page.mouse.down()
      await page.mouse.move(x(.92), y(.2))
      const [spread, period] = await pair()
      assert.ok(spread > 30 && period > 65)
      const reload = mode !== 'edit', next = mode === 'same' ? spread : 7
      if (reload) await host.evaluate(el => { el.scene = {} })
      await patch({ audioDetune: next })
      const edits = await count()
      await page.mouse.move(x(.92), y(.3))
      if (!reload) {
        assert.equal(await get('audioDetune'), 7)
        assert.ok(await get('audioDrift') < period)
        assert.deepEqual(await host.evaluate(el => Object.keys(el.writes.at(-1))), ['audioDrift'])
      }
      await page.keyboard.press('Escape')
      await page.mouse.up()
      assert.deepEqual(await pair(), [next, reload ? period : 46])
      if (reload) assert.equal(await count(), edits)
      await patch({ audioDetune: 20, audioDrift: 46 })
    }
    await host.locator('.times span').first().click()
    assert.deepEqual(await pair(), [20, 90])
    await host.locator('.scale span').nth(1).click()
    assert.deepEqual(await pair(), [0, 90])
    await page.mouse.click(x(.5), y(.5))
    assert.deepEqual(await pair(), [0, 46])
    assert.deepEqual(await host.evaluate(el => [...new Set(el.writes.flatMap(Object.keys))].sort()), ['audioDetune', 'audioDrift'])
    assert.deepEqual(await host.evaluate(el => el.reads), [])
    await button('Pin Drone level').click()
    await button('LFO A · Detune').click()
    await checkSidechain(button('Sidechain · Drift period'), 'audioDrift')
    for (const [key, value] of Object.entries({ audioRoot: 110, audioLevel: 43, audioChoir: 49, audioPad: 1,
      audioMixDroneTapeB: -10, audioMixChoirTapeB: -12, routes: { audioDrift: 4 } }))
      assert.deepEqual(await get(key), value)

    const enter = host.getByRole('combobox', { name: 'Enter', exact: true })
    assert.equal(await enter.inputValue(), '0')
    await enter.selectOption({ label: 'Next bar' })
    assert.equal(await get('audioPadEnter'), 1)
    assert.equal(await get('audioBrinEnter'), 0)
    assert.equal(await get('audioPad'), 1)
    assert.match(await status(), /off or paused/)
    await patch({ audioPad: 0 })
    await host.evaluate(el => {
      el.running = true
      el.readVoice = () => ({ time: 1, waiting: true })
    })
    assert.match(await status(), /Raise Drone level/)
    await dial('Drone level').press('ArrowUp')
    assert.equal(await get('audioPad'), 1)
    await preset.selectOption('Blue hour')
    assert.equal(await get('audioPad'), 1)
    assert.equal(await enter.inputValue(), '1')
    await host.getByText('Waiting for bar').waitFor()
    await host.screenshot({ path: '.cache/strata-entry.png' })
    await host.evaluate(el => { el.readVoice = () => undefined })
    await host.getByText('Audio running').waitFor()
    for (const [i, value] of levels.entries()) {
      const name = `Drone dry ${i ? 'right' : 'left'} peak`
      const db = (20 * Math.log10(value)).toFixed(1)
      await host.getByRole('meter', { name }).and(host.locator(`[aria-valuenow="${db}"]`)).waitFor()
    }
    assert.deepEqual(await host.evaluate(el => [...new Set(el.reads)]), ['Drone'])
    assert.ok(await host.locator('.glow').evaluate(el => +el.style.opacity > 0))
    await host.evaluate(el => { el.settings = { ...el.base, audioDrift: 54 } })
    assert.equal(await preset.inputValue(), 'Blue hour')
    const drift = dial('Drift period')
    assert.equal(await drift.inputValue(), '28', 'the edit target stays at the written Blue hour value')
    assert.match(await drift.getAttribute('aria-description'), /Saved 28.*Live 54/)
    assert.match(await button('Edit value · Drift period').innerText(), /54/)
    assert.equal(await host.locator('.origin .low').isVisible(), true)
    const moving = await host.locator('.orbit:not(.origin) .high').boundingBox()
    const writes = await count()
    await page.mouse.click(moving.x + moving.width / 2, moving.y + moving.height / 2)
    assert.equal(await count(), writes)
    await patch({ audioMixDroneMute: 1 })
    assert.match(await status(), /Drone muted/)
    await patch({ audioMixDroneMute: 0, audioMixFallsSolo: 1 })
    assert.match(await status(), /strip soloed/)
    await patch({ audioMixFallsSolo: 0, audioTapeASolo: 1 })
    assert.match(await status(), /Return soloed/)
    await patch({ audioTapeASolo: 0, audioMixDroneDry: -60 })
    assert.match(await status(), /Dry off · via B/)
    await patch({ audioMixDroneTapeB: -60 })
    assert.match(await status(), /Dry and sends off/)
    await patch({ audioMixDroneDry: 0 })
    assert.doesNotMatch(await status(), /Dry and sends off/)
    await patch({ audioLevel: 0 })
    assert.match(await status(), /Master/)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await host.locator('.glow').isVisible(), false)
    await host.evaluate(el => { el.style.display = 'none' })
    await page.waitForTimeout(70)
    const polls = await host.evaluate(el => el.reads.length)
    await page.waitForTimeout(100)
    assert.equal(await host.evaluate(el => el.reads.length), polls)

    await layout(host)
    await page.setViewportSize({ width: 360, height: 800 })
    await host.evaluate(el => { el.style.width = '360px' })
    const mobile = await host.locator('.plot').boundingBox()
    const tap = [mobile.x + mobile.width * .2, mobile.y + mobile.height * .5]
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.touchscreen.tap(...tap)
    else await page.mouse.click(...tap)
    assert.deepEqual(await pair(), [24, 46])
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioPad'], ['map-lfo', { key: 'audioDetune', bit: 1 }],
    ])
    console.log('Drone twin suns, pitch preview, scoped presets, meter and 245–940 px layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
    if (viewport) await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : null })
  }
}

async function layout(host) {
  const errors = await host.evaluate(async el => {
    el.style.display = 'block'
    el.style.maxHeight = 'none'
    const root = el.shadowRoot
    const bad = []
    const nodes = [el, ...root.querySelectorAll('.chassis,header,.display,.pitch,.output,.monitor,.meter,.shared,.swells,.device-choice,flow-slider,preset-picker')]
    const dials = Array.from(root.querySelectorAll('flow-slider'))
    for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
      el.theme(theme)
      for (const width of [940, 900, 761, 760, 650, 645, 644, 520, 440, 390, 360, 335, 320, 319, 290, 282, 281, 270, 245]) {
        el.style.width = `${width}px`
        let previous
        for (const full of [true, false]) {
          el.running = full
          el.settings = el.base = { ...el.base, audioPad: full ? 100 : 0, audioDrift: full ? 90 : 2,
            audioRoot: full ? 330 : 55, audioDetune: full ? 40 : 0, audioLevel: 55, audioMixFieldSolo: Number(full) }
          await el.updateComplete
          await Promise.all(dials.map(d => d.updateComplete))
          for (const node of nodes) if (node.scrollWidth > node.clientWidth + 1)
            bad.push([theme, width, node.className || node.param || node.localName, 'overflow'])
          const positions = [root.querySelector('.sky'), ...dials.map(d => d.shadowRoot.querySelector('input'))]
            .map(node => { const { x, y } = node.getBoundingClientRect(); return [x, y] })
          if (previous && JSON.stringify(previous) !== JSON.stringify(positions)) bad.push([theme, width, 'moved'])
          previous = positions
        }
      }
    }
    return bad
  })
  assert.deepEqual(errors, [])
}
