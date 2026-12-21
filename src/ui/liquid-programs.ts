import { mixtureDefaults, mixtureRecipes } from '../sim/liquid-mix'
import { withLiquid } from '../sim/liquids'
import { oilControls } from '../sim/oil'
import type { Settings } from '../sim/settings'
import { syrup } from '../sim/syrup'
import { syrupBank } from './syrup'

export const filmKeys = ['filmNm', 'oilShine', ...Object.keys(oilControls) as (keyof typeof oilControls)[]] as const
export const oilSelected = (s: Settings) => s.liquid === 'Oil' || s.liquidB === 'Oil'
export const oilFlowing = (s: Settings) => (s.liquid === 'Oil' && s.liquidMix < 100) ||
  (s.liquidB === 'Oil' && s.liquidMix > 0) || (oilSelected(s) && !!s.routes.liquidMix)
const physical = ['viscosity', 'density', 'ior', 'tension', 'absorption'] as const
export const ribbons = ['mixPattern', 'mixScale', 'mixSwirl', 'mixStretch', 'mixSpeed', 'mixBoundary', 'mixFoam'] as const
export function liquidGate(key: string, s: Settings) {
  if (filmKeys.some(field => field === key)) {
    if (!oilSelected(s)) return { focus: s.liquidMix > 50 ? 'liquidB' as const : 'liquid' as const,
      hint: 'Choose Oil in either liquid to edit its rainbow film.' }
    if (!oilFlowing(s)) return { focus: 'liquidMix' as const, hint: s.liquid === 'Oil'
      ? 'Lower the B share to let oil into the pour.' : 'Raise the B share to let oil into the pour.' }
  }
  const fixed = !s.routes.liquidMix
  if (fixed && s.liquidMix === 100 && physical.some(field => field === key))
    return { focus: 'liquidMix' as const, hint: 'Reduce the B share to bring A into the pour.' }
  const ribbon = ribbons.some(field => field === key)
  if (ribbon || key === 'mixBias' || key === 'mixDrag' || key === 'mixSurface') {
    if (fixed && (s.liquidMix === 0 || s.liquidMix === 100))
      return { focus: 'liquidMix' as const, hint: 'Blend A and B to use this control.' }
    if (ribbon && s.liquid === s.liquidB)
      return { focus: 'liquidB' as const, hint: 'Choose different liquids to see marbling.' }
    if (ribbon && key !== 'mixPattern' && !s.mixPattern && !s.routes.mixPattern)
      return { focus: 'mixPattern' as const, hint: 'Raise Marbling to shape the ribbons.' }
  }
  return undefined
}
export const liquidKeys = [
  'liquid', ...Object.keys(mixtureDefaults),
  ...physical, 'fluidity',
  ...filmKeys,
] as const
export const walkerKeys = Object.keys(syrup.defaults)

// Include A's physical defaults in the match. A hand-tuned viscosity
// should show Custom and allow recalling the original blend again.
export const blends = Object.fromEntries(Object.entries(mixtureRecipes).map(([name, patch]) =>
  [name, { ...mixtureDefaults, ...withLiquid(patch.liquid), ...patch }]))
export const syrups = Object.fromEntries(Object.entries(syrupBank.recipes).map(([name, patch]) =>
  [name, { ...syrupBank.base, ...withLiquid(patch.liquid), ...patch }]))
