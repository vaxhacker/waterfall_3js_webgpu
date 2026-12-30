import { defineDials } from '@waterfallsim/sdk/parameters'
import { mouths } from '@calastudio/sdk/flow'

/** These records drive validation as well as controls. One consumer cannot
 * accidentally change another consumer's bounds or defaults. */
function lock<T extends { controls: Record<string, readonly unknown[]>; defaults: object; advice: object }>(
  bank: T,
) {
  for (const range of Object.values(bank.controls)) Object.freeze(range)
  Object.freeze(bank.controls)
  Object.freeze(bank.defaults)
  Object.freeze(bank.advice)
  return Object.freeze(bank)
}

export const settings = lock(
  defineDials({
    speed: [9, 'Speed', 1, 24, 1, 'tiles/s', 'Travel along the channel in tiles per second.'],
    shade: [35, 'Shade', 0, 100, 1, '%', 'How far the canopy shadow reaches across the courtyard.'],
    glow: [78, 'Glow', 0, 100, 1, '%', 'Brightness of the moving water. At zero the dry tilework remains.'],
    inlet: [15, 'Spring', 0, mouths - 1, 1, '', 'Position of the water inlet around the edge of the wall.'],
    grout: [
      3,
      'Grout',
      0,
      10,
      1,
      '%',
      'Width of the joint as a percentage of each square. Zero joins the edges.',
    ],
  }),
)

export const penDials = lock(
  defineDials({
    size: [7, 'Brush', 1, 24, 1, '%', 'Stroke width as a fraction of the square.'],
  }),
)
