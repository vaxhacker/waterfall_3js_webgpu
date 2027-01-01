import { outfallContacts } from '@waterfallsim/studio/scene/foundry'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Impact } from '@waterfallsim/studio/scene/dynamics'

/** Integrate jet momentum over simulated time, not the display frame.
 * The geometry and this source both intersect the trajectory at y = 0. */
export function jetImpacts(s: Settings, elapsed: number, time: number): Impact[] {
  if (!s.outfallCount || s.outfallFlow <= 0 || s.freeze >= 100 || elapsed <= 0) return []
  const descent = Math.sqrt(2 * s.outfallHeight * s.gravity)
  const gain = 0.76 * elapsed * s.outfallFlow * descent * (1 - s.freeze / 100)
  return outfallContacts(s).map(({ x, z }, i) => ({
    x,
    z,
    strength: gain * (0.94 + 0.06 * Math.sin(5.14 * time + 3.26 * i)),
    radius: Math.max(0.115, s.outfallWidth * (0.32 + 0.1 * Math.sqrt(s.outfallFlow))),
  }))
}
