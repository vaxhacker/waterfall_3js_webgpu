import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// A negative first tick is the historic coupling. Zero must mean no light
// (or no particles) even in a scene with bright caustics and lots of air.
export const underwaterDials = defineDials({
  diveShafts: [-1, 'Sun shafts', -1, 400, 1, '%',
    'Set the brightness of sunlight below the surface. The leftmost stop follows Caustic light. The sun must be above the horizon.'],
  diveShaftWidth: [1, 'Shaft width', .25, 3, .01, '×',
    'Widen or narrow the bands of light cast by the moving surface.'],
  divePenetration: [1, 'Light penetration', .1, 4, .01, '×',
    'How far direct light reaches below the surface before it fades.'],
  diveParticles: [-1, 'Suspended particles', -1, 100, 1, '%',
    'Set the fraction of drifting grains visible in the water. The leftmost stop follows Bubble density.'],
  diveParticleSize: [1, 'Particle size', .25, 4, .01, '×',
    'Set the diameter of suspended grains independently of the bubbles.'],
  diveDrift: [1, 'Particle drift', 0, 4, .01, '×',
    'Carry grains along with the surface current. Zero holds the grains in place.'],
  diveTurbulence: [1, 'Bubble turbulence', 0, 4, .01, '×',
    'Stir the rising bubbles and the plume below the falls without changing the pool current.'],
  diveAbsorption: [1, 'Absorption', 0, 4, .01, '×',
    'Let the water absorb more of the light from distant objects, starting with red.'],
  diveScatter: [1, 'Scattering', 0, 4, .01, '×',
    'Scatter light into the water between the lens and distant objects.'],
  diveVisibility: [50, 'Visibility distance', .5, 50, .1, 'm',
    'Shorten the view through the water with an additional veil. At 50 m only the water itself limits the view.'],
  diveFalloff: [1, 'Depth falloff', 0, 4, .01, '×',
    'Dim ambient and scattered light as the camera descends. Zero keeps it constant with depth.'],
  diveHue: [195, 'Water hue', 0, 360, 1, '°',
    'Color the light scattered toward the submerged camera. Raise Water tint to see it.'],
  diveTint: [0, 'Water tint', 0, 100, 1, '%',
    'Tint the underwater light without recoloring the landscape above the surface.'],
  diveAmbient: [1, 'Underwater ambient', 0, 4, .01, '×',
    'Light the spaces between the shafts without moving the sun.'],
  diveSediment: [1, 'Sediment haze', 0, 4, .01, '×',
    'Scale the loss of clarity from suspended sediment on an eroding hard floor. Zero leaves the grains in the simulation.'],
  causticSharpness: [1, 'Caustic sharpness', .15, 4, .01, '×',
    'Concentrate the bright lines on submerged stone, ice and roots.'],
  causticPace: [1, 'Caustic speed', 0, 4, .01, '×',
    'Change the speed of the shifting light on stone, ice and roots. Zero holds the pattern.'],
})

export const underwaterSettings = settingGroup({
  lock: 'Pool', dials: underwaterDials,
  words: 'underwater submerge dive particles visibility sunlight shafts caustics sediment turbidity',
})

export const shaftPower = (s: Settings) => s.diveShafts < 0 ? s.caustics : s.diveShafts / 100
export const particleAmount = (s: Settings) => s.diveParticles < 0 ? s.diveBubbles : s.diveParticles

/** Keep the old, clear limit at the far plane. Extinction is per metre. */
export const visibilityLoss = (metres: number) => Math.LN10 * (1 / metres - 1 / 50)

/** The weakest channel carries the untinted fraction. Squaring the hue
 * wheel approximates the dial's display colours in linear light. */
export function waterTint(s: Settings) {
  const h = s.diveHue / 60
  return [0, 4, 2].map(offset => {
    const wheel = Math.max(0, Math.min(1, Math.abs((h + offset) % 6 - 3) - 1))
    return 1 + (wheel * wheel - 1) * s.diveTint / 100
  })
}

// Auto spends fewer intersections in the water column as the mirror budget
// falls. Never change the contents of a file, a fixed capture or a photo.
export function waterSamples(auto: boolean, scale: number, level: number) {
  if (!auto) return 10
  if (level === 0) return 4
  return scale <= .6 ? 6 : scale < 1 ? 8 : 10
}

export function underwaterUniforms(s: Settings, samples: number) {
  return [
    shaftPower(s), s.diveShaftWidth, s.divePenetration, s.causticSharpness,
    s.diveParticles / 100, s.diveParticleSize, s.diveTurbulence, samples,
    s.diveAbsorption, s.diveScatter, visibilityLoss(s.diveVisibility), s.diveFalloff,
    ...waterTint(s), s.diveAmbient,
  ]
}
