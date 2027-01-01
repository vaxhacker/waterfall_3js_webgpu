// Measure the actual Web Audio graph. These fixtures deliberately compute
// timing and transfer from the output samples without importing the DSP.
export async function checkMastering(page, source) {
  const report = await page.evaluate(async code => {
    const { createEqualizer, eqRecipes, eqCurve, filterChoices, audioNodes, createMixer, audioDefaults, SoundMixer } = await import(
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

    const engines = [1, 2, 3, 4, 5, 6, 7, 8, 9]
    const linear = engine => engine >= 2 && engine <= 8 && engine !== 5
    // Written out from the saved engine numbers, without asking the EQ.
    const engineFrames = (engine, doubled, converter = 64) => engine === 9 ? 32
      : linear(engine) ? 2048 << (engine - (engine > 5 ? 6 : 2)) : doubled ? converter : 0
    let checks = 0, worstDb = 0, worstPhase = 0
    for (const rate of [44100, 48000]) {
      for (const engine of engines) {
        for (const doubled of [0, 1]) {
          const delay = engineFrames(engine, doubled)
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
            if (linear(engine)) {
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

    // Every slope above 12 dB per octave, and the 6 dB ones, as rendered.
    let slopeChecks = 0, worstSlope = 0
    for (const engine of [0, 5, 9]) {
      const results = await Promise.all(filterChoices.map(async ([label, type], shape) => {
        if (shape < 11) return
        const patch = { ...flat, audioEqEngine: engine, audioEqCType: shape, audioEqCHz: 1600, audioEqCGain: 12, audioEqCQ: 1.2 }
        const [left, right] = await impulse(48000, patch, engine === 9 ? 32 : 0)
        near(peak(left.map((v, i) => v - right[i])), 0, 0, label + ' channels')
        const hz = [150, 500, 1100, 1600, 2300, 6000, 15000], predicted = eqCurve('audio', patch, hz, 48000)
        const heard = hz.map(frequency => transfer(left, 48000, frequency, engine === 9 ? 32 : 0).db)
        for (const [i, frequency] of hz.entries()) {
          if (predicted[i] < -80) continue
          near(heard[i], predicted[i], .035, [label, 'engine', engine, 'at', frequency].join(' '))
          worstSlope = Math.max(worstSlope, Math.abs(heard[i] - predicted[i]))
          slopeChecks++
        }
        // The corner, from the definition of each shape.
        // Q lifts the corner of a cut. A 6 dB one has no Q, and a shelf is half way.
        const lift = label.endsWith('· 6 dB/oct') ? 0 : 20 * Math.log10(1.2)
        near(heard[3], type.endsWith('pass') ? -3.01 + lift : type === 'peaking' ? 12 : 6, .1, label + ' corner')
      }))
      if (results.length !== filterChoices.length) throw Error('Missing slopes')
    }

    // At low host rates the longer converter needs 256 dry frames.
    // Mid/Side width is applied to the wet Side before stereo decoding.
    // Measure the actual two output impulses, including a partial dry mix.
    let matrixChecks = 0
    for (const hz of [16000, 32000, 44100, 48000]) {
      for (const engine of engines) {
        const frames = engineFrames(engine, 1, hz < 44100 ? 256 : 64)
        for (const width of [0, 160]) {
          const patch = { ...flat, audioEqMode: 1, audioEqEngine: engine, audioEqOversample: 1,
            audioEqWidth: width, audioEqMix: 60, audioEqTrim: -6 }
          // A hard-left impulse contains equal Mid and Side. This predicts
          // the decoded right channel independently of the preview.
          const pair = await impulse(hz, patch, frames, 0)
          for (const ear of [0, 1]) {
            const dry = ear ? 0 : .4
            const wet = .6 * 10 ** (-6 / 20) * (1 + (ear ? -1 : 1) * width / 100) / 2
            pair[ear][frames] -= amplitude * (dry + wet)
            near(peak(pair[ear]), 0, .00001, 'M/S dry alignment ' + [hz, engine, width, ear].join('/'))
            matrixChecks++
          }
        }
      }
    }

    const rate = 48000
    // This bell takes seconds to decay. A 16k finite substitute at 48 kHz
    // misses almost half the requested boost and leaves a very audible notch.
    async function lowBass(loaded) {
      const bass = new OfflineAudioContext(2, 12 * rate, rate)
      const bassEQ = createEqualizer(bass, 'audio')
      if (loaded) {
        bassEQ.update({ ...flat, audioEqEngine: 1 })
        await bassEQ.ready
        // A silent installation failure would exercise the fallback twice.
        bass.createIIRFilter = () => { throw Error('Missing recursive worklet after warmup') }
      }
      bassEQ.update({
        ...flat, audioEqEngine: 1, audioEqOversample: 1, audioEqMode: 2, audioEqBGain: 1e-17,
        audioEqCHz: 20, audioEqCGain: 24, audioEqCQ: 20,
        audioEqSideCHz: 20, audioEqSideCType: 3, audioEqSideCQ: 20,
      })
      bassEQ.output.connect(bass.destination)
      hit(bass, bassEQ.input, amplitude, amplitude)
      const ringing = await bass.startRendering()
      bassEQ.disconnect()
      const boost = transfer(ringing.getChannelData(0), rate, 20, 64).db
      const notch = transfer(ringing.getChannelData(1), rate, 20, 64).db
      near(boost, 24, .005, '2× recursive bass boost')
      if (!(notch < -90)) throw Error('2× 20 Hz notch reached ' + notch + ' dB')
      return { boost, notch }
    }
    const fallback = await lowBass(false)
    const liveEdit = await lowBass(true)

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
    const live = new OfflineAudioContext(2, 1.4 * rate, rate)
    const liveNodes = audioNodes(live)
    const pair = createMixer(liveNodes, live.destination, liveNodes.gain(0), live.destination)
    const both = { ...settings, audioFxDroneEqEngine: 4 }
    pair.update(both)
    await pair.ready
    for (let i = 0; i < live.length; i += 911) {
      hit(live, pair.inputs.Falls, amplitude, -amplitude, i)
      hit(live, pair.inputs.Drone, -amplitude, amplitude, i)
    }
    const retime = [
      [.24, { audioMixFallsBypass: 1 }],
      [.26, { audioMixFallsBypass: 1, audioMixDroneBypass: 1 }],
      // Both warm from zero. Reverse Drone alone before the shared
      // handoff, then supersede a pending change in the other direction.
      [.40, {}],
      [.50, { audioMixDroneBypass: 1 }],
      [.86, { audioFxFallsEqEngine: 3, audioMixDroneBypass: 1 }],
      [.92, { audioFxFallsEqEngine: 3 }],
    ].map(([time, patch]) => live.suspend(time).then(() => {
      pair.update({ ...both, ...patch })
      return live.resume()
    }))
    const [opposed] = await Promise.all([live.startRendering(), ...retime])
    pair.close()
    const residual = Math.max(peak(opposed.getChannelData(0)), peak(opposed.getChannelData(1)))
    near(residual, 0, .0001, 'live strip retiming')

    const carrier = {
      ...audioDefaults, audioResponse: 0, audioLevel: 55, audioCarrier: 25, audioCarrierHz: 375,
      audioMixCarrierSolo: 1, audioMixCarrierTapeB: -60, routes: {}, macroMap: [], flow: 12, freeze: 0,
      effectChains: { Master: ['EQ'] }, audioLimiterBypass: 1,
    }

    // At 375 Hz, 8192 frames are exactly 64 cycles. An unchanged trim
    // must hold throughout a live edit, even while Max is priming.
    async function changeEngine(max) {
      const change = new OfflineAudioContext(2, rate, rate)
      const single = new SoundMixer(change)
      single.output.connect(change.destination)
      const quiet = { ...carrier, audioEqEngine: 0, audioEqTrim: -12 }
      single.update(12, 6, quiet, 0)
      await single.ready
      const edits = [[.3, max], [.56, max], [.84, 0]].map(([time, engine]) => change.suspend(time).then(async () => {
        const Master = time < .56 ? ['EQ'] : ['EQ', 'Glue']
        single.update(12, 6, { ...quiet, audioEqEngine: engine, audioGlueBypass: 1, effectChains: { Master } }, time)
        await single.ready
        near(single.timing.master * rate, engine ? 8192 : 0, 1e-5, 'live Master delay')
        return change.resume()
      }))
      const [switched] = await Promise.all([change.startRendering(), ...edits])
      single.close()
      return switched.getChannelData(0)
    }
    const control = await changeEngine(0)
    const wave = await changeEngine(4)
    // The cue is still fading in when the switch starts. Compare to the
    // same cue at the same gain, without an engine change.
    if (peak(control) < .001) throw Error('Muted carrier before Master edit')
    const surge = peak(wave) / peak(control)
    near(surge, 1, .01, 'Master trim through engine changes')
    near(peak(wave.subarray(.3 * rate, .45 * rate).map((v, i) => v - control[i + .3 * rate])),
      0, .00001, 'Master trim while priming')

    // Render the production deck transition twice. A flat Max on the
    // shared Master should give one delayed and trimmed copy of both decks,
    // including the crossover between two different carrier frequencies.
    async function blend(engine, modulated = false) {
      const context = new OfflineAudioContext(2, rate, rate)
      const studio = new SoundMixer(context, modulated ? scene =>
        scene.audioCarrierHz === 750 ? { settings: { ...scene, audioEqEngine: 4 } } : undefined : undefined)
      studio.output.connect(context.destination)
      const from = { ...carrier, audioEqEngine: engine, audioEqTrim: engine ? -6 : 0 }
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
    // Both saved scenes are Classic. A live mapping on just the incoming
    // deck must not put the two carriers on different clocks.
    const mapped = await blend(0, true)
    near(peak(mapped.map((v, i) => v - reference[i])), 0, .0001, 'mapped engine during dissolve')
    const blendError = peak(master.map((v, i) => v - (reference[i - 8192] ?? 0) * 10 ** (-6 / 20)))
    near(blendError, 0, .0001, 'one shared Master across the deck blend')

    // Simulate an automation lane reusing one mutable settings frame.
    // The last edit lands inside Max's first warm-up period, then the UI
    // stops sending updates. Nothing else should have to flush the queue.
    const automation = new OfflineAudioContext(2, rate, rate)
    const sweep = createEqualizer(automation, 'audio')
    const frame = { ...flat, audioEqEngine: 4, audioEqOversample: 1, audioEqCHz: 1000, audioEqCQ: 1 }
    sweep.update(frame)
    const testTone = automation.createOscillator()
    testTone.frequency.value = 1000
    const drive = automation.createGain()
    drive.gain.value = amplitude
    testTone.connect(drive).connect(sweep.input)
    sweep.output.connect(automation.destination)
    testTone.start()
    const steps = Array.from({ length: 24 }, (_, i) => automation.suspend(.2 + .005 * i).then(() => {
      frame.audioEqCGain = i === 23 ? -9 : i % 2 ? 6 : -3
      frame.audioEqTrim = i === 23 ? -3 : 0
      frame.audioEqMix = i === 23 ? 75 : 100
      sweep.update(frame)
      return automation.resume()
    }))
    // Offline rendering can finish before the control thread receives
    // the marker's ended event. Yield after the first handoff without
    // sending any further settings, just as the live audio clock would.
    const handoff = automation.suspend(.48).then(async () => {
      await new Promise(resolve => setTimeout(resolve, 0))
      await automation.resume()
    })
    const [automated] = await Promise.all([automation.startRendering(), handoff, ...steps])
    sweep.disconnect()
    // The final 100 ms holds exactly 100 cycles. An analytical RMS target
    // catches both a stale kernel and a stale dry/wet or trim value.
    const target = amplitude * Math.SQRT1_2 * (.25 + .75 * 10 ** (-12 / 20))
    for (const ear of [0, 1]) {
      const last = automated.getChannelData(ear).subarray(-rate / 10)
      const rms = Math.sqrt(last.reduce((sum, v) => sum + v * v, 0) / last.length)
      near(rms, target, .0001, 'last queued EQ edit, channel ' + ear)
    }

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
    return { checks, matrixChecks, worstDb, worstPhase, deviation, residual, blendError, fallback, liveEdit, surge }
  }, source)
  await (await import('./mastering-capture.mjs')).checkMasteringCapture(page, source)
  console.log('TIDEGLASS offline transfer, phase, Side hunt, parallel sources and bypass', report)
}
