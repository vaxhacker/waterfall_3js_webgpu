import { draftFrame } from '../sim/frames'
import type { Settings } from '../sim/settings'
import { headerLength, sphereStride, SuspendedField } from '../sim/suspended'

/** A full turn about the chosen point, including a single off-centre lens.
 * Evaluate the envelope once per press, never on the simulation clock. */
export function room(s: Settings) {
  // Frozen arrangements can be very asymmetric. Their satellites stay put,
  // so measure them once instead of reserving a full orbit for each one.
  if (s.orbCount >= 1.5 && !s.orbOrbit && !s.orbRate && !s.orbPulse && !s.orbElastic && !s.orbDrift) {
    const field = new SuspendedField()
    field.update(Object.assign(draftFrame(s), { orbAnchor: 0, orbX: 0, orbY: 32, orbZ: 0 }), 0, true)
    let wide = 0, high = 0, deep = 0
    for (let i = 0; i < field.count; i++) {
      const k = headerLength + i * sphereStride, d = field.data
      wide = Math.max(wide, Math.abs(d[k]!) + d[k + 3]!)
      high = Math.max(high, Math.abs(d[k + 1]! - 32) + d[k + 4]!)
      deep = Math.max(deep, Math.abs(d[k + 2]!) + d[k + 3]!)
    }
    return { wide, high: high + .08, deep }
  }
  const extent = s.orbCount >= 1.5 ? 1 : 1 - s.orbLead
  const roll = s.orbRoll * Math.PI / 180, yaw = s.orbYaw * Math.PI / 180
  const span = (angle: number) => Math.hypot(s.orbWidth * Math.cos(angle), s.orbHeight * Math.sin(angle)) * extent
  const radius = s.orbRadius * (1 + s.orbPulse)
  const elastic = Math.exp(.42 * s.orbElastic / Math.sqrt(.74 + .26 * s.orbTension))
  const bead = s.orbSatellites >= .5 ? radius * (1 + s.orbGap + s.orbBead) : 0
  const axis = (v: number) => Math.max(v, bead ? bead + v * s.orbBead : 0)
  const r = axis(radius * Math.sqrt(elastic / s.orbStretch)), h = axis(radius * s.orbStretch * elastic)
  const across = (angle: number) => Math.abs(Math.cos(angle)) * span(roll) + Math.abs(Math.sin(angle)) * s.orbDepth * extent + r
  return {
    wide: across(yaw) + s.orbDrift,
    deep: across(yaw + Math.PI / 2) + .54 * s.orbDrift,
    high: span(roll + Math.PI / 2) + h + s.orbDrift + .08,
  }
}
