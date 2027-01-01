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
function observe(install, frames) {
  // Interrupt a private copy after a completed write. The healthy copy
  // must continue using Wasm while the interrupted one keeps its tail.
  const failAt = { mistLate: 4097, spread: 8193, six: 2049 }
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
          if (active.trap && sample === failAt[key]) throw new WebAssembly.RuntimeError(key)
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

async function render({ rate, preset, phaser, observer }) {
  const { studioInsert, deviceKeys, mistbankPresets, dubInsert, spaceDefaults, spacePresets } = window.rooms
  const frames = 128 * Math.ceil(rate * .75 / 128)
  const ctx = new OfflineAudioContext(6, frames, rate)
  const source = ctx.createBufferSource(), merge = ctx.createChannelMerger(6)
  source.buffer = ctx.createBuffer(2, frames, rate)
  source.buffer.getChannelData(0)[0] = .6
  source.buffer.getChannelData(1)[111] = -.4
  source.buffer.getChannelData(1)[frames / 2] = .3
  merge.connect(ctx.destination)

  // Preserve the production module's closure, including all serialized
  // helpers. The observer changes only the two globals supplied to it.
  const add = ctx.audioWorklet.addModule.bind(ctx.audioWorklet)
  ctx.audioWorklet.addModule = async url => {
    const text = await (await fetch(url)).text()
    const script = `(${observer})((WebAssembly, registerProcessor) => {${text}\n}, ${frames})`
    return add(`data:text/javascript;charset=utf-8,${encodeURIComponent(script)}`)
  }

  const Original = window.AudioWorkletNode
  const attempts = [], reports = [], units = [], errors = []
  let offset = 0
  window.AudioWorkletNode = class extends Original {
    constructor(context, name, options) {
      const hasModule = options.processorOptions.fourierModule instanceof WebAssembly.Module
      attempts.push(hasModule)
      if (offset === 2 && hasModule) throw new DOMException('Refuse the second clone', 'DataCloneError')
      super(context, name, offset === 4
        ? { ...options, processorOptions: { ...options.processorOptions, testTrap: true } }
        : options)
      this.addEventListener('processorerror', () => errors.push(name))
      reports.push(new Promise(resolve => {
        this.port.addEventListener('message', event => {
          if (!event.data.calls) return
          event.stopImmediatePropagation() // The strip expects ordinary meter readings only.
          resolve(event.data.calls)
        }, true)
        this.port.start()
      }))
    }
  }
  try {
    // Share the stereo input. Split each response into a separate pair
    // for the normal, rejected-clone and mid-tail trap cases.
    for (offset = 0; offset < 6; offset += 2) {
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
      await unit.ready
      if (!unit.processing) throw Error(`${preset} failed to activate`)
    }
    source.start()
    const audio = await ctx.startRendering()
    const calls = await Promise.race([
      Promise.all(reports),
      new Promise((_, reject) => setTimeout(() => reject(Error(`Missing worklet report for ${preset}`)), 5000)),
    ])
    const peaks = [0, 0]
    for (const channel of [0, 1]) {
      const fast = audio.getChannelData(channel), fallback = audio.getChannelData(channel + 2)
      const recovered = audio.getChannelData(channel + 4)
      for (let i = 0; i < frames; i++) {
        if (!Number.isFinite(fast[i]) || !Object.is(fast[i], fallback[i]) || !Object.is(fast[i], recovered[i]))
          throw Error(`${preset} ${rate} Hz, channel ${channel}, sample ${i}: ${fast[i]} versus ${fallback[i]} and ${recovered[i]}`)
        // Between transients an accidental dry wire must fail.
        if (i > 111 && i < frames / 2) peaks[channel] = Math.max(peaks[channel], Math.abs(fast[i]))
      }
    }
    return { frames, attempts, calls, errors, peaks }
  } finally {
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
    for (const preset of ['Piano alcove', 'Snare gallery', 'Phaser · Low tide']) {
      const phaser = preset.startsWith('Phaser')
      const result = await page.evaluate(render, { rate, preset, phaser, observer: observe.toString() })
      console.log(JSON.stringify({ rate, preset, ...result }))
      const { frames, attempts, calls, peaks } = result
      assert.deepEqual(result.errors, [])
      assert.deepEqual(attempts, [true, true, false, true])
      assert.deepEqual(calls, [
        phaser ? { mistLate: 0, spread: 0, six: frames } : { mistLate: frames, spread: frames, six: 0 },
        { mistLate: 0, spread: 0, six: 0 },
        phaser ? { mistLate: 0, spread: 0, six: 2049 } : { mistLate: 4097, spread: 8193, six: 0 },
      ])
      assert.ok(peaks.every(peak => peak > 1e-7))
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await rm(dir, { recursive: true, force: true })
}
