/**
 * WF-2080: a rack synthesizer with a drone and strings.
 * Its window is in wf2080-studio.ts.
 */
import { keysOf } from '../../../simulation/core/typed'
import { wf2080 } from '../../../simulation/instruments/wf2080/wf2080-design'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const wf2080App = defineApp({
  id: 'wf2080',
  title: 'WF-2080',
  group: 'Sound',
  heading: 'Voices & drones',

  element: 'wf2080-studio',
  keys: keysOf(wf2080.controls),
  bus: 'Wf2080',
  voice: 'Wf2080',
  needs: soundNeeds,
  opaque: true,
  console: true,

  words:
    'waterfall 2080 synthesizer module synth rack 1990s nineties digital drone strings pad ambient chords shoegaze music',
  glyph: 'M2 6h20v12H2zM5 9h8v6H5zM16 10h3M16 14h3',
  tags: ['audio', 'drone', 'strings'],
  use: 'Play a deep drone, wide strings or both from one lit button each.',
  lore: 'It was racked behind the falls in 1996 and nobody has switched it off since.',
})
