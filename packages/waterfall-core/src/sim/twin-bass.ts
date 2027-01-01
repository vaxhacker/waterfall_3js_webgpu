// Two independent band-limited oscillators. The second saw drives a
// differential comparator. Moving its threshold gives continuous PWM.
// Curves are immutable and shared, filter and VCO states belong to a note.
const curve = (f: (x: number) => number) => Float32Array.from({ length: 2049 }, (_, i) => f(i / 1024 - 1))
const pair = curve((x) => 0.62 * Math.tanh(11 * x))
const buffer = curve((x) => 0.76 * Math.tanh(1.8 * x) + 0.045 * x * x)

export function twinBass(
  carrier: OscillatorNode,
  dest: AudioNode,
  time: number,
  duration: number,
  tone: number,
  sweep: number,
  peak: number,
  sources?: AudioScheduledSourceNode[],
) {
  const ctx = carrier.context
  const voice = ctx.createOscillator(),
    lfo = ctx.createOscillator(),
    depth = ctx.createGain()
  const blend = ctx.createGain(),
    pwm = ctx.createWaveShaper(),
    line = ctx.createWaveShaper()
  const couple = ctx.createBiquadFilter(),
    poles = ctx.createBiquadFilter()
  carrier.type = voice.type = 'sawtooth'
  const end = time + duration
  const detune = Float32Array.from({ length: Math.ceil(duration * 24) + 2 }, (_, i) => {
    const t = time + (i * duration) / (Math.ceil(duration * 24) + 1)
    return 6.3 + 1.6 * Math.sin(4.25 * t) + 0.83 * Math.sin(10.3 * t)
  })
  const drift = ctx.createConstantSource()
  drift.offset.setValueCurveAtTime(detune, time, duration)
  drift.connect(voice.detune)
  drift.start(time)
  drift.stop(end)
  lfo.frequency.value = 0.67 + 0.17 * Math.sin(time * 4.3)
  depth.gain.value = 0.21
  lfo.connect(depth).connect(pwm)
  lfo.start(time)
  lfo.stop(end)
  // A monophonic gate may give the note a shorter life later. Its
  // two control signals belong to the same voice as the audible saws.
  sources?.push(drift, lfo)
  pwm.curve = pair
  line.curve = buffer
  pwm.oversample = line.oversample = '2x'
  voice.connect(pwm).connect(blend)
  carrier.connect(blend)
  blend.gain.value = 0.72
  couple.type = 'highpass'
  couple.frequency.value = 29
  couple.Q.value = -3
  // A second two-pole filter ahead of the instrument's live filter.
  // The bias asymmetry is removed by AC coupling after the buffer.
  poles.type = 'lowpass'
  poles.Q.value = -3 + Math.min(8, peak * 0.38)
  const top = Math.min(tone * 1.63, ctx.sampleRate * 0.41)
  poles.frequency.setValueAtTime(top, time)
  poles.frequency.exponentialRampToValueAtTime(Math.max(130, top * 2 ** (-sweep * 0.032)), end)
  blend.connect(line).connect(couple).connect(poles).connect(dest)
  return voice
}
