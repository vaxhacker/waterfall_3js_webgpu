import { draftFrame } from '../../../simulation/core/frames'
import { blendNames, hasMixture, mixtureProperties, shareOf } from '../../../simulation/water/liquids/liquid-mix'
import type { Settings } from '../../../simulation/settings/settings'
import { capillarySurface } from '../../../simulation/water/tension/tension'
import { filmCoefficients } from '../../../simulation/fire/thermal'

/** Radius of the wetted tip, in metres. The sample is drawn just before
 * release. Tate's ideal drop weight balances 2πaσ against ρgV. The actual
 * volume collected is smaller because some liquid stays on the tube. */
export const tip = .00075

/** Source is the modulated scene, before the renderer blends the inlets.
 * Keep the entire settings object out of the drawing loop. */
export function tensionSample(source: Settings) {
  const s = hasMixture(source) ? Object.assign(draftFrame(source), mixtureProperties(source)) : source
  const surface = capillarySurface(s)
  const volume = 2 * Math.PI * tip * surface.length ** 2
  return {
    ...surface, volume, radius: Math.cbrt(3 * volume / (4 * Math.PI)),
    gravity: s.gravity, tension: s.tension, waves: s.capillaryWaves,
    viscosity: filmCoefficients(s).diffusivity,
    name: blendNames(source).join(' + '), water: shareOf(source, 'Water'),
  }
}
export type TensionSample = ReturnType<typeof tensionSample>

/** Static Young–Laplace profile beside one vertical wall. Walking along
 * the arc keeps steep contact angles smooth. The tangent's quarter-angle
 * obeys tan(ψ/4) = tan(ψ₀/4) exp(−arc/ℓ). See Deserno, "The shape of a
 * straight fluid meniscus", equations 3 and 6. */
export function wallCurve({ length, bend }: Pick<TensionSample, 'length' | 'bend'>) {
  const q = bend * bend, extra = 4 * length * q / (1 + q)
  return {
    // Maximum difference between arc length and horizontal reach.
    extra,
    at(arc: number) {
      const e = Math.exp(-arc / length)
      const p = q * e * e
      return {
        distance: arc + 4 * length * p / (1 + p) - extra,
        fraction: e * (1 + q) / (1 + p),
      }
    },
  }
}

/** A surface of revolution. At the tube u=0, at the bottom u=1. As the
 * neck pinches off the body rounds into a sphere. Integrate the two terms
 * of r² analytically to keep π∫r² dy equal to the same drop volume. */
export function pendant(radius: number, attached: number, stretch = attached) {
  const a = tip * attached
  const bend = .96 * stretch
  const area = a * a / 11 + 4 * radius * radius * (1 / 6 - 2 * bend / 30 + bend * bend / 72)
  const height = 4 * radius ** 3 / (3 * area)
  const moment = a * a / 132 + 4 * radius * radius * (1 / 12 - 2 * bend / 105 + bend * bend / 360)
  const profile = (station: number) => {
    const u = Math.max(0, Math.min(1, .5 + .5 * station)), t = 1 - u
    const body = 2 * radius * (1 - bend * t ** 3)
    return { offset: 0, radius: Math.sqrt(a * a * t ** 10 + body * body * u * t) }
  }
  return { height, centre: height * moment / area, profile }
}

const ease = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * (3 - 2 * t)
}

/** Slow motion. Close the neck before rounding the free end. Track the
 * centre of mass so that rounding does not pull the drop back up the tube. */
export function releaseFrame(s: TensionSample, age: number, gap: number) {
  const release = .14, impact = .6
  const neck = 1 - ease(age / release), stretch = 1 - ease((age - release) / .23)
  const drop = pendant(s.radius, neck, stretch)
  const start = pendant(s.radius, 0, 1).centre
  const fall = Math.sqrt(2 * Math.max(0, gap - start - s.radius) / s.gravity)
  const sink = Math.sqrt(2 * (gap + s.radius) / s.gravity) - fall
  const time = (age - impact) * Math.max(.095, sink)
  const elapsed = age < impact ? fall * Math.max(0, (age - release) / (impact - release)) : fall + time
  const top = age < release ? 0 : start - drop.centre + .5 * s.gravity * elapsed ** 2
  return { drop, top, time, fill: ease((age - .55) / 1.45) }
}

/** Height of the sample surface at a horizontal distance from the hit.
 * This is the packet differentiated in capillaryWake in pool.wgsl. */
export function rippleHeight(sample: TensionSample, distance: number, age: number) {
  if (age < 0 || !sample.waves) return 0
  const { length, speed, viscosity } = sample
  // Round the centre over the size of the source. Both sides have the
  // same tangent at the point of impact, even between crests.
  const r = distance > length ? distance : .5 * (length + distance ** 2 / length)
  const path = (r - speed * age) / length
  const loss = Math.exp(-.014 * path ** 2 - 2 * viscosity * age / length ** 2)
  return .26 * sample.waves * length * loss * Math.sin(path) / Math.sqrt(1 + r / length)
}
