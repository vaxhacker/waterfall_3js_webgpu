import assert from 'node:assert/strict'

// Render identical passages twice. Move the controls on one running desk,
// then compare matching time windows. Comparing successive phrases of a
// recording (or watching just the source meter) can hide a dead control.
export async function checkSharedStrips(page) {
  const report = await page.evaluate(async () => {
    const { SoundMixer, defaults } = window.model
    const rate = 32000
    const warmup = 1.2, period = 0.6
    const base = {
      ...defaults, audioResponse: 0, audioRoar: 0, audioSpray: 0, audioDrops: 0, audioField: 0,
      audioMixFieldTapeA: -60, audioMixFieldTapeB: -60, audioMixDroneTapeA: -60, audioMixDroneTapeB: -60,
      audioApolloNoise: 0, audioApolloFade: 0,
    }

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
        const stops = edits.map((_, i) => ctx.suspend(warmup + period * i))
        const audio = ctx.startRendering()
        for (const [i, edit] of edits.entries()) {
          await stops[i]
          if (i === 0) {
            if (frame.audioApollo && desk.readVoice('Apollo')?.status !== 'receiving') throw Error('Missing APOLLO speech')
            if (frame.audioField && desk.readField()?.state !== 'loop') throw Error('Missing water recording')
          }
          Object.assign(frame, base, settings, edit)
          desk.update(16, 0, frame, ctx.currentTime)
          await desk.ready
          await ctx.resume()
        }
        const buffer = await audio
        // Discard the first half of each interval for dezippering,
        // compressor lookahead, filter history and insert transfers.
        const tracks = ['Master', ...taps]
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

    async function trials(settings, cases, taps, controls = {}) {
      const edits = Object.values(cases)
      const reference = await passage(settings, Object.keys(cases).map(key => controls[key] ?? {}), taps)
      const actual = await passage(settings, edits, taps)
      const readings = {}
      for (const [i, name] of Object.keys(cases).entries()) {
        readings[name] = Object.fromEntries(['Master', ...taps].map(tap =>
          [tap, compare(actual[i][tap], reference[i][tap])]))
      }
      return readings
    }

    const voices = {}
    for (const [source, id, band] of [
      ['Apollo', 'Field', 'Mid'], ['Field', 'Field', 'High'],
      ['Pad', 'Drone', 'Low'], ['Brin', 'Drone', 'Low'], ['City', 'Drone', 'Low'],
    ]) {
      const settings = { [`audio${source}`]: 55, effectChains: { [id]: ['EQ'], Master: ['EQ'] } }
      const other = id === 'Field' ? 'Drone' : 'Field'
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
        cases.sweep = { ...boost, audioToneFieldHz: 8000 }
        controls.sweep = boost
        cases.flatSweep = { audioToneFieldHz: 8000 }
      }
      voices[source] = { id, readings: await trials(settings, cases, [id], controls) }
    }
    // Feed A and B together, then isolate each one. Use a single short
    // echo on A to compare the waveform before/after changing the send.
    // The synthetic room on B has an independent noise tail on each desk.
    const both = {
      audioApollo: 55, audioMixFieldSolo: 1, audioMixFieldTapeA: 0, audioMixFieldTapeB: 0,
      audioTapeALevel: 0, audioTapeBLevel: 0,
      audioReturnEchoBeats: 0, audioReturnEchoMs: 80, audioReturnEchoCross: 0, audioReturnEchoFeedback: 0,
      effectChains: { Field: ['EQ'], TapeA: [], TapeB: [], Master: [] },
    }
    const wet = { audioMixFieldDry: -60 }
    const a = { ...wet, audioMixFieldTapeB: -60 }
    const cases = {
      wet,
      a,
      send: { ...a, audioMixFieldTapeA: -6 },
      level: { ...a, audioTapeALevel: -9 },
      eq: { ...a, audioFxFieldEqTrim: -12 },
      tone: { ...a, audioToneFieldMid: 9 },
      pan: { ...a, audioMixFieldPan: -100 },
      soloA: { audioTapeASolo: 1 },
      soloB: { audioTapeBSolo: 1 },
      mute: { audioMixFieldMute: 1, audioMixFieldSolo: 1 },
      returnsMuted: { ...wet, audioTapeAMute: 1, audioTapeBMute: 1 },
      otherSolo: { audioMixFieldSolo: 0, audioMixDroneSolo: 1 },
      off: { ...wet, audioMixFieldTapeA: -60, audioMixFieldTapeB: -60 },
    }
    return { voices, sends: await trials(both, cases, ['Field', 'TapeA', 'TapeB']) }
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
    const { Field, Master, TapeA, TapeB } = taps
    const label = `${name} ${JSON.stringify(taps)}`
    for (const tap of Object.values(taps)) assert.ok(tap.reference > 0.0001, label)
    assert.ok(Field.level < quiet, label)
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
  console.log('Shared channels · Master gain dB with +9 dB in the source band', boosts,
    '· APOLLO echo send, return and insert dB', ['send', 'level', 'eq'].map(key => db(sends[key].TapeA.level).toFixed(2)))
}
