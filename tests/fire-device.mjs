import { toggleSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Render actual patches from the picker without opening a playback context.
// Suspend a live test graph so the window can inspect real analyser peaks.
async function renderFire(page, host, bank) {
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      import { createFire } from './src/sim/fire-sound'
      window.testFire = createFire` },
    write: false, bundle: true, minify: true, target: 'es2022',
  })
  await page.addScriptTag({ content: outputFiles[0].text })
  const result = await host.evaluate(async (el, patches) => {
    const createFire = window.testFire
    delete window.testFire
    const { audioNodes, createMixer } = window.model
    const rate = 32000
    const frames = rate * 2
    let seed = 31415
    const signal = Float32Array.from({ length: frames }, () => {
      seed = (1664525 * seed + 1013904223) >>> 0
      return seed / 2 ** 32 - .5
    })
    async function render(settings, observe = false) {
      const ctx = new OfflineAudioContext(2, frames, rate)
      const noise = ctx.createBuffer(1, frames, rate)
      noise.copyToChannel(signal, 0)
      const wind = ctx.createBufferSource()
      wind.buffer = noise
      wind.start()
      const nodes = audioNodes(ctx)
      const master = nodes.gain(1)
      master.connect(ctx.destination)
      const mixer = observe && createMixer(nodes, master, nodes.gain(0), master)
      const fire = createFire(nodes, noise, wind, mixer ? mixer.inputs.Fire : master)
      fire.update(settings)
      // Hold timing, timbre and pan draws constant across the comparisons.
      const random = Math.random
      try {
        Math.random = () => .65
        for (let t = .15; t < 2; t += .04) fire.schedule(settings, t, t + .14)
      } finally { Math.random = random }
      if (observe) {
        mixer.update(el.settings)
        await mixer.ready
        mixer.meterLevels('Fire') // install the analyser before rendering
        const pause = ctx.suspend(.4)
        const done = ctx.startRendering()
        await pause
        el.meterLevels = id => {
          el.reads.push(id)
          return mixer.meterLevels(id)
        }
        el.resume = async () => { await ctx.resume(); await done; mixer.close() }
        return mixer.meterLevels('Fire').map(n => (20 * Math.log10(n)).toFixed(1))
      }
      const pcm = await ctx.startRendering()
      const left = pcm.getChannelData(0), right = pcm.getChannelData(1)
      const peak = data => data.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)
      return { peak: peak(left), spread: peak(left.map((v, i) => v - right[i])),
        active: left.reduce((n, x) => n + Number(Math.abs(x) > .0001), 0) }
    }
    const cold = patches['Cold hearth']
    const sparks = { ...patches['Spark shower'], audioFlame: 0 }
    const peaks = {}
    for (const [name, patch] of Object.entries(patches)) peaks[name] = (await render(patch)).peak
    return {
      peaks, timber: await render({ ...cold, audioTimber: 80 }),
      sparks: await render(sparks), narrow: await render({ ...sparks, audioFireWidth: 0 }),
      slow: await render({ ...sparks, audioFireRate: .2 }),
      measured: await render(patches['Pine logs'], true),
    }
  }, bank)
  for (const [name, peak] of Object.entries(result.peaks)) {
    if (name === 'Cold hearth') assert.equal(peak, 0)
    else assert.ok(peak > .001 && peak < 1, `${name} peak ${peak}`)
  }
  assert.ok(result.timber.peak > .001 && result.sparks.peak > .001)
  assert.equal(result.narrow.spread, 0)
  assert.ok(result.sparks.spread > .001)
  assert.ok(result.sparks.active > 3 * result.slow.active)
  assert.ok(result.measured.every(db => Number(db) > -60 && Number(db) < 0))
  console.log(`Fire dry peaks ${result.measured.join(' / ')} dBFS. Tested ${Object.keys(bank).length} programs.`)
  return result.measured
}

export async function checkFire(page) {
  const viewport = page.viewportSize()
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  await page.setViewportSize({ width: 1050, height: 860 })
  await page.evaluate(() => {
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    const el = document.createElement('fire-studio')
    el.id = 'test-fire'
    el.style.cssText = 'position:fixed;left:0;top:0;width:900px;z-index:500'
    el.theme = name => updateWindowStyle(el.style, { ...defaults, ...palette(name), theme: name })
    el.theme('Lagoon')
    el.settings = { ...defaults, fire: false, audioLevel: 54, audioTempo: 97,
      audioMixFirePan: -8, audioMixFireTapeB: -60, routes: { audioFireWidth: 4 } }
    el.pins = []
    el.writes = []
    el.reads = []
    el.events = []
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    for (const type of ['pin-setting', 'map-lfo', 'toggle-audio', 'instrument-note', 'load-scene'])
      el.addEventListener(type, event => el.events.push([type, event.detail]))
    document.body.append(el)
  })
  const host = page.locator('#test-fire')
  const role = (type, name) => host.getByRole(type, { name, exact: true })
  const dial = name => role('slider', name)
  const button = name => role('button', name)
  const preset = role('combobox', 'Fire sounds preset')
  const status = host.locator('[role=status]')
  const writes = () => host.evaluate(el => el.writes.length)
  const read = key => host.evaluate((el, key) => el.settings[key], key)
  const keys = ['audioEmbers', 'audioFireRate', 'audioFireWidth', 'audioFlame', 'audioTimber']
  const bank = {}
  try {
    assert.equal(await writes(), 0)
    assert.equal(await host.getByRole('slider').count(), 5)
    assert.equal(await host.getByRole('button', { name: /^LFO [A-D] ·/ }).count(), 20)
    assert.equal(await host.getByRole('button', { name: /^Sidechain ·/ }).count(), 5)
    assert.match(await status.innerText(), /off or paused/i)
    assert.equal((await host.locator('header h2').textContent()).trim(), 'FireSound')
    assert.equal(await preset.inputValue(), 'Cold hearth')
    await dial('Timber pops').press('ArrowRight')
    assert.equal(await read('audioTimber'), 1)
    const programs = (await preset.locator('option').allTextContents()).slice(1)
    assert.ok(programs.length >= 7)
    for (const name of programs) {
      const before = await writes()
      await preset.selectOption({ label: name })
      await preset.selectOption({ label: name })
      assert.equal(await writes(), before + 1, name)
      const patch = await host.evaluate(el => el.writes.at(-1))
      assert.deepEqual(Object.keys(patch).sort(), keys)
      bank[name] = patch
    }
    assert.equal(await read('fire'), false)
    assert.equal(await read('audioLevel'), 54)
    assert.equal(await read('audioTempo'), 97)
    assert.equal(await read('audioMixFirePan'), -8)
    assert.deepEqual(await read('routes'), { audioFireWidth: 4 })
    await button('Pin Flame rush').click()
    await button('LFO B · Ember crackle').click()
    await toggleSidechain(button('Sidechain · Fire activity'))
    await button('Edit value · Timber pops').click()
    const exact = role('textbox', 'Exact value · Timber pops')
    await exact.fill('59')
    await exact.press('Enter')
    assert.equal(await read('audioTimber'), 59)
    assert.equal(await preset.inputValue(), '')
    await dial('Fire activity').press('End')
    assert.equal(await read('audioFireRate'), 3)
    await dial('Crackle stereo width').press('Home')
    assert.equal(await read('audioFireWidth'), 0)
    await preset.selectOption({ label: 'Cold hearth' })
    const flame = dial('Flame rush')
    const box = await flame.boundingBox()
    const x = box.x + box.width / 2
    const y = box.y + box.height / 2
    const before = await writes()
    await page.mouse.move(x, y + box.height * .4)
    await page.mouse.down()
    await page.mouse.move(x, y - box.height * .4, { steps: 6 })
    await page.mouse.up()
    assert.ok(await writes() >= before + 5)
    assert.ok(await read('audioFlame') > 85)
    assert.equal(await read('audioTimber'), 0)
    assert.equal(await read('audioEmbers'), 0)
    const held = await read('audioFlame')
    await page.mouse.move(x, y)
    await page.mouse.down()
    assert.notEqual(await read('audioFlame'), held)
    await page.keyboard.press('Escape')
    await page.mouse.move(x, y + 46)
    await page.mouse.up()
    assert.equal(await read('audioFlame'), held)
    if (await page.evaluate(() => navigator.maxTouchPoints > 0)) {
      await page.touchscreen.tap(x, y)
      assert.ok(Math.abs(await read('audioFlame') - 50) <= 1)
    }
    await flame.press('Home')
    // Focusing Timber must leave Flame's cancellation with its pointer.
    const overlap = await host.evaluate(async el => {
      const flame = el.shadowRoot.getElementById('audioFlame'), timber = el.shadowRoot.getElementById('audioTimber')
      const point = (target, type, pointerId) => target.dispatchEvent(new PointerEvent(type,
        { composed: true, bubbles: true, isPrimary: pointerId === 41, pointerId }))
      const move = (target, value) => {
        target.valueAsNumber = value
        target.dispatchEvent(new Event('input', { bubbles: true }))
      }
      flame.focus()
      point(flame, 'pointerdown', 41)
      move(flame, 72)
      await el.updateComplete
      point(timber, 'pointerdown', 42)
      timber.focus()
      move(timber, 33)
      await el.updateComplete
      point(flame, 'pointercancel', 41)
      const result = [el.settings.audioFlame, el.settings.audioTimber, timber.hasAttribute('data-manual-hold')]
      point(timber, 'pointercancel', 42)
      return [...result, el.settings.audioTimber]
    })
    assert.deepEqual(overlap, [0, 33, true, 0])
    // Overlap two primary devices. A second thumb on Timber must not
    // revive a late native Flame input from the abandoned scene.
    const delayed = await host.evaluate(async el => {
      const flame = el.shadowRoot.getElementById('audioFlame')
      const timber = el.shadowRoot.getElementById('audioTimber')
      const point = (target, type, pointerId) => target.dispatchEvent(new PointerEvent(type,
        { composed: true, bubbles: true, isPrimary: true, pointerId, pointerType: pointerId === 12 ? 'pen' : 'mouse' }))
      point(flame, 'pointerdown', 12)
      el.scene = {}
      await el.updateComplete
      point(timber, 'pointerdown', 13)
      const count = el.writes.length
      flame.value = '77'
      flame.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
      point(flame, 'pointerup', 12)
      // Some native ranges also deliver a final input after the release.
      for (const type of ['input', 'change']) {
        flame.value = '78'
        flame.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
      }
      const held = timber.hasAttribute('data-manual-hold')
      timber.value = '54'
      timber.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
      point(timber, 'pointerup', 13)
      return [el.writes.slice(count), flame.valueAsNumber, el.settings.audioFlame, el.settings.audioTimber,
        held, timber.hasAttribute('data-manual-hold')]
    })
    assert.deepEqual(delayed, [[{ audioTimber: 54 }], 0, 0, 54, true, false])
    await dial('Timber pops').press('Home')
    const authored = await host.evaluate(async el => {
      const original = el.settings
      el.base = { ...original, audioFlame: 33, routes: { audioFlame: 3 } }
      el.settings = { ...el.base, audioFlame: 79 }
      await el.updateComplete
      const range = el.shadowRoot.getElementById('audioFlame')
      const exact = range.closest('.layer').querySelector('precise-value')
      const before = el.writes.length
      await exact.edit()
      const draft = exact.shadowRoot.querySelector('input')
      const values = [range.valueAsNumber, draft.value, exact.live]
      draft.value = '82'
      el.scene = {}
      await el.updateComplete
      await exact.updateComplete
      draft.dispatchEvent(new FocusEvent('blur'))
      el.base = undefined
      el.settings = original
      return [...values, el.writes.length - before]
    })
    assert.deepEqual(authored, [33, '33', '79%', 0])
    await host.evaluate(el => { el.running = true })
    assert.match(await status.innerText(), /raise a layer/i)
    await preset.selectOption({ label: 'Pine logs' })
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const measured = await renderFire(page, host, bank)
    for (const [i, side] of ['left', 'right'].entries()) {
      const meter = role('meter', `FireSound dry ${side} peak`)
      await host.locator(`stereo-meter [aria-valuenow="${measured[i]}"]`).first().waitFor()
      assert.equal(await meter.getAttribute('aria-valuenow'), measured[i])
    }
    assert.deepEqual(await host.evaluate(el => [...new Set(el.reads)]), ['Fire'])
    const ink = () => host.locator('canvas').evaluate(canvas =>
      canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(value => value > 0))
    assert.ok(await ink())
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.ok(await host.locator('canvas').isHidden())
    await checkMonitor(host, status)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await ink(), false)
    await checkLayout(host)
    await host.evaluate(el => { el.style.width = '360px' })
    await button('Edit value · Timber pops').click()
    const edit = await exact.boundingBox()
    const pin = await button('Pin Timber pops').boundingBox()
    assert.ok(edit.x + edit.width <= pin.x)
    await exact.fill('88')
    await exact.press('Escape')
    assert.equal(await read('audioTimber'), bank['Pine logs'].audioTimber)
    assert.deepEqual(await host.evaluate(el => el.events), [
      ['pin-setting', 'audioFlame'],
      ['map-lfo', { key: 'audioEmbers', bit: 2 }],
      ['map-lfo', { key: 'audioFireRate', bit: 16 }],
    ])
  } finally {
    await host.evaluate(async el => { el.remove(); await el.resume?.() })
    if (viewport) await page.setViewportSize(viewport)
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : null })
  }
}

async function checkMonitor(host, status) {
  const idle = () => host.evaluate(async el => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const count = el.reads.length
    await new Promise(resolve => setTimeout(resolve, 145))
    return count === el.reads.length
  })
  const readings = [
    [{ audioMixFireMute: 1 }, /muted/i],
    [{ audioMixFallsSolo: 1 }, /strip solo/i],
    [{ audioTapeBSolo: 1 }, /return solo/i],
    [{ audioLevel: 0 }, /master/i],
    [{ audioMixFireDry: -60 }, /dry and sends off/i],
    [{ audioMixFireDry: -60, audioMixFireTapeB: -10 }, /Dry off · via B/i],
  ]
  await host.evaluate(el => { el.base = el.settings })
  for (const [settings, text] of readings) {
    await host.evaluate((el, patch) => { el.settings = { ...el.base, ...patch } }, settings)
    assert.match(await status.innerText(), text)
  }
  await host.evaluate(el => { el.settings = el.base; el.style.display = 'none' })
  assert.ok(await idle())
  await host.evaluate(el => { el.style.display = '' })
  assert.equal(await idle(), false)
  await host.evaluate(el => { el.running = false })
  assert.ok(await idle())
  for (const side of ['left', 'right']) {
    assert.equal(await host.getByRole('meter', { name: `FireSound dry ${side} peak` }).getAttribute('aria-valuetext'), 'Silent')
  }
}

async function checkLayout(host) {
  const errors = await host.evaluate(el => {
    const errors = []
    for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
      el.theme(theme)
      for (const width of [930, 780, 690, 650, 625, 624, 510, 490, 489, 410, 390, 360, 335, 334, 270, 245]) {
        el.style.width = `${width}px`
        const nodes = el.shadowRoot.querySelectorAll('.case,.layer,.guide,.side,.peaks,header,footer,preset-picker,parameter-routes,flow-slider')
        for (const node of [el, ...nodes]) {
          if (node.scrollWidth > node.clientWidth + 1)
            errors.push([theme, width, node.param || node.className || node.localName, node.scrollWidth, node.clientWidth])
        }
      }
    }
    return errors
  })
  assert.deepEqual(errors, [])
}
