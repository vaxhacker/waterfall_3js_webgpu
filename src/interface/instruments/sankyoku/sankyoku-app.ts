/**
 * Sankyoku: koto, shamisen, shakuhachi and drum playing together.
 * Its window is in sankyoku.ts.
 */
import { sankyoku } from '../../../simulation/instruments/sankyoku/sankyoku-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const sankyokuApp = defineApp({
  id: 'sankyoku',
  title: 'Sankyoku',
  group: 'Sound',
  heading: 'Instruments',

  element: 'sankyoku-studio',
  keys: [...keysOf(sankyoku.controls), 'audioSankyokuStrike', 'audioSankyokuString'],
  bus: 'Sankyoku',
  voice: 'Sankyoku',
  needs: soundNeeds,

  words:
    '三曲 japanese classical trio koto shamisen shakuhachi shime daiko polyrhythm strings flute 筝 箏 三味線 尺八 traditional music',
  glyph: 'M12 2 2 10q5 3 7 10h6q2-7 7-10ZM12 3v16M8 6l2 11m6-11-2 11M8 21h8',
  tags: ['audio', 'melody', 'rhythm'],
  use: 'Layer plucked strings, flute and drum patterns in a generative ensemble.',
  lore: 'Rehearsals begin when the last ferry leaves the opposite bank.',
})
