import type { Settings } from '../../../simulation/settings/settings'
import { hempUniforms } from '../../../renderer/plants/growroom/hemp'

export type Ink = readonly [number, number, number]

export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp = (x: number, low = 0, high = 1) => Math.min(high, Math.max(low, x))
export const smooth = (low: number, high: number, x: number) => {
  const t = clamp((x - low) / (high - low))
  return t * t * (3 - 2 * t)
}
export const blend = (a: Ink, b: Ink, t: number): Ink =>
  [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const times = (a: Ink, b: Ink, gain = 1): Ink => [a[0] * b[0] * gain, a[1] * b[1] * gain, a[2] * b[2] * gain]

/** Linear light to a CSS color, with a soft shoulder for the brightest leaves. */
export function css(ink: Ink, alpha = 1) {
  const [r, g, b] = ink.map(x => {
    const lit = x / (1 + Math.max(0, x - 0.55) * 0.8)
    return Math.round(255 * clamp(1.055 * Math.max(0, lit) ** (1 / 2.4) - 0.055))
  })
  return alpha === 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${alpha.toFixed(3)})`
}

// The pigments of hemp.wgsl and growth.wgsl in linear light. The drawing and
// the bank share these numbers, so a tint moves both the same way.
export const pigment = {
  shade: [0.012, 0.091, 0.021], lit: [0.119, 0.244, 0.025],
  bractShade: [0.027, 0.072, 0.013], bractLit: [0.145, 0.286, 0.049],
  plumShade: [0.042, 0.009, 0.051], plumLit: [0.23, 0.062, 0.208],
  resin: [0.76, 0.82, 0.68],
} as const satisfies Record<string, Ink>

/** Colors for one plant, from the same uniforms that the renderer receives. */
export function plantInk(s: Settings) {
  const [, , frost, fiber, r, g, b, plum] = hempUniforms(s) as [number, number, number, number, number, number, number, number]
  const tint: Ink = [r, g, b]
  // 0 is the shaded side of a leaf, 1 is a leaf with the sun behind it.
  const leaf = (light: number) => times(blend(pigment.shade, pigment.lit, smooth(0.1, 1, light)), tint, mix(0.55, 3.1, light ** 1.25))
  const bract = (light: number, fold = 0) => {
    const green = times(blend(pigment.bractShade, pigment.bractLit, light), tint, mix(0.5, 2.5, light))
    const violet = blend(pigment.plumShade, pigment.plumLit, light)
    const body = blend(green, times(violet, [1, 1, 1], mix(0.8, 2, light)), clamp(plum * (0.5 + 0.8 * fold)))
    return blend(body, times(pigment.resin, [1, 1, 1], mix(0.3, 1.05, light)), clamp(frost * 0.17 * light))
  }
  return { leaf, bract, frost, fiber, plum, resin: pigment.resin }
}

/** Fresh stigmas are cream. They turn gold, orange and finally rust. */
const ages: readonly Ink[] = [[0.8, 0.79, 0.55], [0.76, 0.6, 0.26], [0.72, 0.27, 0.05], [0.33, 0.1, 0.03]]
export function stigmaInk(age: number): Ink {
  const x = clamp(age) * (ages.length - 1), i = Math.min(ages.length - 2, Math.floor(x))
  return blend(ages[i]!, ages[i + 1]!, x - i)
}
