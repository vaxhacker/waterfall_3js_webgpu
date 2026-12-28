import type { Parameter } from '../sim/settings'
import { defineApp } from './app-definition'

/** World › Rock formations and CLIFFZ edit the same banks. */
export const formationKeys = ['terrainSeed', 'rockHeight', 'rockWidth', 'rockTilt', 'strata',
  'efflorescence', 'crystalScale', 'mineralHeight', 'mineralGlint'] as const satisfies readonly Parameter[]

export const cliffzApp = defineApp({
  id: 'cliffz',
  group: 'World',
  element: 'cliffz-studio',
  keys: formationKeys,
  needs: ['live', 'scene', 'preview'],
})
