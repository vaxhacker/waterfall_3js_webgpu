import type { ApolloDesign } from '@waterfallsim/studio/scene/apollo-design'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

// A low continuous carrier fills the optional breaks. A fixed noise loop
// keeps the two decks coherent when the same receiver crosses the fader.
function carrier(ctx: BaseAudioContext) {
  const buffer = ctx.createBuffer(1, 64000, 16000)
  const x = buffer.getChannelData(0)
  let seed = 11
  for (let i = 0; i < x.length; ++i) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    // 120π radians/s means 60 cycles/s. The 64,000 samples at 16 kHz span 240
    // cycles at 60 Hz and 480 at 120 Hz. Both hum components meet their starting
    // phase at the loop boundary.
    const phase = i * Math.PI * 120 / 16000
    x[i] = (seed / 2147483648 - 1) * .032 + .004 * Math.sin(phase) + .002 * Math.sin(2 * phase)
  }
  return buffer
}

export function apolloChannel(nodes: VoiceNodes, destination: AudioNode) {
  const { ctx, gain, filter, set, oscillator, track } = nodes
  const bass = filter('highpass', 140)
  const treble = filter('lowpass', 4100)
  const tones = filter('peaking', 2500)
  tones.Q.value = 13
  const signal = gain(1)
  const output = gain(0)
  bass.connect(treble).connect(tones).connect(signal).connect(output).connect(destination)
  const depth = gain(0)
  const drift = [oscillator(.049), oscillator(.137)]
  for (const lfo of drift) lfo.connect(depth)
  depth.connect(signal.gain)
  const noise = track(ctx.createBufferSource())
  const hiss = gain(0)
  noise.buffer = carrier(ctx)
  noise.loop = true
  noise.connect(filter('lowpass', 3750)).connect(hiss).connect(output)
  // The modulo joins a running four-second bed. At 48 kHz a 128-frame block spans
  // 42⅔ source samples, so every third block starts on a whole one. Two settled
  // beds started 468 blocks apart nearly cancelled on subtraction in Chrome. At
  // 469 blocks a residual remained through the next loop.
  noise.start(ctx.currentTime, ctx.currentTime % noise.buffer.duration)
  let meter: AnalyserNode | undefined
  const samples = new Float32Array(2048)
  function read() {
    if (!meter) {
      meter = ctx.createAnalyser()
      meter.fftSize = samples.length
      output.connect(meter)
    }
    meter.getFloatTimeDomainData(samples)
    let peak = 0
    for (const x of samples) peak = Math.max(peak, Math.abs(x))
    return { peak, samples }
  }
  return {
    input: bass,
    read,
    update(s: ApolloDesign) {
      set(bass.frequency, s.audioApolloBass)
      set(treble.frequency, Math.min(ctx.sampleRate * .47, s.audioApolloTreble))
      set(tones.gain, s.audioApolloTones)
      set(hiss.gain, s.audioApolloNoise / 100)
      // The two sines together range within ±2. At fade 100 their combined depth
      // is bounded by ±.46 around a base gain of .54. The settled signal stays
      // between .08 and 1.
      set(depth.gain, s.audioApolloFade * .0023)
      set(signal.gain, 1 - s.audioApolloFade * .0046)
      set(output.gain, s.audioApollo * .008, .018)
    },
    mute() { set(output.gain, 0, .005) },
    close() {
      noise.stop()
      for (const lfo of drift) lfo.stop()
      output.disconnect()
      meter?.disconnect()
    },
  }
}
