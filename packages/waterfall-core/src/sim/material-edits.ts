import { Color, SRGBColorSpace } from 'three'
import { parseHex } from '@waterfallsim/studio/scene/color'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { gradeDefaults, gradeKeys, type GradeSettings, type Zone } from '@waterfallsim/studio/scene/zones'
import { followKey, spatialEffects } from '@waterfallsim/studio/scene/zone-effects'

// Keep version-one keys valid for scene, route and macro round trips. They
// are no longer choices in the editor, search, pins or new assignments.
const limits = gradeKeys.filter(key =>
  (key.startsWith('grade') && key !== 'gradeMix' && key !== 'gradeBypass') ||
  (key.startsWith('zone') && /(Blend|Eq|Palette)$/.test(key)))
const legacy = new Set<string>([...limits, ...spatialEffects.map(followKey), 'revealMask', 'dyeMask'])
export const legacyColorKey = (key: string) => legacy.has(key)

export function localColorKeys(z: Zone) {
  return [
    `zone${z}Brightness`, `zone${z}Saturation`, `zone${z}Shift`,
    `zone${z}Crayon`, `zone${z}CrayonHue`, `zone${z}CrayonSaturation`, `zone${z}CrayonLightness`,
  ] as const
}

export function crayonHex(s: GradeSettings, z: Zone) {
  const [, , , , hue, saturation, lightness] = localColorKeys(z)
  const rgb = new Color().setHSL(s[hue] / 360, s[saturation] / 100, s[lightness] / 100, SRGBColorSpace)
  return '#' + rgb.getHexString(SRGBColorSpace)
}

// A single patch owns both a new color and its first stroke. Keep pressure
// and any modulation when the user changes color again.
export function crayonEdit(s: Settings, z: Zone, color: string | { hue: number; saturation: number; lightness: number }) {
  const [, , , , hue, saturation, lightness] = localColorKeys(z)
  if (typeof color === 'string') {
    const hex = parseHex(color)
    if (!hex) return
    const hsl = new Color(hex).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
    color = { hue: hsl.h * 360, saturation: Math.min(100, hsl.s * 100), lightness: Math.min(100, hsl.l * 100) }
  }
  return {
    [hue]: color.hue,
    [saturation]: color.saturation,
    [lightness]: color.lightness,
    ...firstStroke(s, z),
  }
}

export function firstStroke(s: Settings, z: Zone) {
  const key = `zone${z}Crayon` as const
  return !s[key] && !s.routes[key] ? { [key]: 80 } : {}
}

export const savedLimits = (s: GradeSettings) => limits.filter(key => s[key] !== gradeDefaults[key])
