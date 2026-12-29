import { once } from '@waterfallsim/studio/scene/once'
import { pourRecipes } from '@waterfallsim/studio/scene/pour'
import { preset, presets, type Settings } from '@waterfallsim/studio/scene/settings'
import { skipRecipes } from '@waterfallsim/studio/scene/skipping'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'
import type { Tour } from '@waterfallsim/studio/scene/tours'

function shot(scene: string, exit: SlideOptions, options: Partial<Settings>) {
  const index = presets.findIndex((p) => p.name === scene)
  if (index < 0) throw Error(`Unknown tour scene: ${scene}`)
  const resolved = once(() => Object.assign(preset(index), options))
  return {
    scene,
    ...exit,
    keepVolume: true,
    get settings() {
      return resolved()
    },
  }
}

const prism = skipRecipes.find((recipe) => recipe.name === 'Prism storm')!.options

// One minute, including the return to the headwaters. Each shot owns its exit.
export const chasingDaylight: Tour = {
  name: 'Chasing daylight',
  loop: true,
  cues: [
    shot(
      'Upland Switchback',
      { hold: 5, mode: 'Cascade morph', out: 0.8, in: 1.2, feather: 74, warp: 24 },
      { drift: 0.2, riverRiffles: 0.84, riverShear: 0.68, riverSpeed: 0.85 },
    ),
    shot(
      'Fernwater Falls',
      { hold: 5, mode: 'Cut', out: 0, in: 0 },
      { path: 'Dolly', drift: 0.35, push: 0.07, leafFall: 12 },
    ),
    shot(
      'Trouble in Paradise',
      { hold: 4, mode: 'Soft morph', out: 1.2, in: 0.8, feather: 86, warp: 14 },
      { intro: 0, timeScale: 0.8, palmFronds: 16, palmSplits: 0.64 },
    ),
    shot(
      'Palm Spring',
      { hold: 6, mode: 'Cascade morph', out: 1, in: 1, feather: 72, warp: 24 },
      {
        ...pourRecipes.Lotus,
        pourLocked: true,
        pourX: 0.35,
        pourZ: 4.05,
        pourSpeed: 6.5,
        pourHeight: 0.25,
        pourWidth: 0.13,
        pourWobble: 0.01,
        pourSize: 1.68,
        pourSpread: 14,
        pourJets: 6,
        pourSpin: 0.12,
        pourRate: 0.5,
        pourPulse: 0.25,
        discharge: 2.55,
        beads: 0.78,
        dropMin: 5.4,
        dropMax: 20,
        dropBias: 1.6,
        palmSway: 1.24,
        drift: 0.15,
      },
    ),
    // Carry the pyramid silhouette into the tunnel, then resolve the disc into Mars.
    shot(
      'The Sunken Sun',
      { hold: 5, mode: 'Soft morph', out: 1.3, in: 0.7, feather: 58, warp: 44, swirl: -36 },
      { path: 'Dolly', drift: 0.3, push: 0.075, palmLight: 1.32 },
    ),
    shot(
      'Solar Disc',
      { hold: 3, mode: 'Cascade morph', out: 0.7, in: 1.3, feather: 63, warp: 48, swirl: 42 },
      { intro: 0, demoRate: -0.32, bloom: 36 },
    ),
    shot(
      'Valles Marineris',
      { hold: 5, mode: 'Soft morph', out: 1, in: 1, feather: 92, warp: 8 },
      { longitude: 11, latitude: 16, rotation: 1.8, panArc: 3.5 },
    ),
    shot(
      'The Dreaming Reef',
      { hold: 4, mode: 'Soft morph', out: 0.8, in: 1.2, feather: 78, warp: 22 },
      { spores: 63, bioGlow: 1.02, panArc: 3.5 },
    ),
    // The rising camera trades the canopy for a view of the expanding rings.
    shot(
      'Firefly Garden',
      { hold: 7, mode: 'Cascade morph', out: 1.2, in: 0.8, feather: 80, warp: 38, swirl: 18 },
      {
        ...prism,
        skipReach: 5.9,
        skipWidth: 2,
        skipInterval: 1,
        skipJitter: 0,
        skipBands: 2.8,
        skipGlow: 3.4,
        skipCycle: 0.25,
        skipMist: 0.42,
        skipHue: 208,
        palms: 2,
        palmHeight: 0.78,
        fungusSize: 1.35,
        path: 'Crane',
        crane: 16,
        drift: 0.35,
        fov: 64,
        intro: 0,
        focusPull: 0,
        aperture: 9,
      },
    ),
  ],
}
