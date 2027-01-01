import { stereoLines } from '@waterfallsim/sdk/audio/spectrum'
import { stereoAnalysers } from '@waterfallsim/sdk/audio/nodes'
import { bandEnd, bandSpan, bandStart, beacons, foldBand, reception, swellGain } from '@waterfallsim/studio/scene/spirit-design'
import type { VoiceBuilder, VoiceReading } from '@waterfallsim/studio/scene/voice'

export interface SpiritReading extends VoiceReading {
  /** Peak dBFS per 100 Hz band, from DC to 8 kHz. Reused on the next read. */
  spectrum?: Float32Array
}

const recordings = new Map<boolean, AudioBuffer>()
/** Independent continuous noise and contact noise. Sparse impulses seed
 * clusters of progressively quieter sparks. Their clocks run at different
 * rates so the hiss and the electrical bursts never repeat in lockstep. */
function noiseBuffer(ctx: BaseAudioContext, crackle: boolean) {
  // Both recordings are the same every time. Make them once, because a scene
  // change can start this voice while the rest of the mix is playing.
  const made = recordings.get(crackle)
  if (made) return made
  // The two source lengths have no common factor. At their native rate they first
  // return together to their starting positions after 161423 × 97157 / 44100
  // seconds, about 98.8 hours.
  const buffer = ctx.createBuffer(2, crackle ? 161423 : 97157, 44100)
  let seed = crackle ? 131 : 260
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    let cluster = 0, spark = 0
    for (let i = 0; i < data.length; i++) {
      const white = 2 * random() - 1
      if (crackle) {
        // Between new strikes a multiplier a takes −1/ln(a) samples to fall to
        // 1/e. At 44.1 kHz the cluster lasts about 64.8 ms by that measure, each
        // spark about 1.5 ms.
        cluster = random() < 0.000091 ? 1 : cluster * 0.99965
        spark = random() < 0.00015 + cluster * 0.014 ? 1 : spark * 0.985
        data[i] = spark * white
      } else data[i] = white
    }
  }
  recordings.set(crackle, buffer)
  return buffer
}

/** Radio controls and synthesis share the audio clock. The dial reads
 * the control voltage driving the oscillators, even after a skipped frame.
 * No input nodes, worklets, note scheduling or animation timers. */
