import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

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
})
export const palaceTerrain = ['palaceHeight', 'palaceSpan', 'palaceBays', 'palaceBulb'] as const
export const palaceRecipes = {
  Clear: {},
  'Star gate': {
    palaceHeight: .73, palaceSpan: 7, palaceIvory: .69, palaceLight: 1.35, palacePatina: .85, palaceBulb: .63,
  },
  'Lantern court': {
    palaceHeight: .72, palaceSpan: 6.4, palaceBays: 3, palaceBulb: .93,
    palaceLight: 1.41, palaceIvory: .23, palacePatina: .23,
  },
  'Winter spires': {
    palaceHeight: 1.21, palaceSpan: 5.05, palaceBays: 1, palaceBulb: .08,
    palaceLight: 1.18, palaceIvory: .94, palacePatina: .96,
  },
}
const off = [0, 0, 0, 0]
export function palaceUniforms(s: Settings) {
  return s.palaceHeight ? [s.palacePatina, s.palaceLight, s.palaceIvory, s.palaceHeight] : off
}
