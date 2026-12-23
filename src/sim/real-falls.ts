import { defineDials } from './dials'
import { LIP } from './nappe'
import type { Settings } from './settings'

/** Every amount starts at zero, so a scene keeps its present look until one is raised. */
export const realFalls = defineDials({
  realFootLine: [0, 'Landing line', 0, 1, .01, '×',
    'Draw a thin, broken white line where the falls meet the pool, with darker water in front. Best on small falls. Try half when the camera is close.'],
  realHeight: [LIP, 'Height to suggest', LIP, 500, .1, 'm',
    'Make the falls behave like taller ones. Tall falls throw a higher plume of mist, which hides the landing line. The rocks stay the same size.'],
  realPlume: [0, 'Rising plume', 0, 2, .01, '×',
    'Lift a widening column of mist from the landing. Taller falls lift it higher.'],
  realVeil: [0, 'Shed mist', 0, 2, .01, '×',
    'Let mist peel off the lower falls as well as rise from the pool.'],
  realPuffs: [.6, 'Mist puffs', 0, 1, .01, '×',
    'Send the mist up in uneven bursts along the landing. At zero it rises steadily.'],
  realGlow: [0, 'Drop glow', 0, 1, .01, '×',
    'Light spray and mist the way real drops scatter. They glow when you look toward the sun and fade from the side.'],
})

/** Whether the falls need the shader that carries these settings. */
export const reshapesFalls = (s: Settings) => s.realFootLine > 0

export function realFallsUniforms(s: Settings) {
  return [
    s.realFootLine, s.realHeight, s.realVeil, s.realPlume,
    s.realPuffs, s.realGlow, 0, 0,
  ]
}
