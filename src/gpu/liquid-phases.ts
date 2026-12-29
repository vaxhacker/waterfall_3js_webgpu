import { blendFractions } from '@waterfallsim/studio/scene/liquid-mix'
import { liquids } from '@waterfallsim/studio/scene/liquids'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { liquidTint } from '@waterfallsim/studio/scene/water-stain'

const ids = Object.keys(liquids)
const bypass = new Float32Array(12)

// Three vec4s appended after the existing camera and sampling controls.
// A/B-only frames keep using the original blend uniforms unchanged.
export function phaseUniforms(s: Settings) {
  if (!s.mixDoseC && !s.mixDoseD) return bypass
  return [
    ...liquidTint(s, s.liquidC),
    ids.indexOf(s.liquidC),
    ...liquidTint(s, s.liquidD),
    ids.indexOf(s.liquidD),
    ...blendFractions(s),
  ]
}
