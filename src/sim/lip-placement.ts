import { riverFlow, riverVelocity } from '@waterfallsim/studio/scene/discharge'
import { writeLipPlan, type LipRock } from '@waterfallsim/studio/scene/lip-plan'
import { center, wideHalf } from '@waterfallsim/studio/scene/river-line'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** Fit a shelf and a smaller opposing spur to the last stretch of channel.
 * Return ordinary editable positions. Once chosen they stay put, even if
 * a route changes the flow or the width while the scene plays. */
export function smartLipPlan(s: Settings) {
  const span = 2 * wideHalf(s, 0)
  const broad = Math.min(1, span / 7)
  const inlet = s.riverEnabled ? 2 * wideHalf(s, 1.7) : span
  const taper = (inlet - span) / (inlet + span)
  const speed = s.riverEnabled
    ? riverVelocity(s)
    : riverFlow(s) * s.fallDirection * (1 - s.freeze / 100) / span
  const force = Math.abs(speed) / (3 + Math.abs(speed))
  const bend = s.riverEnabled ? center(s, 1.7) - center(s, 0) : 0
  const turn = Math.atan2(bend, 1.7) * 180 / Math.PI
  const side = bend < 0 ? -1 : 1
  const rock = (across: number, back: number, height: number, width: number, yaw: number): LipRock => ({
    across: side * Math.round(across),
    back: Math.round(back),
    height: Math.round(height),
    width: Math.round(width),
    yaw: (Math.round(side * yaw + turn) + (speed < 0 ? 540 : 360)) % 360,
  })

  // Use a larger fraction of a narrow stream for the main shoulder.
  // Pull the two leading stones apart as the current strengthens. Even
  // at full exposure they leave more than a fifth of the brink open.
  return writeLipPlan([
    rock(-295 + 72 * broad - 40 * force, 14 + 17 * force, 100 + 12 * force, 146 - 50 * broad, 143 + 30 * force),
    rock(-397 - 14 * taper, 65 + 28 * force, 76 + 14 * broad, 82, 42),
    rock(174 + 72 * force, 48 - 20 * broad, 78 + 27 * force, 100 - 32 * broad, 236 - 27 * force),
    rock(369, 8 + 10 * force, 57 + 22 * broad, 51, 107),
    rock(-103 + 62 * broad, 96 + 24 * force, 31, 70, 56),
    rock(319 - 110 * broad + 70 * taper, 148 - 24 * force, 62 + 10 * broad, 77, 81),
  ])
}
