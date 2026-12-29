import { type Rgb, lampWhite } from '@waterfallsim/studio/scene/color-temperature'
import { fixtures, lampUniforms } from '@waterfallsim/studio/scene/lighting'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { OpticalClock } from '@waterfallsim/studio/scene/optics'

export type CircuitClock = Pick<OpticalClock, 'ballastTurns' | 'restartTurns'>
const rad = Math.PI / 180
const channels = 24
const dark = new Array<number>((channels + 3) * 4).fill(0)
const fract = (x: number) => x - Math.floor(x)
const smooth = (x: number) => {
  const u = Math.min(1, Math.max(0, x))
  return u * u * (3 - 2 * u)
}

// Each physical bank is addressed by its side and row. The order in
// which a camera, a mirror or a tile visits it has no effect on the fault.
function noise(seed: number, index: number, salt: number) {
  let v = Math.imul(seed + salt * 353, 0x9e3779b1) ^ Math.imul(index + 11, 0x85ebca77)
  v = Math.imul(v ^ (v >>> 16), 0x7feb352d)
  v = Math.imul(v ^ (v >>> 15), 0x846ca68b)
  return ((v ^ (v >>> 16)) >>> 0) / 4294967296
}

export interface Circuit {
  level: number
  starting: number
}

export function circuit(s: Settings, i: number, clock: CircuitClock, reduced = false): Circuit {
  const seed = Math.round(s.tubeSeed)
  if (i < channels && noise(seed, i, 1) < s.tubeFault) return { level: 0, starting: 0 }
  if (reduced || !s.tubeMotion) return { level: 1, starting: 0 }
  const row = i < channels ? Math.floor(i / 2) : i - channels
  const phase = (1 - s.tubeSync) * noise(seed, i, 2) - s.tubeDelay * row
  // Over a full turn drift averages ½. With motion at 1 and flicker at 0.6 a
  // working tube runs from 1 to 0.4 with mean 0.7. Phase moves the trough in time
  // without changing that mean.
  const drift = 0.5 - 0.5 * Math.cos((clock.ballastTurns + phase) * Math.PI * 2)
  const level = 1 - s.tubeMotion * s.tubeFlicker * drift
  if (s.tubeFailures <= 0) return { level, starting: 0 }
  // Ramp through a threshold so moving the failure slider cannot make an
  // entire fixture snap between a good and a failed state on one frame.
  const bias = noise(seed, i, 3) * 0.87
  const amount = s.tubeMotion * smooth((s.tubeFailures - bias) / 0.13)
  if (!amount) return { level, starting: 0 }
  const u = fract(clock.restartTurns + phase)
  const duration = s.tubeFaultTime
  // The clock wraps in turns. Divide seconds by cycle duration to express the 240
  // ms limit in turns. Ending the warm-up by 0.91 leaves the last 9% at the
  // running level before the wrap.
  const attack = Math.min(0.47 * s.tubeOut, 0.24 / duration)
  const decay = smooth(u / attack)
  const wake = (u - s.tubeOut) / Math.min(s.tubeFade / duration, 0.91 - s.tubeOut)
  const warm = smooth(wake)
  // The pulse peaks at 21% of warm-up and ends at 52%. With strike 0.85, minimum
  // 0.2, full failure and no flicker, the level goes 0.20 → 0.89 → 0.62 → 1.00.
  // The second dip occurs while the tube is still warming.
  const flash = s.tubeStrike * smooth(wake / 0.21) * (1 - smooth((wake - 0.21) / 0.31))
  const dip = decay * (1 - warm) * (1 - flash)
  return {
    level: level * (1 - amount * (1 - s.tubeMinimum) * dip),
    starting: amount * decay * (1 - warm),
  }
}

function color(temperature: number, green: number, hue: number, purity: number, squared: boolean): Rgb {
  const white = lampWhite(temperature, green)
  const channel = (i: 0 | 1 | 2) => {
    const tint = 0.5 + 0.5 * Math.cos(hue * rad - i * ((2 * Math.PI) / 3))
    return white[i] * (1 - purity * (1 - (squared ? tint * tint : tint)))
  }
  return [channel(0), channel(1), channel(2)]
}

