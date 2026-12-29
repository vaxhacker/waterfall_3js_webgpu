import { Color, SRGBColorSpace } from 'three'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// Keep this order in sync with the eight vec4s in the scene uniforms.
export const colorTargets = [
  'Water',
  'Stone',
  'Plants',
  'Sky',
  'Fire',
  'Shadows',
  'Midtones',
  'Highlights',
] as const
export type ColorTarget = (typeof colorTargets)[number]
const parts = ['Hue', 'Saturation', 'Lightness', 'Amount'] as const
type Part = (typeof parts)[number]
export type ColorKey = `tint${ColorTarget}${Part}`
export type ColorSettings = Record<ColorKey, number>
type Control = readonly [string, number, number, number, string]
const initial: Record<ColorTarget, readonly [number, number, number, number]> = {
  Water: [182, 78, 46, 0],
  Stone: [28, 35, 54, 0],
  Plants: [100, 48, 44, 0],
  Sky: [211, 82, 65, 0],
  Fire: [21, 96, 54, 0],
  Shadows: [237, 50, 24, 0],
  Midtones: [326, 40, 58, 0],
  Highlights: [44, 90, 81, 0],
}
const help: Record<Part, string> = {
  Hue: 'Rotate the tint around the color wheel.',
  Saturation: 'Move from gray to full color.',
  Lightness: 'Darken toward black or brighten toward white.',
  Amount: 'Blend the tint into the scene. Zero leaves the original color intact.',
}
const entries = colorTargets.flatMap((target) =>
  parts.map((part, i) => ({
    key: `tint${target}${part}` as ColorKey,
    target,
    part,
    value: initial[target][i]!,
  })),
)
export const colorDefaults = Object.fromEntries(
  entries.map(({ key, value }) => [key, value]),
) as ColorSettings
export const colorControls = Object.fromEntries(
  entries.map(({ key, target, part }) => [
    key,
    [
      target + ' ' + (part === 'Amount' ? 'tint' : part.toLowerCase()),
      0,
      part === 'Hue' ? 360 : 100,
      0.1,
      part === 'Hue' ? '°' : '%',
    ] as Control,
  ]),
) as Record<ColorKey, Control>
export const colorAdvice = Object.fromEntries(
  entries.map(({ key, target, part }) => [key, target + ' · ' + help[part]]),
) as Record<ColorKey, string>

// All editing and probe samples use display sRGB. Three converts HSL to the
// linear working space here, so the shader can blend before display encoding.
function tint(s: ColorSettings, id: ColorTarget, out: Color) {
  return out.setHSL(
    s[`tint${id}Hue`] / 360,
    s[`tint${id}Saturation`] / 100,
    s[`tint${id}Lightness`] / 100,
    SRGBColorSpace,
  )
}
export function colorUniforms(s: Settings) {
  const rgb = new Color()
  const values: number[] = []
  for (const id of colorTargets) {
    tint(s, id, rgb)
    // HSL describes the display color. The shader multiplies light, so #808080
    // contributes about 0.216 per RGB channel. The fourth number is a mixing
    // fraction and 50% stays 0.5.
    values.push(rgb.r, rgb.g, rgb.b, s[`tint${id}Amount`] / 100)
  }
  return values
}
export function colorHex(s: ColorSettings, id: ColorTarget) {
  return '#' + tint(s, id, new Color()).getHexString(SRGBColorSpace)
}
export function parseHex(value: string) {
  const digits = value.trim().replace(/^#/, '')
  if (!/^([\da-f]{3}|[\da-f]{6})$/i.test(digits)) return undefined
  return '#' + (digits.length === 3 ? [...digits].map((c) => c + c).join('') : digits).toLowerCase()
}
function displayHsl(hex: string) {
  return new Color(hex).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
}
export function colorPatch(target: ColorTarget, value: string): Partial<ColorSettings> {
  const hex = parseHex(value)
  if (!hex) return {}
  const { h, s, l } = displayHsl(hex)
  return {
    [`tint${target}Hue`]: h * 360,
    [`tint${target}Saturation`]: Math.min(100, s * 100),
    [`tint${target}Lightness`]: Math.min(100, l * 100),
  }
}

/** What a change of a tint takes. The first one also gives it some strength. */
export function tintEdit(s: Settings, target: ColorTarget, patch: Partial<ColorSettings>): Partial<ColorSettings> {
  const amount = `tint${target}Amount` as const
  if (s[amount] || s.routes[amount]) return patch
  return { ...patch, [amount]: ['Shadows', 'Midtones', 'Highlights'].includes(target) ? 20 : 55 }
}

export const harmonies = {
  Analogous: [-60, -30, 0, 30, 60],
  Complementary: [180, 180, 0, 0, 0],
  'Split complementary': [150, 210, 0, 150, 210],
  Triadic: [-120, 120, 0, -120, 120],
  Monochrome: [0, 0, 0, 0, 0],
} as const
export type Harmony = keyof typeof harmonies

// Keep the source intact in the center, with darker and lighter companions
// on either side. Very desaturated samples can still seed a colorful palette.
export function colorPalette(hex: string, harmony: Harmony) {
  const { h, s, l } = displayHsl(hex)
  const rgb = new Color()
  const base = Math.min(0.68, Math.max(0.32, l))
  const chroma = harmony === 'Monochrome' ? s : Math.max(0.42, s)
  return harmonies[harmony].map((rotation, i) => {
    if (i === 2) return hex
    const level = i < 2 ? base * (i === 0 ? 0.42 : 0.74) : base + (1 - base) * (i === 3 ? 0.33 : 0.68)
    rgb.setHSL(h + rotation / 360, chroma, level, SRGBColorSpace)
    return '#' + rgb.getHexString(SRGBColorSpace)
  })
}
