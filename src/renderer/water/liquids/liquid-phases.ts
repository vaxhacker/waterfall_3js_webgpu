import { blendFractions } from '../../../simulation/water/liquids/liquid-mix'
import { liquids } from '../../../simulation/water/liquids/liquids'
import type { Settings } from '../../../simulation/settings/settings'
import { liquidTint } from '../../../simulation/land/water-stain'

const ids = Object.keys(liquids)
const bypass = new Float32Array(12)

// Three vec4s appended after the existing camera and sampling controls.
// A/B-only frames keep using the original blend uniforms unchanged.
export function phaseUniforms(s: Settings) {
  if (!s.mixDoseC && !s.mixDoseD) return bypass
  return [
    ...liquidTint(s, s.liquidC), ids.indexOf(s.liquidC),
    ...liquidTint(s, s.liquidD), ids.indexOf(s.liquidD),
    ...blendFractions(s),
  ]
}
