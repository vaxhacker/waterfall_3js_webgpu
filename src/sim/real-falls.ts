import { defineDials } from './dials'
import type { Settings } from './settings'

/** Every amount starts at zero, so a scene keeps its present look until one is raised. */
export const realFalls = defineDials({
  realFootLine: [0, 'Landing line', 0, 1, .01, '×',
    'Draw a thin, broken white line where the falls meet the pool, with darker water in front. Best on small falls. Try half when the camera is close.'],
})

/** Whether the falls need the shader that carries these settings. */
export const reshapesFalls = (s: Settings) => s.realFootLine > 0

export function realFallsUniforms(s: Settings) {
  return [s.realFootLine, 0, 0, 0]
}
