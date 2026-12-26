/**
 * 2815: a city at night, with wet streets and passing cars.
 * Its window is in city-studio.ts.
 */
import { city } from '../../../simulation/instruments/city/city-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const cityApp = defineApp({
  id: 'city',
  title: '2815',
  group: 'Sound',
  heading: 'Voices & drones',

  element: 'city-studio',
  keys: keysOf(city.controls),
  bus: 'City',
  voice: 'City',
  needs: soundNeeds,

  words:
    'midnight neon city ambient synthwave wet streets asphalt cars traffic tires spray sirens chords skyline night',
  glyph: 'M2 17V9h5v8m0-9V5h5v12m0-6h5v6m0-11h4v11M3 20h7m3 0h8M9 5V2m10 4V4',
  tags: ['audio', 'ambient', 'city'],
  use: 'Mix passing cars, wet streets and distant city sounds.',
  lore: 'The last bus crosses the spillway at 2:15 every morning.',
})
