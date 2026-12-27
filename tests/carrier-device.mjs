import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Exercise the actual Web Audio source with patches emitted by the window.
// The render has no speaker sink and never opens global audio.
async function checkSound(page, patches) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `import { createCarrier } from './src/sim/carrier'
        window.carrierSource = createCarrier`,
    },
    target: 'es2022', write: false, bundle: true, minify: true,
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const result = await page.evaluate(async bank => {
    const { audioNodes, defaults } = window.model
    const create = window.carrierSource
    delete window.carrierSource
    const rate = 48000
    const peak = x => x.reduce((p, v) => Math.max(p, Math.abs(v)), 0)
    const difference = (a, b) => peak(a.map((v, i) => v - b[i]))
    const pitch = (x, start, end) => {
      const crossings = []
      for (let i = Math.round(rate * start); i < rate * end; i++) {
        if (x[i] <= 0 && x[i + 1] > 0) crossings.push(i - x[i] / (x[i + 1] - x[i]))
      }
      return rate * (crossings.length - 1) / (crossings.at(-1) - crossings[0])
    }
    const start = performance.now()
    const basic = { ...defaults, ...bank['Pure carrier'], audioCarrier: 34, audioCarrierOffset: 5 }
    async function render(changes, seconds = 1, edit = false) {
      const context = new OfflineAudioContext(2, rate * seconds, rate)
      const s = { ...basic, ...changes }
      const player = create(audioNodes(context), context.destination, s)
      player.update(s)
      const events = edit ? [.5, 1.25].map(time => context.suspend(time).then(() => {
        if (time === .5) player.update({ ...s, audioCarrierHz: 440 })
        else player.stop()
        return context.resume()
      })) : []
      const [pcm] = await Promise.all([context.startRendering(), ...events])
      return [pcm.getChannelData(0), pcm.getChannelData(1)]
    }
    const [pure] = await render({})
    const [repeated] = await render({ audioRoot: 99, audioTempo: 176 })
    const mono = await render({ audioCarrierWidth: 0 })
    const [rich] = await render({ audioCarrierBlend: 100 })
    const [silent] = await render({ audioCarrier: 0 })
    const live = await render({}, 2, true)
    const sweep = await render({ audioCarrierSweep: 12, audioCarrierCycle: 4 }, 3.2)
    const [glide] = await render({ audioCarrierGlide: 2 }, 2.5)
    const full = { audioCarrier: 100, audioCarrierWidth: 0, audioCarrierSweep: 12,
      audioCarrierBlend: 100, audioCarrierOffset: 32 }
    const levels = []
    for (const s of [...Object.values(bank), { ...full, audioCarrierHz: 45 }, { ...full, audioCarrierHz: 3600 }]) {
      const stereo = await render(s, .5)
      levels.push(stereo.map(peak))
    }
    return {
      levels, quiet: peak(silent), stopped: peak(live[0].subarray(rate * 1.6)),
      mono: difference(...mono.map(x => x.subarray(rate * .6))), color: difference(pure, rich), repeat: difference(pure, repeated),
      live: live.map(x => [pitch(x, .2, .45), pitch(x, .9, 1.2)]),
      sweep: sweep.map(x => [pitch(x, .96, 1.04), pitch(x, 2.96, 3.04)]),
      glide: [pitch(glide, .01, .1), pitch(glide, 2, 2.4)],
      ms: Math.round(performance.now() - start),
    }
  }, patches)
  assert.ok(result.levels.flat().every(x => x > .001 && x < .19))
  assert.equal(result.quiet, 0)
  assert.equal(result.stopped, 0)
  assert.ok(result.mono < 1e-6)
  assert.ok(result.color > .005)
  assert.ok(result.repeat < 1e-6)
  assert.deepEqual(result.live.map(row => row.map(Math.round)), [[220, 440], [225, 445]])
  assert.deepEqual(result.sweep.map(row => row.map(Math.round)), [[440, 110], [445, 115]])
  assert.ok(result.glide[0] > 110 && result.glide[0] < 140 && result.glide[1] > 218)
  console.log(`Carrier rendered in ${result.ms} ms. Peak ${Math.max(...result.levels.flat()).toFixed(3)}`)
}

