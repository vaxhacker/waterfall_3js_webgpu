import { Color, SRGBColorSpace } from 'three'

/** The scene stores sRGB HSL. Keep full precision between the controls
 * and working RGB, quantizing only the native picker, HEX and canvas. */
export interface ColorPoint {
  hue: number
  saturation: number
  lightness: number
}
export interface OKLCH {
  l: number
  c: number
  h: number
}
export const toHsl = (rgb: Color): ColorPoint => {
  const {h,s,l} = rgb.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
  return { hue: h * 360, saturation: Math.min(100, s * 100), lightness: Math.min(100, l * 100) }
}
export const fromHsl = (p: ColorPoint) =>
  new Color().setHSL(p.hue / 360, p.saturation / 100, p.lightness / 100, SRGBColorSpace)

const rad = Math.PI / 180
// D65 linear sRGB ↔ Oklab. Matrices from Björn Ottosson, public domain.
// https://bottosson.github.io/posts/oklab/#converting-from-linear-srgb-to-oklab
export function toOKLCH({ r, g, b }: Color, fallbackHue = 0): OKLCH {
  const u = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const v = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const w = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const l = 0.2104542553 * u + 0.793617785 * v - 0.0040720468 * w
  const x = 1.9779984951 * u - 2.428592205 * v + 0.4505937099 * w
  const y = 0.0259040371 * u + 0.7827717662 * v - 0.808675766 * w
  const c = Math.hypot(x, y)
  // Hue is the angle of (x,y). Near the origin even roundoff can turn it a long
  // way. Linear grey (.125,.125,.125) gives L ≈ .5 after the cube root and keeps
  // the user's last hue.
  return c < 0.000004
    ? { l, c: 0, h: fallbackHue }
    : { l, c, h: (Math.atan2(y, x) / rad + 360) % 360 }
}

/** One fixed hue per field. Compute the direction once, then reuse the
 * scratch color for every column without allocating per-pixel objects. */
export function hueSlice(degrees: number) {
  const x = Math.cos(degrees * rad)
  const y = Math.sin(degrees * rad)
  const du = 0.3963377774 * x + 0.2158037573 * y
  const dv = -0.1055613458 * x - 0.0638541728 * y
  const dw = -0.0894841775 * x - 1.291485548 * y
  const rgb = new Color()
  const at = (l: number, c: number) => {
    const u = (l + c * du) ** 3
    const v = (l + c * dv) ** 3
    const w = (l + c * dw) ** 3
    return rgb.setRGB(
      4.0767416621 * u - 3.3077115913 * v + 0.2309699292 * w,
      -1.2684380046 * u + 2.6097574011 * v - 0.3413193965 * w,
      -0.0041960863 * u - 0.7034186147 * v + 1.707614701 * w,
    )
  }
  const extent = (l: number) => {
    if (l <= 0 || l >= 1) return 0
    // At L = .5 the usable chroma reaches about .091 at 180° and .281 at 270°.
    // Searching along the chosen hue avoids clipping a channel and turning the
    // hue. Eighteen halvings leave a bracket .4/2¹⁸ ≈ 1.53×10⁻⁶ wide.
    let low = 0, high = 0.4
    for (let i = 0; i < 18; i++) {
      const c = (low + high) * 0.5
      const { r, g, b } = at(l, c)
      if (Math.min(r, g, b) >= 0 && Math.max(r, g, b) <= 1) low = c
      else high = c
    }
    return low
  }
  return { at, extent }
}

// The hue ruler shows a saturated guide, including in a neutral scene.
export const hueGuide = Array.from({ length: 37 }, (_, i) => {
  const hue = hueSlice(10 * i)
  return '#' + hue.at(0.72, hue.extent(0.72)).getHexString(SRGBColorSpace)
}).join(',')

// Reuse the same sRGB transfer function as the picker. The browser scales
// the continuous field. Its cursor and ruler remain native-resolution CSS.
const table = Uint8ClampedArray.from({ length: 8193 }, (_, i) => {
  const linear = i / 8192
  return 255 * (linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055)
})
export function paintSlice(frame: ImageData, degrees: number) {
  const { width, height, data } = frame
  const { at, extent } = hueSlice(degrees)
  let offset = 0
  for (let row = 0; row < height; row++) {
    const l = 1 - row / (height - 1)
    const step = extent(l) / (width - 1)
    for (let column = 0; column < width; column++) {
      const { r, g, b } = at(l, step * column)
      data[offset++] = table[Math.round(8192 * r)]!
      data[offset++] = table[Math.round(8192 * g)]!
      data[offset++] = table[Math.round(8192 * b)]!
      data[offset++] = 255
    }
  }
}
