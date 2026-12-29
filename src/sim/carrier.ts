import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'

export const carrierDefaults = {
  audioCarrier: 0,
  audioCarrierHz: 220,
  audioCarrierOffset: 0,
  audioCarrierGlide: 0,
  audioCarrierSweep: 0,
  audioCarrierCycle: 32,
  audioCarrierBlend: 0,
  audioCarrierWidth: 100,
}
export type Carrier = typeof carrierDefaults
export const carrierControls = {
  audioCarrier: ['Carrier level', 0, 100, 1, '%'],
  audioCarrierHz: ['Carrier frequency', 45, 3600, 0.1, 'Hz'],
  audioCarrierOffset: ['Beat offset', 0, 32, 0.1, 'Hz'],
  audioCarrierGlide: ['Pitch glide', 0, 60, 0.1, 's'],
  audioCarrierSweep: ['Pitch sway', 0, 12, 0.1, 'st'],
  audioCarrierCycle: ['Sway period', 4, 120, 0.1, 's'],
  audioCarrierBlend: ['Overtone blend', 0, 100, 1, '%'],
  audioCarrierWidth: ['Carrier spread', 0, 100, 1, '%'],
} as const
export const carrierAdvice: Record<keyof Carrier, string> = {
  audioCarrier: 'Blend a quiet, sustained pair of tones. Zero turns the instrument off.',
  audioCarrierHz: 'Choose the fundamental. PUREMOODS fits it to the chord while preserving the beat offset.',
  audioCarrierOffset:
    'Raise the second oscillator by this many hertz. Centre the pair to hear the beating together.',
  audioCarrierGlide:
    'Approach the first pitch from an octave below, then smooth each new pitch over this time.',
  audioCarrierSweep: 'Move both pitches together above and below the centre by this many semitones.',
  audioCarrierCycle: 'Set how long it takes the slow pitch sweep to return.',
  audioCarrierBlend: 'Move from pure sine waves to a glowing stack of upper partials.',
  audioCarrierWidth: 'Separate the two pitches. At 100% each pitch has its own ear before shared effects.',
}
function tone(changes: Partial<Carrier>): Carrier {
  return { ...carrierDefaults, audioCarrier: 34, ...changes }
}
export const carrierPresets = {
  'Pure carrier': tone({}),
  'Slow ascent': tone({
    audioCarrierHz: 440,
    audioCarrierOffset: 1.7,
    audioCarrierGlide: 16,
    audioCarrierSweep: 0.4,
    audioCarrierCycle: 29,
    audioCarrierBlend: 27,
    audioCarrierWidth: 84,
  }),
  'Prism pair': tone({
    audioCarrierHz: 329.6,
    audioCarrierOffset: 5.3,
    audioCarrierGlide: 6,
    audioCarrierSweep: 2.8,
    audioCarrierCycle: 18,
    audioCarrierBlend: 62,
    audioCarrierWidth: 57,
  }),
  'Low mirror': tone({
    audioCarrierHz: 98,
    audioCarrierOffset: 0.7,
    audioCarrierGlide: 21,
    audioCarrierSweep: 0.3,
    audioCarrierCycle: 51,
    audioCarrierBlend: 87,
    audioCarrierWidth: 19,
  }),
}

// Keep the beat offset in Hz even as the pitch sways. Multiply a constant
// pitch by a shared, positive control waveform, then add the offset once.
export function carrierDepth(steps: number) {
  // For a swing of s semitones let r = 2^(s/12). The limits r and 1/r have
  // geometric mean 1. A sine needs their arithmetic midpoint and half their
  // difference. At ±12 semitones, 220 Hz sweeps from 110 to 440 and averages 275
  // Hz over a settled cycle.
  const excursion = 2 ** (steps / 12)
  const high = excursion - 1,
    low = 1 - 1 / excursion
  return { centre: 1 + (high - low) * 0.5, amount: (high + low) * 0.5 }
}

