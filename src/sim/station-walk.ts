import type { ReelCue } from '@waterfallsim/studio/scene/reels'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { ShotMove } from '@waterfallsim/studio/scene/shot'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'

// One night at the power station, from the last pink in the sky to the sun. The
// camera walks past the building and never jumps: every stop starts exactly
// where the one before it ended, on the same rocks. Through each dissolve the
// station stands still, and only the night changes around it.
const pose = { yaw: -29, pitch: -3, radius: 22.5 }
/** One piece of ground for all eight, that of The Grid Came Back Green. One clock, too. */
const site: Partial<Settings> = {
  terrainSeed: 853,
  rockHeight: 0.52,
  opening: 2.25,
  basin: 33,
  stackHeight: 1,
  tempo: 96,
  audioTempo: 96,
}
const tenth = (n: number) => Math.round(10 * n) / 10

function walk(
  scene: string,
  move: Pick<ShotMove, 'yaw' | 'tilt' | 'push'>,
  exit: SlideOptions,
): ReelCue {
  const from = {
    path: 'Manual' as const,
    intro: 0,
    skyYaw: 0,
    roll: 0,
    frameX: -0.7,
    frameY: 5.8,
    frameZ: -3,
    fov: 50,
    frameYaw: tenth(pose.yaw),
    framePitch: tenth(pose.pitch),
    frameRadius: tenth(pose.radius),
  }
  pose.yaw += move.yaw
  pose.pitch += move.tilt
  pose.radius *= 1 - 0.01 * move.push
  return {
    scene,
    ...exit,
    shot: { target: 'View', strength: 0, across: 0, ...move, ease: 70, start: 0, finish: 100 },
    patch: { ...site, ...from },
  }
}

const night = (hold: number, seconds: number): SlideOptions => ({
  mode: 'Soft morph',
  hold,
  out: seconds / 2,
  in: seconds / 2,
  feather: 100,
  warp: 0,
})

export const stationWalk = {
  name: 'Once Around the Power Station',
  loop: true,
  cues: [
    walk('Below the Kick', { yaw: 7, tilt: 0, push: 8 }, night(13, 4)),
    walk('Overtime at the Outfall', { yaw: 7, tilt: 1, push: 8 }, night(13, 4)),
    walk('Half the Windows in Ancoats', { yaw: 7, tilt: 0, push: 8 }, night(13, 4)),
    walk('After Midnight', { yaw: 7, tilt: 0, push: 6 }, night(13, 4)),
    walk('Turbine House', { yaw: 7, tilt: -2, push: -4 }, night(13, 4)),
    walk('The Grid Came Back Green', { yaw: 7, tilt: 0, push: -8 }, night(13, 5)),
    walk('Garden on the Switchboard', { yaw: 7, tilt: 0, push: -8 }, night(13, 4)),
    walk('Four Stacks', { yaw: 7, tilt: 2, push: -8 }, { mode: 'Fade', hold: 14, out: 1.6, in: 1.8 }),
  ],
}
