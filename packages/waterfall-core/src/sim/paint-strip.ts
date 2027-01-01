import { Color } from 'three'
import { inkPair, inkRanges, type InkTurns } from '@waterfallsim/studio/scene/paint-cycle'
import { sortedStops, stopColor, type GradeSettings } from '@waterfallsim/studio/scene/zones'

/** Sample the linear-light stop ramp as in gradePalette. This is a register
 * view before the image's luminance, EQ, mask and exposure are factored in. */
export function inkStrip(s: GradeSettings, turns: InkTurns) {
  const ramp = sortedStops(s).map((id) => ({
    position: s[`palette${id}Position`] / 100,
    rgb: stopColor(s, id, new Color()),
  }))
  const channels = inkRanges(s, turns)
  const count = Math.round(s.paletteSteps)
  const swatches: Color[] = []
  let point = 0
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1)
    while (point + 1 < ramp.length && t >= ramp[point + 1]!.position) point++
    const a = ramp[point]!
    const b = ramp[point + 1]
    const c = a.rgb.clone()
    if (b) c.lerp(b.rgb, Math.max(0, (t - a.position) / Math.max(0.000001, b.position - a.position)))
    swatches.push(c)
  }
  const rgb = new Color()
  return swatches.map((c, i) => {
    const [a, b, t] = inkPair(channels, i)
    // At a loop seam halfway from white to black, the linear channels are 0.5.
    // Encoding for display gives #bcbcbc. A 50% indexed mix over a black base
    // halves the light again to 0.25, or #898989.
    rgb.lerpColors(swatches[a]!, swatches[b]!, t)
    return rgb.lerp(c, 1 - s.paletteIndexed / 100).getHex()
  })
}
