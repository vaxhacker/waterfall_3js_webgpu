/** Rendering white balance. Approximate 1931 two-degree observer curves
 * from Wyman, Sloan & Shirley, JCGT 2(2), table 1.
 * https://jcgt.org/published/0002/02/01/
 *
 * Integrate a thermal continuum every 5 nm once per needed 100 K bracket.
 * D65 scene white is calibrated at the neutral dial setting. This is a
 * chromaticity approximation, not a reconstruction of a lamp spectrum.
 */
export type Rgb = readonly [number, number, number]
const white: Rgb = [1, 1, 1]
const table = new Map<number, Rgb>()
const neutral = 6500

function response(nm: number, mean: number, blue: number, red: number) {
  const x = (nm - mean) * (nm < mean ? blue : red)
  return Math.exp(-0.5 * x * x)
}

function radiance(cct: number): Rgb {
  const cached = table.get(cct)
  if (cached) return cached
  let x = 0,
    y = 0,
    z = 0
  for (let nm = 380; nm <= 780; nm += 5) {
    // Planck's wavelength law gives λ⁻⁵ / (exp(c₂/(λT)) − 1) up to a common
    // factor. Here c₂ is in nm·K. The 560⁵ factor and the 5 nm step both cancel
    // when the three channels are divided by Y.
    const weight = (560 / nm) ** 5 / Math.expm1(1.438776877e7 / (nm * cct))
    x +=
      weight *
      (0.362 * response(nm, 442, 0.0624, 0.0374) +
        1.056 * response(nm, 599.8, 0.0264, 0.0323) -
        0.065 * response(nm, 501.1, 0.049, 0.0382))
    y += weight * (0.821 * response(nm, 568.8, 0.0213, 0.0247) + 0.286 * response(nm, 530.9, 0.0613, 0.0322))
    z += weight * (1.217 * response(nm, 437, 0.0845, 0.0278) + 0.681 * response(nm, 459, 0.0385, 0.0725))
  }
  const value: Rgb = [
    Math.max(0, 3.24097 * x - 1.53738 * y - 0.49861 * z) / y,
    Math.max(0, -0.96924 * x + 1.87597 * y + 0.04156 * z) / y,
    Math.max(0, 0.05563 * x - 0.20398 * y + 1.05697 * z) / y,
  ]
  table.set(cct, value)
  return value
}

/** Green bias in stops. Hold photopic brightness while changing tint. */
export function lampWhite(kelvin: number, green = 0): Rgb {
  if (kelvin === neutral && !green) return white
  const temp = Math.max(1700, Math.min(12500, kelvin))
  // Comparing these 100 K brackets with a fresh integral at every integer kelvin
  // from 1700 to 12500, the largest absolute difference at neutral tint was .00179
  // in linear red near 1750 K.
  const lo = 100 * Math.floor(temp / 100)
  const a = radiance(lo),
    b = radiance(lo + 100),
    base = radiance(neutral)
  const channel = (i: 0 | 1 | 2) => (a[i] + ((b[i] - a[i]) * (temp - lo)) / 100) / base[i]
  const r = channel(0),
    g = channel(1) * 2 ** green,
    bl = channel(2)
  // The final division preserves ratios. At 6500 K, +1 stop of green starts at
  // (1,2,1) and ends at (.583,1.166,.583), with green twice red and luma still 1.
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * bl
  return [r / luma, g / luma, bl / luma]
}
