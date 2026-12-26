/**
 * Field recorder: a recording of real water, its loop and its envelope.
 * Its window is in field-recorder.ts.
 */
import { micKeys } from '../../../simulation/instruments/field/field-mic-design'
import { fieldDials } from '../../../simulation/instruments/field/field-design'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp } from '../../apps/app-definition'

export const fieldApp = defineApp({
  id: 'field',
  title: 'Field recorder',
  group: 'Sound',
  heading: 'Soundscape',

  element: 'field-recorder',
  keys: ['audioField', ...keysOf(fieldDials.controls), ...micKeys],
  bus: 'Field',
  needs: [
    { settings: 'live', base: 'settings', scene: 'sceneToken', running: 'sounding' },
    'pins',
    'readField',
    'meterLevels',
  ],

  words: 'field recorder recording sample ambience',
  glyph: 'M6 9h12v12H6zM8 9 4 5l2-2 5 6m2 0 5-6 2 2-4 4M9 13h6m-5 4h.1m4 0h.1',
  tags: ['audio', 'microphones', 'nature'],
  use: 'Pick a recording, move the microphones and listen from the pool or crest.',
  lore: 'A reel of river sounds from a suitcase found in the reeds.',
})
