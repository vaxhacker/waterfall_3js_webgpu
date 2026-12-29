import type { CameraRig } from '../../sim/camera'
import type { Simulation } from '../../sim/dynamics'
import type { OpticalClock } from '../../sim/optics'
import type { orreryAt } from '../../sim/orrery'
import type { Settings } from '../../sim/settings'
import type { WaterTiming } from './timing'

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
  /** Remaining fraction of a physics step in seconds. */
  dt: number
  timing: WaterTiming
}

export const radians = Math.PI / 180
