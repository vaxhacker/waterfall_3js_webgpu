import type { Parameter } from '../sim/settings'
import { defineApp } from './app-definition'

/** World › Rock formations and CLIFFZ edit the same banks. */
export const formationKeys = ['terrainSeed', 'rockHeight', 'rockWidth', 'rockTilt', 'strata',
  'efflorescence', 'crystalScale', 'mineralHeight', 'mineralGlint'] as const satisfies readonly Parameter[]

export const cliffzApp = defineApp({
  id: 'cliffz',
  title: 'CLIFFZ',
  group: 'World',
  heading: 'Scene',
  element: 'cliffz-studio',
  keys: formationKeys,
  needs: ['live', 'scene', 'preview', 'readTerrain', 'readTransit', 'readTime'],
  words: 'cliffs runoff landing current shoreline lake ledges rock formation height width bank banks walls fault tilt strata frequency geology terrain seed stone layers minerals crystals scale tide line glint efflorescence deposits',
  glyph: 'M2 21V7l4-3 4 1-2 7 2 2-1 7H2Zm20 0V3l-5 1-2 6 2 4-3 7h8ZM2 10l7-2m-7 8 7-2m7-6 6-2m-6 10 6-2',
  tags: ['rocks', 'terrain', 'minerals'],
  use: 'Drag a marker and release to rebuild the banks. Follow the arrows for current and gold dots for runoff. Lake cliff scenes use their own shoreline controls.',
  lore: 'The geologist sketched the tower on the right before the survey party crossed the river.',
})
