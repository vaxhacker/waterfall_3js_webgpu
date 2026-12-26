/**
 * Waterfall Designer: the lip, the ribbons and the flow, drawn as a survey sheet.
 * Its window is in designer.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { designerKeys } from './designer-programs'

export const designerApp = defineApp({
  id: 'designer',
  title: 'Waterfall Designer',
  group: 'Water',
  heading: 'Water',

  element: 'waterfall-designer',
  keys: designerKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime', 'readTransit'],
  active: (s) => (s.flow ? 'Water flow' : ''),

  words:
    'waterfall designer shape ribbons flow laminar spray lip designer edit lip rocks rapids whitewater shelf chute lip foam direction nozzle burst sputter pulse trigger width height size wider taller',
  glyph: 'M2 4h15l4 4v12M3 8h12l2 2v9M3 12h7l3 2v5M2 19h8M9 4v8m5-8v4M3 4v8',
  tags: ['water', 'shape', 'spray'],
  use: 'Shape the lip, split the curtain into ribbons and watch the survey drawing respond.',
  lore: 'A damp blueprint from the first Waterfall Co. proving ground.',
})
