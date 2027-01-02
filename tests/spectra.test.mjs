import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export * from './src/sim/spectra'
      export { stereoLines } from './src/audio/spectrum'
      export { amplitudeDb, powerDb, dbAmplitude } from './src/audio/decibels'
      export { formatDb } from './src/ui/level-reading'
      export { SpectraPlot } from './src/ui/spectra-plot'
      export { palettes, spectrumInk } from './src/ui/spectrum-ink'
    `,
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
})
const { stereoLines, amplitudeDb, powerDb, dbAmplitude, formatDb, bands, hzAt, hzPosition, intensity, maxHistory, seconds,
  openSpectra, SpectraHistory, stereoStats, SpectraPlot, palettes, spectrumInk } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

test('production spectra always use internal DSP on PCM samples', () => {
  const offenders = []
  for (const file of readdirSync('src', { recursive: true })) {
    if (!/\.[cm]?[jt]sx?$/.test(file)) continue
    if (/\bget(?:Float|Byte)FrequencyData\b/.test(readFileSync('src/' + file, 'utf8'))) offenders.push(file)
  }
  assert.deepEqual(offenders, [], 'Use stereoLines on PCM so peak, RMS and FFT describe the same signal')
})

test('gain, power, full scale and silence keep their reference across the UI', () => {
  for (const db of [-144, -96, -80, -24, -6, 0, .04, 6, 24]) {
    const ratio = 10 ** (db / 20)
    assert.ok(Math.abs(dbAmplitude(db) - ratio) < 1e-12)
    assert.ok(Math.abs(amplitudeDb(ratio) - db) < 1e-10)
    assert.ok(Math.abs(powerDb(ratio * ratio) - db) < 1e-10)
  }
  assert.equal(formatDb(amplitudeDb(0)), '−∞')
  assert.equal(formatDb(powerDb(0)), '−∞')
  assert.equal(formatDb(undefined), '—')
  assert.equal(formatDb(NaN), '—')
  assert.equal(formatDb(-.004), '0.0')
  assert.equal(formatDb(amplitudeDb(2)), '6.0')
})

test('internal stereo FFT reports unclipped dBFS on the very first frame', () => {
  assert.throws(() => stereoLines(513), RangeError)
  for (const size of [512, 2048, 8192, 32768]) {
    const fft = stereoLines(size)
    const zero = new Float32Array(size)
    const tone = (bin, gain, phase) => Float32Array.from(zero, (_, i) =>
      gain * Math.cos(2 * Math.PI * bin * i / size + phase))
    const close = (db, expected) => assert.ok(Math.abs(db - expected) < .0001, [size, db, expected].join(' '))
    const a = tone(16, .5, .83), b = tone(33, .25, -.2)
    const saved = a.slice()
    fft.read(a, b)
    close(fft.left[16], -6.020599913)
    close(fft.right[33], -12.041199827)
    assert.ok(fft.left[33] < -140 && fft.right[16] < -140)
    assert.deepEqual(a, saved)
    fft.read(tone(16, 1e-6, .12), tone(16, 2, 1.4))
    close(fft.left[16], -120)
    close(fft.right[16], 6.020599913)
    fft.read(a, a.map(x => -x))
    close(fft.left[16], -6.020599913)
    close(fft.right[16], -6.020599913)
    fft.read(tone(0, .5, 0), tone(size / 2, .25, 0))
    close(fft.left[0], -6.020599913)
    close(fft.right[size / 2], -12.041199827)
    fft.read(a, zero)
    assert.ok(fft.right.every(x => x === -Infinity))
    fft.read(zero, zero)
    assert.ok(fft.left.every(x => x === -Infinity) && fft.right.every(x => x === -Infinity))
    fft.read(zero.map(() => NaN), b)
    assert.ok(fft.left.every(x => x === -Infinity))
    close(fft.right[33], -12.041199827)
    assert.throws(() => fft.read(a, b.subarray(1)), RangeError)
  }
})

test('spectrascope keeps isolated, silent and antiphase channels distinct', () => {
  const a = Float32Array.of(1, .5, -.5, .5, -.5)
  const b = a.map(v => -v)
  const empty = new Float32Array(a.length)
  assert.equal(stereoStats(a, a).correlation, 1)
  assert.deepEqual(stereoStats(a, b, 1), { peakL:.5, peakR:.5, peak:.5, rms:.5, midRms:0, sideRms:.5, correlation:-1 })
  assert.equal(stereoStats(a, a, 1).midRms, .5)
  assert.equal(stereoStats(a, a, 1).sideRms, 0)
  assert.equal(stereoStats(a, empty, 1).sideRms, .25)
  assert.equal(stereoStats(a, empty).correlation, undefined)
  assert.equal(stereoStats(empty, empty).rms, 0)
  assert.equal(intensity(-Infinity), 0)
  assert.equal(intensity(4), 1)
  assert.equal(intensity(-48), .5)
  for (const hz of [20, 50, 1000, 2000, 20000]) assert.ok(Math.abs(hzAt(hzPosition(hz)) - hz) < 1e-6)
})

test('spectrascope history follows the audio clock through skipped frames and wraparound', () => {
  const history = new SpectraHistory()
  const levels = stereoStats(Float32Array.of(.5), Float32Array.of(.25))
  const a = new Float32Array(bands), b = new Float32Array(bands).fill(-50)
  assert.ok(history.rows(81, .06).every(row => !row))
  for (let i = 0; i <= 240; i++) {
    a.fill(-i / 10)
    a[1] = -60
    if (i < 185 || i > 216) history.add(i / 20, a, b, levels)
  }
  a.fill(0)
  const frames = history.rows(81, .06)
  assert.equal(frames[0].bins[0], -24)
  assert.equal(frames[0].bins[1], -50)
  assert.equal(frames.at(-1).bins[0], -16)
  assert.equal(frames[0].at - frames.at(-1).at, seconds)
  assert.equal(frames[40], undefined)
})

test('the scope dials rescale existing data and keep the same latest measurement', () => {
  const history = new SpectraHistory()
  const levels = stereoStats(Float32Array.of(.3), Float32Array.of(.1))
  const a = new Float32Array(bands), b = new Float32Array(bands).fill(-Infinity)
  for (let i = 0; i <= 600; i++) history.add(i / 20, a.fill(i - 640), b, levels)
  for (const span of [1, seconds, 9, maxHistory]) {
    const rows = history.rows(81, .066, span)
    assert.ok(rows.every(Boolean))
    assert.equal(rows[0], history.current)
    assert.equal(rows.at(-1).at, 30 - span)
    assert.equal(rows.at(-1).bins[0], -40 - span * 20)
  }
  const peak = history.current.bins[0]
  assert.equal(intensity(peak, 80), .5)
  assert.equal(intensity(peak, 36), 0)
  assert.equal(intensity(-Infinity, 36), 0)
  assert.equal(history.current.bins[0], -40)
})

test('scope history reuses painted rows across moves and gaps, redrawing new samples and dial changes', t => {
  const page = globalThis.document, image = globalThis.ImageData
  t.after(() => {
    if (page) globalThis.document = page
    else delete globalThis.document
    if (image) globalThis.ImageData = image
    else delete globalThis.ImageData
  })
  let output
  globalThis.document = { createElement: () => ({ getContext: () => ({
    putImageData: cells => { output = cells.data },
  }) }) }
  globalThis.ImageData = class {
    constructor(width, height) { this.data = new Uint8ClampedArray(width * height * 4) }
  }
  const plot = new SpectraPlot()
  const bins = Float32Array.from({ length: bands }, (_, i) => i === 0 ? -Infinity : i / 3 - 120)
  let reads = 0
  const row = { at: 1, get bins() { reads++; return bins } }
  function paint(rows, ink = palettes.Glacier, range = 96) {
    reads = 0
    plot.rasterize(rows, ink, range)
    const colors = spectrumInk(ink), expected = new Uint8ClampedArray(81 * bands * 4)
    rows.forEach((sample, y) => {
      if (!sample) return
      for (let x = 0; x < bands; x++) {
        const offset = Math.round(intensity(bins[x], range) * 255) * 4
        expected.set(colors.subarray(offset, offset + 4), (y * bands + x) * 4)
      }
    })
    assert.deepEqual(output, expected)
  }
  paint([row])
  assert.ok(reads > 0)
  paint([undefined, row, row])
  assert.equal(reads, 0)
  paint([row], palettes.Firefall)
  paint([row], palettes.Firefall, 60)
  // The ring reuses a row object for a later reading. A new source can
  // also have the very same audio timestamp with entirely different bins.
  row.at = 14
  bins.fill(-12)
  paint([row], palettes.Firefall, 60)
  bins.fill(-50)
  paint([{ at: row.at, bins }], palettes.Firefall, 60)
})

// Each case gets a cold kernel cache without modifying the process's WebAssembly object.
async function scopeLoader() {
  const bundle = await build({
    entryPoints: ['src/sim/spectra.ts'], bundle: true, write: false, format: 'iife', globalName: 'scope',
  })
  return new Function('WebAssembly', bundle.outputFiles[0].text + '\nreturn scope')
}

test('a refused FFT cannot allocate or attach analysers, even across repeated scope opens', async () => {
  const load = await scopeLoader()
  for (const stage of ['Module', 'Instance']) {
    let attempts = 0, allocations = 0
    const backend = Object.create(WebAssembly)
    backend[stage] = class {
      constructor() { attempts++; throw Error('denied ' + stage) }
    }
    const { openSpectra } = load(backend)
    const allocate = () => { allocations++; return {} }
    const context = { sampleRate: 96000, createGain: allocate, createChannelSplitter: allocate, createAnalyser: allocate }
    const tap = { context, connect: allocate }
    for (let i = 0; i < 200; i++) {
      assert.throws(() => openSpectra(tap), e => (e.cause ?? e).message === 'denied ' + stage)
    }
    assert.equal(attempts, 1)
    assert.equal(allocations, 0)
  }
})

test('a meter wallpaper shares PCM and upgrades to a spectrum once per audio timestamp', async () => {
  const load = await scopeLoader()
  const backend = Object.create(WebAssembly)
  let instances = 0, transforms = 0, reads = 0, feeds = 0, ears = 0, bin = 128
  backend.Instance = class {
    constructor(module, imports) {
      instances++
      const { fft } = new WebAssembly.Instance(module, imports).exports
      this.exports = { fft(...args) { transforms++; return fft(...args) } }
    }
  }
  const { openSpectra } = load(backend)
  const wire = () => ({ connect(node) { return node }, disconnect() {} })
  const context = {
    sampleRate: 48000, currentTime: 0,
    createChannelSplitter: wire, createGain: wire,
    createAnalyser() {
      const gain = ears++ ? -.25 : .5
      return { getFloatTimeDomainData(out) {
        reads++
        for (let i = 0; i < out.length; i++) out[i] = gain * Math.cos(2 * Math.PI * bin * i / out.length)
      } }
    },
  }
  const tap = { context, connect(node) { feeds++; return node }, disconnect() { feeds-- } }
  const desktop = openSpectra(tap, false)
  assert.ok(desktop.read())
  assert.deepEqual([reads, instances, transforms], [2, 0, 0])
  assert.equal(desktop.frame.levels.correlation, -1)
  assert.equal(desktop.frame.history.current.peakL, .5)
  assert.equal(desktop.frame.history.current.peakR, .25)
  assert.equal(desktop.frame.strongest, 0)

  // The projection alone can complete its last sample without recapturing it.
  const first = desktop.frame.history.current
  assert.ok(desktop.read(true))
  assert.equal(desktop.frame.history.current, first)
  assert.equal(desktop.frame.strongest, 750)
  assert.deepEqual([reads, instances, transforms], [2, 1, 1])

  const window = openSpectra(tap)
  context.currentTime = .05
  assert.ok(desktop.read(false))
  const row = desktop.frame.history.current
  assert.deepEqual([reads, transforms], [4, 1])
  assert.ok(window.read())
  assert.equal(window.frame.strongest, 750)
  assert.deepEqual([reads, transforms], [4, 2])
  assert.ok(desktop.read(true))
  assert.equal(desktop.frame.history.current, row)
  assert.deepEqual(row.bins, window.frame.history.current.bins)
  assert.equal(desktop.read(true), false)
  assert.deepEqual([reads, transforms], [4, 2])

  // Reverse the order. A levels-only projection must clear its own stale
  // frequency data even when the window already measured the new tone.
  context.currentTime = .1
  bin = 256
  assert.ok(window.read())
  assert.equal(window.frame.strongest, 1500)
  assert.ok(desktop.read(false))
  assert.equal(desktop.frame.strongest, 0)
  assert.ok(desktop.frame.history.current.bins.every(db => db === -Infinity))
  assert.equal(desktop.frame.history.rows(2, .001, .05)[0].peakL, .5)
  assert.deepEqual([reads, transforms], [6, 3])
  const held = window.frame.history.current
  const retained = held.bins.slice()
  context.currentTime = .15
  bin = 128
  assert.ok(desktop.read(true))
  assert.equal(desktop.frame.strongest, 750)
  assert.equal(window.frame.history.current, held)
  assert.deepEqual(held.bins, retained)
  assert.equal(window.frame.strongest, 1500)
  const rows = desktop.frame.history.rows(3, .001, .1)
  assert.equal(rows[1], undefined)
  assert.equal(rows[2], row)
  assert.deepEqual([reads, transforms], [8, 4])
  desktop.close()
  assert.equal(feeds, 1)
  window.close()
  assert.equal(feeds, 0)
})

test('a meter-only scope can keep its tap when a second reader cannot prepare an FFT', async () => {
  const load = await scopeLoader()
  const backend = Object.create(WebAssembly)
  let attempts = 0, feeds = 0
  backend.Module = class {
    constructor() { attempts++; throw Error('denied FFT') }
  }
  const { openSpectra } = load(backend)
  const wire = () => ({ connect(node) { return node }, disconnect() {} })
  const context = {
    sampleRate: 48000, currentTime: 0,
    createGain: wire, createChannelSplitter: wire,
    createAnalyser: () => ({ getFloatTimeDomainData(out) { out.fill(.25) } }),
  }
  const tap = { context, connect(node) { feeds++; return node }, disconnect() { feeds-- } }
  const desktop = openSpectra(tap, false)
  assert.ok(desktop.read())
  assert.equal(attempts, 0)
  assert.throws(() => openSpectra(tap), e => (e.cause ?? e).message === 'denied FFT')
  assert.throws(() => desktop.read(true), e => (e.cause ?? e).message === 'denied FFT')
  assert.equal(attempts, 1)
  assert.equal(feeds, 1)
  context.currentTime += .05
  assert.ok(desktop.read())
  assert.equal(desktop.frame.levels.peak, .25)
  desktop.close()
  assert.equal(feeds, 0)
})

test('a refused second ear or tap leaves no live feed and returns analysers to the pool', () => {
  let meters = 0, feeds = 0, links = 0, refuse = true
  const context = {
    sampleRate: 48000, currentTime: 0,
    createGain: () => ({ connect() {}, disconnect() {} }),
    createChannelSplitter: () => ({ connect() { links++ }, disconnect() { links = 0 } }),
    createAnalyser() {
      if (++meters === 2) throw Error('second ear')
      return {}
    },
  }
  const tap = {
    context,
    connect() {
      if (refuse) throw Error('tap refused')
      feeds++
    },
    disconnect() { feeds-- },
  }
  assert.throws(() => openSpectra(tap), /second ear/)
  assert.deepEqual([meters, feeds, links], [2, 0, 0])
  assert.throws(() => openSpectra(tap), /tap refused/)
  assert.deepEqual([meters, feeds, links], [3, 0, 0])
  refuse = false
  const reader = openSpectra(tap)
  assert.deepEqual([meters, feeds, links], [3, 1, 2])
  reader.close()
  assert.deepEqual([meters, feeds, links], [3, 0, 0])
})

test('two scopes share a stereo analysis at one audio time and keep independent holds', () => {
  let feeds = 0, reads = 0, meters = 0, value = .5
  const wire = () => ({ connect(node) { return node }, disconnect() {} })
  const context = {
    sampleRate: 48000, currentTime: 0,
    createChannelSplitter: wire, createGain: wire,
    createAnalyser() {
      const side = meters++ % 2 ? -1 : 1
      return { getFloatTimeDomainData(out) { reads++; out.fill(value * side) } }
    },
  }
  const tap = { context, connect(node) { feeds++; return node }, disconnect() { feeds-- } }
  for (const reverse of [false, true]) {
    value = .5
    const window = openSpectra(tap), desktop = openSpectra(tap)
    const [held, live] = reverse ? [desktop, window] : [window, desktop]
    assert.equal(meters, 2)
    assert.equal(feeds, 1)
    const before = reads
    assert.ok(held.read())
    const original = held.frame.left[0]
    assert.equal(Math.abs(original), .5)
    held.frame.left[0] = -1
    held.frame.levels.peak = 7
    assert.ok(live.read())
    assert.equal(live.frame.left[0], original)
    assert.equal(live.frame.levels.peak, .5)
    held.frame.left[0] = original
    assert.equal(reads, before + 2)
    assert.equal(live.read(), false)
    assert.deepEqual(held.frame.left, live.frame.left)
    assert.notEqual(held.frame.left, live.frame.left)
    assert.equal(held.frame.levels.correlation, -1)
    const first = held.frame.history.current.at
    value = .125
    context.currentTime += .05
    assert.ok(live.read())
    assert.equal(live.frame.levels.peak, .125)
    assert.equal(Math.abs(held.frame.left[0]), .5)
    assert.equal(held.frame.history.current.at, first)
    held.close()
    held.close()
    assert.equal(feeds, 1)
    context.currentTime += .05
    assert.equal(held.read(), false)
    assert.ok(live.read())
    live.close()
    assert.equal(feeds, 0)
  }
})
