import { once } from '@waterfallsim/studio/scene/once'
import { macros } from '@waterfallsim/studio/scene/macros'
import { MusicAudition } from '@waterfallsim/studio/scene/music-motion'
import { afterimage, colourOrgan, juliaGlass, kickTest, type MusicLook } from '@waterfallsim/studio/scene/music-looks'
import { preset, presets, type Parameter } from '@waterfallsim/studio/scene/settings'
import type { Cue, Tour } from '@waterfallsim/studio/scene/tours'

// An ordinary cue snapshot. The live source belongs to the listener and
// survives every shot. Nothing here can request a device or start sound.
function shot(scene: string, look: MusicLook, hold: number, turn: number, art: Partial<Record<Parameter, number>>): Cue {
  const index = presets.findIndex((p) => p.name === scene)
  if (index < 0) throw Error('Unknown music tour scene ' + scene)
  const resolved = once(() => {
    // Calculate route headroom from the authored shot, including any changes
    // to the base look's palette, before scaling the routes for full-level hits.
    const source = Object.assign(preset(index), art, { intro: 0 })
    const designed = { ...look, picture: { ...look.picture, ...art } }
    const settings = Object.assign(source, new MusicAudition().apply(source, designed))
    const at = settings.chainDepth
    settings.macro1 = at
    settings.macroMap = [
      {
        label: 'Music intensity',
        targets: [{ key: 'chainDepth', at, home: at, low: 0, high: 100, curve: 1 }],
      },
      ...macros(settings).slice(1),
    ]
    return settings
  })
  return {
    scene,
    get settings() {
      return resolved()
    },
    hold, keepVolume: true, accentWindow: 0.85,
    mode: turn ? 'Cascade morph' : 'Soft morph',
    out: 1.4, in: 1.8, feather: turn ? 86 : 98, warp: turn ? 13 : 3, swirl: turn,
  }
}

export const musicTour: Tour = {
  name: 'Music in Three Colours',
  loop: true,
  openMacros: true,
  cues: [
    shot('300% Electronica', kickTest, 13, 0, {
      spray: 31, flow: 7.2, toeLift: 1.08, glowInk: 0.12, glowInkHue: 323, push: 0.075,
    }),
    shot('The Dreaming Reef', colourOrgan, 16, 24, {
      spray: 36, glitterGain: 0.19, glitterHue: 87, tintWaterHue: 158, tintWaterAmount: 54,
    }),
    shot('A Vein of Glass', juliaGlass, 17, -28, {
      julia: 0.31, orbitLight: 1.12, orbitHold: 0.78, orbitTrap: 0.16, orbitHue: -77,
      exposure: 0.38, frameRadius: 11.8, frameYaw: -15.7, framePitch: -4, frameY: 3.57,
      tintStoneHue: 211, tintStoneAmount: 27, tintStoneLightness: 58, mist: 34, glowInk: 0.06,
    }),
    shot('Broken Orbit Club', afterimage, 12, 0, {
      shutter: 0.29, orbitTurn: 11, trailTint: 128, glowInkHue: 213, spray: 17,
    }),
    shot('Peacock Boundary', juliaGlass, 15, 34, {
      juliaX: -0.8, juliaY: 0.156, julia: 0.31, orbitTrap: 0.55, orbitBands: 1.74, orbitTurn: 38,
      exposure: 0.6, orbitLight: 1.02, orbitHold: 0.61, tintWaterAmount: 62, tintWaterHue: 286,
      frameRadius: 12.6, frameYaw: 10, framePitch: 12, frameY: 2.03, frameZ: 0.2,
      tintStoneAmount: 36, tintStoneHue: 281, tintStoneSaturation: 72, tintStoneLightness: 48,
      bloom: 24, glowInk: 0.1, glowInkHue: 278,
    }),
    shot('Glass Harmonica', afterimage, 13, -18, {
      julia: 0.24, orbitLight: 1.1, orbitLens: 0.65, shutter: 0.54, trailColor: 0.79,
      glowInk: 0.14, glowInkHue: 222, glitter: 320, glitterGain: 0.52, glitterHue: 211,
      tintWaterAmount: 75, tintWaterHue: 210, tintWaterSaturation: 86,
      tintStoneAmount: 59, tintStoneHue: 281, tintStoneSaturation: 71,
    }),
    shot('Prism Tide', colourOrgan, 18, 0, {
      glitter: 270, glitterHue: 312, tintWaterHue: 188, tintWaterAmount: 51, spray: 32,
    }),
  ],
}
