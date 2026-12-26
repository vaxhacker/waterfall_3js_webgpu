/**
 * PUREMOODS: one big dial for the mood of the whole scene. Its window is in
 * puremoods-studio.ts, the moods are in simulation/instruments/moods/mood-design.ts.
 */
import { mood, moodOf } from '../../../simulation/instruments/moods/mood-design'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const puremoodsApp = defineApp({
  id: 'puremoods',
  title: 'PUREMOODS',
  group: 'Sound',
  heading: 'Sound design',
  element: 'puremoods-studio',
  keys: Object.keys(mood.controls),
  opaque: true,
  console: true,
  needs: soundNeeds,
  active: (s) => moodOf(s)?.name ?? '',
  words:
    'pure moods mood dial key scale harmony tuning major minor pentatonic feeling calm warm bright dreamy sacred sad dark tense chord in tune synth drone',
  glyph: 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18M12 7a5 5 0 1 1 0 10a5 5 0 1 1 0-10M12 7V10M12 1V2M22 12H23M1 12H2M19.5 4.5L20.2 3.8M4.5 4.5L3.8 3.8',
  tags: ['audio', 'mood', 'harmony'],
  use: 'Turn the dial to give the scene one scale. Off plays it as written.',
  lore: 'Not sold in stores. The operators at the gauge house were standing by.',
})
