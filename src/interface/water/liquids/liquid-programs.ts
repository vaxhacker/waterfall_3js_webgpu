import { mixtureDefaults, mixtureRecipes, shareOf } from '../../../simulation/water/liquids/liquid-mix'
import { withLiquid } from '../../../simulation/water/liquids/liquids'
import { oilControls } from '../../../simulation/water/liquids/oil'
import type { Settings } from '../../../simulation/settings/settings'
import { syrup } from '../../../simulation/water/liquids/syrup'
import { syrupBank } from './syrup'

export const filmKeys = ['filmNm', 'oilShine', ...Object.keys(oilControls) as (keyof typeof oilControls)[]] as const
const dosingC = (s: Settings) => s.mixDoseC > 0 || !!s.routes.mixDoseC
const dosingD = (s: Settings) => s.mixDoseD > 0 || !!s.routes.mixDoseD
const dosingOil = (s: Settings) => (s.liquidC === 'Oil' && dosingC(s)) || (s.liquidD === 'Oil' && dosingD(s))
export const oilSelected = (s: Settings) => s.liquid === 'Oil' || s.liquidB === 'Oil' || dosingOil(s)
export const oilFlowing = (s: Settings) => shareOf(s, 'Oil') > 0 || dosingOil(s)
  || (oilSelected(s) && !!s.routes.liquidMix)
const physical = ['viscosity', 'density', 'ior', 'tension', 'absorption'] as const
export const ribbons = ['mixPattern', 'mixScale', 'mixSwirl', 'mixStretch', 'mixSpeed', 'mixBoundary', 'mixFoam'] as const
export function liquidGate(key: string, s: Settings) {
  if (filmKeys.some(field => field === key)) {
    if (!oilSelected(s)) return { focus: s.liquidMix > 50 ? 'liquidB' as const : 'liquid' as const,
      hint: 'Choose Oil in the base or add a dose of oil to edit the film.' }
    if (!oilFlowing(s)) return { focus: 'liquidMix' as const, hint: s.liquid === 'Oil'
      ? 'Lower the B share to let oil into the pour.' : 'Raise the B share to let oil into the pour.' }
  }
  const fixed = !s.routes.liquidMix
  if (fixed && s.liquidMix === 100 && physical.some(field => field === key))
    return { focus: 'liquidMix' as const, hint: 'Reduce the B share to bring A into the pour.' }
  const ribbon = ribbons.some(field => field === key)
  if (ribbon || key === 'mixBias' || key === 'mixDrag' || key === 'mixSurface') {
    const added = dosingC(s) || dosingD(s)
    const base = s.liquidMix === 100 ? s.liquidB : s.liquid
    const sameBase = fixed && (s.liquidMix === 0 || s.liquidMix === 100) || s.liquid === s.liquidB
    if ((!added || key === 'mixBias') && fixed && (s.liquidMix === 0 || s.liquidMix === 100))
      return { focus: 'liquidMix' as const, hint: 'Blend A and B to use this control.' }
    if (key !== 'mixBias' && sameBase && (!dosingC(s) || s.liquidC === base) && (!dosingD(s) || s.liquidD === base))
      return { focus: 'liquidB' as const, hint: ribbon
        ? 'Choose different liquids to see marbling.'
        : 'Mix different liquids to adjust the interaction between them.' }
    if (ribbon && key !== 'mixPattern' && !s.mixPattern && !s.routes.mixPattern)
      return { focus: 'mixPattern' as const, hint: 'Raise Marbling to shape the ribbons.' }
  }
  return undefined
}
export const liquidKeys = [
  'liquid', ...Object.keys(mixtureDefaults),
  // The same dial is still here on inlet A. Explorer opens it in TENSION.
  ...physical.filter(key => key !== 'tension'), 'fluidity',
  ...filmKeys,
] as const
export const walkerKeys = Object.keys(syrup.defaults)

// Include A's physical defaults in the match. A hand-tuned viscosity
// should show Custom and allow recalling the original blend again.
export const blends = Object.fromEntries(Object.entries(mixtureRecipes).map(([name, patch]) =>
  [name, { ...mixtureDefaults, ...withLiquid(patch.liquid), ...patch }]))
export const syrups = Object.fromEntries(Object.entries(syrupBank.recipes).map(([name, patch]) =>
  [name, { ...syrupBank.base, ...withLiquid(patch.liquid), ...patch }]))
