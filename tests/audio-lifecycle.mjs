import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { trackGraph } from './playback-soak.mjs'

// Exercise the shipped patch and Web Audio graph in a fresh browser profile.
// Headless Chrome disables timer throttling. Hold interval callbacks back for
// one second while hidden, leaving actual audio processing and events alone.
export function testPlaybackLife(files, duration = 0, reported = 0) {
  test('Chrome keeps Into K-Space sounding through timer throttling and repeated device interruptions', async () => {
    assert.ok(duration === 0 || Number.isInteger(duration) && duration >= 12 && duration <= 7200)
    const { chromium } = await import('playwright-core')
    const { outputFiles } = await build({
      stdin: {
        resolveDir: process.cwd(),
        contents: `
          import { soakPlayback } from './tests/playback-soak.mjs'
          import { FallsAudio } from './src/sim/sound'
          import { PulseClock } from './src/sim/pulse-clock'
          import { liveSettings } from './src/sim/modulation'
          import { preset, presets } from './src/sim/settings'
          import { riverFlow } from './src/sim/discharge'
          const named = name => preset(presets.findIndex(scene => scene.name === name))
          window.fixture = { soakPlayback, FallsAudio, PulseClock, liveSettings, named, riverFlow }
        `,
      },
      bundle: true, minify: true, write: false, target: 'es2022',
    })
    const browser = await chromium.launch({ channel: 'chrome', headless: true })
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
        return route.fulfill({ contentType: 'audio/wav', body: await readFile('public/' + file) })
      })
      await page.goto('https://cascade.test/')
      if (reported) assert.equal(await page.evaluate(() => navigator.hardwareConcurrency), reported)
      await page.addScriptTag({ content: outputFiles[0].text })
      if (duration) await trackGraph(page)
      const result = await page.evaluate(async seconds => {
        const { FallsAudio, PulseClock, named, liveSettings, riverFlow } = window.fixture
        const patch = named('Into K-Space')
        const next = named('Broken Orbit Club')
        const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
        const step = PulseClock.prototype.schedule
        const attacks = []
        PulseClock.prototype.schedule = function (time, horizon, tick, swing, play) {
          step.call(this, time, horizon, tick, swing, pulse => {
            attacks.push(pulse.step)
            play(pulse)
          })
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
        window.AudioContext = class extends Native {
          constructor(options) { super(options); contexts++ }
        }
        const audio = new FallsAudio()
        const wake = () => {
          hide(false)
          window.dispatchEvent(new Event('focus'))
          window.dispatchEvent(new Event('pageshow'))
        }
        wake()
        const dormant = contexts
        await audio.toggle()
        const output = audio.output, ctx = output.context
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
        play()
        await wait(350)
        const initial = peak()
        hide(true)
        await wait(2300)
        const background = peak()
        wake()
        await wait(150)
        const missed = attacks.slice(1).filter((step, i) => step !== attacks[i] + 1).length
        const count = attacks.length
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
        const soak = seconds ? await window.fixture.soakPlayback(
          seconds, { audio, play, patch, next, hide, wake, wait },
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
        capture.detach()
        capture.track.stop()
        audio.close()
        wake()
        await wait(100)
        const untouched = input.state
        await input.close()
        return { soak, initial, background, count, missed, interruptions, stable, quiet,
          dormant, contexts, permissions, untouched, state: audio.state, tempo: patch.audioTempo }
      }, duration)
      const { soak, ...summary } = result
      console.log('Into K-Space playback', JSON.stringify(summary))
      if (duration) {
        const last = soak.at(-1)
        assert.ok(last.seconds >= 0.95 * duration, 'audio must advance throughout the run')
        assert.ok(last.peak > 0.001 && last.peak < 1.001, 'finite audible output with headroom')
        assert.ok(last.longestSilenceMs < 100, 'unexpected signal drop in the master')
        const baseline = soak.slice(0, 2)
        assert.ok(last.heapMiB < 32 + Math.max(...baseline.map(row => row.heapMiB)))
        assert.ok(last.nodes < 200 + Math.max(...baseline.map(row => row.nodes)))
        assert.ok(last.sources < 60 + Math.max(...baseline.map(row => row.sources)))
      }
      assert.deepEqual(errors, [])
      assert.equal(result.tempo, 128)
      assert.ok(result.initial > 0.001 && result.background > 0.001)
      assert.equal(result.missed, 0)
      assert.ok(result.count >= 18)
      for (const { state, seconds, peak } of result.interruptions) {
        assert.equal(state, 'running')
        assert.ok(seconds > 0.05 && peak > 0.001)
      }
      assert.ok(result.stable)
      assert.deepEqual(result.quiet, [['suspended', true], ['suspended', true], ['suspended', false]])
      assert.equal(result.dormant, 0)
      assert.equal(result.contexts, 1)
      assert.equal(result.permissions, 0)
      assert.equal(result.untouched, 'suspended')
      assert.equal(result.state, 'off')
    } finally {
      await browser.close()
    }
  })
}
