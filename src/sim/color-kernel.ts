import type { ColorEffect, ColorKey } from '@waterfallsim/studio/scene/color-catalog'

export type ColorFrame = Partial<Record<ColorKey, number>> & {
  audioTempo: number; phase?: number
  /** Drive runs in driveKernel, not here. Read once, from the first frame. */
  extraOversampling?: boolean
}

/** Self-contained worklet factory. Only delay effects allocate circular buffers.
 * The spectral bank uses complementary differences of seven low passes.
 * Their sum, including the residual high band, is the unfiltered sample. */
export function colorKernel(rate: number, first: ColorFrame, effect: ColorEffect) {
  const spectrum = effect === 'Spectrum', flight = effect === 'TURBULENCE'
  const trails = effect === 'Trails', dotted = effect === 'Dotted'
  const peak = effect === 'Peak', drive = effect === 'Drive'
  const channels = spectrum ? 16 : peak || drive ? 0 : 2
  const length = Math.ceil(rate * 2) + 1
  const ring = new Float32Array(channels * length)
  const filters = new Float64Array(16), band = new Float64Array(2)
  const coefficients = [95, 220, 480, 1050, 2300, 4800, 9500].map(f => 1 - Math.exp(-2 * Math.PI * f / rate))
  const offsets = new Float64Array(8), taps = new Float64Array(8)
  const mix = new Float64Array(2)
  const meter = new Float32Array(1)
  const ease = 1 - Math.exp(-1 / (.004 * rate))
  const roll = 1 - Math.exp(-2 * Math.PI * 3400 / rate)
  const gainFrames = Math.round(.008 * rate)
  let currentGain = 0, nextGain = 0, gainLeft = 0
  let head = 0, level = 1, gate = 1, blend = 0, wet = 0
  let firstStep = true
  let steps = 0, phase = 0, speed = 0, depth = 0, echoes = 0, feedback = 0, width = 0
  let stereo = 0, stagger = 0
  let gain = 1, corner = 0, damping = 1, release = 0, ceiling = 1
  const glide = Math.round(rate * .012)
  let targetCorner = 0, ratio = 1, remaining = 0
  function update(s: ColorFrame) {
    const beat = 60 / Math.max(24, s.audioTempo)
    wet = (s.audioFlightMix ?? s.audioPrismMix ?? s.audioTrailMix ?? s.audioDottedMix ?? s.audioBurnMix ?? 100) / 100
    feedback = (s.audioFlightFeedback ?? s.audioPrismFeedback ?? s.audioTrailFeedback ?? s.audioDottedFeedback ?? 0) / 100
    width = (s.audioTrailWidth ?? s.audioPrismSpread ?? 0) / 100
    if (flight) {
      stereo = (s.audioFlightTrails ?? 0) >= .5 ? 1 : 0
      width = (s.audioFlightTrailWidth ?? 120) / 100
      taps[2] = (s.audioFlightTrailTime ?? 370) * rate / 1000
      taps[3] = taps[2] * 1.37
    }
    if (spectrum) {
      for (let i=0; i<8; i++) taps[i] = (s[(`audioPrismBand${i+1}`) as ColorKey] ?? 0) * rate / 1000
    } else if (trails) {
      taps[0] = s.audioTrailTime! * rate / 1000
      taps[1] = taps[0]! * 1.37
    } else if (flight || dotted) {
      taps[0] = taps[1] = .75 * beat * rate
    }
    if (flight || drive) {
      gain = 10 ** ((s.audioFlightDrive ?? s.audioBurnDrive ?? 0) / 20)
      const next = Math.tan(Math.PI * Math.min(.44, (s.audioFlightCutoff ?? s.audioBurnCutoff!) / rate))
      // Start at the saved cutoff. Glide live changes in octaves from the
      // current position, even if the next edit arrives before we settle.
      if (!corner) corner = targetCorner = next
      else if (next !== targetCorner) {
        targetCorner = next
        ratio = (next / corner) ** (1 / glide)
        remaining = glide
      }
      damping = 1.42 - (s.audioFlightResonance ?? 0) * .013
      speed = 4 / beat
      phase = s.phase ?? 0
      depth = (s.audioFlightDepth ?? 0) / 100
      steps = Math.round(s.audioFlightPattern ?? 0)
      echoes = (s.audioFlightEcho ?? 0) / 100
      if (!currentGain) currentGain = gain
      // Reverse a move back to its start without changing the mix.
      if (gainLeft && gain === currentGain) {
        currentGain = nextGain
        nextGain = gain
        gainLeft = gainFrames - gainLeft
      }
    }
    if (peak) {
      ceiling = 10 ** (s.audioPeakCeiling! / 20)
      release = 1 - Math.exp(-1000 / (rate * s.audioPeakRelease!))
    }
  }
  update(first)
  offsets.set(taps)
  stagger = stereo
  blend = wet
  function read(track: number, delay: number) {
    const point = head - Math.max(1, delay)
    // A tiny negative fraction plus length can round up to length.
    // Wrap the integer index and retain the fraction at its original scale.
    const base = Math.floor(point)
    const a = base < 0 ? base + length : base
    const b = a + 1 === length ? 0 : a + 1
    const start = track * length
    return ring[start + a]! + (point - base) * (ring[start + b]! - ring[start + a]!)
  }
  function saturate(signal: number, amount: number) {
    return Math.tanh(signal * amount) / Math.sqrt(amount)
  }
  function process(time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    let h = 1 / (1 + corner * (corner + damping))
    for (let i=0; i<outL.length; i++) {
      const l = left?.[i] || 0, r = right ? (right[i] || 0) : l
      blend += (wet - blend) * ease
      if (peak) {
        const target = Math.min(1, ceiling / Math.max(1e-10, Math.abs(l), Math.abs(r)))
        level = target < level ? target : level + (target - level) * release
        outL[i] = l * level
        outR[i] = r * level
        continue
      }
      if (remaining) {
        corner = --remaining ? corner * ratio : targetCorner
        h = 1 / (1 + corner * (corner + damping))
      }
      if (flight) {
        // Derive the sequencer index from absolute audio time for each sample. The low
        // four bits wrap the integer step into the 16-bit pattern even when a
        // processing block straddles a step boundary.
        const step = Math.floor(phase + (time + i / rate) * speed) & 15
        // A transport can start on any step. Start at that gain so a closed
        // step never admits the first transient, then smooth later edges.
        const target = steps & (1 << step) ? 1 : 1 - depth
        gate = firstStep ? target : gate + (target - gate) * ease
        firstStep = false
        meter[0] = step
        // Fade between read heads on the same delay line. A mode change
        // keeps the tail without sweeping its pitch through the two times.
        stagger += (stereo - stagger) * ease
        if (Math.abs(stereo - stagger) < 1e-6) stagger = stereo
      }
      if (spectrum) {
        for (let j=0; j<8; j++) offsets[j] = offsets[j]! + (taps[j]! - offsets[j]!) * ease
        for (let ear=0; ear<2; ear++) {
          const x = ear ? r : l
          let previous = 0, sum = 0
          for (let j=0; j<8; j++) {
            const n = ear * 8 + j
            const low = j === 7 ? x : filters[n]! + coefficients[j]! * (x - filters[n]!)
            filters[n] = low
            // Each band is the difference of adjacent low-pass outputs. The last uses
            // the original sample as its upper bound. With no delay, feedback or stereo
            // weighting, the differences telescope back to the input.
            const part = low - previous
            previous = low
            const delayed = offsets[j]! < 1 ? part : read(n, offsets[j]!)
            ring[n * length + head] = part + delayed * feedback
            sum += delayed * ((j & 1) === ear ? 1 : 1 - width)
          }
          mix[ear] = sum
        }
      } else {
        // A gain between two settings can be louder than either end of
        // this saturation curve. Crossfade their outputs before filtering.
        // Finish each short fade before taking the latest new target.
        if ((flight || drive) && !gainLeft && gain !== currentGain) {
          nextGain = gain
          gainLeft = gainFrames
        }
        for (let ear=0; ear<2; ear++) {
          let signal = ear ? r : l
          if (flight || drive) {
            const g = corner
            const start = saturate(signal, currentGain)
            const x = gainLeft ? start + (saturate(signal, nextGain) - start) * (1 - gainLeft / gainFrames) : start
            const v = (band[ear]! + g * (x - filters[ear]!)) * h
            const low = filters[ear]! + g * v
            band[ear] = 2 * v - band[ear]!
            filters[ear] = 2 * low - filters[ear]!
            signal = low * gate
          }
          if (drive) { mix[ear] = signal; continue }
          offsets[ear] = offsets[ear]! + (taps[ear]! - offsets[ear]!) * ease
          let tap = read(ear, offsets[ear]!)
          if (flight) {
            const n = 2 + ear
            offsets[n] = offsets[n]! + (taps[n]! - offsets[n]!) * ease
            if (stagger) tap += stagger * (read(ear, offsets[n]!) - tap)
          }
          const repeat = filters[2 + ear]! + roll * (tap - filters[2 + ear]!)
          filters[2 + ear] = repeat
          ring[(dotted ? ear : 1 - ear) * length + head] = signal + feedback * repeat
          mix[ear] = flight ? signal + repeat * echoes : repeat
        }
        if (gainLeft && !--gainLeft) currentGain = nextGain
        if (flight && stagger) {
          const extra = (filters[2]! - filters[3]!) * (width - 1) * .5 * stagger * echoes
          mix[0] = mix[0]! + extra
          mix[1] = mix[1]! - extra
        }
        if (trails) {
          const mid = (mix[0]! + mix[1]!) / 2, side = (mix[0]! - mix[1]!) * width / 2
          mix[0] = mid + side
          mix[1] = mid - side
        }
      }
      outL[i] = l + blend * (mix[0]! - l)
      outR[i] = r + blend * (mix[1]! - r)
      if (++head === length) head = 0
    }
  }
  return { process, update, meter }
}
