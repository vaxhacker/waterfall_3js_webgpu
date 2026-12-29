import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'

// Use tones to identify both endpoints independently. The intermediate
// frequency is a sentinel for an unwanted sweep of the pitch control.
export async function checkHandoff(page) {
  const tone = await page.evaluate(async () => {
    const { SoundMixer, Sidechain, named, SlideTrack, Crossfader } = window.mixes
    const rate = 32000
    const settings = {
      ...named('Hidden Sanctuary'),
      audioCarrier: 65,
      audioMixCarrierSolo: 1,
      audioTapeBLevel: -60,
      audioResponse: 0,
    }
    const a = { ...settings, audioCarrierHz: 160 },
      b = { ...settings, audioCarrierHz: 320 }
    const mix = new Crossfader({ index: 0, settings: a }, 1)
    mix.slot('B').settings = b
    const track = new SlideTrack()
    const options = { mode: 'Soft morph', in: 1, out: 1, hold: 0 }
    const ctx = new OfflineAudioContext(2, rate * 9, rate)
    let convolvers = 0,
      recordings = 0
    const create = ctx.createConvolver.bind(ctx)
    ctx.createConvolver = () => {
      convolvers++
      return create()
    }
    const decode = ctx.decodeAudioData.bind(ctx)
    ctx.decodeAudioData = (...args) => {
      recordings++
      return decode(...args)
    }
    const engine = new SoundMixer(ctx)
    const out = engine.output
    await engine.ready
    const analysis = { ...settings, chainGain: 0, chainCompress: true, chainCompThreshold: -75 }
    const chain = new Sidechain(
      () => engine.output,
      () => analysis,
    )
    await chain.connect('Mix')
    const levels = []
    let live = a
    let swapped = false
    function tick(i) {
      const t = i / 25
      let scrub
      if (i >= 20 && i < 70) {
        const frame = track.advance(0.04, 0, live, options, 1, b)
        engine.transition(live, frame)
        live = frame.settings
      } else if (i === 85) {
        const frame = track.advance(0.04, 1, live, { ...options, mode: 'Cut' }, 0, a)
        engine.transition(live, frame)
        live = frame.settings
      } else if (i >= 105 && i <= 155) {
        if (i === 117) {
          mix.swap()
          swapped = true
        }
        const phase = 1 - Math.abs(i - 130) / 25
        mix.seek(swapped ? 1 - phase : phase)
        live = mix.frame().settings
        scrub = mix
      } else if (i === 165 || i === 167 || i === 168) {
        const target = i === 167 ? a : b
        engine.jump(live, target)
        live = target
      } else if (i === 190) {
        const copy = { ...b, frameRadius: 5 }
        engine.jump(live, copy)
        live = copy
      }
      if (i >= 205) engine.silence()
      else {
        engine.update(live.flow, live.frameRadius, live, t, undefined, scrub)
        engine.schedule(t)
      }
      if (out !== engine.output) throw Error('Mix and capture must keep their output across cues')
      chain.tick(analysis, 0.04)
      if (chain.reduction !== 0) throw Error('Mix must bypass input compression')
      levels.push(chain.input)
    }
    tick(0)
    const pending = []
    for (let i = 1; i < 225; i++)
      pending.push(
        ctx.suspend(i / 25).then(async () => {
          tick(i)
          await ctx.resume()
        }),
      )
    const [buffer] = await Promise.all([ctx.startRendering(), ...pending])
    chain.disconnect()
    engine.close()
    const samples = buffer.getChannelData(0)
    function point(t) {
      const n = 0.1 * rate
      const first = Math.round(rate * t - n / 2)
      let power = 0
      for (let i = 0; i < n; i++) power += samples[first + i] ** 2 / n
      function at(hz) {
        let x = 0,
          y = 0
        for (let i = 0; i < n; i++) {
          const window = 1 - Math.cos((2 * Math.PI * i) / n)
          const phi = (2 * Math.PI * i * hz) / rate
          const s = (samples[first + i] * window * 2) / n
          x += s * Math.cos(phi)
          y += s * Math.sin(phi)
        }
        return Math.hypot(x, y)
      }
      return { t, a: at(160), b: at(320), other: at(240), rms: Math.sqrt(power) }
    }
    const points = [0.7, 1.2, 1.8, 2.4, 3.2, 3.5, 4, 4.7, 5.2, 5.7, 6.4, 7.4, 8, 8.7].map(point)
    let step = 0
    for (let i = 1; i < samples.length; i++) step = Math.max(step, Math.abs(samples[i] - samples[i - 1]))
    return { points, convolvers, recordings, step, levels }
  })
  await writeFile('.cache/audio-handoff.json', JSON.stringify(tone, null, 2))
  console.log('Tone handoff', { recordings: tone.recordings, convolvers: tone.convolvers, step: tone.step })
  const { points: p, recordings, convolvers, step } = tone
  const floor = p[0].rms
  assert.ok(floor > 0.01)
  assert.equal(recordings, 1, 'recording decoded once across scenes')
  assert.equal(convolvers, 0, 'no convolver when Return B is closed, even during skips and reversals')
  assert.ok(p[0].a > 0.01 && p[0].b < 1e-5)
  assert.ok(p[4].a < 1e-5 && p[4].b > 0.01)
  for (const [i, x] of p.entries()) {
    assert.ok(Number.isFinite(x.rms))
    if (i !== 5 && i < 13)
      assert.ok(x.rms > floor * 0.92 && x.rms < floor * 1.06, 'avoid holes or boosts at ' + x.t)
    if (i !== 5) assert.ok(x.other < floor * 0.003, 'no intermediate pitch at ' + x.t)
  }
  for (let i = 1; i <= 4; i++) assert.ok(p[i].a < p[i - 1].a && p[i].b > p[i - 1].b)
  assert.ok(Math.abs(p[2].a - p[2].b) < floor * 0.1)
  assert.ok(
    p[5].a > floor * 0.2 && p[5].b > floor * 0.2 && p[5].rms > floor * 0.84,
    'audible overlap on a cut',
  )
  assert.ok(p[6].a > floor && p[6].b < 1e-5)
  assert.ok(p[7].a > floor * 0.8 && p[7].b > floor * 0.8)
  assert.ok(p[8].a < floor * 0.25 && p[8].b > floor)
  assert.ok(p[9].a > floor * 0.8 && p[9].b > floor * 0.8)
  assert.ok(p[10].a > floor && p[10].b < 1e-5)
  assert.ok(p[11].a < 1e-5 && p[11].b > floor)
  assert.ok(p[13].rms < 1e-6, 'pause silences both mixes')
  assert.ok(
    tone.levels.slice(10, 205).every((v) => v > floor * 0.5 && v < floor * 1.5),
    'Mix follows the audible master through cuts, scrubbing and rapid skips',
  )
  assert.ok(tone.levels.at(-1) < 1e-6, 'Mix falls silent on pause')
  assert.ok(step < floor * 0.16, 'no isolated sample jump')
  await checkScenes(page)
  await checkRecovery(page)
  await checkOffbeat(page)
  await checkDucking(page)
}

