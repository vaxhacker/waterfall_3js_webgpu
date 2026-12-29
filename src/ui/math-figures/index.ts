import type { Topic } from '@waterfallsim/studio/scene/equations'
import type { MathFigure } from '@waterfallsim/studio/ui/math-figures/frame'
import { combustion, heat } from '@waterfallsim/studio/ui/math-figures/heat'
import { lens } from '@waterfallsim/studio/ui/math-figures/film'
import { lighting, optics } from '@waterfallsim/studio/ui/math-figures/light'
import { flock, objects, weather, wind } from '@waterfallsim/studio/ui/math-figures/motion'
import { modulation } from '@waterfallsim/studio/ui/math-figures/modulation'
import { space } from '@waterfallsim/studio/ui/math-figures/space'
import { fall, water } from '@waterfallsim/studio/ui/math-figures/water'
import { waves } from '@waterfallsim/studio/ui/math-figures/waves'

export type { MathFigure, MathFrame } from '@waterfallsim/studio/ui/math-figures/frame'
export { splashPace } from '@waterfallsim/studio/ui/math-figures/water'

/** The pictures for each tab of Live math, in reading order. */
export const mathFigures: Record<Topic | 'Overview', readonly MathFigure[]> = {
  Overview: [waves[0]!, fall, waves[2]!],
  Waves: waves,
  Waterfall: water,
  Optics: optics,
  Lighting: lighting,
  Objects: objects,
  'Heat & ice': heat,
  Combustion: combustion,
  Weather: weather,
  'Wind & leaves': wind,
  Flock: flock,
  Space: space,
  'Lens & film': lens,
  Modulation: modulation,
}
