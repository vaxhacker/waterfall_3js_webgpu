import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

// Render the real scheduled voices. Inspect source offsets as well as the
// outputs, since the synth under each accent should also play without the tape.
export async function checkNightGlass(page, source) {
  for (const marsh of [false, true]) await checkBank(page, source, marsh)
}

async function checkBank(page, source, marsh) {
  const path = marsh ? 'audio/marsh-radio.mp3' : 'audio/night-glass.mp3'
  const bytes = (await readFile('public/' + path)).toString('base64')
  assert.ok(JSON.parse(await readFile('dist/site.json', 'utf8')).includes(path))
  assert.ok(!(await readFile('dist/index.html', 'utf8')).includes(path))
  assert.ok((await readFile('dist/offline.html', 'utf8')).includes('data:audio/mpeg;base64,' + bytes))
  const glob = '**/' + path
  let requests = 0
  const route = r => {
    requests++
    return r.fulfill({ path: 'public/' + path, contentType: 'audio/mpeg' })
  }
  await page.route(glob, route)
  try {
    const result = await page.evaluate(async ({ source, marsh }) => {
      const { createStudio, soundLibrary, areaResponse } = await import(source)
      const { defaults } = window.model
      const rate = 32000
      const strips = ['Field', 'Grains', 'Choir', 'Bells', 'Drone', 'Synth', 'Drums', 'Rings']
      const ctx = new OfflineAudioContext(strips.length, rate * 4, rate)
      const bank = soundLibrary(ctx)
      const first = createStudio(ctx, ctx.createGain(), bank)
      first.update(1, 1, defaults, 0)
      await first.ready
      const selected = marsh ? bank.glass.marsh : bank.glass.original
      const cold = !selected.tape
      first.update(1, 1, { ...defaults, audioNightBank: Number(marsh), audioNightGlass: 80 }, 0)
      await first.ready
      first.close()
      const studio = createStudio(ctx, ctx.createGain(), bank)
      const merger = ctx.createChannelMerger(strips.length)
      for (const [i, id] of strips.entries()) studio.inputs[id].connect(merger, 0, i)
      merger.connect(ctx.destination)
      const starts = new Set()
      const create = ctx.createBufferSource.bind(ctx)
      ctx.createBufferSource = () => {
        const src = create()
        const play = src.start.bind(src)
        src.start = (...args) => {
          if (src.buffer === selected.tape) starts.add(args[1])
          if (src.buffer === selected.grains()) starts.add(12)
          play(...args)
        }
        return src
      }
      const scene = {
        ...defaults, audioNightBank: Number(marsh), audioNightGlass: 100, audioTempo: 100, audioField: 50, audioFieldTake: 0,
        audioFieldRigEnable: 1, audioFieldRigWet: 45, audioFieldRigSpace: 4,
        audioBeat: 30, audioPad: 34, audioChoir: 39, audioBells: 40, audioHammer: 58,
        audioGrains: 34, audioReverse: 0, audioGrainLive: 0, audioDensity: 10,
        audioSynth: 50, audioSynthKeys: 70, audioSynthPattern: 5, audioEuclid: 48,
        audioRing1Voice: 3, audioRing2Voice: 6, audioRing1Level: 90, audioRing2Level: 90,
        audioRing1Pulses: 8, audioRing2Pulses: 8, audioRing1Steps: 8, audioRing2Steps: 8,
      }
      scene.routes = { audioHammerStrike: 1 }
      studio.update(1, 1, scene, 0, areaResponse(scene))
      studio.update(1, 1, { ...scene, audioHammerStrike: 100 }, .01, areaResponse(scene))
      await studio.ready
      for (let i = 1; i < 80; i++) studio.schedule(i * .05)
      const output = await ctx.startRendering()
      const peaks = Object.fromEntries(strips.map((id, i) =>
        [id, output.getChannelData(i).reduce((peak, v) => Math.max(peak, Math.abs(v)), 0)]))
      const impulse = studio.readField().source?.impulse
      studio.close()
      bank.close()
      return { cold, starts: [...starts].sort((a, b) => a - b), impulse, peaks }
    }, { source, marsh })
    console.log(path, 'two decks and eight strips', result)
    assert.equal(requests, 1)
    assert.ok(result.cold && result.impulse)
    assert.deepEqual(result.starts, marsh
      ? [0, .5, .75, 1, 2, 4, 8, 12, 19.5, 20.125, 20.625]
      : [0, .25, .5, .75, 1, 2, 4, 8, 12])
    for (const [bus, peak] of Object.entries(result.peaks)) assert.ok(peak > .00001 && peak < 1, bus)
  } finally {
    await page.unroute(glob, route)
  }
}

// Run the long check explicitly with node tests/night-glass.mjs. Drive the
// real two-deck mixer through the tour, including the loop back to the dam.
// Offline time keeps input gestures, the GPU and the audio device out of it.
if (import.meta.main) {
  const { launchChrome } = await import('./launch-chrome.mjs')
  const { build } = await import('esbuild')
  const result = await build({
    stdin: { resolveDir: process.cwd(), contents: `
      import { transitionClock, transitionDuration } from './src/sim/transition'
      import { createStudio, soundLibrary } from './src/sim/sound-studio'
      import { moveMic } from './src/sim/field-mic-design'
      import { SoundMixer } from './src/sim/sound-morph'
      import { tours } from './src/sim/tours'
      import { areaResponse } from './src/sim/environmental-acoustics'
      import { riverFlow } from './src/sim/discharge'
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
      return route.fulfill({ path: 'public/' + file })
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
    assert.equal(requests.filter(f => f === 'audio/night-glass.mp3').length, 1)
    assert.deepEqual(playback.checks, [7,7,8,8,7,7,8,8,8,8,9,9,9,9,7].map(take => [take, true, 1]))
    assert.ok(playback.peak > .01 && playback.peak <= 1)
    assert.ok(playback.quietest > .00001)
  } finally {
    await browser.close()
  }
}
