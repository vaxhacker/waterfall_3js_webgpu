import { chordStep, writtenRoot } from '@waterfallsim/studio/scene/mood-design'
import { dronePitch, tongueAttack, tongueBand, tongueBoost } from '@waterfallsim/studio/scene/didgeridoo-design'
import type { VoiceBuilder } from '@waterfallsim/studio/scene/voice'

/** Partial coefficients of a lip jet with a rounded opening and faster
 * closure. Differentiate for radiation at low frequencies, taper the high
 * end. Both tables share the moment of closure, so we can morph in phase. */
function lipTable(open: number, compression: number) {
  const real = new Float32Array(81), imag = new Float32Array(81)
  let power = 0
  for (let n = 1; n < real.length; n++) {
    let sine = 0, cosine = 0
    for (let j = 1; j < 256; j++) {
      const t = j / 256
      const aperture = Math.sin(Math.PI * t) * (0.48 + t)
      const flow = aperture / (1 + compression * aperture)
      // Setting t = 1 at closure makes the phase there zero for every harmonic.
      // Changing open stretches the time before that common instant.
      const angle = (t - 1) * open * n * 2 * Math.PI
      sine += flow * Math.sin(angle)
      cosine += flow * Math.cos(angle)
    }
    const radiation = n / Math.hypot(1, n / 40) / (1 + (n / 65) ** 6)
    // Differentiating A cos(nθ) + B sin(nθ) gives nB cos(nθ) − nA sin(nθ). This
    // swaps the coefficients and reverses one sign. radiation supplies the n
    // factor with a taper at high harmonics.
    real[n] = sine * radiation
    imag[n] = -cosine * radiation
    power += (sine ** 2 + cosine ** 2) * radiation ** 2
  }
  // Over a full cycle each sine or cosine contributes half its squared
  // coefficient. A coefficient sum of squares of .5 therefore gives RMS √.25 = .5.
  const scale = Math.sqrt(0.5 / power)
  return { real: real.map(x => x * scale), imag: imag.map(x => x * scale) }
}
let tables: { round: ReturnType<typeof lipTable>; tight: ReturnType<typeof lipTable> } | undefined

/** Single, centred acoustic source. The mixer owns the stereo placement,
 * room and returns. No timers, note allocation or per-frame DSP buffers. */
