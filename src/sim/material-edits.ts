import { bands, bandEnabled, gradeDefaults, soloed, type GradeSettings, type Zone } from './zones'
import { maskKeys } from './color-recipes'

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
export function hasGradeMask(s: GradeSettings) {
  return maskKeys.some((key) => s[key] !== gradeDefaults[key])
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
export function materialRestriction(s: GradeSettings, z:Zone, height?:number) {
  if(!s.gradeInvert && height !== undefined) {
    const h = Math.max(-8,Math.min(24,height))
    const lo = Math.min(s.gradeFloor,s.gradeCeiling)
    const hi = Math.max(s.gradeFloor,s.gradeCeiling)
    if(Math.max(lo-h,h-hi) >= Math.max(0.00001,s.gradeHeightSoft)){
      return `This point (${h.toFixed(2)} m) is outside the Color height mask. Pick a point within ${lo}–${hi} m.`
    }
  }
  if(s.paletteNeutral===100 && s.paletteAmount===100 && s[`zone${z}Palette`]===100 && s.paletteDetail===0 &&
     ['Height','Wetness','Speed'].includes(s.paletteAxis)) {
    return 'The '+s.paletteAxis.toLowerCase()+' palette replaces these colors. Lower Palette strength to reveal the material.'
  }
  return undefined
}
