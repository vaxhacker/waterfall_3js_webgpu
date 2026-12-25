/**
 * SCRIPTURE: spoken passages, spaced out or read on the beat.
 * Its window is in scripture-studio.ts.
 */
import { scripture } from '../../../simulation/instruments/scripture/scripture-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const scriptureApp = defineApp({
  id: 'scripture',
  title: 'SCRIPTURE',
  group: 'Sound',
  heading: 'Soundscape',

  element: 'scripture-studio',
  keys: [...keysOf(scripture.controls), 'scriptureWords'],
  bus: 'Scripture',
  voice: 'Scripture',
  needs: soundNeeds,

  words:
    'bible scripture readings spoken word voice verse psalms poetry ecclesiastes genesis amos 9 13 sweet wine librivox stereo delay echoes rhythm cadence beat bars landing word repeat stutter',
  glyph:
    'M12 8Q8 4 2 6V19Q7 17 12 21Q17 17 22 19V6Q16 4 12 8V21M5 10l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1M12 2v2',
  tags: ['audio', 'samples', 'voice'],
  use: 'Space spoken passages through the mix, or read them on its beat.',
  lore: 'Someone slipped a punched card between the pages of Amos.',
})
