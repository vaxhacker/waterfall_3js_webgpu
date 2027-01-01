import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// Run the long check explicitly with node tests/night-glass.mjs. Drive the
// real two-deck mixer through the tour, including the loop back to the dam.
// Offline time keeps input gestures, the GPU and the audio device out of it.
if (import.meta.main) {
  const { launchChrome } = await import('./launch-chrome.mjs')
  const { build } = await import('esbuild')
  const result = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      import { transitionClock, transitionDuration } from './packages/waterfall-core/src/sim/transition'
      import { createStudio, soundLibrary } from './packages/waterfall-core/src/sim/sound-studio'
      import { moveMic } from './packages/waterfall-core/src/sim/field-mic-design'
      import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
      import { tours } from './packages/waterfall-core/src/sim/tours'
      import { areaResponse } from './packages/waterfall-core/src/sim/environmental-acoustics'
      import { riverFlow } from './packages/waterfall-core/src/sim/discharge'
      window.fixture = { SoundMixer, areaResponse, riverFlow, createStudio, soundLibrary, moveMic,
        transitionClock, transitionDuration, tour: tours.find(t => t.name === 'Night Glass FM') }
    ` },
    bundle: true, write: false, target: 'es2022', minify: true,
  })
  const browser = await launchChrome({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
  try {
    const page = await browser.newPage()
    const files = new Set(JSON.parse(await readFile('dist/site.json', 'utf8')))
    const requests = [], errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.route('https://cascade.test/**', route => {
      const file = new URL(route.request().url()).pathname.slice(1)
      if (!file) return route.fulfill({ contentType: 'text/html', body: '<title>Night Glass FM</title>' })
      requests.push(file)
      if (!files.has(file)) return route.abort()
      return route.fulfill({ path: 'packages/waterfall-core/public/' + file })
    })
    await page.goto('https://cascade.test/')
    await page.addScriptTag({ content: result.outputFiles[0].text })
    await (await import('./field-motion.mjs')).checkFieldMotion(page)
    requests.length = 0
    const playback = await page.evaluate(async () => {
      const { SoundMixer, areaResponse, riverFlow, tour, transitionClock, transitionDuration } = window.fixture
      // Each stop occupies ten bars, including one bar for the blend.
      if (!tour.loop || tour.cues.some(c => c.wait || Math.abs(c.hold + transitionDuration(c) - 24) > .0001))
        throw new Error('Unexpected Night Glass FM timing')
      const rate = 32000, finish = tour.cues.length * 24 + 1
      const ctx = new OfflineAudioContext(2, rate * finish, rate)
      const mixer = new SoundMixer(ctx)
      mixer.output.connect(ctx.destination)
      const checks = []
      const frame = async t => {
        const index = Math.floor(t / 24) % tour.cues.length
        const cue = tour.cues[index], time = t % 24
        const next = tour.cues[(index + 1) % tour.cues.length].settings
        const s = cue.settings
        const previous = tour.cues.at(index - 1)
        // Close the previous transition before advancing the simulation.
        if (time === 0 && t) mixer.transition(previous.settings,
          { mode: previous.mode, target: s, ...transitionClock(previous, transitionDuration(previous)) })
        if (time >= cue.hold) mixer.transition(s,
          { mode: cue.mode, target: next, ...transitionClock(cue, time - cue.hold) })
        mixer.update(riverFlow(s), s.frameRadius, s, time, areaResponse(s))
        await mixer.ready
        if (Math.abs(time - .4) < .001 || Math.abs(time - 20) < .001) {
          const field = mixer.readField()
          checks.push([field?.take, field?.source?.impulse, mixer.voices.filter(Boolean).length])
        }
        for (let i = 0; i < 8; i++) mixer.schedule(t + i * .05)
      }
      await frame(0)
      const frames = []
      for (let i = 1; i * .4 < finish; i++) frames.push(ctx.suspend(i / 2.5).then(async () => {
        await frame(i / 2.5)
        await ctx.resume()
      }))
      const [pcm] = await Promise.all([ctx.startRendering(), ...frames])
      mixer.close()
      let peak = 0, quietest = Infinity, at = 0
      for (let ear = 0; ear < 2; ear++) {
        const track = pcm.getChannelData(ear)
        for (let i = rate / 2; i < track.length; i += rate / 10) {
          let energy = 0
          for (let j = i; j < i + rate / 10; j++) {
            peak = Math.max(peak, Math.abs(track[j]))
            energy += track[j] ** 2
          }
          const rms = Math.sqrt(energy / (rate / 10))
          if (rms < quietest) { quietest = rms; at = i / rate }
        }
      }
      return { checks, peak, quietest, at }
    })
    console.log('Night Glass FM · full loop', playback, requests)
    assert.deepEqual(errors, [])
    assert.ok(!requests.includes('audio/night-glass.mp3'))
    assert.deepEqual(playback.checks, [7,7,8,8,7,7,8,8,8,8,9,9,9,9,7].map(take => [take, true, 1]))
    assert.ok(playback.peak > .01 && playback.peak <= 1)
    assert.ok(playback.quietest > .00001)
  } finally {
    await browser.close()
  }
}
