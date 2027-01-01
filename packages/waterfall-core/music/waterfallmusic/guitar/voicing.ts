// Keep this file identical in Field Recorder and the standalone Music SDK.
// The two hosts cannot depend on one another. The guitar-studio tests check
// both the packaged implementation and the minified worklet output.
// Original adjustments to the base capsule profiles, in saved model order.
// Proximity adds bass at the closest position. Shade is the maximum treble
// loss off axis. Presence is a bell at hz with quality factor q. Sheen adds
// to the air band. All four gains are in dB. Drive is dimensionless.
export const voicings = [
  // Off
  { proximity: 0, shade: 0, presence: 0, hz: 1000, q: 1, sheen: 0, drive: 0 },
  // Broad ribbon
  { proximity: 2.6, shade: 4.5, presence: -0.65, hz: 4100, q: 0.85, sheen: 0.5, drive: 0.32 },
  // Studio valve
  { proximity: 1.3, shade: 5, presence: 1.1, hz: 2650, q: 0.76, sheen: -0.4, drive: 0.5 },
  // Radio desk
  { proximity: 1.8, shade: 6.5, presence: 3.35, hz: 3450, q: 1.05, sheen: 1.2, drive: 0.38 },
  // Silver pencil
  { proximity: 0.8, shade: 3.5, presence: 1.5, hz: 8300, q: 1.2, sheen: -0.3, drive: 0.12 },
  // Studio condenser
  { proximity: 1.5, shade: 5.5, presence: 2.25, hz: 6700, q: 0.92, sheen: 1.6, drive: 0.16 },
  // Long shotgun
  { proximity: 1, shade: 10, presence: 1.75, hz: 3700, q: 1.05, sheen: 0.4, drive: 0.18 },
  // Quiet omni
  { proximity: 0, shade: 0, presence: 0, hz: 1000, q: 1, sheen: 0, drive: 0 },
  // Wide pair
  { proximity: 0.5, shade: 2.8, presence: 0.8, hz: 6750, q: 0.74, sheen: 0.35, drive: 0.1 },
  // 360° array
  { proximity: 0, shade: 0, presence: -0.55, hz: 420, q: 0.7, sheen: 0.45, drive: 0.1 },
  // Hydrophone
  { proximity: 0, shade: 0, presence: 2.1, hz: 1450, q: 1.6, sheen: -0.8, drive: 0.22 },
  // Rock contact
  { proximity: 0, shade: 0, presence: 2.8, hz: 630, q: 2.1, sheen: -1, drive: 0.42 },
  // Headphone pair
  { proximity: 0, shade: 2.2, presence: 1.25, hz: 2850, q: 1.1, sheen: -0.5, drive: 0.1 },
  // Parabolic dish
  { proximity: 0, shade: 12, presence: 2, hz: 4850, q: 1.35, sheen: 0.5, drive: 0.2 },
] as const

type Voicing = (typeof voicings)[number]

// Also serialized for the Field worklet. The first 18 slots belong to the
// existing desk. Slots 18–21 are per-direction high-band gains from pickup.
// 22–25 store a trapezoidal state-variable bell, 26 the drive, 27 the trim.
// Compute all trigonometry at edit time. Fade the bell's mix to zero on bypass
// while keeping its pole locations valid throughout the transition.
export function tuneBell(t: Float64Array, rate: number, v: Voicing, studio: boolean, trim: number) {
  const g = Math.tan(Math.PI * Math.min(0.43, v.hz / rate))
  const a = 10 ** (v.presence / 40)
  const k = 1 / (a * v.q)
  t[22] = 1 / (1 + g * (g + k))
  t[23] = t[22] * g
  t[24] = t[23] * g
  t[25] = studio ? k * (a * a - 1) : 0
  t[26] = studio ? v.drive : 0
  t[27] = trim
}

// Split each input once. The main path keeps the complete signal, so adding
// zero correction at the front of a capsule is an exact bypass. Each stand
// can shade the same high band differently before the stereo pickup matrix.
export function splitHigh(rate: number, state: Float64Array = new Float64Array(6)) {
  const g = Math.tan(Math.PI * Math.min(0.43, 3000 / rate))
  const a = 1 / (1 + g)
  const split = (i: number, x: number) => {
    const high = (x - state[i]!) * a
    state[i] = x + (g - 1) * high
    return high
  }
  split.clear = () => state.fill(0)
  return split
}

// The Field worklet serializes this factory. Keep its helpers inside it.
// Each stand owns its filter history and a reusable stereo result. Parameter
// edits replace or slew coefficients without allocating on the sample path.
export function studioVoice(rate: number, state: Float64Array = new Float64Array(14)) {
  const pole = (hz: number) => {
    const g = Math.tan(Math.PI * Math.min(0.24, hz / rate))
    return g / (1 + g)
  }
  const detector = pole(2850)
  const power = pole(3500)
  const bass = Math.tan((Math.PI * 2300) / rate)
  const colour = bass / (1 + bass)
  const smooth = 1 - Math.exp((-2 * Math.PI * 18) / rate)

  // Four states per ear for the presence bell and the low-passed copy.
  // The remaining six hold the two detector inputs, linked power and gain.
  const voice = { left: 0, right: 0, tick, clear }

  function clear() {
    state.fill(0)
    voice.left = voice.right = 0
  }

  function presence(x: number, p: Float64Array, i: number) {
    const s = state[i]!
    const z = state[i + 1]!
    const band = p[22]! * s + p[23]! * (x - z)
    const low = z + p[23]! * s + p[24]! * (x - z)
    state[i] = 2 * band - s
    state[i + 1] = 2 * low - z
    return x + band * p[25]!
  }

  function low(x: number, k: number, i: number) {
    const y = state[i]! + k * (x - state[i]!)
    state[i] = 2 * y - state[i]!
    return y
  }

  function tick(left: number, right: number, p: Float64Array) {
    const l = presence(left, p, 0)
    const r = presence(right, p, 4)

    // Invert the stand trim only in the detector. A fader move should not
    // clean up a loud source. Limit bandwidth before squaring, then smooth
    // linked power twice to suppress folded harmonics on bright attacks.
    const drive = p[26]! / Math.max(0.0001, p[27]!)
    const a = low(drive * l, detector, 8)
    const b = low(drive * r, detector, 9)
    const energy = low(low(a * a + b * b, power, 10), power, 11)
    const gain = 1 / Math.sqrt(1 + energy)

    // The ears share slow gain. Apply only the fast difference to a
    // low-passed copy. Otherwise bass in one ear modulates treble in the
    // other. Store the offset from unity so cleared state starts neutral.
    state[12] = state[12]! + smooth * (gain - 1 - state[12]!)
    state[13] = state[13]! + smooth * (state[12]! - state[13]!)
    const mean = 1 + state[13]!
    const fast = gain - mean
    voice.left = l * mean + fast * low(low(l, colour, 2), colour, 3)
    voice.right = r * mean + fast * low(low(r, colour, 6), colour, 7)
  }

  return voice
}
