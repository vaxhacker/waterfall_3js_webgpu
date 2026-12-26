/**
 * Agate: beats around rings that turn against each other.
 * Its window is in rhythm.ts.
 */
import { drumDials } from '../../../simulation/instruments/drums/break-score'
import { rhythmControls } from '../../../simulation/instruments/rhythm/rhythm'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const agateApp = defineApp({
  id: 'agate',
  title: 'Agate',
  group: 'Sound',
  heading: 'Rhythm',

  element: 'rhythm-studio',
  // Without the drum dials, which belong to Rivet.
  keys: keysOf(rhythmControls).filter((key) => !Object.hasOwn(drumDials.controls, key)),
  bus: 'Rings',
  needs: soundNeeds,

  words: 'euclidean rings rhythms percussion beats drums beat sequencer music',
  glyph: 'M21 12a9 9 0 1 1-9-9m5 1 2 2M7 12a5 5 0 1 0 10 0m-5-2v4m-2-2h4',
  tags: ['audio', 'rhythm', 'euclidean'],
  use: 'Space beats around rings, then rotate the patterns against each other.',
  lore: 'The stones in the lock gate tick as the wheel turns.',
})
