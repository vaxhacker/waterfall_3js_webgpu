import { mixtureDefaults, mixtureRecipes } from '../sim/liquid-mix'
import { withLiquid } from '../sim/liquids'
import { syrup } from '../sim/syrup'
import { syrupBank } from './syrup'

export const liquidKeys = [
  'liquid', ...Object.keys(mixtureDefaults),
  'viscosity', 'density', 'ior', 'tension', 'absorption', 'fluidity',
] as const
export const walkerKeys = Object.keys(syrup.defaults)

// Include A's physical defaults in the match. A hand-tuned viscosity
// should show Custom and allow recalling the original blend again.
export const blends = Object.fromEntries(Object.entries(mixtureRecipes).map(([name, patch]) =>
  [name, { ...mixtureDefaults, ...withLiquid(patch.liquid), ...patch }]))
export const syrups = Object.fromEntries(Object.entries(syrupBank.recipes).map(([name, patch]) =>
  [name, { ...syrupBank.base, ...withLiquid(patch.liquid), ...patch }]))
