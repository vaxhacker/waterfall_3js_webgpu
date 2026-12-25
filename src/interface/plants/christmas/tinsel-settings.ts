/**
 * The settings of the TINSEL window by topic, its ready looks, and what it says
 * when a setting does nothing in this scene.
 */
import { xmas } from '../../../simulation/plants/christmas/christmas'
import { xmasChoices } from '../../../simulation/plants/christmas/placed-trees'
import type { Settings } from '../../../simulation/settings/settings'
import type { Field } from '../../settings/fields'

/** The sliders of each group, with the short names they have below its heading. */
export const treeDials = { xmasWidth: 'Width', xmasFull: 'Fullness', xmasSnow: 'Snow', xmasSway: 'Sway' } as const
export const lightDials = { xmasLights: 'Lights', xmasGlow: 'Brightness', xmasBulb: 'Bulb size', xmasTempo: 'Tempo' } as const
export const baubleDials = { xmasBaubles: 'Baubles', xmasBaubleSize: 'Bauble size', xmasShine: 'Shine', xmasFigures: 'Small ornaments' } as const
export const garlandDials = { xmasGarlands: 'Garland turns' } as const
export const topperDials = { xmasTopperGlow: 'Topper glow', xmasTopperSize: 'Topper size' } as const
export const footDials = { xmasGifts: 'Presents', xmasTrain: 'Toy train' } as const
const keysOf = <T extends object>(dials: T) => Object.keys(dials) as (keyof T)[]
export const tinselKeys = [
  'xmasTrees', 'xmasKind', ...keysOf(treeDials), 'xmasLightColor', 'xmasLightShow', ...keysOf(lightDials),
  'xmasTheme', ...keysOf(baubleDials), 'xmasGarland', ...keysOf(garlandDials), 'xmasTopper', ...keysOf(topperDials), ...keysOf(footDials),
] as const satisfies readonly Field[]

/** Why a slider would change nothing right now. Automation can bring a
 * setting back from zero, so it counts as raised. `level` is false where no
 * tree has room for a track. */
export function tinselIdle(key: Field, s: Settings, level = true) {
  const without = (key: 'xmasLights' | 'xmasBaubles') => !s[key] && !s.routes[key]
  if ((key === 'xmasGlow' || key === 'xmasBulb' || key === 'xmasTempo') && without('xmasLights')) return 'Raise Lights first.'
  if (key === 'xmasTempo' && s.xmasLightShow === 'Steady') return 'Steady lights stay as they are. Choose Twinkle, Breathe or Chase.'
  if ((key === 'xmasBaubleSize' || key === 'xmasShine') && without('xmasBaubles')) return 'Raise Baubles first.'
  if (key === 'xmasGarlands' && s.xmasGarland === 'None') return 'Choose a garland first.'
  if ((key === 'xmasTopperGlow' || key === 'xmasTopperSize') && s.xmasTopper === 'None') return 'Choose a topper first.'
  if (key === 'xmasTrain' && !level) return 'The track needs level ground. Move a tree there first.'
}

/** How tall the first tree of a scene is, and the others, in meters. */
export const firstHeight = 3.2, nextHeight = 2.4

/** Ready-made looks. Each sets everything but where the trees stand, so none leaves traces of the one before. */
const look = (patch: Partial<Settings>): Partial<Settings> => ({ ...xmas.defaults, ...xmasChoices, ...patch })
export const tinselLooks = {
  'Town square': look({
    xmasKind: 'Norway spruce', xmasFull: .9, xmasSnow: .35, xmasSway: .3, xmasLightColor: 'Classic colors', xmasLightShow: 'Steady', xmasLights: 640, xmasGlow: 1.3, xmasBulb: 1.7,
    xmasTheme: 'Jewels', xmasBaubles: 120, xmasBaubleSize: 1.35, xmasShine: .9, xmasFigures: 20, xmasGarland: 'Tinsel', xmasGarlands: 7, xmasTopperGlow: 2, xmasTopperSize: 1.3, xmasGifts: 18,
  }),
  'Grandmother’s parlor': look({
    xmasFull: .8, xmasSnow: 0, xmasSway: .15, xmasLights: 380, xmasGlow: 1.1, xmasTempo: .3, xmasBaubles: 110, xmasFigures: 44, xmasTopperGlow: 1.2, xmasGifts: 20, xmasTrain: .4,
  }),
  'Nordic farmhouse': look({
    xmasWidth: .92, xmasFull: .5, xmasSnow: .12, xmasLightColor: 'Candle gold', xmasLightShow: 'Breathe', xmasLights: 170, xmasBulb: 1.5, xmasTempo: .2,
    xmasTheme: 'Nordic', xmasBaubles: 46, xmasBaubleSize: .85, xmasShine: .1, xmasFigures: 72, xmasGarland: 'Beads', xmasGarlands: 4, xmasTopper: 'Bow', xmasTopperGlow: .4, xmasGifts: 9,
  }),
  'Candy shop': look({
    xmasWidth: 1.18, xmasFull: .95, xmasSnow: .5, xmasLightColor: 'Red and white', xmasLightShow: 'Chase', xmasLights: 480, xmasBulb: 1.35, xmasTempo: .45,
    xmasTheme: 'Candy', xmasBaubles: 160, xmasBaubleSize: 1.3, xmasShine: .85, xmasFigures: 60, xmasGarland: 'Ribbon', xmasGarlands: 8, xmasTopper: 'Bow', xmasTopperGlow: .8, xmasTopperSize: 1.3, xmasGifts: 28, xmasTrain: .6,
  }),
  'Silver forest': look({
    xmasKind: 'Blue spruce', xmasFull: .7, xmasSnow: .9, xmasSway: .4, xmasLightColor: 'Ice white', xmasLights: 420, xmasGlow: 1.2, xmasBulb: .7, xmasTempo: .35,
    xmasTheme: 'Silver and blue', xmasBaubles: 70, xmasShine: 1, xmasFigures: 24, xmasGarland: 'Tinsel', xmasGarlands: 5, xmasTopper: 'Glass spire', xmasTopperGlow: 1.4, xmasTopperSize: 1.1, xmasGifts: 0,
  }),
  'Midnight mass': look({
    xmasKind: 'Slender fir', xmasWidth: .9, xmasFull: .85, xmasSnow: .55, xmasSway: .2, xmasLightColor: 'Candle gold', xmasLightShow: 'Breathe', xmasLights: 300, xmasGlow: 1.5, xmasBulb: 1.2, xmasTempo: .12,
    xmasBaubles: 34, xmasBaubleSize: 1.5, xmasShine: .3, xmasFigures: 0, xmasGarland: 'None', xmasGarlands: 0, xmasTopper: 'Angel', xmasTopperGlow: 2.4, xmasTopperSize: 1.4, xmasGifts: 0,
  }),
} satisfies Record<string, Partial<Settings>>
/** The arrangement that comes with each look to a scene without trees, and the next best where that does not fit. */
export const tinselTrees: Readonly<Record<keyof typeof tinselLooks, readonly string[]>> = {
  'Town square': ['One tall tree'], 'Grandmother’s parlor': ['One tall tree'], 'Nordic farmhouse': ['Big and small'],
  'Candy shop': ['Three', 'Big and small'], 'Silver forest': ['Forest edge', 'Three', 'Big and small'], 'Midnight mass': ['Both sides', 'Big and small'],
}
