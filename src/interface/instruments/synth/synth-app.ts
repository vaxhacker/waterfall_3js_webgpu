/**
 * Tiny Acid: a bass line in steps, with a filter that squeals.
 * Its window is in synth-studio.ts.
 */
import { synthControls } from '../../../simulation/sound/sequencer'
import { keysOf } from '../../../simulation/core/typed'
import { defineApp, soundNeeds } from '../../apps/app-definition'

export const synthApp = defineApp({
  id: 'synth',
  title: 'Tiny Acid',
  group: 'Sound',
  heading: 'Instruments',

  element: 'synth-studio',
  keys: keysOf(synthControls),
  bus: 'Synth',
  monitor: 'Synth',
  needs: soundNeeds,

  words: 'synthesizer bass acid step sequence keyboard sequencer techno electronic music',
  glyph: 'M2 5h20v14H2zM8 5v14m8-14v14M6 5v8h4V5m4 0v8h4V5',
  tags: ['audio', 'bass', 'synth'],
  use: 'Sequence an acid bass line and shape the filter and resonance.',
  lore: 'A silver box from the lost property desk at the all-night ferry.',
})
