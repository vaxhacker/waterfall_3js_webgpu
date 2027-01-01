// npm run play -- --test --background --window-performance
// Append --tool-windows to measure the dock and stacked tools with an advancing transit.
// Append --source-windows for the complete linked audio journey without GPU scene rendering.
import './background.mjs'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { launchChrome } from './launch-chrome.mjs'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { checkStudioGlass } from './studio-window-glass.mjs'
import { checkBackdropDrag, checkWindowDrag } from './window-drag.mjs'
import { checkMixerRefresh } from './mixer-refresh.mjs'
import { launcher } from './app-launcher.mjs'
import { checkSourceWindows } from './source-windows.mjs'

// Same Lit shell as the toolbar test. No scene, terrain, WebGPU, automatic RAF
// or hardware audio claim. The browser, controls, timers and Web Audio are real.
const bundle = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import { LitElement } from 'lit'
    import { CascadeLab } from './packages/waterfall-core/src/launch'
    import { watchMeter } from './packages/waterfall-core/src/ui/window-stack'
    import { defaults } from './packages/waterfall-core/src/sim/settings'
    import { Crossfader } from './packages/waterfall-core/src/sim/crossfader'
    import { mixerBuses } from './packages/waterfall-core/src/sim/mixer'
    import { arrival } from './packages/waterfall-core/src/sim/arrival'
    import { advanceLive } from './packages/waterfall-core/src/sim/modulation'
    import { riverFlow } from './packages/waterfall-core/src/sim/environment'
    import { fallTime } from './packages/waterfall-core/src/sim/nappe'
    class WindowFixture extends CascadeLab {
      static element = LitElement
      static watchMeter = watchMeter
      testMix() {
        const zero = Object.fromEntries(mixerBuses.flatMap(({sources})=>sources.map(k=>[k,0])))
        const a = { ...defaults, ...zero, audioWf33: 35 }
        const b = { ...defaults, ...zero, audioRoar: 72 }
        const mix = new Crossfader({ index: 0, settings: a }, 1)
        mix.slot('B').settings = b
        mix.seek(.37)
        this.lab.settings = mix.frame().settings
        this.lab.crossfader = mix
        this.lab.sim.paused = false
        this.toggleMixer()
      }
      steelLevel(settings) { return arrival(settings, 'audioSteel') }
      advanceTransport(dt) {
        const { live, sim } = this.lab
        sim.transit.advance(live, dt, riverFlow(live), fallTime(live), sim.time)
      }
      firstUpdated() {
        this.canvas = this.shadowRoot.querySelector('canvas')
        this.explorerOpen = false
        if (this.hasAttribute('sources')) this.sourceClock()
        else this.lab.settings = { ...defaults, audioEuclid: 32, audioSynth: 40, audioBeat: 22,
          rateA: 0.54, depthA: 20, routes: { wind: 1 }, effectChains:{ Master:['EQ','Glue','Tape','Converter'] } }
        this.requestUpdate()
        const style = document.createElement('style')
        style.textContent = '.loading{display:none}'
        this.shadowRoot.append(style)
      }
      // Keep the starting scene, user transport and real audio graph.
      // Drive the simulation without requesting a GPU device.
      sourceClock() {
        const { lab } = this
        lab.sim.paused = true
        lab.dirty = false
        let last = performance.now()
        this.sourceTimer = setInterval(() => {
          const now = performance.now()
          const dt = Math.min(.1, (now - last) / 1000)
          last = now
          if (!lab.audio.enabled) return
          const { sim, live } = lab
          advanceLive(sim, dt, lab.settings, live, lab.chain)
          lab.audio.updateScene(sim.paused, live, sim.time, lab.chain.area, lab.crossfader)
          // APOLLO's radio static alone can register on a meter. Require
          // the playback heads to reach decoded recordings as well.
          this.received ||= lab.audio.readVoice('Apollo')?.status === 'receiving'
          this.spoken ||= lab.audio.readVoice('Scripture')?.status === 'speaking'
        }, 1000 / 30)
      }
    }
    customElements.define('window-fixture',WindowFixture)
  `,
  },
  loader: { '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'empty' },
  bundle: true,
  minify: true,
  write: false,
  target: 'es2022',
})
const browser = await launchChrome({ channel: 'chrome', headless: true })
try {
  await run()
} finally {
  await browser.close()
}

async function run() {
  await mkdir('.cache', { recursive: true })
  const banks = process.argv.includes('--mix-banks')
  const sources = banks || process.argv.includes('--source-windows')
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 }, reducedMotion: sources ? 'reduce' : 'no-preference',
  })
  const errors = []
  if (sources) page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()) })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.stack)
  })
  await page.route('https://cascade.test/', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><body style="margin:0;background:#11242c"><window-fixture${sources ? ' sources' : ''}></window-fixture></body>`,
    }),
  )
  // Both the studio WAVs and nested MP3 archives are local to this fixture.
  await page.route('https://cascade.test/audio/**', (r) =>
    r.fulfill({ path: 'packages/waterfall-core/public/' + new URL(r.request().url()).pathname.slice(1) }),
  )
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const app = page.locator('window-fixture')
  if (banks) {
    const { checkMixBanks } = await import('./mix-banks.mjs')
    await checkMixBanks(page, app)
    assert.deepEqual(errors, [])
    return
  }
  if (sources) {
    const start = performance.now()
    console.log('Chrome', browser.version(), 'linked source windows · live Web Audio without GPU rendering')
    await checkSourceWindows(page, 'window-fixture')
    const playback = await app.evaluate(el => {
      clearInterval(el.sourceTimer)
      el.lab.audio.close()
      return { apollo: el.received, scripture: el.spoken }
    })
    assert.deepEqual(playback, { apollo: true, scripture: true })
    console.log('Decoded archive playback', playback)
    assert.deepEqual(errors, [])
    console.log('Linked source windows passed in', Math.round((performance.now() - start) / 1000), 's')
    return
  }
  const menu = launcher(app)
  if (!process.argv.includes('--baseline') && !process.argv.includes('--tool-windows')) {
    await checkWindowDrag(page, app)
    await checkBackdropDrag(page, app)
  }
  const session = await page.context().newCDPSession(page)
  await session.send('Performance.enable')
  const counters = async () =>
    Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]))
  const system = await browser.newBrowserCDPSession()
  const { gpu } = await system.send('SystemInfo.getInfo')
  const renderer = gpu.auxAttributes.glRenderer
  const compositing = gpu.featureStatus.gpu_compositing
  console.log('Chrome', browser.version(), renderer, 'GPU composition', compositing)
  await app.evaluate(async (el) => {
    const { lab } = el
    const { audio } = lab
    el.meterReads = 0
    const levels = audio.meterLevels
    audio.meterLevels = (id, stage) => {
      el.meterReads++
      return levels(id, stage)
    }
    await audio.resume()
    if (audio.state !== 'running') throw Error('Could not start muted Web Audio')
    audio.update(4, 12, false, lab.live, 0)
    el.requestUpdate()
  })
  const rows = {}
  const series = {}
  const measure = async (name, host = app) => {
    const commits = await host.evaluate(async (target) => {
      const el = document.querySelector('window-fixture')
      // A separate diagnostic tick records actual Lit renders. Restore
      // the prototype before collecting timing samples.
      const proto = el.constructor.element.prototype
      const update = proto.update
      const calls = {}
      try {
        proto.update = function (changed) {
          const key = this.localName
          calls[key] = (calls[key] ?? 0) + 1
          return update.call(this, changed)
        }
        el.lab.sim.signalTime += 1 / 30
        target.requestUpdate()
        await target.updateComplete
        for (let j = 0; j < 12; j++) await Promise.resolve()
      } finally {
        proto.update = update
      }
      return calls
    })
    const start = await counters()
    const times = await host.evaluate(async (target, count) => {
      const el = document.querySelector('window-fixture')
      const { lab } = el
      const samples = [],
        gaps = []
      let initial
      let last
      // One UI update per two RAFs, the normal 30 Hz ceiling for a routed
      // scene at 60 Hz. The forced layout follows the nested Lit commits.
      for (let i = -5; i < count; ++i) {
        for (let frame = 0; frame < 2; ++frame) {
          const at = await new Promise(requestAnimationFrame)
          if (i >= 0) gaps.push(at - last)
          last = at
        }
        if (i === 0) initial = el.meterReads
        lab.sim.signalTime += 1 / 30
        lab.sim.time += 1 / 30
        if (el.moving) el.advanceTransport(1 / 30)
        lab.audio.update(4, 12, false, lab.live, lab.sim.time)
        const t = performance.now()
        target.requestUpdate()
        await target.updateComplete
        for (let j = 0; j < 12; j++) await Promise.resolve()
        document.documentElement.getBoundingClientRect()
        if (i >= 0) samples.push(performance.now() - t)
      }
      return { samples, gaps, reads: el.meterReads - initial }
    }, 40)
    const end = await counters()
    const delta = (key) => end[key] - start[key]
    const round = (n) => Number(n.toFixed(2))
    const quantile = (values, p) => round(values.toSorted((a, b) => a - b)[Math.ceil(values.length * p) - 1])
    const row = {
      median: quantile(times.samples, 0.5),
      p95: quantile(times.samples, 0.95),
      raf95: quantile(times.gaps, 0.95),
      taskMsPerSec: round((1000 * delta('TaskDuration')) / delta('Timestamp')),
      threadMsPerSec: round((1000 * delta('ThreadTime')) / delta('Timestamp')),
      layout: delta('LayoutCount'),
      reads: times.reads,
      sliders: commits['flow-slider'] ?? 0,
      strips: commits['mix-strip'] ?? 0,
    }
    rows[name] = row
    series[name] = { ...times, commits }
    console.log(name, JSON.stringify(row))
  }
  if (process.argv.includes('--tool-windows')) {
    await app.evaluate((el) => {
      el.moving = true
      el.lab.sim.paused = false
    })
    await measure('No panels')
    const skip = app.locator('.dock').getByRole('button', { name: 'Skip', exact: true })
    await skip.click()
    await measure('After tap')
    await skip.press('ArrowDown')
    await app.locator('skip-controls').waitFor()
    await measure('Skip editor')
    await app.evaluate((el) => {
      el.toggleStudio('skip')
      el.tool('Orbit')
    })
    await app.evaluate((el) => el.openInstrument('designer'))
    await measure('Designer')
    await app.evaluate((el) => el.openInstrument('droplets'))
    await app.evaluate((el) => el.openInstrument('suno'))
    await measure('Three windows')
    await app.evaluate((el) => el.toggleStudio('mixer'))
    await measure('Three + Mixer')
    await app.evaluate((el) => {
      for (const id of ['suno', 'droplets', 'designer']) el.toggleStudio(id)
    })
    await measure('Mixer')
    await app.evaluate((el) => el.openInstrument('demo'))
    await measure('SCENE.EXE + Mixer')
    await app.evaluate((el) => {
      for (const id of ['demo', 'mixer']) el.toggleStudio(id)
    })
    await measure('After close')
    assert.deepEqual(errors, [])
    await writeFile('.cache/tool-windows.json', JSON.stringify({ renderer, compositing, series, rows, errors }))
    return
  }
  await measure('No panels')
  const filter = (pane) => pane.evaluate(el => getComputedStyle(el.shadowRoot.querySelector('section.glass')).backdropFilter)
  await app.evaluate(el => el.openInstrument('field'))
  const field = app.locator('studio-window#field')
  await field.locator('field-screen .wave i').waitFor()
  await measure('Field recorder')
  if (!process.argv.includes('--baseline')) {
    assert.equal(await filter(field), 'none', 'The tape deck should not blur the full window')
    assert.equal(rows['Field recorder'].sliders, 0, 'Tape movement should leave the controls alone')
  }
  await app.evaluate(el => el.toggleStudio('field'))
  await menu.trigger.click()
  await menu.dialog.locator('[data-app=agate]').hover()
  await menu.dialog.locator('app-preview rhythm-studio').waitFor()
  await measure('Apps Agate preview')
  await page.screenshot({ path: '.cache/live-directory.png' })
  await measure('Forced preview tick', menu.dialog.locator('app-preview'))
  await animateCanvas(app)
  await measure('Apps over moving canvas')
  await stopCanvas(app)
  if (!process.argv.includes('--baseline')) await checkIndependentTaps(menu)
  await menu.dialog.locator('[data-app=agate]').click()
  await measure('Agate')
  const shell = app.locator('studio-window#agate')
  const handle = shell.locator('header .handle')
  const box = await handle.boundingBox()
  await shell.evaluate((win) => {
    const times = []
    win.drags = times
    let start
    win.addEventListener(
      'pointermove',
      (e) => {
        if (e.buttons) start = performance.now()
      },
      true,
    )
    win.addEventListener('pointermove', (e) => {
      if (e.buttons) times.push(performance.now() - start)
    })
  })
  const restingFilter = await filter(shell)
  const start = await counters()
  await page.mouse.move(box.x + 25, box.y + 12)
  await page.mouse.down()
  await page.mouse.move(box.x + 248, box.y + 84, { steps: 30 })
  const dragFilter = await filter(shell)
  await page.mouse.up()
  const end = await counters()
  if (!process.argv.includes('--baseline')) {
    assert.match(restingFilter, /^blur/)
    assert.equal(dragFilter, 'none')
    assert.equal(await filter(shell), restingFilter, 'Restore glass on release')
  }
  const moved = await handle.boundingBox()
  assert.ok(moved.x - box.x > 205)
  const drag = {
    pointer: await shell.evaluate((win) => win.drags),
    layouts: end.LayoutCount - start.LayoutCount,
    layoutMs: 1000 * (end.LayoutDuration - start.LayoutDuration),
  }
  assert.ok(drag.pointer.length)
  console.log('Drag', drag)
  await handle.press('Home')
  await shell.locator('header button.square[aria-label^=Fold]').click()
  await measure('Agate folded')
  await shell.locator('header button.square[aria-label^=Expand]').click()
  for (const id of ['synth', 'drums']) await menu.choose(id)
  await measure('Three instruments')
  await checkLayers(app, session)
  await app.evaluate(async (el) => el.showStudio('mixer'))
  const mixer = app.locator('sound-mixer')
  await mixer.locator('mix-strip[track=Master] .owner').click()
  await mixer.locator('eq-studio').waitFor({ state: 'attached' })
  await page.mouse.move(2, 2)
  await measure('Three + Mixer Master')
  await shell.evaluate((pane) => { pane.style.left = '20px' })
  await measure('One exposed edge')
  if (!process.argv.includes('--baseline')) await checkExposedMeters(app, shell)
  await shell.evaluate((pane) => pane.style.removeProperty('left'))
  await mixer.locator('eq-studio').evaluate((eq) => eq.revealPlot())
  await measure('Master EQ plot')
  await page.screenshot({ path: '.cache/live-master-eq.png' })
  await mixer.evaluate((el) => { el.shadowRoot.querySelector('.editor').scrollTop = 0 })
  if (!process.argv.includes('--baseline')) await movingStack(app, measure)
  // Isolate composition. This override is diagnostic and lasts one row.
  const glass = (value) =>
    app.evaluate((el, value) => {
      for (const win of el.shadowRoot.querySelectorAll('studio-window'))
        for (const glass of win.shadowRoot.querySelectorAll('.glass,.edge,.bands i')) glass.style.backdropFilter = value
    }, value)
  await glass('none')
  await measure('Stack without backdrop filter')
  await glass('')
  await app.evaluate((el) => {
    el.lab.settings = { ...el.lab.settings, routes: { wind: 1, audioSynthTone: 1, audioMixRingsPan: 1 } }
    el.requestUpdate()
  })
  await measure('Three + Mixer audio routes')
  await app.evaluate((el) => {
    el.lab.settings = { ...el.lab.settings, audioTapeMix: 50, routes: { audioEqAGain: 1, audioGlueThreshold: 1, audioTapeMix: 1 } }
    el.requestUpdate()
  })
  await measure('Master insert routes')
  await app.evaluate((el) => {
    el.lab.settings = { ...el.lab.settings, routes: { wind: 1, audioSynthTone: 1, audioMixRingsPan: 1 } }
    el.requestUpdate()
  })
  assert.ok(rows['Three + Mixer audio routes'].reads > 0)
  await page.screenshot({ path: '.cache/studio-stack.png' })
  await app.evaluate((el) => {
    for (const win of el.shadowRoot.querySelectorAll('studio-window')) win.folded = true
  })
  await measure('All folded')
  assert.equal(rows['All folded'].reads, 0)
  await app.evaluate((el) => {
    for (const win of el.shadowRoot.querySelectorAll('studio-window')) win.folded = false
    el.menu('help')
  })
  await measure('Hidden by help')
  assert.equal(rows['Hidden by help'].reads, 0)
  await app.evaluate((el) => el.menu(null))
  const appearance = (detail) =>
    app.evaluate(async (el, detail) => {
      el.change(new CustomEvent('tune', { detail }))
      await el.updateComplete
      await new Promise(requestAnimationFrame)
      const panels = [...el.shadowRoot.querySelectorAll('studio-window')]
      const top = panels.find((pane) => pane.hasAttribute('front')) ?? panels.at(-1)
      const active = [...top.shadowRoot.querySelectorAll('.edge,.bands i,.glass')].find(el => el.offsetWidth)
      return getComputedStyle(active).backdropFilter
    }, detail)
  for (const [blur, opacity] of [
    [44, 76],
    [0, 76],
    [44, 100],
  ]) {
    console.log('Filter', await appearance({ glassBlur: blur, glassOpacity: opacity }))
    await measure(`Stack ${blur}px ${opacity}%`)
  }
  await checkResume(app, page)
  let opaque, stack
  if (!process.argv.includes('--baseline')) {
    for (const name of ['Three + Mixer Master', 'All folded', 'Hidden by help', 'Forced preview tick']) {
      assert.equal(rows[name].sliders, 0, name)
      assert.equal(rows[name].strips, 0, name)
    }
    for (const name of ['Three + Mixer Master', 'Forced preview tick']) {
      for (const tag of ['sound-mixer', 'instrument-view', 'rhythm-studio', 'eq-studio', 'rack-add']) {
        assert.equal(series[name].commits[tag] ?? 0, 0, name + ' committed ' + tag)
      }
    }
    assert.ok(rows['Three + Mixer audio routes'].sliders <= 1)
    assert.ok(rows['Three + Mixer audio routes'].strips > 0)
    assert.equal(series['Master insert routes'].commits['instrument-view'] ?? 0, 0)
    assert.equal(series['Three + Mixer audio routes'].commits['break-editor'] ?? 0, 0)
    for (const tag of ['eq-studio', 'master-compressor', 'tape-studio']) {
      assert.equal(series['Three + Mixer audio routes'].commits[tag] ?? 0, 0, 'Unrelated route updated ' + tag)
      assert.equal(series['Master insert routes'].commits[tag], 1, 'Missing routed ' + tag)
    }
    stack = await checkStack(app, page, appearance)
    opaque = await checkGlass(app, page, appearance)
    stack.menu = await checkMenuGlass(app, page, menu)
    await checkMixerRefresh(app)
    stack.glass = await checkStudioGlass(bundle.outputFiles[0].text)
  } else await app.evaluate((el) => el.lab.audio.close())
  assert.deepEqual(errors, [])
  await writeFile(
    '.cache/studio-windows.json',
    JSON.stringify({ chrome: browser.version(), renderer, compositing, drag, opaque, stack, rows, series }, null, 2),
  )
  console.table(rows)
}

