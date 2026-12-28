/** Run in the same Chrome page as the rack sweep. Keep all three stereo
 * pairs. The fixed shaper can hide a limiter overshoot, while a lost note
 * can satisfy even the tightest peak limit. Neither is a working Master. */
export async function masterHeadroom(rate) {
  const m = window.mixer
  const hz = 997, ceiling = -36, limit = 10 ** (ceiling / 20)
  const model = m.vintageUnits.find(u => u.id === 'master')
  const keys = m.deviceKeys('Master')
  const rows = []
  // Zero is the bare wire. Negative depth selects the ordinary eight
  // bands. The other routes fit a separate Clean board to each host.
  for (const [depth, gain] of [
    [0, 24], [1, 5], [1, 18], [1, 22], [1, 24], [2, 24], [6, 24], [7, 24], [-1, 15], [-1, 18],
  ]) {
    const values = { ...m.starting(model), color: 0, trim: 12, aMode: 1, eMode: 1 }
    for (const key of 'abcde') {
      values[key] = gain
      values[key + 'Hz'] = hz
      values[key + 'Q'] = .7
    }
    // Five coincident +24 dB boosts and +12 dB trim make one legal
    // +132 dB board. Keep the repeats outside the measurement so the
    // delay's dry path carries this note to the shared limiter.
    const order = depth < 0 ? ['Spectrum', 'EQ']
      : ['Gate', 'Spectrum', 'EQ', 'Trails', 'Dotted', 'Drive', 'Peak'].slice(0, depth)
    const board = { id: model.id, on: true, values }
    const bank = Object.fromEntries(order.map(name => [name, board]))
    const s = {
      ...m.audioDefaults, ...m.insertDefaults,
      effectChains: m.readEffectChains({ Master: order }),
      vintageFX: depth > 0 ? m.readVintageFX({ Master: bank }) : null,
      audioTempo: 80, audioLimiterGain: 0, audioLimiterBypass: 0, audioLimiterCeiling: ceiling,
    }
    for (const name of order) {
      const [power, mix] = m.deviceControls(name)
      s[keys[power]] = 0
      if (mix) s[keys[mix]] = name === 'EQ' ? 100 : 1
    }
    s[keys.audioGateFloor] = 0
    for (let i = 1; i <= 8; i++) s[keys['audioPrismBand' + i]] = 800
    s[keys.audioTrailTime] = 700
    if (depth < 0) {
      Object.assign(s, m.outputEQDefaults, { audioEqTrim: 6 })
      for (const letter of 'ABCDEFGH') {
        const key = 'audioEq' + letter
        Object.assign(s, { [key + 'Hz']: hz, [key + 'Type']: 0, [key + 'On']: 1, [key + 'Gain']: gain })
      }
    }
    const length = Math.ceil(rate * .21 / 128) * 128
    const ctx = new OfflineAudioContext(6, length, rate)
    const src = ctx.createBufferSource()
    src.buffer = ctx.createBuffer(2, length, rate)
    const x = src.buffer.getChannelData(0)
    for (let i = 0; i < length; i++) x[i] = .24 * Math.sin(2 * Math.PI * hz * i / rate + .31)
    const input = ctx.createGain(), output = ctx.createGain(), guard = ctx.createWaveShaper()
    guard.curve = m.outputGuardCurve()
    output.connect(guard)
    const rack = m.createInsert('Master', src, input)
    const limiter = m.masterLimiter(input, output)
    try {
      rack.updateMaster(s, order, false, undefined, 1)
      limiter.update(s)
      await Promise.all([rack.ready, limiter.ready])
      if (limiter.meter?.state !== 'active') throw Error('Master limiter unavailable')
      const join = ctx.createChannelMerger(6)
      join.connect(ctx.destination)
      for (const [i, node] of [input, output, guard].entries()) {
        const split = ctx.createChannelSplitter(2)
        node.connect(split)
        for (const ear of [0, 1]) split.connect(join, ear, i * 2 + ear)
      }
      src.start()
      const audio = await ctx.startRendering()
      const pairs = Array.from({ length: 6 }, (_, i) => {
        const channel = audio.getChannelData(i)
        const start = Math.floor(.14 * rate)
        let peak = 0, energy = 0
        for (let j = 0; j < channel.length; j++) {
          const y = channel[j]
          if (!Number.isFinite(y)) throw Error([rate, depth, gain, i, j, y].join(' '))
          // Check the very first transient too. Only RMS gets a settling time.
          peak = Math.max(peak, Math.abs(y))
          if (j >= start) energy += y * y
        }
        return { peak, rms: Math.sqrt(energy / (length - start)) }
      })
      const [before, dryRight, after, wetRight, protectedOut, right] = pairs
      // Confirm the hot path was really in circuit. The seventh stage
      // is Peak and intentionally brings the signal down before Master.
      const hit = depth === 0 || depth === 7 || before.peak > (gain === 5 ? 10 : 1000)
      const clean = [after, protectedOut].every(p => p.peak <= limit + .00001 && p.rms >= .2 * limit)
      if (!hit || !clean || dryRight.peak || wetRight.peak || right.peak)
        throw Error(JSON.stringify({ rate, depth, gain, pairs }))
      rows.push({ depth, gain, before: before.peak, peak: after.peak, rms: protectedOut.rms })
    } finally {
      limiter.close()
      rack.close()
    }
  }
  return rows
}
