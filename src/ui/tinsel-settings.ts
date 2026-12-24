import { xmas, xmasChoices } from '../sim/christmas'
import { writeTrees, type PlacedTree } from '../sim/placed-trees'
import type { Settings } from '../sim/settings'
import type { Field } from './fields'
import { matchesRecipe } from './preset-picker'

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
 * setting back from zero, so it counts as raised. */
export function tinselIdle(key: Field, s: Settings) {
  const without = (key: 'xmasLights' | 'xmasBaubles') => !s[key] && !s.routes[key]
  if ((key === 'xmasGlow' || key === 'xmasBulb' || key === 'xmasTempo') && without('xmasLights')) return 'Raise Lights first.'
  if (key === 'xmasTempo' && s.xmasLightShow === 'Steady') return 'Steady lights stay as they are. Choose Twinkle, Breathe or Chase.'
  if ((key === 'xmasBaubleSize' || key === 'xmasShine') && without('xmasBaubles')) return 'Raise Baubles first.'
  if (key === 'xmasGarlands' && s.xmasGarland === 'None') return 'Choose a garland first.'
  if ((key === 'xmasTopperGlow' || key === 'xmasTopperSize') && s.xmasTopper === 'None') return 'Choose a topper first.'
}

const tree = (x: number, z: number, height: number, turn = 0): PlacedTree => ({ x, z, height, turn })
/** The first tree of a scene, and how tall the others are, in meters. */
export const firstPlace = { x: -3.9, z: 1.2 } as const, firstHeight = 3.2, nextHeight = 2.4

/** Ready-made looks. Each sets everything, so none leaves traces of the one
 * before. The first tree of each stands left of the falls, where the window
 * leaves the scene free. */
const look = (trees: readonly PlacedTree[], patch: Partial<Settings>): Partial<Settings> =>
  ({ ...xmas.defaults, ...xmasChoices, xmasTrees: writeTrees(trees), ...patch })
export const tinselLooks = {
  'Town square': look([tree(-4.3, .8, 6)], {
    xmasKind: 'Norway spruce', xmasFull: .9, xmasSnow: .35, xmasSway: .3, xmasLightColor: 'Classic colors', xmasLightShow: 'Steady', xmasLights: 640, xmasGlow: 1.3, xmasBulb: 1.7,
    xmasTheme: 'Jewels', xmasBaubles: 120, xmasBaubleSize: 1.35, xmasShine: .9, xmasFigures: 20, xmasGarland: 'Tinsel', xmasGarlands: 7, xmasTopperGlow: 2, xmasTopperSize: 1.3, xmasGifts: 18,
  }),
  'Grandmother’s parlor': look([tree(-3.9, 1.2, 2.6)], {
    xmasFull: .8, xmasSnow: 0, xmasSway: .15, xmasLights: 380, xmasGlow: 1.1, xmasTempo: .3, xmasBaubles: 110, xmasFigures: 44, xmasTopperGlow: 1.2, xmasGifts: 20, xmasTrain: .4,
  }),
  'Nordic farmhouse': look([tree(-3.9, 1.2, 2.4), tree(-5.6, 2.8, 1.6, 40)], {
    xmasWidth: .92, xmasFull: .5, xmasSnow: .12, xmasLightColor: 'Candle gold', xmasLightShow: 'Breathe', xmasLights: 170, xmasBulb: 1.5, xmasTempo: .2,
    xmasTheme: 'Nordic', xmasBaubles: 46, xmasBaubleSize: .85, xmasShine: .1, xmasFigures: 72, xmasGarland: 'Beads', xmasGarlands: 4, xmasTopper: 'Bow', xmasTopperGlow: .4, xmasGifts: 9,
  }),
  'Candy shop': look([tree(-3.9, 1.2, 2.8), tree(-5.6, 3, 1.9, 60), tree(3.8, 2.6, 2.1, 110)], {
    xmasWidth: 1.18, xmasFull: .95, xmasSnow: .5, xmasLightColor: 'Red and white', xmasLightShow: 'Chase', xmasLights: 480, xmasBulb: 1.35, xmasTempo: .45,
    xmasTheme: 'Candy', xmasBaubles: 160, xmasBaubleSize: 1.3, xmasShine: .85, xmasFigures: 60, xmasGarland: 'Ribbon', xmasGarlands: 8, xmasTopper: 'Bow', xmasTopperGlow: .8, xmasTopperSize: 1.3, xmasGifts: 28, xmasTrain: .6,
  }),
  'Silver forest': look([tree(-3.9, 1.2, 3.4), tree(-5.7, 2.6, 2.4, 50), tree(-6, .4, 4, 120), tree(3.7, 1.8, 3.2, 200), tree(5, 3.2, 2.2, 260)], {
    xmasKind: 'Blue spruce', xmasFull: .7, xmasSnow: .9, xmasSway: .4, xmasLightColor: 'Ice white', xmasLights: 420, xmasGlow: 1.2, xmasBulb: .7, xmasTempo: .35,
    xmasTheme: 'Silver and blue', xmasBaubles: 70, xmasShine: 1, xmasFigures: 24, xmasGarland: 'Tinsel', xmasGarlands: 5, xmasTopper: 'Glass spire', xmasTopperGlow: 1.4, xmasTopperSize: 1.1, xmasGifts: 0,
  }),
  'Midnight mass': look([tree(-3.9, 1, 4.4), tree(3.6, 1.6, 4.4, 90)], {
    xmasKind: 'Slender fir', xmasWidth: .9, xmasFull: .85, xmasSnow: .55, xmasSway: .2, xmasLightColor: 'Candle gold', xmasLightShow: 'Breathe', xmasLights: 300, xmasGlow: 1.5, xmasBulb: 1.2, xmasTempo: .12,
    xmasBaubles: 34, xmasBaubleSize: 1.5, xmasShine: .3, xmasFigures: 0, xmasGarland: 'None', xmasGarlands: 0, xmasTopper: 'Angel', xmasTopperGlow: 2.4, xmasTopperSize: 1.4, xmasGifts: 0,
  }),
  'Forest cabin': look([tree(-3.9, 1.2, 2.2), tree(-5.4, 2.6, 1.4, 80), tree(-5.7, .6, 3, 30)], {
    xmasKind: 'Norway spruce', xmasWidth: 1.1, xmasFull: .45, xmasSnow: .65, xmasSway: .5, xmasLights: 220, xmasGlow: .9, xmasBulb: .8, xmasTempo: .25,
    xmasTheme: 'Woodland', xmasBaubles: 40, xmasBaubleSize: .9, xmasShine: .25, xmasFigures: 66, xmasGarland: 'Ribbon', xmasGarlands: 3, xmasTopper: 'None', xmasTopperGlow: 0, xmasGifts: 7,
  }),
} satisfies Record<string, Partial<Settings>>
/** The look with these settings, with the trees it came with. */
export const lookLike = (patch: Partial<Settings>) =>
  Object.values(tinselLooks).find((look) => matchesRecipe({ ...patch, xmasTrees: look.xmasTrees }, look)) ?? patch
/** The looks as a scene knows them: the trees that stand there make no difference. */
export const looksAround = ({ xmasTrees }: Settings) =>
  xmasTrees ? Object.fromEntries(Object.entries(tinselLooks).map(([name, look]) => [name, { ...look, xmasTrees }])) : tinselLooks