// Overlapping windows that share a layer are painted again on every step of
// a drag, and all of them whenever one comes to the front.
async function checkLayers(app, session) {
  let layers = []
  session.on('LayerTree.layerTreeDidChange', change => { layers = change.layers ?? layers })
  await session.send('DOM.enable')
  await session.send('LayerTree.enable')
  const open = await app.evaluate(async (el) => {
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
    return el.shadowRoot.querySelectorAll('studio-window').length
  })
  const reasons = await Promise.all(layers.map(({ layerId }) => session.send('LayerTree.compositingReasons', { layerId })))
  await session.send('LayerTree.disable')
  await session.send('DOM.disable')
  const own = reasons.filter(({ compositingReasonIds: ids }) => ids.some(id => /^willChangeOther$/i.test(id))).length
  console.log('Windows and their own layers', open, own)
  assert.equal(open, 3)
  assert.ok(own >= open, 'Each window needs a layer of its own')
}

// A stopped clock must still show the most recent routed reading after
// either the window fold or a modal is lifted, with no further stats tick.
async function checkResume(app, page) {
  await app.evaluate(async (el) => {
    const frame = () => new Promise(requestAnimationFrame)
    const { lab } = el
    const synth = el.shadowRoot.querySelector('studio-window#synth')
    const mixer = el.shadowRoot.querySelector('studio-window#mixer')
    const voice = synth.querySelector('instrument-view').shadowRoot.querySelector('synth-studio')
    const knob = [...voice.shadowRoot.querySelectorAll('flow-slider')].find(
      (item) => item.param === 'audioSynthTone',
    )
    const desk = mixer.querySelector('sound-mixer')
    await desk.show('Rings')
    const strip = desk.shadowRoot.querySelector('mix-strip[horizontal][track=Rings]')
    const pan = strip.shadowRoot.querySelector('audio-fader[mode=Pan]')
    const verify = () => {
      const live = lab.live
      if (
        !knob.isConnected ||
        !pan.isConnected ||
        knob.value !== voice.base.audioSynthTone ||
        (knob.live ?? knob.value) !== live.audioSynthTone ||
        pan.value !== live.audioMixRingsPan
      )
        throw Error('Stale or remounted control')
    }
    await frame()
    verify()
    for (const folded of [true, false]) {
      const range = strip.shadowRoot.querySelector('audio-fader[mode=Dry]').shadowRoot.querySelector('input[type=range]')
      const before = range.value
      range.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 70, bubbles: true, composed: true }))
      if (!range.hasAttribute('data-manual-hold')) throw Error('The addressed strip was not held')
      if (folded) synth.folded = mixer.folded = true
      else el.menu('help')
      await frame()
      if (range.hasAttribute('data-manual-hold')) throw Error('A folded or covered strip kept its manual hold')
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 70 }))
      range.value = before === '0' ? '-6' : '0'
      range.dispatchEvent(new Event('input', { bubbles: true }))
      if (range.value !== before) throw Error('A final native input reached the hidden strip')
      const old = pan.value
      // Integer pan can quantize equal values on opposite slopes.
      // Seek an actual change while the panel is still hidden.
      for (let i = 0; i < 4 && lab.live.audioMixRingsPan === old; ++i) lab.sim.signalTime += .53
      if (lab.live.audioMixRingsPan === old) throw Error('No movement in test signal')
      el.requestUpdate()
      await frame()
      if (folded) synth.folded = mixer.folded = false
      else el.menu(null)
      await frame()
      if (old === pan.value) throw Error('Pan did not move')
      verify()
    }
    await desk.show('Master')
    await el.openInstrument('synth')
  })
  const button = app
    .locator('studio-window#synth synth-studio')
    .getByRole('button', { name: 'LFO A · Filter peak', exact: true })
  await button.press('ArrowDown')
  const range = app.locator('studio-window#synth route-range')
  await range.waitFor()
  await app.evaluate((el) => el.change(new CustomEvent('tune', { detail: { depthA: 33 } })))
  assert.equal(await range.evaluate((el) => el.depth), 33)
  await page.keyboard.press('Escape')
  await range.waitFor({ state: 'detached' })
  console.log('Fold, re-open, modal, live pan, active route and knob identity passed')
}