// A rendered three-scene excerpt exercises the actual First World patch,
// whole room algorithms and each transition mode. The fourth leg loops.
async function checkScenes(page) {
  const report = await page.evaluate(async () => {
    const { SoundMixer, named, SlideTrack, liveSettings, riverFlow } = window.mixes
    let seed = 22
    Math.random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    const score = ['Customs on Europa', 'First World.wrl', 'Wireframe Island', 'Customs on Europa'].map(named)
    const rate = 32000
    const seconds = 14
    const ctx = new OfflineAudioContext(2, rate * seconds, rate)
    const create = ctx.createConvolver.bind(ctx)
    const decode = ctx.decodeAudioData.bind(ctx)
    let convolvers = 0,
      decodes = 0,
      samples = 0
    ctx.createConvolver = () => {
      convolvers++
      return create()
    }
    ctx.decodeAudioData = (...args) => {
      decodes++
      return decode(...args)
    }
    const mixer = new SoundMixer(ctx, (base) => {
      samples++
      const t = ctx.currentTime
      return {
        settings: liveSettings(base, { time: t, signalTime: t }),
        time: t,
        distance: base.frameRadius,
        area: undefined,
      }
    })
    const track = new SlideTrack()
    await mixer.ready
    let settings = score[0]
    const trace = []
    async function tick(i) {
      const t = i * 0.04
      const leg = i >= 280 && i < 320 ? 3 : i >= 155 && i < 255 ? 2 : i >= 25 && i < 100 ? 1 : 0
      if (leg) {
        const duration = [0, 3, 4, 1.6][leg]
        const mode = ['', 'Soft morph', 'Cascade morph', 'Fade'][leg]
        const options = { mode, hold: 0, out: duration * 0.5, in: duration * 0.5 }
        const f = track.advance(0.04, leg - 1, settings, options, leg, score[leg])
        mixer.transition(settings, f)
        settings = f.settings
      }
      mixer.update(riverFlow(settings) * (1 - settings.freeze / 100), settings.frameRadius, settings, t)
      mixer.schedule(t)
      if ([0, 25, 155, 280].includes(i)) {
        // Allow asynchronous IR generation and installation on the real
        // event loop while the offline audio clock is held.
        const deadline = performance.now() + 4000
        while (convolvers < 2 * (trace.length + 1) && performance.now() < deadline)
          await new Promise((resolve) => setTimeout(resolve, 20))
        trace.push({ t, convolvers, decodes })
      }
    }
    await tick(0)
    const pending = []
    for (let i = 1; i < seconds * 25; i++)
      pending.push(
        ctx.suspend(i * 0.04).then(async () => {
          await tick(i)
          await ctx.resume()
        }),
      )
    const [buffer] = await Promise.all([ctx.startRendering(), ...pending])
    const windows = []
    // A short splash of treble can hide under an otherwise healthy RMS.
    // Follow the same 1.3 kHz crossover as the studio balance test through
    // every handoff, retaining the filter state across block boundaries.
    const below = [0, 0]
    const cross = 1 - Math.exp((-2 * Math.PI * 1300) / rate)
    let treblePeak = -Infinity
    let peak = 0,
      jump = 0
    for (let i = 0; i < seconds * 10; i++) {
      let energy = 0,
        treble = 0
      for (const side of [0, 1]) {
        const data = buffer.getChannelData(side)
        for (let k = (i * rate) / 10; k < ((i + 1) * rate) / 10; k++) {
          const x = data[k]
          energy += x * x
          below[side] += (x - below[side]) * cross
          treble += (x - below[side]) ** 2
          peak = Math.max(peak, Math.abs(x))
          if (k) jump = Math.max(jump, Math.abs(x - data[k - 1]))
        }
      }
      windows.push(10 * Math.log10(energy / ((2 * rate) / 10)))
      treblePeak = Math.max(treblePeak, 10 * Math.log10(treble / ((2 * rate) / 10)))
    }
    mixer.close()
    return {
      trace, convolvers, decodes, samples,
      rooms: score.map((s) => s.audioRoom),
      peak, jump, windows, treblePeak,
    }
  })
  await writeFile('.cache/audio-scenes.json', JSON.stringify(report, null, 2))
  const windows = report.windows.slice(3)
  const quietest = Math.min(...windows),
    loudest = Math.max(...windows)
  console.log('First World tour', { ...report, windows: undefined, quietest, loudest })
  assert.ok(report.samples > 300)
  assert.ok(report.peak < 0.7 && report.peak > 0.1)
  assert.ok(quietest > -42 && loudest < -16, 'room handoff has no gap or runaway')
  assert.ok(report.treblePeak < -31, 'First World.wrl handoffs keep treble bursts under control')
  assert.equal(report.convolvers, 8, 'only endpoint rooms rendered')
  assert.equal(report.decodes, 2, 'one recording and one measured impulse loaded')
}

