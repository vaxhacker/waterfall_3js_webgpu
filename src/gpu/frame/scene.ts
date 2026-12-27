import type { CameraRig } from '../../sim/camera'
import type { Simulation } from '../../sim/dynamics'
import type { OpticalClock } from '../../sim/optics'
import type { orreryAt } from '../../sim/orrery'
import type { Settings } from '../../sim/settings'

/** Common inputs while writing one camera. Sampling uses the same instants
 * for the water, the sky and the moving objects lit by it. */
export interface FrameScene {
  s: Settings
  /** The settings after disabling unavailable stain layers. */
  inked: Settings
  sim: Simulation
  camera: CameraRig
  clock: OpticalClock
  orbit: ReturnType<typeof orreryAt> | undefined
  dt: number
  exposureStep: number
}

export const radians = Math.PI / 180
