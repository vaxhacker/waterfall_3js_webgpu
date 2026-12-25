/**
 * Foam: the bubbles on the pool, from a fresh raft to a thin film.
 * Its window is in foam-studio.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { foamAppKeys } from './foam-settings'

export const foamApp = defineApp({
  id: 'foam',
  title: 'Foam',
  group: 'Water',
  heading: 'Water',

  element: 'foam-studio',
  keys: foamAppKeys,
  needs: ['settings', 'live', 'pins', 'readTime', 'preview'],
  windowNeeds: ['running'],
  opaque: true,
  active: (s) => (s.flow && s.foam ? 'Pool foam' : ''),

  words: 'foam bubbles suds soap froth lather raft pool film drainage lace rafts shore',
  glyph:
    'M2 17h20M7 17a4 4 0 1 1 .1 0M15 17a5 5 0 1 1 .1 0M11 8a2.500 2.500 0 1 1 .1 0M18 5h.1M4 21h16',
  tags: ['water', 'foam', 'pool'],
  use: 'Blow bigger bubbles, stretch the raft and watch it drain, pop and drift away.',
  lore: 'The company sold the plunge pool by the box until somebody asked what was in it.',
})