export function fixtureAxis(azimuth: number, tilt: number, roll: number, length: number): Rgb {
  const a = azimuth * rad,
    t = tilt * rad,
    r = roll * rad
  // Local right and up both lie in the beam's perpendicular plane.
  // The vector reaches from the centre to one end. Its squared length stays
  // h²(cos² r + sin² r) = h² under roll, even when the lamp points straight up.
  const h = length * 0.5
  const right = h * Math.cos(r),
    up = h * Math.sin(r)
  return [
    right * Math.cos(a) - up * Math.sin(t) * Math.sin(a),
    up * Math.cos(t),
    right * Math.sin(a) + up * Math.sin(t) * Math.cos(a),
  ]
}

/** The studio lamps follow the gallery channels, so a permanently broken
 * gallery fixture can never disable a studio lamp. */
export function lampCircuit(s: Settings, id: (typeof fixtures)[number], clock: CircuitClock, reduced = false) {
  const strength = s[`${id}Ballast`] / 100
  if (!strength) return { level: 1, starting: 0 }
  const c = circuit(s, channels + fixtures.indexOf(id), clock, reduced)
  return { level: 1 - strength * (1 - c.level), starting: strength * c.starting }
}

export function fixtureColor(s: Settings, id: (typeof fixtures)[number]) {
  return color(s[`${id}Kelvin`], s[`${id}Tint`], s[`${id}Hue`], s[`${id}Color`], false)
}

/** Key, fill and rim driver. All shader paths use one level and RGB,
 * including the haze integral, lens ghost energy and mercury highlights. */
export function fixtureData(s: Settings, clock: CircuitClock, reduced = false) {
  const levels: number[] = [],
    colors: number[] = [],
    axes: number[] = []
  for (const id of fixtures) {
    const c = lampCircuit(s, id, clock, reduced)
    levels.push(c.level)
    const tint = fixtureColor(s, id)
    colors.push(...tint, c.starting)
    const bar = s[`${id}Bar`]
    const axis = fixtureAxis(s[`${id}Azimuth`], s[`${id}Tilt`], s[`${id}BarRoll`], bar)
    axes.push(...axis, s[`${id}Housing`])
  }
  return [...lampUniforms(s, levels), ...colors, ...axes]
}

/** Solve temporal modulation once per frame. The shader only evaluates
 * the local strip falloff, then uses the same table for every surface. */
export function galleryData(s: Settings, clock: CircuitClock, reduced = false) {
  if (s.hallBypass || !s.hallBays) {
    if (!s.keyBar && !s.fillBar && !s.rimBar) return dark
    const unlit = dark.slice()
    unlit[0] = s.tubeWear
    return unlit
  }
  const count = Math.min(channels, 2 * Math.round(s.hallBays))
  const values = dark.slice()
  const offset = s.hallBeam * 0.5 + 0.065 - 0.24
  values.splice(0, 8, s.tubeWear, s.tubeBounce, s.tubeThrow, s.tubeSpec, s.tubeSoft, s.tubeBridge, offset, 0)
  let mean = 0
  for (let i = 0; i < count; i++) {
    const c = circuit(s, i, clock, reduced)
    const variation = (2 * noise(Math.round(s.tubeSeed), i, 4) - 1) * s.tubeVariance
    const t = s.tubeKelvin + variation + (i % 2 ? 1 : -1) * s.tubeSides * 0.5
    const tint = color(t, s.tubeGreen, s.tubeHue, s.tubeTint, true)
    const j = 12 + i * 4
    values[j] = tint[0] * c.level
    values[j + 1] = tint[1] * c.level
    values[j + 2] = tint[2] * c.level
    values[j + 3] = c.starting
    for (const k of [0, 1, 2] as const) values[8 + k] = (values[8 + k] ?? 0) + tint[k] * c.level
    mean += c.level
  }
  values[7] = mean / Math.max(1, count)
  for (let k = 8; k < 11; k++) values[k] = (values[k] ?? 0) / Math.max(0.001, mean)
  return values
}
