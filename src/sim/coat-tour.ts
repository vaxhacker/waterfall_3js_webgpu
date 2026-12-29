import type { ReelCue } from '@waterfallsim/studio/scene/reels'
import { dissolve } from '@waterfallsim/studio/scene/shoot'
import { type ShotMove, shots } from '@waterfallsim/studio/scene/shot'
import { fadeRecipes } from '@waterfallsim/studio/scene/transition'

// Every stop is colder than the one before it, from running lava to a fall that
// has frozen into a cone. The water stays in the middle of the picture all the
// way down, and the one flame at the end lights the lava again.
const move = (push: number, yaw = 0, tilt = 0): ShotMove => ({ ...shots['Slow push'], push, yaw, tilt, ease: 80 })

const cues: ReelCue[] = [
  // The lava goes under first. Blended with red rock it would flicker.
  { scene: 'The Mountain Clears Its Throat', mode: 'Wipe', hold: 14, out: 1.8, in: 2, wipeAngle: -90, wipeEdge: 60, shot: move(20) },
  { scene: 'Nine Minutes of Sun', ...dissolve(12, 4), shot: move(-10) },
  // The last of the sun goes out. Two woods in one dissolve would flicker.
  { scene: 'Sable Falls', mode: 'Fade', hold: 13, out: 1.6, in: 1.8, ...fadeRecipes.Darkroom, shot: move(12, 5) },
  // Winter comes down from the top.
  { scene: 'Mosquito Falls', mode: 'Wipe', hold: 12, out: 1.8, in: 1.8, wipeAngle: 90, wipeEdge: 60, shot: move(12, -5) },
  { scene: 'The Melt Line', ...dissolve(11, 4), shot: move(22, 4) },
  { scene: 'The River Stops', mode: 'Fade', hold: 13, out: 2, in: 2, ...fadeRecipes['Blue hour'], shot: move(-12, 0, -3) },
  // Ice would thaw on its way through a dissolve, so both cones leave another way.
  { scene: 'Munising Falls · Winter', mode: 'Iris', hold: 14, out: 1.6, in: 1.8, irisX: 49, irisY: 36, irisEdge: 34, shot: move(10, -5) },
  { scene: 'Make a Wish', mode: 'Fade', hold: 14, out: 1.8, in: 2, ...fadeRecipes.Afterglow, fadeLight: 34, fadeTint: 82, shot: move(24) },
]
export const bringACoat = { name: 'Bring a Coat', loop: true, cues }
