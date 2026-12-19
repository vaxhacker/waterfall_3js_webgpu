export function audioNodes(ctx: BaseAudioContext) {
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
    return o
  }
  function pan(value: number) {
    const p = ctx.createStereoPanner()
    p.pan.value = value
    return p
  }
  return { ctx, set, gain, filter, oscillator, pan }
}
