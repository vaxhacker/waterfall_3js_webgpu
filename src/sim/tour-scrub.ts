import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { applyAir, riverVelocity } from '@waterfallsim/studio/scene/environment'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ShotPath } from '@waterfallsim/studio/scene/shot'
import { isBlend, SlideTrack, type SlideFrame } from '@waterfallsim/studio/scene/slides'
import { transitionDuration } from '@waterfallsim/studio/scene/transition'
import { cueSettings, sceneIndex, tourBlackout, type Cue, type Tour } from '@waterfallsim/studio/scene/tours'

export interface TourPosition {
  tour: Tour
  index: number
  offset: number
}

const stationary = new Set<string>()

// Weather can slow, stop or free the river on the way to this moment. Add up
// the same fixed steps for every seek, so a later one never has travelled less.
const weatherStep = 0.1
function riverTravel(s: Settings, time: number) {
  // Copying a scene takes milliseconds, a view of it hardly anything.
  const scene = draftFrame(s)
  const speed = (at: number) => riverVelocity(applyAir(draftFrame(scene), at))
  const cover = (at: number, step: number, from: number, to: number): number => {
    if (at >= time) return 0
    // Close in on the moment the river freezes or thaws. It never moves while frozen.
    if (!from !== !to && step > 0.01) {
      const middle = speed(at + step / 2)
      return cover(at, step / 2, from, middle) + cover(at + step / 2, step / 2, middle, to)
    }
    return from && to ? Math.min(step, time - at) * (from + to) / 2 : 0
  }
  let travel = 0, from = speed(0)
  for (let at = 0; at < time; at += weatherStep) {
    const to = speed(at + weatherStep)
    travel += cover(at, weatherStep, from, to)
    from = to
  }
  return travel
}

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
  sim.riverTravel = riverTravel(s, sim.time)
  sim.mossGrowth.clear(s)
}

// A blend or punch cut starts B immediately. A fade or iris waits for the swap.
function incomingTime(cue: Cue, elapsed = transitionDuration(cue)) {
  return isBlend(cue.mode) || cue.mode === 'Cut' ? elapsed : Math.max(0, elapsed - cue.out)
}

/** The arriving world keeps its clocks when the previous transition ends.
 * The directed camera move still starts at the beginning of its own hold. */
export function positionShot(
  world: World, path: ShotPath, cue: Cue, base: Settings, offset: number, frame?: SlideFrame, previous?: Cue,
) {
  const incoming = incomingTime(cue, Math.max(0, offset - cue.hold))
  if (frame?.swap) {
    position(world, frame.target, incoming)
    return
  }
  position(world, base, offset + (previous ? incomingTime(previous) : 0))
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
    return { cue, previous: tour.cues[index - 1], next, base, offset, frame, blackout: tourBlackout(tour, index, offset) }
  }
}
