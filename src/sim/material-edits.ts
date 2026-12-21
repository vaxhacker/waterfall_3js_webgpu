import { bands, bandEnabled, soloed, zones, type GradeSettings, type Zone } from './zones'
import { restricted } from './zone-effects'

/** Keep the UI's definitions of an audible/visible edit close to the same
 * field names consumed by gradeUniforms, including solo and bypass. */
export function eqHasEdits(s: GradeSettings) {
  if (!s.eqMix) return false
  if (s.neutralTint || s.neutralBrightness) return true
  const solo = soloed(s)
  return bands.some(
    (id) =>
      bandEnabled(s, id, solo) &&
      s[`eq${id}Amount`] > 0 &&
      (s[`eq${id}Shift`] || s[`eq${id}Brightness`] || s[`eq${id}Vibrance`] || s[`eq${id}Saturation`]),
  )
}
export function localColorKeys(z: Zone) {
  return [`zone${z}Brightness`, `zone${z}Saturation`, `zone${z}Shift`] as const
}
// A mask or a fader alone never creates a correction. Keep authored
// edits visible while their mix is at zero so they can be brought back.
export function hasColorEdit(s: GradeSettings) {
  return !!s.toneMix || !!s.paletteAmount || eqHasEdits(s) ||
    zones.some((z) => localColorKeys(z).some((key) => s[key] !== 0))
}
export function hasGradeMask(s: GradeSettings) {
  return restricted(s)
}
export function gradeBlock(s: GradeSettings) {
  if (s.gradeBypass) return 'Color is bypassed. Turn off Bypass in Color to edit materials.'
  if (!s.gradeMix) return 'Color mix is 0%. Raise it in Color to edit materials.'
  return undefined
}
export function materialState(s: GradeSettings, zone: Zone) {
  const blend = s[`zone${zone}Blend`]
  const eq = eqHasEdits(s)
  const palette = s.paletteAmount > 0
  const local = localColorKeys(zone).some((key) => s[key] !== 0)
  const weight = s.gradeBypass ? 0 : (s.gradeMix * blend) / 100
  const contributes = !!(local || (palette && s[`zone${zone}Palette`]) || (eq && s[`zone${zone}Eq`]))
  return { blend, eq, palette, local, weight, contributes }
}
/** The mask uses the shader's clamped altitude and its sorted limits. A
 * zero height gate dominates the product, even with unknown wetness and
 * speed. Inversion reverses that conclusion. Do not guess from the RGB. */
export function materialRestriction(s: GradeSettings, _z:Zone, height?:number) {
  if (s.gradeInvert && !restricted({...s, gradeInvert:false})) return 'The inverted mask excludes the whole scene.'
  if(!s.gradeInvert && height !== undefined) {
    const h = Math.max(-8,Math.min(24,height))
    const lo = Math.min(s.gradeFloor,s.gradeCeiling)
    const hi = Math.max(s.gradeFloor,s.gradeCeiling)
    if(Math.max(lo-h,h-hi) >= Math.max(0.00001,s.gradeHeightSoft)){
      return `This point (${h.toFixed(2)} m) is outside the Color height mask. Pick a point within ${lo}–${hi} m.`
    }
  }
  return undefined
}
