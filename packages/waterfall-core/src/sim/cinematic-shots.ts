import type { Settings } from '@waterfallsim/studio/scene/settings'

// Start from a gallery scene so edits, undo and sharing follow the usual scene path.
export const cinematicShots = [
  { name: 'Water level', scene: 'Hidden Sanctuary',
    patch: {
      frameRadius: 11.6, frameYaw: -16, framePitch: -7.8, frameX: 0.38, frameY: 2.06, fov: 46, focus: 11.4,
      aperture: 7, vibrance: 89, exposure: -0.65, contrast: 1.07, shafts: 56, bloom: 14, mist: 42,
      realPlume: 0.75, realVeil: 0.6, realFootLine: 0.85, leafFall: 2, reflection: 114,
      sheetTessellation: 2,
    } },
  { name: 'In the spray', scene: 'Hidden Sanctuary',
    patch: {
      frameRadius: 7, frameYaw: -9, framePitch: -3, frameX: 0.12, frameY: 0.8, fov: 44, focus: 7,
      aperture: 9, vibrance: 87, contrast: 1.08, mist: 23, realPlume: 0.56, realVeil: 0.63, bloom: 10,
      leafFall: 1, sheetTessellation: 2, realAir: 0.47, shafts: 44, spray: 86, shadows: true,
      realFootLine: 1, ripple: 82, sideJets: 0,
    } },
  { name: 'Copper dusk', scene: 'Hidden Sanctuary',
    patch: {
      frameRadius: 10.9, frameYaw: -20, framePitch: -6.1, frameX: 0.3, frameY: 2.41, fov: 46, focus: 10.9,
      aperture: 7, vibrance: 84, contrast: 1.09, sky: 'Sunset', elevation: 17, sun: 28, mist: 40,
      realPlume: 0.68, realVeil: 0.57, bloom: 16, leafFall: 1, sheetTessellation: 2, realAir: 0.52,
      shafts: 48,
    } },
  { name: 'Split rock', scene: 'Through the Ferns',
    patch: { frameX: -2.25, frameY: 1.7, aperture: 0, fov: 35, rockScan: 100, textureScale: 1.3 } },
  { name: 'Fern canopy', scene: 'Fernwater Falls',
    patch: { frameX: 3.6, frameY: 1.05, fov: 27, aperture: 0, foreground: 1, foliage: true, fernFlex: 1.1, leafTransmission: 1.4, rockScan: 35 } },
  { name: 'Falling silk', scene: 'Hidden Sanctuary',
    patch: { fov: 27, frameY: 3, sheetTessellation: 2, spray: 40 } },
] as const satisfies readonly { name: string; scene: string; patch: Partial<Settings> }[]
