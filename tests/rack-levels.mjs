import assert from 'node:assert/strict'

// Inspect real nodes in the existing audio-browser fixture. For a fixed
// stereo tone, playing, folding and moving a meter must never change PCM.
export async function checkRackLevels(page, source) {
  const report = await page.evaluate(async source => {
    const { audioDefaults, audioNodes, createMixer, tapeRack, SoundMixer } =
      await import(`data:text/javascript;base64,${btoa(unescape(encodeURIComponent(source)))}`)
    const order = ['Tape', 'EQ', 'Glue', 'Reverb', 'BLKH0LE']
    const stages = ['Source', 'Channel', ...order, undefined]
    const base = {
      ...audioDefaults, audioMixFallsSolo: 1, audioMixFallsPan: 0, audioMixFallsDry: -12,
      audioMixFallsTapeA: -60, audioMixFallsTapeB: -60,
      audioToneFallsMid: 6, audioToneFallsHz: 1000, audioFxFallsEqTrim: -9,
      audioFxFallsTapeBypass: 1, audioFxFallsGlueBypass: 1,
      audioFxFallsReverbBypass: 1, audioFxFallsHoleBypass: 1,
    }
    const capture = (desk, id, names = stages) => Object.fromEntries(names.map(stage =>
      [stage ?? 'Output', [...desk.meterLevels(id, stage)]]))
    const peak = x => x.reduce((p, v) => Math.max(p, Math.abs(v)), 0)
    const tone = (ctx, target) => {
      const voice = ctx.createBufferSource()
      voice.buffer = ctx.createBuffer(2, ctx.length, ctx.sampleRate)
      for (const [ear, gain] of [.125, -.03125].entries()) {
        const pcm = voice.buffer.getChannelData(ear)
        for (let i = 0; i < pcm.length; i++) pcm[i] = gain * Math.sin(i * 2000 * Math.PI / ctx.sampleRate)
      }
      voice.connect(target)
      voice.start()
    }
    async function strip(rate, inspect) {
      const ctx = new OfflineAudioContext(2, rate, rate)
      const desk = createMixer(audioNodes(ctx), ctx.destination, ctx.createGain(), ctx.destination)
      tone(ctx, desk.inputs.Falls)
      const route = (effects, patch = {}) => desk.update({ ...base, effectChains: { Falls: effects }, ...patch })
      route(order)
      const split = ctx.createChannelSplitter.bind(ctx)
      const connected = new Set()
      ctx.createChannelSplitter = (...args) => {
        const node = split(...args)
        connected.add(node)
        const disconnect = node.disconnect.bind(node)
        node.disconnect = (...ports) => { connected.delete(node); disconnect(...ports) }
        return node
      }
      const read = () => inspect && capture(desk, 'Falls')
      read()
      read()
      const taps = connected.size
      const at = [.25, .5, .75].map(t => ctx.suspend(t))
      const rendered = ctx.startRendering()
      const snapshots = []
      const retained = []
      for (const [effects, patch] of [
        [['EQ', 'Tape'], {}], [['EQ'], { audioMixFallsBypass: 1 }], [[], { audioMixFallsMute: 1 }],
      ]) {
        await at.shift()
        snapshots.push(read())
        route(effects, patch)
        read()
        retained.push(connected.size)
        await ctx.resume()
      }
      const pcm = await rendered
      snapshots.push(read())
      desk.close()
      return { taps, retained, remaining: connected.size, snapshots, pcm }
    }
    const rates = []
    for (const rate of [44100, 48000, 96000]) {
      const plain = await strip(rate, false)
      const metered = await strip(rate, true)
      const error = Math.max(...[0, 1].map(ear => {
        const ref = plain.pcm.getChannelData(ear)
        return peak(metered.pcm.getChannelData(ear).map((v, i) => v - ref[i]))
      }))
      rates.push({ rate, error, idle: plain.taps, taps: metered.taps, remaining: metered.remaining,
        retained: metered.retained, snapshots: metered.snapshots })
    }

    // Both return generators feed a separate strip before the return fader.
    const ctx = new OfflineAudioContext(2, 24000, 48000)
    const nodes = audioNodes(ctx)
    const tape = tapeRack(nodes, ctx.destination)
    const desk = createMixer(nodes, ctx.destination, tape.b.input, ctx.destination, tape)
    tone(ctx, desk.inputs.Falls)
    desk.update({ ...base, audioMixFallsDry: -60, audioMixFallsTapeA: 0, audioMixFallsTapeB: 0,
      audioTapeAHeadBypass: 1, audioTapeALevel: -9, audioTapeBLevel: -9, audioTapeBHeadBypass: 1,
      audioReturnEchoBeats: 0, audioReturnEchoMs: 40, audioReturnEchoFeedback: 0,
      audioReturnReverbBypass: 0, audioReturnEchoBypass: 0, audioRoom: 0,
      audioFxTapeAEqTrim: -5, audioFxTapeBEqTrim: -5,
      effectChains: { Falls: [], TapeA: ['EQ'], TapeB: ['EQ'] } })
    await tape.ready
    const returns = () => ['TapeA', 'TapeB'].map(id => capture(desk, id, ['Source', 'Channel', 'EQ', undefined]))
    returns()
    await ctx.startRendering()
    const aux = returns()
    tape.close()
    desk.close()

    // Place EQ on each side of the crossfader using the actual Master.
    const masters = []
    for (const crossed of [false, true]) {
      const context = new OfflineAudioContext(2, 24000, 48000)
      const studio = new SoundMixer(context)
      const effects = crossed ? ['Reverb', 'EQ', 'Converter'] : ['EQ', 'Reverb', 'Converter']
      studio.update(1, 0, { ...audioDefaults, audioMixCarrierSolo: 1, audioMixCarrierTapeB: -60,
        audioMixCarrierTapeA: -60, audioCarrier: 10, audioCarrierHz: 1000, audioResponse: 0,
        effectChains: { Master: effects }, audioEqTrim: -6, audioFxMasterReverbBypass: 0,
        audioFxMasterReverbMix: 20, audioLimiterBypass: 1, audioConverterBypass: 1 }, 0)
      await studio.ready
      const read = () => capture(studio, 'Master', ['Source', 'Channel', ...effects, 'Limiter', undefined])
      read()
      await context.startRendering()
      const levels = read()
      studio.silence()
      masters.push({ crossed, levels, stopped: Object.values(read()).flat().every(v => !v) })
      studio.close()
    }
    return { rates, aux, masters }
  }, source)

  function change(before, after, expected) {
    for (const ear of [0, 1]) {
      const db = 20 * Math.log10(after[ear] / before[ear])
      assert.ok(Math.abs(db - expected) < .05, `${db} dB vs ${expected} dB for ear ${ear}`)
    }
  }
  for (const { error, idle, taps, remaining, retained, snapshots } of report.rates) {
    assert.equal(error, 0, 'listening must not alter a single sample')
    assert.equal(idle, 0)
    assert.equal(taps, 8, 'multiple views share each tap')
    // The final edit can retain only the shared source and fader, two
    // tone stages and the fading EQ. Older paths must be disconnected.
    assert.ok(retained.at(-1) <= 5, 'retired taps accumulated after moving and removing inserts')
    assert.equal(remaining, 0)
    const [before, after, bypass, mute] = snapshots
    change([.125, .03125], before.Source, 0)
    change(before.Source, before.Channel, 6)
    change(before.Channel, before.Tape, 0)
    change(before.Tape, before.EQ, -9)
    for (const stage of ['Glue', 'BLKH0LE', 'Reverb']) change(before.EQ, before[stage], 0)
    change(before.EQ, before.Output, -12)
    change(after.Channel, after.Tape, -9)
    change(after.EQ, after.Tape, 0)
    change(bypass.Channel, bypass.EQ, 0)
    assert.deepEqual(bypass.Tape, [0, 0])
    change(before.Source, mute.Source, 0)
    assert.deepEqual(mute.Output, [0, 0])
  }
  for (const aux of report.aux) {
    change(aux.Source, aux.Channel, 0)
    change(aux.Channel, aux.EQ, -5)
    change(aux.EQ, aux.Output, -9)
  }
  for (const { crossed, levels, stopped } of report.masters) {
    assert.ok(stopped)
    change(crossed ? levels.Reverb : levels.Channel, levels.EQ, -6)
    change(crossed ? levels.EQ : levels.Reverb, levels.Converter, 0)
    change(levels.Converter, levels.Limiter, 0)
    change(levels.Limiter, levels.Output, 0)
  }
  return report
}

