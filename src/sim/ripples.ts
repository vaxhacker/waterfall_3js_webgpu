import { oceanAmplitude } from '@waterfallsim/studio/scene/coastal-water'
import { poolTide } from '@waterfallsim/studio/scene/orrery'
import { floodLevel, floodLimit } from '@waterfallsim/studio/scene/flood-memory'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const rippleDefaults = {
  rippleSize: 1,
  rippleRate: 1,
  rippleDecay: 1,
  rippleBands: 1,
  rippleSharp: 1,
  rippleDrift: 0,
  rippleSkew: 1,
  rippleEcho: 0,
  rippleTwist: 0,
  rippleFoam: 0,
  rippleGlint: 0,
  rippleScatter: 0.79,
}
export const rippleControls = {
  rippleSize: ['Ring height', 0, 3, 0.01, '×'],
  rippleRate: ['Ring speed', 0.1, 3, 0.01, '×'],
  rippleDecay: ['Ring lifetime', 0.2, 3, 0.01, '×'],
  rippleBands: ['Ring spacing', 0.45, 3, 0.01, '×'],
  rippleSharp: ['Crest sharpness', 0.25, 3, 0.01, '×'],
  rippleDrift: ['Wake drift', -2, 2, 0.01, 'm/s'],
  rippleSkew: ['Ring stretch', 0.4, 2.5, 0.01, '×'],
  rippleEcho: ['Secondary waves', 0, 1, 0.01, ''],
  rippleTwist: ['Crest twist', -1, 1, 0.01, ''],
  rippleFoam: ['Crest foam', 0, 1, 0.01, ''],
  rippleGlint: ['Crest glint', 0, 3, 0.01, '×'],
  rippleScatter: ['Glint breakup', 0, 1, 0.01, ''],
} as const
export const rippleAdvice = {
  rippleSize: 'Raise the impact waves from skips, splashes and the falling stream.',
  rippleRate: 'Scale the gravity-dependent speed of expanding ripples.',
  rippleDecay: 'Lengthen the decay of the eight most recent circular wakes.',
  rippleBands: 'Distance between neighboring crests.',
  rippleSharp: 'Concentrate the energy near the wave front.',
  rippleDrift: 'Carry expanding rings downstream, or pull them against the current.',
  rippleSkew: 'Stretch the wake along the banks or across the pool.',
  rippleEcho: 'Mix in a delayed second set of waves.',
  rippleTwist: 'Bend the ripple fronts into a rotating three-lobed spiral.',
  rippleFoam: 'Paint air bubbles on the crests of moving wakes.',
  rippleGlint: 'Concentrate the sun color on recent ripples.',
  rippleScatter:'Separate a continuous strip of reflected light into small flecks on raised water. Zero gives graphic rings and one follows the light and surface slope.',
}
/** Settings whose home is RiPPLEZ: the rings, the swell and the pool solver. */
export const ripplezKeys = ['ripple', ...(Object.keys(rippleDefaults) as (keyof typeof rippleDefaults)[]), 'swell', 'waveK', 'harmonic', 'phase', 'travel', 'damping', 'chop', 'oceanSwell'] as const
export const rippleUniforms = (s: Settings) => [
  s.rippleSize,
  s.rippleRate,
  s.rippleDecay,
  s.rippleBands,
  s.rippleSharp,
  s.rippleDrift,
  s.rippleSkew,
  s.rippleEcho,
  s.rippleTwist,
  s.rippleFoam,
  s.rippleGlint,
  s.rippleScatter,
]

