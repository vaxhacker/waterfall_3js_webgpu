import { defineDials } from '../settings/dials'
import type { Settings } from '../settings/settings'
import type { Terrain } from '../land/terrain/terrain'

export const palace = defineDials({
  palaceHeight: [0, 'Palace towers', 0, 1.5, .01, '×',
    'Build a stone observatory around the waterfall. Height stretches its towers above the open spillway. Zero removes the palace.'],
  palaceSpan: [5.2, 'Gate span', 4, 9, .05, 'm',
    'Set the clear width between the two gate towers. Keep the whole stream inside the opening.'],
  palaceBays: [2, 'Arcade bays', 0, 4, 1, '',
    'Extend the colonnades along both banks in three metre spans. Pier footings displace the water.'],
  palaceBulb: [.35, 'Roof curve', 0, 1, .01, '',
    'Change the outline of the tiled spires from steep cones to broad bell domes.'],
  palacePatina: [.76, 'Copper patina', 0, 1, .01, '',
    'Age the engraved copper tiles from burnished red to green and blue.'],
  palaceLight: [1.2, 'Window light', 0, 5, .01, '×',
    'Light the recessed lancets and the observatory lantern. Sun and studio lights still illuminate the stone.'],
  palaceIvory: [.68, 'Pale stone', 0, 1, .01, '',
    'Mix dark slate and pale limestone in the courses of the walls and vaults.'],
  wizardHat: [0, 'Wizard hat', 0, 3.8, .01, 'm',
    'Float a soft felt hat on the pool. Set the brim diameter to zero to lift it out. Place it over open water.'],
  wizardHatX: [-1.5, 'Hat X', -8, 8, .01, 'm',
    'Centre the drift path left or right in the pool.'],
  wizardHatZ: [3.4, 'Hat Z', -3, 12, .01, 'm',
    'Move the hat away from the falls toward the near bank.'],
  wizardHatYaw: [12, 'Hat turn', -180, 180, .1, '°',
    'Rotate the hat and its brass brooch around the crown.'],
  wizardHatDrift: [.45, 'Hat drift', 0, 1.8, .01, 'm',
    'Widen the slow eddy around the mooring. At zero, the brim still rises and dips with the waves.'],
  wizardHatHue: [255, 'Felt hue', 0, 360, 1, '°',
    'Dye the cloth while keeping the gold piping, leather band and brooch.'],
  wizardHatGem: [.9, 'Moonstone', 0, 4, .01, '×',
    'Light the stone in the brass clasp. Its halo falls across the brim and water.'],
})
export const palaceTerrain = ['palaceHeight', 'palaceSpan', 'palaceBays', 'palaceBulb'] as const
export const palaceRecipes = {
  Clear: {},
  'Star gate': {
    palaceHeight: .73, palaceSpan: 7, palaceIvory: .69, palaceLight: 1.35, palacePatina: .85, palaceBulb: .63,
    wizardHat: 2.37, wizardHatX: -2.23, wizardHatZ: 5.47, wizardHatYaw: -4, wizardHatHue: 254,
  },
  'Lantern court': {
    palaceHeight: .72, palaceSpan: 6.4, palaceBays: 3, palaceBulb: .93,
    palaceLight: 1.41, palaceIvory: .23, palacePatina: .23,
    wizardHat: 2.49, wizardHatHue: 238, wizardHatGem: .49, wizardHatYaw: -12,
    wizardHatX: .11, wizardHatZ: 3.32, wizardHatDrift: .16,
  },
  'Winter spires': {
    palaceHeight: 1.21, palaceSpan: 5.05, palaceBays: 1, palaceBulb: .08,
    palaceLight: 1.18, palaceIvory: .94, palacePatina: .96,
  },
  'Hat alone': { wizardHat: 1.65 },
}
const off = Array<number>(12).fill(0)
export function palaceUniforms(s: Settings, time: number, terrain?: Terrain) {
  const diameter = s.hardFloor ? 0 : s.wizardHat
  if (!s.palaceHeight && !diameter) return off
  const drift = s.wizardHatDrift
  const x = s.wizardHatX + drift * Math.sin(time * .31)
  const z = s.wizardHatZ + drift * (.54 * Math.cos(time * .31) + .13 * Math.sin(time * .67))
  // The shared terrain and contact cap raster is available to both passes.
  // Suppress the shadow and spill with the mesh when placed on a dry bank.
  const dry = diameter && terrain && (terrain.at(x, z) >= 0 || z >= s.basin - 12)
  const turn = s.wizardHatYaw * Math.PI / 180 + drift * .41 * Math.sin(time * .41)
  return [
    s.palacePatina, s.palaceLight, s.palaceIvory, s.palaceHeight,
    x, z, dry ? 0 : diameter / 2, turn,
    s.wizardHatHue * Math.PI / 180, s.wizardHatGem, drift, 0,
  ]
}
