// From the repository root, node tools/mixer-wasm/bench.mjs [--check | --port | [--fused] [--steady]].
// WABT, the locked dev dependencies and Chromium are development tools only.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { build } from 'esbuild'
import { deskAlias } from '../../tests/midi/desk-alias.mjs'
import { launchChrome } from '../../tests/launch-chrome.mjs'

const args = process.argv.slice(2)
const checkOnly = args.includes('--check'), portOnly = args.includes('--port')
if (args.some(arg => !['--check', '--port', '--fused', '--steady'].includes(arg)) ||
    new Set(args).size !== args.length || ((checkOnly || portOnly) && args.length !== 1))
  throw Error('Expected --check, --port or optional --fused and --steady')
const base = 'examples/mixer/waterfallmusic/'
const processor = readFileSync(base + 'four-worklet.ts', 'utf8')
const { outputFiles } = await build({
  stdin: {
    contents: processor + '\nimport { registerBenchmark } from "./tools/mixer-wasm/processor.mjs"\nregisterBenchmark(TapeProcessor)',
    loader: 'ts', resolveDir: resolve('.'),
  },
  alias: deskAlias,
  bundle: true, write: false, format: 'esm', target: 'es2022',
})
const peak = readFileSync(base + 'four-engine.ts', 'utf8').match(/const peakBytes\s*=\s*'([^']+)'/)[1]
const dir = mkdtempSync(join(tmpdir(), 'four-sends-'))
let bytes
try {
  const out = join(dir, 'four-sends.wasm')
  execFileSync(process.env.WAT2WASM || 'wat2wasm', ['tools/mixer-wasm/four-sends.wat', '-o', out])
  bytes = readFileSync(out)
} finally {
  rmSync(dir, { recursive: true, force: true })
}
if (!WebAssembly.validate(bytes)) throw Error('Invalid send kernel or unavailable SIMD support')