function smooth(a: number, b: number, x: number) {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

// Bound the search band for ray tests and airborne spray. Beyond it no
// crest can reach the body, so large pours need few trigonometric samples.
/** Mean pool surface shared by weather, projectiles and point sampling.
 * The volume solver owns hard-floor levels, including its dry cells. */
export function poolStage(s: Settings, time: number) {
  return poolTide(s, time) + floodLevel(s, time)
}

export function displacementLimit(s: Settings, t: number, rings: Float32Array) {
  const tide = (s.orreryEnabled && !s.hardFloor ? s.orreryTide : 0) + floodLimit(s)
  if (!s.ripple) return tide
  let wakes = 0
  for (let j = 0; j < rings.length; j += 4) {
    const size = rings[j + 3]!
    const age = Math.max(0, t - rings[j + 2]!) / s.rippleDecay
    if (size && age < 2.6) wakes += Math.sqrt(size) * Math.exp(-age * 1.8)
  }
  // A sine has magnitude at most 1. Adding the three fixed weights gives 0.043 +
  // 0.022 + 0.012 = 0.077. Counting a full crest and echo in every live ring makes
  // this bound independent of their phases.
  const swell = (s.swell * (0.077 + 0.018 * s.harmonic)) / (1 + 0.61 * Math.log10(1 + s.viscosity))
  return tide + (s.ripple / 100) * (swell + oceanAmplitude(s) + 0.068 * wakes * s.rippleSize * (1 + 0.46 * s.rippleEcho))
}

/** How fast the four long waves of the pool turn, in rad/s. See poolSwell in common.wgsl. */
const swellPace = ({ waveK, gravity, travel, fluidity, pi }: Settings) =>
  [[waveK, .74], [3.65, .95], [2 * waveK, 1.04], [7.8, .78]].map(([k, rate]) => travel * fluidity * rate! * Math.sqrt(gravity * k!) * pi / Math.PI)

const evenSwell: readonly number[] = [0, 0, 0, 0]
/** How far each of them has turned, without the whole turns. */
export const swellTurns = (s: Settings, time: number, apart = evenSwell) =>
  swellPace(s).map((pace, i) => (pace * time + apart[i]!) % (2 * Math.PI))

/** In a scene that nobody touches, a long wave has turned by its pace times the
 * time. That product alone would throw hundreds of crests past at the smallest
 * move of a setting in a scene that was open for a day. So each wave goes on from
 * where it is, and this holds how far it is from that product. */
export class SwellClock {
  private before?: { pace: readonly number[], time: number, apart: readonly number[] }
  /** A time that somebody set, for another scene or a loaded file, starts the waves anew. */
  apart(s: Settings, time: number) {
    const { before } = this
    if (!before || Math.abs(time - before.time) > .1) return evenSwell
    // Equate ωt + b on either side of the change at the previous time t.
    // Subtracting Δω t from b applies the new speed only to the time since t.
    return swellPace(s).map((pace, i) => before.apart[i]! - (pace - before.pace[i]!) * before.time)
  }
  follow(s: Settings, time: number) {
    this.before = { apart: this.apart(s, time), pace: swellPace(s), time }
  }
  turns(s: Settings, time: number) {
    return swellTurns(s, time, this.apart(s, time))
  }
  fork() {
    return Object.assign(new SwellClock(), this)
  }
}

// Two trains and a bound harmonic. Each uses the same clock as a pool
// swell, so changing travel preserves the crests already approaching land.
// The components also drive the wave plots. See oceanWave in common.wgsl.
export const oceanWaves = [
  { x: 0.19, z: -1.26, weight: 0.68, clock: 0, rate: 1 },
  { x: 0.38, z: -2.52, weight: 0.12, clock: 0, rate: 2 },
  { x: -0.68, z: -2.51, weight: 0.2, clock: 1, rate: 1 },
] as const

export function incomingWave(x: number, z: number, turns: readonly number[]) {
  let height = 0
  for (const w of oceanWaves)
    height += w.weight * Math.cos(w.x * x + w.z * z - w.rate * turns[w.clock]!)
  return height
}

// The four long waves in common.wgsl and eight travelling rings in
// pool.wgsl are available at each physics tick, even without a GPU.
// The finer capillary grid remains on the device.
export function poolDisplacement(s: Settings, t: number, x: number, z: number, rings: Float32Array, tide = poolStage(s, t), turns?: number[]) {
  return poolSurface(s, t, rings, tide, turns)(x, z)
}

/** The same surface at many points of one instant. Settings are read once.
 * Rings stay live, since a stone can add one in the middle of a step. */
export function poolSurface(s: Settings, t: number, rings: Float32Array, tide: number, turns = swellTurns(s, t)) {
  if (!s.ripple) return () => tide
  const { waveK, phase: offset, chaos, pi, gravity, harmonic, swell: amplitude } = s
  const { rippleSize, rippleRate, rippleDecay, rippleBands, rippleSharp, rippleDrift, rippleSkew, rippleEcho, rippleTwist } = s
  const thickness = 1 + 0.61 * Math.log10(1 + s.viscosity)
  const ice = s.freeze / 100
  const strength = s.ripple / 100
  const cover = 1 - s.iceGlaze * smooth(0.35, 0.96, ice)
  const ocean = oceanAmplitude(s)
  return (x: number, z: number) => {
    function swell(dx: number, dz: number, k: number, wave: number) {
      const modulation = (x * dz + z * dx) * 1.8 + t * 0.72
      const angle = k * (x * dx + z * dz) + offset + (chaos ? chaos * Math.sin(modulation) : 0)
      return Math.sin((angle * pi) / Math.PI - turns[wave]!)
    }
    const long =
      0.043 * swell(0.48, 0.88, waveK, 0) +
      0.022 * swell(-0.87, 0.49, 3.65, 1) +
      0.018 * harmonic * swell(0.48, 0.88, 2 * waveK, 2) +
      0.012 * swell(-0.36, 0.93, 7.8, 3)
    let height = (amplitude * long) / thickness
    if (ocean) height += ocean * incomingWave(x, z, turns)
    for (let j = 0; j < rings.length; j += 4) {
      const size = rings[j + 3]!
      const age = t - rings[j + 2]!
      const tail = age / rippleDecay
      if (!size || age < 0 || tail >= 2.6) continue
      const dx = (x - rings[j]!) / rippleSkew
      const dz = z - rings[j + 1]! - rippleDrift * age
      const radius = Math.max(0.001, Math.sqrt(dx * dx + dz * dz))
      let path = radius - age * Math.sqrt(gravity * 0.64) * rippleRate
      if (rippleTwist)
        path +=
          rippleTwist * 0.24 * Math.sin(3 * Math.atan2(dz, dx + 0.00001) - age * 4) * Math.min(1, radius)
      // One cycle spans 2π × rippleBands/19 metres in this radial coordinate,
      // about 33 cm at unity. With echo and twist off, path zero is a zero
      // crossing at the centre of the moving envelope.
      const phase = (19 * path) / rippleBands
      // The envelope halves at |path| = √(ln 2/(3.4 × rippleSharp)) or age =
      // rippleDecay × ln 2/1.8 along the moving front. With both dials at 1 these
      // are 45 cm and 0.385 s.
      const magnitude =
        0.068 *
        rippleSize *
        Math.sqrt(size) *
        Math.exp(-path * path * 3.4 * rippleSharp - tail * 1.8) *
        (1 - smooth(2.25, 2.6, tail)) *
        (1 - ice)
      height += (Math.sin(phase) + (rippleEcho ? 0.46 * rippleEcho * Math.sin(phase * 0.53 - 2 * age) : 0)) * magnitude
    }
    return tide + height * strength * cover
  }
}
