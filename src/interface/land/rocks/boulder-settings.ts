import type { Parameter } from '../../../simulation/settings/settings'

/** The banks, in the order people know from World › Rock formations. */
export const formationKeys = ['terrainSeed', 'rockHeight', 'rockWidth', 'rockTilt', 'strata',
  'efflorescence', 'crystalScale', 'mineralHeight', 'mineralGlint'] as const satisfies readonly Parameter[]
/** Every setting whose home is Boulder. Rock spray stays with Whitewater. */
export const boulderKeys: readonly string[] = ['rocks', ...formationKeys]
