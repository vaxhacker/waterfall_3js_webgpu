/**
 * Choir: synthetic voices, their vowels and how wide they stand.
 * Its window is in choir-studio.ts.
 */
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const choirApp = defineApp({
  id: 'choir',
  title: 'Choir',
  group: 'Sound',
  heading: 'Voices & drones',

  element: 'choir-studio',
  keys: ['audioChoir', 'audioVowel'],
  bus: 'Choir',
  needs: soundNeeds,

  words: 'voices chorus vowel vocals singing singers church music',
  glyph:
    'M3 15V9a3 3 0 0 1 6 0v6m6 0V9a3 3 0 0 1 6 0v6M9 9V6a3 3 0 0 1 6 0v3m-4 10h2M6 18h.1m12 0h.1',
  tags: ['audio', 'voice', 'harmony'],
  use: 'Blend synthetic voices and adjust their vowels and width.',
  lore: 'Every arch in the old mill sings a different part.',
})