// The ribbon and the oscillator use the same harmonic series. Index zero
// is the DC component. The sixth harmonic is deliberately absent.
export const carrierPartials = [0, 1, 0.32, 0.64, 0.16, 0.35, 0, 0.17, 0.08, 0.1] as const

export function createCarrier(nodes: ReturnType<typeof audioNodes>, sink: AudioNode, initial: Carrier) {
  const { ctx, lead, start, gain, set, pan, oscillator } = nodes
  const master = gain(0)
  master.connect(sink)
  const pitch = ctx.createConstantSource()
  pitch.offset.value = initial.audioCarrierHz * (initial.audioCarrierGlide ? 0.5 : 1)
  pitch.start()
  const sweep = gain(1),
    depth = gain(0)
  const motion = oscillator(1 / initial.audioCarrierCycle)
  motion.connect(depth).connect(sweep.gain)
  pitch.connect(sweep)
  const wave = ctx.createPeriodicWave(new Float32Array(carrierPartials.length), new Float32Array(carrierPartials))
  const pair = [-1, 1].map((side) => {
    const pure = oscillator(0),
      rich = oscillator(0)
    rich.setPeriodicWave(wave)
    sweep.connect(pure.frequency)
    sweep.connect(rich.frequency)
    const sine = gain(1),
      harmonics = gain(0),
      position = pan(side)
    pure.connect(sine).connect(position)
    rich.connect(harmonics).connect(position)
    position.connect(master)
    return { pure, rich, side, position, sine, harmonics }
  })
  let lastFrequency = 0,
    lastGlide = -1
  function update(s: Carrier) {
    if (lastFrequency !== s.audioCarrierHz || lastGlide !== s.audioCarrierGlide) {
      const from = start(lastFrequency)
      lastFrequency = s.audioCarrierHz
      lastGlide = s.audioCarrierGlide
      // With time constant τ the pitch error falls as exp(−t/τ). A glide lasts
      // about ln(100) ≈ 4.6 time constants. Even at zero glide an edit keeps τ ≥
      // 18 ms. A 1200 → 2400 Hz step still has about 8 Hz to go after 90 ms.
      pitch.offset.setTargetAtTime(lastFrequency, from, Math.max(0.018, lastGlide / 4.6))
    }
    const { centre, amount } = carrierDepth(s.audioCarrierSweep)
    set(motion.frequency, 1 / s.audioCarrierCycle)
    set(sweep.gain, centre, 0.08)
    set(depth.gain, amount, 0.08)
    const stereo = s.audioCarrierWidth / 100
    const blend = s.audioCarrierBlend / 100
    for (const { pure, rich, side, position, sine, harmonics } of pair) {
      // Adding 8 Hz to the right oscillator after the sweep keeps the gap at 8 Hz.
      // Adding it before a ±12 semitone sweep would vary the beat from 4 to 16 Hz.
      const delta = side > 0 ? s.audioCarrierOffset : 0
      set(pure.frequency, delta, 0.07)
      set(rich.frequency, delta, 0.07)
      set(position.pan, side * stereo)
      set(sine.gain, 1 - blend)
      set(harmonics.gain, blend)
    }
    // Reserve headroom for continuous tones, especially in the upper register.
    // Above 330 Hz, doubling frequency multiplies the gain by 1/√2. The settled
    // pure tone drops 3.01 dB per octave.
    const trim = Math.sqrt(Math.min(1, 330 / s.audioCarrierHz))
    set(master.gain, s.audioCarrier * 0.00081 * trim, 0.09)
  }
  function stop() {
    set(master.gain, 0, 0.026)
    const end = ctx.currentTime + lead + 0.26
    pitch.stop(end)
    motion.stop(end)
    for (const { pure, rich } of pair) {
      pure.stop(end)
      rich.stop(end)
    }
  }
  return { update, stop }
}
