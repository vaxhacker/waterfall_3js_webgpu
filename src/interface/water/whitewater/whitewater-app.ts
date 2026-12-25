/**
 * WHITEWATER: how the falling sheet takes in air and breaks up.
 * Its window is in whitewater-studio.ts.
 */
import { curtainKeys } from '../../../simulation/water/whitewater/whitewater'
import { defineApp } from '../../apps/app-definition'

export const whitewaterApp = defineApp({
  id: 'whitewater',
  title: 'WHITEWATER',
  group: 'Water',
  heading: 'Water',

  element: 'whitewater-studio',
  keys: curtainKeys,
  needs: ['settings', 'live', 'pins', 'readTime', 'readTransit'],
  windowNeeds: ['running'],
  active: (s) => (s.flow ? 'Falling water' : ''),

  words:
    'whitewater rapids aeration air bubbles froth breakup threads strands crest lip impact plunge plume rebound splash waterfall',
  glyph:
    'M3 4h6q6 1 6 13M3 8h4q4 1 4 9M2 20q2-2 5 0t5 0 5 0 5 0M18 15q2-5 3-1M8 15Q5 10 4 15M18 9h.1M21 7h.1',
  tags: ['water', 'air', 'spray'],
  use: 'Drag the falling sheet, its plume and the rebound spray, and watch the falls break up.',
  lore: 'Section drawing 31 from the survey at the foot of the falls.',
})
