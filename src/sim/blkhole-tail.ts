import type { HoleFrame } from '@waterfallsim/studio/scene/blkhole-design'
import type { unroll } from '@waterfallsim/studio/scene/held-sound'

// Original, close dark rack, staggered stereo rack and dense pedal.
// All lengths fit the original 6200-frame allocation at maximum Size.
export const holeNetworks = [
  [1093, 1357, 1571, 1889, 2179, 2503, 2917, 3389],
  [1289, 1447, 1613, 1831, 2063, 2221, 2357, 2551],
  [757, 1699, 1021, 2671, 1217, 3253, 1997, 3499],
  [499, 769, 977, 1123, 1381, 1607, 2131, 2719],
] as const

/** Eight long paths and eight short all-pass paths. Orthogonal scattering
 * in each pair changes the phase inside the tail without fractional delay
 * losses or a changing loop gain. A normalized Hadamard matrix then
 * redistributes the returns across all paths. */
export function createTail(rate: number, initial: HoleFrame, limit: (x: number) => number, networks: typeof holeNetworks) {
  const frames = networks[0]!
  const scaled = (n: number) => Math.round(n * rate / 48000) | 1
  const capacity = 2 ** Math.ceil(Math.log2(scaled(6200) + 1))
  const mask = capacity - 1
  const lines = frames.map(() => new Float32Array(capacity))
  const short = [89, 139, 193, 251, 311, 359, 443, 499].map(n => new Float32Array(scaled(n)))
  const at = new Int32Array(8), delay = new Int32Array(8), old = new Int32Array(8), requested = new Int32Array(8)
  const low = new Float64Array(8), high = new Float64Array(8), ret = new Float64Array(8)
  const lowTarget = new Float64Array(8), highTarget = new Float64Array(8), retTarget = new Float64Array(8)
  const bass = new Float64Array(8), taps = new Float64Array(8), out = new Float64Array(2)
  const pole = 1 - Math.exp(-2 * Math.PI * 2100 / rate)
  const fade = 1 / (.09 * rate), maxSlope = 12 / rate
  const slew = 1 - Math.exp(-1 / (.022 * rate))
  const phases = new Float64Array([.3, 4.2, 2.65, 1.1, 5.9, 2.0, 4.8, 3.45])
  const ratios = [.73, 1.213, .957, 1.469, .539, 1.051, 1.322, .861]
  const coeff = new Float64Array(8), slope = new Float64Array(8)
  let model = 0, size = -1, cursor = 0, morph = 1, resize = false
  let feed = 0, drive = 0, speed = 0, depth = 0, locked = false
  let infinite = false, closed = false, power = 0

  function update(s: HoleFrame) {
    infinite = s.audioHoleInfinite >= .5
    closed = s.audioHoleHold >= .5
    locked = infinite || closed
    // A crossfade between different delay lengths sheds stored energy.
    // Queue Size while sustaining so even a fast LFO cannot drain a chord.
    const next = Math.round(s.audioHoleModel)
    if (size < 0 || (!locked && (size !== s.audioHoleSize || next !== model))) {
      model = next
      const lengths = networks[model] ?? frames
      size = s.audioHoleSize
      const scale = .28 + 1.48 * (size / 100) ** 1.5
      for (let j = 0; j < 8; j++) requested[j] = scaled(lengths[j]! * scale)
      resize = true
    }
    // Account for the time spent on both sides of each scatterer.
    // A bright, stationary tail therefore follows the chosen T60 even
    // when the short all-pass sections change phase or the room resizes.
    // In samples, T60 = rate × seconds. A path of length L takes gain
    // exp(−ln(1000)·L/T60) so multiplying gains for a total of T60 samples gives
    // .001 at low frequencies. Lock makes the exponent zero.
    const k = locked ? 0 : -Math.log(1000) / (rate * Math.max(1, s.audioHoleDecay))
    const brightness = 2 ** (7 * (1 - s.audioHoleLight / 100)) *
      (model === 1 ? 3.2 : model === 3 ? 1.6 : 1)
    let energy = 0
    for (let j = 0; j < 8; j++) {
      const length = requested[j]!
      const span = short[j]!.length
      lowTarget[j] = Math.exp(k * length)
      highTarget[j] = Math.exp(k * length * brightness)
      retTarget[j] = Math.exp(k * span)
      energy += 1 - Math.exp(-2 * Math.log(1000) * (length + span) /
        (rate * (infinite ? 80 : Math.max(1, s.audioHoleDecay))))
    }
    feed = closed ? 0 : Math.sqrt(energy / 8) * .54
    speed = 2 * Math.PI * s.audioHoleRate / rate
    depth = s.audioHoleDepth * (model === 1 ? .0021 : model === 3 ? .0036 : .0048)
  }
  const modulation = (j: number) => (j & 1 ? -.31 : .31) + depth * Math.sin(phases[j]!)
  /** Put the gains where the settings want them. A glide is only for a tail that plays on. */
  function arrive() {
    low.set(lowTarget)
    high.set(highTarget)
    ret.set(retTarget)
    drive = feed
  }
  update(initial)
  arrive()
  delay.set(requested)
  resize = false
  for (let j = 0; j < 8; ++j) coeff[j] = modulation(j)

  function begin(count: number) {
    if (resize && morph >= 1 && !locked) {
      old.set(delay)
      delay.set(requested)
      morph = 0
      resize = false
    }
    const smooth = 1 - Math.exp(-count / (rate * .022))
    for (let j = 0; j < 8; ++j) {
      low[j] = low[j]! + smooth * (lowTarget[j]! - low[j]!)
      high[j] = high[j]! + smooth * (highTarget[j]! - high[j]!)
      ret[j] = ret[j]! + smooth * (retTarget[j]! - ret[j]!)
      if (closed) slope[j] = 0
      else {
        phases[j] = (phases[j]! + speed * ratios[j]! * count) % (2 * Math.PI)
        const delta = modulation(j) - coeff[j]!
        slope[j] = Math.min(maxSlope, Math.max(-maxSlope, delta / count))
      }
    }
  }

  function sample(l: number, r: number, cosine: number, sine: number) {
    let sum = 0
    for (let j = 0; j < 8; j++) {
      const line = lines[j]!
      let x = line[(cursor - delay[j]!) & mask]!
      if (morph < 1) {
        const before = line[(cursor - old[j]!) & mask]!
        x = before + morph * (x - before)
      }
      const filtered = bass[j]! + pole * (x - bass[j]!)
      bass[j] = filtered
      x = x * high[j]! + filtered * (low[j]! - high[j]!)
      const memory = short[j]!, index = at[j]!
      const z = memory[index]! * ret[j]!
      const g = coeff[j]! + slope[j]!
      coeff[j] = g
      // [g  h] [x] is an orthogonal reflection on every sample, even
      // [h -g] [z] during a sweep. All loss comes from the filters.
      const h = Math.sqrt(1 - g * g)
      const y = x * g + z * h
      const v = x * h - z * g
      memory[index] = Math.abs(v) < 1e-22 ? 0 : v
      at[j] = index + 1 === memory.length ? 0 : index + 1
      taps[j] = y
      sum += y * y
    }
    // Two sets of four rotations spread the modulation across the
    // long paths too. Offset the second pairing by one line so each
    // return reaches four others. The rotations preserve energy.
    for (let j = 0; j < 8; ++j) {
      const first = j & 3, second = 4 + ((first + (j >> 2)) & 3)
      const p = taps[first]!, q = taps[second]!
      const a = (coeff[j]! - (j & 1 ? -.31 : .31)) * 1.5
      const b = Math.sqrt(1 - a * a)
      taps[first] = b * p + a * q
      taps[second] = b * q - a * p
    }
    if (morph < 1) morph += fade
    // Three stages of pairwise sums and differences form an eight-point Hadamard
    // transform. Each input appears in all eight outputs. The 1/sqrt(8) factor keeps
    // the mixing step itself from adding energy on each trip around the loop.
    const a0 = taps[0]! + taps[1]!, a1 = taps[0]! - taps[1]!
    const a2 = taps[2]! + taps[3]!, a3 = taps[2]! - taps[3]!
    const a4 = taps[4]! + taps[5]!, a5 = taps[4]! - taps[5]!
    const a6 = taps[6]! + taps[7]!, a7 = taps[6]! - taps[7]!
    const b0 = a0 + a2, b1 = a1 + a3, b2 = a0 - a2, b3 = a1 - a3
    const b4 = a4 + a6, b5 = a5 + a7, b6 = a4 - a6, b7 = a5 - a7
    const norm = Math.SQRT1_2 / 2
    power += slew * (sum * .125 - power)
    // Keep adding notes in Infinite. Ease off the injection as the tank
    // fills. Neither the Mix compensation nor the output returns here.
    const admission = infinite ? feed / (1 + 110 * power) : feed
    drive += slew * (admission - drive)
    const sendL = l * drive, sendR = r * drive
    taps[0] = (b0 + b4) * norm + sendL
    taps[1] = (b1 + b5) * norm + sendR
    taps[2] = (b2 + b6) * norm - sendR
    taps[3] = (b3 + b7) * norm + sendL
    taps[4] = (b0 - b4) * norm - sendL
    taps[5] = (b1 - b5) * norm - sendR
    taps[6] = (b2 - b6) * norm + sendR
    taps[7] = (b3 - b7) * norm + sendL
    for (let j = 0; j < 8; j++) {
      const v = taps[j]!
      lines[j]![cursor] = Math.abs(v) < 1e-22 ? 0 : limit(v)
    }
    cursor = (cursor + 1) & mask
    out[0] = b1 - b5
    out[1] = (b2 + b6) * cosine + (b3 - b7) * sine
    return out
  }
  /** The sound in the eight long paths and then in the short ones, oldest sample first.
   * While locked every gain is one and the mixing keeps the energy. So these sixteen are
   * the whole tail, and they come round for as long as the lock holds. */
  function save(inOrder: typeof unroll) {
    return [
      ...lines.map((line, j) => inOrder(line, (cursor - delay[j]!) & mask, delay[j]!)),
      ...short.map((memory, j) => inOrder(memory, at[j]!, memory.length)),
    ]
  }
  /** Go on with the tail of an earlier tank. It keeps the lengths it was frozen with.
   * If Size or the sample rate asks for others, they wait until the lock opens. */
  function load(parts: readonly Float32Array[]) {
    for (let j = 0; j < 8; j++) {
      const path = parts[j]!
      delay[j] = Math.min(path.length, mask)
      for (let i = 0; i < delay[j]!; i++) lines[j]![(cursor - delay[j]! + i) & mask] = path[i]!
      short[j] = parts[j + 8]!.slice()
      at[j] = 0
      if (delay[j] !== requested[j]) resize = true
    }
    // A tank that was still moving to another size has nothing left to fade from, and no
    // gain may glide on from the old tail. In a locked tank those 22 ms would take a part
    // of this one for good, and would mix in what played before it.
    morph = 1
    arrive()
  }
  return { update, begin, sample, save, load }
}
