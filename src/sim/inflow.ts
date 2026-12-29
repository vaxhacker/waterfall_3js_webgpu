import { syrupDrag } from '@waterfallsim/studio/scene/syrup'
import type { Settings } from '@waterfallsim/studio/scene/settings'

// Reference cross-section is 4.2 m × 0.75 m. Cap the grid forcing
// at the same headroom as the flow control.
export function riverSupply(s: Settings) {
  if (!s.riverEnabled || !s.riverLinked) return s.flow
  // flowFor below inverts the ratio to the 3.15 m² reference area. At the
  // 24 m³/s cap, several settings can supply the same flow. The inverse
  // then gives the setting that just reaches the cap.
  return Math.min(24, (s.flow * s.riverWidth * s.riverDepth * s.riverSpeed) / (4.2 * 0.75 * syrupDrag(s)))
}

/** The flow setting with which a linked river brings this supply. */
export const flowFor = (s: Settings, supply: number) =>
  (supply * 4.2 * 0.75 * syrupDrag(s)) / (s.riverWidth * s.riverDepth * s.riverSpeed)
