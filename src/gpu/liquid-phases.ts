import { blendFractions } from '../sim/liquid-mix'
import { liquids } from '../sim/liquids'
import type { Settings } from '../sim/settings'

const ids = Object.keys(liquids)
const bypass = new Float32Array(12)

// Three vec4s appended after the existing camera and sampling controls.
// A/B-only frames keep using the original blend uniforms unchanged.
export function phaseUniforms(s: Settings) {
  if (!s.mixDoseC && !s.mixDoseD) return bypass
  return [
    ...liquids[s.liquidC].tint, ids.indexOf(s.liquidC),
    ...liquids[s.liquidD].tint, ids.indexOf(s.liquidD),
    ...blendFractions(s),
  ]
}
