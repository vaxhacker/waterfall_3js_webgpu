import type { Parameter } from '@waterfallsim/studio/scene/settings'
import type { ChainPreset } from '@waterfallsim/studio/scene/sidechain-presets'
import { mastered } from '@waterfallsim/studio/scene/visualizer'

export type MusicLook = ChainPreset & {
  picture?: Partial<Record<Parameter, number>>
}

// Keep the full spectrum available to all three followers. The detector
// and every visual control below are ordinary, editable scene settings.
const record = {
  ...mastered.patch,
  chainLow: 24,
  chainHigh: 17000,
  chainGate: -69,
  chainThreshold: -4,
  chainPeak: 8,
  chainWindow: 24,
  chainMemory: 1.35,
  chainDepth: 78,
}
const lens = {
  julia: 0.13,
  juliaX: -0.745,
  juliaY: 0.113,
  juliaZoom: 1.23,
  orbitPlane: 0,
  orbitConjugate: 0,
  orbitFold: 0,
  orbitCubic: 0,
  orbitX: 0,
  orbitY: 0,
  orbitTurn: -17,
  orbitZoom: 0,
  orbitTrap: 0.23,
  orbitWidth: 0.052,
  orbitBands: 1.24,
  orbitLight: 0.58,
  orbitHold: 0.74,
  orbitLens: 0.66,
  orbitHue: -48,
  detailDrift: 0.055,
}

export const kickTest: MusicLook = {
  name: 'Kick test',
  description: 'The kick drives flow and spray. The snare wakes the pool. Cymbals light up the lip.',
  patch: {
    ...record, chainTransient: 91, chainAttack: 7, chainHold: 24, chainRelease: 124, chainAdsr: 16,
  },
  suggestions: { flow: 0.64, spray: 0.78, ripple: 0.48, foam: 0.42, crestGlint: 0.47, jetTail: 0.36 },
  lanes: { flow: 1, spray: 1, ripple: 2, foam: 2, crestGlint: 3, jetTail: 3 },
}

export const colourOrgan: MusicLook = {
  name: 'Colour organ',
  description: 'Bass lifts the spray. Voices shift the water from cyan to violet. High notes ignite gold sparks.',
  patch: {
    ...record, chainTransient: 57, chainAttack: 18, chainHold: 13, chainRelease: 213, chainAdsr: 4,
  },
  picture: {
    tintWaterHue: 173, tintWaterAmount: 63, tintWaterLightness: 53, tintWaterSaturation: 90,
    glitter: 528, glitterGain: 0.32, glitterSize: 7, glitterStars: 0.36, glitterHue: 42,
    glitterHeight: 7, glitterReach: 6.1, glitterFall: 0.53,
  },
  suggestions: {
    spray: 0.72, toeLift: 0.37, tintWaterHue: 0.43, mistTwist: 0.26, glitterGain: 0.38, rippleGlint: 0.28,
  },
  lanes: { spray: 1, toeLift: 1, tintWaterHue: 2, mistTwist: 2, glitterGain: 3, rippleGlint: 3 },
}

export const juliaGlass: MusicLook = {
  name: 'Julia glass',
  description: 'Bass opens a transparent spiral. Chords turn its lens and high notes colour its contours.',
  patch: {
    ...record, chainTransient: 54, chainAttack: 36, chainHold: 16, chainRelease: 294, chainAdsr: 0,
  },
  picture: lens,
  suggestions: {
    julia: 0.51, juliaZoom: 0.16, spray: 0.55, orbitTurn: 0.16, orbitLens: 0.23, orbitHue: 0.36, orbitLight: 0.19,
  },
  lanes: { julia: 1, juliaZoom: 1, spray: 1, orbitTurn: 2, orbitLens: 2, orbitHue: 3, orbitLight: 3 },
}

export const afterimage: MusicLook = {
  name: 'Afterimage',
  description: 'Bass bends the picture. Midrange draws coloured trails through a cubic spiral. Treble traces its edges.',
  patch: {
    ...record, chainTransient: 69, chainAttack: 19, chainHold: 24, chainRelease: 249, chainAdsr: 7,
  },
  picture: {
    ...lens, julia: 0.2, juliaX: -0.38, juliaY: 0.61, juliaZoom: 1.03,
    orbitCubic: 0.87, orbitTrap: 0.44, orbitWidth: 0.072, orbitHold: 0.66,
    orbitHue: 76, orbitBands: 1.63, orbitLens: 0.94, orbitLight: 0.72, detailDrift: 0.13,
    shutter: 0.34, trailThreshold: 0.31, trailMix: 0.72, trailGain: 1.18, trailTint: 184, trailColor: 0.9,
    glowInk: 0.095, glowInkThreshold: 0.52, glowInkHue: 154, glowInkSpread: 6,
  },
  suggestions: {
    julia: 0.41, orbitLens: 0.43, spray: 0.66, orbitTurn: 0.24, trailTint: 0.45,
    trailGain: 0.18, glowInk: 0.27, glowInkHue: 0.49, jetTail: 0.4,
  },
  lanes: {
    julia: 1, orbitLens: 1, spray: 1, orbitTurn: 2, trailTint: 2,
    trailGain: 2, glowInk: 3, glowInkHue: 3, jetTail: 3,
  },
}

export const musicLooks = [kickTest, colourOrgan, juliaGlass, afterimage] as const
