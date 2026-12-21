// npm run play -- --test --background --window-performance
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { launcher } from './app-launcher.mjs'

if (process.argv.includes('--background')) await import('./background.mjs')
// Same Lit shell as the toolbar test. No scene, terrain, WebGPU, automatic RAF
// or hardware audio claim. The browser, controls, timers and Web Audio are real.
const bundle = await build({
  plugins: [litStyles],
  stdin: {
    resolveDir: process.cwd(),
    contents: `
    import { LitElement } from 'lit'
    import { CascadeLab } from './src/main'
    import { defaults } from './src/sim/settings'
    class WindowFixture extends CascadeLab {
      static element = LitElement
      firstUpdated() {
        this.canvas = this.shadowRoot.querySelector('canvas')
        this.panel = false
        this.lab.settings = { ...defaults, audioEuclid: 32, audioSynth: 40, audioBeat: 22,
          rateA: 0.54, depthA: 20, routes: { wind: 1 }, effectChains:{ Master:['EQ','Glue','Tape','Converter'] } }
        this.requestUpdate()
        const style = document.createElement('style')
        style.textContent = '.loading{display:none}'
        this.shadowRoot.append(style)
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
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  await mkdir('.cache', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.stack)
  })
  await page.route('https://cascade.test/', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><body style="margin:0;background:#11242c"><window-fixture></window-fixture></body>',
    }),
  )
  await page.route('https://cascade.test/audio/*', (r) =>
    r.fulfill({ path: 'public/' + new URL(r.request().url()).pathname.slice(1) }),
  )
  await page.goto('https://cascade.test/')
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const app = page.locator('window-fixture')
  const menu = launcher(app)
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
    audio.meterLevels = (id) => {
      el.meterReads++
      return levels(id)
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
  await measure('No panels')
  await menu.trigger.click()
  await menu.dialog.locator('[data-app=agate]').hover()
  await menu.dialog.locator('app-preview rhythm-studio').waitFor()
  await measure('Apps Agate preview')
  await measure('Forced preview tick', menu.dialog.locator('app-preview'))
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
  const start = await counters()
  await page.mouse.move(box.x + 25, box.y + 12)
  await page.mouse.down()
  await page.mouse.move(box.x + 248, box.y + 84, { steps: 30 })
  await page.mouse.up()
  const end = await counters()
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
  await app.evaluate(async (el) => el.showStudio('mixer'))
  const mixer = app.locator('sound-mixer')
  await mixer.locator('mix-strip[track=Master] .owner').click()
  await mixer.locator('eq-studio').waitFor({ state: 'attached' })
  await page.mouse.move(2, 2)
  await measure('Three + Mixer Master')
  if (!process.argv.includes('--baseline')) await movingStack(app, measure)
  // Isolate composition. This override is diagnostic and lasts one row.
  const glass = (value) =>
    app.evaluate((el, value) => {
      for (const win of el.shadowRoot.querySelectorAll('studio-window'))
        win.shadowRoot.querySelector('.glass').style.backdropFilter = value
    }, value)
  await glass('none')
  await measure('Stack without backdrop filter')
  await glass('')
  await app.evaluate((el) => {
    el.lab.settings = { ...el.lab.settings, routes: { wind: 1, audioSynthTone: 1, audioMixRingsPan: 1 } }
    el.requestUpdate()
  })
  await measure('Three + Mixer audio routes')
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
      return getComputedStyle(top.shadowRoot.querySelector('.glass')).backdropFilter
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
    stack = await checkStack(app, page, appearance)
    opaque = await checkGlass(app, page, appearance)
  } else await app.evaluate((el) => el.lab.audio.close())
  assert.deepEqual(errors, [])
  await writeFile(
    '.cache/studio-windows.json',
    JSON.stringify({ chrome: browser.version(), renderer, compositing, drag, opaque, stack, rows, series }, null, 2),
  )
  console.table(rows)
} finally {
  await browser.close()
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
    const strip = mixer.querySelector('sound-mixer').shadowRoot.querySelector('mix-strip[track=Rings]')
    const pan = strip.shadowRoot.querySelector('audio-fader[mode=Pan]')
    const verify = () => {
      const live = lab.live
      if (
        !knob.isConnected ||
        !pan.isConnected ||
        knob.value !== live.audioSynthTone ||
        pan.value !== live.audioMixRingsPan
      )
        throw Error('Stale or remounted control')
    }
    await frame()
    verify()
    for (const folded of [true, false]) {
      if (folded) synth.folded = mixer.folded = true
      else el.menu('help')
      await frame()
      const old = pan.value
      lab.sim.signalTime += 0.53
      el.requestUpdate()
      await frame()
      if (folded) synth.folded = mixer.folded = false
      else el.menu(null)
      await frame()
      if (old === pan.value) throw Error('Pan did not move')
      verify()
    }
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
        max = 0
      for (let i = 0; i < a.data.length; i += 4) {
        const x = (i / 4) % a.width,
          y = Math.floor(i / 4 / a.width)
        const delta = Math.max(...[0, 1, 2].map((k) => Math.abs(a.data[i + k] - b.data[i + k])))
        if (delta) changed++
        for (let k = i; k < i + 3; k++) squared += (a.data[k] - b.data[k]) ** 2
        if (x >= 20 && x < a.width - 20 && y >= 20 && y < a.height - 20) {
          total++
          if (delta) inside++
          max = Math.max(max, delta)
        }
      }
      const pixels = a.width * a.height
      return { pixels, changed, inside, total, max, rmse: Math.sqrt(squared / (3 * pixels)) }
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
  const covered = app.locator('studio-window[covered]')
  assert.equal(await covered.count(), 3)
  await referenceStack(app, true)
  await measure('Moving canvas reference')
  assert.equal(await covered.count(), 0)
  await referenceStack(app, false)
  await measure('Moving canvas')
  assert.equal(await covered.count(), 3)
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
  const filter = (pane) => pane.evaluate((win) => getComputedStyle(win.shadowRoot.querySelector('.glass')).backdropFilter)
  assert.match(await filter(mixer), /^blur\(21px\) saturate\(/)
  assert.equal(await filter(agate), 'none')
  const capture = async (path) => (await page.screenshot({ path, animations: 'disabled' })).toString('base64')
  const test = await capture('.cache/stack-frozen.png')
  await referenceStack(app, true)
  const old = await capture('.cache/stack-reference.png')
  await referenceStack(app, false)
  const report = await comparePixels(app, test, old)
  console.log('Stack pixels', report)
  assert.ok(report.rmse < 1, 'Unexpected change through glass')
  await agate.evaluate((pane) => { pane.style.left = '20px' })
  assert.deepEqual(await covered(), ['drums', 'synth'])
  assert.match(await filter(agate), /^blur\(21px\) saturate\(/)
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
  assert.deepEqual(await covered(), ['drums', 'synth'])
  await app.evaluate((el) => {
    el.apps = new Set(['drums'])
    el.mixerOpen = false
    el.requestUpdate()
  })
  assert.deepEqual(await covered(), [])
  assert.match(await filter(app.locator('studio-window#drums')), /^blur\(21px\) saturate\(/)
  return report
}
