import { Vector3 } from 'three'
import type { CameraRig } from '../sim/camera'
import type { Settings } from '../sim/settings'
import type { movement } from './bindings'

const stationary = new Set<string>()
type Direction = keyof typeof movement

/** Apply normalized motion once per displayed frame, even on a paused shot.
 * The rig integrates orbit and zoom with the same smoothing as the mouse. */
export function navigate(rig: CameraRig, dt: number, s: Settings, motion: ReadonlyMap<string, number>, hold = false) {
  if (!motion.size) return rig.advance(dt, s, stationary, hold)
  const difference = (a: Direction, b: Direction) => (motion.get(a) ?? 0) - (motion.get(b) ?? 0)
  rig.orbitBy(315 * dt * difference('east', 'west'), 240 * dt * difference('south', 'north'))
  rig.zoomBy(900 * dt * difference('farther', 'closer'))
  const moving = rig.advance(dt, s, stationary, hold)
  const x = difference('right', 'left'), y = difference('rise', 'sink'), z = difference('back', 'forward')
  if (!x && !y && !z) return moving
  // Translate along the viewing axes. Close-ups need proportionally smaller moves.
  const scale = s.macroRatio ? Math.min(1, rig.targetDistance / 12) : 1
  const speed = 3 + 6 * (motion.get('boost') ?? 0)
  rig.target.add(new Vector3(x, y, z).multiplyScalar(dt * speed * scale).applyQuaternion(rig.camera.quaternion)).clampScalar(-20, 20)
  if (!moving && rig.arrival < s.settle) rig.arrival = Math.min(s.settle, rig.arrival + 5 * dt)
  return true
}