// Pause twice inside lookahead. The second pause lands less than one
// Tekher fade before the offbeat, so a double and a dropout are both audible.
async function checkOffbeat(page) {
  const ids = ['Steel', 'Rings', 'Tekher']
  const [steady, resumed] = await page.evaluate(async (ids) => {
    const { createStudio, preset } = window.mixes
    const s = {
      ...preset(0), audioTempo: 120, audioSwing: 24,
      audioSteel: 30, audioSteelHits: 16, audioSteelRing: 0.2,
      audioEuclid: 38, audioRing1Voice: 7, audioRing1Pulses: 16, audioRing1Steps: 16,
      audioRing1Level: 85, audioRing2Level: 0, audioRing3Level: 0, audioHumanize: 0,
      audioTekher: 35, audioTekherA: 1, audioTekherB: 7, audioTekherGate: 100,
      audioTekherRoll: 0, audioTekherFeedback: 0, audioTekherDecay: 40,
    }
    const rate = 32000
    async function render(stops) {
      const ctx = new OfflineAudioContext(ids.length, rate / 4, rate)
      const studio = createStudio(ctx, ctx.createGain())
      const channels = ctx.createChannelMerger(ids.length)
      channels.connect(ctx.destination)
      for (const [i, id] of ids.entries()) {
        const mono = ctx.createGain()
        mono.channelCountMode = 'explicit'
        mono.channelCount = 1
        studio.inputs[id].connect(mono).connect(channels, 0, i)
      }
      try {
        await studio.ready
        studio.update(17, 1, s, 0)
        const events = stops.map((t, i) => ctx.suspend(t).then(() => {
          if (i % 2) studio.update(17, 1, s, t)
          else studio.silence()
          return ctx.resume()
        }))
        const [pcm] = await Promise.all([ctx.startRendering(), ...events])
        const start = rate * (0.008 + 0.125 * 1.24)
        return ids.map((_, i) => pcm.getChannelData(i).subarray(start, start + rate * 0.04)
          .reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0))
      } finally {
        studio.close()
      }
    }
    return [await render([]), await render([0.08, 0.12, 0.144, 0.152])]
  }, ids)
  for (const [i, id] of ids.entries()) {
    const ratio = resumed[i] / steady[i]
    assert.ok(steady[i] > 0.01 && ratio > 0.7 && ratio < 1.2, id + ' single offbeat through a quick pause')
  }
}

