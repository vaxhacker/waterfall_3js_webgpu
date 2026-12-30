import { evergreen } from '@waterfallsim/studio/scene/evergreen'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

export const pineGroups = {
  Grove: { pines: 'Pines', pineSeed: 'First site', pineHeight: 'Height', pineVariance: 'Variation' },
  Shape: { pineWidth: 'Spread', pineSkirt: 'Bare trunk', pineBranches: 'Boughs', pineDroop: 'Droop' },
  Needles: { pineHue: 'Tint', pineTips: 'Detail', pineSnow: 'Snow', pineSway: 'Sway' },
} as const satisfies Record<string, Partial<Record<Parameter, string>>>

export const pineKeys = Object.keys(evergreen.defaults) as (keyof typeof evergreen.defaults)[]
const { pineSeed: _, ...shape } = evergreen.defaults
/** Leave the starting bank site, palms, vegetation switch and wind alone. */
function grove(changes: Partial<typeof shape>) {
  return { ...shape, ...changes }
}
export const pineLooks = {
  'High ridge': grove({ pines: 5, pineHeight: 6.45, pineWidth: 1.12, pineBranches: 50, pineVariance: 1,
    pineSkirt: .22, pineSway: 1.21, pineTips: .95, pineHue: .53 }),
  'Deep forest': grove({ pines: 10, pineHeight: 5.65, pineWidth: 1.06, pineSkirt: .07, pineHue: .32,
    pineBranches: 84, pineVariance: .47, pineDroop: 1.12, pineTips: .82 }),
  'Tall timber': grove({ pines: 8, pineHeight: 9.1, pineWidth: .77, pineSkirt: .46, pineBranches: 57,
    pineHue: .23, pineVariance: .82, pineDroop: .74, pineSway: 1.3 }),
  'First snow': grove({ pines: 6, pineHeight: 5.15, pineWidth: 1.23, pineBranches: 75, pineSkirt: .1,
    pineSnow: .65, pineHue: .88, pineDroop: 1.34, pineTips: .9, pineSway: .42 }),
}
export type PineLook = keyof typeof pineLooks

/** A placement limit is a ceiling, not a promise of dry ground. */
export function pineStatus(s: Settings) {
  const free = Math.max(0, 16 - s.palms)
  if (!s.foliage) return 'Vegetation is off'
  if (!free) return 'Palms occupy all 16 sites'
  if (!s.pines) return 'No pines planted'
  if (s.pines > free) return `Palms leave ${free} of 16 sites`
  return `${s.pines} ${s.pines === 1 ? 'pine' : 'pines'} · ${free} sites`
}