export async function checkCarrier(page) {
  const viewport = page.viewportSize()
  await page.setViewportSize({ width: 1100, height: 800 })
  const host = page.locator('#carrier-test')
  const fields = ['audioCarrier', 'audioCarrierHz', 'audioCarrierOffset', 'audioCarrierGlide',
    'audioCarrierSweep', 'audioCarrierCycle', 'audioCarrierBlend', 'audioCarrierWidth']
  await page.evaluate(() => {
    const { defaults, updateWindowStyle, palette } = window.model
    const el = document.createElement('carrier-studio')
    el.id = 'carrier-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:min(900px,100vw);max-height:100dvh;overflow:auto;z-index:500'
    el.theme = name => updateWindowStyle(el.style, { ...defaults, ...palette(name), theme: name })
    el.theme('Lagoon')
    el.settings = { ...defaults, audioCarrier: 0, audioLevel: 31, audioTempo: 90, audioChant: 72,
      audioMixCarrierDry: -8, routes: { audioCarrierSweep: 4 } }
    el.pins = []
    el.writes = []
    el.signals = []
    el.reads = []
    el.addEventListener('get-audio', e => e.detail({ meterLevels: id => {
      el.reads.push(id)
      return [.1, .01]
    } }))
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = { ...el.settings, ...detail }
    })
    for (const type of ['pin-setting', 'map-lfo', 'toggle-audio', 'instrument-note'])
      el.addEventListener(type, e => el.signals.push([type, e.detail]))
    document.body.append(el)
  })
  const button = name => host.getByRole('button', { name, exact: true })
  const dial = name => host.getByRole('slider', { name, exact: true })
  const preset = host.getByRole('combobox', { name: 'Carrier preset' })
  const apply = button('Apply Carrier preset')
  const ribbon = host.getByRole('group', { name: 'Pitch ribbon' })
  const read = key => host.evaluate((el, k) => el.settings[k], key)
  const count = () => host.evaluate(el => el.writes.length)
  const idle = () => host.evaluate(async el => {
    // Wait for IntersectionObserver before counting three meter periods.
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const reads = el.reads.length
    await new Promise(resolve => setTimeout(resolve, 150))
    return el.reads.length === reads
  })
  const status = host.locator('carrier-scope .status b')
  const patches = {}
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  try {
    assert.equal(await count(), 0)
    assert.equal(await host.getByRole('slider').count(), fields.length)
    assert.equal(await host.getByRole('button', { name: /^LFO [A-D] ·/ }).count(), 32)
    assert.equal(await host.getByRole('button', { name: /^Sidechain ·/ }).count(), fields.length)
    assert.match(await status.innerText(), /level at zero/i)
    await preset.focus()
    await preset.press('Escape')
    assert.equal(await preset.inputValue(), '', 'no sound is chosen while silent')
    assert.equal(await host.locator('.partials i').count(), 0)
    const unison = await host.locator('carrier-scope .flower').first().getAttribute('transform')
    assert.equal(await count(), 0)
    const flower = host.locator('carrier-scope > svg')
    await flower.scrollIntoViewIfNeeded()
    const rect = await flower.boundingBox()
    const start = { x: rect.x + rect.width/2, y: rect.y + rect.height/2 }
    const original = await host.evaluate(el => el.settings)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x+rect.width*.21, start.y-rect.height*.2,{steps:5})
    assert.ok(await read('audioCarrierHz') > original.audioCarrierHz)
    assert.ok(await read('audioCarrierBlend') > original.audioCarrierBlend)
    assert.equal(await read('audioCarrierOffset'), original.audioCarrierOffset)
    assert.equal(await read('audioCarrier'),0)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.deepEqual(await host.evaluate(el => el.settings),original)
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x + 35, start.y)
    await host.evaluate(el => { el.settings = { ...el.settings, audioCarrierBlend: 31 } })
    await page.mouse.move(start.x + 53, start.y)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('audioCarrierBlend'), 31, 'pitch drag leaves an independent timbre edit alone')
    assert.equal(await read('audioCarrierHz'), original.audioCarrierHz)
    const pair = await host.evaluate(async el => {
      const saved = el.settings
      el.settings = { ...saved, audioCarrier: 24, audioCarrierHz: 220, audioRoot: 110,
        audioMood: 1, audioWf2080: 0, audioSynth: 0 }
      await el.updateComplete
      const hz = el.shadowRoot.querySelector('carrier-scope').pair.audioCarrierHz
      const written = el.shadowRoot.querySelector('flow-slider').value
      el.settings = { ...saved, audioCarrierBlend: 0 }
      return [hz.toFixed(1), written]
    })
    assert.deepEqual(pair, ['246.9', 220], 'Bright remaps the target, keeping the pitch dial editable')
    await flower.press('ArrowUp')
    assert.equal(await read('audioCarrierBlend'),5)
    await flower.press('ArrowDown')
    assert.equal(await read('audioCarrierBlend'),0)
    const names = (await preset.locator('option').allTextContents()).slice(1)
    assert.equal(names.length, 7)
    await dial('Spread').press('ArrowLeft')
    for (const name of names) {
      const before = await count()
      await preset.selectOption({ label: name })
      assert.equal(await count(), before + 1)
      assert.equal(await preset.inputValue(), name)
      assert.equal(await apply.count(),0)
      const patch = await host.evaluate(el => el.writes.at(-1))
      assert.deepEqual(Object.keys(patch).sort(), [...fields].sort())
      assert.ok(await read('audioCarrier') > 0, 'a chosen sound can be heard')
      patches[name] = patch
    }
    await host.evaluate(el => { el.settings = { ...el.settings, audioCarrier: 0 } })
    assert.deepEqual(await host.evaluate(el => el.reads), [])
    assert.equal(await read('audioLevel'), 31)
    assert.equal(await read('audioChant'), 72)
    assert.equal(await read('audioTempo'), 90)
    assert.equal(await read('audioMixCarrierDry'), -8)
    assert.deepEqual(await read('routes'), { audioCarrierSweep: 4 })
    await dial('Level').press('ArrowUp')
    await preset.selectOption({ label: 'Slow ascent' })
    assert.equal(await read('audioCarrier'), 1)
    assert.equal(await preset.inputValue(), 'Slow ascent')
    assert.notEqual(await host.locator('carrier-scope .flower').first().getAttribute('transform'), unison)
    assert.equal(await host.locator('carrier-scope .harmonics').first().getAttribute('opacity'), '0.27')
    // At 440 Hz partials 2–5, 7 and 8 fit the scale. The sixth is absent.
    const marks = await host.locator('.partials.first i').evaluateAll(dots => dots.map(dot =>
      Math.round(45 * 80 ** (Number.parseFloat(dot.style.left) / 100))))
    assert.deepEqual(marks, [880, 1320, 1760, 2200, 3080, 3520])
    assert.match(await status.innerText(), /off or paused/i)
    await button('Pin Spread').click()
    await button('LFO C · Sweep').click()
    await button('Disconnect').click()
    await toggleSidechain(button('Sidechain · Overtone'))
    await button('Edit value · Pitch').click()
    const exact = host.getByLabel('Exact value · Pitch')
    await exact.fill('220.125')
    await exact.press('Enter')
    assert.equal(await read('audioCarrierHz'), 220.125)
    assert.equal(await preset.inputValue(), '')
    await dial('Beat offset').press('Home')
    assert.match(await host.locator('.pair').innerText(), /unison/i)
    await ribbon.press('ArrowUp')
    assert.equal(await read('audioCarrierOffset'), .1)
    assert.equal(await read('audioCarrierHz'), 220.125)
    await ribbon.press('End')
    await ribbon.press('Shift+ArrowLeft')
    assert.equal(await read('audioCarrierHz'), 3599.9)
    await dial('Sweep').press('End')
    assert.match(await host.locator('.caption').innerText(), /7199.8 Hz/)
    await dial('Level').press('Home')
    await host.evaluate(el => { el.running = true })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await dial('Level').press('ArrowUp')
    assert.equal(await read('audioCarrier'), 1)
    await host.locator('carrier-scope [aria-valuenow="-20.0"]').waitFor({ state: 'attached' })
    assert.deepEqual(await host.evaluate(el => [...new Set(el.reads)]), ['Carrier'])
    assert.equal(await host.locator('carrier-scope [aria-valuenow="-40.0"]').count(), 1)
    await host.evaluate(el => { el.style.display = 'none' })
    assert.ok(await idle())
    await host.evaluate(el => { el.style.display = '' })
    await ribbon.waitFor()
    const box = await ribbon.boundingBox()
    const x = box.x + box.width * .25, y = box.y + box.height / 2
    await page.mouse.move(x, y)
    await page.mouse.down()
    const previous = await count()
    await page.mouse.move(x + box.width * .5, y - 70, { steps: 5 })
    assert.ok(await count() >= previous + 2)
    assert.ok(await read('audioCarrierOffset') > 1)
    assert.ok(await read('audioCarrierHz') < 3000)
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await read('audioCarrierHz'), 3599.9)
    assert.equal(await read('audioCarrierOffset'), .1)
    const saved = await host.evaluate(el => el.settings)
    const ribbonState = el => [el.settings.audioCarrierHz, el.settings.audioCarrierOffset, el.writes.length]
    for (const reload of [false, true]) {
      if (reload) await host.evaluate(el => {
        el.settings = { ...el.settings, ...el.shadowRoot.querySelector('preset-picker').recipes[0].patch }
      })
      const initial = await host.evaluate(ribbonState)
      await page.mouse.move(x, y)
      await page.mouse.down()
      let incoming
      try {
        await page.mouse.move(x + box.width * .5, y - 50)
        assert.ok(await count() > initial[2])
        await host.evaluate((el, restore) => {
          el.scene = {}
          el.settings = { ...el.settings, ...restore }
        }, reload ? { audioCarrierHz: initial[0], audioCarrierOffset: initial[1] } : {})
        incoming = await host.evaluate(ribbonState)
        await page.keyboard.press('Escape')
        await page.mouse.move(x + 40, y + 32)
      } finally { await page.mouse.up() }
      assert.deepEqual(await host.evaluate(ribbonState), incoming)
      await host.evaluate((el, saved) => { el.settings = saved }, saved)
    }
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      await page.touchscreen.tap(x, y)
      assert.ok(await read('audioCarrierHz') < 200)
    }
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixCarrierMute: 1 } })
    assert.match(await status.innerText(), /muted/i)
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixCarrierMute: 0, audioMixFallsSolo: 1 } })
    assert.match(await status.innerText(), /solo/i)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await host.evaluate(el => { el.settings = { ...el.settings, audioMixFallsSolo: 0 } })
    await status.filter({ hasText: 'Reduced motion' }).waitFor()
    assert.ok(await idle())
    const overflow = await host.evaluate(el => {
      const errors = []
      for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
        el.theme(theme)
        for (const width of [930, 900, 767, 650, 638, 637, 540, 454, 453, 390, 350, 349, 270, 245]) {
          el.style.width = `${width}px`
          for (const node of [el, ...el.shadowRoot.querySelectorAll('.bank, .console, .caption, flow-slider, carrier-scope, preset-picker')]) {
            if (node.scrollWidth > node.clientWidth + 1)
              errors.push([theme, width, node.param ?? node.localName, node.scrollWidth, node.clientWidth])
          }
        }
      }
      return errors
    })
    assert.deepEqual(overflow, [])
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioCarrierWidth'],
      ['map-lfo', { key: 'audioCarrierSweep', bit: 4 }],
      ['map-lfo', { key: 'audioCarrierBlend', bit: 16 }],
    ])
    await checkSound(page, patches)
  } finally {
    await host.evaluate(el => el.remove())
    if (viewport) await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : null })
  }
}