async function measure({ vintage, peak, sends, source, checkOnly, portOnly, candidate, steady }) {
  const compile = s => WebAssembly.compile(Uint8Array.from(atob(s), c => c.charCodeAt(0)))
  const [peakModule, program] = await Promise.all([compile(peak), compile(sends)])
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
  const reports = []
  function noise(j, n) {
    let seed = 123 * (j + 1)
    const out = new Float32Array(n)
    for (let i = 127; i < n; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      out[i] = (seed / 4294967296 - .5) * .11
    }
    return out
  }
  function score(sound, check) {
    // The head movement and cassette changes are for correctness only.
    const edits = Array.from({ length: check ? 768 : 256 }, (_, i) => {
      const step = i % 256
      if (step < 64 && step !== 24 || step >= 196) return null
      const index = (step >> 2) % 4, a = step % 2 ? .01 : .91
      const settings = { level: (step * 23 % 137) / 137, pan: 2 * (step * 7 % 139) / 139 - 1,
        a, b: 1 - a, mute: step === 80 }
      return { strip: { index, settings } }
    })
    if (check) {
      edits[219] = { run: false, seek: 0 }
      edits[220] = { data: sound.map(s => new Float32Array(s.length)), run: true }
      edits[348] = { data: sound, run: true }
      edits[480] = { run: false, seek: .5 }
      const cfg = { mods: true, od: false, grind: 30, delay: [0, 0, -30, 0, 0], speed: 1, hand: null,
        tension: 1, solo: 0, motor: false, sag: .58, selector: false, rate: 4, rep: false,
        repeat: 120, sub: false, ladder: false, freq: .3, res: .3 }
      edits[486] = { cfg, scrub: { lane: 2, from: 0 } }
      edits[487] = { cfg: { ...cfg, delay: [0, 0, 0, 0, 0] } }
      edits[500] = { run: true }
      const held = { ...cfg, delay: [0, 0, 0, 0, 0], rep: true, repeat: 40 }
      const master = (level, pan) => ({ strip: { index: 6, settings: { level, pan, a: 0, b: 0, mute: false } } })
      edits[510] = { cfg: held }
      edits[528] = master(.06, -.8)
      edits[544] = master(0, 0)
      edits[560] = master(.001, 1)
      edits[576] = master(.87, 0)
      edits[592] = { cfg: { ...held, rep: false } }
    }
    return edits
  }
  function meterValues(meters, check, blocks) {
    // Tape replacement resets the report clock. At 48 kHz it fires every 11 quanta.
    const sections = check ? [220, 348 - 220, blocks - 348] : [blocks]
    const count = sections.reduce((sum, n) => sum + Math.floor(n / 11), 0)
    if (meters.length !== count) throw Error('Expected ' + count + ' meter reports, got ' + meters.length)
    const values = []
    for (const row of meters) {
      if (!row || 'end' in row || 'failure' in row) throw Error('Unexpected tape message')
      values.push(row.turn, row.t, row.v, row.picked, row.tp, row.limit, row.parallel)
      for (const [key, size] of [['lag', 5], ['rms', 2], ['peak', 2], ['bar', 7], ['gr', 7]]) {
        const vector = row[key]
        if (!Array.isArray(vector) || vector.length !== size) throw Error('Invalid meter ' + key)
        values.push(...vector)
      }
    }
    if (!values.every(Number.isFinite)) throw Error('Nonfinite meter value')
    return values
  }
  async function run(kernel, check, live, blocks) {
    const simd = kernel !== 'js', fused = kernel === 'fused'
    const probe = portOnly && live
    const ctx = live
      ? new AudioContext({ sampleRate: 48000, latencyHint: 'interactive', sinkId: { type: 'none' } })
      : new OfflineAudioContext(2, 128 * blocks, 48000)
    let node, timer
    try {
      if (live) {
        await ctx.suspend()
        if (ctx.sinkId?.type !== 'none') throw Error('No virtual sink')
      }
      if (ctx.sampleRate !== 48000) throw Error('Unexpected sample rate')
      await ctx.audioWorklet.addModule(url)
      const sound = Array.from({ length: 4 }, (_, j) => noise(j, (blocks + 2) * 128))
      const options = { peakModule, program: simd ? program : undefined, vintage, blocks, check, fused, steady, probe,
        sound, changes: probe ? [null] : score(sound, check) }
      node = new AudioWorkletNode(ctx, 'four-bench', {
        numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: options,
      })
      const meters = [], responses = []
      let ready = false, pending
      const done = new Promise((resolve, reject) => {
        node.onprocessorerror = () => reject(Error('Processor error'))
        node.port.onmessage = ({ data }) => {
          if (data === 'ready') ready = true
          else if (data.failure) reject(Error(data.failure))
          else if (data.done) resolve(data)
          else if (probe && data.applied) {
            const { applied, target, received, rendered } = data
            if (!pending || applied !== pending.turn || target !== pending.a ||
                !Number.isSafeInteger(received) || received < 0 || !Number.isSafeInteger(rendered) ||
                rendered < received || rendered <= (responses.at(-1)?.rendered ?? -1))
              return reject(Error('Wrong port response'))
            responses.push({ applied, target, received, rendered, postedFrame: pending.frame,
              roundTripMs: performance.now() - pending.start })
            pending = undefined
          } else {
            meters.push(data)
            // Pace isolated gestures by audio reports. No queued commands
            // to hide a later edit, even under a slow virtual output.
            if (probe && !pending && meters.length % 4 === 0 && responses.length < 30) {
              const turn = responses.length + 1, a = turn % 2 ? .91 : .01
              const settings = { level: .88, pan: -.56, a, b: 0, mute: false }
              pending = { turn, a, frame: Math.round(ctx.currentTime * ctx.sampleRate), start: performance.now() }
              node.port.postMessage({ turn, strip: { index: 0, settings } })
            }
          }
        }
      })
      node.connect(ctx.destination)
      function counters() {
        const stats = ctx.playbackStats
        if (!stats) return null
        const { underrunEvents: n, underrunDuration: lost, totalDuration: span } = stats
        return Number.isSafeInteger(n) && n >= 0 && Number.isFinite(lost) && lost >= 0 &&
          Number.isFinite(span) && span >= lost ? [n, lost, span] : null
      }
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('Render timed out')), 30000)
      })
      const before = counters(), start = performance.now()
      const render = live ? ctx.resume() : ctx.startRendering()
      const [pcm, final] = await Promise.race([Promise.all([render, done]), timeout])
      const ms = performance.now() - start, after = counters()
      if (!ready || final.frames !== blocks * 128 || final.calls !== (simd ? blocks : 0) || !Number.isFinite(ms) || ms <= 0)
        throw Error('Incomplete processor run')
      const values = meterValues(meters, check, blocks)
      const signal = final.signal
      if (!Array.isArray(signal) || signal.length !== 2 || ![signal[0], signal[1]].every(x => Number.isFinite(x) && x > 0))
        throw Error('Missing stereo signal')
      const row = { kernel, simd, check, live, blocks, ms, calls: final.calls, meterReports: meters.length, signal, blockMs: null }
      if (probe) {
        if (pending || responses.length !== 30 || responses.some(r => !Number.isFinite(r.roundTripMs) || r.roundTripMs < 0 ||
            !Number.isSafeInteger(r.postedFrame) || r.postedFrame < 0))
          throw Error('Missing port measurements')
        row.responses = responses
      }
      if (fused) {
        if (!Number.isSafeInteger(final.steady) || final.steady <= 0 ||
            (check || !steady ? final.steady >= blocks : final.steady !== blocks))
          throw Error('Incomplete SIMD branch coverage')
        row.steadyBlocks = final.steady
        row.movingBlocks = blocks - final.steady
      }
      if (live) row.playback = null
      if (live && before && after) {
        const coverage = (after[2] - before[2]) * 1000
        const lossMs = (after[1] - before[1]) * 1000
        const events = after[0] - before[0]
        row.playback = coverage >= ms * .8 && coverage <= ms * 1.2 && Number.isSafeInteger(events) &&
          events >= 0 && lossMs >= 0 && lossMs <= Math.min(ms, coverage) ? { events, lossMs, coverage } : null
      }
      if (final.times instanceof Float64Array && final.times.length === blocks &&
          final.times.every(x => Number.isFinite(x) && x >= 0) && final.times.subarray(64).some(x => x > 0)) {
        const xs = final.times.slice(64).sort()
        row.blockMs = [.5, .95, .99, 1].map(p => xs[Math.ceil(xs.length * p) - 1])
      }
      reports.push(row)
      return { pcm, meters: values, sums: final.sums, glides: final.glides }
    } finally {
      clearTimeout(timer)
      node?.disconnect()
      node?.port.close()
      if (live) await ctx.close()
    }
  }
  function same(x, y, name) {
    if (!x.length || x.length !== y.length) throw Error(name + ' length')
    for (let i = 0; i < x.length; i++) {
      if (!Number.isFinite(x[i]) || !Object.is(x[i], y[i])) throw Error(name + ' mismatch at ' + i)
    }
    return x.length
  }
  try {
    const ref = await run('js', true, false, 768)
    const comparisons = []
    for (const kernel of ['strip', 'fused']) {
      const test = await run(kernel, true, false, 768)
      const sums = same(ref.sums, test.sums, kernel + ' Send A/B or Dry')
      const glides = same(ref.glides, test.glides, kernel + ' Glide')
      let samples = 0
      for (const ear of [0, 1]) {
        const x = ref.pcm.getChannelData(ear)
        if (!x.some(v => v !== 0)) throw Error('Silent output')
        samples += same(x, test.pcm.getChannelData(ear), kernel + ' PCM ear ' + ear)
      }
      const meterFields = same(ref.meters, test.meters, kernel + ' Meter')
      comparisons.push({ kernel, sums, glides, samples, meterFields })
    }
    if (portOnly) {
      for (const kernel of (vintage ? ['fused', 'strip', 'js'] : ['js', 'strip', 'fused']))
        await run(kernel, false, true, 1536)
    } else if (!checkOnly) {
      const order = ['js', candidate, candidate, 'js']
      for (const kernel of [...order, ...order]) await run(kernel, false, false, 1536)
      for (const kernel of (vintage ? [candidate, 'js'] : ['js', candidate])) await run(kernel, false, true, 1536)
    }
    return { vintage, comparisons, reports }
  } finally {
    URL.revokeObjectURL(url)
  }
}