export const createSpirit: VoiceBuilder = (nodes, destination) => {
  const { ctx, filter, gain, oscillator, pan, set, track, slowly, layer } = nodes
  const sources: AudioScheduledSourceNode[] = []
  function keep<T extends AudioScheduledSourceNode>(source: T) {
    sources.push(source)
    return source
  }
  function noise(crackle: boolean) {
    const source = keep(track(ctx.createBufferSource()))
    source.buffer = noiseBuffer(ctx, crackle)
    source.loop = true
    source.start()
    return source
  }
  function scale(source: AudioNode, amount: number) {
    const node = gain(amount)
    source.connect(node)
    return node
  }
  // Fix the order of sums driving pitch. Even a tiny rounding difference
  // in the dial voltage can accumulate into a different oscillator phase.
  function pair(a: AudioNode, b: AudioNode) {
    const node = scale(a, 1)
    b.connect(node)
    return node
  }
  /** Sum many inputs two at a time, so that inputs which come and go never
   * change the order either. Returns the first free socket for each input. */
  function mix(count: number, out: GainNode): GainNode[] {
    if (count <= 2) return Array.from({ length: count }, () => out)
    const half = Math.ceil(count / 2)
    return [half, count - half].flatMap(part => {
      const node = gain(1)
      node.connect(out)
      return mix(part, node)
    })
  }
  function curve(source: AudioNode, fn: (x: number) => number) {
    return source.connect(nodes.shaper(Float32Array.from({ length: 1601 }, (_, i) => fn(i / 800 - 1))))
  }

  // The needle supplies a bipolar voltage. Share it across all eight
  // heterodynes, the static filter and the two opposing resonant sweeps.
  const needle = keep(track(ctx.createConstantSource()))
  needle.offset.value = 0
  needle.start()
  const sweep = keep(oscillator(0)), wander = keep(oscillator(0)), ripple = keep(oscillator(0))
  const drift = gain(0)
  scale(sweep, 0.72).connect(drift)
  pair(scale(wander, 0.21), scale(ripple, 0.07)).connect(drift)
  const input = scale(needle, 0.5)
  drift.connect(input)
  const dial = ctx.createAnalyser()
  dial.fftSize = 32
  const position = new Float32Array(dial.fftSize)
  curve(input, foldBand).connect(dial)

  const quieting = gain(1)
  const flutter = scale(keep(oscillator(4.72)), 5.6)
  const whistles = gain(0), crossfade = gain(-0.29)
  crossfade.connect(quieting.gain)
  const heardAt = mix(beacons.length, whistles), hushedAt = mix(beacons.length, crossfade)
  const signals = beacons.map(({ khz, height, ratio, slope, pan: side }, i) => {
    // Hz away from this beacon's pitch. Dividing by the slope gives kHz.
    const offset = curve(dial, x => Math.abs(bandStart + (x + 1) * bandSpan / 2 - khz) * slope)
    const tuning = scale(offset, 1)
    const strength = curve(tuning, reception)
    const tone = keep(oscillator(0))
    // The station's own strength is part of its wave.
    tone.setPeriodicWave(ctx.createPeriodicWave([0, 0], [0, height], { disableNormalization: true }))
    slowly(tone, 'detune', 'frequency')
    flutter.connect(tone.detune)
    offset.connect(tone.frequency)
    const received = gain(0)
    strength.connect(received.gain)
    const audio = tone.connect(received).connect(pan(side))
    return { frequency: tone.frequency, ratio, slope, width: tuning.gain, khz,
      whistle: layer([audio, heardAt[i]!]), hush: layer([strength, hushedAt[i]!]) }
  })

  // Broadband hash recedes at a whistle. A separate pair of moving
  // resonances in the same noise gives the slower, hollow rush of air.
  const hiss = noise(false)
  const treble = filter('lowpass', 3000)
  slowly(treble, 'frequency')
  scale(dial, 510).connect(treble.frequency)
  const floor = gain(0)
  hiss.connect(filter('highpass', 390)).connect(treble).connect(quieting).connect(floor)
  const wash = gain(0)
  const tide = keep(oscillator(0))
  for (const sign of [-1, 1]) {
    const resonance = filter('bandpass', sign === 1 ? 680 : 1060)
    resonance.Q.value = sign === 1 ? 2.8 : 5.2
    slowly(resonance, 'detune')
    const motion = pair(scale(tide, sign * 1090), scale(wander, sign * 410))
    pair(motion, scale(dial, 590)).connect(resonance.detune)
    hiss.connect(resonance).connect(pan(0.57 * sign)).connect(wash)
  }

  // A ragged buzz modulated by another carrier sits behind the sparks.
  const bursts = noise(true)
  const buzz = keep(oscillator(104, 'sawtooth'))
  slowly(buzz, 'frequency')
  pair(scale(dial, 31), scale(ripple, 9)).connect(buzz.frequency)
  const hum = scale(buzz, 0.017)
  scale(keep(oscillator(71.3)), 0.022).connect(hum.gain)
  const gate = gain(0.45)
  pair(scale(keep(oscillator(1.29)), 0.35), scale(wander, 0.2)).connect(gate.gain)
  const interference = gain(0)
  hum.connect(gate).connect(interference)
  bursts.connect(filter('highpass', 750)).connect(interference)
  const electrical = interference.connect(filter('lowpass', 4100))
  const sum = gain(1)
  const [air, hash, tones, sparks] = mix(4, sum)
  whistles.connect(tones!)
  const heard = { floor: layer([floor, hash!]), wash: layer([wash, air!]), electrical: layer([electrical, sparks!]) }

  // Linear interpolation of two response curves keeps the swell editable
  // at audio rate. The compressor and final ceiling precede the level trim.
  const swell = gain(1)
  const rolling = scale(curve(tide, x => swellGain((x + 1) / 2, 100, 0) - 1), 0)
  const steep = scale(curve(tide, x => swellGain((x + 1) / 2, 100, 100) - 1), 0)
  pair(rolling, steep).connect(swell.gain)
  const compressor = ctx.createDynamicsCompressor()
  compressor.attack.value = 0.005
  compressor.release.value = 0.18
  compressor.knee.value = 9
  sum.connect(filter('highpass', 46)).connect(swell).connect(compressor)
  const trim = scale(compressor, 1)
  const output = scale(curve(trim, x => 0.31 * Math.tanh(x * 3.35)), 0)
  output.connect(destination)
  const meter = stereoAnalysers(ctx, output)
  // Reuse the two RMS taps. Compute spectra only when the visible receiver
  // requests a reading, after measuring each ear in the time domain.
  const spectrum = new Float32Array(80)
  const binWidth = ctx.sampleRate / meter.samples.length
  const right = new Float32Array(meter.samples.length)
  let lines: ReturnType<typeof stereoLines> | undefined
  let active = false, closed = false, initialized = false
  let reach: readonly [low: number, high: number] | undefined
  function adjust(param: AudioParam, value: number) {
    if (initialized) set(param, value, 0.014)
    else param.value = value
  }
  function silence() {
    if (!active) return
    active = false
    set(output.gain, 0, 0.007)
  }

  return {
    update(s) {
      if (closed) return
      if (s.audioSpirit <= 0) return silence()
      active = true
      const wandering = s.audioSpiritHold >= 0.5 ? 0 : s.audioSpiritDrift
      const hz = s.audioTempo / (60 * s.audioSpiritCycle)
      adjust(needle.offset, 2 * (s.audioSpiritTune - bandStart) / bandSpan - 1)
      adjust(drift.gain, 2 * wandering / bandSpan)
      adjust(sweep.frequency, hz)
      adjust(wander.frequency, 1.713 * hz)
      adjust(ripple.frequency, 6.927 * hz)
      adjust(tide.frequency, 2 * hz)
      // The dial covers this stretch and folds back at the ends of the band.
      // Include the last one, because Tune glides from there.
      const next = [s.audioSpiritTune - wandering, s.audioSpiritTune + wandering] as const
      const low = Math.min(next[0], reach?.[0] ?? Infinity), high = Math.max(next[1], reach?.[1] ?? -Infinity)
      reach = next
      for (const signal of signals) {
        // A dial near an edge can hear the same beacon twice, once on the way out
        // and once after reflection. A 6550 kHz beacon also needs to be awake near
        // 2 × 6600 − 6550 = 6650 kHz on the unfolded scale.
        const near = [signal.khz, 2 * bandStart - signal.khz, 2 * bandEnd - signal.khz]
          .some(khz => khz > low - s.audioSpiritWidth && khz < high + s.audioSpiritWidth)
        signal.hush(near && s.audioSpiritStatic > 0)
        signal.whistle(near && s.audioSpiritWhistle > 0)
        adjust(signal.frequency, s.audioRoot * signal.ratio)
        // The same offset drives pitch in Hz and reception in widths. Dividing out
        // the station's slope converts Hz back to kHz, so a steeper whistle spans
        // the same part of the dial.
        adjust(signal.width, 1 / (signal.slope * s.audioSpiritWidth))
      }
      adjust(floor.gain, s.audioSpiritStatic * 0.0022)
      adjust(treble.frequency, 1540 + 23 * s.audioSpiritWidth)
      adjust(whistles.gain, s.audioSpiritWhistle * 0.00094)
      adjust(wash.gain, s.audioSpiritWash * 0.0055)
      adjust(interference.gain, s.audioSpiritInterference * 0.0075)
      heard.floor(s.audioSpiritStatic > 0)
      heard.wash(s.audioSpiritWash > 0)
      heard.electrical(s.audioSpiritInterference > 0)
      const shape = s.audioSpiritShape / 100
      adjust(rolling.gain, s.audioSpiritSwell / 100 * (1 - shape))
      adjust(steep.gain, s.audioSpiritSwell / 100 * shape)
      const amount = s.audioSpiritCompress / 100
      adjust(compressor.threshold, -15 - 23 * amount)
      adjust(compressor.ratio, 1 + 8 * amount)
      adjust(trim.gain, 1 / (1 + amount * (3.7 - 2.75 * amount)))
      initialized = true
      set(output.gain, s.audioSpirit / 100, 0.017)
    },
    read(): SpiritReading | undefined {
      if (!active) return
      dial.getFloatTimeDomainData(position)
      const tuned = bandStart + (((position.at(-1) ?? 0) + 1) / 2) * bandSpan
      let energy = 0
      spectrum.fill(-90)
      meter.meters[0]!.getFloatTimeDomainData(meter.samples)
      meter.meters[1]!.getFloatTimeDomainData(right)
      for (let i = meter.start; i < meter.samples.length; i++) energy += meter.samples[i]! ** 2 + right[i]! ** 2
      lines ??= stereoLines(meter.samples.length)
      lines.read(meter.samples, right)
      for (let i = 0; i < lines.left.length; i++) {
        const band = Math.floor(i * binWidth / 100)
        if (band >= spectrum.length) break
        spectrum[band] = Math.max(spectrum[band]!, lines.left[i]!, lines.right[i]!)
      }
      return {
        spectrum,
        time: ctx.currentTime,
        phase: (tuned - bandStart) / bandSpan,
        points: [[tuned, compressor.reduction]],
        level: Math.sqrt(energy / (2 * (meter.samples.length - meter.start))),
      }
    },
    silence,
    close() {
      if (closed) return
      closed = true
      silence()
      // The needle can only end while something still listens to it.
      heard.floor(true)
      needle.addEventListener('ended', () => {
        meter.disconnect()
        output.disconnect()
      }, { once: true })
      for (const source of sources) source.stop(ctx.currentTime + nodes.lead + 0.1)
    },
  }
}