async function checkRecovery(page) {
  const report = await page.evaluate(async () => {
    const { FallsAudio, Sidechain, named } = window.mixes
    const s = named('Hidden Sanctuary')
    const audio = new FallsAudio()
    const states = [audio.state]
    await audio.toggle()
    const active = audio.output
    const ctx = active.context
    active.disconnect(ctx.destination)
    const chain = new Sidechain(
      () => audio.output,
      () => s,
    )
    await chain.connect('Mix')
    const detector = []
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const listen = async () => {
      audio.update(14, 8, false, s, 0)
      audio.meterLevels('Master')
      chain.tick(s, 1 / 60)
      await wait(220)
      chain.tick(s, 0.22)
      detector.push(chain.input)
      return Math.max(...audio.meterLevels('Master'))
    }
    states.push(audio.state)
    const initial = await listen()
    await ctx.suspend()
    chain.tick(s, 0.1)
    detector.push(chain.input)
    states.push(audio.state)
    audio.mute()
    states.push(audio.state)
    await wait(250)
    await audio.toggle()
    states.push(audio.state)
    if (active !== audio.output) throw Error('Capture interrupted by a mute')
    const restored = await listen()
    audio.update(14, 8, true, s)
    const paused = Math.max(...audio.meterLevels('Master'))
    await ctx.close()
    chain.tick(s, 0.1)
    detector.push(chain.input)
    states.push(audio.state)
    await audio.resume()
    states.push(audio.state)
    audio.output.disconnect(audio.output.context.destination)
    const replaced = await listen()
    chain.disconnect()
    audio.close()
    states.push(audio.state)
    return { states, initial, restored, paused, replaced, detector }
  })
  assert.deepEqual(report.states, [
    'off',
    'running',
    'suspended',
    'off',
    'running',
    'closed',
    'running',
    'off',
  ])
  assert.ok(report.initial > 0.001 && report.restored > 0.001 && report.replaced > 0.001)
  assert.equal(report.paused, 0)
  assert.deepEqual(
    report.detector.map((v) => v > 0.001),
    [true, false, true, false, true],
  )
  console.log('Playback recovery', report.states)
}

