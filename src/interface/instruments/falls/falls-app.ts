/**
 * Falls: the roar of the water and the finer sound of its spray.
 * Its window is in falls-studio.ts.
 */
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const fallsApp = defineApp({
  id: 'falls',
  title: 'Falls',
  group: 'Sound',
  heading: 'Soundscape',

  element: 'falls-studio',
  keys: ['audioRoar', 'audioSpray', 'audioDrops', 'audioSwell', 'audioCycle'],
  bus: 'Falls',
  needs: soundNeeds,

  words: 'water waterfall spray roar splash white noise relaxing calm sleep',
  glyph: 'M2 5h9q6 0 6 6v6M2 9h8q3 0 3 4v3M4 13h5v3m-6 4q3-3 6-1t6 0 6 0',
  tags: ['audio', 'water', 'nature'],
  use: 'Mix the roar of falling water with the finer sound of spray.',
  lore: 'The first take soaked both microphones.',
})
