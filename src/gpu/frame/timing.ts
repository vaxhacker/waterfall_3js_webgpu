import { metalPace } from '@waterfallsim/studio/scene/calm-metal'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { fallTime, type Simulation } from '@waterfallsim/studio/scene/dynamics'
import { riverFlow } from '@waterfallsim/studio/scene/environment'
import type { OpticalClock } from '@waterfallsim/studio/scene/optics'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { photographic } from '@waterfallsim/studio/graphics/opening'

/** The solver, moving materials and both cameras share a single sample of
 * the fall clocks. A print keeps the speed of the live metal beads. */
export function waterTiming(
  s: Settings,
  sim: Simulation,
  camera: CameraRig,
  clock: OpticalClock,
  dt: number,
) {
  const discharge = riverFlow(s)
  const flight = fallTime(s)
  const transit = sim.transit.uniforms(s, sim.time, discharge, flight, dt)
  const fallPace = sim.transit.paceUniforms(s, sim.time, flight, dt)
  const [lip, flights] = transit
  const [seconds, splash] = fallPace
  const metal = clock.trailMetal(flights, seconds, camera.film ? undefined : metalPace(camera.camera, s))
  const layers = clock.followLayers(
    s,
    photographic(s),
    {
      flights,
      seconds: seconds - metal.late,
      beads: flights - metal.behind,
      splash,
      lip,
      scene: camera.pictureTime,
    },
    sim.transit.coilLead(s),
  )
  return { discharge, flight, transit, fallPace, metal, layers }
}

export type WaterTiming = ReturnType<typeof waterTiming>
