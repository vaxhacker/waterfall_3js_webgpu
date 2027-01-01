import assert from 'node:assert/strict'

// Render identical passages twice. Move the controls on one running desk,
// then compare matching time windows. Comparing successive phrases of a
// recording (or watching just the source meter) can hide a dead control.
export async function checkSharedStrips(page) {
  const verse = '**/audio/scripture/firmament.mp3'
  const serve = route => route.fulfill({ path: 'packages/waterfall-core/public/audio/scripture/firmament.mp3', contentType: 'audio/mpeg' })
  await page.route(verse, serve)
  try {
    await renderStrips(page)
  } finally {
    await page.unroute(verse, serve)
  }
}

async function renderStrips(page) {
  const report = await page.evaluate(async () => {
    const { SoundMixer, defaults, instruments } = window.model
    const rate = 32000
    const warmup = 1.2, period = 0.6
    // Rivet's kick is repeatable. Its hats and snares use randomized noise.
    const kick = { audioBreakPattern: 2, audioBreakSnare: 0, audioBreakHats: 0,
      audioTempo: 200, audioSwing: 0, audioBreakDecay: 2 }
    const base = {
      ...defaults, audioResponse: 0, audioRoar: 0, audioSpray: 0, audioDrops: 0, audioField: 0,
      ...Object.fromEntries(Object.keys(defaults).filter(key => /^audioMix.+Tape[AB]$/.test(key)).map(key => [key, -60])),
      audioApolloNoise: 0, audioApolloFade: 0,
      // Keep the same reading throughout the comparisons, including its natural pauses.
      audioScriptureCollection: 4, audioScriptureCut: 18, audioScripturePitch: -12, audioScriptureWet: 70, audioScriptureDuck: 0,
      audioScriptureFeedback: 60, audioScriptureSpread: 0,
    }

    let meterError = 0
    async function passage(settings, edits, taps) {
      const frames = Math.round(rate * (warmup + edits.length * period))
      const ctx = new OfflineAudioContext(2 + 2 * taps.length, frames, rate)
      const desk = new SoundMixer(ctx)
      try {
        // Reuse the same frame, as live automation does. Restore each
        // control between trials so that no two edits mask each other.
        const frame = { ...base, ...settings }
        desk.update(16, 0, frame, 0)
        await desk.ready
        // An offline deck has no wall clock. Book the actual Rivet and
        // Infinity slices before rendering. Only the mixer changes below.
        if (frame.audioInfinity || frame.audioBeat)
          for (let t = .04; t < frames / rate; t += .04) desk.schedule(t)
        // Keep the genuine Master connection on channels 0/1. Extra pairs
        // record post-fader taps for measuring gain before bus saturation.
        const mux = ctx.createChannelMerger(ctx.destination.channelCount)
        mux.connect(ctx.destination)
        for (const [index, tap] of taps.entries()) {
          const split = ctx.createChannelSplitter(2)
          desk.scopeTap(tap).connect(split)
          split.connect(mux, 0, 2 + index * 2)
          split.connect(mux, 1, 3 + index * 2)
        }
        // Compare both meter needles against the PCM at each listen change.
        // Request the analysers before the first offline audio quantum.
        const listening = edits.some(edit => edit.listen)
        const tracks = ['Master', ...taps]
        const read = () => tracks.flatMap(id => [...desk.meterLevels(id)])
        const peaks = []
        if (listening) read()
        const stops = edits.map((_, i) => ctx.suspend(warmup + period * i))
        const audio = ctx.startRendering()
        let release
        for (const [i, { listen, ...edit }] of edits.entries()) {
          await stops[i]
          if (listening) peaks.push({ end: Math.round(ctx.currentTime * rate), values: read() })
          if (i === 0) {
            if (frame.audioApollo && desk.readVoice('Apollo')?.status !== 'receiving') throw Error('Missing APOLLO speech')
            if (frame.audioScripture && desk.readVoice('Scripture')?.status !== 'speaking') throw Error('Missing SCRIPTURE reading')
            if (frame.audioField && desk.readField()?.state !== 'loop') throw Error('Missing water recording')
          }
          Object.assign(frame, base, settings, edit)
          desk.update(16, 0, frame, ctx.currentTime)
          // Simulate a new listen press just before the old pointer lifts.
          const next = listen ? desk.monitor(instruments[listen].bus) : undefined
          release?.()
          release = next
          await desk.ready
          await ctx.resume()
        }
        const buffer = await audio
        for (const { end, values } of peaks) {
          const start = end - Math.round(rate * 2048 / 48000)
          for (const [channel, reading] of values.entries()) {
            let peak = 0
            const data = buffer.getChannelData(channel)
            for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(data[i]))
            meterError = Math.max(meterError, Math.abs(peak - reading))
          }
        }
        // Discard the first half of each interval for dezippering,
        // compressor lookahead, filter history and insert transfers.
        return edits.map((_, i) => {
          const end = Math.round(rate * (warmup + period * (i + 1)))
          const slice = n => buffer.getChannelData(n).subarray(end - rate * period / 2, end)
          return Object.fromEntries(tracks.map((tap, i) => [tap, [slice(i * 2), slice(i * 2 + 1)]]))
        })
      } finally {
        desk.close()
      }
    }
    // Report RMS ratios. The denominator always comes from an energized,
    // unedited route, even when measuring silence after a mute.
    function compare([l, r], [a, b]) {
      let left = 0, right = 0, side = 0, error = 0, reference = 0, fold = 0
      for (let i = 0; i < l.length; i++) {
        left += l[i] ** 2
        right += r[i] ** 2
        side += (l[i] - r[i]) ** 2
        reference += a[i] ** 2 + b[i] ** 2
        error += (a[i] - l[i]) ** 2 + (b[i] - r[i]) ** 2
        const mid = (a[i] + b[i]) / 2
        fold += (mid - l[i]) ** 2 + (mid - r[i]) ** 2
      }
      const relative = energy => Math.sqrt(energy / reference)
      return {
        level: relative(left + right), delta: relative(error), side: relative(side), fold: relative(fold),
        left: relative(left), right: relative(right), reference: Math.sqrt(reference / (2 * a.length)),
      }
    }

    async function trials(settings, cases, taps, { controls = {}, master } = {}) {
      const edits = Object.values(cases)
      const reference = await passage(settings, Object.keys(cases).map(key => controls[key] ?? {}), taps)
      const actual = await passage(settings, edits, taps)
      const readings = {}
      for (const [i, name] of Object.keys(cases).entries()) {
        if (master) reference[i].Master = master[i].Master
        readings[name] = Object.fromEntries(['Master', ...taps].map(tap =>
          [tap, compare(actual[i][tap], reference[i][tap])]))
      }
      return readings
    }

    const voices = {}
    for (const [source, id, band, other] of [
      ['Apollo', 'Apollo', 'Mid', 'Field'], ['Field', 'Field', 'High', 'Apollo'],
      ['Pad', 'Drone', 'Low', 'Brin'], ['Brin', 'Brin', 'Low', 'Drone'], ['City', 'City', 'Low', 'Drone'],
      ['Scripture', 'Scripture', 'Mid', 'Field'], ['Infinity', 'Infinity', 'Low', 'Drums'],
      ['Beat', 'Drums', 'Low', 'Infinity'],
    ]) {
      const settings = { [`audio${source}`]: 55, effectChains: { [id]: ['EQ'], Master: ['EQ'] } }
      if (id === 'Drums') Object.assign(settings, kick)
      const mix = `audioMix${id}`
      const tone = `audioTone${id}`
      const eq = `audioFx${id}Eq`
      const boost = { [tone + band]: 9 }
      const trim = { [`${eq}Trim`]: -12 }
      const cases = {
        control: { [`audioTone${other}Mid`]: 9, [`audioMix${other}Mute`]: 1 },
        boost,
        bypass: { ...boost, [`${tone}Bypass`]: 1 },
        trim: { ...boost, [`${tone}Bypass`]: 1, ...trim },
        eqBypass: { ...trim, [`${mix}Bypass`]: 1 },
        empty: { ...trim, ...boost, effectChains: { [id]: [], Master: [] } },
        width: { [`${eq}Mode`]: 1, [`${eq}Width`]: 0 },
        model: { [`${tone}Model`]: 1 },
        dry: { [`${mix}Dry`]: -12 },
        pan: { [`${mix}Pan`]: -100 },
        mute: { [`${mix}Solo`]: 1, [`${mix}Mute`]: 1 },
        otherSolo: { [`audioMix${other}Solo`]: 1 },
        bothSolo: { [`audioMix${other}Solo`]: 1, [`${mix}Solo`]: 1 },
        masterTone: { [`audioToneMaster${band}`]: -9 },
        masterVolume: { audioLevel: 0 },
        restored: {},
        masterBypass: { [`audioToneMaster${band}`]: -9, audioToneMasterBypass: 1 },
        masterTrim: { audioEqTrim: -12 },
        rackBypass: { ...trim, ...boost, [`${mix}Bypass`]: 1 },
      }
      // Bypassing inserts must leave the independent strip tone audible.
      const controls = { rackBypass: boost }
      if (source === 'Apollo') {
        // Moving the bell off speech should undo most of a 1 kHz boost.
        // With zero Mid gain moving Hz alone should leave speech unchanged.
        cases.sweep = { ...boost, audioToneApolloHz: 8000 }
        controls.sweep = boost
        cases.flatSweep = { audioToneApolloHz: 8000 }
      }
      voices[source] = { id, readings: await trials(settings, cases, [id], { controls }) }
    }
    // Feed A and B together, then isolate each one. Use a single short
    // echo on A to compare the waveform before/after changing the send.
    // The synthetic room on B has an independent noise tail on each desk.
    const both = {
      audioApollo: 55, audioMixApolloSolo: 1, audioMixApolloTapeA: 0, audioMixApolloTapeB: 0,
      audioTapeALevel: 0, audioTapeBLevel: 0,
      audioReturnEchoBeats: 0, audioReturnEchoMs: 80, audioReturnEchoCross: 0, audioReturnEchoFeedback: 0,
      effectChains: { Apollo: ['EQ'], TapeA: [], TapeB: [], Master: [] },
    }
    const wet = { audioMixApolloDry: -60 }
    const a = { ...wet, audioMixApolloTapeB: -60 }
    const cases = {
      wet,
      a,
      send: { ...a, audioMixApolloTapeA: -6 },
      level: { ...a, audioTapeALevel: -9 },
      eq: { ...a, audioFxApolloEqTrim: -12 },
      tone: { ...a, audioToneApolloMid: 9 },
      pan: { ...a, audioMixApolloPan: -100 },
      soloA: { audioTapeASolo: 1 },
      soloB: { audioTapeBSolo: 1 },
      mute: { audioMixApolloMute: 1, audioMixApolloSolo: 1 },
      returnsMuted: { ...wet, audioTapeAMute: 1, audioTapeBMute: 1 },
      otherSolo: { audioMixApolloSolo: 0, audioMixFieldSolo: 1 },
      off: { ...wet, audioMixApolloTapeA: -60, audioMixApolloTapeB: -60 },
    }
    const sends = await trials(both, cases, ['Apollo', 'TapeA', 'TapeB'])

    // Every former neighbour plays on the same desk.
    const apps = {
      field: 'Field', drone: 'Drone', drums: 'Drums', apollo: 'Apollo',
      scripture: 'Scripture', brin: 'Brin', city: 'City', infinity: 'Infinity',
    }
    const ids = Object.values(apps)
    const former = ['Field', 'Drone', 'Drums']
    const split = ids.filter(id => !former.includes(id))
    const ensemble = {
      ...kick, audioField: 45, audioPad: 34, audioBeat: 50, audioInfinity: 41,
      audioBrin: 67, audioCity: 70, audioApollo: 74, audioScripture: 65,
      effectChains: { ...Object.fromEntries(ids.map(id => [id, ['EQ']])), TapeA: [], TapeB: [], Master: [] },
    }
    const mix = (strips, field, value) => Object.fromEntries(strips.map(id => [`audioMix${id}${field}`, value]))
    // Give each channel a different gain, then reverse the order on the
    // faders so a crossed control cannot pass on an aggregate level change.
    const trim = Object.fromEntries(ids.map((id, i) => [`audioFx${id}EqTrim`, -i - 1]))
    const faders = Object.fromEntries(ids.map((id, i) => [`audioMix${id}Dry`, i - ids.length]))
    const saved = mix(former, 'Solo', 1)
    const moves = {
      unchanged: {},
      trim,
      bypass: { ...trim, ...mix(split, 'Bypass', 1) },
      faders,
      mute: mix(split, 'Mute', 1),
      solo: mix(split, 'Solo', 1),
      ...Object.fromEntries(Object.entries(apps).map(([listen, id]) => [id, { ...saved, listen }])),
      mutedListen: { ...saved, listen: 'infinity', audioMixInfinityMute: 1 },
      release: saved,
      restored: {},
    }
    // The monitored Master must match a separate pass with just that
    // channel soloed. Keep unedited references for every individual tap.
    const solos = Object.keys(moves).map(id => ids.includes(id) ? mix([id], 'Solo', 1) : {})
    const master = await passage(ensemble, solos, [])
    const together = await trials(ensemble, moves, ids, { master })

    // Leave all eight voices running, remove the direct signal and open
    // one send at a time. Muting that strip must also cut both returns.
    const routes = split.flatMap(id => {
      const a = mix([id], 'TapeA', 0), b = mix([id], 'TapeB', 0)
      return [
        { id, route: 'TapeA', edit: a },
        { id, route: 'TapeB', edit: b },
        { id, route: 'mute', edit: { ...a, ...b, ...mix([id], 'Mute', 1) } },
      ]
    })
    const wetOnly = await passage({ ...ensemble, ...mix(ids, 'Dry', -60), audioTapeALevel: 0, audioTapeBLevel: 0,
      audioReturnEchoBeats: 0, audioReturnEchoMs: 80, audioReturnEchoFeedback: 0 },
      routes.map(({ edit }) => edit), ['TapeA', 'TapeB'])
    const rms = ([l, r]) => Math.sqrt(l.reduce((sum, x, i) => sum + x*x + r[i]**2, 0) / (2*l.length))
    const returns = routes.map(({ id, route }, i) => {
      const { Master, TapeA, TapeB } = wetOnly[i]
      return { id, route, master: rms(Master), a: rms(TapeA), b: rms(TapeB) }
    })
    return { voices, sends, together, former, split, returns, meterError }
  })

  const db = ratio => 20 * Math.log10(ratio)
  const quiet = 0.001
  const boosts = {}
  for (const [source, { id, readings }] of Object.entries(report.voices)) {
    for (const [name, taps] of Object.entries(readings)) {
      const dry = taps[id], master = taps.Master
      const label = `${source} ${name} ${JSON.stringify(taps)}`
      assert.ok(dry.reference > 0.0001 && master.reference > 0.0001, label)
      assert.ok(dry.level < 4 && master.level < 4, label)
      if (['control', 'bypass', 'eqBypass', 'bothSolo', 'restored', 'masterBypass', 'rackBypass', 'flatSweep'].includes(name)) {
        assert.ok(dry.delta < quiet && master.delta < quiet, label)
      } else if (name === 'boost' || name === 'empty') {
        assert.ok(dry.level > 1.05 && master.level > 1.05, label)
      } else if (name === 'model') {
        assert.ok(dry.delta > 0.005 && master.delta > 0.005, label)
      } else if (name === 'trim' || name === 'dry') {
        assert.ok(Math.abs(db(dry.level) + 12) < 0.02 && Math.abs(db(master.level) + 12) < 1, label)
      } else if (name === 'width') {
        assert.ok(dry.fold < quiet && master.side < quiet && master.level > 0.1, label)
        if (source === 'Apollo') assert.ok(master.delta < quiet, label)
        if (['Field', 'Pad', 'City'].includes(source)) assert.ok(master.delta > 0.05, label)
      } else if (name === 'pan') {
        for (const tap of [dry, master]) assert.ok(tap.left > 0.1 && tap.right < quiet, label)
      } else if (name === 'mute' || name === 'otherSolo') {
        assert.ok(dry.level < quiet && master.level < quiet, label)
      } else if (name === 'masterTone') {
        assert.ok(dry.delta < quiet && master.level > 0.1 && master.level < 0.97, label)
      } else if (name === 'masterTrim') {
        assert.ok(dry.delta < quiet && Math.abs(db(master.level) + 12) < 1, label)
      } else if (name === 'sweep') {
        assert.ok(dry.level > 0.2 && dry.level < 0.9 && master.level > 0.2 && master.level < 0.9, label)
      } else if (name === 'masterVolume') {
        assert.ok(dry.delta < quiet && master.level < quiet, label)
      } else assert.fail(label)
    }
    boosts[source] = db(readings.boost.Master.level).toFixed(2)
  }
  const { sends } = report
  for (const [name, taps] of Object.entries(sends)) {
    const { Apollo, Master, TapeA, TapeB } = taps
    const label = `${name} ${JSON.stringify(taps)}`
    for (const tap of Object.values(taps)) assert.ok(tap.reference > 0.0001, label)
    assert.ok(Apollo.level < quiet, label)
    if (['mute', 'returnsMuted', 'otherSolo', 'off'].includes(name)) {
      assert.ok(Master.level < quiet && TapeA.level < quiet && TapeB.level < quiet, label)
    } else {
      assert.ok(Master.level > 0.02, label)
      assert.ok(name === 'soloB' ? TapeA.level < quiet : TapeA.level > 0.1, label)
      assert.ok(['wet', 'soloB'].includes(name) ? TapeB.level > 0.05 : TapeB.level < quiet, label)
    }
  }
  for (const name of ['wet', 'a', 'soloA']) assert.ok(sends[name].TapeA.delta < quiet, name)
  for (const [name, gain] of [['send', -6], ['level', -9], ['eq', -12]])
    assert.ok(Math.abs(db(sends[name].TapeA.level) - gain) < 0.02, name)
  assert.ok(sends.tone.TapeA.level > 1.05 && sends.pan.TapeA.right < quiet && sends.pan.Master.right < quiet)
  const { former, split, together, returns, meterError } = report
  const ids = [...former, ...split]
  const opened = { mute: former, release: former, solo: split, mutedListen: [],
    ...Object.fromEntries(ids.map(id => [id, [id]])) }
  let leakage = 0
  for (const [move, taps] of Object.entries(together)) {
    const audible = opened[move] ?? ids
    for (const [i, id] of ids.entries()) {
      const tap = taps[id]
      const label = `${move} → ${id} ${JSON.stringify(tap)}`
      assert.ok(tap.reference > .0001, label)
      if (!audible.includes(id)) {
        assert.ok(tap.level < quiet, label)
        leakage = Math.max(leakage, tap.level)
      } else if (move === 'faders') assert.ok(Math.abs(db(tap.level) - (i - ids.length)) < .02, label)
      else if (move === 'trim' || (move === 'bypass' && former.includes(id)))
        assert.ok(Math.abs(db(tap.level) + i + 1) < .02, label)
      else assert.ok(tap.delta < quiet, label)
    }
    const master = taps.Master
    assert.ok(master.reference > .0001 && (audible.length ? master.level > .0001 : master.level < quiet),
      `${move} Master ${JSON.stringify(master)}`)
    if (ids.includes(move) || move === 'unchanged' || move === 'restored')
      assert.ok(master.delta < quiet, `${move} monitor ${JSON.stringify(master)}`)
  }
  for (const result of returns) {
    const { route, master, a, b } = result
    const label = JSON.stringify(result)
    assert.ok(route === 'TapeA' ? a > 1e-5 : a < 1e-6, label)
    assert.ok(route === 'TapeB' ? b > 1e-5 : b < 1e-6, label)
    assert.ok(route === 'mute' ? master < 1e-6 : master > 1e-5, label)
  }
  assert.ok(meterError < 1e-6, `Stereo meter error ${meterError}`)
  console.log('Eight simultaneous strips · peak meter error', meterError, 'closed strip relative RMS', leakage,
    'worst monitor vs solo relative error', Math.max(...ids.map(id => together[id].Master.delta)))
  console.log('Independent channels · Master gain dB with +9 dB in the source band', boosts,
    '· APOLLO echo send, return and insert dB', ['send', 'level', 'eq'].map(key => db(sends[key].TapeA.level).toFixed(2)))
}
