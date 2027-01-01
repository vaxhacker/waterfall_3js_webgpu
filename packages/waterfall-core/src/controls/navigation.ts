import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { movement } from '@waterfallsim/studio/controls/bindings'

const stationary = new Set<string>()
type Direction = keyof typeof movement

/** Apply normalized motion once per displayed frame, even on a paused shot.
 * The rig integrates orbit and zoom with the same smoothing as the mouse. */
export function navigate(rig: CameraRig, dt: number, s: Settings, motion: ReadonlyMap<string, number>, hold = false) {
  if (!motion.size) return rig.advance(dt, s, stationary, hold)
  const difference = (a: Direction, b: Direction) => (motion.get(a) ?? 0) - (motion.get(b) ?? 0)
  const tilt = difference('pitchUp', 'pitchDown')
  if (tilt) rig.lookBy(dt * tilt)
  rig.orbitBy(315 * dt * difference('east', 'west'), 240 * dt * difference('south', 'north'))
  rig.zoomBy(900 * dt * difference('farther', 'closer'))
  const x = difference('right', 'left'), y = difference('rise', 'sink'), z = difference('back', 'forward')
  const flight = x || y || z ? { x, y, z, boost: motion.get('boost') ?? 0 } : stationary
  return rig.advance(dt, s, flight, hold) || !!tilt
}
