import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { launchChrome } from './launch-chrome.mjs'
import { readFile, mkdir, writeFile, readdir } from 'node:fs/promises'

// Identical controls, score, source material and pseudo-random stream on
// every run. Collect stereo pairs before the channel strips. The master
// pair also exercises both FX buses, output EQ and listening protection.
export async function checkBalance() {
  await mkdir('.cache', { recursive: true })
  if (process.argv.includes('--inputs')) return (await import('./environmental-input.mjs')).checkTabInput()
  if (process.argv.includes('--arrivals')) return (await import('./arrivals.mjs')).checkArrivals()
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { SensorPlayback } from './tests/studio-pickup.mjs'
        import { detectorLanes } from './packages/waterfall-core/src/sim/scene-signals'
        import { areaResponse } from './packages/waterfall-core/src/sim/environmental-acoustics'
        import { ForgeDrive } from './packages/waterfall-core/src/sim/forge'
        import { riverFlow } from './packages/waterfall-core/src/sim/discharge'
        import { loopCut, printRate } from './packages/waterfall-core/src/sim/infinity-cut'
        import { mixerBuses } from './packages/waterfall-core/src/sim/mixer'
        import { soundBank } from './tests/sound-patch-bank.mjs'
        import { audioPresets } from './packages/waterfall-core/src/sim/audio-design'
        import { createStudio, FallsAudio } from './packages/waterfall-core/src/sim/sound'
        import { soundLibrary } from './packages/waterfall-core/src/sim/sound-studio'
        import { SoundMixer } from './packages/waterfall-core/src/sim/sound-morph'
        import { Sidechain } from './packages/waterfall-core/src/sim/sidechain'
        import { chainPresets, addChainRoutes } from './packages/waterfall-core/src/sim/sidechain-presets'
        import { liveSettings } from './packages/waterfall-core/src/sim/modulation'
        import { Crossfader } from './packages/waterfall-core/src/sim/crossfader'
        import { SlideTrack, isBlend } from './packages/waterfall-core/src/sim/slides'
        import { cueSettings, TourPlayer, tours } from './packages/waterfall-core/src/sim/tours'
        import { transitionDuration } from './packages/waterfall-core/src/sim/transition'
        import { controls, defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
        import archived from './packages/waterfall-core/src/sim/removed-scenes.json'
        // The Camp at Blue Hour reference mix still uses its original settings.
        const named = name => Object.hasOwn(archived, name)
          ? { ...defaults, ...archived[name] }
          : preset(presets.findIndex(x => x.name === name))
        window.mixes = {
          loopCut, printRate, soundBank,
          SensorPlayback, detectorLanes, controls, presets, preset, mixerBuses, areaResponse, riverFlow, ForgeDrive, audioPresets, named,
          createStudio, soundLibrary, FallsAudio, SoundMixer, Sidechain, liveSettings,
          Crossfader, SlideTrack, isBlend, chainPresets, addChainRoutes,
          cueSettings, TourPlayer, tours, transitionDuration
        }
      `,
    },
    bundle: true,
    write: false,
    target: 'es2022',
  })
  const browser = await launchChrome({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    // An opaque document can silently fall back to a dry mix. Give the
    // offline renders the same secure AudioWorklet context as the app.
    await page.route('https://cascade.test/', (route) => route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><script type="application/json" id="cascade-audio"></script>',
    }))
    // Optional voices load separately from the embedded WAV map.
    // The normal fallback (water or radio hiss) can hide a missing fixture.
    await page.route(/^https:\/\/cascade\.test\/audio\/(?:apollo|scripture|field)\/[a-z0-9-]+\.(?:mp3|ogg)$/, route => {
      const file = new URL(route.request().url()).pathname
      return route.fulfill({ path: `packages/waterfall-core/public${file}`, contentType: file.endsWith('.ogg') ? 'audio/ogg' : 'audio/mpeg' })
    })
    await page.goto('https://cascade.test/')
    const files = {}
    for (const name of await readdir('packages/waterfall-core/public/audio'))
      if (name.endsWith('.wav')) {
        const path = 'audio/' + name
        files[path] = 'data:audio/wav;base64,' + (await readFile('packages/waterfall-core/public/' + path)).toString('base64')
      }
    await page.evaluate((source) => {
      document.querySelector('#cascade-audio').textContent = JSON.stringify(source)
    }, files)
    await page.addScriptTag({ content: outputFiles[0].text })
    const names = await page.evaluate(() => {
      const { audioPresets, named, createStudio, riverFlow } = window.mixes
      const db = (x) => Math.max(-140, 10 * Math.log10(x))
      const rounded = (x) => Math.round(100 * x) / 100
      function stats(buffer, start, offset) {
        const rate = buffer.sampleRate
        const size = rate / 10
        let total = 0,
          peak = 0,
          count = 0,
          upper = 0,
          body = 0,
          bass = 0,
          high = 0
        const frames = []
        for (let j = 0; j < 2; j++) {
          const samples = buffer.getChannelData(start + j)
          let lo = 0,
            mid = 0,
            air = 0
          const a = 1 - Math.exp((-2 * Math.PI * 250) / rate)
          const b = 1 - Math.exp((-2 * Math.PI * 1300) / rate)
          const c = 1 - Math.exp((-2 * Math.PI * 4600) / rate)
          for (let i = 0; i < samples.length; i++) {
            const x = samples[i]
            if (!Number.isFinite(x)) return { nonfiniteAt: i / rate, ear: j, peak: rounded(db(peak * peak)) }
            lo += (x - lo) * a
            mid += (x - mid) * b
            air += (x - air) * c
            if (i < offset * rate) continue
            total += x * x
            bass += lo * lo
            body += (mid - lo) ** 2
            upper += (air - mid) ** 2
            high += (x - air) ** 2
            peak = Math.max(peak, Math.abs(x))
            const bin = Math.floor((i - offset * rate) / size)
            frames[bin] = (frames[bin] ?? 0) + (x * x) / (2 * size)
            count++
          }
        }
        const first = frames.slice(0, 30),
          last = frames.slice(-30)
        const power = (values) => db(values.reduce((a, b) => a + b, 0) / values.length)
        frames.sort((a, b) => a - b)
        const p = (q) => db(frames[Math.floor(q * frames.length)])
        return Object.fromEntries(
          Object.entries({
            rms: db(total / count),
            peak: db(peak * peak),
            low: db(bass / count),
            body: db(body / count),
            upper: db(upper / count),
            high: db(high / count),
            p10: p(0.1),
            p90: p(0.9),
            first: power(first),
            last: power(last),
          }).map(([k, v]) => [k, rounded(v)]),
        )
      }
      window.statistics = stats
      // Inserts load on the first update of each cue. Hold the offline
      // clock for module loading and any newly scheduled live grains.
      window.checkStudio = async (mixer, processors) => {
        if (!(await mixer.ready)) throw Error('Could not decode the water recording')
        const states = {
          Glue: mixer.glue,
          Tape: mixer.tapeMeter('Tape'),
          TapeA: mixer.tapeMeter('TapeA'),
          TapeB: mixer.tapeMeter('TapeB'),
          Grains: mixer.grainMeter(),
        }
        for (const [name, meter] of Object.entries(states)) {
          if (!meter) continue
          if (meter.state === 'unavailable') throw Error(`${name} worklet unavailable`)
          if (meter.state !== 'loading') processors.add(name)
        }
      }
      window.measure = async ({
        name,
        patch,
        room = false,
        seconds = 9,
        rate = 32000,
        historical = false,
      }) => {
        let seed = 77
        Math.random = () => {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
          return seed / 4294967296
        }
        const settings = historical
          ? { ...window.reference.named(name), ...patch }
          : { ...named(name), ...audioPresets[name], ...patch }
        if (!room) settings.audioTapeBLevel = -60
        const score = ['Drone', 'Choir', 'Bells', 'Drums', 'Rings', 'Chant', 'Synth', 'Carrier', 'Birds']
        const groups = {
          water: ['Falls', 'Field'],
          score,
          falls: ['Falls'],
          field: ['Field'],
          grains: ['Grains'],
          metal: ['Metal'],
          texture: ['Falls', 'Field', 'Grains', 'Metal'],
          master: [],
        }
        if (historical) groups.wet = []
        else {
          groups.birds = ['Birds']
          groups.crickets = ['Crickets']
          groups.fire = ['Fire']
          groups.water.push('NoiseMachine')
          groups.texture.push('NoiseMachine')
        }
        const channels = Object.keys(groups).length * 2
        const ctx = new OfflineAudioContext(channels, rate * seconds, rate)
        const capture = ctx.createChannelMerger(channels)
        capture.connect(ctx.destination)
        let impulses = 0
        const create = ctx.createConvolver.bind(ctx)
        ctx.createConvolver = () => {
          impulses++
          return create()
        }
        const studio = historical ? window.reference.createStudio(ctx) : createStudio(ctx)
        studio.output.disconnect()
        await studio.ready
        for (const [i, group] of Object.values(groups).entries()) {
          const split = ctx.createChannelSplitter(2)
          for (const bus of group) studio.inputs[bus].connect(split)
          if (!group.length) (Object.keys(groups)[i] === 'wet' ? studio.raw : studio.output).connect(split)
          split.connect(capture, 0, 2 * i)
          split.connect(capture, 1, 2 * i + 1)
        }
        const flow = historical ? (settings.flow ?? 13.6) : riverFlow(settings) * (1 - settings.freeze / 100)
        studio.update(flow, settings.frameRadius || 10, settings, 0)
        if (room && settings.audioRoom && settings.audioTapeBLevel > -60) {
          const deadline = performance.now() + 3000
          while (impulses < 2 && performance.now() < deadline)
            await new Promise((resolve) => setTimeout(resolve, 10))
        }
        for (let t = 0.04; t < seconds; t += 0.04) studio.schedule(t)
        const field = await ctx.startRendering()
        const report = Object.fromEntries(Object.keys(groups).map((k, i) => [k, stats(field, 2 * i, 1)]))
        studio.close()
        return { ...report, impulses, room: settings.audioRoom, tail: settings.audioTail }
      }
      return Object.keys(audioPresets)
    })
    if (process.argv.includes('--sound-patches')) {
      await (await import('./sound-patches.mjs')).checkSoundPatches(page)
      assert.deepEqual(errors, [])
      return
    }
    if (process.argv.includes('--studio-controls')) {
      await (await import('./studio-controls.mjs')).checkStudioControls(page)
      assert.deepEqual(errors, [])
      return
    }
    if (process.argv.includes('--sound-tours')) {
      await (await import('./studio-tours.mjs')).checkSoundTours(page)
      assert.deepEqual(errors, [])
      return
    }
    if (process.argv.includes('--library')) {
      await (await import('./studio-listening.mjs')).checkSoundLibrary(page)
      assert.deepEqual(errors, [])
      return
    }
    if (process.argv.includes('--compare-old')) {
      await (await import('./environmental-history.mjs')).compareVersions(page)
      assert.deepEqual(errors, [])
      return
    }
    await (await import('./environmental-handoff.mjs')).checkHandoff(page)
    assert.deepEqual(errors, [])
    if (process.argv.includes('--handoff')) return
    const rows = {}
    const scenes = [
      'First World.wrl', 'Hidden Sanctuary', 'Camp at Blue Hour', 'Macaw Crossing',
      'Ice Cathedral', 'Nothing but Rings', 'Maple After Rain', 'Heather Honey', 'Signal Check',
    ]
    for (const name of [...scenes, ...names]) {
      const report = await page.evaluate((args) => window.measure(args), {
        name,
        room: !process.argv.includes('--dry') || scenes.includes(name),
        seconds: name === 'First World.wrl' ? 24 : 9,
      })
      rows[name] = report
      const { water, score, falls, field, grains, metal, texture, master } = report
      console.log(
        name.padEnd(24),
        [
          water.rms,
          score.rms,
          water.upper,
          score.upper,
          falls.rms,
          field.rms,
          grains.rms,
          metal.rms,
          texture.rms,
          master.rms,
          master.peak,
        ]
          .map((v) => String(v).padStart(7))
          .join(' '),
      )
      if (name === 'First World.wrl' || name === 'Hidden Sanctuary') console.log(JSON.stringify(report))
    }
    await writeFile('.cache/audio-balance.json', JSON.stringify(rows, null, 2))
    for (const [name, row] of Object.entries(rows)) {
      assert.ok(row.master.peak < -4 && row.master.rms > -42 && row.master.rms < -11, name + ' master')
      assert.ok(row.impulses <= 2, name + ' extra convolvers')
      for (const group of Object.keys(row).filter((k) => typeof row[k] === 'object'))
        assert.ok(Number.isFinite(row[group].rms), name + ' nonfinite ' + group)
    }
    const first = rows['First World.wrl']
    assert.equal(first.impulses, 2)
    assert.ok(first.grains.upper < first.score.upper - 1, 'resonant grain level masks the melody')
    assert.ok(first.master.rms > -27 && first.master.rms < -20 && first.master.peak < -8)
    assert.ok(first.master.last - first.master.first < 4, 'level keeps growing')
    const rain = rows['Rain glass']
    assert.ok(rain.water.rms < rain.score.rms + 0.5, 'water masks the bells')
    const hidden = rows['Hidden Sanctuary']
    assert.ok(hidden.water.rms > -19 && hidden.water.rms < -14, 'default water power')
    assert.ok(hidden.master.rms > -29 && hidden.master.rms < -18 && hidden.master.p90 - hidden.master.p10 > 2)
    assert.ok(rows['High tides'].water.p90 - rows['High tides'].water.p10 > 16, 'tide must breathe')
    const abrasive = rows['Abrasive noise']
    assert.ok(abrasive.metal.rms > abrasive.water.rms + 2, 'metal stays in front of the water')
    assert.ok(abrasive.metal.rms < abrasive.water.rms + 8, 'keep the water audible under the metal')
    assert.ok(rows['Abrasive noise'].master.high < -32, 'metal overwhelms the high end')
    assert.ok(rows.Drones.water.rms < rows.Drones.score.rms - 14, 'drone separation')
    const camp = rows['Camp at Blue Hour']
    for (const source of ['birds', 'crickets', 'fire'])
      assert.ok(camp[source].peak > -60 && camp[source].peak < 0, `camp ${source}`)
    assert.ok(rows['Macaw Crossing'].birds.peak > -60)
    assert.ok(rows['Maple After Rain'].master.p90 - rows['Maple After Rain'].master.p10 < 10)
    assert.ok(rows['Heather Honey'].master.p10 > -40, 'honey loses its bed')
    assert.ok(rows['Signal Check'].master.rms < -32, 'quiet visualizer reference')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

if (import.meta.main) await checkBalance()
