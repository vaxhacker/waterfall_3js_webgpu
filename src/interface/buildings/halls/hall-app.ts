/**
 * Liminal Spaces: corridors, openings and lights around the water.
 * Its window is in hall-studio.ts.
 */
import { hallKeys } from '../../../simulation/buildings/halls/hall-programs'
import { defineApp } from '../../apps/app-definition'

export const hallApp = defineApp({
  id: 'hall',
  title: 'Liminal Spaces',
  group: 'Video',
  heading: 'Scene',

  element: 'hall-studio',
  keys: hallKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'watchVideo'],
  active: (s) => (!s.hallBypass && s.hallBays > 0 ? 'Gallery' : ''),

  words: 'architecture rooms liminal hallway backrooms buildings indoors',
  glyph: 'M3 21V3h18v18M3 3l6 5h6l6-5M3 21l6-5h6l6 5M9 8v8m6-8v8',
  tags: ['architecture', 'liminal', 'light'],
  use: 'Arrange corridors, openings and lights around the water.',
  lore: 'The directory lists a pool between floors six and seven.',
})