// Keep an identical unducked performance on the first stereo pair. Compare
// actual output during the detector pulse, then feed the ducked mix back
// into its own gain controls at full positive depth to stress the limiter.
async function checkDucking(page) {
  const report = await page.evaluate(async () => {
    const { createStudio, soundLibrary, Sidechain, named, liveSettings, chainPresets, addChainRoutes } =
      window.mixes
    const rate = 32000
    // The first Field player fades in over the substitute. The second joins
    // the shared loop at full gain. Let them settle before comparing levels.
    const preroll = 1
    const ctx = new OfflineAudioContext(4, (preroll + 6) * rate, rate)
    const sink = ctx.createChannelMerger(4)
    sink.connect(ctx.destination)
    // Both comparison tracks need the same first-play fade. A shared
    // player skips that fade on the second deck because a real transition
    // would crossfade it in. Share only the noise and impulse waveforms.
    const libraries = [soundLibrary(ctx), soundLibrary(ctx)]
    libraries[1].noise = libraries[0].noise
    libraries[1].gorge = libraries[0].gorge
    const decks = [0, 2].map((offset) => {
      const split = ctx.createChannelSplitter(2)
      const deck = createStudio(ctx, split, libraries[offset / 2])
      split.connect(sink, 0, offset)
      split.connect(sink, 1, offset + 1)
      return deck
    })
    await Promise.all(decks.map((deck) => deck.ready))
    const talk = chainPresets.find((p) => p.name === 'Talk-over')
    const base = {
      ...named('Hidden Sanctuary'),
      ...talk.patch,
      audioPad: 60,
      audioField: 50,
      audioResponse: 0,
      audioTapeBLevel: -60,
      audioMixDroneSolo: 1,
      audioMixFieldSolo: 1,
    }
    const duck = { ...base, ...addChainRoutes(base, talk) }
    const feedback = {
      ...base,
      chainGain: 48,
      chainDepth: 100,
      chainAdsr: 0,
      routes: { audioLevel: 16, audioToneMasterMid: 16, audioEqAGain: 16, audioEqTrim: 16, audioToneMasterHigh: 16 },
    }
    const key = ctx.createOscillator()
    key.frequency.value = 900
    key.start(preroll + 0.5)
    key.stop(preroll + 1.7)
    const chain = new Sidechain(
      () => (ctx.currentTime < preroll + 4 ? key : decks[1].output),
      () => duck,
    )
    await chain.connect('Mix')
    function tick(time) {
      const s = time < preroll + 4 ? duck : feedback
      chain.tick(s, 0.04)
      const live = liveSettings(s, { signalTime: time, time }, chain.value)
      decks[0].update(14, 8, base, time)
      decks[1].update(14, 8, live, time)
      for (const deck of decks) deck.schedule(time)
    }
    tick(0)
    await Promise.all(decks.map((deck) => deck.ready))
    if (decks.some((deck) => deck.readField()?.state !== 'loop')) throw Error('Talk-over needs both Field players')
    const pauses = []
    for (let i = 1; i < (preroll + 6) * 25; i++)
      pauses.push(
        ctx.suspend(i / 25).then(async () => {
          try {
            tick(i / 25)
          } finally {
            await ctx.resume()
          }
        }),
      )
    const [buffer] = await Promise.all([ctx.startRendering(), ...pauses])
    chain.disconnect()
    for (const deck of decks) deck.close()
    for (const library of libraries) library.close()
    function delta(start, end) {
      const energies = [0, 2].map((offset) => {
        let total = 0
        for (const ear of [0, 1]) {
          const pair = buffer.getChannelData(offset + ear)
          for (let i = (preroll + start) * rate; i < (preroll + end) * rate; i++) total += pair[i] ** 2
        }
        return total
      })
      return 10 * Math.log10(energies[1] / energies[0])
    }
    let peak = 0
    for (const ear of [2, 3])
      for (const x of buffer.getChannelData(ear).subarray(rate * (preroll + 4))) peak = Math.max(peak, Math.abs(x))
    return { before: delta(0.25, 0.45), during: delta(1, 1.6), after: delta(3.6, 3.96), peak }
  })
  console.log('Talk-over change (dB) and feedback peak', report)
  assert.ok(Math.abs(report.before) < 0.05)
  assert.ok(report.during < -3 && report.during > -8)
  assert.ok(Math.abs(report.after) < 0.2)
  assert.ok(report.peak > 0.6 && report.peak <= 0.7)
}
