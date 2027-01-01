// Run with --software for a muted smoke test, or --device on an idle
// machine for output statistics. Both routes send silence to the speakers.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'

// Playwright runs this function in an isolated page. Use the same rate,
// latency hint and startup watchdog as the application. Neither the CLI
// nor a preset gets to choose a different sample rate for a faster result.
async function measure({ bundle, engine, durationMs, device }) {
  const { playbackContext, playbackStats, startOutput, createEqualizer, bands, outputEQDefaults } =
    await import(bundle)
  const ctx = playbackContext()
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
  const eq = createEqualizer(ctx, 'audio')
  const source = ctx.createBufferSource()
  let probe
  const mute = ctx.createGain()
  mute.gain.value = 0
  try {
    // A polled peak meter can skip a whole missing block. Observe every
    // render quantum upstream of mute instead. The two tones have different
    // zero-crossing rates so duplicating or swapping a lane also fails.
    const url = URL.createObjectURL(new Blob([`
      class Probe extends AudioWorkletProcessor {
        constructor() {
          super()
          this.last = [0, 0]
          this.reset()
          this.port.onmessage = () => {
            this.port.postMessage({ frames: this.frames, bad: this.bad, crossings: this.crossings, sums: this.sums })
            this.reset()
          }
        }
        reset() {
          this.frames = this.bad = 0
          this.crossings = [0, 0]
          this.sums = [0, 0]
        }
        process(inputs, outputs) {
          const channels = inputs[0]
          this.frames += outputs[0][0].length
          for (let i = 0; i < 2; i++) {
            const pcm = channels[i]
            if (!pcm) { this.bad++; continue }
            let energy = 0, last = this.last[i]
            for (let j = 0; j < pcm.length; j++) {
              if (last < 0 && pcm[j] >= 0) this.crossings[i]++
              last = pcm[j]
              energy += last * last
            }
            this.sums[i] += energy
            this.last[i] = last
            if (!Number.isFinite(energy) || energy < 1e-10) this.bad++
          }
          // Output buffers start at zero. Never copy the test tones out.
          return true
        }
      }
      registerProcessor('delivery-probe', Probe)
    `], { type: 'text/javascript' }))
    try { await ctx.audioWorklet.addModule(url) } finally { URL.revokeObjectURL(url) }
    probe = new AudioWorkletNode(ctx, 'delivery-probe')
    eq.output.connect(probe).connect(mute).connect(ctx.destination)
    const snapshot = () => new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error('Stalled audio probe')), 3000)
      probe.port.onmessage = ({ data }) => { clearTimeout(timeout); resolve(data) }
      probe.port.postMessage('read')
    })

    // Two independent periodic probes let a missing channel fail the test.
    // A whole second at integral frequencies loops without a boundary click.
    source.buffer = ctx.createBuffer(2, ctx.sampleRate, ctx.sampleRate)
    for (const [ear, hz] of [331, 521].entries()) {
      const pcm = source.buffer.getChannelData(ear)
      for (let i = 0; i < pcm.length; i++) pcm[i] = .05 * Math.sin(2 * Math.PI * hz * i / ctx.sampleRate)
    }
    source.loop = true
    source.connect(eq.input)
    source.start()

    // Bypass still accepts the same stream of edits. That gives a control
    // for scheduling and metering overhead on this particular machine.
    const patch = { ...outputEQDefaults, audioEqEngine: engine, audioEqBypass: +!engine,
      audioEqMode: 2, audioEqOversample: 1 }
    for (const lane of ['', 'Side']) {
      for (const [i, { id }] of bands.entries()) {
        const key = 'audioEq' + lane + id
        patch[key + 'On'] = 1
        patch[key + 'Gain'] = (i % 2 ? -2 : 2) * (lane ? -1 : 1)
      }
    }
    eq.update(patch)
    await eq.ready
    // Failure to install the module silently falls back to native filters
    // during normal playback. Record that distinctly in the benchmark.
    let recursiveNodes = 0
    const create = ctx.createIIRFilter.bind(ctx)
    ctx.createIIRFilter = (...args) => { recursiveNodes++; return create(...args) }
    await startOutput(ctx, AbortSignal.timeout(5000))
    if (ctx.state !== 'running') throw Error('Audio startup failed or timed out')
    if (!!engine !== eq.processing) throw Error('Unexpected EQ bypass state')
    // Prime both convolution tails and the first scheduled kernel handoff.
    // Count steady-state cost separately from one-time module installation.
    patch.audioEqCHz++
    eq.update(patch)
    await wait(Math.max(600, 1000 * eq.seconds + 300))

    function counters() {
      if (!device) return
      const stats = playbackStats(ctx)
      if (stats) return { ...stats, elapsed: ctx.playbackStats.totalDuration }
    }
    await snapshot()
    const before = counters()
    const start = ctx.currentTime, wall = performance.now()
    const editMs = [], intervalMs = []
    let previous = wall
    do {
      await wait(16)
      const t = performance.now()
      intervalMs.push(t - previous)
      previous = t
      // Two curves move simultaneously. Coalescing can make the direct
      // update cheap while kernel creation runs later in an audio marker
      // callback. Measure gaps between UI ticks as well as update cost.
      const sweep = Math.sin((t - wall) * .005)
      patch.audioEqCHz = Math.round(740 + 350 * sweep)
      patch.audioEqSideDHz = Math.round(2350 - 700 * sweep)
      const at = performance.now()
      eq.update(patch)
      editMs.push(performance.now() - at)
    } while (performance.now() - wall < durationMs)

    const wallMs = performance.now() - wall
    const seconds = ctx.currentTime - start
    const after = counters()
    const measured = await snapshot()
    // Requested edits may coalesce. Prove a final audible edit has landed
    // by measuring the two settled levels, outside the profiling interval.
    async function settled(trim) {
      patch.audioEqTrim = trim
      eq.update(patch)
      await wait(550 + 2000 * eq.seconds)
      await snapshot()
      await wait(250)
      const { frames, sums } = await snapshot()
      return sums.map(sum => sum / frames)
    }
    const reference = await settled(0)
    const changed = await settled(-6)
    const changeDb = changed.map((power, i) => 10 * Math.log10(power / reference[i]))
    // A frozen counter can read as zero even with a stalled audio device.
    // Never infer hardware delivery from a browser timer or a moving graph.
    const coverage = before && after ? after.elapsed - before.elapsed : 0
    const valid = Number.isFinite(coverage) && before && after && coverage >= .8 * wallMs / 1000 &&
      after.underrunEvents >= before.underrunEvents && after.underrunDuration >= before.underrunDuration
    const p95 = values => values.sort((a, b) => a - b)[Math.ceil(values.length * .95) - 1]
    return {
      path: device ? 'device' : 'software', mode: engine === 1 ? 'minimum-2x' : engine ? 'max-2x' : 'bypass',
      rate: ctx.sampleRate, baseLatency: ctx.baseLatency, eqSeconds: eq.seconds,
      seconds, wallMs, requests: editMs.length, changeDb, badBlocks: measured.bad,
      probeSeconds: measured.frames / ctx.sampleRate,
      toneHz: measured.crossings.map(n => n * ctx.sampleRate / measured.frames),
      recursiveNodesAfterLoad: recursiveNodes,
      p95EditMs: p95(editMs), p95IntervalMs: p95(intervalMs),
      measuredSeconds: coverage || null,
      underruns: valid ? after.underrunEvents - before.underrunEvents : null,
      lostMs: valid ? 1000 * (after.underrunDuration - before.underrunDuration) : null,
    }
  } finally {
    source.disconnect()
    probe?.disconnect()
    eq.disconnect()
    mute.disconnect()
    await ctx.close()
  }
}

