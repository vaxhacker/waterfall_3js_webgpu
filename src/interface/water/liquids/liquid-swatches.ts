import { liquids, type Liquid } from '../../../simulation/water/liquids/liquids'
import { blendFractions, fraction, mixtureDefaults } from '../../../simulation/water/liquids/liquid-mix'
import { syrup } from '../../../simulation/water/liquids/syrup'
import type { Settings } from '../../../simulation/settings/settings'
import { pigment } from '../pour/pour-model'
import { color } from '../pour/pour-light'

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
    const swatch = sample(s.liquid, s.liquidB, fraction(s as Settings), s.syrupTransmission)
    if (!s.mixDoseC && !s.mixDoseD) return [name, swatch]
    const shares = blendFractions(s as Settings)
    let at = 0
    const stops = [s.liquid, s.liquidB, s.liquidC, s.liquidD].map((name, i) => {
      const start = at
      at += 100 * (shares[i] ?? 0)
      const tint = color(pigment(name, s.syrupTransmission ?? syrup.defaults.syrupTransmission))
      return `${tint} ${start.toFixed(2)}% ${at.toFixed(2)}%`
    })
    return [name, swatch + ';--pour-stops:' + stops.join(',')]
  }))
}
