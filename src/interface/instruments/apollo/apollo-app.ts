/**
 * APOLLO: recordings from the missions, their radio and telemetry.
 * Its window is in apollo-studio.ts.
 */
import { apollo } from '../../../simulation/instruments/apollo/apollo-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const apolloApp = defineApp({
  id: 'apollo',
  title: 'APOLLO',
  group: 'Sound',
  heading: 'Soundscape',

  element: 'apollo-studio',
  keys: keysOf(apollo.controls),
  bus: 'Apollo',
  voice: 'Apollo',
  needs: soundNeeds,

  words:
    'apollo 11 apollo 8 genesis christmas eve 1968 anders lovell borman radio nasa flight communications archive houston moon lunar quindar mission chatter telemetry astronauts',
  glyph:
    'M4 6a10 10 0 0 0 14 14L4 6Zm7 7 5-5m-1-1a1 1 0 1 1 2 2 1 1 0 1 1-2-2M15 4a5 5 0 0 1 5 5m-6-8a9 9 0 0 1 9 9M8 19l-2 3h10',
  tags: ['audio', 'samples', 'space'],
  use: 'Scatter real mission recordings, radio calls and telemetry through the mix.',
  lore: 'A patch cord from Mission Control reaches the pump house.',
})
