/**
 * SunO))): daylight, shadows, sun dogs and light through the spray.
 * Its window is in suno.ts.
 */
import { sunoKeys } from '../../../simulation/sky/skybox/skybox-programs'
import { defineApp } from '../../apps/app-definition'

export const sunoApp = defineApp({
  id: 'suno',
  title: 'SunO)))',
  group: 'Sky',
  heading: 'Scene',

  element: 'suno-studio',
  keys: sunoKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime'],
  active: (s) => (s.sunlight ? s.sky : ''),

  words:
    'suno sun solar sunlight lighting lightmap light map shafts beams shadows ambient sky fill starlight ice crystals halo sundogs pillars rainbow parhelion sunrise sunset morning time of day lights',
  glyph:
    'M14 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0M6 11v.3m4-.3v.3M6 14q2 2 4 0M8 2v2m0 16v2M1 5l1.5 1.5M1 19l1.5-1.5M15 7q4 5 0 10M18 4q7 8 0 16',
  tags: ['sky', 'light', 'sun'],
  use: 'Tune daylight, shadows, sun dogs and light through the spray.',
  lore: 'On a clear morning the canteen serves three little suns with breakfast.',
})