// Supply steady reference levels to test UI lifetime independently of a
// browser's audio-device permission and of any particular scene rhythm.
export async function checkRackHeaders(mixer) {
  await checkRackRecovery(mixer.page())
  const result = await mixer.evaluate(async el => {
    const pane = el.shadowRoot.querySelector('.editor')
    for (const row of pane.querySelectorAll('rack-device')) {
      if (!row.folded) row.shadowRoot.querySelector('header button').click()
    }
    pane.querySelector('.channel-heading button[aria-expanded=true]')?.click()
    pane.scrollTop = 0
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    let reads = 0
    el.reader = (bus, stage) => {
      if (bus !== 'Falls' || !stage) return [0, 0]
      reads++
      return stage === 'EQ' ? [.125, .25] : [.25, .5]
    }
    el.audioState = 'running'
    await el.updateComplete
    const bars = [...pane.querySelectorAll('rack-device, .channel-heading')].map(row =>
      (row.shadowRoot?.querySelector('header') ?? row).querySelector('stereo-meter'))
    const levels = () => bars.map(bar => [...bar.shadowRoot.querySelectorAll('.rail')]
      .map(rail => Number(rail.getAttribute('aria-valuenow'))))
    const end = performance.now() + 2500
    while (performance.now() < end && levels().flat().includes(-60)) await frame()
    const live = levels()
    el.paused = true
    await el.updateComplete
    await frame()
    const paused = levels()
    const count = reads
    await new Promise(resolve => setTimeout(resolve, 130))
    return { live, paused, extra: reads - count, stages: bars.map(bar => bar.stage) }
  })
  assert.deepEqual(result.stages, ['Source', 'Channel', 'Tape', 'EQ', 'Glue'])
  assert.deepEqual(result.live, result.stages.map(stage => stage === 'EQ' ? [-18.1, -12] : [-12, -6]))
  assert.ok(result.paused.flat().every(db => db === -60))
  assert.equal(result.extra, 0)
}

// A bad worklet block must not poison a visible meter across a preset
// change. Use the same reader and element throughout, as the rack does.
export async function checkRackRecovery(page) {
  const values = await page.evaluate(async () => {
    const meter = document.createElement('stereo-meter')
    meter.style.cssText = 'position:fixed;top:10px;left:10px;width:240px;z-index:9999'
    meter.bus = 'Field'
    meter.stage = 'Source'
    meter.label = 'Recording'
    let reads = 0
    meter.reader = () => ++reads === 1 ? [NaN, NaN] : [.25, .5]
    document.body.append(meter)
    try {
      const until = performance.now() + 3000
      while (reads < 3 && performance.now() < until) await new Promise(requestAnimationFrame)
      return [...meter.shadowRoot.querySelectorAll('.rail')].map(rail => Number(rail.getAttribute('aria-valuenow')))
    } finally {
      meter.remove()
    }
  })
  assert.deepEqual(values, [-12, -6])
}
