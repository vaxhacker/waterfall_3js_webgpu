import type { Parameter } from '../sim/settings'

/** The banks, in the order people know from World › Rock formations. */
export const formationKeys = ['terrainSeed', 'rockHeight', 'rockWidth', 'rockTilt', 'strata',
  'efflorescence', 'crystalScale', 'mineralHeight', 'mineralGlint'] as const satisfies readonly Parameter[]
/** Every setting whose home is Bouncer. Rock spray stays with Whitewater. */
export const bouncerKeys: readonly string[] = ['rocks', ...formationKeys]
