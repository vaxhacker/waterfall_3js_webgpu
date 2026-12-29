import { resortDefaults } from '@waterfallsim/studio/scene/resort'

type Pool = typeof resortDefaults
const hotel: Pool = { ...resortDefaults, resortEnabled: true }
const bath: Pool = {
  ...hotel, resortWidth: 7.2, resortLength: 24, resortDeck: 1.4, resortEdge: 0.24,
  resortRise: 47, resortShades: 0, resortLadders: 2, resortSteps: 4, resortPitch: 0.16,
  resortBand: 0.29, resortAccent: 212, resortTint: 22,
  resortLanes: 3, resortWaterHue: 169, resortWaterTint: 48, resortLampHue: 162, resortPower: 2.1,
}
const works: Pool = {
  ...bath, resortWidth: 8.6, resortLength: 21.6, resortDeck: 3.1, resortEdge: 0.63,
  resortCoping: 0.58, resortRise: 12, resortLadders: 3, resortSteps: 0, resortGrate: 0.73,
  resortRail: 1.08, resortPitch: 1.05, resortGrout: 0.013, resortGloss: 36, resortTint: 4,
  resortConcrete: 96, resortRust: 41, resortAccent: 42, resortBand: 0.18, resortMarks: 42,
  resortLanes: 0, resortWaterHue: 183, resortWaterTint: 15, resortLampHue: 38,
  resortLamps: 4, resortPower: 1.25,
}

// Recall never writes to the host water, gallery, camera or grade. Full
// local patches give a repeatable result after any previous pool edit.
export const resortPrograms = {
  'Palm Springs ’86': hotel,
  'Coral cabanas': {
    ...hotel, resortWidth: 7.7, resortRadius: 1.3, resortLength: 16.8, resortShades: 8, resortLadders: 1,
    resortHue: 26, resortTint: 19, resortPitch: 0.27, resortBand: 0.41, resortAccent: 346,
    resortLampHue: 303, resortWaterHue: 207, resortPower: 3.1, resortSteps: 7, resortMarks: 0,
  },
  'Midnight at the Sands': {
    ...hotel, resortWidth: 11.1, resortRadius: 2.6, resortLength: 22, resortDeck: 3.8, resortShades: 2, resortSteps: 8,
    resortRise: 29, resortHue: 228, resortTint: 86, resortAccent: 27, resortCoping: 0.66,
    resortLampHue: 193, resortPower: 4.55, resortLamps: 7, resortWaterHue: 202, resortWaterTint: 57,
  },
  'Swim club': {
    ...bath, resortWidth: 10.4, resortLength: 25, resortDeck: 3.2, resortEdge: 0.15, resortSteps: 0,
    resortRise: 39, resortLanes: 5, resortLamps: 8, resortLadders: 6, resortWaterTint: 79,
    resortWaterHue: 189, resortAccent: 231, resortMarks: 100, resortLampHue: 188,
  },
  'Municipal baths': bath,
  'Endless jade': {
    ...bath, resortWidth: 6.2, resortLength: 48, resortRise: 13, resortSteps: 0,
    resortLamps: 15, resortLadders: 6, resortPitch: 0.09, resortLanes: 0, resortWaterTint: 72,
    resortHue: 154, resortTint: 69, resortAccent: 153, resortLampHue: 156,
    resortPower: 3.42, resortGrate: 0.31, resortRust: 24,
  },
  'Thermal spring': {
    ...bath, resortLength: 13.4, resortRadius: 1.9, resortRise: 75, resortSteps: 7, resortLadders: 0,
    resortWaterTint: 68, resortWaterHue: 171, resortHue: 32, resortTint: 34, resortLanes: 0,
    resortLampHue: 32, resortAccent: 17, resortMarks: 0, resortRust: 38, resortPitch: 0.39,
  },
  'Settling tank': works,
  'Iron sluice': {
    ...works, resortWidth: 6.8, resortLength: 20, resortEdge: 0.41, resortRust: 94,
    resortGrate: 1.14, resortRail: 0.89, resortLadders: 2, resortPitch: 0.86,
    resortPower: 2.96, resortLampHue: 21, resortAccent: 17, resortWaterHue: 24,
    resortWaterTint: 48, resortLamps: 5, resortConcrete: 86,
  },
  'Cold filtration': {
    ...works, resortWidth: 10, resortRail: 1.23, resortConcrete: 62, resortRust: 12,
    resortHue: 192, resortTint: 63, resortLampHue: 201, resortPower: 3.14, resortLamps: 9,
    resortLadders: 4, resortGrate: 0.61, resortPitch: 0.58, resortWaterTint: 57,
    resortWaterHue: 203, resortAccent: 46, resortBand: 0.35,
  },
} satisfies Record<string, Pool>