// Reuse a secure blank page in a running browser to avoid starting a second
// process. Each case gets its own context so no retiring rack can leak in.
export async function runMasteringDelivery(page, { durationMs = 10000, device = false } = {}) {
  assert.ok(Number.isFinite(durationMs) && durationMs >= 500)
  const { outputFiles } = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      export { playbackContext, playbackStats } from './packages/waterfall-core/src/sim/audio-playback'
      export { startOutput } from './packages/waterfall-core/src/sim/audio-output'
      export { createEqualizer, bands, outputEQDefaults } from './packages/waterfall-core/src/sim/equalizer'
    ` },
    bundle: true, minify: true, write: false, target: 'es2022', format: 'esm',
  })
  const bundle = 'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
  const reports = []
  for (const engine of [0, 1, 4]) {
    const report = await page.evaluate(measure, { bundle, engine, durationMs, device })
    console.log(JSON.stringify(report))
    reports.push(report)
  }
  for (const report of reports) {
    const detail = JSON.stringify(report)
    assert.equal(report.rate, reports[0].rate, detail)
    assert.ok(report.seconds * 1000 >= .8 * report.wallMs && report.requests >= report.wallMs / 100, detail)
    assert.ok(report.probeSeconds * 1000 >= .8 * report.wallMs, detail)
    assert.equal(report.badBlocks, 0, detail)
    assert.ok(report.toneHz.every((hz, i) => Math.abs(hz - [331, 521][i]) < 5), detail)
    const expected = report.mode === 'bypass' ? 0 : -6
    assert.ok(report.changeDb.every(db => Math.abs(db - expected) < .12), detail)
    assert.equal(report.recursiveNodesAfterLoad, 0, detail)
    if (device) {
      assert.notEqual(report.underruns, null, 'Device telemetry unavailable or stalled. ' + detail)
      assert.equal(report.underruns, 0, detail)
      assert.equal(report.lostMs, 0, detail)
    }
  }
  if (!device) console.log('Software graph only. Device delivery was not tested.')
  return reports
}

async function main() {
  const device = process.argv.includes('--device')
  if (device === process.argv.includes('--software')) throw Error('Choose --software or --device.')
  await import('./background.mjs')
  const args = ['--disable-gpu', '--autoplay-policy=no-user-gesture-required']
  if (!device) args.push('--mute-audio', '--disable-audio-output')
  // Headless mode normally mutes output at the browser level. In the
  // opt-in device run leave that path open. The final gain stays at zero.
  const browser = await launchChrome({
    channel: 'chrome', headless: true, args, ignoreDefaultArgs: device ? ['--mute-audio'] : [],
  })
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('https://cascade.test/', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }))
    await page.goto('https://cascade.test/')
    await runMasteringDelivery(page, { device, durationMs: process.argv.includes('--short') ? 1000 : 10000 })
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) await main()
