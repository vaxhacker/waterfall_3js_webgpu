/**
 * Chroma Flow: colored dye that follows the current.
 * Its window is in dye.ts.
 */
import { defineApp } from '../../apps/app-definition'
import { chromaKeys } from '../../camera/moves/motion-layout'

export const chromaApp = defineApp({
  id: 'chroma',
  title: 'Chroma Flow',
  group: 'Water',
  heading: 'Water',

  element: 'chroma-flow',
  keys: chromaKeys,
  needs: ['settings', 'pins', 'running'],
  windowNeeds: ['live', 'dye', 'traceRevision'],
  active: (s) => {
    if (!s.dyeEnabled || !s.riverEnabled) return ''
    return s.dyeHold ? 'Held print' : 'Dye'
  },

  words:
    'dye tracer tracers flow prints pigment ink marbling stream pulse river source print paint',
  glyph:
    'M12 2C9 7 4 11 4 15a8 8 0 0 0 16 0c0-4-5-8-8-13ZM5 12q3-3 7 0t7 0M4 16q3-3 8 0t8 0M7 20q2-3 6-1t6 0',
  tags: ['water', 'color', 'dye'],
  use: 'Trace the current with pulses of colored dye and tune their spread.',
  lore: 'A single spot of ink mapped the caves under the spillway.',
})
