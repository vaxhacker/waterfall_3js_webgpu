import { checkSidechain } from './sidechain-controls.mjs'
import assert from 'node:assert/strict'

// Isolate Choir at the mixer and render through the existing master chain.
// Compare harmonics of the first entrance before the other voices arrive.
async function checkOutput(page) {
  const serve = route => route.fulfill({ path: 'packages/waterfall-core/public/audio/water.wav', contentType: 'audio/wav' })
  const water = '**/audio/water.wav'
  await page.route(water, serve)
  try {
    const takes = await page.evaluate(async () => {
      const { defaults, createStudio } = window.model
      async function take(audioVowel, audioChoir, audioMixChoirMute = 0) {
        const rate = 24000
        const ctx = new OfflineAudioContext(2, rate * 2, rate)
        const studio = createStudio(ctx)
        try {
          studio.update(17, 0, { ...defaults, audioVowel, audioChoir, audioMixChoirMute,
            audioMixChoirSolo: 1, audioRoot: 110, audioChoirDrift: 12, audioChoirDetune: 0,
            audioField: 0, audioRoar: 0, audioSpray: 0, audioDrops: 0,
            audioTapeBLevel: -60, audioResponse: 0 }, 0)
          await studio.ready
          for (let t = .04; t < 2; t += .04) studio.schedule(t)
          studio.meterLevels('Choir')
          const output = await ctx.startRendering()
          const levels = [...studio.meterLevels('Choir')]
          const left = output.getChannelData(0), right = output.getChannelData(1)
          let energy = 0, peak = 0
          for (let i = 0; i < left.length; i++) {
            peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
            energy += left[i] ** 2 + right[i] ** 2
          }
          function harmonic(n) {
            let real = 0, imag = 0
            for (let i = .8 * rate; i < 1.1 * rate; i++) {
              const phase = 2 * Math.PI * n * 165 * i / rate
              const sample = left[i] + right[i]
              real += sample * Math.cos(phase)
              imag += sample * Math.sin(phase)
            }
            return Math.hypot(real, imag)
          }
          const spectrum = [2, 5, 7, 13].map(harmonic)
          studio.silence()
          return { levels, spectrum, peak, rms: Math.sqrt(energy / (2 * left.length)),
            stopped: studio.meterLevels('Choir').every(value => !value) }
        } finally { studio.close() }
      }
      return {
        off: await take(0, 0), mute: await take(50, 100, 1), quiet: await take(50, 20),
        oo: await take(0, 80), ah: await take(50, 80), ee: await take(100, 80),
      }
    })
    const { off, mute, quiet, oo, ah, ee } = takes
    assert.ok(Object.values(takes).every(take => take.stopped && take.peak < 1))
    assert.equal(off.peak + mute.peak, 0)
    assert.ok(ah.rms > 2 * quiet.rms && quiet.rms > .001)
    assert.ok(ah.levels.every(level => level > .001))
    assert.ok(oo.spectrum[0] > 2 * ah.spectrum[0] && ah.spectrum[2] > 1.5 * oo.spectrum[2])
    assert.ok(oo.spectrum[1] > 2 * ee.spectrum[1])
    assert.ok(ee.spectrum[3] > oo.spectrum[3] && ee.spectrum[3] > ah.spectrum[3])
    console.log('Choir stereo RMS at 0/20/80%', off.rms, quiet.rms, ah.rms)
    return ah.levels
  } finally { await page.unroute(water, serve) }
}

