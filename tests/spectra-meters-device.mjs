// Muted, renderer-free check of the component and its actual serialized worklet.
// Run with node tests/spectra-meters-device.mjs. Optional --pictures saves compact evidence.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { launchChrome } from './launch-chrome.mjs'

await mkdir('.cache',{ recursive:true })
const { outputFiles } = await build({
  entryPoints:['src/ui/spectra-scope.ts'], bundle:true, write:false, minify:true, target:'es2022',
  plugins:[litStyles], loader:{ '.webp':'dataurl', '.wgsl':'text', '.bin':'empty', '.svg':'text' },
})
const local = resolve('.cache/spectra-meters-test.html')
await writeFile(local,'<!doctype html><meta charset=utf-8><title>Meter check</title><body style="background:#19252b"><spectra-scope style="width:900px"></spectra-scope>')
const browser = await launchChrome({ channel:'chrome', args:['--mute-audio','--disable-gpu','--disable-background-networking'] })
try {
  const page = await browser.newPage({ viewport:{ width:980,height:820 } })
  const errors = []
  page.on('pageerror',error => { errors.push(error.message); console.error(error) })
  page.setDefaultTimeout(7000)
  await page.goto(pathToFileURL(local).href)
  await page.addScriptTag({ content:outputFiles[0].text })
  const host = page.locator('spectra-scope')
  const view = host.getByRole('combobox',{ name:'View' })
  const hold = host.getByRole('button',{ name:'Hold' })
  const chart = host.locator('.trace')
  await chart.evaluate(canvas => {
    const pen = canvas.getContext('2d'), draw = pen.fillText.bind(pen)
    window.longLabels = []
    pen.fillText = (text,...args) => {
      if (/\.\d{6}/.test(text)) window.longLabels.push(text)
      draw(text,...args)
    }
  })
  const knob = name => host.getByRole('slider',{ name, exact:true })
  const shot = async name => {
    if (process.argv.includes('--pictures')) await host.screenshot({ path:'.cache/spectra-'+name+'.png' })
  }
  const checkSize = async width => {
    await host.evaluate((el,w) => { el.style.width = w+'px' },width)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const overflow = await host.evaluate(el => [...el.shadowRoot.querySelectorAll('article,header,.controls,.legend,footer,.dials,.dial,dl,dd')]
      .filter(n => n.scrollWidth>n.clientWidth+1).map(n => [n.outerHTML.slice(0,90),n.scrollWidth,n.clientWidth]))
    assert.deepEqual(overflow,[],width+': '+JSON.stringify(overflow))
  }
  page.on('popup', () => errors.push('Unexpected popup'))
  await host.getByText('Audio off',{ exact:true }).waitFor()
  assert.equal(await host.getByRole('button').count(),1)
  assert.equal(await host.getByRole('combobox').count(),3)
  assert.equal(await host.locator('canvas.trace').count(),1)
  assert.ok(await hold.isDisabled())
  await shot('off')
  await chart.press('Tab')
  const range = knob('Range')
  assert.ok(await range.evaluate(el => el.matches(':focus-visible')))
  await range.press('ArrowLeft')
  assert.equal(await range.inputValue(),'90')
  assert.match(await host.locator('.legend').textContent(),/−90/)
  await range.dblclick()
  assert.equal(await range.inputValue(),'96')
  await page.emulateMedia({ forcedColors:'active' })
  await chart.press('Tab')
  assert.equal(await range.evaluate(el => getComputedStyle(el.parentElement).outlineStyle),'solid')
  await page.emulateMedia({ forcedColors:'none' })
  await host.evaluate(el => {
    const context = new OfflineAudioContext(2,48000*6,48000)
    const tap = context.createGain()
    const merger = context.createChannelMerger(2)
    for (const i of [0,1]) {
      const tone = context.createOscillator(), level = context.createGain()
      tone.frequency.value = i ? 602 : 450
      level.gain.value = i ? .11 : .17
      level.gain.linearRampToValueAtTime(.48,3)
      level.gain.linearRampToValueAtTime(.22,6)
      tone.connect(level).connect(merger,0,i)
      tone.start()
    }
    merger.connect(tap).connect(context.destination)
    window.offline = context
    window.reads = []
    el.audio = { state:'running',scopeTap(id) { window.reads.push(id); return tap } }
    el.playing = el.audible = true
    window.el = el
    window.writes = []
    for (const event of ['tune','toggle-audio','use-setting','open-input']) {
      el.addEventListener(event, () => window.writes.push(event))
    }
    window.inputTap = tap
    window.attached = window.detached = 0
    const disconnect = tap.disconnect.bind(tap)
    tap.disconnect = (...args) => {
      if (args[0] instanceof AudioWorkletNode) window.detached++
      return disconnect(...args)
    }
    const connect = tap.connect.bind(tap)
    tap.connect = (...args) => {
      if (args[0] instanceof AudioWorkletNode) {
        window.observer = args[0]
        window.attached++
      }
      return connect(...args)
    }
  })
  await page.waitForFunction(() => window.observer)
  assert.equal(await page.evaluate(() => window.observer.numberOfOutputs),0)
  await page.evaluate(async () => {
    const stop = window.offline.suspend(3.2)
    window.rendered = window.offline.startRendering()
    await stop
  })
  await page.waitForFunction(() => window.el.measure.reading().levels?.time >= 3.15)
  // Whole seconds of loudness that a held Master reading reports to the achievements.
  await page.evaluate(() => {
    window.held = []
    document.addEventListener('master-reading-held', e => window.held.push(e.detail))
  })
  await hold.click()
  const heldAt = await host.evaluate(el => el.frozen.loud.at(-1).time)
  const peak = await page.evaluate(async () => {
    await window.offline.resume()
    const result = await window.rendered
    return result.getChannelData(0)[48040]
  })
  assert.ok(Math.abs(peak - (.17+.31*48040/144000)*Math.sin(2*Math.PI*450*48040/48000)) < .0001)
  await page.waitForFunction(() => window.el.measure.reading().levels?.time >= 6)
  assert.equal(await host.evaluate(el => el.frozen.loud.at(-1).time),heldAt)
  await hold.click()
  const checks = await host.evaluate(el => {
    const { loud,levels:current } = el.measure.reading()
    const latest = loud.at(-1)
    return { tp:latest.maxTP, integrated:latest.integrated, corr:current.correlation, time:current.time }
  })
  assert.ok(Math.abs(checks.tp+6.375)<.1 && Math.abs(checks.corr)<.1 && Number.isFinite(checks.integrated), JSON.stringify(checks))
  await hold.click()
  const signal = () => host.locator('dd b').allTextContents()
  const picture = () => chart.evaluate(el => el.toDataURL())
  const initial = await signal()
  const waterfall = await picture()
  const views = await view.locator('option').evaluateAll(nodes => nodes.map(n => n.value))
  assert.equal(views.length,13)
  for (const name of views) {
    await view.selectOption(name)
    assert.equal(await hold.getAttribute('aria-pressed'),'true')
    const count = await host.locator('.dials input').count()
    assert.ok(count === 2 || count === 3)
    const legend = await host.locator('.legend').innerText()
    const units = await host.locator('dd').evaluateAll(rows => rows.map(el => el.textContent.slice(el.querySelector('b').textContent.length).trim()))
    if (name === 'Levels') {
      assert.deepEqual(units, ['dBTP', 'dBTP', 'dBFS', 'dBFS'])
      assert.equal(await host.locator('.legend strong').textContent(), 'Peak dBTP · RMS dBFS')
      assert.deepEqual(legend.match(/dB(?:TP|FS)/g), ['dBTP', 'dBFS'])
      assert.match(await host.locator('#plot-help').textContent(), /300 ms RMS in dBFS.*true peaks in dBTP/)
    } else if (name === 'Loudness') {
      assert.deepEqual(units, ['LUFS', 'LUFS', 'LUFS', 'dBTP'])
      assert.match(legend, /LUFS/)
    } else if (name === 'Level history') {
      assert.deepEqual(units.slice(0, 2), ['dBFS', 'dBFS'])
      assert.deepEqual(legend.match(/dB(?:TP|FS)/g), ['dBFS'])
    }
    await checkSize(900)
    if (['Levels','Loudness','Stereo field','Waveform','Waterfall'].includes(name)) await shot(name.replace(' ','-'))
    await checkSize(245)
  }
  assert.deepEqual(await page.evaluate(() => window.held), [6], 'only Loudness reports a held Master reading')
  const widths = [900,830,640,591,490,390,320,270,245]
  for (const name of ['Levels','Loudness','Waterfall']) {
    await view.selectOption(name)
    for (const w of widths) {
      await checkSize(w)
      if (w === 320) await shot(name+'-phone')
    }
  }
  await checkSize(900)
  assert.equal(await picture(), waterfall)
  const history = knob('History')
  const box = await history.boundingBox()
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await page.mouse.down()
  await page.mouse.move(box.x+box.width/2+50,box.y+box.height/2,{ steps:3 })
  await page.mouse.up()
  assert.ok(Number(await history.inputValue()) > 4)
  assert.notEqual(await picture(),waterfall)
  assert.deepEqual(await signal(),initial)
  await history.dblclick()
  assert.equal(await picture(),waterfall)
  await knob('Light').press('ArrowRight')
  assert.match(await chart.getAttribute('style'),/101%/)
  await knob('Light').dblclick()
  await view.selectOption('Stereo field')
  const stereo = await picture()
  await knob('Trail').press('Home')
  assert.notEqual(await picture(),stereo)
  await knob('Zoom').press('ArrowUp')
  assert.deepEqual(await signal(),initial)
  await view.selectOption('Waveform')
  const wave = await picture()
  await knob('Sweep').press('Home')
  assert.notEqual(await picture(),wave)
  await view.selectOption('Levels')
  assert.deepEqual(await host.locator('dt').allTextContents(),['Left peak','Right peak','Left RMS','Right RMS'])
  assert.ok((await signal()).every(value => Number.isFinite(Number(value))))
  await knob('Peak hold').press('End')
  assert.equal(await host.evaluate(el => el.measure.options.hold),5)
  await view.selectOption('Loudness')
  const readings = await signal()
  assert.equal(readings[2],checks.integrated.toFixed(1))
  assert.equal(readings[3],checks.tp.toFixed(1))
  await chart.press('End')
  assert.match(await chart.getAttribute('aria-valuetext'),/LUFS/)
  await chart.press('Escape')
  await chart.blur()
  const before = await picture()
  await host.getByRole('combobox',{ name:'Palette' }).selectOption('Firefall')
  assert.notEqual(await picture(),before)
  assert.deepEqual(await signal(),readings)
  assert.deepEqual(await page.evaluate(() => [window.attached,window.detached]),[1,0])
  await host.evaluate(el => { el.style.display = 'none' })
  await page.waitForFunction(() => window.detached === 1)
  await host.evaluate(el => { el.style.display = 'block' })
  await chart.waitFor()
  assert.deepEqual(await signal(),readings)
  await host.evaluate(el => { el.audible=false })
  assert.deepEqual(await signal(),['—','—','—','—'])
  assert.ok(await hold.isDisabled())
  assert.deepEqual(await page.evaluate(() => window.writes),[])
  assert.deepEqual(await page.evaluate(() => window.longLabels),[])
  // A full-screen background keeps its analyser while switching display
  // settings. Only views using the meter worklet need to attach one.
  const desktop = await page.evaluate(async () => {
    const scope = document.createElement('spectra-scope')
    scope.setAttribute('projection', '')
    scope.inert = true
    scope.style.cssText = 'position:fixed;inset:0;width:2560px;height:1440px'
    const ctx = new OfflineAudioContext(2, 48000, 48000)
    const tap = ctx.createGain()
    scope.audio = { state:'running', scopeTap: () => tap }
    scope.playing = scope.audible = true
    document.body.append(scope)
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    const canvas = () => scope.shadowRoot.querySelector('.trace')
    for (let i = 0; i < 50 && (!scope.reader || canvas().width === 300); i++) await frame()
    const reader = scope.reader
    const sizes = [canvas().width, canvas().height]
    const meters = [!!scope.measure]
    let renders = 0
    const update = scope.update.bind(scope)
    scope.update = changes => { renders++; update(changes) }
    for (let i=0; i<10; i++) {
      scope.configuration = { ...scope.configuration }
      await scope.updateComplete
    }
    const repeats = renders
    for (const view of ['Loudness', 'Levels', 'Stereo field', 'Waterfall']) {
      scope.configuration = { ...scope.configuration, view }
      await scope.updateComplete
      meters.push(!!scope.measure)
    }
    // A display-only change arriving with an unrelated settings update still paints.
    const next = scope.configuration
    next.display.light = 113
    scope.configuration = next
    scope.settings = {}
    await scope.updateComplete
    const light = canvas().style.filter
    const same = !!reader && reader === scope.reader
    scope.remove()
    return { sizes, meters, repeats, light, same, closed: !scope.reader && !scope.measure && !scope.repaint && !scope.timer }
  })
  assert.ok(desktop.sizes[0] * desktop.sizes[1] <= 1300000 && desktop.sizes[0] >= 1200)
  assert.deepEqual(desktop.meters, [false, true, true, true, false])
  assert.equal(desktop.repeats, 0)
  assert.match(desktop.light, /^brightness\((113%|1\.13)\)$/)
  assert.ok(desktop.same && desktop.closed)
  // A projection can switch plots while the audio clock is still on the
  // same sample. Its first spectral paint must use the existing PCM pair.
  const switched = await page.evaluate(async () => {
    const scope = document.createElement('spectra-scope')
    scope.setAttribute('projection', '')
    scope.style.cssText = 'position:fixed;inset:0;width:800px;height:600px'
    const ctx = new OfflineAudioContext(2, 48000, 48000)
    const tap = ctx.createGain()
    const create = ctx.createAnalyser.bind(ctx)
    let reads = 0, ears = 0
    ctx.createAnalyser = () => {
      const meter = create()
      const gain = ears++ ? -.5 : .5
      meter.getFloatTimeDomainData = samples => {
        reads++
        for (let i = 0; i < samples.length; i++) samples[i] = gain * Math.cos(2 * Math.PI * 128 * i / samples.length)
      }
      return meter
    }
    scope.configuration = { ...scope.configuration, view:'Levels' }
    scope.audio = { state:'running', scopeTap: () => tap }
    scope.playing = scope.audible = true
    document.body.append(scope)
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    try {
      for (let i = 0; i < 50 && !scope.reader; i++) await frame()
      const row = scope.reader.frame.history.current
      const pcm = []
      const original = scope.configuration
      for (const [view, trail] of [['Waveform', 0], ['Mid / Side', 0], ['Stereo field', 0], ['Stereo field', .35]]) {
        scope.configuration = { ...original, view, display: { ...original.display, trail } }
        await scope.updateComplete
        await frame()
        const display = scope.reader.frame
        pcm.push({
          same: display.history.current === row, spectral: display.spectral,
          antiphase: Math.abs(display.levels.correlation + 1) < 1e-12,
          range: display.rangePeak, meter: !!scope.measure,
        })
      }
      scope.configuration = { ...original, view:'Waterfall' }
      await scope.updateComplete
      await frame()
      const { history, strongest } = scope.reader.frame
      const painted = scope.plot.painted.get(row)?.pixels.some(value => value !== 0)
      return { pcm, reads, same: history.current === row, strongest, painted }
    } finally {
      scope.remove()
    }
  })
  assert.deepEqual(switched, {
    pcm: [false, false, false, true].map(meter => ({
      same:true, spectral:false, antiphase:true, range:.5, meter,
    })),
    reads:2, same:true, strongest:750, painted:true,
  })
  // Start with a fresh module cache. A denied instance and a trap on
  // non-silent input must stop the window and wallpaper independently.
  for (const stage of ['setup', 'read']) {
    await page.reload()
    await page.addScriptTag({ content:outputFiles[0].text })
    const fault = await page.evaluate(async stage => {
      const ctx = new OfflineAudioContext(2, 48000, 48000), tap = ctx.createGain()
      const connect = tap.connect.bind(tap), disconnect = tap.disconnect.bind(tap)
      const create = ctx.createAnalyser.bind(ctx)
      let feeds = 0, analysers = 0, calls = 0, opens = 0
      tap.connect = (...args) => { feeds++; return connect(...args) }
      tap.disconnect = (...args) => { feeds--; return disconnect(...args) }
      ctx.createAnalyser = () => {
        analysers++
        const meter = create()
        meter.getFloatTimeDomainData = samples => samples.fill(.5)
        return meter
      }
      const Instance = WebAssembly.Instance
      WebAssembly.Instance = class {
        constructor(...args) {
          if (stage === 'setup') throw new WebAssembly.LinkError('denied scope')
          const { fft } = new Instance(...args).exports
          this.exports = { fft(...values) {
            calls++
            fft(...values)
            throw new WebAssembly.RuntimeError('stopped scope')
          } }
        }
      }
      const windowScope = document.querySelector('spectra-scope')
      const wallpaper = document.createElement('spectra-scope')
      wallpaper.setAttribute('projection', '')
      document.body.append(wallpaper)
      const scopes = [windowScope, wallpaper]
      for (const scope of scopes) {
        await scope.updateComplete
        scope.visible = true
        scope.audio = { state:'running', scopeTap() { opens++; return tap } }
        scope.playing = scope.audible = true
        await scope.updateComplete
        scope.configuration = { ...scope.configuration, view:'Levels' }
        await scope.updateComplete
        for (let i = 0; i < 100; i++) scope.reset()
      }
      WebAssembly.Instance = Instance
      const label = windowScope.shadowRoot.querySelector('.state').textContent
      const stopped = scopes.every(scope => !scope.timer && !scope.reader && !scope.measure && !scope.frame)
      return { feeds, analysers, calls, opens, stopped, label }
    }, stage)
    assert.deepEqual(fault, { feeds:0, analysers:stage === 'setup' ? 0 : 2, calls:stage === 'setup' ? 0 : 1,
      opens:2, stopped:true, label:'Analysis failed' })
  }
  assert.deepEqual(errors,[])
  console.log('Offline pass-through, stereo, levels, loudness, dials, hold, narrow layouts and cleanup passed',checks,widths)
} finally {
  await browser.close()
}
