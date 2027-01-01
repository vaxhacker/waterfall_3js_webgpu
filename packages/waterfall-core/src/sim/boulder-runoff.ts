import type { BoulderShape } from '@waterfallsim/studio/scene/boulder-shapes'
import type { RockShape } from '@waterfallsim/studio/scene/rock-shapes'

/** A channel across the crown. Drift follows the downhill direction of the
 * Wedge in world space. Spread opens a fan, lip lifts the sheet off a Block. */
export function channelFor(shape: RockShape | BoulderShape, yaw: number) {
  if (shape.endsWith('Wedge')) return { drift: .75 * Math.cos(yaw * Math.PI / 180), spread: .08, lip: 0 }
  if (shape.endsWith('Block')) return { drift: 0, spread: 0, lip: 1 }
  if (shape.endsWith('Tooth')) return { drift: 0, spread: .74, lip: 0 }
  if (shape.endsWith('Dome')) return { drift: 0, spread: .54, lip: 0 }
  return { drift: 0, spread: .18, lip: 0 }
}

/** Route each incoming strand once. A rounded face fans out smoothly, a
 * point parts it into two streams, and a flat ledge keeps the front intact.
 * The exit stays within the two extra margins of the contact table. */
export function leaveAt(channel: ReturnType<typeof channelFor>, x: number, left: number, right: number) {
  const half = (right - left) / 2, mid = left + half, { drift, spread, lip } = channel
  const u = Math.max(-1, Math.min(1, (x - mid) / half))
  const fanned = spread > .6 ? (u < 0 ? -1 : 1) * (.56 + .54 * Math.abs(u))
    : u * (1 + spread * (1 - .92 * u * u) - .06 * lip)
  const out = fanned * (1 - .42 * Math.abs(drift)) + drift
  return mid + Math.sign(out) * Math.min(half + .07, Math.abs(out) * half)
}