const browser = await launchChrome({
  executablePath: process.env.CHROMIUM || undefined, headless: true,
  args: ['--mute-audio', '--disable-gpu', '--disable-webgl', '--autoplay-policy=no-user-gesture-required'],
})
try {
  const page = await browser.newPage({ offline: true })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('http://127.0.0.1/', route => route.fulfill({ contentType: 'text/html', body: '<title>Four</title>' }))
  await page.goto('http://127.0.0.1/')
  const runs = []
  const candidate = args.includes('--fused') ? 'fused' : 'strip', steady = args.includes('--steady')
  for (const vintage of [false, true]) {
    runs.push(await page.evaluate(measure, {
      vintage, peak, sends: bytes.toString('base64'), source: outputFiles[0].text, checkOnly, portOnly, candidate, steady,
    }))
  }
  if (errors.length) throw Error(errors.join('\n'))
  const profile = checkOnly ? 'check' : portOnly ? 'port' : steady ? 'fixed sends' : 'moving sends'
  console.log(JSON.stringify({ browser: browser.version(), bytes: bytes.length, profile, candidate: checkOnly || portOnly ? null : candidate, runs }, null, 2))
  if (runs.some(run => run.reports.some(row => row.live && (!row.playback || row.playback.events || row.playback.lossMs))))
    throw Error('Missing playback coverage, underruns or audio loss')
} finally {
  await browser.close()
}
