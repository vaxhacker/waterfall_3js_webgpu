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

// Keep the complete kernel self-contained. It also runs verbatim in the
// worklet Blob, in the single-file edition and in offline measurement tests.
export function tapeKernel(rate: number, insert: boolean, seed: number) {
  const pi = Math.PI
  const db = Math.LN10 / 20
  const gain = (value: number) => Math.exp(value * db)
  const smooth = -Math.expm1(-1 / (0.012 * rate))
  const glide = -Math.expm1(-1 / (0.055 * rate))
  const rise = -Math.expm1(-1 / (0.004 * rate))
  const fall = -Math.expm1(-1 / (0.075 * rate))
  const vu = -Math.expm1(-1 / (0.09 * rate))
  const hold = 1 + Math.expm1(-1 / (0.75 * rate))
  const meter: TapeMeter = { inputL: 0, inputR: 0, outputL: 0, outputR: 0, peakL: 0, peakR: 0, cents: 0 }
  // The delay varies around its center. Both ears use the same position.
  const period = 2 ** Math.ceil(Math.log2(rate * 0.022 + 32))
  const mask = period - 1
  let pos = 0, delay = 0, center = 0, lag = 0
  let wow = 0, flutter = 0, warble = 0, wear = 0
  let wowPhase = 0, flutterPhase = 0, drift = 0, slip = 0
  let slipStart = 0, slipEnd = 0, slipRate = 2
  let patch = 0, dropout = 0, remaining = 0
  let fade = 0, blend = 0, trim = 1, ips = 15, bias = 0, bump = 0
  let pre = 0, post = 0, flux = 0, coercion = 0, memory = 0, hiss = 0
  let record = 0, replay = 0, shelf = 0, undo = 1
  let bass = 0, bassNorm = 0, air = 0, airNorm = 0, noiseLow = 0
  let first = true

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
  const pole = (hz: number) => -Math.expm1(-pi * hz / rate)
  const dc = pole(14), dirt = pole(1600), noiseHigh = pole(2100)
  const relax = 1 - pole(8)

  // Unequal positive and negative compression gives each valve a second
  // harmonic. Small-signal gain stays at unity and a zero setting is linear.
  function valve(x: number, drive: number) {
    const u = drive * x
    const y = x / Math.sqrt(1 + u * u)
    return y * (1 + 0.24 * drive * y)
  }

  // Even polyphase part of a 15-tap half-band FIR. The odd part consists
  // of just the center tap. Two passes add seven base-rate samples.
  function fir(a: Float64Array, i: number) {
    return -0.00366518318 * (a[i]! + a[(i + 1) & 7]!)
      + 0.01624008616 * (a[(i - 1) & 7]! + a[(i + 2) & 7]!)
      - 0.06866899989 * (a[(i - 2) & 7]! + a[(i + 3) & 7]!)
      + 0.30609409691 * (a[(i - 3) & 7]! + a[(i + 4) & 7]!)
  }
  function read(tape: Float32Array, distance: number) {
    const whole = Math.floor(distance), f = distance - whole, k = pos - whole
    const a = tape[(k + 1) & mask]!, b = tape[k & mask]!
    const c = tape[(k - 1) & mask]!, d = tape[(k - 2) & mask]!
    // Cubic interpolation through the two nearest samples and their neighbors.
    return b + 0.5 * f * (c - a + f * (2*a - 5*b + 4*c - d + f * (3*(b - c) + d - a)))
  }

  function channel(random: () => number) {
    const up = new Float64Array(8), even = new Float64Array(8), odd = new Float64Array(8)
    const tape = new Float32Array(period), original = new Float32Array(period)
    let mag = 0, low = 0, high = 0, head1 = 0, head2 = 0, gap1 = 0, gap2 = 0
    let valveDC = 0, outputDC = 0, lowNoise = 0, smoothNoise = 0, oxide = 0, activity = 0

    function pass(x: number) {
      const tube = valve(x, pre)
      valveDC += dc * (tube - valveDC)
      const input = tube - valveDC
      // Complementary one-pole shelves put more treble onto the coating
      // than comes off it. Hot transients lose brilliance before the bass.
      low += record * (input - low)
      const field = input + shelf * (input - low)
      // A play operator retains part of the last magnetization until the
      // field moves beyond a narrow band. The two sweep directions differ.
      // Let residual flux relax into silence. A fixed offset would turn
      // wear into audible pulses long after the last note finished.
      mag = Math.max(field - coercion, Math.min(field + coercion, mag * relax))
      const stored = field + memory * (mag - field)
      const saturated = stored / Math.sqrt(1 + (flux * stored) ** 2)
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
      const white = random()
      lowNoise += noiseHigh * (white - lowNoise)
      smoothNoise += noiseLow * (white - lowNoise - smoothNoise)
      const out = valve(playback + hiss * activity * smoothNoise, post)
      outputDC += dc * (out - outputDC)
      return out - outputDC
    }

    return (x: number) => {
      const gate = Math.min(1, 12000 * Math.abs(x))
      activity += (gate - activity) * (gate > activity ? rise : fall)
      const i = pos & 7
      up[i] = x
      even[i] = pass(2 * fir(up, i))
      odd[i] = pass(up[(i - 3) & 7]!)
      tape[pos] = fir(even, i) + 0.5 * odd[(i - 4) & 7]!
      const wet = trim * read(tape, delay + 1)
      if (!insert) return fade * wet
      // Blend against a copy with the same nominal delay, then subtract
      // the exact input still wired to Output EQ. Bypass needs no worklet.
      original[pos] = x
      const aligned = read(original, center + 8)
      return fade * (aligned + blend * (wet - aligned) - x)
    }
  }

  const left = channel(noise(seed ^ 0x6ac55493)), right = channel(noise(seed ^ 0x11662ba7))
  function process(s: TapeFrame, l: Float32Array, r: Float32Array, outL: Float32Array, outR: Float32Array) {
    const track = first ? 1 : -Math.expm1(-l.length / (rate * 0.038))
    ips += track * (s.Speed - ips)
    bias += track * (s.Bias / 100 - bias)
    const speed = Math.log2(ips / 1.875) / 4
    const hz = 29 + 88 * (ips / 30) ** 0.88
    const cutoff = Math.min(0.46 * rate, (4700 + 16000 * speed ** 1.26) * 2 ** (-0.36 * bias))
    bass = Math.tan(pi * hz / (2 * rate))
    bassNorm = 1 / (1 + bass * (1.15 + bass))
    air = Math.tan(pi * cutoff / (2 * rate))
    airNorm = 1 / (1 + air * (1.48 + air))
    noiseLow = pole(cutoff * 0.86)
    shelf = 1.25 - 0.62 * speed
    record = pole(2900 + speed * 2400)
    // Inverse of the discrete recording shelf at normal bias.
    replay = record / (1 + shelf * (1 - record))
    undo = (1 - shelf * bias * 0.29) / (1 + shelf)
    const drive = s.Saturation / 100
    const gainIn = (gain(s.TubePre) - 1) * 0.76, gainOut = (gain(s.TubePost) - 1) * 0.76
    const compress = drive * (0.75 + 11 * drive) * (1 - 0.16 * bias)
    const residual = drive * 0.19 * (1 - 0.65 * bias)
    const gainLow = gain(s.Bump) - 1, gainTape = gain(s.Trim)
    const noiseGain = 0.037 * (s.Hiss / 100) ** 2.5 * Math.sqrt(rate / 48000)
    const slow = 0.0029 * (s.Wow / 100) ** 1.6
    const fast = 0.00019 * (s.Flutter / 100) ** 1.5
    const wander = 0.005 * (s.Warble / 100) ** 1.55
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
    for (let i = 0; i < l.length; i++) {
      fade += smooth * (on - fade)
      if (!on && fade < 1e-6) fade = 0
      if (on) blend += smooth * (fraction - blend)
      trim += smooth * (gainTape - trim)
      pre += smooth * (gainIn - pre)
      post += smooth * (gainOut - post)
      flux += smooth * (compress - flux)
      memory += smooth * (residual - memory)
      coercion = memory * 0.048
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
      center = rate * (wow + flutter + warble)
      const next = center + rate * (wow * wheel + flutter * roller + warble * bend)
      lag = Math.max(-0.09, Math.min(0.09, next - delay))
      delay += lag
      const x = l[i]!, y = r[i]!
      const a = left(x), b = right(y)
      outL[i] = a
      outR[i] = b
      pos = (pos + 1) & mask
      const u = insert ? x + a : a, v = insert ? y + b : b
      meter.inputL += vu * (x * x - meter.inputL)
      meter.inputR += vu * (y * y - meter.inputR)
      meter.outputL += vu * (u * u - meter.outputL)
      meter.outputR += vu * (v * v - meter.outputR)
      meter.peakL = Math.max(hold * meter.peakL, Math.abs(u))
      meter.peakR = Math.max(hold * meter.peakR, Math.abs(v))
    }
    meter.cents = 1200 * Math.log2(1 - lag)
  }
  return { process, meter }
}
