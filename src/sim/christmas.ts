import { defineDials } from './dials'

export const xmasKinds = ['Nordmann fir', 'Norway spruce', 'Blue spruce', 'Slender fir'] as const
export type XmasKind = (typeof xmasKinds)[number]
export const xmasLightColors = ['Warm white', 'Classic colors', 'Candle gold', 'Ice white', 'Red and white'] as const
export type XmasLightColor = (typeof xmasLightColors)[number]
export const xmasLightShows = ['Steady', 'Twinkle', 'Breathe', 'Chase'] as const
export type XmasLightShow = (typeof xmasLightShows)[number]
export const xmasThemes = ['Red and gold', 'Silver and blue', 'Nordic', 'Jewels', 'Candy', 'Woodland'] as const
export type XmasTheme = (typeof xmasThemes)[number]
export const xmasToppers = ['Star', 'Angel', 'Bow', 'Glass spire', 'None'] as const
export type XmasTopper = (typeof xmasToppers)[number]
export const xmasGarlands = ['Tinsel', 'Beads', 'Ribbon', 'None'] as const
export type XmasGarland = (typeof xmasGarlands)[number]

/** A tree comes fully dressed. None of this shows before one is placed. */
export const xmasChoices = {
  xmasKind: 'Nordmann fir' as XmasKind,
  xmasLightColor: 'Warm white' as XmasLightColor,
  xmasLightShow: 'Twinkle' as XmasLightShow,
  xmasTheme: 'Red and gold' as XmasTheme,
  xmasTopper: 'Star' as XmasTopper,
  xmasGarland: 'Beads' as XmasGarland,
}

/** How all Christmas trees of a scene look. Which ones there are, and where, is
 * one text of its own: see placed-trees.ts. */
export const xmas = defineDials({
  xmasWidth: [1, 'Tree width', .6, 1.5, .01, '×',
    'Grow narrow or wide Christmas trees.'],
  xmasFull: [.75, 'Tree fullness', 0, 1, .01, '',
    'Grow open boughs with gaps between them, or a dense tree.'],
  xmasSnow: [.25, 'Snow on the tree', 0, 1, .01, '×',
    'Lay snow on the boughs, from a dusting at the tips to a heavy load.'],
  xmasSway: [.35, 'Tree sway', 0, 1, .01, '×',
    'Let the wind move the boughs, with everything that hangs on them.'],
  xmasLights: [380, 'Tree lights', 0, 900, 10, '',
    'Wind this many small lights around each tree.'],
  xmasGlow: [1, 'Light brightness', 0, 3, .01, '×',
    'Set how bright the tree lights are, and how far they light the ground and the water.'],
  xmasBulb: [1, 'Bulb size', .5, 2.5, .01, '×',
    'Change the size of the bulbs, from tiny points to large old-fashioned lamps.'],
  xmasTempo: [.5, 'Light tempo', 0, 1, .01, '×',
    'Set how fast the lights twinkle, breathe or chase. It never flashes.'],
  xmasBaubles: [90, 'Baubles', 0, 200, 1, '',
    'Hang this many glass balls and drops on each tree.'],
  xmasBaubleSize: [1, 'Bauble size', .5, 2, .01, '×',
    'Hang smaller or larger glass balls.'],
  xmasShine: [.7, 'Bauble shine', 0, 1, .01, '',
    'Mix the baubles from matte and glittered ones to mirror-bright glass.'],
  xmasFigures: [28, 'Small ornaments', 0, 80, 1, '',
    'Hang candy canes, stars, bells, icicles and cones between the baubles.'],
  xmasGarlands: [6, 'Garland turns', 0, 12, 1, '',
    'Lead the garland this many times around the tree.'],
  xmasTopperGlow: [1, 'Topper glow', 0, 3, .01, '×',
    'Light the star, angel, bow or spire at the top.'],
  xmasTopperSize: [1, 'Topper size', .5, 2, .01, '×',
    'Put a smaller or larger piece at the top.'],
  xmasGifts: [14, 'Presents', 0, 30, 1, '',
    'Lay this many wrapped presents under each tree.'],
  xmasTrain: [0, 'Toy train', 0, 1, .01, '×',
    'Run a toy train around the foot of each tree, faster to the right. At 0 there is none.'],
})
