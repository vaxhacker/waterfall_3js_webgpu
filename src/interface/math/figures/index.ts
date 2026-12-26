import type { Topic } from '../../../simulation/math/equations'
import type { MathFigure } from './frame'
import { combustion, heat } from './heat'
import { lens } from './film'
import { lighting, optics } from './light'
import { flock, objects, weather, wind } from './motion'
import { modulation } from './modulation'
import { space } from './space'
import { fall, water } from './water'
import { waves } from './waves'

export type { MathFigure, MathFrame } from './frame'
export { splashPace } from './water'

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