export const createDidgeridoo: VoiceBuilder = (nodes, destination) => {
  const { ctx, gain, set, filter, oscillator, track } = nodes
  const sources: AudioScheduledSourceNode[] = []
  function keep<T extends AudioScheduledSourceNode>(source: T) {
    sources.push(source)
    return source
  }
  function control() {
    const source = keep(track(ctx.createConstantSource()))
    source.offset.value = 0
    source.start()
    return source
  }
  function shape(hz: number, q: number, amount: number) {
    const band = filter('peaking', hz)
    band.Q.value = q
    band.gain.value = amount
    return band
  }
  function scaled(source: AudioNode, depth: number) {
    const scale = gain(depth)
    source.connect(scale)
    return scale
  }

  const pitch = control()
  const jet = gain(1)
  const flutter = gain(1)
  tables ??= { round: lipTable(0.55, 0.25), tight: lipTable(0.44, 3.8) }
  function buzz({ real, imag }: ReturnType<typeof lipTable>) {
    const lips = keep(track(ctx.createOscillator()))
    lips.frequency.value = 0
    lips.setPeriodicWave(ctx.createPeriodicWave(real, imag, { disableNormalization: true }))
    nodes.slowly(lips, 'frequency')
    pitch.connect(lips.frequency)
    flutter.connect(lips.detune)
    lips.start()
    const amount = scaled(lips, 0)
    amount.connect(jet)
    return amount.gain
  }
  const round = buzz(tables.round), tight = buzz(tables.tight)

  // A sung fifth multiplies the lip pulses, making combination tones at
  // half-integer multiples of the fundamental including the sub-octave.
  const throat = nodes.slowly(keep(oscillator(0)), 'frequency', 'detune')
  flutter.connect(throat.detune)
  scaled(pitch, 1.5).connect(throat.frequency)
  scaled(keep(oscillator(4.25)), 11).connect(throat.detune)
  const growl = scaled(throat, 0)
  growl.connect(jet.gain)

  const air = keep(track(ctx.createBufferSource()))
  const buf = ctx.createBuffer(1, 65536, ctx.sampleRate)
  const samples = buf.getChannelData(0)
  let seed = 94
  for (let i = 0; i < samples.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    samples[i] = seed / 2147483648 - 1
  }
  air.buffer = buf
  air.loop = true
  air.start()
  const turbulence = gain(0)
  const hiss = filter('bandpass', 1870)
  hiss.Q.value = 0.62
  air.connect(hiss).connect(turbulence).connect(jet)
  const shake = air.connect(filter('lowpass', 16))

  // Relatively irregular low resonances, weak upper bore response. Above
  // 1 kHz tract impedance maxima inhibit flow on both sides of the vowel.
  const bore = shape(150, 3.1, 6)
  const bell = shape(255, 4.2, 4)
  const mouth = shape(485, 2.6, 4)
  const lower = shape(1100, 5, -11)
  const focus = shape(1450, 5.5, 11)
  const upper = shape(1820, 6, -13)
  const pressure = gain(0.55)
  const ceiling = ctx.createWaveShaper()
  ceiling.curve = Float32Array.from({ length: 4097 }, (_, i) => 0.30 * Math.tanh(3.5 * (i / 2048 - 1)))
  const output = gain(0)
  const scope = ctx.createAnalyser()
  scope.fftSize = 1024
  const trace = new Float32Array(scope.fftSize)
  jet.connect(bore).connect(bell).connect(mouth).connect(lower).connect(focus).connect(upper)
    .connect(filter('lowpass', 4380)).connect(filter('highpass', 27))
    .connect(pressure).connect(gain(0.33)).connect(ceiling).connect(output).connect(scope).connect(destination)

  // A short cheek squeeze on a long exhale. Run it at audio rate even
  // when the window is hidden or the simulation drops frames.
  const breath = keep(track(ctx.createOscillator()))
  breath.setPeriodicWave(ctx.createPeriodicWave([0, 0.9, -0.51, 0.36, -0.21, 0.11], [0, 0.17, 0, 0.07, 0, 0]))
  breath.frequency.value = 0.2
  breath.start()
  const squeeze = gain(0)
  breath.connect(squeeze)
  const tongue = control(), finger = control()
  const accent = gain(0)
  const burst = gain(1)
  // Fill the remaining pressure with the automatic accent. A tap on the
  // beat can still lift a soft pulse, but never doubles a full attack.
  const remaining = gain(1)
  scaled(finger, -1).connect(remaining.gain)
  tongue.connect(accent).connect(remaining).connect(burst)
  finger.connect(burst)
  scaled(burst, 0.12).connect(turbulence.gain)
  scaled(burst, 0.29).connect(pressure.gain)
  scaled(squeeze, 0.21).connect(pressure.gain)
  const movement = gain(1)
  scaled(squeeze, 415).connect(movement)
  scaled(shake, 920).connect(movement)
  scaled(burst, 385).connect(movement)
  for (const band of [mouth, lower, focus, upper]) nodes.slowly(band, 'detune')
  for (const band of [lower, focus, upper]) movement.connect(band.detune)
  scaled(movement, -0.46).connect(mouth.detune)

  scaled(shake, 255).connect(flutter)
  scaled(squeeze, 14).connect(flutter)
  scaled(burst, 39).connect(flutter)
  let active = false, closed = false, tuned = false

  function attack(param: AudioParam, when: number, velocity: number, duration: number) {
    param.setTargetAtTime(velocity, when, 0.003)
    param.setTargetAtTime(0, when + 0.013, Math.min(0.069, duration * 0.3))
  }
  function silence() {
    if (!active) return
    active = false
    set(output.gain, 0, 0.009)
    const at = ctx.currentTime + nodes.lead
    for (const source of [tongue, finger]) {
      source.offset.cancelScheduledValues(at)
      source.offset.setTargetAtTime(0, at, 0.004)
    }
  }
  return {
    update(s) {
      if (closed) return
      if (s.audioDidgeridoo <= 0) return silence()
      active = true
      const hz = dronePitch(s.audioRoot, chordStep(s, s.audioDidgeridooTune), writtenRoot(s))
      const lips = s.audioDidgeridooLips / 100
      const blow = s.audioDidgeridooBreath / 100
      const flare = s.audioDidgeridooBore / 100
      const vowel = s.audioDidgeridooVowel / 100
      const band = tongueBand(s.audioDidgeridooVowel)
      if (!tuned) {
        pitch.offset.value = hz
        tuned = true
      }
      set(pitch.offset, hz, 0.025)
      // The two full tables have correlation ρ ≈ .738 over a cycle. At halfway,
      // the RMS before filtering is .5·√((1+ρ)/2) ≈ .466. The cross term matters
      // because both waves start together.
      set(round, 1 - lips, 0.018)
      set(tight, lips, 0.018)
      set(growl.gain, 0.008 * s.audioDidgeridooVoice, 0.025)
      set(pressure.gain, 0.34 + 0.46 * blow, 0.014)
      set(turbulence.gain, 0.023 + 0.16 * blow ** 2, 0.014)
      set(bore.frequency, hz * (3 - 0.93 * flare), 0.025)
      set(bell.frequency, hz * (5 - 0.9 * flare), 0.025)
      set(mouth.frequency, 340 + 290 * Math.sin(Math.PI * vowel), 0.016)
      set(lower.frequency, band * 0.805, 0.016)
      set(focus.frequency, band, 0.016)
      set(upper.frequency, band * 1.225, 0.016)
      set(focus.gain, tongueBoost(vowel, lips), 0.018)
      set(breath.frequency, s.audioTempo / 480)
      set(squeeze.gain, s.audioDidgeridooCircle / 100)
      set(accent.gain, s.audioDidgeridooAccents / 100, 0.009)
      set(output.gain, s.audioDidgeridoo / 100, 0.021)
    },
    pulse(s, step, when, duration) {
      if (!active) return
      const hit = tongueAttack(step, s.audioDidgeridooPulses)
      if (hit) attack(tongue.offset, when, hit, duration)
    },
    play(_note, velocity) {
      if (!active || !(velocity > 0)) return
      finger.offset.cancelScheduledValues(ctx.currentTime)
      attack(finger.offset, ctx.currentTime, Math.min(velocity, 1), 0.17)
    },
    read() {
      if (!active) return
      scope.getFloatTimeDomainData(trace)
      let energy = 0
      for (const v of trace) energy += v * v
      const tap = finger.offset.value
      return {
        time: ctx.currentTime,
        phase: tap + (1 - tap) * tongue.offset.value * accent.gain.value,
        level: Math.sqrt(energy / trace.length),
      }
    },
    silence,
    close() {
      if (closed) return
      closed = true
      silence()
      pitch.addEventListener('ended', () => scope.disconnect(), { once: true })
      for (const source of sources) source.stop(ctx.currentTime + nodes.lead + 0.11)
    },
  }
}
