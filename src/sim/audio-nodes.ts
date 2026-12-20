// One analyser per ear avoids phase cancellation in Web Audio's mono
// downmix. Keep the original 2048-frame window at 48 kHz (~43 ms) across
// sample rates, so a transient between two 30 Hz frames is still present.
export function stereoAnalysers(ctx: BaseAudioContext, tap: AudioNode, history = 0) {
  const frames = Math.round((ctx.sampleRate * 2048) / 48000)
  const size = Math.min(32768, 2 ** Math.ceil(Math.log2(Math.max(frames, ctx.sampleRate * history))))
  const splitter = ctx.createChannelSplitter(2)
  tap.connect(splitter)
  const meters = [0, 1].map((ear) => {
    const meter = ctx.createAnalyser()
    meter.fftSize = size
    splitter.connect(meter, ear)
    return meter
  })
  // Analyser buffers are powers of two. Use just the most recent frames.
  const samples = new Float32Array(size)
  return { meters, samples, start: Math.max(0, size - frames), disconnect: () => splitter.disconnect() }
}

export function audioNodes(ctx: BaseAudioContext) {
  // One context can serve both tour cues. Retire perpetual sources with
  // their cue, while short scheduled notes still use their own stop times.
  const running = new Set<AudioScheduledSourceNode>()
  function track<T extends AudioScheduledSourceNode>(source: T) {
    running.add(source)
    source.addEventListener('ended', () => running.delete(source), { once: true })
    return source
  }
  function stop() {
    for (const source of running) source.stop()
    running.clear()
  }
  const targets = new WeakMap<AudioParam, number>()
  function set(param: AudioParam, value: number, transition = 0.035) {
    if (targets.get(param) === value) return
    targets.set(param, value)
    param.setTargetAtTime(value, ctx.currentTime, transition)
  }
  function gain(value: number) {
    const g = ctx.createGain()
    g.gain.value = value
    return g
  }
  function filter(type: BiquadFilterType, frequency: number) {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = frequency
    f.Q.value = 0
    return f
  }
  function oscillator(frequency: number, type: OscillatorType = 'sine') {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = frequency
    o.start()
    return track(o)
  }
  function pan(value: number) {
    const p = ctx.createStereoPanner()
    p.pan.value = value
    return p
  }
  return { ctx, set, gain, filter, oscillator, pan, track, stop }
}

export function noiseBuffer(ctx: BaseAudioContext, impulse = false) {
  const buffer = ctx.createBuffer(2, ctx.sampleRate * (impulse ? 2 : 5), ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    let brown = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      brown = brown * 0.974 + white * 0.14
      data[i] = impulse ? (brown + white) * Math.exp((-7 * i) / data.length) * 0.06 : brown + white * 0.28
    }
    if (impulse) {
      // Early wall reflections, offset a little between the two ears.
      for (const t of [0.027, 0.058, 0.094, 0.163])
        data[Math.round((t + 0.002 * c) * ctx.sampleRate)] = 0.68 - t * 3
    }
  }
  return buffer
}
