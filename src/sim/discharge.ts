import { syrupDrag } from './syrup'
import type { Settings } from './settings'

// Reference cross-section is 4.2 m × 0.75 m. Cap the grid forcing
// at the same headroom as the flow control.
export function riverFlow(s: Settings) {
  if (!s.riverEnabled || !s.riverLinked) return s.flow
  return Math.min(24, (s.flow * s.riverWidth * s.riverDepth * s.riverSpeed) / (4.2 * 0.75 * syrupDrag(s)))
}

export function riverVelocity(s: Settings) {
  if (!s.riverEnabled) return 0
  const speed = s.riverLinked ? riverFlow(s) / (s.riverWidth * s.riverDepth) : s.riverVelocity
  return speed * (1 - s.freeze / 100) * (s.riverLinked ? s.fallDirection : 1)
}
