import { liquids, type Liquid } from '../sim/liquids'
import { fraction, mixtureDefaults } from '../sim/liquid-mix'
import { syrup } from '../sim/syrup'
import type { Settings } from '../sim/settings'
import { pigment } from './pour-model'
import { color } from './pour-light'

// A small optical sample for each native selector. Preserve the option name
// and exact durable value even where the browser draws its own picker.
function sample(a: Liquid, b = a, w = 0, transmission = syrup.defaults.syrupTransmission) {
  return '--pour-a:' + color(pigment(a, transmission)) + ';--pour-b:' + color(pigment(b, transmission)) +
    ';--pour-stop:' + (100 - 100 * w).toFixed(2) + '%'
}
export const liquidSwatches = Object.fromEntries((Object.keys(liquids) as Liquid[]).map(name => [name, sample(name)]))
export function recipeSwatches(recipes: Record<string, Partial<Settings> & { liquid: Liquid }>) {
  return Object.fromEntries(Object.entries(recipes).map(([name, recipe]) => {
    const s = { ...mixtureDefaults, ...recipe }
    return [name, sample(s.liquid, s.liquidB, fraction(s as Settings), s.syrupTransmission)]
  }))
}
