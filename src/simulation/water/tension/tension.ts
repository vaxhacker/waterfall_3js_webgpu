import { defineDials } from '../../settings/dials'
import { settingGroup } from '../../settings/setting-group'
import type { Settings } from '../../settings/settings'

/** The liquid already supplies σ, density and viscosity. These two belong to
 * the contact with a solid and the fine waves on the pool, respectively. */
export const tensionSettings = settingGroup({
  lock: 'Liquid',
  words: 'water surface tension wetting meniscus capillary waves bank shore',
  dials: defineDials({
    contactAngle: [60, 'Contact angle', 5, 175, 1, '°',
      'Set the angle through the water at a solid bank. Water climbs the wall below 90°, meets it flat at 90° and dips above 90°.'],
    capillaryWaves: [1, 'Capillary ripples', 0, 3, .01, '×',
      'Change the fine waves where the falls land and around fresh splashes and skips. Surface tension sets their spacing and speed. Look close to open water.'],
  }),
})

export const tensionKeys = ['tension', 'contactAngle', 'capillaryWaves'] as const

/** Work in metres and seconds. The editable surface tension is in mN/m. */
export const capillaryLength = (s: Pick<Settings, 'tension' | 'density' | 'gravity'>) =>
  Math.sqrt(.001 * s.tension / (s.density * s.gravity))

/** Deep water, at the wavelength where gravity and surface tension contribute
 * equally. Here phase and group speed coincide, so the crests travel with the
 * envelope. The signed height is the static rise along a wide vertical plate. */
export function capillarySurface(s: Settings) {
  const length = capillaryLength(s)
  const tilt = (90 - s.contactAngle) * Math.PI / 180
  const speed = Math.sqrt(2 * s.gravity * length)
  // The quarter-angle tangent decays exponentially with arc length.
  // Both the glass and the pool use it to recover the entire wall profile.
  const bend = Math.tan(tilt / 4)
  return { length, speed, rise: 4 * length * bend / (1 + bend * bend), bend }
}

/** The waterfall drives the landing edge independently of the eight recent
 * impacts. A quiet pool skips the loop. Reduce the clock in double precision
 * so a long-running scene can still move the short waves smoothly. */
export function capillaryUniforms(s: Settings, rings: Float32Array, time: number, diffusivity: number) {
  const { length, bend, speed } = capillarySurface(s)
  const strength = !s.hardFloor && s.ripple && s.rippleSize ? s.capillaryWaves : 0
  let hits = 0
  if (strength) {
    for (let i = 3; i < rings.length; i += 4) {
      const age = time - (rings[i - 1] ?? -Infinity)
      if ((rings[i] ?? 0) > 0 && age >= 0 && age < 1.2) {
        hits = strength
        break
      }
    }
  }
  return [length, bend, speed, hits, strength, (time / 1.2) % 1, 1 / length, 2 * diffusivity / length ** 2]
}
