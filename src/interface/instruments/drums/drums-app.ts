/**
 * Rivet: a drum pattern, and the sound and weight of each hit.
 * Its window is in break-editor.ts.
 */
import { drumKeys } from '../../../simulation/instruments/drums/break-score'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const drumsApp = defineApp({
  id: 'drums',
  title: 'Rivet',
  group: 'Sound',
  heading: 'Rhythm',

  element: 'break-editor',
  keys: drumKeys,
  bus: 'Drums',
  needs: soundNeeds,

  words:
    'breakbeat pattern percussion kit drums drum machine beat beats sequencer techno electronic music',
  glyph: 'M2 9h20v10H2zM3 9l4 10 5-10 5 10 4-10M4 3l6 4m10-4-6 4',
  tags: ['audio', 'rhythm', 'drums'],
  use: 'Program a percussion pattern and shape the sound and weight of each hit.',
  lore: 'The maintenance crew played the toolbox through lunch.',
})
