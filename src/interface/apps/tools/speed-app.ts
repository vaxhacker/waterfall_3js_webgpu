/**
 * Time scale: how fast time runs in the scene.
 * Its window is in transport-controls.ts.
 */
import { defineApp } from '../app-definition'
import { toolGlyphs } from './tool-glyphs'

export const speedApp = defineApp({
  id: 'speed',
  title: 'Time scale',
  group: 'Tools',
  heading: 'Tools',

  element: 'speed-controls',
  keys: [],
  needs: [{ settings: 'live' }, 'pins'],

  words: 'simulation speed slow motion time rate faster slower',
  glyph: toolGlyphs.step,
  tags: ['tool', 'motion', 'time'],
  use: 'Slow the simulation down or speed it up while you explore the scene.',
  lore: 'The brass stopwatch has a second hand for river time.',
})
