import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

// Render the actual two water strips without starting the browser output.
async function renderFalls(page) {
  const { outputFiles } = await build({
    entryPoints: ['packages/waterfall-core/src/sim/sound-studio.ts'], bundle: true, write: false,
    format: 'esm', target: 'es2022', minify: true,
  })
  const source = `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
  const water = '**/audio/water.wav'
  const file = route => route.fulfill({ path: 'packages/waterfall-core/public/audio/water.wav', contentType: 'audio/wav' })
  await page.route(water, file)
  try {
    const takes = await page.evaluate(async source => {
      const { createStudio } = await import(source)
      const { defaults } = window.model
      async function render(patch) {
        const rate = 32000
        const ctx = new OfflineAudioContext(2, rate * 2, rate)
        const studio = createStudio(ctx)
        const s = { ...defaults, audioMixFallsSolo: 1, audioField: 0, audioRoar: 0, audioSpray: 0,
          audioDrops: 0, audioSwell: 0, audioResponse: 0, audioTapeBLevel: -60, ...patch }
        try {
          studio.update(17, 0, s, 0)
          await studio.ready
          for (let t = .04; t < 2; t += .04) studio.schedule(t)
          studio.meterLevels('Falls')
          const output = await ctx.startRendering()
          const levels = [...studio.meterLevels('Falls')]
          const left = output.getChannelData(0), right = output.getChannelData(1)
          let peak = 0, energy = 0, diff = 0
          for (let i = 1; i < left.length; i++) {
            peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
            diff += (left[i] - left[i - 1]) ** 2
            energy += left[i] ** 2 + right[i] ** 2
          }
          function power(time) {
            let sum = 0
            for (let i = rate * time; i < rate * time + rate / 12; i++)
              sum += left[i] ** 2 + right[i] ** 2
            return sum
          }
          const wave = [1.25, 1.5, 1.75].map(power)
          studio.silence()
          return { peak, rms: Math.sqrt(energy / (2 * left.length)), brightness: energy ? diff / energy : 0,
            levels, wave, stopped: studio.meterLevels('Falls').every(value => !value) }
        } finally { studio.close() }
      }
      return {
        idle: await render({}), muted: await render({ audioRoar: 100, audioMixFallsMute: 1 }),
        low: await render({ audioRoar: 25 }), roar: await render({ audioRoar: 78 }),
        spray: await render({ audioSpray: 90 }), bubbles: await render({ audioDrops: 100 }),
        fast: await render({ audioRoar: 78, audioSwell: 100, audioCycle: 1 }),
        slow: await render({ audioRoar: 78, audioSwell: 100, audioCycle: 2 }),
        steady: await render({ audioMixFallsSolo: 0, audioMixFieldSolo: 1, audioField: 85 }),
        field: await render({ audioMixFallsSolo: 0, audioMixFieldSolo: 1, audioField: 85, audioSwell: 100, audioCycle: 1 }),
      }
    }, source)
    const { idle, muted, low, roar, spray, bubbles, fast, slow, steady, field } = takes
    assert.ok(Object.values(takes).every(take => take.peak < 1 && take.stopped))
    assert.equal(muted.peak, 0)
    assert.equal(idle.peak, 0)
    assert.ok(roar.rms > 2 * low.rms && low.rms > .001)
    assert.ok(spray.rms > .001 && spray.brightness > 3 * roar.brightness)
    assert.ok(bubbles.rms > .0001)
    assert.ok(roar.levels.every(peak => peak > .001))
    assert.deepEqual(field.levels, [0, 0])
    // The tide moves the Falls trough and leaves the recording alone.
    assert.ok(fast.wave[0] > fast.wave[2] * 30)
    assert.ok(slow.wave[2] > slow.wave[1] * 5)
    assert.ok(steady.rms > .001)
    for (const [i, value] of field.wave.entries()) assert.ok(Math.abs(value / steady.wave[i] - 1) < .001)
    console.log('Falls stereo RMS at 0/25/78%', idle.rms, low.rms, roar.rms)
    return roar.levels
  } finally { await page.unroute(water, file) }
}

export async function checkFalls(page) {
  const levels = await renderFalls(page)
  const host = page.locator('#falls-test')
  const reduced = await page.evaluate(levels => {
    const { defaults, applyPatch, updateWindowStyle, palette } = window.model
    const el = document.createElement('falls-studio')
    el.id = 'falls-test'
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;max-height:100dvh;overflow:auto;z-index:500'
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.settings = { ...defaults, audioSwell: 45, audioCycle: 9, audioField: 51, audioMixFallsDry: -7 }
    el.pins = []
    el.writes = []
    el.signals = []
    el.polls = []
    el.meterLevels = bus => { el.polls.push(bus); return levels }
    el.addEventListener('tune', ({ detail }) => {
      el.writes.push(detail)
      el.settings = applyPatch(el.settings, detail)
    })
    for (const type of ['map-lfo', 'pin-setting', 'toggle-audio', 'get-audio', 'instrument-note', 'open-input'])
      el.addEventListener(type, ({ detail }) => el.signals.push([type, detail]))
    document.body.append(el)
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  }, levels)
  const slider = name => host.getByRole('slider', { name, exact: true })
  const button = name => host.getByRole('button', { name, exact: true })
  const get = key => host.evaluate((el, key) => el.settings[key], key)
  const patch = update => host.evaluate((el, data) => { el.settings = { ...el.settings, ...data } }, update)
  const writes = () => host.evaluate(el => el.writes.length)
  const status = () => host.locator('.status').textContent()
  const power = host.getByRole('switch', { name: 'Falls', exact: true })
  const picker = host.getByRole('combobox', { name: 'Falls mix preset' })
  const image = () => host.locator('.surface').evaluate(el => el.toDataURL())
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.equal(await host.getByRole('slider').count(), 5)
    assert.match(await status(), /off or paused/)
    assert.equal(await writes(), 0)
    assert.equal(await power.getAttribute('aria-checked'), 'true')
    assert.equal(await picker.inputValue(), 'Ravine at dusk')
    await picker.selectOption('Still pool')
    await picker.selectOption('Still pool')
    assert.equal(await writes(), 1)
    assert.deepEqual(await host.evaluate(el => el.writes[0]), { audioRoar: 0, audioSpray: 0, audioDrops: 16 })
    for (const [key, value] of Object.entries({ audioSwell: 45, audioCycle: 9, audioField: 51, audioMixFallsDry: -7 }))
      assert.equal(await get(key), value)

    const water = () => host.locator('.curtain').evaluate(el => Number(getComputedStyle(el).opacity))
    const quiet = await water()
    assert.ok(quiet >= .5 && quiet < 1, 'Still pool should show falling water at zero roar')
    const volume = slider('Low roar')
    const box = await volume.boundingBox()
    const x = box.x + box.width / 2
    await page.mouse.move(x, box.y + box.height - 11)
    await page.mouse.down()
    const before = await writes()
    await page.mouse.move(x, box.y + 25, { steps: 7 })
    await page.mouse.up()
    assert.ok(await get('audioRoar') > 80)
    assert.ok(await water() > quiet)
    assert.ok(await writes() >= before + 5)
    assert.ok(await host.evaluate((el, n) => el.writes.slice(n).every(w => Object.keys(w).join() === 'audioRoar'), before))
    assert.equal(await picker.inputValue(), '')
    await volume.dblclick()
    assert.equal(await get('audioRoar'), 78)
    await slider('Fine spray').focus()
    await page.mouse.move(x, box.y + 20)
    await page.mouse.down()
    await page.mouse.move(x, box.y + box.height - 15)
    assert.ok(await get('audioRoar') < 10)
    await page.keyboard.press('Escape')
    await page.mouse.move(x + box.width * 2, box.y + box.height / 2)
    await page.mouse.up()
    assert.equal(await get('audioRoar'), 78)
    await volume.press('ArrowUp')
    assert.equal(await get('audioRoar'), 79)
    await slider('Fine spray').press('ArrowUp')
    assert.equal(await get('audioSpray'), 1)
    assert.equal(await host.locator('.mist').evaluate(el => el.style.opacity), '0.01')
    const still = await image()
    await slider('Bubble density').press('End')
    assert.equal(await get('audioDrops'), 100)
    assert.ok(still !== await image())
    assert.match(await host.locator('.rate').textContent(), /13.5 bubbles/)
    await button('Edit value · Low roar').click()
    const exact = host.getByLabel('Exact value · Low roar')
    await exact.fill('23')
    await exact.press('Enter')
    assert.equal(await get('audioRoar'), 23)
    const trace = () => host.locator('.curve').getAttribute('d')
    const original = await trace()
    await slider('Wave period').press('ArrowUp')
    assert.equal(await get('audioCycle'), 9.1)
    assert.notEqual(await trace(), original)
    await slider('Tidal swell').press('Home')
    assert.match(await host.locator('.period').textContent(), /Raise swell/)
    assert.match(await trace(), /^M0 0\.00(L\d+ 0\.00)+$/)
    for (const name of ['Pin Low roar', 'LFO A · Fine spray']) await button(name).click()
    await checkSidechain(button('Sidechain · Bubble density'), 'audioDrops')
    await button('Pin Wave period').click()
    assert.deepEqual(await host.evaluate(el => el.signals), [
      ['pin-setting', 'audioRoar'], ['map-lfo', { key: 'audioSpray', bit: 1 }],
      ['pin-setting', 'audioCycle'],
    ])
    assert.deepEqual(await host.evaluate(el => el.polls), [])

    await host.evaluate(el => { el.running = true })
    for (const [i, value] of levels.entries()) {
      const name = `Falls dry ${i ? 'right' : 'left'} peak`
      const db = (20 * Math.log10(value)).toFixed(1)
      await host.getByRole('meter', { name }).and(host.locator(`[aria-valuenow="${db}"]`)).waitFor()
    }
    assert.deepEqual(await host.evaluate(el => [...new Set(el.polls)]), ['Falls'])
    const flowing = await image()
    await page.waitForTimeout(150)
    assert.ok(flowing !== await image())
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForTimeout(80)
    const parked = await image()
    await page.waitForTimeout(120)
    assert.ok(parked === await image())
    const start = await writes()
    await power.click()
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    assert.match(await status(), /Raise a Falls fader/)
    // Editing the shared tide while off keeps the three source levels in memory.
    await patch({ audioSwell: 37 })
    await power.press('Space')
    assert.equal(await power.getAttribute('aria-checked'), 'true')
    assert.deepEqual(await host.evaluate((el, n) => el.writes.slice(n), start), [
      { audioRoar: 0, audioSpray: 0, audioDrops: 0 },
      { audioRoar: 23, audioSpray: 1, audioDrops: 100 },
    ])
    assert.equal(await get('audioSwell'), 37)
    assert.equal(await get('audioField'), 51)
    await patch({ audioMixFallsMute: 1 })
    assert.match(await status(), /muted/)
    assert.equal(await power.getAttribute('aria-checked'), 'true')
    await patch({ audioMixFallsMute: 0, audioMixFieldSolo: 1 })
    assert.match(await status(), /soloed/)
    await patch({ audioMixFieldSolo: 0, audioMixFallsDry: -60, audioMixFallsTapeB: -60 })
    assert.match(await status(), /Dry and sends off/)
    await patch({ audioMixFallsTapeB: -4 })
    assert.match(await status(), /Dry off · via B/)
    await patch({ audioRoar: 0, audioSpray: 0, audioDrops: 0 })
    assert.match(await status(), /Raise a Falls fader/)
    assert.equal(await power.getAttribute('aria-checked'), 'false')
    await power.click()
    assert.ok(await get('audioRoar') > 0)
    assert.equal(await get('audioMixFallsDry'), -60)
    await patch({ audioLevel: 0 })
    assert.match(await status(), /Master/)
    await host.evaluate(el => { el.style.display = 'none' })
    await page.waitForTimeout(100)
    const polls = await host.evaluate(el => el.polls.length)
    await page.waitForTimeout(120)
    assert.equal(await host.evaluate(el => el.polls.length), polls)
    await checkLayout(host)
    for (const width of [374, 304]) {
      await host.evaluate((el, width) => { el.style.width = width + 'px' }, width)
      for (const [name, field] of [['Low roar', 'audioRoar'], ['Fine spray', 'audioSpray'], ['Bubble density', 'audioDrops']]) {
        const track = slider(name)
        await track.scrollIntoViewIfNeeded()
        const box = await track.boundingBox()
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
        const amount = await get(field)
        assert.ok(Math.abs(amount - 50) <= 2, name + ' midpoint at ' + width)
        assert.equal((await button('Edit value · ' + name).innerText()).trim(), amount + '%')
      }
    }
    console.log('Falls faders, presets, tide preview, dry signal, motion and 245–940 px layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  }
}

async function checkLayout(host) {
  const bad = await host.evaluate(async el => {
    el.style.display = 'block'
    el.style.maxHeight = 'none'
    el.running = false
    const errors = []
    const root = el.shadowRoot
    const dials = [...root.querySelectorAll('flow-slider')]
    for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
      el.theme(theme)
      for (const width of [940, 900, 730, 670, 650, 576, 505, 485, 428, 390, 360, 315, 288, 270, 245]) {
        el.style.width = `${width}px`
        let previous
        for (const value of [0, 100]) {
          el.running = !!value
          el.settings = { ...el.settings, audioRoar: value, audioSpray: value, audioDrops: value,
            audioSwell: value, audioCycle: value ? 30 : 1, audioLevel: 55, audioMixFieldSolo: value ? 1 : 0 }
          await el.updateComplete
          await Promise.all(dials.map(dial => dial.updateComplete))
          for (const target of [el, ...root.querySelectorAll('.case,header,.power,device-power,.stage,.caption,.monitor,.scope,.tide,flow-slider,parameter-routes')]) {
            if (target.scrollWidth > target.clientWidth + 1)
              errors.push([theme, width, target.className || target.localName, 'overflow'])
          }
          const positions = [...root.querySelectorAll('.lane input'), ...dials.map(d => d.shadowRoot.querySelector('input'))]
            .map(input => { const { x, y } = input.getBoundingClientRect(); return [x, y] })
          if (previous && JSON.stringify(positions) !== previous) errors.push([theme, width, 'moved'])
          previous = JSON.stringify(positions)
        }
      }
    }
    return errors
  })
  assert.deepEqual(bad, [])
}
