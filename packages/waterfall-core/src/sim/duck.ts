import type { Body } from '@waterfallsim/studio/scene/dynamics'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** Hull ellipsoid, in object radii. Must track rubberDuckVS in duck.wgsl.
 * The head and bill are above the loaded waterline. The underside, rather
 * than the head's bounding sphere, defines contact with a dry ledge. */
export const duckDensity = 205
export const belly = 0.5

export function duckDraft(b: Body) {
  const sin = Math.sin(b.pitch ?? 0)
  return b.radius * Math.sqrt(belly ** 2 + (0.9 ** 2 - belly ** 2) * sin * sin)
}

export function settleDuck(b: Body, dt: number) {
  b.pitch = (b.pitch ?? 0) * Math.exp(-dt * 8)
  b.pitchRate = 0
}

/** Gravity and displaced volume right the weighted keel. A short lever
 * at impact pitches the bill. No ongoing motor or free-running yaw. */
export function rockDuck(b: Body, impulse: number) {
  const rate = (b.pitchRate ?? 0) + (0.33 * impulse) / Math.max(0.09, b.radius)
  b.pitchRate = Math.max(-9, Math.min(9, rate))
}

export function trimDuck(b: Body, s: Settings, submerged: number, dt: number, slope: number) {
  const pitch = b.pitch ?? 0
  const support = Math.min(1, (submerged * s.buoyancy * s.density) / duckDensity)
  const restoring = (support * 2.3 * s.gravity) / Math.max(0.09, b.radius)
  const damping = 0.42 + 0.9 * Math.sqrt(restoring) + 2 * submerged
  const angular = (b.pitchRate ?? 0) + dt * restoring * Math.sin(slope - pitch)
  const rate = angular * Math.exp(-dt * damping)
  const next = pitch + rate * dt
  b.pitch = Math.max(-0.82, Math.min(0.82, next))
  b.pitchRate = b.pitch === next ? rate : 0
  // A current turns the beak in the direction of travel. Use the shortest
  // angular distance, including as the flow crosses the ±π seam.
  if (submerged) {
    const speed = Math.hypot(b.v.x, b.v.z)
    const turn = Math.atan2(-b.v.x, b.v.z) - b.angle
    const response = Math.min(1, dt * 2.8 * support * speed)
    b.angle += Math.atan2(Math.sin(turn), Math.cos(turn)) * response
  }
}
