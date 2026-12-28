import { digitalTape } from '../audio/digital-tape'
import { recorderProfiles } from '../audio/recorder'
import { tapeCompander } from '../audio/tape-compander'
import { triode } from '../audio/triode'
import { oxide } from '../audio/oxide'
import type { TapeHead } from './tape-design'

export type TapeFrame = TapeHead & { Mix: number }
export interface TapeMeter {
  inputL: number
  inputR: number
  outputL: number
  outputR: number
  peakL: number
  peakR: number
  cents: number
}

export const recorderParts = { digitalTape, recorderProfiles, tapeCompander }

// Pass the factories explicitly when building the processor in the
// worklet Blob, in the single-file edition and in offline measurement tests.
// The state lives in local variables while a block is processed. Shared
// closure variables gave the same samples at more than twice the cost.
export function tapeKernel(rate: number, insert: boolean, seed: number, valve = triode, coating = oxide, parts = recorderParts) {
  const profiles = parts.recorderProfiles()
  const digital = parts.digitalTape(rate)
  let profile = profiles[0]!, machine = 0
  const transition = 1 / (.008 * rate)

  const pi = Math.PI
  const db = Math.LN10 / 20
  const gain = (value: number) => Math.exp(value * db)
  const pole = (hz: number) => -Math.expm1(-pi * hz / rate)
  const smooth = -Math.expm1(-1 / (0.012 * rate))
  const glide = -Math.expm1(-1 / (0.055 * rate))
  const rise = -Math.expm1(-1 / (0.004 * rate))
  const fall = -Math.expm1(-1 / (0.075 * rate))
  const vu = -Math.expm1(-1 / (0.09 * rate))
  const hold = 1 + Math.expm1(-1 / (0.75 * rate))
  const dc = pole(14), dirt = pole(1600), noiseHigh = pole(2100)
  const relax = 1 - pole(8)
  const meter: TapeMeter = { inputL: 0, inputR: 0, outputL: 0, outputR: 0, peakL: 0, peakR: 0, cents: 0 }
  // The delay varies around its center. Both ears use the same position.
  const period = 2 ** Math.ceil(Math.log2(rate * 0.022 + 32))
  const mask = period - 1

  function noise(state: number) {
    let x = state | 1
    return () => {
      x ^= x << 13
      x ^= x >>> 17
      x ^= x << 5
      return x / 2147483648
    }
  }
  const motionNoise = noise(seed ^ 0x5227c691)
  const wearNoise = noise(seed ^ 0x1bb58771)

  // Values that both ears share, worked out once for each frame of a block.
  const lanes = 12
  let shared = new Float64Array(128 * lanes)
  // Filter settings that hold for a whole block.
  const tone = { shelf: 0, record: 0, replay: 0, undo: 1, bass: 0, bassNorm: 0, air: 0, airNorm: 0, noiseLow: 0 }
  const motor = {
    ips: 15, bias: 0, wow: 0, flutter: 0, warble: 0, wowPhase: 0, flutterPhase: 0, drift: 0,
    slip: 0, slipStart: 0, slipEnd: 0, slipRate: 2, delay: 0, lag: 0,
  }
  const level = {
    fade: 0, blend: 0, trim: 1, pre: 0, post: 0, flux: 0, memory: 0, bump: 0, hiss: 0,
    wear: 0, patch: 0, dropout: 0, remaining: 0,
  }
  let first = true
  let pos = 0

  function channel(random: number) {
    const inputValve = valve(rate * 2), outputValve = valve(rate * 2), stock = coating(rate * 2)
    const up = new Float64Array(8), even = new Float64Array(8), odd = new Float64Array(8)
    const tape = new Float32Array(period), original = new Float32Array(period)
    const encode = parts.tapeCompander(rate * 2), decode = parts.tapeCompander(rate * 2)
    const dat = digital()
    let digitalMix = -1, cassette = -1
    const held = {
      mag: 0, low: 0, high: 0, head1: 0, head2: 0, gap1: 0, gap2: 0, valveDC: 0, outputDC: 0,
      lowNoise: 0, smoothNoise: 0, oxide: 0, activity: 0, random: random | 1,
    }

    return (s: TapeFrame, input: Float32Array, output: Float32Array) => {
      const digitalTarget = +(machine === 6)
      const mode = Math.round(s.Digital ?? 0)
      const cassetteTarget = +!!profile.compander
      if (digitalMix < 0) digitalMix = digitalTarget
      if (cassette < 0) cassette = cassetteTarget
      if (digitalTarget || digitalMix) dat.set(mode)
      const wasCassette = cassette
      const resistance = (s.ValveBias ?? 100) / 100, reservoir = (s.ValveSag ?? 60) / 100
      inputValve.set(s.TubePre > 0 ? s.RecordValve : 0, s.TubePre, resistance, reservoir)
      outputValve.set(s.TubePost > 0 ? s.PlayValve : 0, s.TubePost, resistance, reservoir)
      stock.set(s.Stock ?? 0, s.Bias / 100, Math.min(1, profile.flux * s.Saturation / 100))
      const recordTube = inputValve.active, playTube = outputValve.active, magnetic = stock.active
      let {
        mag, low, high, head1, head2, gap1, gap2, valveDC, outputDC,
        lowNoise, smoothNoise, oxide, activity, random: x,
      } = held
      const { shelf, record, replay, undo, bass, bassNorm, air, airNorm, noiseLow } = tone
      const frames = shared
      for (let j = 0, at = 0, p = pos; j < input.length; j++, at += lanes, p = (p + 1) & mask) {
        const pre = frames[at]!, post = frames[at + 1]!, flux = frames[at + 2]!
        const memory = frames[at + 3]!, bump = frames[at + 4]!, hiss = frames[at + 5]!
        const patch = frames[at + 6]!, trim = frames[at + 7]!, blend = frames[at + 8]!
        const fade = frames[at + 9]!, delay = frames[at + 10]!, center = frames[at + 11]!
        const coercion = memory * 0.048
        const dry = input[j]!
        // Feed the new head before turning down the old one. Fading
        // through the empty DAT delay line makes a notch on live swaps.
        const digitalOut = digitalTarget || digitalMix ? dat.tick(dry) : 0
        if (!digitalTarget || dat.ready) digitalMix += Math.max(-transition, Math.min(transition, digitalTarget - digitalMix))
        cassette += Math.max(-transition, Math.min(transition, cassetteTarget - cassette))
        const gate = Math.min(1, 12000 * Math.abs(dry))
        activity += (gate - activity) * (gate > activity ? rise : fall)
        const i = p & 7
        up[i] = dry
        for (let half = 0; half < 2; half++) {
          // Even polyphase part of a 15-tap half-band FIR. The odd part consists
          // of just the center tap. Two passes add seven base-rate samples.
          const sample = half ? up[(i - 3) & 7]! : 2 * (-0.00366518318 * (up[i]! + up[(i + 1) & 7]!)
            + 0.01624008616 * (up[(i - 1) & 7]! + up[(i + 2) & 7]!)
            - 0.06866899989 * (up[(i - 2) & 7]! + up[(i + 3) & 7]!)
            + 0.30609409691 * (up[(i - 3) & 7]! + up[(i + 4) & 7]!))
          // Unequal positive and negative compression gives each valve a second
          // harmonic. Small-signal gain stays at unity and a zero setting is linear.
          const hot = pre * sample, bent = sample / Math.sqrt(1 + hot * hot)
          const originalPre = bent * (1 + 0.24 * pre * bent)
          const tube = recordTube ? inputValve.tick(sample, originalPre) : originalPre
          valveDC += dc * (tube - valveDC)
          // The cassette compresses quiet details before the coating.
          // Decode from the *played* signal, including head loss and noise.
          let signal = tube - valveDC
          if (cassette) signal += cassette * (encode.tick(signal, 5, .22, false) - signal)
          // Complementary one-pole shelves put more treble onto the coating
          // than comes off it. Hot transients lose brilliance before the bass.
          low += record * (signal - low)
          const field = signal + shelf * (signal - low)
          // A play operator retains part of the last magnetization until the
          // field moves beyond a narrow band. The two sweep directions differ.
          // Let residual flux relax into silence. A fixed offset would turn
          // wear into audible pulses long after the last note finished.
          mag = Math.max(field - coercion, Math.min(field + coercion, mag * relax))
          const stored = field + memory * (mag - field)
          const dense = flux * stored
          const softTape = stored / Math.sqrt(1 + dense * dense)
          const saturated = magnetic ? stock.tick(field, softTape) : softTape
          high += replay * (saturated - high)
          const equalized = high + undo * (saturated - high)

          // State-variable filters at twice the context rate. The playback
          // head adds a broad bass peak and loses short wavelengths at the gap.
          const hp = (equalized - (1.15 + bass) * head1 - head2) * bassNorm
          const bp = bass * hp + head1
          head1 = bp + bass * hp
          head2 += 2 * bass * bp
          const top = (equalized + 1.15 * bump * bp - (1.48 + air) * gap1 - gap2) * airNorm
          const mid = air * top + gap1
          gap1 = mid + air * top
          const treble = air * mid + gap2
          gap2 = treble + air * mid
          oxide += dirt * (treble - oxide)
          const playback = (treble + patch * (oxide - treble)) * (1 - patch * 0.79)

          // No noise is injected into a disconnected or hard-panned ear.
          x ^= x << 13
          x ^= x >>> 17
          x ^= x << 5
          const white = x / 2147483648
          lowNoise += noiseHigh * (white - lowNoise)
          smoothNoise += noiseLow * (white - lowNoise - smoothNoise)
          let played = playback + hiss * activity * smoothNoise
          if (cassette) {
            // A fast bias/speed sweep can momentarily mismatch the two
            // envelopes. Let the cassette output amplifier round that peak.
            const expanded = decode.tick(played, 5, .22, true)
            const line = expanded / Math.sqrt(1 + expanded * expanded)
            played += cassette * (line - played)
          }
          const warm = post * played, soft = played / Math.sqrt(1 + warm * warm)
          const originalPost = soft * (1 + 0.24 * post * soft)
          const out = playTube ? outputValve.tick(played, originalPost) : originalPost
          outputDC += dc * (out - outputDC)
          if (half) odd[i] = out - outputDC
          else even[i] = out - outputDC
        }
        tape[p] = -0.00366518318 * (even[i]! + even[(i + 1) & 7]!)
          + 0.01624008616 * (even[(i - 1) & 7]! + even[(i + 2) & 7]!)
          - 0.06866899989 * (even[(i - 2) & 7]! + even[(i + 3) & 7]!)
          + 0.30609409691 * (even[(i - 3) & 7]! + even[(i + 4) & 7]!)
          + 0.5 * odd[(i - 4) & 7]!
        let wet = trim * read(tape, p, delay + 1)
        if (digitalMix) {
          const pcm = trim * digitalOut
          wet = digitalMix === 1 ? pcm : wet + digitalMix * (pcm - wet)
        }
        if (!insert) {
          output[j] = fade * wet
          continue
        }
        // Blend against a copy with the same nominal delay, then subtract
        // the exact input still wired to Output EQ. Bypass needs no worklet.
        original[p] = dry
        // The nominal eight frames allow seven for the two half-band filters and
        // one for the tape read. At 48 kHz and 15 ips with motion, noise and drive
        // off, twice a settled 50% insert render minus a 100% render isolates the
        // dry impulse at +8. The filtered wet pulse peaked at +9.
        let aligned = read(original, p, center + 8)
        if (digitalMix) aligned += digitalMix * (dat.dry(original, p, mask) - aligned)
        output[j] = fade * (aligned + blend * (wet - aligned) - dry)
      }
      if (!digitalMix && !digitalTarget) dat.clear()
      if (!cassette && wasCassette) {
        encode.clear()
        decode.clear()
      }
      held.mag = mag
      held.low = low
      held.high = high
      held.head1 = head1
      held.head2 = head2
      held.gap1 = gap1
      held.gap2 = gap2
      held.valveDC = valveDC
      held.outputDC = outputDC
      held.lowNoise = lowNoise
      held.smoothNoise = smoothNoise
      held.oxide = oxide
      held.activity = activity
      held.random = x
    }
  }

  function read(tape: Float32Array, p: number, distance: number) {
    const whole = Math.floor(distance), f = distance - whole, k = p - whole
    const a = tape[(k + 1) & mask]!, b = tape[k & mask]!
    const c = tape[(k - 1) & mask]!, d = tape[(k - 2) & mask]!
    // Cubic interpolation through the two nearest samples and their neighbors.
    return b + 0.5 * f * (c - a + f * (2*a - 5*b + 4*c - d + f * (3*(b - c) + d - a)))
  }

  // Turn the dials into filter settings, then move every smoothed value and
  // the motor through the block, one frame at a time.
  function advance(s: TapeFrame, length: number) {
    let { ips, bias, wow, flutter, warble, wowPhase, flutterPhase, drift, slip, slipStart, slipEnd, slipRate, delay, lag } = motor
    let { fade, blend, trim, pre, post, flux, memory, bump, hiss, wear, patch, dropout, remaining } = level
    machine = Math.round(s.Machine ?? 0)
    profile = profiles[machine] ?? profiles[0]!
    const track = first ? 1 : -Math.expm1(-length / (rate * 0.038))
    ips += track * (s.Speed - ips)
    bias += track * (s.Bias / 100 - bias)
    // Tape speeds are in inches per second. Four doublings take 1.875 to 30, so this
    // maps that range to 0–1 with equal spacing for each doubling.
    const speed = Math.log2(ips / 1.875) / 4
    const hz = (29 + 88 * (ips / 30) ** 0.88) * profile.bump
    const cutoff = Math.min(0.46 * rate, (4700 + 16000 * speed ** 1.26) * 2 ** (-0.36 * bias) * profile.gap)
    tone.bass = Math.tan(pi * hz / (2 * rate))
    tone.bassNorm = 1 / (1 + tone.bass * (1.15 + tone.bass))
    tone.air = Math.tan(pi * cutoff / (2 * rate))
    tone.airNorm = 1 / (1 + tone.air * (1.48 + tone.air))
    tone.noiseLow = pole(cutoff * 0.86)
    tone.shelf = (1.25 - 0.62 * speed) * profile.emphasis
    tone.record = pole(2900 + speed * 2400)
    // Inverse of the discrete recording shelf at normal bias.
    tone.replay = tone.record / (1 + tone.shelf * (1 - tone.record))
    tone.undo = (1 - tone.shelf * bias * 0.29) / (1 + tone.shelf)
    const drive = s.Saturation / 100
    const gainIn = (gain(s.TubePre) - 1) * 0.76, gainOut = (gain(s.TubePost) - 1) * 0.76
    const compress = drive * (0.75 + 11 * drive) * (1 - 0.16 * bias) * profile.flux
    const residual = drive * 0.19 * (1 - 0.65 * bias) * profile.remanence
    const gainLow = gain(s.Bump) - 1, gainTape = gain(s.Trim)
    const noiseGain = 0.037 * (s.Hiss / 100) ** 2.5 * Math.sqrt(rate / 48000)
    const slow = 0.0029 * (s.Wow / 100) ** 1.6 * profile.motion
    const fast = 0.00019 * (s.Flutter / 100) ** 1.5 * profile.motion
    const wander = 0.005 * (s.Warble / 100) ** 1.55 * profile.motion
    const worn = s.Wear / 100
    const wowStep = (2 * pi * (0.38 + speed * 0.57)) / rate
    const flutterStep = (2 * pi * (5.2 + speed * 5.7)) / rate
    const on = s.Mix > 0 ? 1 : 0
    const fraction = s.Mix / 100
    if (first) {
      pre = gainIn
      post = gainOut
      flux = compress
      memory = residual
      bump = gainLow
      trim = gainTape
      hiss = noiseGain
      wow = slow
      flutter = fast
      warble = wander
      wear = worn
      blend = fraction
      delay = rate * (wow + flutter + warble)
      first = false
    }
    if (shared.length < length * lanes) shared = new Float64Array(length * lanes)
    const frames = shared
    for (let i = 0, at = 0; i < length; i++, at += lanes) {
      fade += smooth * (on - fade)
      if (!on && fade < 1e-6) fade = 0
      if (on) blend += smooth * (fraction - blend)
      trim += smooth * (gainTape - trim)
      pre += smooth * (gainIn - pre)
      post += smooth * (gainOut - post)
      flux += smooth * (compress - flux)
      memory += smooth * (residual - memory)
      bump += smooth * (gainLow - bump)
      hiss += smooth * (noiseGain - hiss)
      wear += smooth * (worn - wear)
      if (--remaining <= 0) {
        dropout = dropout ? 0 : 0.64 + 0.35 * wearNoise()
        remaining = rate * (dropout ? 0.049 + 0.034 * wearNoise() : (0.45 + 0.34 * wearNoise()) / (0.36 + wear))
      }
      patch += smooth * (dropout * wear - patch)
      wow += glide * (slow - wow)
      flutter += glide * (fast - flutter)
      warble += glide * (wander - warble)
      wowPhase += wowStep
      flutterPhase += flutterStep
      drift += 1.13 / rate
      slip += slipRate / rate
      if (slip >= 1) {
        slip -= 1
        slipStart = slipEnd
        slipEnd = motionNoise()
        slipRate = 3.7 + 2.1 * motionNoise()
      }
      const bend = slipStart + (slipEnd - slipStart) * slip * slip * (3 - 2 * slip)
      const wheel = Math.sin(wowPhase + 0.3 * Math.sin(drift))
      const roller = Math.sin(flutterPhase + 0.85 * Math.sin(2.39 * wowPhase))
      const center = rate * (wow + flutter + warble)
      const next = center + rate * (wow * wheel + flutter * roller + warble * bend)
      // Lag is the change in delay per frame. Holding it at 1 would reread the
      // same sample indefinitely. Limiting it here also bounds the pitch swing
      // during abrupt edits.
      lag = Math.max(-0.09, Math.min(0.09, next - delay))
      delay += lag
      frames[at] = pre
      frames[at + 1] = post
      frames[at + 2] = flux
      frames[at + 3] = memory
      frames[at + 4] = bump
      frames[at + 5] = hiss
      frames[at + 6] = patch
      frames[at + 7] = trim
      frames[at + 8] = blend
      frames[at + 9] = fade
      frames[at + 10] = delay
      frames[at + 11] = center
    }
    motor.ips = ips
    motor.bias = bias
    motor.wow = wow
    motor.flutter = flutter
    motor.warble = warble
    motor.wowPhase = wowPhase
    motor.flutterPhase = flutterPhase
    motor.drift = drift
    motor.slip = slip
    motor.slipStart = slipStart
    motor.slipEnd = slipEnd
    motor.slipRate = slipRate
    motor.delay = delay
    motor.lag = lag
    level.fade = fade
    level.blend = blend
    level.trim = trim
    level.pre = pre
    level.post = post
    level.flux = flux
    level.memory = memory
    level.bump = bump
    level.hiss = hiss
    level.wear = wear
    level.patch = patch
    level.dropout = dropout
    level.remaining = remaining
  }

  const left = channel(seed ^ 0x6ac55493), right = channel(seed ^ 0x11662ba7)
  function process(s: TapeFrame, l: Float32Array, r: Float32Array, outL: Float32Array, outR: Float32Array) {
    advance(s, l.length)
    let { inputL, inputR, outputL, outputR, peakL, peakR } = meter
    for (let i = 0; i < l.length; i++) {
      inputL += vu * (l[i]! * l[i]! - inputL)
      inputR += vu * (r[i]! * r[i]! - inputR)
    }
    left(s, l, outL)
    right(s, r, outR)
    pos = (pos + l.length) & mask
    for (let i = 0; i < l.length; i++) {
      const u = insert ? l[i]! + outL[i]! : outL[i]!, v = insert ? r[i]! + outR[i]! : outR[i]!
      outputL += vu * (u * u - outputL)
      outputR += vu * (v * v - outputR)
      peakL = Math.max(hold * peakL, Math.abs(u))
      peakR = Math.max(hold * peakR, Math.abs(v))
    }
    meter.inputL = inputL
    meter.inputR = inputR
    meter.outputL = outputL
    meter.outputR = outputR
    meter.peakL = peakL
    meter.peakR = peakR
    // The read position is n − delay[n]. Increasing the delay by lag each frame
    // makes playback run at 1 − lag. The ±.09 limits give −163.27 and +149.19
    // cents because equal pitch intervals are ratios of speeds.
    meter.cents = machine === 6 ? 0 : 1200 * Math.log2(1 - motor.lag)
  }
  return { process, meter }
}
