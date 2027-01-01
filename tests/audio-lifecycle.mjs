import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { followSteadyPlayback, trackGraph } from './playback-soak.mjs'

// Exercise the shipped patch and Web Audio graph in a fresh browser profile.
// Headless Chrome disables timer throttling. Hold interval callbacks back for
// one second while hidden, leaving actual audio processing and events alone.
export function testPlaybackLife(files, duration = 0, reported = 0, steady = '') {
  // Leave ordinary interruption and continuity checks uninstrumented.
  const probe = process.env.WATERFALL_AUDIO_PROBE
  if (probe && !['current', 'interactive', '12ms'].includes(probe)) throw Error('Unknown WATERFALL_AUDIO_PROBE')
  const check = steady ? 'Chrome keeps the master signal and pulse clock running in ' + steady :
    'Chrome keeps Into K-Space sounding through timer throttling and repeated device interruptions'
  test(check, async t => {
    assert.ok(duration === 0 || Number.isInteger(duration) && duration >= 12 && duration <= 7200)
    const { launchChrome } = await import('./launch-chrome.mjs')
    const { outputFiles } = await build({
      stdin: {
        resolveDir: process.cwd(),
        contents: `
          import { prepareOnset, soakPlayback } from './tests/playback-soak.mjs'
          import { FallsAudio } from './packages/waterfall-core/src/sim/sound'
          import { PulseClock } from './packages/waterfall-core/src/sim/pulse-clock'
          import { liveSettings } from './packages/waterfall-core/src/sim/modulation'
          import { preset, presets } from './packages/waterfall-core/src/sim/settings'
          import { riverFlow } from './packages/waterfall-core/src/sim/discharge'
          const named = name => {
            const index = presets.findIndex(scene => scene.name === name)
            if (index < 0) throw Error('Unknown scene for playback check · ' + name)
            return preset(index)
          }
          window.fixture = { prepareOnset, soakPlayback, FallsAudio, PulseClock, liveSettings, named, riverFlow }
        `,
      },
      bundle: true, minify: true, write: false, target: 'es2022',
    })
    const browser = await launchChrome({ channel: 'chrome', headless: true })
    try {
      const page = await browser.newPage()
      if (reported) {
        const cdp = await page.context().newCDPSession(page)
        await cdp.send('Emulation.setHardwareConcurrencyOverride', { hardwareConcurrency: reported })
      }
      const errors = []
      page.on('pageerror', e => errors.push(e.message))
      await page.route('https://cascade.test/**', async route => {
        const file = new URL(route.request().url()).pathname.slice(1)
        if (!file) return route.fulfill({ contentType: 'text/html', body: '<title>Playback</title>' })
        assert.ok(files.includes(file))
        return route.fulfill({ contentType: 'audio/wav', body: await readFile('packages/waterfall-core/public/' + file) })
      })
      await page.goto('https://cascade.test/')
      if (reported) assert.equal(await page.evaluate(() => navigator.hardwareConcurrency), reported)
      await page.addScriptTag({ content: outputFiles[0].text })
      if (duration && !steady) await trackGraph(page)
      const readPlayback = () => page.evaluate(async ({ seconds, steady, probe }) => {
        const { FallsAudio, PulseClock, named, liveSettings, riverFlow } = window.fixture
        const patch = named('Into K-Space')
        const next = named('Broken Orbit Club')
        const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
        const step = PulseClock.prototype.schedule
        // Never retain every note or a retired scene during a long run.
        const tracker = () => ({ steps: new WeakMap(), count: 0, missed: 0 })
        let attacks = tracker()
        let onStartupPulse
        // Preserve straight subdivisions as well as swung notes in the patch.
        PulseClock.prototype.schedule = function (time, horizon, tick, swing, play, straight) {
          step.call(this, time, horizon, tick, swing, pulse => {
            const previous = attacks.steps.get(this)
            if (previous !== undefined && pulse.step > previous + 1) attacks.missed += pulse.step - previous - 1
            attacks.steps.set(this, pulse.step)
            attacks.count++
            onStartupPulse?.(pulse)
            play(pulse)
          }, straight)
        }
        let permissions = 0, contexts = 0, hidden = false
        const request = () => { permissions++; throw Error('Unexpected input request') }
        Object.defineProperty(navigator, 'mediaDevices', { value: { getUserMedia: request, getDisplayMedia: request } })
        Object.defineProperty(document, 'hidden', { get: () => hidden })
        const hide = value => {
          hidden = value
          document.dispatchEvent(new Event('visibilitychange'))
        }
        const interval = window.setInterval
        window.setInterval = (fn, period, ...args) => {
          let last = performance.now()
          return interval(() => {
            const now = performance.now()
            if (hidden && now - last < 1000) return
            last = now
            fn(...args)
          }, period)
        }
        const Native = AudioContext
        const input = new Native()
        await input.suspend()
        // A device above 48 kHz is opened for its rate, then replaced.
        // Keep the rate of that closed context without retaining its graph.
        let retiredRate
        window.AudioContext = class extends Native {
          constructor(options) {
            const hint = probe === 'interactive' ? 'interactive' : probe === '12ms' ? .012 : options?.latencyHint
            super(probe && options?.latencyHint !== undefined ? { ...options, latencyHint: hint } : options)
            this.requested = options?.latencyHint === undefined ? null : hint
            contexts++
            if (contexts === 1 && this.sampleRate > 48000) this.addEventListener('statechange', () => {
              if (this.state === 'closed') retiredRate = this.sampleRate
            })
          }
        }
        const audio = new FallsAudio()
        const wake = () => {
          hide(false)
          window.dispatchEvent(new Event('focus'))
          window.dispatchEvent(new Event('pageshow'))
        }
        wake()
        const dormant = contexts
        const gesture = performance.now()
        await audio.toggle()
        const ready = performance.now()
        const output = audio.output, ctx = output.context
        const begin = probe ? await window.fixture.prepareOnset(output) : undefined
        const prepared = performance.now()
        const capture = audio.capture()
        const analyser = ctx.createAnalyser()
        output.connect(analyser)
        const samples = new Float32Array(analyser.fftSize)
        const peak = () => {
          analyser.getFloatTimeDomainData(samples)
          return Math.max(...samples.map(Math.abs))
        }
        const clock = { value: 0, readTick: audio.readTick }
        const play = (base = patch) => {
          const signalTime = ctx.currentTime
          const time = signalTime * base.timeScale
          const s = liveSettings(base, { signalTime, time }, clock)
          audio.update(riverFlow(s) * (1 - s.freeze / 100), s.frameRadius, false, s, time)
        }
        // A low count with no skipped steps can also mean the device clock
        // barely advanced. Record both clocks and the gaps at either end.
        const began = performance.now(), audioBegan = ctx.currentTime
        const startup = {}
        let lastPulse = began, longestGap = 0
        const mark = () => ({
          wallMs: Math.round(performance.now() - began), audioMs: Math.round((ctx.currentTime - audioBegan) * 1000),
          pulses: attacks.count,
        })
        onStartupPulse = pulse => {
          const now = performance.now()
          startup.first ??= mark()
          if (probe) startup.scheduledSeconds ??= pulse.swung
          longestGap = Math.max(longestGap, now - lastPulse)
          lastPulse = now
        }
        const onset = begin?.()
        play()
        if (onset) startup.probe = {
          gestureMs: gesture, activationMs: ready - gesture, setupMs: prepared - ready,
          requested: ctx.requested, ...audio.timing,
        }
        await wait(350)
        const initial = peak()
        startup.hide = mark()
        hide(true)
        await wait(2300)
        const background = peak()
        startup.wake = mark()
        wake()
        await wait(150)
        onStartupPulse = undefined
        startup.end = mark()
        startup.tailMs = Math.round(performance.now() - lastPulse)
        startup.maxGapMs = Math.max(Math.round(longestGap), startup.tailMs)
        if (onset) Object.assign(startup.probe, await onset)
        const { missed, count } = attacks
        const interruptions = []
        for (let i = 0; i < 4; i++) {
          if (i === 1) {
            audio.transition(patch, { target: next, mode: 'Bitshift', progress: 0.55, incoming: true, complete: false })
            play(next)
          }
          if (i === 2) {
            audio.transition(patch, { target: next, mode: 'Bitshift', progress: 1, incoming: true, complete: true })
            play(next)
          }
          if (i === 3) {
            audio.jump(next, patch)
            play()
          }
          if (i % 2) hide(true)
          await ctx.suspend()
          const start = ctx.currentTime
          if (i % 2) wake()
          await wait(350)
          interruptions.push({ state: audio.state, seconds: ctx.currentTime - start, peak: peak() })
          if (ctx.state === 'suspended') await ctx.resume()
        }
        const stable = output === audio.output && capture.track.readyState === 'live'
        // Isolate the long listening interval from the interruption test.
        // Do not force collections or tear down the deck once it starts.
        const listen = steady && steady !== 'Into K-Space' ? named(steady) : patch
        if (listen !== patch) {
          audio.jump(patch, listen)
          play(listen)
          await wait(1500)
        }
        attacks = tracker()
        const pulses = () => ({ scheduled: attacks.count, skipped: attacks.missed })
        const soak = seconds ? await window.fixture.soakPlayback(
          seconds, { audio, play, patch: listen, next, hide, wake, wait, steady, pulses },
        ) : undefined
        const quiet = []
        for (const stop of [() => audio.holdFrame(), () => audio.update(0, 0, true), () => audio.mute()]) {
          stop()
          await ctx.suspend()
          wake()
          await wait(100)
          quiet.push([ctx.state, audio.enabled])
          if (audio.enabled) {
            play()
            await wait(150)
            if (ctx.state === 'suspended') await ctx.resume()
          }
        }
        const alive = ctx.state !== 'closed'
        const replaced = retiredRate > 48000 && ctx.sampleRate === 48000
        capture.detach()
        capture.track.stop()
        audio.close()
        wake()
        await wait(100)
        const untouched = input.state
        await input.close()
        return { soak, initial, background, count, missed, startup, interruptions, stable, quiet,
          dormant, contexts, alive, replaced, retiredRate, permissions, untouched, state: audio.state, tempo: patch.audioTempo }
      }, { seconds: duration, steady, probe })
      const result = steady && duration
        ? await followSteadyPlayback(page, duration, readPlayback)
        : await readPlayback()
      const { soak, ...summary } = result
      console.log('Into K-Space playback', JSON.stringify(summary))
      const last = soak?.at(-1)
      if (duration) {
        assert.ok(last.seconds >= 0.95 * duration, 'audio must advance throughout the run')
        assert.ok(last.peak > 0.001 && last.peak < 1.001, 'finite audible output with headroom')
        assert.ok(last.longestSilenceMs < 100, 'unexpected signal drop in the master')
        // The tap runs before the output device. Report a delivery failure
        // even when the PCM and pulse assertions pass on a busy test host.
        t.diagnostic(last.underruns === null || last.lossMs === null
          ? 'Output delivery unmeasured. Browser playback counters unavailable.'
          : last.underruns || last.lossMs
            ? `Output dropped ${last.lossMs.toFixed(1)} ms across ${last.underruns} underruns. Check CPU contention.`
            : 'Browser reported no output underruns during this interval.')
      }
      if (steady) {
        console.log('Steady playback', steady, JSON.stringify(soak))
        assert.equal(last.skipped, 0, 'missed pulses during continuous playback')
      } else if (duration) {
        const baseline = soak.slice(0, 2)
        assert.ok(last.heapMiB < 32 + Math.max(...baseline.map(row => row.heapMiB)))
        assert.ok(last.nodes < 200 + Math.max(...baseline.map(row => row.nodes)))
        assert.ok(last.sources < 60 + Math.max(...baseline.map(row => row.sources)))
      }
      assert.deepEqual(errors, [])
      assert.equal(result.tempo, 128)
      assert.ok(result.initial > 0.001 && result.background > 0.001)
      assert.equal(result.missed, 0)
      assert.ok(result.count >= 18, `Expected at least 18 startup pulses, got ${result.count}. ${JSON.stringify(result.startup)}`)
      for (const { state, seconds, peak } of result.interruptions) {
        assert.equal(state, 'running')
        assert.ok(seconds > 0.05 && peak > 0.001)
      }
      assert.ok(result.stable)
      assert.deepEqual(result.quiet, [['suspended', true], ['suspended', true], ['suspended', false]])
      assert.equal(result.dormant, 0)
      assert.ok(result.alive)
      assert.equal(result.contexts, result.replaced ? 2 : 1)
      assert.equal(result.permissions, 0)
      assert.equal(result.untouched, 'suspended')
      assert.equal(result.state, 'off')
    } finally {
      await browser.close()
    }
  })
}
