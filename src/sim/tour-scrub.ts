import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { riverVelocity } from '@waterfallsim/studio/scene/discharge'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ShotPath } from '@waterfallsim/studio/scene/shot'
import { isBlend, SlideTrack, type SlideFrame } from '@waterfallsim/studio/scene/slides'
import { cueSettings, sceneIndex, tourBlackout, type Cue, type Tour } from '@waterfallsim/studio/scene/tours'

export interface TourPosition {
  tour: Tour
  index: number
  offset: number
}

const stationary = new Set<string>()

interface World {
  camera: CameraRig
  sim: Pick<Simulation, 'signalTime' | 'time' | 'riverTravel' | 'mossGrowth'>
  arriving: World | null
}

// A seek samples the authored clocks. Bodies, impacts and wave history are
// transient and never replayed from zero on the input thread.
function position(world: World, s: Settings, elapsed: number) {
  const { camera, sim } = world
  camera.frame(s)
  camera.advance(elapsed, s, stationary)
  sim.signalTime = elapsed
  sim.time = elapsed * s.timeScale
  sim.riverTravel = sim.time * riverVelocity(s)
  sim.mossGrowth.clear(s)
}

/** Used both by the isolated drag and by the real player on release.
 * During a blend both worlds are running. An iris or fade starts its new
 * world at the handoff. A punch cut starts it at the start of the exit. */
export function positionShot(
  world: World, path: ShotPath, cue: Cue, base: Settings, offset: number, frame?: SlideFrame,
) {
  const exit = Math.max(0, offset - cue.hold)
  const incoming = isBlend(cue.mode) || cue.mode === 'Cut' ? exit : Math.max(0, exit - cue.out)
  if (frame?.swap) {
    position(world, frame.target, incoming)
    return
  }
  position(world, base, offset)
  if (cue.shot && cue.hold > 0)
    path.advance(world.camera, base, cue.shot, 0, Math.min(1, offset / cue.hold))
  if (frame && world.arriving) position(world.arriving, frame.target, incoming)
}

/** One cursor per gesture. Read a draft in either direction, without
 * advancing, validating or serializing the live tour on every pointermove. */
export class TourCursor {
  private readonly track = new SlideTrack()
  private readonly scenes = new WeakMap<Cue, Settings>()

  constructor(private readonly display: Settings) {}

  private settings(cue: Cue) {
    let scene = this.scenes.get(cue)
    if (!scene) {
      scene = cueSettings(cue, this.display)
      this.scenes.set(cue, scene)
    }
    return scene
  }

  sample({ tour, index, offset }: TourPosition) {
    const cue = tour.cues[index]
    if (!cue || !Number.isFinite(offset) || offset < 0) return
    const base = this.settings(cue)
    const next = tour.cues[index + 1] ?? (tour.loop ? tour.cues[0] : undefined)
    this.track.reset()
    const frame = next && offset >= cue.hold
      ? this.track.advance(offset, sceneIndex(cue.scene), base, cue, sceneIndex(next.scene), this.settings(next))
      : undefined
    return { cue, next, base, offset, frame, blackout: tourBlackout(tour, index, offset) }
  }
}
