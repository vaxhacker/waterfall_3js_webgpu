// CHROME_PATH=/usr/bin/chromium node tests/room-wasm-browser.mjs
// Use the production strip installers and their minified worklet text. No
// speakers, live clock, running dev server or prebuilt distribution needed.
import './background.mjs'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { finishAudioRender } from './src/sim/audio-render'
      export { onAudioKernelFailure } from './src/audio/kernel'
      export { studioInsert } from './src/sim/studio-insert'
      export { deviceKeys } from './src/sim/insert-design'
      export { mistbankPresets } from './src/sim/mistbank-design'
      export { dubInsert } from './src/sim/space-insert'
      export { spaceDefaults, spacePresets } from './src/sim/space-design'
    `,
  },
  bundle: true, minify: true, write: false, target: 'es2022', format: 'iife', globalName: 'rooms',
})

// Runs inside the worklet. Count completed calls, not just module transfers
// or allocations. Each processor owns a counter, even on a shared module.
function observe(install, frames, failAt) {
  // The fault follows a completed store in the middle of a quantum.
  // Publish the counter before throwing. The processor must stop here.
  let active
  const api = Object.create(WebAssembly)
  api.Instance = class {
    constructor(module, imports) {
      const instance = new WebAssembly.Instance(module, imports)
      this.exports = { ...instance.exports }
      for (const key of ['mistLate', 'spread', 'six']) {
        const render = this.exports[key]
        if (typeof render !== 'function') continue
        this.exports[key] = (...args) => {
          const result = render(...args)
          const sample = ++active.calls[key]
          if (active.trap === key && sample === failAt) {
            active.port.postMessage({ calls: active.calls })
            throw new WebAssembly.RuntimeError(`interrupted ${key}`)
          }
          return result
        }
      }
    }
  }
  install(api, (id, Processor) => {
    registerProcessor(id, class extends Processor {
      calls = { mistLate: 0, spread: 0, six: 0 }
      constructor(options) {
        super(options)
        this.trap = options.processorOptions.testTrap
      }
      process(input, output, parameters) {
        active = this
        const running = super.process(input, output, parameters)
        if (currentFrame + output[0][0].length === frames) this.port.postMessage({ calls: this.calls })
        return running
      }
    })
  })
}

async function render({ rate, preset, phaser, trap, observer }) {
  const { studioInsert, deviceKeys, mistbankPresets, dubInsert, spaceDefaults, spacePresets } = window.rooms
  const frames = 128 * Math.ceil(rate * .75 / 128)
  const boundary = 128 * Math.floor(rate * .25 / 128), failAt = boundary + 67
  const ctx = new OfflineAudioContext(8, frames, rate)
  const source = ctx.createBufferSource(), merge = ctx.createChannelMerger(8)
  source.buffer = ctx.createBuffer(2, frames, rate)
  source.buffer.getChannelData(0)[0] = .6
  source.buffer.getChannelData(1)[111] = -.4
  // A dry bypass, retained prefix or restarted node would leak impulses.
  source.buffer.getChannelData(0)[boundary + 8] = .4
  source.buffer.getChannelData(1)[frames / 2] = .3
  merge.connect(ctx.destination)

  // Preserve the production module's closure, including all serialized
  // helpers. The observer changes only the two globals supplied to it.
  const add = ctx.audioWorklet.addModule.bind(ctx.audioWorklet)
  ctx.audioWorklet.addModule = async url => {
    const text = await (await fetch(url)).text()
    const script = `(${observer})((WebAssembly, registerProcessor) => {${text}\n}, ${frames}, ${failAt})`
    return add(`data:text/javascript;charset=utf-8,${encodeURIComponent(script)}`)
  }

  const Original = window.AudioWorkletNode
  const attempts = [], reports = [], units = [], errors = []
  const diagnostics = []
  const unsubscribe = window.rooms.onAudioKernelFailure(error => diagnostics.push(error.message))
  let offset = 0, rejection = ''
  window.AudioWorkletNode = class extends Original {
    constructor(context, name, options) {
      const hasModule = options.processorOptions.fourierModule instanceof WebAssembly.Module
      attempts.push(hasModule)
      if (offset === 2) throw new DOMException('Refuse the second clone', 'DataCloneError')
      super(context, name, offset === 4
        ? { ...options, processorOptions: { ...options.processorOptions, testTrap: trap } }
        : options)
      this.addEventListener('processorerror', () => errors.push(name))
      const interrupted = offset === 4
      reports.push(new Promise(resolve => {
        let calls
        this.port.addEventListener('message', event => {
          if (event.data.kernelFailure) {
            // Let the production listener run before inspecting host state.
            const fault = event.data.kernelFailure
            setTimeout(() => resolve({ calls, fault }), 0)
          } else if (event.data.calls) {
            event.stopImmediatePropagation()
            calls = event.data.calls
            if (!interrupted) resolve({ calls })
          }
        }, true)
        this.port.start()
      }))
    }
  }
  try {
    // Keep the refused route connected to detect dry substitution. Request
    // a fresh instance explicitly as the last pair and compare it to the
    // healthy peer. The third pair must go silent on a mid-quantum fault.
    for (offset = 0; offset < 8; offset += 2) {
      const split = ctx.createChannelSplitter(2)
      split.connect(merge, 0, offset)
      split.connect(merge, 1, offset + 1)
      let unit
      if (phaser) {
        unit = dubInsert(split)
        unit.update({ ...spaceDefaults, ...spacePresets.SPACEDUB[preset], audioDubMix: 100, audioTempo: 120 }, true)
      } else {
        const strip = studioInsert.MISTBANK('Master', split)
        const ports = deviceKeys('Master')
        const frame = { audioTempo: 120, cubicRoomModulation: true }
        for (const [key, value] of Object.entries(mistbankPresets[preset])) frame[ports[key]] = value
        frame[ports.audioMistMix] = 100
        strip.update(frame, true, 1)
        unit = strip.unit
      }
      units.push(unit)
      source.connect(unit.input)
      if (offset === 2) {
        try { await unit.ready } catch (error) { rejection = error.message }
        if (!rejection || unit.processing || !unit.unavailable || attempts.length !== 2 || !diagnostics.length)
          throw Error(`${preset} failed to reject the refused module cleanly`)
      } else {
        await unit.ready
        if (!unit.processing) throw Error(`${preset} failed to activate`)
      }
    }
    const setupReports = diagnostics.length
    source.start()
    const audio = await ctx.startRendering()
    const observed = await Promise.race([
      Promise.all(reports),
      new Promise((_, reject) => setTimeout(() => reject(Error(`Missing worklet report for ${preset}`)), 5000)),
    ])
    if (diagnostics.length <= setupReports || units[2].processing || !units[2].unavailable)
      throw Error(`${preset} failed to report a stopped worklet`)
    if (!units[0].processing || !units[3].processing) throw Error(`${preset} disabled a healthy peer`)
    let rejectedExport = false
    try { await window.rooms.finishAudioRender(ctx) } catch (error) {
      rejectedExport = error.message.includes(phaser ? 'SPACEDUB' : 'MISTBANK')
    }
    if (!rejectedExport) throw Error('Released a partial export from ' + preset)
    const peaks = [0, 0], after = [0, 0]
    for (const channel of [0, 1]) {
      const healthy = audio.getChannelData(channel), refused = audio.getChannelData(channel + 2)
      const stopped = audio.getChannelData(channel + 4), retry = audio.getChannelData(channel + 6)
      for (let i = 0; i < frames; i++) {
        if (!Number.isFinite(healthy[i]) || !Object.is(healthy[i], retry[i]) || refused[i] !== 0 ||
          (i < boundary ? !Object.is(healthy[i], stopped[i]) : stopped[i] !== 0)) {
          throw Error(`${preset} ${rate} Hz, channel ${channel}, sample ${i}: ${healthy[i]}, ${refused[i]}, ${stopped[i]}, ${retry[i]}`)
        }
        if (i > 111 && i < boundary) peaks[channel] = Math.max(peaks[channel], Math.abs(healthy[i]))
        if (i > boundary && i !== frames / 2) after[channel] = Math.max(after[channel], Math.abs(healthy[i]))
      }
    }
    return { frames, failAt, attempts, observed, diagnostics, rejection, errors, peaks, after }
  } finally {
    unsubscribe()
    window.AudioWorkletNode = Original
    for (const unit of units) unit.close()
  }
}

const dir = await mkdtemp(join(tmpdir(), 'room-wasm-'))
let browser
try {
  const file = join(dir, 'offline.html')
  await writeFile(file, '<!doctype html><title>Offline Music inserts</title>')
  browser = await launchChrome({
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }),
    headless: true,
    args: ['--mute-audio', '--disable-gpu', '--disable-webgl', '--disable-background-networking'],
  })
  const page = await browser.newPage({ offline: true, serviceWorkers: 'block' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(pathToFileURL(file).href)
  await page.addScriptTag({ content: outputFiles[0].text })
  console.log('Chrome', browser.version())
  for (const rate of [44100, 48000, 96000]) {
    for (const [preset, trap] of [
      ['Piano alcove', 'mistLate'], ['Snare gallery', 'spread'], ['Phaser · Low tide', 'six'],
    ]) {
      const phaser = trap === 'six'
      const result = await page.evaluate(render, { rate, preset, phaser, trap, observer: observe.toString() })
      console.log(JSON.stringify({ rate, preset, trap, ...result }))
      const { frames, failAt, attempts, observed, peaks, after } = result
      assert.deepEqual(result.errors, [])
      assert.deepEqual(attempts, [true, true, true, true])
      const healthy = phaser ? { mistLate: 0, spread: 0, six: frames } : { mistLate: frames, spread: frames, six: 0 }
      assert.deepEqual(observed.map(report => report.calls), [
        healthy,
        phaser ? { mistLate: 0, spread: 0, six: failAt }
          : { mistLate: failAt, spread: trap === 'spread' ? failAt : failAt - 1, six: 0 },
        healthy,
      ])
      assert.ok(observed[1].fault)
      assert.ok([...peaks, ...after].every(peak => peak > 1e-7))
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await rm(dir, { recursive: true, force: true })
}
