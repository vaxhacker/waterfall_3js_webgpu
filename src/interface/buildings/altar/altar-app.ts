/**
 * ALT4R: the altar behind the falls and the symbol cut into it.
 * Its window is in altar.ts.
 */
import { altarKeys } from '../../../simulation/buildings/altar/altar'
import { defineApp } from '../../apps/app-definition'

export const altarApp = defineApp({
  id: 'altar',
  title: 'ALT4R',
  group: 'World',
  heading: 'Scene',

  element: 'altar-studio',
  keys: altarKeys,
  needs: ['settings', 'live', 'pins', 'running', 'readTime'],
  active: (s) => {
    if (!s.altar) return ''
    return s.sigil ? s.altarMark : s.altarForm
  },

  words:
    'altar shrine ritual sigil seal star sculpture temple carving glyph standing stone gold pentagram statue',
  glyph: 'M2 20h20M4 17h16M5 17V9h14v8M3 9V5h18v4M7 5V3h10v2m-8 8 3-3 3 3-3 3Z',
  tags: ['architecture', 'stone', 'light'],
  use: 'Carve the altar, choose its finish and change the engraved symbol.',
  lore: 'The first rubbing came back blank. The second was still warm.',
})
