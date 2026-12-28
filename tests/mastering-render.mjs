// Measure the actual Web Audio graph. These fixtures deliberately compute
// timing and transfer from the output samples without importing the DSP.
export async function checkMastering(page, source) {
  const report = await page.evaluate(async code => {
    const { createEqualizer, eqRecipes, eqCurve, audioNodes, createMixer, audioDefaults, SoundMixer } = await import(
      'data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(code)))
    )
    const flat = eqRecipes('audio').Flat
    const peak = pcm => pcm.reduce((m, v) => Math.max(m, Math.abs(v)), 0)
    const near = (actual, expected, tolerance, label) => {
      if (!(Math.abs(actual - expected) <= tolerance))
        throw Error(`${label} expected ${expected} ± ${tolerance}, measured ${actual}`)
    }
    const amplitude = .125
    function hit(ctx, input, left, right, offset = 0) {
      const node = ctx.createBufferSource()
      node.buffer = ctx.createBuffer(2, 128, ctx.sampleRate)
      node.buffer.getChannelData(0)[0] = left
      node.buffer.getChannelData(1)[0] = right
      node.connect(input)
      node.start(offset / ctx.sampleRate)
    }
    async function impulse(rate, settings, delay, polarity = 1, solo) {
      const ctx = new OfflineAudioContext(2, 24576, rate)
      const eq = createEqualizer(ctx, 'audio')
      eq.update(settings)
      eq.scope.monitor(solo)
      near(eq.seconds * rate, delay, 1e-6, 'reported EQ frames')
      eq.output.connect(ctx.destination)
      hit(ctx, eq.input, amplitude, polarity * amplitude)
      const pcm = await ctx.startRendering()
      eq.disconnect()
      return [pcm.getChannelData(0), pcm.getChannelData(1)]
    }
    function transfer(pcm, rate, hz, delay) {
      let real = 0, imag = 0
      const step = 2 * Math.PI * hz / rate
      for (let i = 0; i < pcm.length; i++) {
        real += pcm[i] * Math.cos(step * (i - delay))
        imag -= pcm[i] * Math.sin(step * (i - delay))
      }
      return { db: 20 * Math.log10(Math.hypot(real, imag) / amplitude), phase: Math.atan2(imag, real) }
    }

    let checks = 0, worstDb = 0, worstPhase = 0
    for (const rate of [44100, 48000]) {
      for (const engine of [1, 2, 3, 4]) {
        for (const doubled of [0, 1]) {
          const delay = engine === 1 ? 64 * doubled : 2 ** (engine + 9)
          const label = [rate, engine, doubled].join('/')
          // Cut and boost one ear while the other carries a reference
          // impulse. A displaced dry tap produces obvious comb filtering.
          const patch = {
            ...flat, audioEqEngine: engine, audioEqOversample: doubled, audioEqMix: 42, audioEqMode: 2,
            audioEqAType: 9, audioEqAHz: 90, audioEqCGain: 12, audioEqCHz: 1600, audioEqCQ: 1.25,
            audioEqFType: 10, audioEqFHz: 16200,
          }
          const [left, right] = await impulse(rate, patch, delay)
          right[delay] -= amplitude
          near(peak(right), 0, .00005, 'unaffected right ' + label)
          const hz = [90, 675, 1600, 8700, 16200, 18900]
          const predicted = eqCurve('audio', patch, hz, rate)
          for (const [i, frequency] of hz.entries()) {
            const { db, phase } = transfer(left, rate, frequency, delay)
            near(db, predicted[i], .035, label + ' at ' + frequency)
            worstDb = Math.max(worstDb, Math.abs(db - predicted[i]))
            if (engine >= 2) {
              near(phase, 0, .001, label + ' phase at ' + frequency)
              worstPhase = Math.max(worstPhase, Math.abs(phase))
            }
            // Independently require an audible boost, even if the preview
            // and the renderer ever share the same accidental bypass.
            if (frequency === 1600 && !(db > 6 && db < 8)) throw Error('Missing bell ' + label)
            checks++
          }
        }
      }
    }

    const rate = 48000
    // A preset and live trim may be applied before the graph starts.
    // Keep both weights up to date even if its kernel did not change.
    const startup = new OfflineAudioContext(2, 12288, rate)
    const initial = createEqualizer(startup, 'audio')
    const delayed = { ...flat, audioEqEngine: 4 }
    initial.update(delayed)
    initial.update({ ...delayed, audioEqTrim: -6, audioEqMix: 40 })
    initial.output.connect(startup.destination)
    hit(startup, initial.input, amplitude, amplitude)
    const trimmed = await startup.startRendering()
    near(trimmed.getChannelData(0)[8192], amplitude * (.6 + .4 * 10 ** (-6 / 20)), .00001, 'initial trim')
    initial.disconnect()
    const midSide = { ...flat, audioEqEngine: 3, audioEqMode: 1, audioEqSideCHz: 1200, audioEqSideCQ: .6 }
    const hunt = { lane: 1, band: 2, hunt: true }
    const rejected = await impulse(rate, midSide, 4096, 1, hunt)
    for (const ear of rejected) near(peak(ear), 0, 1e-6, 'Side hunt rejected centre')
    const [a, b] = await impulse(rate, midSide, 4096, -1, hunt)
    near(peak(a.map((v, i) => v + b[i])), 0, 1e-6, 'Side hunt polarity')
    near(transfer(a, rate, 1200, 4096).db, 0, .2, 'hunt centre')
    if (!(transfer(a, rate, 2400, 4096).db < -24)) throw Error('Hunt leaked an octave above')

    // Two different FIR latencies plus a third, clean strip. The first
    // three impulses cancel. The extra pulse proves the bus is audible.
    const ctx = new OfflineAudioContext(2, 16384, rate)
    const nodes = audioNodes(ctx)
    const main = nodes.gain(1)
    main.connect(ctx.destination)
    const mixer = createMixer(nodes, main, nodes.gain(0), main)
    const settings = {
      ...audioDefaults, audioFxFallsEqEngine: 4, audioFxDroneEqEngine: 2,
      effectChains: { Falls: ['EQ'], Drone: ['EQ', 'Glue'], Drums: [] },
    }
    mixer.update(settings)
    await mixer.ready
    near(mixer.timing.sources * rate, 8192, 1e-6, 'longest source')
    hit(ctx, mixer.inputs.Falls, .25, -.25)
    hit(ctx, mixer.inputs.Drone, -.125, .125)
    hit(ctx, mixer.inputs.Drums, -.125, .125)
    hit(ctx, mixer.inputs.Falls, .125, -.125, 512)
    const mix = await ctx.startRendering()
    mixer.close()
    for (const ear of [0, 1]) {
      const pcm = mix.getChannelData(ear)
      pcm[8192 + 512] -= ear ? -.125 : .125
      near(peak(pcm), 0, .0001, 'parallel source cancellation')
    }

    // Leave one strip on Max while the other trades its kernel for a
    // compensation tap, then drop the shared stage delay to zero.
    const live = new OfflineAudioContext(2, rate, rate)
    const liveNodes = audioNodes(live)
    const pair = createMixer(liveNodes, live.destination, liveNodes.gain(0), live.destination)
    const both = { ...settings, audioFxDroneEqEngine: 4 }
    pair.update(both)
    await pair.ready
    for (let i = 0; i < rate; i += 911) {
      hit(live, pair.inputs.Falls, amplitude, -amplitude, i)
      hit(live, pair.inputs.Drone, -amplitude, amplitude, i)
    }
    const retime = [
      [.24, { audioMixFallsBypass: 1 }],
      [.52, { audioMixFallsBypass: 1, audioMixDroneBypass: 1 }],
      [.64, { audioMixDroneBypass: 1 }],
    ].map(([time, patch]) => live.suspend(time).then(() => {
      pair.update({ ...both, ...patch })
      return live.resume()
    }))
    const [opposed] = await Promise.all([live.startRendering(), ...retime])
    pair.close()
    const residual = Math.max(peak(opposed.getChannelData(0)), peak(opposed.getChannelData(1)))
    near(residual, 0, .0001, 'live strip retiming')

    // Render the production deck transition twice. A flat Max on the
    // shared Master should give one delayed and trimmed copy of both decks,
    // including the crossover between two different carrier frequencies.
    async function blend(engine) {
      const context = new OfflineAudioContext(2, rate, rate)
      const studio = new SoundMixer(context)
      studio.output.connect(context.destination)
      const from = {
        ...audioDefaults, audioResponse: 0, audioLevel: 55, audioCarrier: 25, audioCarrierHz: 375,
        audioMixCarrierSolo: 1, audioMixCarrierTapeB: -60, routes: {}, macroMap: [], flow: 12, freeze: 0,
        effectChains: { Master: ['EQ'] }, audioLimiterBypass: 1, audioEqEngine: engine, audioEqTrim: engine ? -6 : 0,
      }
      const to = { ...from, audioCarrierHz: 750 }
      studio.update(12, 6, from, 0)
      await studio.ready
      const frames = Array.from({ length: 11 }, (_, i) => {
        const time = .22 + .032 * i
        return context.suspend(time).then(async () => {
          studio.transition(from, {
            mode: 'Dissolve', target: to, progress: i / 10, complete: i === 10, incoming: i > 5, settings: from,
          })
          studio.update(12, 6, i === 10 ? to : from, time)
          await studio.ready
          near(studio.timing.master * rate, engine ? 8192 : 0, 1e-5, 'shared Master delay')
          return context.resume()
        })
      })
      const [render] = await Promise.all([context.startRendering(), ...frames])
      studio.close()
      return render.getChannelData(0)
    }
    const reference = await blend(0), master = await blend(4)
    for (const start of [.16, .38, .72]) {
      if (peak(reference.subarray(start * rate, (start + .04) * rate)) < .001)
        throw Error('Missing carrier during deck blend')
    }
    const blendError = peak(master.map((v, i) => v - (reference[i - 8192] ?? 0) * 10 ** (-6 / 20)))
    near(blendError, 0, .0001, 'one shared Master across the deck blend')

    // Interrupt Max before its delayed fade starts. A stale scheduled
    // mute would interrupt the bypass long after the operator let go.
    const moving = new OfflineAudioContext(2, rate / 2, rate)
    const eq = createEqualizer(moving, 'audio')
    eq.update(flat)
    eq.output.connect(moving.destination)
    const tone = moving.createConstantSource()
    tone.offset.value = amplitude
    tone.connect(eq.input)
    tone.start()
    const changes = [
      [.04, { audioEqEngine: 4, audioEqCGain: 6 }],
      [.06, { audioEqEngine: 4, audioEqCGain: -4 }],
      [.08, { audioEqEngine: 4, audioEqBypass: 1 }],
    ].map(([time, patch]) => moving.suspend(time).then(() => {
      eq.update({ ...flat, ...patch })
      return moving.resume()
    }))
    const [output] = await Promise.all([moving.startRendering(), ...changes])
    near(eq.seconds, 0, 0, 'bypass latency')
    eq.disconnect()
    const deviation = peak(output.getChannelData(0).map(v => v - amplitude))
    near(deviation, 0, .00001, 'interrupting a warm kernel')
    return { checks, worstDb, worstPhase, deviation, residual, blendError }
  }, source)
  console.log('TIDEGLASS offline transfer, phase, Side hunt, parallel sources and bypass', report)
}
