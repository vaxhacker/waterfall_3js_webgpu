import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { noiseMachine } from '@waterfallsim/studio/scene/noise-machine-design'
import { oceanWaves } from '@waterfallsim/studio/scene/ocean-waves'

type NoiseSettings = typeof noiseMachine.defaults
type Nodes = ReturnType<typeof audioNodes>

// The waterfall's noise already has a bass boost. Give the three colors
// their own stereo white source, independent of the scene's random stream.
const buffers = new WeakMap<BaseAudioContext, AudioBuffer>()

function whiteNoise(ctx: BaseAudioContext) {
  const cached = buffers.get(ctx)
  if (cached) return cached
  const buffer = ctx.createBuffer(2, ctx.sampleRate * 8, ctx.sampleRate)
  let seed = 0x34b539cd
  for (let ear = 0; ear < 2; ear++) {
    const samples = buffer.getChannelData(ear)
    for (let i = 0; i < samples.length; i++) {
      seed ^= seed << 13
      seed ^= seed >>> 17
      seed ^= seed << 5
      samples[i] = seed / 0x80000000
    }
  }
  buffers.set(ctx, buffer)
  return buffer
}

function colors({ ctx, track, gain, layer, set }: Nodes, out: AudioNode) {
  const white = track(ctx.createBufferSource())
  white.buffer = whiteNoise(ctx)
  white.loop = true
  white.start()
  const pink = gain(1)
  // A bank of leaky integrators, each two octaves above the last.
  // Halving the weight at each step gives pink noise its 3 dB/octave
  // slope. One integrator on its own gives brown noise 6 dB/octave.
  function pole(hz: number) {
    const decay = Math.exp(-2 * Math.PI * hz / ctx.sampleRate)
    const low = ctx.createIIRFilter([1 - decay], [1, -decay])
    return white.connect(low)
  }
  const brown = pole(24)
  for (let i = 0; i < 6; i++) {
    const low = i === 0 ? brown : pole(24 * 4 ** i)
    low.connect(gain(2 ** -i)).connect(pink)
  }
  // Compensate the low bands for the change in white power per Hz.
  const scale = Math.sqrt(ctx.sampleRate / 48000)
  function path(source: AudioNode, trim: number) {
    const level = gain(0)
    source.connect(level)
    return { level, trim, audible: layer([level, out]) }
  }
  const paths = [path(white, .19), path(pink, 1.25 * scale), path(brown, 11 * scale)]
  return (color: number) => {
    paths.forEach(({ level, trim, audible }, i) => {
      audible(i === color)
      set(level.gain, i === color ? trim : 0)
    })
  }
}

export function createNoiseMachine(nodes: Nodes, deep: AudioNode, wind: AudioNode, output: AudioNode) {
  const { filter, gain, layer, pan, set, slowly } = nodes
  const tone = slowly(filter('lowpass', 20000), 'frequency', 'detune')
  tone.Q.value = -3
  const amplitude = gain(1)
  const stereo = pan(0)
  const level = gain(0)
  tone.connect(amplitude).connect(stereo).connect(level)
  const audible = layer([level, output])
  let noise: ReturnType<typeof colors> | undefined
  let waves: ReturnType<typeof oceanWaves> | undefined

  // Each oscillator keeps its own phase on the audio clock. Never
  // restart either one on a beat, a color change or a depth of zero.
  function modulator(id: 'A' | 'B') {
    const lfo = nodes.oscillator(noiseMachine.defaults[`audioNoiseMachine${id}Rate`])
    const smooth = filter('lowpass', 30)
    smooth.Q.value = -3
    lfo.connect(smooth)
    const volume = gain(0), cutoff = gain(0), position = gain(0)
    smooth.connect(volume).connect(amplitude.gain)
    smooth.connect(cutoff).connect(tone.detune)
    smooth.connect(position).connect(stereo.pan)
    return (s: NoiseSettings, target: number, depth: number) => {
      const shape = Math.round(s[`audioNoiseMachine${id}Shape`]) ? 'triangle' : 'sine'
      if (lfo.type !== shape) lfo.type = shape
      set(lfo.frequency, s[`audioNoiseMachine${id}Rate`])
      set(volume.gain, target === 0 ? depth / 2 : 0)
      set(cutoff.gain, target === 1 ? depth * 3000 : 0)
      set(position.gain, target === 2 ? depth : 0)
    }
  }
  const a = modulator('A'), b = modulator('B')

  return (s: NoiseSettings) => {
    const color = Math.round(s.audioNoiseMachineColor)
    if (color === 3) waves ??= oceanWaves(nodes, deep, wind, tone)
    else noise ??= colors(nodes, tone)
    waves?.(color === 3 ? 100 : 0, s.audioNoiseMachinePeriod)
    noise?.(color)
    audible(s.audioNoiseMachine > 0)
    set(level.gain, s.audioNoiseMachine / 100)
    set(tone.frequency, s.audioNoiseMachineTone)

    // Only shared destinations need a common depth limit. The matching
    // DC offset lets the gain and cutoff dip but never exceed their dials.
    const targetA = Math.round(s.audioNoiseMachineATarget), targetB = Math.round(s.audioNoiseMachineBTarget)
    const total = targetA === targetB ? s.audioNoiseMachineADepth + s.audioNoiseMachineBDepth : 0
    const range = Math.max(100, total)
    const depthA = s.audioNoiseMachineADepth / range, depthB = s.audioNoiseMachineBDepth / range
    a(s, targetA, depthA)
    b(s, targetB, depthB)
    const volume = (targetA === 0 ? depthA : 0) + (targetB === 0 ? depthB : 0)
    const cutoff = (targetA === 1 ? depthA : 0) + (targetB === 1 ? depthB : 0)
    set(amplitude.gain, 1 - volume / 2)
    set(tone.detune, -cutoff * 3000)
  }
}
