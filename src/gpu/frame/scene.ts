import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import type { OpticalClock } from '@waterfallsim/studio/scene/optics'
import type { orreryAt } from '@waterfallsim/studio/scene/orrery'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { WaterTiming } from '@waterfallsim/studio/graphics/frame/timing'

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