export async function checkChoir(page) {
  const levels = await checkOutput(page)
  const host = page.locator('#choir-test')
  const reduced = await page.evaluate(levels => {
    const el = document.createElement('choir-studio')
    const { defaults, applyPatch, palette, updateWindowStyle } = window.model
    el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:900px;z-index:500'
    el.id = 'choir-test'
    el.base = el.settings = { ...defaults, audioDrift: 34, audioDetune: 12, audioMixChoirDry: -6 }
    el.pins = []
    el.edits = []
    el.events = []
    el.reads = []
    el.levels = levels
    el.theme = theme => updateWindowStyle(el.style, { ...defaults, ...palette(theme), theme })
    el.theme('Lagoon')
    el.meterLevels = id => { el.reads.push(id); return el.levels }
    el.addEventListener('tune', ({ detail }) => {
      el.edits.push(detail)
      el.base = el.settings = applyPatch(el.base, detail)
    })
    for (const type of ['map-lfo', 'pin-setting', 'toggle-audio', 'get-audio', 'open-input', 'instrument-note'])
      el.addEventListener(type, ({ detail }) => { el.events.push([type, detail]) })
    document.body.append(el)
    return matchMedia('(prefers-reduced-motion: reduce)').matches
  }, levels)
  const slider = name => host.getByRole('slider', { name, exact: true })
  const click = name => host.getByRole('button', { name, exact: true }).click()
  const vowel = slider('Vowel color')
  const level = slider('Breath choir')
  const picker = host.getByRole('combobox', { name: 'Choir vowel preset' })
  const status = () => host.locator('.status').textContent()
  const edits = () => host.evaluate(el => el.edits)
  const patch = values => host.evaluate((el, data) => { el.settings = { ...el.settings, ...data } }, values)
  const centers = () => host.locator('.centers span').allTextContents()
  try {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    assert.match(await status(), /off or paused/)
    assert.equal(await host.getByRole('slider').count(), 4)
    assert.deepEqual(await edits(), [])
    assert.equal(await picker.inputValue(), '', 'no sound is chosen while silent')
    await picker.selectOption('Open · ah')
    await picker.selectOption('Open · ah')
    const [sung, ...more] = await edits()
    assert.deepEqual([sung.audioVowel, more], [50, []])
    assert.ok(sung.audioChoir > 0, 'a chosen sound can be heard')
    assert.deepEqual(await centers(), ['735', '1160', '2460'])
    assert.equal(await level.inputValue(), String(sung.audioChoir))
    await level.press('ArrowUp')
    await click('Edit value · Breath choir')
    await host.getByLabel('Exact value · Breath choir').fill('37')
    await page.keyboard.press('Enter')
    assert.equal(await level.inputValue(), '37')
    assert.equal(await picker.inputValue(), 'Open · ah')
    assert.deepEqual(await host.evaluate(el => el.reads), [])

    const dial = await level.boundingBox()
    const dx = dial.x + dial.width / 2, dy = dial.y + dial.height / 2
    await page.mouse.move(dx, dy)
    await page.mouse.down()
    await page.mouse.move(dx, dy - 39, { steps: 4 })
    await page.mouse.up()
    assert.equal(await level.inputValue(), '67')
    assert.equal(await picker.inputValue(), 'Open · ah')
    const prior = (await edits()).length
    const box = await vowel.boundingBox()
    const x = n => box.x + box.width * (1 + 4 * n / 100) / 6
    const y = box.y + box.height / 2
    await page.mouse.move(x(0), y)
    await page.mouse.down()
    assert.deepEqual(await centers(), ['310', '850', '2250'])
    // Portrait boundaries lie at 25% and 75% of the active vowel range.
    for (const seam of [25, 75]) {
      const peaks = []
      for (const value of [seam - 1, seam, seam + 1]) {
        await page.mouse.move(x(value), y)
        assert.equal(Number(await vowel.inputValue()), value)
        peaks.push((await centers()).map(Number))
      }
      assert.notDeepEqual(peaks[0], peaks[2])
      for (const [i, middle] of peaks[1].entries()) {
        assert.ok(Math.abs(peaks[0][i] - middle) < 80 && Math.abs(peaks[2][i] - middle) < 80,
          'formant ' + (i + 1) + ' must stay continuous at ' + seam + '%')
      }
    }
    await page.mouse.move(x(100), y, { steps: 4 })
    await page.mouse.up()
    assert.equal(await vowel.inputValue(), '100')
    assert.deepEqual(await centers(), ['285', '2210', '2970'])
    const sweep = (await edits()).slice(prior)
    assert.ok(sweep.length > 6 && sweep.every(patch => Object.keys(patch).join() === 'audioVowel'))
    await page.mouse.move(x(70), y)
    await page.mouse.down()
    assert.equal(await vowel.inputValue(), '70')
    await page.keyboard.press('Escape')
    await page.mouse.move(x(0), y)
    await page.mouse.up()
    assert.equal(await vowel.inputValue(), '100')
    await page.mouse.down()
    await level.focus()
    await page.mouse.up()
    assert.equal(await vowel.inputValue(), '100')
    for (const cut of [false, true]) {
      await page.mouse.move(x(70), y)
      await page.mouse.down()
      try {
        assert.equal(await vowel.inputValue(), '70')
        await host.evaluate((el, cut) => {
          if (cut) el.scene = {}
          el.base = el.settings = { ...el.base, audioVowel: cut ? 70 : 73 }
        }, cut)
        await page.keyboard.press('Escape')
        if (cut) await vowel.evaluate(input => {
          for (const type of ['input', 'change']) {
            input.value = '99'
            input.dispatchEvent(new Event(type, { bubbles: true, composed: true }))
          }
        })
      } finally { await page.mouse.up() }
      assert.equal(await host.evaluate(el => el.base.audioVowel), cut ? 70 : 73)
      assert.equal(await vowel.inputValue(), cut ? '70' : '73')
    }
    await level.press('ArrowRight')
    assert.equal(await level.inputValue(), '68', 'the new visit immediately accepts a different gesture')
    await level.press('ArrowLeft')
    await vowel.dblclick()
    assert.equal(await vowel.inputValue(), '34')
    await vowel.press('ArrowLeft')
    assert.equal(await vowel.inputValue(), '33')
    await click('Edit value · Vowel color')
    await host.getByLabel('Exact value · Vowel color').fill('16')
    await page.keyboard.press('Enter')
    assert.equal(await picker.inputValue(), '')
    await click('Pin Vowel color')
    await click('LFO A · Vowel color')
    await checkSidechain(host.getByRole('button', { name: 'Sidechain · Breath choir', exact: true }), 'audioChoir')
    assert.deepEqual(await host.evaluate(el => el.events), [
      ['pin-setting', 'audioVowel'], ['map-lfo', { key: 'audioVowel', bit: 1 }],
    ])
    // Changes to the effective sound must leave the authored controls still.
    const before = await edits()
    await patch({ audioVowel: 50, audioChoir: 89 })
    assert.deepEqual(await centers(), ['735', '1160', '2460'])
    assert.equal(await level.inputValue(), '67')
    assert.equal(await vowel.inputValue(), '16')
    assert.match(await host.locator('.hint').textContent(), /Live 50% · ah/)
    assert.match(await host.locator('.live').textContent(), /89%/)
    assert.deepEqual(await vowel.boundingBox(), box)

    await host.evaluate(el => { el.running = true })
    for (const [i, peak] of levels.entries()) {
      const name = `Choir dry ${i ? 'right' : 'left'} peak`
      const db = (20 * Math.log10(peak)).toFixed(1)
      await host.getByRole('meter', { name }).and(host.locator(`[aria-valuenow="${db}"]`)).waitFor()
    }
    assert.deepEqual(await host.evaluate(el => [...new Set(el.reads)]), ['Choir'])
    await host.evaluate(el => { el.levels = [.25, 0] })
    await host.locator('.lamp').last().and(host.locator('[style*="opacity: 0;"]')).waitFor({ state: 'attached' })
    assert.equal(await host.locator('.lamp').first().evaluate(el => el.style.opacity), '1')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    assert.equal(await host.locator('.lamp').first().isVisible(), false)
    await patch({ audioChoir: 0 })
    assert.match(await status(), /Raise Breath choir/)
    await patch({ audioChoir: 49, audioMixChoirMute: 1 })
    assert.match(await status(), /Choir muted/)
    await patch({ audioMixChoirMute: 0, audioMixDroneSolo: 1 })
    assert.match(await status(), /soloed/)
    await patch({ audioMixDroneSolo: 0, audioMixChoirDry: -60, audioMixChoirTapeB: -60 })
    assert.match(await status(), /Dry and sends off/)
    await patch({ audioMixChoirTapeB: -6 })
    assert.match(await status(), /Dry off · via B/)
    await patch({ audioLevel: 0 })
    assert.match(await status(), /Master/)
    await host.evaluate(el => { el.style.display = 'none' })
    await page.waitForTimeout(100)
    const reads = await host.evaluate(el => el.reads.length)
    await page.waitForTimeout(120)
    assert.equal(await host.evaluate(el => el.reads.length), reads)
    assert.deepEqual(await edits(), before)
    await layout(host)
    await host.evaluate(el => {
      el.style.width = '360px'
      el.base = el.settings = { ...el.base, audioVowel: 34 }
    })
    const mobile = await vowel.boundingBox()
    const touch = await page.evaluate(() => navigator.maxTouchPoints > 0)
    for (const i of [0, 1, 2]) {
      const tx = mobile.x + mobile.width * (1 + 2 * i) / 6, ty = mobile.y + mobile.height / 2
      if (touch) await page.touchscreen.tap(tx, ty)
      else await page.mouse.click(tx, ty)
      assert.equal(await vowel.inputValue(), String(i * 50))
    }
    assert.deepEqual((await edits()).slice(before.length), [{ audioVowel: 0 }, { audioVowel: 50 }, { audioVowel: 100 }])
    await slider('Choir drift').press('ArrowUp')
    await slider('Choir detune').press('ArrowUp')
    assert.deepEqual((await edits()).slice(-2).map(Object.keys), [['audioChoirDrift'], ['audioChoirDetune']])
    assert.deepEqual(await host.evaluate(el => [el.settings.audioDrift, el.settings.audioDetune]), [34, 12])
    console.log('Choir sweep, live response, cancellation, meter and 245–940 px layouts passed')
  } finally {
    await host.evaluate(el => el.remove())
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  }
}

