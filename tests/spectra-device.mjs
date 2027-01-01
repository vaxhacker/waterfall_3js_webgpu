import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { checkProtectedPeaks } from './the-squirts/output.mjs'

// Measure an exact FFT line through the shipped analyser, including the
// polarity case that disappears with a simple Web Audio mono downmix.
export async function checkCalibration(page) {
  const {outputFiles} = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        export { openSpectra } from './packages/waterfall-core/src/sim/spectra'
        export { createEqualizer } from './packages/waterfall-core/src/sim/eq-graph'
        export { outputEQDefaults } from './packages/waterfall-core/src/sim/equalizer'
        export { peakReader } from './packages/waterfall-core/src/sim/audio-nodes'
      `,
    },
    bundle: true, write: false, target: 'es2022', format: 'esm',
  })
  const source = 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  const results = await page.evaluate(async source => {
    const { openSpectra, createEqualizer, outputEQDefaults, peakReader } = await import(source)
    const results = []
    // First read, without a warm-up. A smoothed analyser starts below the
    // actual peak. Both EQ paths must agree with the samples and Spectra.
    const cases = [32000, 44100, 48000, 96000].map(rate => [rate, .5, 0])
    cases.push([48000, .125, 6], [48000, .5, -12], [48000, .0001, 0], [48000, 0, 0])
    for (const [rate, amplitude, trim] of cases) {
      const ctx = new OfflineAudioContext(2, Math.round(rate * .5), rate)
      const create = ctx.createAnalyser.bind(ctx)
      ctx.createAnalyser = () => {
        const tap = create()
        const forbidden = () => { throw new Error('A meter requested browser FFT data') }
        tap.getFloatFrequencyData = tap.getByteFrequencyData = forbidden
        return tap
      }
      const tap = ctx.createChannelMerger(2)
      const tone = ctx.createOscillator()
      tone.frequency.value = rate / 64
      for (const ear of [0, 1]) {
        const gain = ctx.createGain()
        gain.gain.value = ear ? -amplitude : amplitude
        tone.connect(gain).connect(tap, 0, ear)
      }
      const eq = createEqualizer(ctx, 'audio')
      eq.update({ ...outputEQDefaults, audioEqTrim: trim })
      tap.connect(eq.input)
      eq.output.connect(ctx.destination)
      const before = eq.scope.open(true)
      const after = eq.scope.open(false)
      const strip = peakReader(ctx, eq.output)
      const reader = openSpectra(eq.output)
      tone.start()
      const output = await ctx.startRendering()
      reader.read()
      const frame = reader.frame
      const { peak, rms, correlation } = frame.levels
      const bins = new Float32Array(512)
      const height = read => read(bins) ? Math.max(...bins) : NaN
      results.push({ rate, amplitude, trim, peak, rms, correlation, strongest: frame.strongest,
        pre: height(before.read), post: height(after.read), compact: height(strip.spectrum),
        out: Math.abs(output.getChannelData(0)[16]),
        l: Math.max(...frame.l), r: Math.max(...frame.r), nyquist: frame.l.at(-1) })
      reader.close()
      reader.close()
      strip.disconnect()
      before.close()
      after.close()
      eq.disconnect()
    }
    return results
  }, source)
  for (const row of results) {
    const { rate, amplitude, trim, peak, rms, correlation, strongest, out, l, r, nyquist, pre, post, compact } = row
    const info = JSON.stringify(row)
    if (!amplitude) {
      assert.deepEqual([peak, rms, strongest, out, pre, post, compact], [0, 0, 0, 0, 0, 0, 0])
      assert.deepEqual([l, r], [-Infinity, -Infinity])
      continue
    }
    const input = 20 * Math.log10(amplitude)
    const target = input + trim
    assert.equal(strongest, rate / 64)
    for (const db of [20 * Math.log10(out), 20 * Math.log10(peak), l, r, 96 * (post - 1), 96 * (compact - 1)])
      assert.ok(Math.abs(db - target) < .04, info)
    assert.ok(Math.abs(96 * (pre - 1) - input) < .04, info)
    assert.ok(Math.abs(20 * Math.log10(rms) - (target - 3.0103)) < .08, info)
    assert.ok(Math.abs(correlation + 1) < .001, info)
    if (rate === 32000) assert.equal(nyquist, -Infinity)
  }
  console.log('FFT level, peak, RMS, polarity, Nyquist and pass-through verified at four sample rates')
  console.log('EQ pre and post, strip and Spectra agree within 0.04 dB on the first read, including −80 dBFS')
}

export async function checkSpectra(page, { artwork = false } = {}) {
  await checkCalibration(page)
  await checkProtectedPeaks(page)
  const host = page.locator('#spectra-test')
  const source = host.getByRole('combobox', { name: 'Source', exact: true })
  const view = host.getByRole('combobox', { name: 'View', exact: true })
  const palette = host.getByRole('combobox', { name: 'Palette', exact: true })
  const hold = host.getByRole('button', { name: 'Hold', exact: true })
  const image = () => host.locator('.trace').evaluate(el => el.toDataURL())
  const shot = async name => {
    if (artwork) await host.screenshot({ path: '.cache/spectra-' + name + '.png' })
  }
  const signal = () => page.locator('#spectra-test[signal]').waitFor({ timeout: 3000 })
  const water = '**/audio/water.wav'
  const file = route => route.fulfill({ path: 'packages/waterfall-core/public/audio/water.wav', contentType: 'audio/wav' })
  await page.route(water, file)
  const oldSize = page.viewportSize()
  const reduced = await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  try {
    await page.setViewportSize({width:1050,height:800})
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.evaluate(() => {
      const el = document.createElement('spectra-scope')
      const { defaults, updateWindowStyle, palette } = window.model
      el.id = 'spectra-test'
      el.style.cssText = 'position:fixed;inset:0 auto auto 0;width:902px;z-index:1000'
      updateWindowStyle(el.style, { ...defaults, ...palette('Lagoon'), theme:'Lagoon' })
      el.settings = { ...defaults, audioRoar: 48, audioSpray: 34, audioField: 45, audioBeat: 56,
        audioCalls: 24, audioPad: 24, audioHammer: 0, audioBells: 34, audioLevel: 65 }
      el.reads = 0
      el.writes = []
      el.audio = {state:'running',scopeTap(id) {el.reads++; return el.studio.scopeTap(id)}}
      el.playing = true
      el.audible = false
      for (const name of ['tune','toggle-audio','get-audio','instrument-note','open-input','recipe-applied'])
        el.addEventListener(name, () => el.writes.push(name))
      document.body.append(el)
    })
    await host.locator('.trace').waitFor()
    await shot('idle')
    for (const [select, preview] of [[source, '.app-icon'], [view, '.plot-key'], [palette, '.ramp']]) {
      const options = select.locator('option')
      assert.equal(await options.locator(preview).count(), await options.count())
    }
    assert.ok(await hold.isDisabled())
    await source.selectOption('Falls')
    await view.selectOption('Ridges')
    await page.waitForTimeout(130)
    assert.equal(await host.evaluate(el => el.reads), 0)
    await source.selectOption('Master')
    await view.selectOption('Waterfall')
    await source.click()
    await page.keyboard.press('Escape')
    await host.evaluate(async el => {
      // Exercise the actual mixer, while keeping the test output silent.
      const ctx = new AudioContext({sampleRate:48000})
      el.ctx = ctx
      const sink = ctx.createGain()
      sink.gain.value = 0
      sink.connect(ctx.destination)
      el.studio = window.model.createStudio(ctx, sink)
      el.studio.update(18, 0, el.settings, 0)
      await ctx.resume()
      await el.studio.ready
      el.audible = true
    })
    await signal()
    await page.waitForTimeout(artwork ? 4200 : 300)
    await hold.click()
    await page.mouse.move(1000,720)
    await shot('wide')
    const frozen = await image()
    await page.waitForTimeout(140)
    assert.equal(await image(), frozen)
    const chart = host.locator('canvas.trace[role=slider]')
    await chart.press('ArrowRight')
    assert.equal(await chart.getAttribute('aria-valuenow'), '51')
    assert.match(await chart.getAttribute('aria-valuetext'), /Hz.+dB/)
    await shot('probe')
    await chart.press('Escape')
    await chart.blur()
    assert.equal(await image(), frozen)
    // At one plot pixel a pointer still has a finite coordinate. Once
    // either axis collapses, both pointer and key probes must retire.
    const narrow = await chart.evaluate(canvas => {
      const before = canvas.style.cssText
      try {
        return [[60,42], [59,42], [58,42], [60,41], [60,40], [60,42]].map(([w,h]) => {
          canvas.style.cssText = `width:${w}px;height:${h}px;transform:scale(2);transform-origin:top left`
          const { left, top } = canvas.getBoundingClientRect()
          canvas.dispatchEvent(new PointerEvent('pointermove', { clientX:left + 81, clientY:top + 25 }))
          const scope = canvas.getRootNode().host
          const pointer = scope.probe && [scope.probe.x, scope.probe.y]
          canvas.dispatchEvent(new KeyboardEvent('keydown', { key:'End', cancelable:true }))
          return [pointer ?? null, scope.probe?.x ?? null, canvas.ariaValueNow]
        })
      } finally {
        canvas.style.cssText = before
        canvas.dispatchEvent(new Event('pointercancel'))
      }
    })
    const pixel = [[.5,.5],1,'100'], collapsed = [null,null,'50']
    assert.deepEqual(narrow, [pixel, collapsed, collapsed, collapsed, collapsed, pixel])
    // No input between the size change and the read. ResizeObserver itself
    // must discard the old probe, so an arrow starts from center on return.
    const resized = await chart.evaluate(async canvas => {
      const before = canvas.style.cssText, scope = canvas.getRootNode().host
      const resize = async (w, h) => {
        canvas.style.cssText = `width:${w}px;height:${h}px`
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))
      }
      const key = key => canvas.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }))
      const states = []
      try {
        for (const [w, h] of [[59,42], [60,41], [58,40]]) {
          await resize(60, 42)
          key('End')
          const edge = scope.probe?.x
          await resize(w, h)
          const cleared = !scope.probe && canvas.ariaValueNow === '50'
          await resize(60, 42)
          key('ArrowLeft')
          states.push([edge, cleared, scope.probe?.x, canvas.ariaValueNow])
        }
        return states
      } finally {
        canvas.style.cssText = before
        canvas.dispatchEvent(new Event('pointercancel'))
      }
    })
    assert.deepEqual(resized, Array(3).fill([1, true, .49, '49']))
    const box = await hold.boundingBox()
    const all = await view.locator('option').evaluateAll(list => list.map(el => el.value))
    assert.equal(all.length, 13)
    assert.deepEqual(all.slice(-2), ['Levels', 'Loudness'])
    for (const name of all) {
      await view.selectOption(name)
      await shot(name.replace(/[^a-z]/gi,''))
      assert.deepEqual(await hold.boundingBox(), box)
    }
    await view.selectOption('Waterfall')
    assert.equal(await image(), frozen)
    const width = size => host.evaluate((el, w) => {el.style.width = w + 'px'}, size)
    for (const w of [650,390,270,245]) {
      await width(w)
      await page.waitForTimeout(70)
      await shot('narrow-' + w)
      if (w === 245 && artwork) {
        for (const name of all) {
          await view.selectOption(name)
          await shot('phone-' + name.replace(/[^a-z]/gi,''))
        }
        await view.selectOption('Waterfall')
      }
      assert.ok(await host.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    }
    await width(902)
    await host.evaluate(el => {
      const { defaults, updateWindowStyle, palette } = window.model
      updateWindowStyle(el.style, { ...defaults, ...palette('Lagoon'), theme:'Lagoon' })
      el.style.setProperty('--desk-style','light')
      el.style.setProperty('--silver-ink','#000')
      el.style.setProperty('--aqua','#0b334e')
    })
    await palette.selectOption('Firefall')
    await page.waitForTimeout(80)
    await shot('firefall')
    assert.notEqual(await image(), frozen)
    await source.selectOption('Steel')
    assert.equal(await hold.getAttribute('aria-pressed'), 'false')
    await page.waitForTimeout(160)
    assert.equal(await host.evaluate(el => el.hasAttribute('signal')), false)
    await source.selectOption('Falls')
    await signal()
    await host.evaluate(el => {el.style.display = 'none'})
    await page.waitForTimeout(120)
    const polls = await host.evaluate(el => el.reads)
    await page.waitForTimeout(120)
    assert.equal(await host.evaluate(el => el.reads), polls)
    await host.evaluate(el => {el.style.display = 'block'})
    await signal()
    await host.evaluate(el => {
      el.settings = {...el.settings, audioMixFallsMute:1}
      el.studio.update(18, 0, el.settings, 0)
    })
    await page.locator('#spectra-test[signal]').waitFor({state:'detached',timeout:3000})
    assert.match(await host.locator('.state').textContent(), /Muted/i)
    assert.ok(await hold.isDisabled())
    await source.selectOption('Master')
    await signal()
    // Four times a second, even if the preference changed between paints
    // and this scope missed the event. Keep the signal live throughout.
    const checkRate = async () => {
      const [reads, quarters] = await host.evaluate(async el => {
        const {reads} = el, start = performance.now()
        await new Promise(done => setTimeout(done, 750))
        return [el.reads - reads, (performance.now() - start) / 250]
      })
      assert.ok(reads > 0 && reads <= quarters + 1, `${reads} reads in ${quarters} quarters of a second`)
    }
    await host.evaluate(el => { Object.defineProperty(el.reduced, 'matches', { value: true, configurable: true }) })
    try {
      await checkRate()
    } finally {
      await host.evaluate(el => { delete el.reduced.matches })
    }
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
    await signal()
    await checkRate()
    await hold.click()
    await host.evaluate(el => {el.playing = false})
    assert.deepEqual(await host.evaluate(el => [el.writes, el.hasAttribute('signal')]), [[],false])
    console.log('Spectrascope live mix, thirteen views, local palettes, freeze, silent source, layout and visibility passed')
  } finally {
    if (await host.count()) await host.evaluate(async el => {
      el.remove()
      el.studio?.close()
      if(el.ctx) await el.ctx.close()
    })
    await page.unroute(water,file)
    await page.setViewportSize(oldSize)
    await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' })
  }
}
