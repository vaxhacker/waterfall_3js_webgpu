/**
 * PUREMOODS: one big dial for the mood of the whole scene. Its window is in
 * puremoods-studio.ts, the moods are in sim/mood-design.ts.
 */
import { backingOnly, mood, moodOf } from '../sim/mood-design'
import { defineApp } from './app-definition'

export const puremoodsApp = defineApp({
  id: 'puremoods',
  title: 'PUREMOODS',
  group: 'Sound',
  heading: 'Sound design',
  element: 'puremoods-studio',
  keys: Object.keys(mood.controls),
  opaque: true,
  console: true,
  needs: ['live', 'running'],
  active: (s) => {
    const chosen = moodOf(s)
    return chosen ? chosen.name + (backingOnly(s) ? ' · backing' : '') : ''
  },
  words:
    'pure moods mood dial key scale harmony tuning major minor pentatonic feeling calm warm bright dreamy sacred sad dark tense splash bell chord in tune backing only synth fit drone',
  glyph: 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18M12 7a5 5 0 1 1 0 10a5 5 0 1 1 0-10M12 7V10M12 1V2M22 12H23M1 12H2M19.5 4.5L20.2 3.8M4.5 4.5L3.8 3.8',
  tags: ['audio', 'mood', 'harmony'],
  use: 'Turn one dial for the whole scene, or fit Drone and Bells to the synth while keeping the key.',
  lore: 'Not sold in stores. The operators at the gauge house were standing by.',
})