async function layout(host) {
  const errors = await host.evaluate(async el => {
    el.style.display = 'block'
    const root = el.shadowRoot
    const issues = []
    const dial = root.querySelector('flow-slider')
    for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
      el.theme(theme)
      for (const width of [940, 900, 790, 720, 650, 625, 624, 500, 490, 489, 390, 360, 355, 315, 290, 270, 245]) {
        el.style.width = `${width}px`
        let previous
        for (const value of [0, 100]) {
          el.running = !!value
          el.base = { ...el.base, audioVowel: value, audioChoir: value }
          el.settings = { ...el.base, audioVowel: 0, audioChoir: 0, audioMixDroneSolo: 1 }
          await el.updateComplete
          await dial.updateComplete
          for (const node of [el, ...root.querySelectorAll('.cabinet, header, section, .control, .glasswork, aside, figure, footer, flow-slider, parameter-routes')]) {
            if (node.scrollWidth > node.clientWidth + 1) issues.push([theme, width, node.className || node.localName, 'overflow'])
          }
          const bounds = [root.querySelector('input'), dial.shadowRoot.querySelector('input')]
            .map(node => JSON.stringify(node.getBoundingClientRect())).join()
          if (previous && bounds !== previous) issues.push([theme, width, 'moved'])
          previous = bounds
        }
      }
    }
    return issues
  })
  assert.deepEqual(errors, [])
}
