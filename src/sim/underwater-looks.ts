import { underwaterDials } from '@waterfallsim/studio/scene/underwater'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'

// Each recipe replaces the entire optical setup, leaving the camera and
// erosion alone. The three shared dials still work in their original panels.
type Optics = Pick<Settings, keyof typeof underwaterDials.controls | 'clearWater' | 'caustics' | 'diveBubbles'>
const { clearWater, caustics, diveBubbles } = defaults
const original = { ...underwaterDials.defaults, clearWater, caustics, diveBubbles }

export const waterLooks: readonly { name: string, patch: Optics }[] = [
  { name: 'Crystal Spring', patch: {
    ...original, clearWater: 3.8, caustics: 1.7, causticSharpness: 2.2, diveBubbles: 24, diveParticles: 9,
    diveShafts: 135, diveShaftWidth: .75, divePenetration: 1.75, diveAbsorption: .66, diveScatter: .55,
    diveHue: 182, diveTint: 34, diveAmbient: 1.35,
  } },
  { name: 'Glacial Melt', patch: {
    ...original, clearWater: 1.65, caustics: .65, causticPace: .55, diveBubbles: 58, diveParticles: 72,
    diveParticleSize: .8, diveDrift: .55, diveShafts: 83, diveShaftWidth: 1.55, diveScatter: 1.45,
    diveVisibility: 12, diveFalloff: 1.4, diveHue: 207, diveTint: 67, diveAmbient: 1.45,
  } },
  { name: 'Muddy Flood', patch: {
    ...original, clearWater: 1.05, caustics: .1, causticSharpness: .5, diveBubbles: 78, diveParticles: 92,
    diveParticleSize: .85, diveDrift: 1.8, diveTurbulence: 2.4, diveShafts: 22, divePenetration: .4,
    diveAbsorption: 1.35, diveScatter: 1.22, diveVisibility: 3.5, diveHue: 34, diveTint: 84,
    diveAmbient: .8, diveSediment: 2.6,
  } },
  { name: 'Tropical Lagoon', patch: {
    ...original, clearWater: 2.45, caustics: 2.25, causticSharpness: 1.45, causticPace: 1.25,
    diveBubbles: 33, diveParticles: 27, diveDrift: .6, diveShafts: 190, diveShaftWidth: 1.25,
    divePenetration: 1.5, diveFalloff: .6, diveHue: 163, diveTint: 78, diveAmbient: 1.75,
  } },
  { name: 'Deep Abyss', patch: {
    ...original, clearWater: .9, caustics: .03, causticPace: .3, diveBubbles: 6, diveParticles: 38,
    diveParticleSize: 1.35, diveDrift: .32, diveTurbulence: .3, diveShafts: 9, divePenetration: .28,
    diveAbsorption: 2.15, diveScatter: .75, diveVisibility: 7, diveFalloff: 3.5, diveHue: 227, diveTint: 92, diveAmbient: .32,
  } },
  { name: 'Original', patch: original },
]