// Keep a high-contrast image behind a stationary opaque face. Chrome can
// round the outside pixels differently with the extra compositing layer.
async function checkGlass(app, page, appearance) {
  await app.evaluate(async (el) => {
    el.lab.sim.paused = true
    el.lab.audio.close()
    el.apps = new Set()
    el.mixerOpen = false
    el.canvas.style.background = 'repeating-linear-gradient(36deg,#18d 0 15px,#fd5 15px 30px)'
    await el.openInstrument('orbita')
  })
  const panel = app.locator('studio-window#orbita')
  const frame = panel.locator('section.glass').first()
  await page.mouse.move(1, 1)
  assert.equal(await appearance({ glassOpacity: 100, glassBlur: 44 }), 'none')
  const capture = async (filter) => {
    await frame.evaluate((el, filter) => {
      el.style.backdropFilter = filter
    }, filter)
    return (await panel.screenshot({ animations: 'disabled' })).toString('base64')
  }
  const test = await capture('')
  const old = await capture('blur(44px) saturate(125%)')
  const report = await comparePixels(app, test, old)
  console.log('Opaque window pixels', report)
  assert.ok(report.inside < 0.01 * report.total)
  await frame.evaluate((el) => el.style.removeProperty('backdrop-filter'))
  assert.equal(await appearance({ glassOpacity: 76, glassBlur: 0 }), 'none')
  assert.match(await appearance({ glassOpacity: 76, glassBlur: 21 }), /^blur\(21px\) saturate\(/)
  return report
}

async function comparePixels(app, test, old) {
  return app.evaluate(
    async (_, pictures) => {
      const [a, b] = await Promise.all(
        pictures.map(async (src) => {
          const image = new Image()
          image.src = 'data:image/png;base64,' + src
          await image.decode()
          const c = new OffscreenCanvas(image.width, image.height)
          const ctx = c.getContext('2d')
          ctx.drawImage(image, 0, 0)
          return ctx.getImageData(0, 0, c.width, c.height)
        }),
      )
      if (a.width !== b.width || a.height !== b.height) throw Error('Filter changed window size')
      let changed = 0,
        inside = 0,
        total = 0,
        squared = 0,
        max = 0,
        peak = 0
      for (let i = 0; i < a.data.length; i += 4) {
        const x = (i / 4) % a.width,
          y = Math.floor(i / 4 / a.width)
        const delta = Math.max(...[0, 1, 2].map((k) => Math.abs(a.data[i + k] - b.data[i + k])))
        if (delta) changed++
        peak = Math.max(peak, delta)
        for (let k = i; k < i + 3; k++) squared += (a.data[k] - b.data[k]) ** 2
        if (x >= 20 && x < a.width - 20 && y >= 20 && y < a.height - 20) {
          total++
          if (delta) inside++
          max = Math.max(max, delta)
        }
      }
      const pixels = a.width * a.height
      return { pixels, changed, inside, total, max, peak, rmse: Math.sqrt(squared / (3 * pixels)) }
    },
    [test, old],
  )
}

// Restore the original four filters and their polls on this same page.
// No browser flags, production switch, change in settings or remount.
async function referenceStack(app, reference) {
  return app.evaluate(async (el, reference) => {
    const panes = el.shadowRoot.querySelectorAll('studio-window.instrument')
    for (const pane of panes) {
      pane.toggleAttribute('covered', !reference)
      pane.dispatchEvent(new Event('coveragechange'))
    }
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
  }, reference)
}

async function movingStack(app, measure) {
  await animateCanvas(app)
  const covered = app.locator('studio-window[covered]')
  assert.equal(await covered.count(), 3)
  await referenceStack(app, true)
  await measure('Moving canvas reference')
  assert.equal(await covered.count(), 0)
  await referenceStack(app, false)
  await measure('Moving canvas')
  assert.equal(await covered.count(), 3)
  await stopCanvas(app)
}

async function animateCanvas(app) {
  await app.evaluate((el) => {
    const { canvas } = el
    canvas.width = 1440
    canvas.height = 900
    const ctx = canvas.getContext('2d')
    function draw(time) {
      ctx.fillStyle = 'hsl(' + time / 15 + ' 94% 50%)'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#aaa'
      for (let i = 0; i < canvas.width; i += 60) ctx.fillRect(i + (time / 15) % 60, 0, 30, canvas.height)
      el.moving = requestAnimationFrame(draw)
    }
    el.moving = requestAnimationFrame(draw)
  })
}

async function stopCanvas(app) {
  await app.evaluate((el) => {
    cancelAnimationFrame(el.moving)
    el.canvas.getContext('2d').clearRect(0, 0, el.canvas.width, el.canvas.height)
  })
}

async function checkStack(app, page, appearance) {
  // Freeze the clocks and keep the photographed pixels outside the probe
  // for moving canvas cost. Highlight fine lines through the glass.
  await app.evaluate(async (el) => {
    el.lab.sim.paused = true
    el.lab.audio.close()
    el.canvas.style.background = 'repeating-linear-gradient(36deg,#18d 0 15px,#fd5 15px 30px)'
    await el.showStudio('mixer')
    // Do not let the delayed handle tooltip appear between captures.
    el.shadowRoot.activeElement?.shadowRoot?.activeElement?.blur()
  })
  const covered = async () =>
    app.evaluate(async (el) => {
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      const panes = Array.from(el.shadowRoot.querySelectorAll('studio-window'))
      return panes.filter((pane) => pane.hasAttribute('covered')).map((pane) => pane.id).sort()
    })
  await page.mouse.move(2, 2)
  await appearance({ glassBlur: 21, glassOpacity: 76 })
  const behind = ['agate', 'drums', 'synth']
  assert.deepEqual(await covered(), behind)
  const mixer = app.locator('studio-window#mixer')
  const agate = app.locator('studio-window#agate')
  const filter = (pane) => pane.evaluate((win) => {
    const glass = [...win.shadowRoot.querySelectorAll('.edge,.bands i,.glass')].find(el => el.offsetWidth)
    return getComputedStyle(glass).backdropFilter
  })
  assert.match(await filter(mixer), /^blur\(21px\) saturate\(/)
  assert.equal(await filter(agate), 'none')
  const capture = async (path) => (await page.screenshot({ path, animations: 'disabled' })).toString('base64')
  const bands = mixer.locator('.bands')
  const { area, available } = await bands.evaluate((node) => {
    const rect = node.getRootNode().host
    let samples = 0
    for (const filter of node.children) {
      if (!getComputedStyle(filter).backdropFilter.startsWith('blur(21px)')) throw Error('Changed blur radius')
      samples += filter.offsetWidth * filter.offsetHeight
    }
    const bank = rect.querySelector('sound-mixer').shadowRoot.querySelector('.console')
    const total = rect.offsetWidth * rect.offsetHeight
    const pad = Math.ceil(1.75 * 21) * 2
    // Keep the blur fringe. The hidden area must match the measured console,
    // whichever strip controls occupy its rows on this device.
    const available = (bank.offsetWidth - pad) * (bank.offsetHeight - pad) / total
    return { area: samples / total, available }
  })
  assert.ok(available > .12 && Math.abs(1 - area - available) < .006, JSON.stringify({ area, available }))
  const strips = await capture('.cache/bands-frozen.png')
  await bands.evaluate((node) => { node.hidden = true })
  const bankReference = await capture('.cache/bands-reference.png')
  await bands.evaluate((node) => { node.hidden = false })
  const bankPixels = await comparePixels(app, strips, bankReference)
  console.log('Mixer glass area and pixels', area, bankPixels)
  assert.ok(bankPixels.rmse < 1, 'Unexpected change at the edge of the Mixer console')
  const test = await capture('.cache/stack-frozen.png')
  await referenceStack(app, true)
  const old = await capture('.cache/stack-reference.png')
  await referenceStack(app, false)
  const report = await comparePixels(app, test, old)
  console.log('Stack pixels', report)
  report.bands = { area, ...bankPixels }
  assert.ok(report.rmse < 1, 'Unexpected change through glass')
  await agate.evaluate((pane) => { pane.style.left = '20px' })
  assert.deepEqual(await covered(), ['drums', 'synth'])
  assert.match(await filter(agate), /^blur\(21px\) saturate\(/)
  const edge = agate.locator('.edge')
  assert.ok(await edge.isVisible())
  const exposed = await capture('.cache/edge-frozen.png')
  await edge.evaluate((node) => { node.hidden = true })
  const full = await capture('.cache/edge-reference.png')
  const pixels = await comparePixels(app, exposed, full)
  console.log('Exposed glass pixels', pixels)
  report.edge = pixels
  assert.ok(pixels.rmse < 1, 'Unexpected change through exposed glass')
  await agate.evaluate((pane) => pane.style.removeProperty('left'))
  await mixer.evaluate((pane) => { pane.folded = true })
  assert.deepEqual(await covered(), ['agate', 'synth'])
  await mixer.evaluate((pane) => { pane.folded = false })
  assert.deepEqual(await covered(), behind)
  await appearance({ glassOpacity: 52 })
  assert.deepEqual(await covered(), [])
  await appearance({ glassOpacity: 76, glassBlur: 6 })
  assert.deepEqual(await covered(), [])
  await appearance({ glassBlur: 21 })
  assert.deepEqual(await covered(), behind)
  await app.evaluate(async (el) => el.openInstrument('agate'))
  const behindAgate = await covered()
  // The Rivet rack can extend below Agate. Keep the part that protrudes live.
  const rivet = app.locator('studio-window#drums')
  const [a, b] = await Promise.all([agate.boundingBox(), rivet.boundingBox()])
  const enclosed = a.x <= b.x && a.y <= b.y && a.x + a.width >= b.x + b.width && a.y + a.height >= b.y + b.height
  console.log('Agate and Rivet', a, b)
  assert.deepEqual(behindAgate, enclosed ? ['drums', 'synth'] : ['synth'])
  if (!enclosed) assert.match(await filter(rivet), /^blur\(21px\) saturate\(/)
  await app.evaluate((el) => el.showStudio('mixer'))
  report.resized = []
  for (const [width, height, fixed] of [
    [1024, 820, true], [390, 844, false], [1000, 640, false], [1440, 900, true],
  ]) {
    await page.setViewportSize({ width, height })
    await covered()
    assert.match(await filter(mixer), /^blur\(21px\) saturate\(/)
    const parts = mixer.locator('.bands i:visible')
    assert.equal(await parts.count(), fixed ? 4 : 0, 'Mixer glass at ' + width + ' × ' + height)
    if (!fixed) continue
    const split = await capture('.cache/resize-' + width + '-split.png')
    await bands.evaluate((node) => { node.hidden = true })
    const resizedReference = await capture('.cache/resize-' + width + '-full.png')
    await bands.evaluate((node) => { node.hidden = false })
    const resized = await comparePixels(app, split, resizedReference)
    console.log('Resized glass', width, resized)
    report.resized.push({ width, height, ...resized })
    assert.ok(resized.rmse < 1, 'Mixer glass after resize')
  }
  await app.evaluate((el) => {
    el.apps = new Set(['drums'])
    el.mixerOpen = false
    el.requestUpdate()
  })
  assert.deepEqual(await covered(), [])
  assert.match(await filter(app.locator('studio-window#drums')), /^blur\(21px\) saturate\(/)
  return report
}

// The instruments previously on Drone now need a distinct stereo tap
// per source. Inspect one menu refresh without changing the active mix.
async function checkIndependentTaps(menu) {
  const taps = await menu.host.evaluate(async (host) => {
    const audio = host.audio
    const original = audio.scopeTap
    const scene = host.settings
    const ids = ['Drone', 'Brin', 'City']
    const taps = []
    let first = true
    try {
      audio.scopeTap = (id) => {
        if (ids.includes(id) && first) {
          taps.push(id)
          queueMicrotask(() => { first = false })
        }
        return original(id)
      }
      // The launcher reads a view whose own keys are just the current changes.
      // Take a full snapshot so the other instruments keep their liquid and dials.
      const settings = host.getRootNode().host.lab.live
      host.settings = { ...settings, audioPad: 20, audioBrin: 20, audioCity: 20 }
      await host.updateComplete
      for (const id of ids) {
        const rows = host.shadowRoot.querySelectorAll('[data-meter=' + id + ']')
        if (rows.length !== 1) throw Error('Expected a single meter for ' + id)
      }
      const end = performance.now() + 3000
      while (!taps.length && performance.now() < end) await new Promise(requestAnimationFrame)
      return taps.sort()
    } finally {
      host.settings = scene
      audio.scopeTap = original
    }
  })
  assert.deepEqual(taps, ['Brin', 'City', 'Drone'])
}

async function checkExposedMeters(app, shell) {
  const rings = shell.locator('pulse-rings')
  const before = await rings.elementHandle()
  const shown = () => rings.evaluate((el) => el.meter.shown)
  const next = () => app.evaluate(async () => {
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame)
  })
  // Leave the rightmost 12px exposed. The ring display at the left is
  // covered, and must wake when the same panel is brought to the front.
  await shell.evaluate((el) => {
    const right = el.parentNode.querySelector('studio-window#mixer').getBoundingClientRect().right
    el.style.left = right - el.offsetWidth + 12 + 'px'
  })
  await next()
  assert.equal(await shown(), false)
  await app.evaluate((el) => el.openInstrument('agate'))
  await next()
  assert.equal(await shown(), true)
  assert.equal(await before.evaluate((node) => node.isConnected), true)
  await app.evaluate((el) => el.showStudio('mixer'))
  await next()
  assert.equal(await shown(), false)
  // Return focus to the same state for the EQ and moving canvas probes.
  await app.evaluate((el) => el.shadowRoot.activeElement?.shadowRoot?.activeElement?.blur())
}

// The nearly opaque launcher still shows the tinted, live canvas and
// has the same type rendering while scrolling through previews.
async function checkMenuGlass(app, page, menu) {
  await app.evaluate(async (el) => {
    el.apps = new Set()
    el.mixerOpen = false
    el.lab.sim.paused = true
    el.lab.audio.close()
    el.requestUpdate()
    await el.updateComplete
  })
  const setGlass = async (opacity) => {
    await app.evaluate(async (el, opacity) => {
      el.change(new CustomEvent('tune', { detail: { glassOpacity: opacity, glassBlur: 21 } }))
      await el.updateComplete
    }, opacity)
    return menu.dialog.evaluate((el) => getComputedStyle(el).backdropFilter)
  }
  await menu.trigger.click()
  await menu.dialog.locator('[data-app=agate]').hover()
  const preview = menu.dialog.locator('app-preview rhythm-studio')
  await preview.waitFor()
  const face = await preview.elementHandle()
  await page.mouse.move(2, 2)
  await menu.search.evaluate((el) => el.blur())
  assert.equal(await setGlass(75), 'none')
  const bounds = await menu.dialog.boundingBox()
  assert.match(await setGlass(74), /^blur\(21px\) saturate\(/)
  assert.deepEqual(await menu.dialog.boundingBox(), bounds)
  assert.equal(await setGlass(76), 'none')
  assert.ok(await face.evaluate((el) => el.isConnected))
  assert.deepEqual(await menu.dialog.boundingBox(), bounds)
  const results = []
  for (const [name, background] of [
    ['sun', 'linear-gradient(48deg,#fff,#ff0,#f0f,#0ff)'],
    ['lines', 'repeating-linear-gradient(36deg,#18d 0 15px,#fd5 15px 30px)'],
    ['contrast', 'repeating-linear-gradient(135deg,black 0 22px,white 22px 44px)'],
  ]) {
    await app.evaluate((el, bg) => { el.canvas.style.background = bg }, background)
    const shot = async (filter, tag) => {
      await menu.dialog.evaluate((el, filter) => { el.style.backdropFilter = filter }, filter)
      return (await menu.dialog.screenshot({
        path: '.cache/menu-' + name + '-' + tag + '.png', animations: 'disabled',
      })).toString('base64')
    }
    const test = await shot('', 'current')
    const ref = await shot('blur(21px) saturate(125%)', 'reference')
    const pixels = await comparePixels(app, test, ref)
    console.log('Apps', name, pixels)
    assert.ok(pixels.rmse < 1.5 && pixels.max <= 5 && pixels.peak <= 50, 'Unexpected change in Apps text or preview')
    results.push({ name, ...pixels })
  }
  await menu.dialog.evaluate((el) => el.style.removeProperty('backdrop-filter'))
  await menu.dialog.locator('[data-app=synth]').hover()
  await menu.dialog.locator('app-preview synth-studio').waitFor()
  assert.deepEqual(await menu.dialog.boundingBox(), bounds)
  await page.keyboard.press('Escape')
  await menu.dialog.waitFor({ state: 'hidden' })
  return results
}
