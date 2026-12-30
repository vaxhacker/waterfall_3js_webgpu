// Muted component and worklet check. Run with node tests/limiter-device.mjs.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'
import { checkDeviceElements } from './device-elements.mjs'
import { launchChrome } from './launch-chrome.mjs'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    import './src/ui/limiter-device'
    import './src/ui/audio-export-dialog'
    import { encodeTake } from './src/sim/audio-export'
    import { pcmSource } from './src/sim/pcm-source'
    import { defaults, palette } from './src/sim/settings'
    import { updateWindowStyle } from './src/ui/window-theme'
    import { masterLimiter, outputGuardCurve } from './src/sim/limiter'
    import { limiterKernel } from './src/sim/limiter-processor'
    const face = document.querySelector('limiter-device')
    window.theme = theme => updateWindowStyle(document.body.style, { ...defaults, ...palette(theme), theme })
    window.theme('Lagoon')
    face.settings = defaults
    face.pins = []
    face.addEventListener('tune', e => face.settings = { ...face.settings, ...e.detail })
    window.convert = async () => {
      const take = [{ at: 48000, left: new Float32Array(48000), right: new Float32Array(48000) }]
      for (let i = 0; i < 48000; i++) take[0].left[i] = Math.sin(i * .15) * .25
      const { file, summary } = await encodeTake(96000, take, { format: 'mp3', kbps: 320 },
        new AbortController().signal, () => {})
      const ctx = new OfflineAudioContext(2, 1, 48000)
      const result = await ctx.decodeAudioData(await file.arrayBuffer())
      return { summary, frames: result.length, active: result.getChannelData(0).some(x => Math.abs(x) > .1) }
    }
    // One over-range impulse per 256 frames, monitor branch muted.
    window.startCapture = async () => {
      const ctx = new AudioContext({ sampleRate: 48000 })
      const src = ctx.createBufferSource(), guard = ctx.createWaveShaper()
      const mute = ctx.createGain()
      mute.gain.value = 0
      guard.curve = outputGuardCurve()
      guard.connect(mute).connect(ctx.destination)
      src.buffer = ctx.createBuffer(2, 256, ctx.sampleRate)
      src.buffer.getChannelData(0)[127] = 1.125
      src.buffer.getChannelData(1)[128] = -.25
      src.loop = true
      const master = ctx.createGain(), capture = pcmSource(master)
      master.connect(guard)
      const stage = masterLimiter(src, master)
      stage.update({ ...defaults, audioLimiterBypass: 1 })
      await ctx.resume()
      src.start()
      face.running = true
      const dialog = document.querySelector('audio-export-dialog')
      dialog.source = capture.port
      dialog.paused = true
      dialog.wake = async () => { dialog.paused = false }
      dialog.show()
      window.stopCapture = async () => {
        src.stop()
        capture.close()
        stage.close()
        await ctx.close()
        face.running = false
        face.audio = undefined
      }
    }
    window.compare = async () => {
      const rate = 48000, length = 8192
      const ctx = new OfflineAudioContext(2, length, rate)
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(2, length, rate)
      const left = src.buffer.getChannelData(0), right = src.buffer.getChannelData(1)
      for (let i = 127; i < length - 1000; i++) {
        left[i] = i % 4 < 2 ? .5 : -.5
        right[i] = -.25 * left[i]
      }
      const settings = face.settings
      const stage = masterLimiter(src, ctx.destination)
      stage.update(settings)
      await stage.ready
      if (stage.meter?.state !== 'active') throw Error('Master worklet failed to start')
      const l = new Float32Array(length), r = new Float32Array(length)
      limiterKernel(rate).process(settings, left, right, l, r)
      src.start()
      const result = await ctx.startRendering()
      const error = (channel, reference) => result.getChannelData(channel)
        .reduce((max, x, i) => Math.max(max, Math.abs(x - reference[i])), 0)
      const stats = { error: Math.max(error(0, l), error(1, r)), onset: l.findIndex(x => x !== 0), peak: Math.max(...l) }
      stage.close()
      return stats
    }
  ` },
  bundle: true, write: false, minify: true, target: 'es2022', plugins: [litStyles],
  loader: { '.webp': 'empty', '.wgsl': 'text', '.bin': 'empty', '.svg': 'text' },
})
await mkdir('.cache', { recursive: true })
const html = resolve('.cache/limiter-test.html')
await writeFile(html, '<!doctype html><meta charset="utf-8"><title>Limiter</title><body style="background:#272a2f"><limiter-device></limiter-device><audio-export-dialog></audio-export-dialog>')
const browser = await launchChrome({ channel: 'chrome', args: ['--mute-audio', '--disable-audio-output', '--disable-gpu', '--disable-background-networking'] })
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 1150 } })
  page.setDefaultTimeout(15000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(pathToFileURL(html).href)
  await page.addScriptTag({ content: outputFiles[0].text })
  const panel = page.locator('limiter-device')
  // The same template serves the Master and the independent Haptics chain.
  // An accidental duplicate Lit binding can shift all later values to a different property.
  for (const local of [false, true, false]) {
    const result = await panel.evaluate(async (device, local) => {
      device.localDials = local
      await device.updateComplete
      const sliders = [...device.shadowRoot.querySelectorAll('flow-slider')]
      await Promise.all(sliders.map(slider => slider.updateComplete))
      return sliders.map(slider => ({
        key: slider.param, direct: slider.direct, value: slider.value,
        expected: device.settings[slider.param], sameSource: slider.sources === device.settings,
        rendered: !!slider.shadowRoot.querySelector('input[type=range]'),
      }))
    }, local)
    assert.ok(result.some(row => row.key === 'audioLimiterGain'))
    for (const row of result) {
      assert.equal(row.direct, local, row.key)
      assert.ok(row.sameSource && row.rendered && Number.isFinite(row.value), row.key)
      assert.equal(row.value, row.expected, row.key)
    }
  }
  const role = (type, name) => panel.getByRole(type, { name, exact: true })
  const select = async (name, label) => {
    const combo = role('combobox', name)
    if (await combo.evaluate(el => el.localName === 'select')) return combo.selectOption({ label })
    await combo.click()
    const option = role('option', label)
    await option.waitFor()
    assert.ok(await option.locator('svg').count(), name)
    if (name === 'Algorithm' && label === 'Studio' && process.argv.includes('--pictures'))
      await page.screenshot({ path: '.cache/limiter-picker.jpg', quality: 88, clip: { x: 8, y: 8, width: 980, height: 640 } })
    await option.click()
  }
  const read = key => panel.evaluate((el, key) => el.settings[key], key)
  const size = width => panel.evaluate((el, width) => { el.style.width = width + 'px' }, width)
  const shot = async name => {
    if (process.argv.includes('--pictures')) await panel.screenshot({ path: '.cache/limiter-' + name + '.jpg', quality: 88 })
  }
  await size(980)
  await shot('classic')
  if (process.argv.includes('--pictures')) {
    await size(390)
    await shot('classic-390')
    await size(980)
  }
  await select('Master limiter preset', 'Clear master')
  assert.equal(await read('audioLimiterOversample'), 3)
  assert.equal(await read('audioLimiterAlgorithm'), 1)
  assert.match(await role('meter', 'Limiter left output').getAttribute('aria-valuetext'), /dBTP/)
  const render = await page.evaluate(() => window.compare())
  assert.equal(render.onset, 127 + 72)
  assert.ok(render.error < 1e-6 && render.peak > .2 && render.peak < .4, JSON.stringify(render))
  await shot('adaptive')
  const algorithm = role('combobox', 'Algorithm')
  await algorithm.click()
  await algorithm.press('ArrowDown')
  await algorithm.press('Escape')
  assert.equal(await read('audioLimiterAlgorithm'), 1)
  await select('Algorithm', 'Punch')
  await role('slider', 'Peak detection').press('ArrowLeft')
  assert.match(await role('slider', 'Peak detection').getAttribute('aria-valuetext'), /4× TP/)
  assert.equal(await read('audioLimiterAlgorithm'), 2)
  assert.equal(await read('audioLimiterOversample'), 2)
  await role('slider', 'Knee').press('ArrowRight')
  await role('slider', 'Hold').press('ArrowLeft')
  assert.equal(await read('audioLimiterKnee'), 2.1)
  assert.equal(await read('audioLimiterHold'), 12.9)
  const button = name => role('button', name).click()
  await button('Store A')
  await select('Algorithm', 'Studio')
  assert.equal(await read('audioLimiterAlgorithm'), 3)
  await select('Envelope', 'First')
  await select('Transient', 'Predict short')
  await select('Voicing', 'Normal')
  for (const [name, key, arrow] of [
    ['Attack', 'Attack', 'ArrowRight'], ['Recovery', 'Recovery', 'ArrowLeft'], ['Leveler', 'Level', 'ArrowLeft'], ['Link', 'Link', 'ArrowLeft'],
    ['Enhance', 'Enhance', 'ArrowRight'], ['Masking', 'Masking', 'ArrowLeft'],
  ]) {
    const previous = await read('audioLimiter' + key)
    await role('slider', name).press(arrow)
    assert.notEqual(await read('audioLimiter' + key), previous)
  }
  await panel.locator('.monitor > summary').click()
  await role('slider', 'Trim').press('ArrowLeft')
  await button('Pre-gain input')
  await button('Match drive')
  await role('slider', 'Peak meter').press('ArrowRight')
  assert.equal(await read('audioLimiterRecon'), 1)
  assert.equal(await read('audioLimiterOversample'), 2)
  assert.match(await role('meter', 'Limiter before gain').getAttribute('aria-valuetext'), /dBFS/)
  await button('Store B')
  await button('Recall A')
  assert.equal(await read('audioLimiterAlgorithm'), 2)
  assert.equal(await read('audioLimiterTrim'), 0)
  assert.equal(await read('audioLimiterRecon'), 0)
  await button('Recall B')
  assert.equal(await read('audioLimiterAlgorithm'), 3)
  assert.equal(await read('audioLimiterTransient'), 1)
  assert.equal(await read('audioLimiterOrder'), 0)
  assert.equal(await read('audioLimiterSafe'), 0)
  assert.equal(await read('audioLimiterAuto'), 1)
  assert.equal(await read('audioLimiterTrim'), -.1)
  await select('Master limiter preset', 'Studio master')
  const studio = await page.evaluate(() => window.compare())
  assert.equal(studio.onset, 127 + 72)
  assert.ok(studio.error < 2e-5 && studio.peak > 0 && studio.peak <= .502, JSON.stringify(studio))
  await panel.getByText('1.5 ms lookahead', { exact: true }).waitFor()
  assert.equal(await panel.locator('audio-export,pcm-master,limiter-calibration').count(), 0)
  await panel.evaluate(async el => {
    el.running = true
    el.audio = { sampleRate: 48000, limiter: {
      state: 'active', meterFactor: 8, input: 1, left: .5, right: .125, reduction: 4,
      levelDb: .25, mainDb: 1, catchLDb: .25, catchRDb: 2, correctionDb: .4,
    } }
    await el.updateComplete
    await el.shadowRoot.querySelector('limiter-gauge').updateComplete
  })
  assert.equal(await role('meter', 'Limiter gain reduction').getAttribute('aria-valuetext'), '4.0 dB')
  assert.equal(await role('meter', 'Limiter left output').getAttribute('aria-valuetext'), '-6.0 dBTP')
  await shot('studio')
  const overflow = []
  const widths = [1100, 900, 771, 770, 640, 535, 534, 490, 489, 390, 354, 353, 320, 288, 270, 242]
  for (const theme of ['Lagoon', 'Windows 3.11', 'Amiga Workbench']) {
    await page.evaluate(theme => window.theme(theme), theme)
    for (const width of widths) {
      await size(width)
      if (theme === 'Lagoon' && (width === 390 || width === 640)) await shot(width)
      const issues = await panel.evaluate(el => [el, ...el.shadowRoot.querySelectorAll(
        '.face,.bank,.dynamics,.modes,.response,.behavior,.device-choice,select,flow-slider,limiter-gauge,parameter-routes,' +
        '.extensions,.studio,.monitor,device-snapshots,.output,.program,.toggle-row,face-picker',
      )].filter(n => n.scrollWidth > n.clientWidth + 1).map(n => [n.className || n.localName, n.scrollWidth, n.clientWidth]))
      if (issues.length) overflow.push([theme, width, issues])
    }
  }
  assert.deepEqual(overflow, [])
  await panel.evaluate(el => { el.running = false; el.audio = undefined })
  await page.evaluate(() => window.theme('Lagoon'))
  await size(980)
  await select('Master limiter preset', 'Peak guard')
  assert.equal(await read('audioLimiterOversample'), 0)
  assert.equal(await read('audioLimiterAlgorithm'), 0)
  assert.equal(await read('audioLimiterHold'), 13)
  assert.equal(await read('audioLimiterKnee'), 0)
  assert.match(await role('meter', 'Limiter left output').getAttribute('aria-valuetext'), /dBFS/)
  // One real pre-guard take should support lossless float export, PCM
  // conversion and a decodable MP3, including the final partial block.
  await page.evaluate(() => window.startCapture())
  const dialog = page.locator('audio-export-dialog')
  const screen = dialog.locator('audio-export')
  const click = name => screen.getByRole('button', { name, exact: true }).click()
  const save = name => screen.getByRole('link', { name: 'Save ' + name, exact: true })
  await screen.getByText('Resume playback to record').waitFor()
  assert.ok(await screen.getByRole('button', { name: 'Record' }).isDisabled())
  await dialog.getByRole('button', { name: 'Resume playback' }).click()
  await click('Record')
  await page.waitForFunction(() => document.querySelector('audio-export-dialog').shadowRoot
    .querySelector('audio-export').take?.frames >= 20480)
  await click('Stop')
  const inspect = async (link, raw) => link.evaluate(async (a, raw) => {
    const wav = new DataView(await (await fetch(a.href)).arrayBuffer())
    const header = raw ? 58 : 44, frame = raw ? 8 : 4
    const value = i => raw ? wav.getFloat32(i, true) : wav.getInt16(i, true)
    let hits = 0, valid = true, prior = -1
    for (let at = header; at + 2 * frame <= wav.byteLength; at += frame) {
      if (!value(at)) continue
      if (value(at) !== (raw ? 1.125 : 32767) || value(at + 1.5 * frame) !== (raw ? -.25 : -8192) ||
        (prior >= 0 && at - prior !== 256 * frame)) valid = false
      hits++
      prior = at
    }
    return { hits, valid, bits: wav.getUint16(34, true), format: wav.getUint16(20, true),
      frames: wav.getUint32(header - 4, true) / frame, length: (wav.byteLength - header) / frame }
  }, raw)
  const raw = await inspect(save('WAV'), true)
  assert.ok(raw.valid && raw.hits >= 79 && raw.format === 3 && raw.bits === 32 && raw.frames === raw.length, JSON.stringify(raw))
  await click('PCM WAV')
  await screen.getByRole('combobox', { name: 'Bit depth' }).selectOption('16')
  await screen.getByRole('combobox', { name: 'Dither' }).selectOption({ label: 'Round only' })
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 740 })
    assert.ok(await screen.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    assert.ok(await dialog.locator('dialog').evaluate(el => el.scrollWidth <= el.clientWidth + 1))
  }
  await page.setViewportSize({ width: 1152, height: 920 })
  await click('Prepare WAV')
  const pcm = await inspect(save('WAV'), false)
  assert.deepEqual(pcm, { ...raw, bits: 16, format: 1 })
  await click('MP3')
  await screen.getByRole('combobox', { name: 'Bitrate' }).selectOption('192')
  await click('Prepare MP3')
  const mp3 = await save('MP3').evaluate(async a => {
    const data = await (await fetch(a.href)).arrayBuffer()
    const bytes = data.byteLength
    const ctx = new OfflineAudioContext(2, 1, 48000)
    const result = await ctx.decodeAudioData(data)
    return { bytes, frames: result.length, channels: result.numberOfChannels,
      audible: [0, 1].every(c => result.getChannelData(c).some(x => Math.abs(x) > .05)) }
  })
  assert.ok(mp3.audible && mp3.channels === 2 && Math.abs(mp3.frames - raw.frames) < 3456 &&
    Math.abs(mp3.bytes - raw.frames / 2) < 1800, JSON.stringify(mp3))
  if (process.argv.includes('--pictures')) await dialog.locator('dialog').screenshot({ path: '.cache/audio-export.jpg', quality: 88 })
  await click('Raw WAV')
  await click('Prepare WAV')
  assert.deepEqual(await inspect(save('WAV'), true), raw)
  await click('Discard take')
  await dialog.getByRole('button', { name: 'Close audio export' }).click()
  await screen.waitFor({ state: 'detached' })
  await dialog.evaluate(el => el.show())
  await screen.getByRole('button', { name: 'Record', exact: true }).waitFor()
  assert.equal(await save('WAV').count(), 0)
  await page.keyboard.press('Escape')
  await screen.waitFor({ state: 'detached' })
  await page.evaluate(() => window.stopCapture())
  const converted = await page.evaluate(() => window.convert())
  assert.match(converted.summary, /320 kbps · 48000 Hz/)
  assert.ok(converted.active && Math.abs(converted.frames - 24000) < 3456, JSON.stringify(converted))
  assert.deepEqual(errors, [])
  await checkDeviceElements(browser)
  console.log('Master limiter, 16 widths, 3 themes, snapshots, metering, presets, worklet, stereo export', { render, studio, raw, pcm, mp3 })
} finally {
  await browser.close()
}
