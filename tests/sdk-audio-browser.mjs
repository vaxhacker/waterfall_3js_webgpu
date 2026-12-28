export async function checkInstalledEQ(page, installedSource, referenceSource) {
  return page.evaluate(async ([installed, reference]) => {
    async function load(source) {
      const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
      try {
        return await import(url)
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    const sdk = await load(installed)
    const studio = await load(reference)
    const rates = [32000, 44100, 48000]
    const report = { rates, renders: 0, samples: 0, maxError: 0 }
    const frames = 4096
    const midpoint = frames / 2

    function settings(api, mode) {
      const split = mode === 'left' || mode === 'right'
      const name = split ? 'Two shores' : 'Wide banks'
      const { patch } = api.eqPresets('audio').find(preset => preset.name === name)
      return { ...patch, audioEqBGain: -4, audioEqSideDGain: 5, audioEqTrim: -5.3,
        audioEqBypass: Number(mode === 'bypass') }
    }

    async function render(api, patch, rate, signal, pair) {
      const ctx = new OfflineAudioContext(2, frames, rate)
      const source = ctx.createBufferSource()
      source.buffer = ctx.createBuffer(2, frames, rate)
      for (const channel of [0, 1]) source.buffer.copyToChannel(signal[channel], channel)
      function connect(values) {
        const eq = api.createEqualizer(ctx, 'audio')
        eq.update(values)
        source.connect(eq.input)
        eq.output.connect(ctx.destination)
        return eq
      }
      const eq = connect(patch)
      // The second instance adds one dry copy until it is disconnected.
      const sibling = pair && connect({ ...patch, audioEqBypass: 1 })
      const paused = pair && ctx.suspend(midpoint / rate)
      source.start()
      const rendering = ctx.startRendering()
      if (pair) {
        await paused
        sibling.disconnect()
        await ctx.resume()
      }
      const result = await rendering
      eq.disconnect()
      report.renders++
      return result
    }

    for (const rate of rates) {
      for (const mode of ['wide', 'left', 'right', 'bypass', 'pair']) {
        // Two bursts of independent impulses. Leave a gap around the render
        // quantum where the dry sibling disconnects, then excite both ears again.
        const signal = [new Float32Array(frames), new Float32Array(frames)]
        for (const offset of [0, 2560]) {
          if (mode !== 'right') for (let i = 0; i < 1500; i += 137) signal[0][offset + i] = 0.25
          if (mode !== 'left') for (let i = 19; i < 1500; i += 211) signal[1][offset + i] = -0.16
        }
        const file = JSON.parse(JSON.stringify(sdk.writeEQSetup(settings(sdk, mode))))
        const actual = await render(sdk, sdk.readEQSetup(file), rate, signal, mode === 'pair')
        const original = await render(studio, settings(studio, mode), rate, signal, false)
        for (const channel of [0, 1]) {
          const label = `${rate} Hz ${mode} channel ${channel}`
          const dry = signal[channel]
          const pcm = actual.getChannelData(channel)
          const baseline = original.getChannelData(channel)
          let peak = 0, change = 0
          for (let i = 0; i < frames; i++) {
            const extra = mode === 'pair' && i < midpoint ? dry[i] : 0
            const error = Math.abs(pcm[i] - (baseline[i] + extra))
            if (!(error <= 1e-6)) throw Error(`${label} sample ${i} error ${error}`)
            report.maxError = Math.max(report.maxError, error)
            report.samples++
            peak = Math.max(peak, Math.abs(pcm[i]))
            change = Math.max(change, Math.abs(pcm[i] - extra - dry[i]))
          }
          if (!dry.some(Boolean)) {
            if (peak > 1e-7) throw Error(`${label} leaked ${peak}`)
          } else {
            if (peak < 0.01) throw Error(`${label} silent`)
            if (mode === 'bypass' ? change > 1e-7 : change < 0.001) throw Error(`${label} dry difference ${change}`)
          }
        }
      }
    }
    return report
  }, [installedSource, referenceSource])
}
